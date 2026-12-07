// Domain types — mirror the PostgreSQL schema in docs/04_DATABASE_API.md.
// All money values are integer poisha (1 BDT = 100 poisha). Never use floats for money.

export type Role =
  | "CUSTOMER"
  | "EXPAT_CUSTOMER"
  | "MERCHANT"
  | "FARMER"
  | "DELIVERY_PARTNER"
  | "ADMIN"
  | "SUPER_ADMIN";

export type Lang = "bn" | "en";
export type Minor = number; // integer poisha

export interface Profile {
  id: string;
  name: string;
  phone: string;
  roles: Role[];
  advanceDeliveryFee?: boolean; // optional; default is the normal checkout
  countryCode: string; // "BD" or expat country
  status: "active" | "blocked";
  createdAt: string;
}

export interface Country {
  code: string;
  nameBn: string;
  nameEn: string;
  currency: string;
  // demo rate: how many poisha (BDT minor) equal 1 unit of foreign currency
  bdtPerUnitMinor: Minor;
}

export interface LocationNode {
  id: string;
  level: "country" | "division" | "district" | "upazila" | "union" | "municipality" | "ward" | "village";
  parentId: string | null;
  nameBn: string;
  nameEn: string;
  sample: boolean; // true = demo sample, not an official record
}

export interface Market {
  id: string;
  nameBn: string;
  nameEn: string;
  unionId: string;
}

export interface DeliveryZone {
  id: string;
  nameBn: string;
  nameEn: string;
  feeMinor: Minor;
  etaBn: string;
  etaEn: string;
  active: boolean;
}

export interface Category {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  icon: string; // lucide icon key
  regulated?: boolean;
}

export type SellerType = "merchant" | "farmer";

export interface Merchant {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  typeBn: string;
  typeEn: string;
  marketId: string;
  zoneIds: string[];
  hours: string;
  rating: number; // display only, 1 decimal
  ratingCount: number;
  phone: string;
  descriptionBn: string;
  status: "pending" | "approved" | "suspended";
  ownerId: string;
  logoColor: string;
}

export interface Farmer {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  villageBn: string;
  villageEn: string;
  cropsBn: string;
  userId: string;
  status: "pending" | "approved" | "suspended";
}

export interface DeliveryPartner {
  id: string;
  nameBn: string;
  nameEn: string;
  phone: string;
  vehicleBn: string;
  zoneIds: string[];
  userId: string;
  online: boolean;
  status: "active" | "suspended";
}

export interface Variant {
  id: string;
  labelBn: string;
  labelEn: string;
  priceMinor: Minor;
  compareAtMinor?: Minor;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  descriptionBn: string;
  categoryId: string;
  sellerType: SellerType;
  sellerId: string;
  variants: Variant[];
  image?: string; // path under /public or URL; placeholder used if absent
  status: "pending" | "active" | "hidden";
  featured?: boolean;
  harvestDate?: string;
  rating: number;
  ratingCount: number;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  qty: number;
  packageOffer?: boolean;
}

export interface Recipient {
  id: string;
  ownerId: string;
  name: string;
  relation: string;
  phone: string;
  addressLine: string;
  zoneId: string;
  landmark?: string;
  isDefault?: boolean;
}

export interface PackageItem {
  productId: string;
  variantId: string;
  qty: number;
}

export interface GroceryPackage {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  descriptionBn: string;
  descriptionEn: string;
  items: PackageItem[];
  customizable: boolean;
  hidden?: boolean;
}

export type OrderStatus =
  | "placed"
  | "payment_confirmed"
  | "cod_pending"
  | "merchant_accepted"
  | "preparing"
  | "ready_for_pickup"
  | "rider_assigned"
  | "picked_up"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "rejected"
  | "failed_delivery";

export type SellerOrderStatus = "pending" | "accepted" | "preparing" | "ready" | "rejected" | "handed_over";

export interface OrderItem {
  productId: string;
  variantId: string;
  nameBn: string;
  nameEn: string;
  variantLabelBn: string;
  unitPriceMinor: Minor;
  qty: number;
  lineTotalMinor: Minor;
}

