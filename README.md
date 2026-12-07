# বাজার পাঠাই — Bazar Pathai (Demo)

Hyperlocal marketplace prototype for Karimganj Upazila, Kishoreganj, Bangladesh. Built by **Nine Star Technologies**.

> **Demo Mode.** Everything runs in the browser with seed data stored in LocalStorage. No Supabase account, API keys or paid services are needed. All shops, people, prices, ratings, exchange rates and financial figures are **fictional demo data**. Payments are **simulated**, and the app never collects card numbers, PINs or real OTPs.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

Production build:

```bash
npm run build && npm start
```

You need Node.js 20.9 or newer.

## What's inside

| Area | Routes |
|------|--------|
| Customer marketplace | `/`, `/products`, `/products/[slug]`, `/categories/[slug]`, `/shops`, `/shops/[slug]`, `/farmers`, `/cart`, `/checkout`, `/order-success`, `/orders`, `/orders/[id]`, `/account`, `/wishlist`, `/support`, `/about`, `/privacy`, `/terms` |
| Expatriate shopping | `/expat` (country, demo FX estimates, family recipients), `/packages` (customisable packages) |
| Merchant | `/merchant`, `/merchant/orders`, `/merchant/products`, `/merchant/reports`, `/merchant/settings` |
| Farmer | `/farmer` |
| Delivery partner | `/delivery` |
| Super admin | `/admin`, `/admin/orders`, `/admin/payments`, `/admin/merchants`, `/admin/products`, `/admin/users`, `/admin/delivery`, `/admin/support`, `/admin/audit`, `/admin/settings` |
| PWA | `/manifest.webmanifest`, `public/sw.js`, `/offline` |

### Demo bar
The gold bar at the top of every page lets you:
- **switch role** (Customer, Expat customer, Merchant, Farmer, Delivery partner, Super admin)
- toggle **বাংলা / English**
- **reset** all demo data to the original seed

Inside the dashboards, a dashed "ডেমো" box lets you choose which shop, farmer or rider you are viewing as.

## The mandatory end-to-end scenario

1. Demo bar → **প্রবাসী গ্রাহক** (expat). Pick **ইরাক** on `/expat`.
2. Add products, for example মিনিকেট চাল and রুই মাছ, to the cart, then go to checkout.
3. Choose **আমেনা খাতুন (মা)**, pick a date, slot and message, and pay with the simulated international card.
4. The confirmation shows the order code and the delivery OTP (demo).
5. Demo bar → **বিক্রেতা**. On `/merchant/orders`, accept, prepare and mark the order ready. The order has items from two shops, so switch the shop selector and repeat for the second shop.
6. Demo bar → **ডেলিভারি কর্মী**. Accept the job, mark it picked up, then out for delivery, and enter the OTP.
7. Demo bar → **প্রবাসী গ্রাহক**. `/orders` now shows **ডেলিভারি সম্পন্ন** with the full timeline.
8. Demo bar → **সুপার অ্যাডমিন**. The payment appears on `/admin/payments` and the order (with commission) on `/admin/orders`.

Every step reads and writes the same order record.

## Testing

```bash
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # Vitest: money, pricing, coupons, and the 14-step scenario on the data layer
npm run build        # production build

# Browser run of the full scenario (needs Chrome/Chromium; set CHROME=/path/to/chrome if needed)
npm run build && npm start &
BASE=http://localhost:3000 npm run e2e

# Responsive screenshots at 360 / 768 / 1280 px
node scripts/screenshot.mjs http://localhost:3000 shots / /products /expat /cart
```

## Architecture

- **Next.js 16 App Router, TypeScript, Tailwind CSS v4.** The UI components in `src/components/ui` follow shadcn/ui conventions (`cva` + `cn`). They were written by hand so the project builds without the shadcn registry, and they can be swapped for CLI-generated ones later.
- **lucide-react** icons, **framer-motion** (light use), **react-hook-form + zod** (`src/lib/validation.ts`), **recharts**, and **sonner** toasts.
- **Data access layer:** `src/lib/db/ops.ts`. Pages never touch storage directly; they call functions like `placeOrder`, `advanceSellerOrder`, `riderAccept` and `confirmDelivery`. To move to Supabase, re-implement these as Server Actions or Postgres functions with the same names. See `docs/04_DATABASE_API.md`.
- **Money:** integer poisha everywhere (`src/lib/money.ts`). Percentages are basis points. No floating-point money arithmetic.
- **Multi-seller orders:** one order has one sub-order per seller. The parent status is derived from the sub-orders until a rider picks it up.
- **Fonts:** self-hosted Hind Siliguri and Inter through `@fontsource`, so there are no runtime calls to Google Fonts.

## Product photos

The prompt asks for real product photography. This build environment could not download images, so every product shows a **clearly labelled placeholder** (category icon + "ডেমো ছবি") instead. Fake photos and emoji are not used. To add real photos:

1. Put licensed photos in `public/products/` (for example `public/products/miniket-rice.jpg`).
2. Set `image: "/products/miniket-rice.jpg"` on the product in `src/lib/seed.ts`, or enter the path in the merchant product editor.

## Documentation

See `/docs`:
`01_PRD.md`, `02_TRD.md`, `03_APP_FLOW_UX.md`, `04_DATABASE_API.md`, `05_DEVELOPMENT_ROADMAP.md`, `06_QA_SECURITY_DEVOPS.md`.

## Production integration roadmap (summary)

1. Create Supabase staging and production projects. Turn the schema in `docs/04` into migrations, with RLS on every table.
2. Replace `src/lib/db/ops.ts` with Server Actions and the `place_order()` SQL function. Keep the same signatures.
3. Replace the demo role switcher with Supabase Auth (phone OTP). Remove the demo bar using `NEXT_PUBLIC_DEMO_MODE=false`.
4. Add payment adapters (COD, then bKash, Nagad, then a card gateway). Add signed webhooks and idempotency keys. This is subject to gateway approval, merchant eligibility and regulation.
5. Import official location data. Upload real product photos. Add SMS for OTP and notifications.
6. Do a legal review of the terms and privacy policy. Add monitoring and backups. Then work through the production readiness checklist in `docs/06`.

Do not deploy to production or connect real payment services without explicit authorization from Nine Star Technologies.
