# EcoCycle: Smart Waste Collection & Recycling Platform

A full-stack platform where **customers** request waste pickups, **admins** approve and assign them, and **operators** schedule, collect, weigh, get paid and record recycling. Built for Assignment 10 (CAT‑0014).

| Part | Stack |
| --- | --- |
| Frontend (`client/`) | Next.js 16 (App Router, JavaScript), Tailwind CSS 4, DaisyUI 5, Framer Motion, Recharts, React Hook Form + Zod |
| Auth | Better Auth (email/password + Google), MongoDB adapter, JWT plugin (EdDSA, JWKS) |
| Backend (`server/`) | Node.js, Express 5, Mongoose 9, Zod, `jose` JWT verification |
| Payments | Stripe Checkout (test mode), with server-side verification and an optional webhook |
| AI | Google Gemini (`@google/genai`) through a dedicated Express endpoint |
| Images | Cloudinary (validated: JPG/PNG/WEBP, ≤ 2 MB, magic-byte check) |

## Live links

- Frontend: https://ecocycle-abirwq.vercel.app
- Backend: https://ecocycle-abirwq-api.vercel.app
- GitHub: https://github.com/Abir-wq/ecocycle

## Demo credentials (created by `npm run seed`)

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@ecocycle.com | provided with the submission (set with `ADMIN_PASSWORD` when seeding) |
| Operator | operator@ecocycle.com | `Operator#2026` |
| Customer | customer@ecocycle.com | `Customer#2026` |

Change these before deploying publicly.

---

## How authentication works

