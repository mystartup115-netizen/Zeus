# Version 1 verification

Verified on Windows, 21 October 2026, with Node 24 and installed Google Chrome.

## Results

- **Production build:** `npm run build` succeeds using Next.js 16.4.2 / Webpack. All known routes are statically generated (28 generated pages including framework pages).
- **TypeScript:** strict type checking succeeds, including the browser test source.
- **Commerce tests:** all 4 tests pass; they cover subtotal/shipping math, capped coupon discounts, eligibility changes, invalid stored items, duplicate variants, stock limits and combined catalogue filters.
- **Browser acceptance:** all 14 Playwright tests pass. The suite covers the exact five navigation items, focused views, required sizes, stock availability, add/buy actions, quantities, persisted cart/wishlist, coupon validation, clear confirmation, search, collections, recently viewed, addresses, demo checkout review, local profile/reminders, gallery controls, unknown products and corrupt storage recovery.
- **Responsive checks:** 320, 375, 390, 430, 768, 1024 and 1440 pixels. At every width, 13 routes were checked for horizontal page overflow and failed images. Route screenshots were saved for visual review.
- **Accessibility:** axe-core WCAG 2 A/AA and 2.1 AA scans pass on 10 core screens and the address dialog. Keyboard checks confirm dialog focus wrapping and focus restoration on Escape with reduced motion enabled. The product gallery is focusable and supports arrow keys as well as touch swiping and dot controls.

## Visual review

The attached reference guided the mobile layouts, five-tab bar, circular categories, compact product grid, vertical lists and account panel. Original unbranded photography replaces the reference's third-party merchandise. Wide layouts use the same design language with larger grids and the same five primary navigation destinations.

Saved previews:

- `docs/previews/mobile-reference-board.png`: eight corresponding mobile screens, with sample cart/wishlist contents.
- `docs/previews/desktop-home.png`: desktop storefront.

Recreate them with the local preview running:

```sh
node scripts/capture-previews.mjs
```

## Scope and environment notes

- Browser testing was performed in installed Chrome. Safari, Firefox, physical-device touch behavior and assistive-technology sessions were not separately tested. Automated accessibility checks supplement, but do not replace, manual accessibility testing.
- Tests validate local mock flows. There is no backend, real sign-in, real order submission, payment, notification delivery or support-message delivery to verify.
- The sandbox blocked npm/DNS and localhost access. Dependency installation, final builds and browser tests ran with approved access outside it. A new Playwright Chromium download was declined and was not required; the suite uses already-installed Chrome.
- Turbopack's PostCSS child process failed even outside the sandbox; the supported Webpack build path compiled and generated the production pages successfully.
- Source PNGs are retained; the UI loads smaller WebP copies. A local SVG fallback is provided for unavailable images.