export interface SellerOrder {
  id: string;
  sellerType: SellerType;
  sellerId: string;
  status: SellerOrderStatus;
  items: OrderItem[];
  subtotalMinor: Minor;
  commissionRateBp: number; // basis points
  commissionMinor: Minor;
}

export interface StatusEvent {
  status: OrderStatus | string;
  at: string;
  byRole: Role | "SYSTEM";
  note?: string;
}

export type PaymentMethod = "cod" | "bkash" | "nagad" | "card_intl";
export type PaymentStatus = "pending" | "succeeded" | "failed" | "refunded" | "cod_due" | "cod_collected";

export interface Order {
  id: string;
  code: string;
  customerId: string;
  isExpat: boolean;
  buyerCountry: string;
  recipient: Omit<Recipient, "ownerId" | "id"> & { id?: string };
  scheduledDate: string;
  slot: string;
  message?: string;
  sellerOrders: SellerOrder[];
  subtotalMinor: Minor;
  discountMinor: Minor;
  deliveryFeeMinor: Minor;
  serviceFeeMinor: Minor;
  totalMinor: Minor;
  couponCode?: string;
  weeklyKind?: "family" | "business";
  familyOfferStep?: 1 | 2 | 3;
  serviceFeeWaiverMinor?: Minor;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  history: StatusEvent[];
  riderId?: string;
  advanceDeliveryFeeMinor?: Minor; // snapshot, simulated payment only
  deliveryOtp: string; // demo only — production stores a hash
  failureReason?: string;
  deliveredAt?: string;
  reviewed?: boolean;
  createdAt: string;
  idempotencyKey: string;
}

export interface Payment {
  id: string;
  orderId: string;
  method: PaymentMethod;
  amountMinor: Minor;
  currency: "BDT";
  status: PaymentStatus;
  providerRef: string;
  createdAt: string;
}

export interface Refund {
  id: string;
  paymentId: string;
  orderId: string;
  amountMinor: Minor;
  reason: string;
  status: "requested" | "approved" | "rejected";
  createdAt: string;
}

export interface Coupon {
  code: string;
  kind: "percent" | "flat";
  value: number; // percent (integer) or flat minor
  maxDiscountMinor?: Minor;
  minOrderMinor: Minor;
  expiresAt: string;
  active: boolean;
  usageLimit: number;
  used: number;
}

export interface Banner {
  id: string;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  href: string;
  active: boolean;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  orderCode?: string;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "resolved";
  createdAt: string;
}

export interface Settlement {
  id: string;
  sellerType: SellerType;
  sellerId: string;
  periodBn: string;
  grossMinor: Minor;
  commissionMinor: Minor;
  payoutMinor: Minor;
  status: "paid" | "scheduled";
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorRole: Role | "SYSTEM";
  actorName: string;
  action: string;
  entity: string;
  entityId: string;
  at: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  link?: string;
  read: boolean;
  at: string;
}

export interface PlatformSettings {
  commissionRateBp: number; // default seller commission, basis points
  expatServiceFeeBp: number;
  familyPromo?: { enabled:boolean; couponEnabled:boolean; minimums:[Minor,Minor,Minor]; step2Minor:Minor; step3Minor:Minor; couponPercent:number; couponCapMinor:Minor };
  riderFeeMinor: Minor; // paid to rider per delivery
  freeDeliveryThresholdMinor: Minor;
  codEnabled: boolean;
  merchantSubscriptionMinor: Minor;
  featuredListingMinor: Minor;
  sponsoredListingMinor: Minor;
  supportPhone: string;
}

export interface DB {
  version: number;
  profiles: Profile[];
  countries: Country[];
  locations: LocationNode[];
  markets: Market[];
  zones: DeliveryZone[];
  categories: Category[];
  merchants: Merchant[];
  farmers: Farmer[];
  riders: DeliveryPartner[];
  products: Product[];
  packages: GroceryPackage[];
  recipients: Recipient[];
  orders: Order[];
  payments: Payment[];
  refunds: Refund[];
  coupons: Coupon[];
  banners: Banner[];
  reviews: Review[];
  tickets: SupportTicket[];
  settlements: Settlement[];
  audit: AuditLog[];
  notifications: Notification[];
  settings: PlatformSettings;
}
