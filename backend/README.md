# Zeus API - Phase 1

Independent Express 5 + TypeScript backend foundation for the Zeus storefront.

## Requirements
- Node.js 20 or later
- npm

## Getting started

Run from the `backend/` directory:

```bash
npm ci
cp .env.example .env
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env`.

The development server defaults to http://localhost:4000.
Check health at http://localhost:4000/api/v1/health (response: `{"status":"ok"}`).

## Checks

```bash
npm run typecheck
npm test
npm run build
npm start
```

The start command executes compiled JavaScript from `dist/`.

## Configuration

- `PORT`: API port; defaults to 4000.
- `NODE_ENV`: `development`, `test`, or `production`.
- `CORS_ORIGINS`: comma-separated allowed frontend origins (e.g. `http://localhost:3000,https://your-frontend.example`).
  Set this to your actual deployed frontend origin before production use. Do not use a wildcard with credentials.

Never commit real `.env` files or secrets. `.env.example` contains examples only.

## Scope of Phase 1

Includes server setup, CORS, security headers, rate limiting, JSON parsing, error handling,
shutdown handling, the health endpoint, and HTTP tests. It does **not** implement
databases, login, products, orders, or payments.

Backend entry points:
- `src/server.ts`: process listener
- `src/app.ts`: Express application and middleware
- `src/routes/`: API routing
- `src/controllers/`: HTTP handlers
- `src/services/`: domain helpers
- `tests/`: Node tests via `tsx --test`

This service is **not yet a production-ready shopping backend**.

## Next phase

Add PostgreSQL + Prisma, migrations, seeded products/collections, and read-only catalogue
endpoints compatible with the frontend's `src/types/index.ts`.
