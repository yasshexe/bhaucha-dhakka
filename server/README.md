# Bhaucha Dhakka API

NestJS + Prisma + PostgreSQL backend for the restaurant ordering platform.

## Local setup

1. Install Node.js 20 or newer.
2. From this directory, install dependencies:

   ```bash
   npm install
   ```

3. Create a PostgreSQL database named `bhaucha_dhakka`.
4. Copy `.env.example` to `.env` and update `DATABASE_URL`.
5. Generate Prisma Client and create the initial migration:

   ```bash
   npm run prisma:generate
   npm run prisma:migrate -- --name init
   ```

6. Start the API:

   ```bash
   npm run start:dev
   ```

Health check: `GET http://localhost:4000/api/health`

## Initial scope

- Multi-restaurant / branch-aware data model
- Dine-in tables with unique QR tokens
- Takeaway and dine-in order types
- Menu categories and items
- Order and payment lifecycle fields
- Idempotency key on orders to prevent duplicate submissions

The existing React + Vite customer website remains at the repository root. The API is isolated in `server/` so the current site is not disrupted.
