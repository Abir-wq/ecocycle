import { Router } from 'express';
import express from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { CollectionRequest, Payment } from '../models/index.js';
import { stripe, toMinor } from '../services/stripe.js';
import { notify, notifyAdmins } from '../services/notify.js';
import { env } from '../config/env.js';
import { toId } from '../utils/helpers.js';
import { AppError, badRequest, conflict, notFound } from '../utils/AppError.js';
import { REQUEST_STATUS, PAYMENT_STATUS } from '../utils/constants.js';

const router = Router();

/**
 * Finalise a Stripe Checkout Session after it has been retrieved from Stripe (server-side).
 * Idempotent: safe to call repeatedly from the redirect verification and the webhook.
 */
async function finalizeSession(session, via) {
  const payment = await Payment.findOne({ sessionId: session.id });
  if (!payment) throw notFound('Payment record not found for this session');
  if (payment.status === 'PAID') return { payment, already: true };

  // Cross-check every detail with what we created
  const requestId = session.metadata?.requestId;
  const mismatch =
    String(payment.request) !== requestId ||
    session.amount_total !== toMinor(payment.amount, payment.currency) ||
    session.currency !== payment.currency ||
    String(payment.customer) !== session.metadata?.customerId;
  if (mismatch) {
    payment.status = 'FAILED';
    payment.failureReason = 'Gateway response did not match the payment record';
    await payment.save();
    throw new AppError(400, 'Payment verification failed: transaction details do not match');
  }

  if (session.payment_status !== 'paid') {
    if (session.status === 'expired') {
      payment.status = 'FAILED';
      payment.failureReason = 'Checkout session expired';
      await payment.save();
      await CollectionRequest.updateOne({ _id: payment.request, paymentStatus: { $ne: 'PAID' } }, { paymentStatus: PAYMENT_STATUS.FAILED });
    }
    return { payment, paid: false };
  }

  const pi = session.payment_intent;
  const transactionId = typeof pi === 'string' ? pi : pi?.id;
  const card = typeof pi === 'object' ? pi?.payment_method?.card : null;
  const method = card ? `Card (${card.brand} •••• ${card.last4})` : (session.payment_method_types?.[0] || 'card');

  // Atomic transition PENDING/FAILED → PAID; only one caller can win.
  let updated;
  try {
    updated = await Payment.findOneAndUpdate(
      { _id: payment._id, status: { $ne: 'PAID' } },
      { $set: { status: 'PAID', transactionId, method, paidAt: new Date(), verifiedVia: via, failureReason: null } },
      { new: true }
    );
  } catch (err) {
    if (err.code === 11000) {
      // Unique indexes: transaction already recorded OR request already has a successful payment
      const fresh = await Payment.findById(payment._id);
      if (fresh.status === 'PAID') return { payment: fresh, already: true };
      fresh.status = 'FAILED';
      fresh.failureReason = 'Duplicate payment detected. A refund will be issued.';
      await fresh.save();
      throw conflict('This collection request has already been paid');
    }
    throw err;
  }
  if (!updated) return { payment: await Payment.findById(payment._id), already: true };

  const request = await CollectionRequest.findOneAndUpdate(
    { _id: payment.request, status: REQUEST_STATUS.AWAITING_PAYMENT },
    {
      $set: { status: REQUEST_STATUS.PAID, paymentStatus: PAYMENT_STATUS.PAID, paidAt: new Date() },
      $push: { statusHistory: { status: REQUEST_STATUS.PAID, note: `Payment verified (${transactionId})`, byRole: 'system', at: new Date() } },
    },
    { new: true }
  );
  if (request) {
    await Promise.all([
      notify(request.customer, { title: 'Payment successful', message: `Payment of ৳${payment.amount} for ${request.requestNumber} was verified.`, type: 'payment', link: `/dashboard/requests/${request._id}` }),
      request.operator && notify(request.operator, { title: 'Payment received', message: `${request.requestNumber} is paid. Record sorting & recycling.`, type: 'payment', link: `/operator/requests/${request._id}` }),
      notifyAdmins({ title: 'Payment received', message: `৳${payment.amount} received for ${request.requestNumber}.`, type: 'payment', link: `/admin/requests/${request._id}` }),
    ]);
  }
  return { payment: updated, paid: true };
}

const retrieve = (id) => stripe().checkout.sessions.retrieve(id, { expand: ['payment_intent.payment_method'] });

// ---- Stripe webhook (raw body, signature verified). Mounted before express.json in app.js ----
export const webhookHandler = [
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    if (!env.stripeWebhookSecret) return res.status(400).send('Webhook not configured');
    let event;
    try {
      event = stripe().webhooks.constructEvent(req.body, req.headers['stripe-signature'], env.stripeWebhookSecret);
    } catch (err) {
      return res.status(400).send(`Webhook signature error: ${err.message}`);
    }
    try {
      if (['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.expired', 'checkout.session.async_payment_failed'].includes(event.type)) {
        // Always re-fetch from Stripe rather than trusting the event body
        const session = await retrieve(event.data.object.id);
        if (event.type === 'checkout.session.async_payment_failed') {
          await Payment.updateOne({ sessionId: session.id, status: 'PENDING' }, { status: 'FAILED', failureReason: 'Payment failed' });
          await CollectionRequest.updateOne({ _id: session.metadata?.requestId, paymentStatus: { $ne: 'PAID' } }, { paymentStatus: 'FAILED' });
        } else {
          await finalizeSession(session, 'webhook');
        }
      }
    } catch (err) {
      console.error('webhook processing error', err.message);
    }
    res.json({ received: true });
  },
];

