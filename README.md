# Mini Shop

A mini e-commerce application with Stripe Checkout (test mode only), built for the Full-Stack Developer technical assessment.

## Tech stack

- **Frontend:** Next.js 16 (App Router), React, TypeScript, Tailwind CSS
- **Backend:** Next.js API routes (Node.js runtime)
- **Database:** PostgreSQL (hosted on Neon) with Prisma 6
- **Payments:** Stripe Checkout, test mode
- **Auth:** custom JWT (`jose`) in an httpOnly cookie, passwords hashed with `bcryptjs`
- **Validation:** Zod

## Features

- Register, login, logout, protected order history
- Product catalog loaded from the database, with search and pagination
- Shopping cart (add/remove, change quantity, totals), stored in localStorage
- Stripe Checkout redirect with success and cancel pages
- Verified Stripe webhooks that mark orders paid
- Order history per user (order ID, items, amount, date, payment status)
- Admin dashboard: total orders, successful revenue, recent purchases, payment statuses

## Installation

Requirements: Node.js 20.9 or newer, a PostgreSQL database (a free Neon project works), a Stripe account in test mode, and the [Stripe CLI](https://docs.stripe.com/stripe-cli).

```bash
npm install
npx prisma generate
```

### Environment variables

Copy `.env.example` to `.env` and fill in the values:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Random string of at least 32 characters |
| `APP_URL` | Base URL of the app, `http://localhost:3000` locally |
| `STRIPE_SECRET_KEY` | Stripe **test** secret key (`sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Signing secret printed by `stripe listen` (`whsec_...`) |
| `SEED_ADMIN_PASSWORD` | Password for the seeded admin account |

`.env` is git-ignored. Never commit real keys.

### Database

```bash
npx prisma migrate deploy
npx prisma db seed
```

The seed creates 2 users and 6 products.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@example.com` | value of `SEED_ADMIN_PASSWORD` (default `Admin12345!`) |
| Customer | `customer@example.com` | `Customer12345!` |

## Running

Use three terminals.

**1. The app**

```bash
npm run dev
```

**2. The Stripe webhook listener**

```bash
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired,payment_intent.payment_failed --forward-to localhost:3000/api/webhooks/stripe
```

Copy the `whsec_...` it prints into `STRIPE_WEBHOOK_SECRET` in `.env`, then restart `npm run dev`.

**3. Test a payment**

Open http://localhost:3000, log in as the customer, add products to the cart, and check out.

| Card | Result |
| --- | --- |
| `4242 4242 4242 4242` | Payment succeeds |
| `4000 0000 0000 0002` | Card is declined |

Use any future expiry date and any CVC. After a successful payment, the success page shows "Payment confirmed" once the webhook has been processed (refresh if it still says "Processing").

### Replaying a webhook event (duplicate test)

```bash
node --env-file=.env scripts/replay-webhook.mjs evt_YOUR_EVENT_ID
```

This sends the same signed event twice. Both deliveries return `duplicate: true` and the order is not changed again.

## API endpoints

| Method | Endpoint | Purpose | Access |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Register account | Public |
| POST | `/api/auth/login` | Authenticate user | Public |
| POST | `/api/auth/logout` | Clear session | Public |
| GET | `/api/auth/me` | Current user | Public (returns null if logged out) |
| GET | `/api/products` | List products (`q`, `page`, `pageSize`) | Public |
| POST | `/api/checkout` | Create order and Stripe Checkout Session | Logged in |
| POST | `/api/webhooks/stripe` | Verify and process Stripe events | Stripe signature |
| GET | `/api/orders` | Current user's orders | Logged in |
| GET | `/api/admin/stats` | Admin statistics | Admin only |

## Architecture and security notes

**Database design.** `User`, `Product`, `Order`, `OrderItem`, `Payment` and `WebhookEvent`. An order stores the Stripe session ID, and each order has one payment record. Order items snapshot the product name and unit price at purchase time, so later price changes do not alter past orders.

**Trusted prices.** The client sends only product IDs and quantities. The server reads prices from the database, calculates the total, and creates the Stripe session from those values. Secret keys exist only in server code and environment variables.

**Payment correctness.** `POST /api/checkout` creates the order as `PENDING`. Only a verified webhook marks it `PAID`. The success page just displays the current status and never changes it. The webhook also checks that the amount and currency in the event match the order before marking it paid.

**Webhook safety.**
- The signature is verified against the raw request body with `STRIPE_WEBHOOK_SECRET`. Invalid or missing signatures return 400.
- Idempotency: each Stripe event ID is stored as the primary key of `WebhookEvent`. Inside one database transaction, the insert is skipped if the ID already exists, so a repeated delivery does nothing.
- The status update `PENDING -> PAID` is conditional, so even concurrent deliveries can flip an order only once.
- Failed processing returns 500 so Stripe retries, and the transaction rolls back.

**Authentication.** Passwords are hashed with bcrypt. The session is a signed JWT in an httpOnly, sameSite=lax cookie (secure in production). Every request re-loads the user from the database, so the role is never trusted from the token.

**Authorization.**
- `/api/orders` and the orders page query only the logged-in user's orders.
- `/api/admin/stats` returns 401 if not logged in and 403 for non-admins. The admin page shows "Access denied" to non-admins.

**Validation and errors.** Request bodies and query strings are validated with Zod. A shared error handler returns clean JSON errors and logs unexpected ones.

## Tested scenarios

- Successful payment (`4242...`): order becomes `PAID`, payment `SUCCEEDED`
- Declined card (`4000 0000 0000 0002`): order never becomes `PAID`
- Cancelled checkout: order stays `PENDING`
- Duplicate webhook delivery: no second payment, order unchanged
- A user cannot see another user's orders
- A non-admin cannot open `/admin` or `/api/admin/stats`

## Screenshots

![Catalog](screenshots/01-catalog.png)
![Stripe checkout](screenshots/02-checkout.png)
![Payment confirmed](screenshots/03-payment-confirmed.png)
![Order history](screenshots/04-orders.png)
![Admin dashboard](screenshots/05-admin.png)

## Incomplete features and limitations

- No automated test suite yet (scenarios above were tested manually)
- No live deployment
- Cart is stored in the browser (localStorage), not on the server
- No email notifications or refunds
- Admin dashboard shows the 10 most recent orders without pagination