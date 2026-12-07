# 02 — Technical Requirements Document (TRD)

## 1. Technology stack

| Layer | Demo (this repo) | Production target |
|-------|------------------|-------------------|
| Framework | Next.js 16 App Router, TypeScript | same |
| Styling | Tailwind CSS v4, shadcn-style components (hand-written in `src/components/ui`, same API conventions: `cva`, `cn`) | same |
| Icons / motion | lucide-react, framer-motion (sparingly) | same |
| Forms | react-hook-form + zod | same, schemas shared with server |
| State | zustand store persisted to LocalStorage | TanStack Query or RSC fetching over Supabase |
| Data | Mock repository (`src/lib/db`) with seed data | Supabase PostgreSQL + RLS |
| Auth | Simulated role switcher (Demo Mode) | Supabase Auth (phone OTP + email), server-side role checks |
| Storage | Static assets in `/public` | Supabase Storage buckets (`product-images`, `shop-logos`) |
| Payments | Simulated adapter (success / pending / failed) | Payment adapters: bKash, Nagad, local gateway, international card gateway, COD |
| Charts | recharts | same |
| PWA | Web manifest + hand-written service worker | same, with background sync for drafts only |

> Note on shadcn/ui: the shadcn CLI fetches component sources from its registry at install time. The demo ships equivalent components written in the same style so it builds offline. They can be swapped for CLI-generated versions without API changes.

## 2. System architecture

```mermaid
flowchart LR
  subgraph Client[Browser / PWA]
    UI[Next.js pages & components]
    Store[(zustand store)]
    Repo[Repository interface]
  end
  UI --> Store --> Repo
  Repo -->|demo| Mock[(LocalStorage mock DB)]
  Repo -->|production| API[Next.js Route Handlers / Server Actions]
  API --> SB[(Supabase Postgres + RLS)]
  API --> Pay[Payment adapters]
  Pay -->|webhooks| API
  API --> Storage[(Supabase Storage)]
```

The UI never touches LocalStorage directly. All reads/writes go through `src/lib/db/*` functions (`placeOrder`, `advanceSellerOrder`, `assignRider`, ...). In production these functions call Server Actions/Route Handlers instead; the page code does not change.

## 3. Frontend architecture

```
src/
  app/                 routes (customer, expat, dashboards)
  components/
    ui/                design-system primitives (Button, Card, Input, Badge, ...)
    layout/            Header, BottomNav, Footer, DemoBar, DashboardShell
    shop/              ProductCard, ProductImage, CategoryGrid, PriceTag ...
  lib/
    types.ts           domain types (mirror of DB schema)
    money.ts           integer-poisha helpers, BDT formatting, Bengali digits
    i18n.tsx           language provider, t(bn, en)
    seed.ts            fictional demo data
    store.ts           persisted zustand store (DB + session)
    db/                repository functions = data access layer
    pricing.ts         cart totals, coupon, delivery & service fee, commission
    payments.ts        PaymentAdapter interface + simulated adapter
```

- Client components for interactive pages; layout is a server component.
- Hydration guard (`useHydrated`) prevents mismatch between server HTML and LocalStorage state.
- Fonts self-hosted via `@fontsource` (no runtime call to Google Fonts).

## 4. Backend architecture (production)

- **Route Handlers** under `/api/*` for webhooks (payments) and public reads that need caching.
- **Server Actions** for mutations from authenticated pages (place order, update stock, advance status).
- Each action: validate input with the shared zod schema → resolve user from Supabase session → check role & ownership → write within a transaction → append `order_status_history` and `audit_logs`.
- Order placement is a Postgres function (`place_order(payload jsonb, idempotency_key text)`) so stock decrement, order, merchant sub-orders, items and payment intent are created atomically.

## 5. Authentication strategy

- Customers: phone number + OTP (Supabase Auth SMS provider) — matches local usage patterns.
- Staff (admin), merchants, riders: phone/email + OTP, optional TOTP for admin.
- Roles stored in `user_roles`; JWT custom claim `roles` populated by an auth hook, but **every authorization decision is re-checked in the database through RLS** and in server code. Frontend role checks are cosmetic only.
- Demo: a role switcher stores `{role, userId}` in LocalStorage. Clearly labelled “Demo Mode”.

## 6. Security requirements

See `06_QA_SECURITY_DEVOPS.md` for test plans. Summary:
- zod validation at every server boundary; React escapes output (no `dangerouslySetInnerHTML` with user content).
- Parameterized queries via Supabase client / SQL functions — no string-built SQL.
- Server Actions have built-in origin checks; Route Handlers that mutate require auth + same-site cookies; webhooks verify HMAC signatures.
- Rate limiting on OTP, login, checkout, coupon endpoints (e.g. Upstash/Redis or Postgres token bucket).
- Service-role key only in server env; never prefixed `NEXT_PUBLIC_`.
- Payment status changes only from verified gateway callbacks or server-side verification calls; idempotency keys on payment and order creation.
- Recipient address columns protected by RLS; riders see the address only while assigned.

## 7. Performance requirements

- Target LCP < 2.5s on a mid-range Android over a 4G connection; usable on 3G.
- Route-level code splitting (App Router default); charts only loaded on admin routes.
- Images: `next/image` with explicit sizes, WebP/AVIF, lazy below the fold.
- Static assets cached by service worker; API responses not cached offline.

## 8. Scalability strategy

- Location hierarchy (country → division → district → upazila → municipality/union → ward → village → market → delivery zone) allows new upazilas by data, not code.
- Sellers and zones are keyed to locations; delivery fees are per zone in `delivery_zones`.
- Read-heavy catalog served with ISR/caching; writes go through Postgres functions.
- Payment adapters registered by key; a new gateway is a new adapter class.
- Settings (commission, fees, exchange rates) live in `platform_settings` and are versioned through `audit_logs`.

## 9. Deployment architecture

```mermaid
flowchart TB
  Dev[GitHub repo] -->|PR| CI[CI: lint, typecheck, test, build]
  CI -->|main| Preview[Vercel preview]
  Preview -->|manual promote| Prod[Vercel production]
  Prod --> SBP[(Supabase production project)]
  Preview --> SBS[(Supabase staging project)]
```

- Separate Supabase projects for staging and production; migrations via `supabase db push` from CI.
- Environment variables per environment (see `.env.example`).
- No production deployment or real payment connection without explicit authorization from Nine Star Technologies.
