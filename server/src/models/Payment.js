import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const paymentSchema = new mongoose.Schema(
  {
    request: { type: ObjectId, ref: 'CollectionRequest', required: true, index: true },
    requestNumber: String,
    customer: { type: ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, required: true },
    provider: { type: String, default: 'stripe' },
    sessionId: { type: String, required: true, unique: true },
    transactionId: { type: String, default: null }, // Stripe PaymentIntent id, set after verification
    method: { type: String, default: null },
    status: { type: String, enum: ['PENDING', 'PAID', 'FAILED', 'CANCELLED'], default: 'PENDING', index: true },
    failureReason: String,
    paidAt: Date,
    verifiedVia: String, // 'redirect-verify' | 'webhook'
  },
  { timestamps: true }
);

// A transaction id can only ever be recorded once.
paymentSchema.index({ transactionId: 1 }, { unique: true, partialFilterExpression: { transactionId: { $type: 'string' } } });
// Never more than one successful payment per collection request.
paymentSchema.index({ request: 1 }, { unique: true, partialFilterExpression: { status: 'PAID' }, name: 'one_paid_per_request' });

export const Payment = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
