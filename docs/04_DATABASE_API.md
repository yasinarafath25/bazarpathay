# 04 — Database & API

PostgreSQL (Supabase). Money is stored as `bigint` **poisha** (1 BDT = 100 poisha), suffixed `_minor`. All tables have `id uuid primary key default gen_random_uuid()`, `created_at timestamptz default now()`, `updated_at timestamptz default now()` (trigger-maintained) unless noted.

The demo mirrors these entities in `src/lib/types.ts`; the mock repository in `src/lib/db` implements the same operations.

## 1. ER diagram (core)

```mermaid
erDiagram
  profiles ||--o{ user_roles : has
  roles ||--o{ user_roles : grants
  profiles ||--o{ customer_addresses : owns
  profiles ||--o{ recipients : owns
  countries ||--o{ divisions : contains
  divisions ||--o{ districts : contains
  districts ||--o{ upazilas : contains
  upazilas ||--o{ unions : contains
  unions ||--o{ wards : contains
  wards ||--o{ villages : contains
  upazilas ||--o{ markets : has
  upazilas ||--o{ delivery_zones : has
  merchants ||--o{ merchant_members : staffed_by
  merchants ||--o{ products : sells
  farmers ||--o{ products : sells
  categories ||--o{ products : groups
  products ||--o{ product_variants : has
  products ||--o{ product_images : has
  product_variants ||--|| inventory : stocked
  profiles ||--o{ carts : has
  carts ||--o{ cart_items : contains
  grocery_packages ||--o{ package_items : contains
  profiles ||--o{ orders : places
  orders ||--o{ merchant_orders : split_into
  merchant_orders ||--o{ order_items : contains
  orders ||--o{ order_status_history : logs
  orders ||--o{ payments : paid_by
  payments ||--o{ refunds : refunded_by
  orders ||--o| delivery_assignments : delivered_by
  delivery_partners ||--o{ delivery_assignments : takes
  delivery_assignments ||--o| delivery_confirmations : confirmed_by
  merchant_orders ||--o| commissions : charges
  merchants ||--o{ settlements : receives
  profiles ||--o{ reviews : writes
  profiles ||--o{ wishlists : saves
  profiles ||--o{ notifications : receives
  profiles ||--o{ support_tickets : opens
```

## 2. Table definitions

### Identity & access
| Table | Key columns |
|-------|-------------|
| profiles | id (= auth.users.id), full_name, phone unique, email, preferred_lang ('bn'/'en'), country_code, status |
| roles | id, code unique (CUSTOMER, EXPAT_CUSTOMER, MERCHANT, FARMER, DELIVERY_PARTNER, ADMIN, SUPER_ADMIN) |
| user_roles | user_id → profiles, role_id → roles, PK(user_id, role_id) |

### Location hierarchy
| Table | Key columns |
|-------|-------------|
| countries | code char(2) PK, name_bn, name_en, currency_code |
| divisions | id, country_code → countries, name_bn, name_en |
| districts | id, division_id → divisions, name_bn, name_en |
| upazilas | id, district_id → districts, name_bn, name_en, is_active |
| unions | id, upazila_id → upazilas, name_bn, name_en, kind ('union','municipality') |
| wards | id, union_id → unions, number, name |
| villages | id, ward_id → wards, name_bn, name_en |
| markets | id, upazila_id, union_id null, name_bn, name_en, geo point null |
| delivery_zones | id, upazila_id, name_bn, name_en, fee_minor bigint ≥0, min_eta_minutes, max_eta_minutes, is_active, union_ids uuid[] |

> Official geographic records are **not** seeded; production must import from an authoritative source (e.g. Bangladesh Bureau of Statistics geocodes). The demo uses labelled sample names.

### Sellers
| Table | Key columns |
|-------|-------------|
| merchants | id, slug unique, name_bn, name_en, type, logo_url, market_id, zone_ids uuid[], opening_hours jsonb, status ('pending','approved','suspended'), commission_rate_bp int null (override, basis points), rating numeric(2,1) |
| merchant_members | merchant_id, user_id, member_role ('owner','staff') PK(merchant_id,user_id) |
| farmers | id, user_id, slug, name_bn, village_id, crops text[], status |
| delivery_partners | id, user_id, vehicle, zone_ids uuid[], status, is_online |

### Catalog
| Table | Key columns |
|-------|-------------|
| categories | id, slug unique, name_bn, name_en, icon, sort, is_regulated bool |
| products | id, slug unique, category_id, merchant_id null, farmer_id null, name_bn, name_en, description, status ('pending','active','hidden'), harvest_date null, is_featured — CHECK exactly one of merchant_id/farmer_id |
| product_variants | id, product_id, label_bn, label_en, unit, price_minor bigint >0, compare_at_minor null, sku |
| product_images | id, product_id, url, alt, sort |
| inventory | variant_id PK → product_variants, quantity int ≥0, reserved int ≥0 |

