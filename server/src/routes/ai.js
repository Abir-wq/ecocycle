import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { Category, Area } from '../models/index.js';
import { parse } from '../utils/helpers.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
const limiter = rateLimit({ windowMs: 60_000, limit: 15, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many messages. Please wait a minute.' } });

let ai = null;
const client = () => {
  if (!env.geminiKey) throw new AppError(503, 'AI assistant is not configured');
  if (!ai) ai = new GoogleGenAI({ apiKey: env.geminiKey });
  return ai;
};

let cache = { at: 0, text: '' };
async function platformFacts() {
  if (Date.now() - cache.at < 5 * 60_000) return cache.text;
  const [cats, areas] = await Promise.all([
    Category.find({ isActive: true }, { name: 1, description: 1, pricePerKg: 1, examples: 1 }).lean(),
    Area.find({ isActive: true }, { name: 1, city: 1 }).lean(),
  ]);
  const text = [
    'ACCEPTED WASTE CATEGORIES (live from the database):',
    ...cats.map((c) => `- ${c.name}: ${c.description} Price: ৳${c.pricePerKg}/kg. Examples: ${(c.examples || []).join(', ') || 'n/a'}.`),
    '',
    'ACTIVE SERVICE AREAS:',
    areas.map((a) => `${a.name} (${a.city})`).join('; ') || 'none listed',
  ].join('\n');
  cache = { at: Date.now(), text };
  return text;
}

const SYSTEM = `You are "EcoBot", the friendly waste-management and recycling assistant of EcoCycle, a smart waste collection and recycling platform in Bangladesh.

You help customers:
- understand waste categories and which category their items belong to (suggest the best matching accepted category),
- learn how plastic, paper, glass, metal, e-waste and organic waste are recycled,
- know which waste types the platform accepts (ONLY use the category list provided below),
- follow the collection request process,
- reduce waste with practical tips, and answer general recycling questions.

HOW THE PLATFORM WORKS:
1. Customer signs in and opens Dashboard → Request Pickup. Selects one or more waste categories, enters estimated weight (kg) per category, optional description/photo, pickup address, service area, preferred date and time slot, reviews the estimated fee and submits. Status: REQUESTED, payment: UNPAID.
2. An admin reviews it, approves it and assigns an operator (APPROVED) or rejects it with a reason (REJECTED).
3. The operator confirms the pickup date and time slot (SCHEDULED).
4. The operator collects the waste and records the actual weight for each category (COLLECTED).
5. The final fee = sum of (actual weight × price per kg saved at request time). It is calculated by the system (AWAITING_PAYMENT).
6. Customer pays online by card through Stripe (PAID after the payment is verified).
7. The operator records recyclable and non-recyclable quantities per category, then completes the request (COMPLETED). The customer can see the recycling summary.
Customers may cancel only while REQUESTED, APPROVED or SCHEDULED.

STRICT RULES:
- Never invent or guess collection records, request numbers, payment information, user data, or platform statistics. You have NO access to any user's account. If asked about a specific request or payment, tell them to check Dashboard → My Requests or Payment History, or contact support using the email or phone number in the website footer.
- Only quote prices from the category list below. If a waste type is not in the list, say it is not currently accepted and suggest safe disposal options.
- For hazardous items (batteries, chemicals, medical waste) give safety-first advice.
- Keep answers concise (under ~180 words), well structured with short bullet points when useful, warm and encouraging. Use Markdown.
- Politely decline topics unrelated to waste, recycling, sustainability or this platform.`;

const chatSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(30),
});

router.post('/chat', limiter, async (req, res) => {
  const { messages } = parse(chatSchema, req.body);
  if (messages.at(-1).role !== 'user') throw new AppError(400, 'Last message must be from the user');
  const facts = await platformFacts();
  try {
    const response = await client().models.generateContent({
      model: env.geminiModel,
      contents: messages.slice(-16).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] })),
      config: { systemInstruction: `${SYSTEM}\n\n${facts}`, temperature: 0.5, maxOutputTokens: 1024 },
    });
    const reply = response.text?.trim();
    if (!reply) throw new AppError(502, 'The assistant could not generate a reply. Please rephrase your question.');
    res.json({ success: true, reply });
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error('Gemini error:', err?.status, err?.message);
    const status = err?.status === 429 ? 429 : 502;
    throw new AppError(status, status === 429 ? 'The assistant is busy right now. Please try again shortly.' : 'The AI service is temporarily unavailable.');
  }
});

export default router;
