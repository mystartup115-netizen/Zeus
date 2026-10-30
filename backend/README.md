# Zeus Backend (Phase 1 + 2 + 3)

Express 5 + TypeScript + PostgreSQL (Prisma 7) API for the Zeus storefront. All routes live under `/api/v1`.

**Included:** server foundation (CORS, Helmet, rate limiting, logging, centralized errors, health check), PostgreSQL database, products with size variants and stock, collections, categories, search/filter/pagination, seeding from the frontend catalogue, and customer accounts (register, login, logout, profile, change password) with server-side sessions.
**Not included yet:** cart, wishlist, addresses, orders, payments, admin, email verification, password reset. This is not yet a production-ready shopping backend.

## Requirements
- Node.js 20 or later, npm
- PostgreSQL 14 or later

## Setup

Run everything from the `backend/` directory.

1. Create two empty PostgreSQL databases: `zeus` (development) and `zeus_test` (integration tests only).
2. Configure and install:
   ```bash
   cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
   # edit DATABASE_URL in .env (and TEST_DATABASE_URL if you will run integration tests)
   npm ci                        # also runs `prisma generate`
   npm run db:deploy             # applies migrations to DATABASE_URL
   npm run db:seed               # loads the frontend catalogue (see "Seeding")
   npm run dev                   # http://localhost:4000/api/v1/health
   ```
   While developing schema changes use `npm run db:migrate` instead of `db:deploy`.

If PostgreSQL is unreachable or `DATABASE_URL` is missing, the server exits at startup with a clear message. If PostgreSQL goes down while running, catalogue endpoints return `503` and `/health` keeps working.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Development server / compile (also generates the Prisma client) / run compiled `dist/` |
| `npm run typecheck` | TypeScript check |
| `npm test` | Phase 1 health tests, then all vitest unit tests (Phase 2 + Phase 3); integration tests run too **if** `TEST_DATABASE_URL` is set, otherwise they are skipped |
| `npm run test:health` | Phase 1 HTTP tests (`tsx --test`), no database needed |
| `npm run test:unit` | Phase 2 unit tests, Prisma mocked, no database needed |
| `npm run test:integration` | Real-PostgreSQL tests; refuses to run without `TEST_DATABASE_URL` |
| `npm run db:deploy` / `db:migrate` / `db:generate` | Apply migrations / create a migration in dev / regenerate the Prisma client |
| `npm run db:seed` / `db:seed:sync` | Seed the catalogue (see below) |

## Configuration (`.env`)

- `PORT`: API port, default 4000.
- `NODE_ENV`: `development`, `test` or `production`.
- `CORS_ORIGINS`: comma-separated allowed frontend origins (e.g. `http://localhost:3000,https://your-frontend.example`). Set this to your real frontend origin before production use. Do not use a wildcard with credentials.
- `DATABASE_URL`: `postgresql://USER:PASSWORD@HOST:PORT/DATABASE`. Required to start the server.
- `SESSION_TTL_DAYS`: login lifetime in days, default 7.
- `SESSION_COOKIE_SAMESITE`: `lax` (default), `strict` or `none`. `none` only works with `NODE_ENV=production` (the server refuses to start otherwise).
- `TEST_DATABASE_URL`: separate database for integration tests. Its name must contain `test`; the Phase 2 catalogue test wipes its catalogue tables, the auth tests delete only users with `@auth-test.zeus.example` emails.

Never commit a real `.env`. `.env.example` contains examples only.

## Seeding

Reads the real frontend data from `../src/data/catalogue.ts` (override with `SEED_CATALOGUE_PATH`). It finds an exported array of products (items with `variants`) and an array of collections (items with `tagline`, in that file or another file in `src/data/`), and validates them first (integer prices, stock >= 0, no duplicate IDs or sizes).

| Command | Behaviour |
|---|---|
| `npm run db:seed` | **Create-only.** Missing rows are inserted; anything that already exists is left untouched, so edited prices and real stock are never overwritten. Safe to repeat. |
| `npm run db:seed:sync` | Also updates names, prices, images, etc. of existing seeded rows. **Stock is still untouched.** |
| `npx tsx prisma/seed.ts --sync --reset-stock` | Also resets stock to the catalogue numbers. Development only. |

Seeding refuses to run when `NODE_ENV=production` unless `SEED_ALLOW_PRODUCTION=true`. Nothing is ever deleted.
The seed loads `catalogue.ts` directly: type-only imports such as `import type { Product } from "@/types"` are fine; if the file uses runtime imports via the `@/` alias or image imports, point `SEED_CATALOGUE_PATH` at a plain data file.

## Data model

