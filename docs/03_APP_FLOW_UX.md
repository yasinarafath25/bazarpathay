# 03 — App Flow & UX

## 1. Information architecture

```
Bazar Pathai
├── Home (/)
├── Products (/products, /products/[slug], /categories/[slug])
├── Shops (/shops, /shops/[slug])
├── Farmers (/farmers)
├── For Expatriates (/expat)  ── Packages (/packages)
├── Cart (/cart) → Checkout (/checkout) → Success (/order-success)
├── Orders (/orders, /orders/[id])
├── Account (/account)  — addresses, recipients, profile, language
├── Wishlist (/wishlist)
├── Support (/support), About, Privacy, Terms
└── Dashboards
    ├── Merchant (/merchant, /products, /orders, /reports)
    ├── Farmer (/farmer)
    ├── Delivery (/delivery)
    └── Admin (/admin, /users, /merchants, /products, /orders, /delivery, /payments, /settings, /support, /audit)
```

## 2. Navigation structure

- **Mobile:** sticky top bar (logo, location chip, cart) + search row; bottom navigation with 5 items: হোম, ক্যাটাগরি, প্রবাসী, কার্ট, অ্যাকাউন্ট.
- **Desktop:** header with logo, location selector, search, primary links (পণ্য, দোকান, কৃষক, প্রবাসীদের জন্য, প্যাকেজ), cart and account.
- **Dashboards:** sidebar on desktop, horizontal scrollable tab bar on mobile.
- **Demo bar:** a slim gold bar on top of every page with “ডেমো মোড” label, role switcher and “Reset demo data”.

## 3. Journeys & flows

### 3.1 Local customer

```mermaid
flowchart LR
  A[Home] --> B[Browse / search]
  B --> C[Product detail]
  C --> D[Add to cart]
  D --> E[Cart: qty, coupon]
  E --> F[Checkout: address, slot, payment]
  F -->|COD| G[Order placed: COD pending]
  F -->|bKash/Nagad sim| H{Payment result}
  H -->|success| I[Payment confirmed]
  H -->|pending| J[Payment pending - admin verify]
  H -->|failed| F
  G & I & J --> K[Order success]
  K --> L[Track order]
  L --> M[Delivered → review / reorder]
```

### 3.2 Expatriate customer (mandatory demo scenario)

```mermaid
flowchart LR
  S[Switch to Expat role] --> C1[Select country e.g. Iraq]
  C1 --> P[Browse products / packages]
  P --> Cart[Add to cart]
  Cart --> R[Select family recipient]
  R --> Addr[Confirm address]
  Addr --> Sch[Choose date + slot + message]
  Sch --> Pay[Simulated international card]
  Pay --> Conf[Confirmation with OTP for family]
  Conf --> Track[Track order]
  Track --> Done[Delivery confirmed]
```

### 3.3 Merchant

```mermaid
flowchart LR
  N[New sub-order] --> A{Accept?}
  A -->|yes| P[Preparing] --> R[Ready for pickup]
  A -->|no| X[Rejected → customer notified, refund if prepaid]
  R --> H[Handed to rider]
  H --> S[Settlement after delivery minus commission]
```

### 3.4 Farmer
Same as merchant, with a reduced screen: “আমার পণ্য” list with quantity, harvest date, price, on/off toggle; “অর্ডার” list with two large buttons (গ্রহণ / প্রস্তুত).

### 3.5 Delivery partner

```mermaid
flowchart LR
  Av[Available: order ready] --> Acc[Accept] --> Pu[Picked up] --> Out[Out for delivery]
  Out --> OTP{OTP matches?}
  OTP -->|yes| Del[Delivered]
  OTP -->|no / unreachable| Fail[Failed delivery + reason]
```

### 3.6 Admin
Dashboard KPIs → approvals queue (merchants, products) → order oversight (force-cancel, status override with audit) → payments & refunds → configuration (commission, fees, coupons, banners, exchange rates, zones) → audit log.

## 4. Order status model

| Code | Bengali | Who sets it |
|------|---------|-------------|
| placed | অর্ডার করা হয়েছে | system |
| payment_confirmed | পেমেন্ট নিশ্চিত | payment adapter |
| cod_pending | ক্যাশ অন ডেলিভারি | system |
| merchant_accepted | বিক্রেতা গ্রহণ করেছেন | first seller accepts |
| preparing | প্রস্তুত হচ্ছে | seller |
| ready_for_pickup | পিকআপের জন্য প্রস্তুত | all active sellers ready |
| rider_assigned | ডেলিভারি কর্মী নির্ধারিত | rider accepts |
| picked_up | পিকআপ হয়েছে | rider |
| out_for_delivery | ডেলিভারির পথে | rider |
| delivered | ডেলিভারি সম্পন্ন | rider + OTP |
| cancelled / rejected / failed_delivery | বাতিল / প্রত্যাখ্যাত / ডেলিভারি ব্যর্থ | customer/admin, sellers, rider |

Multi-seller orders: each seller has a **sub-order** with its own status (pending → accepted → preparing → ready, or rejected). The parent order status is derived from sub-orders until pickup.

## 5. UI/UX design system

**Colours**

| Token | Hex | Use |
|-------|-----|-----|
| primary | #174D36 | buttons, header, links |
| secondary | #397A53 | hover, chips, success |
| cream | #FAF8F0 | page background |
| white | #FFFFFF | cards |
| ink | #20372B | body text (contrast 12.6:1 on cream) |
| gold | #D9A441 | accents, demo bar, badges (use dark text on gold) |
| border | #E3E7DD | dividers, card borders |

**Typography:** Hind Siliguri (Bengali) + Inter (Latin), self-hosted. Base 16px, line-height 1.6 for Bengali. Headings 600 weight.

**Components:** Button (primary / secondary / outline / ghost / gold, sizes sm–lg, min 44px tall), Card, Input, Select, Textarea, Badge, Tabs, Skeleton, EmptyState, Stat, Sheet-style dialog, toast (sonner).

**Rules**
- Mobile-first; 4/8px spacing scale; generous card padding.
- One primary action per screen region.
- Every list has an empty state with a next action.
- Skeletons while the persisted store hydrates.
- Subtle motion only: fade/slide on cards and cart badge.
- No gradients-for-decoration, glassmorphism, emoji product images.
- Product images: real photographs placed in `/public/products/`; until supplied, a neutral labelled placeholder with the category icon is shown.
- Prices always in BDT (৳) with Bengali digits in Bengali mode; foreign estimates labelled “আনুমানিক (ডেমো রেট)”.
