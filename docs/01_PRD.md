# 01 — Product Requirements Document (PRD)

**Product:** Bazar Pathai (বাজার পাঠাই)
**Developer:** Nine Star Technologies
**Document status:** Draft v1.0 for the demo prototype
**Initial market:** Karimganj Upazila, Kishoreganj District, Bangladesh

> All prices, merchant names, ratings, locations below upazila level and financial figures in this project are **fictional demo data**. Nothing here is a market study.

---

## 1. Product vision

A hyperlocal marketplace that brings Karimganj’s local markets to your phone. Residents order from nearby shops and farmers. Bangladeshis working abroad (Iraq, Saudi Arabia, UAE, Qatar, Malaysia, Europe and elsewhere) buy groceries for their families in Karimganj, pay online and watch the delivery happen.

The product must be usable by people with limited technical experience, on inexpensive Android phones and slow connections, in Bengali first.

## 2. Business objectives

| # | Objective | How the product supports it |
|---|-----------|-----------------------------|
| O1 | Digitize local markets and small businesses | Merchant storefronts, product/stock/price management |
| O2 | Help expatriates buy essentials for family | Dedicated expat flow, recipients, packages, scheduled delivery |
| O3 | Connect farmers directly with customers | Farmer listings with harvest date and simple dashboard |
| O4 | Create local delivery jobs | Delivery partner app with assignments, OTP confirmation, earnings |
| O5 | Help shopkeepers sell online | Zero-setup onboarding, order acceptance, settlement reports |
| O6 | Make shopping easier for elderly and busy families | Large touch targets, Bengali UI, reorder, packages |
| O7 | Build a business that can scale nationally | Hierarchical location model, configurable fees, modular payments |

## 3. Target users

| Persona | Description | Primary needs |
|---------|-------------|---------------|
| Local customer | Karimganj resident | Fast ordering, fair price, COD, home delivery |
| Expatriate customer | Bangladeshi working abroad | Trust, price in own currency, recipient management, proof of delivery |
| Local merchant | Grocery, fish, meat, vegetable, restaurant, etc. | Receive orders, manage stock & price, get paid |
| Farmer | Small producer | List harvest quickly, receive orders, see earnings |
| Delivery partner | Local rider | Clear tasks, pickup & drop details, earnings |
| Admin / Super admin | Platform staff | Approvals, oversight, configuration, support, audit |

## 4. User problems

- Elderly parents in Karimganj have to physically go to the bazar; family abroad cannot help directly.
- Remittance is sent as cash, but the expat cannot control or confirm what is bought.
- Small shops have no online presence and no channel beyond walk-in customers.
- Farmers sell through middlemen and lose margin.
- There is no trusted, local, Bengali-first delivery service at upazila level.

## 5. Functional requirements

### 5.1 Customer
- FR-C1 Browse products by category, shop, farmer; search; filter by price and shop.
- FR-C2 Product details with variants/units, stock status, seller info, reviews.
- FR-C3 Cart: add, change quantity, remove; multi-seller cart.
- FR-C4 Wishlist; saved addresses; delivery zone selection.
- FR-C5 Coupon application with validation (min order, expiry, usage).
- FR-C6 Automatic subtotal, discount, delivery fee and service fee calculation.
- FR-C7 Checkout with COD, bKash, Nagad, card (simulated in demo).
- FR-C8 Order confirmation, history, tracking timeline, reorder.
- FR-C9 Reviews on delivered items; support ticket submission.

### 5.2 Expatriate customer
- FR-E1 Select current country; show BDT price and an *estimated* foreign-currency price (rates configurable, labelled).
- FR-E2 Manage family recipients and multiple addresses.
- FR-E3 Family grocery packages, customizable contents.
- FR-E4 Preferred delivery date / time slot, personal message for family.
- FR-E5 International card payment (simulated), confirmation, tracking, delivery confirmation (OTP + timestamp).

### 5.3 Merchant
- FR-M1 Dashboard: sales, pending/completed orders.
- FR-M2 Product CRUD, stock, price.
- FR-M3 Accept/reject orders; set preparing/ready.
- FR-M4 Sales history, revenue report, commission and settlement history.
- FR-M5 Shop profile (hours, coverage, description).

### 5.4 Farmer
- FR-F1 Simple listing: product, quantity, harvest date, unit price, availability.
- FR-F2 Incoming orders with accept/ready actions; sales and earnings.

### 5.5 Delivery partner
- FR-D1 See available assignments; accept.
- FR-D2 Pickup info (sellers), recipient address, instructions.
- FR-D3 Status updates: picked up → out for delivery → delivered / failed.
- FR-D4 OTP confirmation of delivery; completed list; earnings.

### 5.6 Admin
- FR-A1 KPIs: users, merchants, farmers, riders, orders, GMV, platform revenue; charts.
- FR-A2 Approvals: merchants, products.
- FR-A3 Management: users, merchants, farmers, riders, categories, orders, zones.
- FR-A4 Configuration: commission, fees, coupons, banners, exchange rates, platform settings.
- FR-A5 Payments, refunds, support tickets, audit log.

## 6. Non-functional requirements

| Area | Requirement |
|------|-------------|
| Language | Bengali default; English optional |
| Performance | First load usable on 3G-class connection; JS kept lean; images lazy-loaded |
| Accessibility | WCAG 2.1 AA contrast, keyboard navigation, labelled controls, 44px touch targets |
| Devices | Mobile-first; tested at 360px, 768px, 1280px |
| Security | Server-side authorization + RLS in production; no secrets in frontend; no real credentials collected in demo |
| Money | Integer minor units (poisha) — never floating point |
| Reliability | Orders idempotent by client key; payment confirmed server-side only |
| Privacy | Recipient addresses visible only to the owner, assigned sellers (area only) and assigned rider |

## 7. MVP scope

**In:** catalog, cart, checkout (COD + one mobile wallet + card gateway), expat flow, recipients, packages, merchant/farmer/rider/admin dashboards, Bengali/English, PWA shell.
**Out (later):** pharmacy/prescription medicines, live GPS tracking, in-app chat, subscriptions billing automation, multi-upazila rollout, native apps.

## 8. Business model (all rates configurable — no fixed assumptions)

- Commission on completed orders (default demo: 8%).
- Delivery fee per zone.
- Expatriate service fee (default demo: 3% of subtotal).
- Merchant subscription plans, featured products, sponsored listings, campaign fees — modelled as settings and placeholder records in the demo.

## 9. Success metrics (to be baselined after launch)

- Weekly active buyers; repeat purchase rate.
- Share of orders from expatriates.
- Average order value; GMV; platform take rate.
- Order fulfilment rate; on-time delivery rate; failed-delivery rate.
- Active merchants and farmers; average merchant acceptance time.
- Support tickets per 100 orders.

No targets are set here; they should be set from real pilot data.

## 10. Acceptance criteria (demo)

1. An expatriate user can select Iraq, see IQD estimates, add products, choose a Karimganj recipient, pay (simulated) and get a confirmation.
2. The same order appears on the merchant dashboard; merchant can accept → preparing → ready.
3. The order appears as available for delivery; rider accepts, picks up, goes out, confirms with OTP.
4. Customer sees "Delivered" with timeline; admin sees the transaction and commission.
5. All of the above persist across reloads (LocalStorage) and can be reset from the Demo bar.
6. Every simulated feature is labelled as such.
