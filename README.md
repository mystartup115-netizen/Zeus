# ZEUS storefront and API

The existing Next.js storefront now uses the supplied Phase 1–3 Express/Prisma backend for catalogue data and customer accounts. Product images, layout, styles and the five primary navigation entries are retained. See [INTEGRATION-STATUS.md](INTEGRATION-STATUS.md) for verified results and pending deployment work.

## Run locally

Use Node.js 24 and PostgreSQL 17. Install each application's dependencies separately from the repository root:

```powershell
npm ci
npm ci --prefix backend
```

Copy `.env.example` to `.env.local` and `backend/.env.example` to `backend/.env` only if the destination does not already exist. Set `DATABASE_URL` in `backend/.env` to your local application database. Keep credentials out of Git.

From `backend/`, apply migrations and seed the local catalogue:

```powershell
npm run db:deploy
npm run db:seed
npm run dev
```

In a second terminal at the repository root:

```powershell
npm run dev
```

Open http://127.0.0.1:3000. The frontend calls its own `/api/v1` proxy, which forwards to the server-only `BACKEND_URL`. The backend's `CORS_ORIGINS` must include the exact frontend origin. Stop each development server with Ctrl+C.

## Verification

Frontend: `npm run typecheck`, `npm test`, `npm run build`.

Backend, from `backend/`: `npm run typecheck`, `npm run build`, `npm test`. PostgreSQL integration tests require a **separate disposable database** in `TEST_DATABASE_URL`; migrate that database first. These tests delete test data. Never point them at the application or production database.

Browser tests: run both local servers, then `npm run test:e2e` from the root. Tests use installed Google Chrome, desktop/mobile viewports, and disposable accounts. `E2E_BASE_URL` selects another explicitly approved test target. Screenshots/reports stay in ignored `test-results/`. Browser tests and deployment are currently pending at the user's request.

## Hosting configuration

The intended deployment keeps the existing Vercel frontend and uses a Render Node web service plus Render PostgreSQL in Singapore. `render.yaml` is prepared, but no ZEUS Render resources have been created and this integration has not been pushed or deployed.

Vercel uses Next.js, repository root `./`, and default install/build/output settings. Set server-only variables:

- `BACKEND_URL`: the actual HTTPS Render API origin, once created.
- `FRONTEND_ORIGIN`: `https://zeus-eight-inky.vercel.app` for the existing production domain.

Preview deployments need their own exact trusted frontend origin and matching backend CORS allowlist; production environment values should not silently authorize arbitrary previews. Redeploy after changing environment variables.

The browser always calls the Vercel origin. The proxy preserves HttpOnly, Secure, Path=/, SameSite=Lax and `__Host-` session-cookie attributes. Both proxy and backend check mutation origins. Customer identity is restored with `/auth/me`; tokens are never placed in localStorage.

Render builds from the repository root so the existing seed can read `src/data/catalogue.ts`. Dependencies/build output remain under `backend/`. The start command runs safe Prisma deployment migrations and migration status before starting the API. Health path: `/api/v1/health`.

For the deliberately authorized initial seed of a verified empty Render database, set `SEED_ALLOW_PRODUCTION=true`. The prepared start command runs the existing create-only seed twice, allowing idempotence verification. After checking logs, counts, variants and API responses, set it back to `false` and redeploy. Do not use sync/reset-stock options, migration reset, or integration tests on production. Keep `TEST_DATABASE_URL` out of Render.

Free Render PostgreSQL expires after 30 days and has no managed backups; free web services can sleep after inactivity. This configuration is for evaluation, not durable customer operations. No paid resources are authorized.

## Supported and preview features

- Database-backed products, categories, collections, search, filtering and pagination.
- Registration, login, session restoration, profile name changes, password changes with session revocation, and logout.
- Browser-local bag, wishlist, recent items, addresses and reminder/preferences. These are shared by people using the same browser, not synchronized with customer accounts.
- Checkout, orders, payment methods, membership and support submission remain explicitly marked previews. No payment is collected and no order is placed.

Server carts, wishlists, addresses, orders, payments, inventory administration, email verification and password recovery are future backend work. `ZEUS10` remains a browser-local demo discount. Upcoming drops and campaign copy remain editorial frontend data; `src/data/catalogue.ts` also supplies the create-only database seed, not a catalogue fallback.

Generated dependencies, build output, environment files, test reports, `.vercel/`, and `.local/` test databases/tools are ignored. Keep both lockfiles, migrations, source, assets and tests in source control.
