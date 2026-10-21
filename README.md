# Zeus — Version 1 storefront

A responsive, mobile-first fashion storefront built from the supplied eight-screen visual reference. Next.js App Router, TypeScript, Tailwind CSS v4, Lucide React and React Context. No backend, database, authentication service or payment processing.

## Run locally

Requires Node.js 20.9+ (tested with Node 24).

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. The welcome screen appears once per browser tab session and can be skipped. Replay it at `/welcome` or from Account settings.

```sh
npm run build
npm start
npm run typecheck
npm test
npm run test:e2e
```

The lockfile pins the installed dependencies. Dev and production builds use Next.js's supported Webpack path because Turbopack's PostCSS worker failed to launch in the original Windows environment. This does not affect the App Router or static rendering.

The browser suite uses **installed Google Chrome** (`channel: 'chrome'`); it does not require a Playwright browser download. If Chrome is unavailable, install it or change the Playwright configuration to a browser available on your machine. Screenshots and the HTML report are written to ignored `test-results/` and `playwright-report/` directories.

## Screens and routes

The only primary destinations, in order, are **Home, Originals, Upcomings, Cart, My Account**. Mobile/tablet has a fixed safe-area-aware bottom bar. Desktop displays the same five destinations in the header. Product, checkout, welcome and sign-in flows hide the mobile bar.

| Route | Experience |
| --- | --- |
| `/`, `/welcome` | Storefront and cinematic welcome |
| `/shop`, `/search` | Category banners, live search, category/collection product filters |
| `/product/[id]` | Gallery, sizes, mock stock, wishlist, share, cart and buy-now |
| `/originals`, `/collections` | Filterable editorial collections |
| `/upcomings` | Dated drop previews and local reminder preferences |
| `/cart` | Quantities, removal, confirmed clear-all, coupon and computed totals |
| `/wishlist` | Saved items, recent history and product options |
| `/checkout` | Address selection, demo payment choices and checkout review |
| `/account`, `/signin` | Demo profile and local sign-in/registration |
| `/account/settings`, `/account/addresses` | Profile preferences and address CRUD |
| `/account/orders`, `/account/orders/demo-001` | Explicitly labelled sample order and details |
| `/account/payments`, `/account/membership` | Payment and membership previews |
| `/account/help`, `/account/about` | FAQ, unsent support request preview and brand story |
| Unknown paths | Custom not-found page |

## What is mocked

- Catalogue, prices, stock, ratings, reviews, drop dates, sample policies and order history are illustrative.
- The initial Alex Morgan profile is a sample identity, not a signed-in server user.
- All profile, address, cart, wishlist, recently viewed, coupon and reminder data stays in `localStorage` under `zeus-store-v1`. The welcome flag uses `sessionStorage`.
- No passwords are collected. Sign-in and registration create the same local profile; neither authenticates an identity.
- Reminder controls save interest locally; they send no push notifications or email. Support requests are validated but neither sent nor saved.
- Checkout only reviews an address, bag and payment-method preference. It never collects card credentials or UPI IDs, takes payment, places orders, clears the cart or creates a fake successful transaction.
- `ZEUS10`: 10% demo discount on a merchandise subtotal of at least ₹5,000, capped at ₹1,500. The discount becomes zero if the current subtotal falls below eligibility. Shipping is free at ₹4,999+, otherwise ₹199; an empty cart has no shipping charge.
- Quantity is limited to the smaller of available variant stock or five units. Unavailable sizes are disabled. Restored cart data is validated and deduplicated.
- Storage failures show a notice and preserve a usable in-memory experience. Clearing site storage resets the demo.

## Structure and future backend handoff

```text
src/app/                   Next layouts, route dispatch, loading/error/404, visual tokens
src/components/layout/     Responsive shell and home header
src/components/navigation/ Exactly five shared primary destinations
src/components/product/    Product cards, grids and collection banners
src/components/cart/       Cart lines, quantity controls and order totals
src/components/ui/         Buttons/styles, modal, image fallback and UI primitives
src/components/screens/    Independent screen components and supporting flows
src/config/brand.ts         Brand name, optional logo, hero copy and tagline
src/data/catalogue.ts       Typed local products, variants, collections and drops
src/lib/catalogue-service.ts Single catalogue lookup/filter boundary
src/lib/commerce.ts         Pure pricing, coupon, stock and persisted-cart validation
src/store/store.tsx         Context, local persistence and UI actions
src/types/                 Domain types
public/images/             Original campaign and catalogue assets
tests/                     Commerce unit tests and browser acceptance tests
```

The App Router's catch-all page resolves an explicit allowlist of screens and statically generates every known route and product. Unknown routes call `notFound()`. There are no route handlers or server actions.

For Claude's backend integration:

1. Replace `catalogue-service.ts` with an API adapter using the same `Product`, `Variant` and `Collection` contracts. Its current interface is synchronous because it reads in-memory data. For HTTP access, load catalogue responses through server route components or a client query/cache layer and pass the typed data into the existing UI. Do not sprinkle fetch calls throughout product cards.
2. Replace local profile persistence with the chosen authentication client. Local demo identity is not an authorization boundary.
3. Move price, stock, coupon, shipping and checkout authority to the server; retain the pure frontend calculations only for display. Add server reservation/revalidation before any real purchase.
4. Connect address and cart operations through a service interface behind the store, deciding how anonymous local carts merge into signed-in carts.
5. Replace sample orders with authenticated order queries. Add the payment provider's hosted/tokenized flow; never store card credentials in this state.
6. Connect reminder/support preferences only after the relevant services and consent flows exist. Replace demo copy and remove demo labels only when the corresponding operations are real.

## Visual assets and customization

Brand configuration lives in `src/config/brand.ts`; product and collection copy lives in `src/data/catalogue.ts`. The wordmark is text, styled to match the italic reference; a logo path can be supplied centrally. Original photography was generated with the built-in image generation tool for this project. It contains no third-party sports-team or manufacturer marks. Asset prompts and provenance are documented in `docs/assets.md`.

This follows the supplied design's black-and-white palette, compact mobile composition, circular categories, three-column featured grid, editorial banners, restrained corners and five-tab navigation. Desktop adapts the layout into a wider editorial storefront. The reference's Jordan-branded examples were intentionally replaced with fictional Legacy products.

Accessibility includes labelled icon controls, native dialog focus containment and Escape handling, keyboard focus styles, semantic form labels, announced validation/status messages, a skip link and reduced-motion styles. Responsive acceptance widths are 320, 375, 390, 430, 768, 1024 and 1440 pixels.

See `docs/verification.md` for the final test results and scope.