1. Better Auth runs inside Next.js (`client/app/api/auth/[...all]`) and stores users, sessions and accounts in MongoDB.
2. Extra user fields are `role` (`input: false`), `isActive` (`input: false`) and `phone`. A database hook forces **every public sign-up (email or Google) to be a `customer`**, and `/update-user` refuses `role` changes.
3. The browser gets a short-lived (15 min) JWT from `/api/auth/token` and calls Express with `Authorization: Bearer <token>` (`client/lib/api.js`).
4. Express (`server/src/middleware/auth.js`) verifies the signature against Better Auth's JWKS, plus the issuer, audience and expiry, then **reloads the user from MongoDB** (role and active status are never trusted from the token alone). `requireRole()` guards every router, and each query is scoped to the owner (customer id / operator id).
5. `client/proxy.js` (Next 16's middleware) protects `/dashboard`, `/operator` and `/admin`: no session → `/login?redirect=…`, wrong role → `/access-denied`, and logged-in users are sent away from `/login` and `/register`. The dashboard shell repeats the check on the client.
6. **Admin accounts are created only by the secure initial setup** (`npm run seed`, using env credentials). **Operators are created only by an admin** (`POST /api/admin/operators`). Deactivated operators have their sessions revoked and cannot sign in.

## Workflow and status rules

`REQUESTED → APPROVED → SCHEDULED → COLLECTED → AWAITING_PAYMENT → PAID → COMPLETED` (plus `REJECTED` and `CANCELLED`), with a **separate** payment status of `UNPAID / PENDING / PAID / FAILED`.

- Unit prices are copied onto each request when it is submitted; later category edits never change existing requests.
- Final fee = Σ(actual kg × saved price), **computed on the server only** (operators never enter an amount).
- Customers can cancel only while `REQUESTED / APPROVED / SCHEDULED`. Admins can reject, cancel or reassign before collection, and can't delete requests that have collection or payment records.
- Recycling: recyclable + non-recyclable must equal the actual weight (±0.01 kg), and a recycling center can optionally be selected. A request can be completed only after every category is `PROCESSED`.

### Payment safety (Challenge 4)
- The success page only passes the `session_id`. The server retrieves the session from Stripe and checks `payment_status`, amount, currency, request id and customer id before marking anything paid.
- Atomic `PENDING → PAID` update, a unique index on `transactionId`, and a **partial unique index allowing only one `PAID` payment per request**.
- Before a retry, older open sessions are checked: a session that was actually paid is finalised, otherwise it is expired. Cancelled or failed sessions set the payment status to `FAILED` and can be retried.
- Optional webhook `POST /api/payments/webhook` (signature-verified, re-fetches from Stripe, idempotent).

### Aggregations (Challenge 3)
`server/src/services/stats.js` uses a single `$facet` pipeline for collected waste by category, recyclable vs non-recyclable, monthly requests, monthly waste, monthly revenue (from payments), area-wise stats, recycling center performance and status distribution.

### Search / filter / pagination (Challenge 1)
Admin and operator lists support text search (request number, customer name/email), status and payment-status filters, date range, whitelisted sorting and pagination (`server/src/utils/requestQuery.js`).

---

## Local setup

Requirements: Node 20+ and a MongoDB **replica set** (MongoDB Atlas works out of the box; Better Auth uses transactions).

```bash
# 1. Backend
cd server
cp .env.example .env        # fill MONGODB_URI, Stripe, Gemini, Cloudinary keys
npm install
npm run seed                # creates admin + demo data
npm run dev                 # http://localhost:5000

# 2. Frontend
cd ../client
cp .env.example .env.local  # same MONGODB_URI; set BETTER_AUTH_SECRET, Google keys
npm install
npm run dev                 # http://localhost:3000
```

Both apps must use **the same MongoDB database**. `CLIENT_URL` (server) must equal `BETTER_AUTH_URL` (client), because Express verifies the JWT issuer and audience against it and fetches the JWKS from `${CLIENT_URL}/api/auth/jwks`.

### Third-party keys
- **Stripe**: test secret key `sk_test_…`. Test card `4242 4242 4242 4242`, any future date, any CVC. For the webhook, add the endpoint `<API>/api/payments/webhook` with events `checkout.session.completed`, `checkout.session.expired` and `checkout.session.async_payment_*`, then set `STRIPE_WEBHOOK_SECRET`.
- **Gemini**: `GEMINI_API_KEY` from Google AI Studio (`GEMINI_MODEL` defaults to `gemini-3.5-flash-lite`).
- **Cloudinary**: cloud name, API key and secret.
- **Google OAuth**: authorised redirect URI `<BETTER_AUTH_URL>/api/auth/callback/google`.

## Deployment (Vercel)
- `server/`: deploy as its own Vercel project (it includes `vercel.json` and exports the app from `src/app.js`). Set all `server/.env` variables, with `CLIENT_URL` set to the frontend URL.
- `client/`: deploy as a Next.js project. Set all `.env.local` variables, with `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` set to the frontend URL and `NEXT_PUBLIC_API_URL` to the backend URL.
- Run `npm run seed` once against the production database.

## Project map
```
server/src
  app.js, index.js           Express app + listener
  middleware/auth.js         JWT (JWKS) verification, role guard
  routes/                    public, customer, operator, admin, payments, ai, upload, notifications, profile
  services/                  stats (aggregations), stripe, cloudinary, notify
  models/                    User (Better Auth collection), Category, Area, RecyclingCenter, CollectionRequest, Payment, Notification
server/scripts/seed.js       secure admin setup + demo data
client/
  proxy.js                   route protection by role
  lib/auth.js, auth-client.js Better Auth server/client
  app/(public)/…             home, about, services, waste-categories, login, register, assistant, payment result, legal
  app/dashboard/…            customer dashboard
  app/operator/…             operator dashboard
  app/admin/…                admin dashboard
  app/not-found, error, global-error, unauthorized, access-denied
```

## Credits

Home page banner: [Yellow recycling bins out for collection](https://commons.wikimedia.org/wiki/File:Yellow_recycling_bins_out_for_collection.jpg) by AlphaLemur, Wikimedia Commons, CC0. Contact details and social links are set in `client/lib/site.js`.