### Cart & packages
| Table | Key columns |
|-------|-------------|
| carts | id, user_id unique |
| cart_items | cart_id, variant_id, qty int >0, PK(cart_id, variant_id) |
| recipients | id, owner_id → profiles, name, relation, phone, address_line, village_id, union_id, zone_id, landmark, is_default |
| customer_addresses | id, user_id, label, address_line, zone_id, phone, is_default (customer's own addresses) |
| grocery_packages | id, slug, name_bn, name_en, description, is_customizable, is_active |
| package_items | package_id, variant_id, qty, PK(package_id, variant_id) |

### Orders & money
| Table | Key columns |
|-------|-------------|
| orders | id, code unique (KB-xxxxx), customer_id, is_expat, buyer_country, recipient snapshot jsonb, zone_id, scheduled_date, slot, gift_message, subtotal_minor, discount_minor, delivery_fee_minor, service_fee_minor, total_minor, coupon_id null, status, payment_status, idempotency_key unique |
| merchant_orders | id, order_id, merchant_id null, farmer_id null, status, subtotal_minor, commission_minor |
| order_items | id, merchant_order_id, variant_id, name_snapshot, unit_price_minor, qty, line_total_minor |
| order_status_history | id, order_id, status, actor_id, actor_role, note, created_at |
| payments | id, order_id, provider ('cod','bkash','nagad','sslcommerz','card_intl'), amount_minor, currency, status ('pending','succeeded','failed','refunded'), provider_ref unique null, idempotency_key unique, raw jsonb |
| refunds | id, payment_id, amount_minor, reason, status ('requested','approved','rejected','processed'), processed_by |
| delivery_assignments | id, order_id unique, partner_id, status, accepted_at, picked_up_at, delivered_at, fee_minor |
| delivery_confirmations | id, assignment_id, otp_hash, confirmed_at, method ('otp','photo','admin'), failure_reason |
| commissions | id, merchant_order_id unique, rate_bp, amount_minor |
| settlements | id, merchant_id null, farmer_id null, period_start, period_end, gross_minor, commission_minor, payout_minor, status, paid_at |
| coupons | id, code unique, kind ('percent','flat'), value int, max_discount_minor, min_order_minor, starts_at, ends_at, usage_limit, used_count, is_active |

### Engagement & platform
| Table | Key columns |
|-------|-------------|
| reviews | id, user_id, product_id null, merchant_id null, order_id, rating 1–5, comment, status |
| wishlists | user_id, product_id, PK(user_id, product_id) |
| notifications | id, user_id, title, body, link, read_at |
| support_tickets | id, user_id, order_id null, subject, message, status ('open','in_progress','resolved'), assignee_id |
| platform_settings | key text PK, value jsonb, updated_by |
| audit_logs | id, actor_id, action, entity, entity_id, before jsonb, after jsonb, ip inet, created_at (append-only) |

## 3. Indexes & constraints (selected)
- `products (category_id, status)`, `products (merchant_id)`, `products (farmer_id)`, trigram index on `name_bn`, `name_en` for search.
- `orders (customer_id, created_at desc)`, `orders (status)`, `merchant_orders (merchant_id, status)`, `delivery_assignments (partner_id, status)`.
- `payments (provider, provider_ref)` unique; `orders (idempotency_key)` unique.
- CHECK constraints on non-negative money, rating range, qty > 0.

## 4. Row Level Security (summary)

| Table | Policy |
|-------|--------|
| profiles | user reads/updates own row; admins read all |
| customer_addresses, recipients | `owner_id = auth.uid()` for all ops; assigned rider SELECT via join on active `delivery_assignments`; admins SELECT |
| products, categories, merchants (approved) | public SELECT where status active/approved |
| products (write) | merchant members of `merchant_id`, or farmer owner; admins |
| orders | customer SELECT own; sellers SELECT orders that contain their `merchant_orders` (recipient snapshot exposed via a view with only area + name); rider SELECT assigned; admins all. INSERT only via `place_order()` SECURITY DEFINER |
| merchant_orders | seller member UPDATE status with transition check function |
| payments, refunds | SELECT by order owner and admins; INSERT/UPDATE by service role (webhooks) only |
| platform_settings | SELECT public subset; UPDATE SUPER_ADMIN only |
| audit_logs | INSERT via trigger; SELECT admins; no UPDATE/DELETE |

Example:
```sql
create policy "recipients_owner" on recipients
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "recipients_assigned_rider" on recipients for select using (
  exists (select 1 from delivery_assignments da
          join orders o on o.id = da.order_id
          join delivery_partners dp on dp.id = da.partner_id
          where o.recipient_id = recipients.id and dp.user_id = auth.uid()
            and da.status in ('assigned','picked_up','out_for_delivery')));
```

## 5. API surface

Mutations are Server Actions; external callbacks are Route Handlers.

| Method | Endpoint / action | Role | Purpose |
|--------|-------------------|------|---------|
| GET | `/api/products?category&shop&q&min&max` | public | catalog search |
| GET | `/api/products/[slug]` | public | detail |
| GET | `/api/shops`, `/api/shops/[slug]` | public | storefronts |
| action | `cart.add/update/remove` | customer | cart |
| action | `coupon.validate(code, cart)` | customer | discount preview (rate-limited) |
| action | `orders.place(payload, idempotencyKey)` | customer/expat | calls `place_order()` |
| POST | `/api/payments/[provider]/init` | customer | create payment intent |
| POST | `/api/webhooks/[provider]` | gateway | signature-verified status update |
| action | `sellerOrders.advance(id, to)` | merchant/farmer | accept/prepare/ready/reject |
| action | `delivery.accept(orderId)` / `delivery.update(id, to)` / `delivery.confirm(id, otp)` | rider | delivery lifecycle |
| action | `products.create/update/delete`, `inventory.set` | merchant/farmer | catalog |
| action | `recipients.*`, `addresses.*` | customer/expat | address book |
| action | `admin.*` (approve, settings.update, refunds.decide, orders.override) | admin | management, all audited |

## 6. Data validation

zod schemas (shared client/server) — e.g. phone `^01[3-9]\d{8}$` for Bangladeshi mobiles, quantity 1–99, price > 0, rating 1–5, coupon code `^[A-Z0-9]{3,16}$`, delivery date ≥ today and ≤ today + 14, gift message ≤ 200 chars. The demo uses the same schemas in `src/lib/validation.ts`.
