# SalonBook Server

REST API for **SalonBook**, a salon appointment booking platform.

## Features

- Better Auth (email/password + Google) with JWT plugin; Express verifies JWTs via JWKS
- Server-side role (admin/customer) and blocked-user checks on every protected API
- Services: public search, category filter, price sort; admin CRUD and activate/deactivate
- ImgBB image upload (admin-only service images)
- Appointments with database-level double-booking protection
- Stripe Checkout + signature-verified, idempotent webhook (only the webhook marks payments Paid)
- Read-only transactions, dashboard stats, secure admin seed script

## Tech Stack

Node.js, Express 5, TypeScript, MongoDB, Better Auth, jose, Stripe, Zod, Multer

## Installation

    npm install
    copy .env.example .env   (then fill in the values)

## Run locally

    npm run dev
    npm run seed:admin
    npm run seed:services
    stripe listen --forward-to localhost:5000/api/webhooks/stripe

## Production

    npm run build
    npm start

## Environment variables (names only)

PORT, MONGODB_URI, DB_NAME, CLIENT_URL, SERVER_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL,
GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET,
IMGBB_API_KEY, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD

## Links

- Live API: <https://salonbook-server-pied.vercel.app>
- Server repo: <https://github.com/mbhnahid2024-dot/salonbook-server.git>
- Client repo: <https://github.com/mbhnahid2024-dot/salonbook-client.git>
- Live site: <https://salonbook-client-xi.vercel.app>