- `collections`: id, name, segment, tagline, image, sortOrder, timestamps.
- `products`: id (e.g. `legacy-jersey`), name, category, colour, **price (integer rupees)**, image, images[], description, material, rating `DECIMAL(2,1)`, reviews, `status` (`ACTIVE`/`DRAFT`/`ARCHIVED`), sortOrder, timestamps. Only `ACTIVE` products are public.
- `product_variants`: product, size, stock, sortOrder. `UNIQUE(productId, size)` and `CHECK(stock >= 0)`. Removed together with their product.
- Extra checks: price >= 0, rating between 0 and 5, reviews >= 0.

**The `noir` collection:** `noir-01` has `collection: "noir"` but no such collection exists. The product keeps `collectionKey = "noir"` (so the API still returns `"collection": "noir"` and `?collection=noir` finds it) with no foreign key (`collectionId = NULL`). `/collections` does not list `noir` and `/collections/noir` returns 404. When a real Noir collection is created later, run `db:seed:sync` (or set `collectionId`) to link it.

## API

Success: `{ "success": true, "data": ... }`. Error: `{ "success": false, "error": { "code", "message" } }`.
The health check keeps its Phase 1 format.

| Endpoint | Description |
|---|---|
| `GET /health` | Returns `{"status":"ok"}` |
| `GET /products` | Query: `q` (matches name, category, colour; case-insensitive; every word must match), `category`, `collection`, `page` (default 1), `limit` (default 12, max 50) |
| `GET /products/:id` | One product, 404 if missing |
| `GET /collections` | `data.items`: `id, name, segment, tagline, image` |
| `GET /collections/:id` | Collection fields plus `products: Product[]` |
| `GET /categories` | `data.items`: `[{ name, productCount }]` |

`GET /products` returns `data: { items: Product[], pagination: { page, limit, total, totalPages } }` in catalogue order. Each `Product` has exactly the frontend fields: `id, name, category, collection, color, price, image, images, variants[{size, stock}], rating, reviews, description, material`.

Invalid parameters (`page=0`, `limit=100`...) return `400 VALIDATION_ERROR`. Database problems never expose internals: `503 SERVICE_UNAVAILABLE` when unreachable, otherwise a generic `500`.

## Authentication (Phase 3)

Customers get a **server-side session**. After register/login the API sets one cookie; the browser sends it automatically. There are no tokens in JSON and nothing for the frontend to store.

| Endpoint | Auth | Description |
|---|---|---|
| `POST /auth/register` | no | Body `{ name, email, password }`. 201 + session cookie. 409 `EMAIL_ALREADY_REGISTERED` if taken. |
| `POST /auth/login` | no | Body `{ email, password }`. 200 + session cookie. 401 `INVALID_CREDENTIALS` with one generic message for wrong email *or* wrong password. |
| `POST /auth/logout` | no | Revokes the current session and clears the cookie. Safe to repeat. |
| `GET /auth/me` | yes | `data.customer = { id, name, email }`. 401 if not logged in. |
| `PATCH /auth/me` | yes | Body `{ name }`. Only the display name can change (email changes need email verification, not built yet). |
| `POST /auth/change-password` | yes | Body `{ currentPassword, newPassword }`. Revokes **all** the customer's sessions and clears the cookie; the customer must log in again. 400 `INVALID_CURRENT_PASSWORD` if wrong. |

Unknown fields are rejected with 400 (`"role": "ADMIN"` can never be sent). Public registration always creates a `CUSTOMER`; there is no endpoint that can create or promote an ADMIN. Auth responses send `Cache-Control: no-store`.

**Rules:** name 1-80 chars; email valid, max 254, stored lowercase/trimmed; password 10-128 characters (no composition rules, length matters most); the new password must differ from the current one. JSON bodies are limited to 100 KB.

### How it is secured

