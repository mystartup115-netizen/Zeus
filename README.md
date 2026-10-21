# Zeus storefront

A responsive fashion storefront built with Next.js, React, TypeScript and Tailwind CSS.

## Run locally

Requires Node.js 20.9 or newer. In PowerShell:

```powershell
cd "C:\Users\Niladri-PC\Documents\ChatGPT\Zeus"
npm.cmd ci
npm.cmd run dev
```

Open http://127.0.0.1:3000. Dependencies only need installing on initial setup or after the lockfile changes. Press Ctrl+C to stop the server.

## Production

```powershell
npm.cmd run build
npm.cmd start
```

To deploy on Vercel, connect the existing GitHub repository and use these settings:

| Setting | Value |
| --- | --- |
| Framework Preset | Next.js |
| Root Directory | Repository root (`./`), containing `package.json` and `src/` |
| Build Command | Default (uses the existing `build` script) |
| Output Directory | Default |
| Install Command | Default |

Do not select `src/` or `src/app/` as the Root Directory. Commit the complete `src/` and `public/` folders alongside the root configuration files before deploying. Styles live in `src/app/globals.css`; components and helpers live under `src/components/` and `src/lib/`.

No environment variables are required for this frontend demo. Generated folders (`node_modules/`, `.next/`, `out/`, `.vercel/`) and environment files are excluded by `.gitignore`. Keep `package-lock.json` committed for reproducible installs. There is no custom Vercel output or routing override.

## Project files

- `src/app/`: routes, layouts and global styles.
- `src/components/`: storefront screens and reusable components.
- `src/config/brand.ts`: brand name, wordmark and hero copy.
- `src/data/catalogue.ts`: products, collections and upcoming drops.
- `src/lib/`, `src/store/`, `src/types/`: catalogue access, pricing, local state and types.
- `public/images/`: WebP images used by the website and the image fallback.

The campaign and product images were generated for this project. They illustrate fictional inventory and contain no third-party sports-team or manufacturer marks.

## Demo behavior

Cart, wishlist, profile, addresses and reminder preferences are stored in this browser's local storage. Sign-in, orders, support and checkout are demonstrations; no backend authentication, payment processing or real orders are connected.

`ZEUS10` applies a demo discount of 10% on merchandise subtotals of at least ₹5,000, capped at ₹1,500. Shipping is free at ₹4,999 or above, otherwise ₹199.

The welcome screen appears once per browser tab session and can be replayed at `/welcome`. Clearing site storage resets the demo.