router.use(authenticate, requireRole('customer'));

// ---- Create a Stripe Checkout session for a request that is awaiting payment ----
router.post('/checkout', async (req, res) => {
  const request = await CollectionRequest.findOne({ _id: toId(req.body?.requestId), customer: req.user._id });
  if (!request) throw notFound('Request not found');
  if (request.paymentStatus === PAYMENT_STATUS.PAID) throw conflict('This request is already paid');
  if (request.status !== REQUEST_STATUS.AWAITING_PAYMENT) throw conflict('This request is not awaiting payment');
  if (!(request.finalFee > 0)) throw badRequest('Final fee has not been calculated');

  // Before opening a new session, settle any earlier pending session: if it was actually paid, finalise it;
  // otherwise expire it so two sessions can never both be paid.
  const pending = await Payment.find({ request: request._id, status: 'PENDING' });
  for (const p of pending) {
    const s = await retrieve(p.sessionId);
    if (s.payment_status === 'paid') {
      await finalizeSession(s, 'redirect-verify');
      throw conflict('A previous payment for this request was already completed');
    }
    if (s.status === 'open') await stripe().checkout.sessions.expire(s.id).catch(() => {});
    p.status = 'CANCELLED';
    p.failureReason = 'Superseded by a new payment attempt';
    await p.save();
  }

  const amount = request.finalFee;
  const session = await stripe().checkout.sessions.create({
    mode: 'payment',
    customer_email: req.user.email,
    client_reference_id: String(request._id),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: env.currency,
          unit_amount: toMinor(amount),
          product_data: {
            name: `Waste collection fee: ${request.requestNumber}`,
            description: request.items.map((i) => `${i.categoryName} ${i.actualWeight}kg × ${i.unitPrice}`).join(', ').slice(0, 450),
          },
        },
      },
    ],
    metadata: { requestId: String(request._id), customerId: req.user.id, requestNumber: request.requestNumber },
    success_url: `${env.clientUrl}/payment/result?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.clientUrl}/payment/result?session_id={CHECKOUT_SESSION_ID}&cancelled=1`,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
  });

  await Payment.create({
    request: request._id,
    requestNumber: request.requestNumber,
    customer: req.user._id,
    amount,
    currency: env.currency,
    sessionId: session.id,
    status: 'PENDING',
  });
  request.paymentStatus = PAYMENT_STATUS.PENDING;
  await request.save();

  res.json({ success: true, url: session.url, sessionId: session.id });
});

// ---- Verify after redirect: the frontend page only passes the session id; Stripe is the source of truth ----
router.post('/verify', async (req, res) => {
  const sessionId = String(req.body?.sessionId || '');
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) throw badRequest('Invalid session id');
  const payment = await Payment.findOne({ sessionId, customer: req.user._id });
  if (!payment) throw notFound('Payment not found');

  const session = await retrieve(sessionId);
  const result = await finalizeSession(session, 'redirect-verify');
  const p = result.payment;
  res.json({
    success: true,
    data: {
      status: p.status,
      paid: p.status === 'PAID',
      amount: p.amount,
      currency: p.currency,
      transactionId: p.transactionId,
      requestId: p.request,
      requestNumber: p.requestNumber,
      sessionStatus: session.status,
    },
  });
});

// ---- Customer cancelled at the gateway ----
router.post('/cancel', async (req, res) => {
  const sessionId = String(req.body?.sessionId || '');
  const payment = await Payment.findOne({ sessionId, customer: req.user._id });
  if (!payment) throw notFound('Payment not found');
  const session = await retrieve(sessionId);
  if (session.payment_status === 'paid') {
    // Paid after all, never mark a paid session as cancelled
    const r = await finalizeSession(session, 'redirect-verify');
    return res.json({ success: true, data: { status: r.payment.status, paid: true, requestId: payment.request } });
  }
  if (session.status === 'open') await stripe().checkout.sessions.expire(sessionId).catch(() => {});
  if (payment.status === 'PENDING') {
    payment.status = 'CANCELLED';
    payment.failureReason = 'Cancelled by customer at checkout';
    await payment.save();
    await CollectionRequest.updateOne({ _id: payment.request, paymentStatus: { $ne: 'PAID' } }, { paymentStatus: PAYMENT_STATUS.FAILED });
  }
  res.json({ success: true, data: { status: payment.status, paid: false, requestId: payment.request, requestNumber: payment.requestNumber } });
});

export default router;