- **Passwords:** Argon2id (46 MiB memory, 1 iteration, 1 lane, OWASP minimum profile), random salt per hash. Old hashes are upgraded on login if the parameters ever change. When the email is unknown a dummy hash is still checked so response time does not reveal which emails exist.
- **Sessions:** 256-bit random token from `crypto.randomBytes`. Only its SHA-256 hash is stored (`sessions.tokenHash`); the raw token exists only in the customer's cookie. Sessions have an expiry (`SESSION_TTL_DAYS`, fixed, not extended) and a `revokedAt` timestamp. A customer's expired sessions are deleted at their next login.
- **Cookie:** `zeus_session`, `HttpOnly`, `Path=/`, `SameSite=Lax` by default. In production it is named `__Host-zeus_session` and is `Secure` (browsers then also refuse any `Domain` on it).
- **CSRF:** for every state-changing request (POST/PATCH/PUT/DELETE) the `Origin` header (or `Referer` if there is no `Origin`) must be one of `CORS_ORIGINS`, otherwise 403 `ORIGIN_NOT_ALLOWED`. A request carrying the session cookie but neither header is also rejected. On top of that come `SameSite` and JSON-only bodies. Applies to the whole `/api/v1` prefix, so future phases are covered automatically.
- **Rate limits:** register 10/hour per IP; failed logins 5 per 15 min per IP + email and 20 per 15 min per IP (successful logins don't count); wrong current password on change-password 10 per 15 min per IP. Over the limit: 429 `RATE_LIMITED`. Counters are in memory (see limitations).
- **Never exposed or logged:** password hashes, token hashes, raw tokens and passwords are not returned by any endpoint and not logged. `role` is never returned. Database errors become a generic 500/503.

### Deploying frontend and API on different origins

The Next.js frontend and this API usually live on different origins, so configure these together:

1. **Backend `.env`:** `CORS_ORIGINS=https://your-frontend.example` (exact origin, no trailing slash, no wildcard). This list is used both for CORS and for the CSRF origin check. `NODE_ENV=production` (enables `Secure` cookies and `trust proxy` for correct client IPs behind a proxy). The API must be served over HTTPS.
2. **Frontend requests:** every call to the API must use `credentials: "include"`:
   ```ts
   fetch("https://api.your-domain.example/api/v1/auth/me", { credentials: "include" });
   fetch(".../auth/login", { method: "POST", credentials: "include",
     headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
   ```
   The browser adds the `Origin` header by itself. Do not try to read or set the session cookie from JavaScript (it is `HttpOnly`). Don't store a customer ID, role or email on the client as proof of login: always ask `GET /auth/me`.
3. **Pick one of:**
   - **Same site (recommended):** e.g. `https://zeus.example` for the frontend and `https://api.zeus.example` for the API. Both are the same *site*, so the default `SESSION_COOKIE_SAMESITE=lax` works and `fetch` with `credentials: "include"` sends the cookie.
   - **Proxy through Next.js:** add a rewrite so the browser only talks to the frontend's origin (`/api/v1/*` forwarded to the backend). The cookie then belongs to the frontend's origin and `lax` works. `CORS_ORIGINS` must still contain the frontend origin, because the browser's `Origin` header is forwarded.
   - **Different sites** (e.g. `zeus.vercel.app` + `zeus-api.onrender.com`): set `SESSION_COOKIE_SAMESITE=none`. This makes the cookie third-party, and Safari and some Chrome/Firefox settings block third-party cookies, so logins can silently fail for some customers. It also removes SameSite as a CSRF layer (the Origin check is then the main defence). Use this only if you can't use the two options above.
4. **Local development:** frontend `http://localhost:3000`, API `http://localhost:4000` is the same site, so the defaults work with `CORS_ORIGINS=http://localhost:3000`.

### Known limitations

- Rate-limit counters live in server memory: they reset on restart and are not shared between several server instances (use a shared store such as Redis before scaling out).
- Registration reveals whether an email is already registered (409). That is normal without email verification; it is limited by the register rate limit. Login never reveals it.
- Emails are not verified and there is no password reset yet (both need email delivery).
- Password strength is length-based only (no breached-password check).
- Revoked session rows are kept (for auditing); only expired ones are deleted automatically.
- Argon2 `memoryCost` is 46 MiB per login/registration: size your server memory accordingly.

## Tests

- `tests/health.test.ts`: Phase 1 HTTP tests (health, JSON 404, malformed JSON).
- `tests/unit/`: Prisma mocked, no database. Phase 2: `catalogue.api.test.ts` (response shape, filters, pagination, validation, 404s, DB-failure handling). Phase 3: `auth.utils`, `auth.api` (validation, hashing, cookies, 401s, CSRF/origin, CORS), `auth.ratelimit`, `auth.cookies.production` (Secure / `__Host-` / SameSite=None).
- `tests/integration/`: real PostgreSQL. `catalogue.integration.test.ts` (seeded data, search/filter/pagination, noir, DB constraints, seed idempotency); `auth.integration.test.ts` (registration incl. duplicate race, login, rate limit, sessions expiry/revocation, profile update, password change revoking sessions, logout, privilege escalation, CSRF, no secrets in responses).

Run integration tests:
```bash
# 1. put TEST_DATABASE_URL in .env, 2. migrate that database, 3. run:
DATABASE_URL="$TEST_DATABASE_URL" npm run db:deploy      # PowerShell: $env:DATABASE_URL = "<test url>"; npm run db:deploy
npm run test:integration
```
`tests/fixtures/catalogue.ts` is placeholder data, not your real catalogue.

## Project layout

`src/server.ts` (process, DB check, shutdown) · `src/app.ts` (Express app and middleware) · `src/config/` (env, database client) · `src/routes/` · `src/controllers/` · `src/services/` · `src/validation/` (Zod) · `src/middleware/` (error handling, `requireAuth`, `trustedOrigin`, `authRateLimit`) · `src/utils/` (password, session token, cookies) · `prisma/` (schema, migrations, seed) · `tests/`
