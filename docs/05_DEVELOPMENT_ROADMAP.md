# 05 — Development Roadmap

## 1. Phases & milestones

| Phase | Scope | Milestone / exit criteria | Status (demo) |
|-------|-------|---------------------------|---------------|
| 1 Planning | Six docs, architecture | Docs reviewed | ✅ |
| 2 Foundation | Scaffold, design system, layouts, types, mock data layer, i18n, demo role switcher | App builds; seed data loads; role switch works | ✅ |
| 3 Customer marketplace | Home, catalog, search/filter, shops, farmers, product detail, cart, checkout, orders, account, wishlist, support | Local COD order can be placed and tracked | ✅ |
| 4 Expatriate shopping | Country select, FX estimates, recipients, packages, schedule, message, simulated card payment | Mandatory scenario steps 1–7 | ✅ |
| 5 Dashboards | Merchant, farmer, delivery, admin | Scenario steps 8–14 | ✅ |
| 6 Integration | Shared persisted store; status derivation; commissions | Same order visible in every role | ✅ |
| 7 Testing | Unit + scenario tests, lint, typecheck, build, responsive screenshots | All green | ✅ |
| 8 Final review | Accessibility pass, labels for simulated features, README | Demo-ready | ✅ |

## 2. Feature priorities (MoSCoW for production MVP)

- **Must:** catalog, cart, COD + one wallet, expat card payment, recipients, order tracking, merchant/rider/admin flows, RLS, audit log, Bengali UI.
- **Should:** packages, coupons, farmer dashboard, reviews, PWA install, English UI.
- **Could:** subscriptions, sponsored listings, scheduled recurring packages, SMS notifications to family.
- **Won't (this release):** prescription pharmacy, live GPS, chat, multi-upazila.

## 3. Implementation checklist (production integration)

- [ ] Create Supabase staging + production projects
- [ ] Translate `04_DATABASE_API.md` into SQL migrations (`supabase/migrations`)
- [ ] Implement RLS policies + tests with `pgTAP`
- [ ] Write `place_order()` and status transition functions
- [ ] Import official location data for Karimganj Upazila
- [ ] Replace `src/lib/db/*` mock implementations with Server Actions calling Supabase
- [ ] Replace demo role switcher with Supabase Auth (phone OTP)
- [ ] Payment adapters: COD → bKash → Nagad → card gateway (subject to merchant eligibility, gateway approval and regulation)
- [ ] Webhook handlers with signature verification + idempotency
- [ ] Upload real product photography to Storage
- [ ] SMS notifications (order placed, out for delivery, OTP to recipient)
- [ ] Error monitoring (e.g. Sentry), analytics (privacy-respecting)
- [ ] Legal review of terms, privacy, refund policy

## 4. MVP release plan

1. **Internal alpha (2–3 weeks):** staff + 3 friendly merchants, COD only, one zone.
2. **Closed pilot (4–6 weeks):** 10–15 merchants, 3–5 farmers, 3 riders, invited expat families; one wallet + card gateway in test/live per approval.
3. **Public launch in Karimganj:** all zones in the upazila, marketing to expat communities.

Durations are planning estimates, not commitments.

## 5. Future expansion

- Add neighbouring upazilas by inserting location + zone data and onboarding sellers.
- District-level hubs; inter-upazila delivery.
- Native Android wrapper (TWA) once PWA usage is proven.
- Merchant subscription tiers and promoted placement auctions.
- Recurring family packages billed monthly to expats.
