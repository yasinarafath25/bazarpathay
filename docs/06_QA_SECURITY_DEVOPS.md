# 06 — QA, Security & DevOps

## 1. Testing strategy

| Level | Tool | Scope |
|-------|------|-------|
| Unit | Vitest | money helpers, pricing (subtotal, coupon, fees, commission), status derivation |
| Scenario | Vitest against the mock repository | Mandatory 14-step end-to-end scenario on shared order data |
| UI smoke / visual | Playwright (Chromium) | Key routes render at 360 / 768 / 1280 px; screenshots |
| Static | ESLint, `tsc --noEmit` | every commit |
| Build | `next build` | every commit |
| Production (later) | pgTAP for RLS; Playwright E2E against staging | before each release |

Run locally:
```bash
npm run lint && npm run typecheck && npm test && npm run build
```

## 2. Functional test checklist

- [ ] Search returns matches in Bengali and English names
- [ ] Category, price, shop filters combine correctly
- [ ] Cart totals: subtotal, coupon (percent with cap, flat, min order), delivery fee by zone, expat service fee
- [ ] Failed payment does not create a paid order; pending payment shows “pending”
- [ ] Multi-seller order creates one sub-order per seller
- [ ] Seller reject → that sub-order rejected; if all rejected → order rejected
- [ ] Rider cannot mark delivered with wrong OTP
- [ ] Reorder copies available items to cart
- [ ] Admin settings change affects new orders only
- [ ] Reset demo data restores seed

## 3. Security testing

- Authorization matrix test: for each role × endpoint, expect allow/deny.
- RLS tests: customer A cannot read customer B's recipients/orders; rider sees address only while assigned.
- Input fuzzing on search, coupon, address forms (XSS payloads must render inert).
- Webhook replay and forged-signature tests; duplicate idempotency key returns the original result.
- Secret scanning in CI (e.g. gitleaks); dependency audit (`npm audit`).
- Rate-limit tests on OTP and coupon validation.
- The demo itself collects no card numbers, PINs or OTPs from real payment systems; the delivery OTP is a locally generated demo code.

## 4. Accessibility testing

- Automated: axe (via Playwright) on key pages; Lighthouse accessibility ≥ 90.
- Manual: keyboard-only checkout; screen reader labels on icon buttons; focus visible; colour contrast of gold (#D9A441) only with dark text.
- Bengali `lang="bn"` on `<html>` so screen readers pick the right voice.

## 5. Performance testing

- Lighthouse mobile profile on home, product list, checkout.
- Bundle analysis; keep charts and dashboards out of the customer bundle.
- Production: k6 load test on catalog and place-order endpoints.

## 6. Deployment process

1. PR → CI (lint, typecheck, test, build).
2. Merge to `main` → staging deploy + `supabase db push` to staging.
3. Smoke test staging.
4. Manual promotion to production by an authorized Nine Star Technologies owner.
5. Tag release; changelog.

## 7. Backup & recovery

- Supabase point-in-time recovery enabled on production (plan-dependent — verify current plan features).
- Nightly logical dump to separate storage; 30-day retention (adjust to policy).
- Quarterly restore drill into a scratch project.
- Storage buckets versioned / replicated.
- Runbook for payment reconciliation after an outage (compare gateway reports with `payments`).

## 8. Production readiness checklist

- [ ] All demo labels removed / Demo Mode disabled via env flag
- [ ] Real authentication; role switcher removed
- [ ] RLS enabled on every table (verified by test)
- [ ] Service-role key only in server env
- [ ] Payment gateways approved and in live mode with webhook secrets set
- [ ] Privacy policy, terms, refund policy reviewed by counsel
- [ ] Monitoring, alerting, on-call contact
- [ ] Backups verified by a restore
- [ ] Real product photos licensed and uploaded
- [ ] Load test passed
- [ ] Accessibility audit passed
