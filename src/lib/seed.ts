/**
 * FICTIONAL DEMO DATA. Names, prices, ratings, shops, people and figures are invented for
 * demonstration. Location names below upazila level are labelled samples, not official records.
 */
import { tk } from "./money";
import { advanceSellerOrder, confirmDelivery, placeOrder, riderAccept, riderAdvance, cancelOrder } from "./db/ops";
import type {
  Category,
  Country,
  DB,
  DeliveryPartner,
  DeliveryZone,
  Farmer,
  GroceryPackage,
  LocationNode,
  Merchant,
  Product,
  Profile,
  Recipient,
} from "./types";

export const SEED_VERSION = 3;

const BASE = new Date("2026-11-01T06:00:00.000Z");
const day = (d: number, h = 0) => new Date(BASE.getTime() + d * 86400000 + h * 3600000).toISOString();

export const countries: Country[] = [
  { code: "IQ", nameBn: "ইরাক", nameEn: "Iraq", currency: "IQD", bdtPerUnitMinor: 9 },
  { code: "SA", nameBn: "সৌদি আরব", nameEn: "Saudi Arabia", currency: "SAR", bdtPerUnitMinor: 3250 },
  { code: "AE", nameBn: "সংযুক্ত আরব আমিরাত", nameEn: "UAE", currency: "AED", bdtPerUnitMinor: 3320 },
  { code: "QA", nameBn: "কাতার", nameEn: "Qatar", currency: "QAR", bdtPerUnitMinor: 3350 },
  { code: "KW", nameBn: "কুয়েত", nameEn: "Kuwait", currency: "KWD", bdtPerUnitMinor: 39700 },
  { code: "OM", nameBn: "ওমান", nameEn: "Oman", currency: "OMR", bdtPerUnitMinor: 31700 },
  { code: "MY", nameBn: "মালয়েশিয়া", nameEn: "Malaysia", currency: "MYR", bdtPerUnitMinor: 2750 },
  { code: "SG", nameBn: "সিঙ্গাপুর", nameEn: "Singapore", currency: "SGD", bdtPerUnitMinor: 9300 },
  { code: "IT", nameBn: "ইতালি", nameEn: "Italy", currency: "EUR", bdtPerUnitMinor: 13600 },
  { code: "GB", nameBn: "যুক্তরাজ্য", nameEn: "United Kingdom", currency: "GBP", bdtPerUnitMinor: 16000 },
  { code: "US", nameBn: "যুক্তরাষ্ট্র", nameEn: "United States", currency: "USD", bdtPerUnitMinor: 12200 },
  { code: "BD", nameBn: "বাংলাদেশ", nameEn: "Bangladesh", currency: "BDT", bdtPerUnitMinor: 100 },
];

const locations: LocationNode[] = [
  { id: "loc-bd", level: "country", parentId: null, nameBn: "বাংলাদেশ", nameEn: "Bangladesh", sample: false },
  { id: "loc-dhk", level: "division", parentId: "loc-bd", nameBn: "ঢাকা বিভাগ", nameEn: "Dhaka Division", sample: false },
  { id: "loc-kis", level: "district", parentId: "loc-dhk", nameBn: "কিশোরগঞ্জ", nameEn: "Kishoreganj", sample: false },
  { id: "loc-kar", level: "upazila", parentId: "loc-kis", nameBn: "করিমগঞ্জ", nameEn: "Karimganj", sample: false },
  { id: "loc-mun", level: "municipality", parentId: "loc-kar", nameBn: "পৌর এলাকা (নমুনা)", nameEn: "Municipal area (sample)", sample: true },
  { id: "loc-u1", level: "union", parentId: "loc-kar", nameBn: "ইউনিয়ন-ক (নমুনা)", nameEn: "Union A (sample)", sample: true },
  { id: "loc-u2", level: "union", parentId: "loc-kar", nameBn: "ইউনিয়ন-খ (নমুনা)", nameEn: "Union B (sample)", sample: true },
  { id: "loc-w1", level: "ward", parentId: "loc-mun", nameBn: "ওয়ার্ড ১ (নমুনা)", nameEn: "Ward 1 (sample)", sample: true },
  { id: "loc-v1", level: "village", parentId: "loc-u1", nameBn: "নমুনা গ্রাম-১", nameEn: "Sample village 1", sample: true },
  { id: "loc-v2", level: "village", parentId: "loc-u2", nameBn: "নমুনা গ্রাম-২", nameEn: "Sample village 2", sample: true },
];

const zones: DeliveryZone[] = [
  { id: "z1", nameBn: "পৌর এলাকা (নমুনা জোন)", nameEn: "Municipal area (sample zone)", feeMinor: tk(30), etaBn: "৪৫–৯০ মিনিট", etaEn: "45–90 min", active: true },
  { id: "z2", nameBn: "উত্তর ইউনিয়নসমূহ (নমুনা জোন)", nameEn: "Northern unions (sample zone)", feeMinor: tk(50), etaBn: "২–৩ ঘণ্টা", etaEn: "2–3 hours", active: true },
  { id: "z3", nameBn: "দক্ষিণ ইউনিয়নসমূহ (নমুনা জোন)", nameEn: "Southern unions (sample zone)", feeMinor: tk(50), etaBn: "২–৩ ঘণ্টা", etaEn: "2–3 hours", active: true },
  { id: "z4", nameBn: "দূরবর্তী গ্রাম (নমুনা জোন)", nameEn: "Remote villages (sample zone)", feeMinor: tk(80), etaBn: "একই দিন", etaEn: "Same day", active: true },
];

export const categories: Category[] = [
  { id: "c-rice", slug: "rice-dal", nameBn: "চাল ও ডাল", nameEn: "Rice & Lentils", icon: "wheat" },
  { id: "c-veg", slug: "vegetables", nameBn: "তাজা শাকসবজি", nameEn: "Fresh Vegetables", icon: "carrot" },
  { id: "c-fruit", slug: "fruits", nameBn: "ফলমূল", nameEn: "Fruits", icon: "apple" },
  { id: "c-fish", slug: "fish", nameBn: "মাছ", nameEn: "Fish", icon: "fish" },
  { id: "c-meat", slug: "meat", nameBn: "মাংস", nameEn: "Meat", icon: "beef" },
  { id: "c-egg", slug: "eggs-milk", nameBn: "ডিম ও দুধ", nameEn: "Eggs & Milk", icon: "egg" },
  { id: "c-grocery", slug: "grocery", nameBn: "মুদি পণ্য", nameEn: "Groceries", icon: "shopping-basket" },
  { id: "c-spice", slug: "spices", nameBn: "মসলা", nameEn: "Spices", icon: "flame" },
  { id: "c-oil", slug: "oil", nameBn: "তেল", nameEn: "Cooking Oil", icon: "droplet" },
  { id: "c-bakery", slug: "bakery", nameBn: "বেকারি", nameEn: "Bakery", icon: "croissant" },
  { id: "c-drink", slug: "beverages", nameBn: "পানীয়", nameEn: "Beverages", icon: "cup-soda" },
  { id: "c-house", slug: "household", nameBn: "গৃহস্থালি পণ্য", nameEn: "Household", icon: "spray-can" },
  { id: "c-agri", slug: "agro", nameBn: "কৃষিপণ্য", nameEn: "Farm Produce", icon: "sprout" },
  { id: "c-care", slug: "personal-care", nameBn: "ব্যক্তিগত পরিচর্যা", nameEn: "Personal Care", icon: "sparkles" },
  { id: "c-pharma", slug: "pharmacy", nameBn: "ফার্মেসি (শীঘ্রই)", nameEn: "Pharmacy (coming soon)", icon: "pill", regulated: true },
];

const M = (
  n: number, slug: string, nameBn: string, nameEn: string, typeBn: string, typeEn: string,
  zoneIds: string[], rating: number, ratingCount: number, color: string, status: Merchant["status"] = "approved",
): Merchant => ({
  id: `m${n}`, slug, nameBn, nameEn, typeBn, typeEn, marketId: n % 2 ? "mk1" : "mk2", zoneIds,
  hours: "সকাল ৭টা – রাত ১০টা", rating, ratingCount, phone: `0170000${String(1000 + n)}`,
  descriptionBn: `${nameBn} — করিমগঞ্জের একটি নমুনা দোকান (ডেমো ডেটা)।`, status, ownerId: `u-m${n}`, logoColor: color,
});

export const merchants: Merchant[] = [
  M(1, "haji-general-store", "হাজী জেনারেল স্টোর", "Haji General Store", "মুদি দোকান", "Grocery", ["z1", "z2", "z3", "z4"], 4.7, 212, "#174D36"),
  M(2, "sabuj-sobji", "সবুজ সবজি ভান্ডার", "Sabuj Sobji Bhandar", "সবজি বিক্রেতা", "Vegetables", ["z1", "z2", "z3"], 4.6, 158, "#397A53"),
  M(3, "nodir-mach", "নদীর মাছ আড়ত", "Nodir Mach Arot", "মাছের আড়ত", "Fish market", ["z1", "z2"], 4.5, 131, "#2F6A8A"),
  M(4, "bismillah-meat", "বিসমিল্লাহ মাংস বিতান", "Bismillah Meat", "মাংসের দোকান", "Meat shop", ["z1", "z3"], 4.4, 97, "#8A3B2F"),
  M(5, "modhumoti-dairy", "মধুমতি ডেইরি", "Modhumoti Dairy", "ডিম ও দুধ", "Dairy & eggs", ["z1", "z2", "z3", "z4"], 4.8, 176, "#B5832A"),
  M(6, "taja-fol-ghor", "তাজা ফল ঘর", "Taja Fol Ghor", "ফলের দোকান", "Fruit shop", ["z1", "z2"], 4.5, 88, "#C0602B"),
  M(7, "new-ruchi-bakery", "নিউ রুচি বেকারি", "New Ruchi Bakery", "বেকারি", "Bakery", ["z1"], 4.3, 64, "#7A5230"),
  M(8, "shital-panio", "শীতল পানীয় ঘর", "Shital Panio Ghor", "পানীয়", "Beverages", ["z1", "z2", "z3"], 4.2, 41, "#2C6E73"),
  M(9, "ghorkonna", "ঘরকন্যা গৃহস্থালি", "Ghorkonna Household", "গৃহস্থালি পণ্য", "Household", ["z1", "z2", "z3", "z4"], 4.4, 73, "#5B4B8A"),
  M(10, "porichchonno-care", "পরিচ্ছন্ন কেয়ার", "Porichchonno Care", "ব্যক্তিগত পরিচর্যা", "Personal care", ["z1", "z2"], 4.3, 52, "#8A4A6B"),
  M(11, "moshla-ghor", "মসলা ঘর", "Moshla Ghor", "মসলার দোকান", "Spice shop", ["z1", "z2", "z3"], 4.6, 119, "#9B3D1F"),
  M(12, "sheba-pharmacy", "সেবা ফার্মেসি", "Sheba Pharmacy", "ফার্মেসি (অনুমোদন অপেক্ষমাণ)", "Pharmacy (pending)", ["z1"], 0, 0, "#3B6E8F", "pending"),
];

export const farmers: Farmer[] = [
  { id: "f1", slug: "abdul-kader", nameBn: "আব্দুল কাদের", nameEn: "Abdul Kader", villageBn: "নমুনা গ্রাম-১", villageEn: "Sample village 1", cropsBn: "লাউ, কুমড়া, লাল শাক", userId: "u-f1", status: "approved" },
  { id: "f2", slug: "rahima-begum", nameBn: "রহিমা বেগম", nameEn: "Rahima Begum", villageBn: "নমুনা গ্রাম-২", villageEn: "Sample village 2", cropsBn: "হাঁসের ডিম, দেশি মুরগি", userId: "u-f2", status: "approved" },
  { id: "f3", slug: "jamal-hossain", nameBn: "জামাল হোসেন", nameEn: "Jamal Hossain", villageBn: "নমুনা গ্রাম-১", villageEn: "Sample village 1", cropsBn: "খেজুরের গুড়", userId: "u-f3", status: "approved" },
  { id: "f4", slug: "nurul-islam", nameBn: "নুরুল ইসলাম", nameEn: "Nurul Islam", villageBn: "নমুনা গ্রাম-২", villageEn: "Sample village 2", cropsBn: "মধু", userId: "u-f4", status: "approved" },
  { id: "f5", slug: "selina-akter", nameBn: "সেলিনা আক্তার", nameEn: "Selina Akter", villageBn: "নমুনা গ্রাম-১", villageEn: "Sample village 1", cropsBn: "গরুর দুধ", userId: "u-f5", status: "approved" },
  { id: "f6", slug: "mofizul-haque", nameBn: "মফিজুল হক", nameEn: "Mofizul Haque", villageBn: "নমুনা গ্রাম-২", villageEn: "Sample village 2", cropsBn: "শিম, মিষ্টি কুমড়া", userId: "u-f6", status: "approved" },
  { id: "f7", slug: "anowar-mia", nameBn: "আনোয়ার মিয়া", nameEn: "Anowar Mia", villageBn: "নমুনা গ্রাম-১", villageEn: "Sample village 1", cropsBn: "দেশি আলু", userId: "u-f7", status: "approved" },
  { id: "f8", slug: "kulsum-bibi", nameBn: "কুলসুম বিবি", nameEn: "Kulsum Bibi", villageBn: "নমুনা গ্রাম-২", villageEn: "Sample village 2", cropsBn: "সরিষা", userId: "u-f8", status: "pending" },
];

export const riders: DeliveryPartner[] = [
  { id: "d1", nameBn: "সোহেল রানা", nameEn: "Sohel Rana", phone: "01800001001", vehicleBn: "মোটরসাইকেল", zoneIds: ["z1", "z2"], userId: "u-d1", online: true, status: "active" },
  { id: "d2", nameBn: "মাসুদ পারভেজ", nameEn: "Masud Parvez", phone: "01800001002", vehicleBn: "বাইসাইকেল", zoneIds: ["z1"], userId: "u-d2", online: true, status: "active" },
  { id: "d3", nameBn: "রফিকুল ইসলাম", nameEn: "Rafiqul Islam", phone: "01800001003", vehicleBn: "ভ্যান", zoneIds: ["z3", "z4"], userId: "u-d3", online: false, status: "active" },
  { id: "d4", nameBn: "জসিম উদ্দিন", nameEn: "Jasim Uddin", phone: "01800001004", vehicleBn: "মোটরসাইকেল", zoneIds: ["z2", "z3"], userId: "u-d4", online: true, status: "active" },
  { id: "d5", nameBn: "হাবিবুর রহমান", nameEn: "Habibur Rahman", phone: "01800001005", vehicleBn: "ইজিবাইক", zoneIds: ["z1", "z4"], userId: "u-d5", online: false, status: "active" },
];

type V = [string, string, number, number, number?]; // labelBn, labelEn, taka, stock, compareAt
type P = [string, string, string, string, string, V[], string?]; // slug, bn, en, cat, seller, variants, harvest

const PRODUCTS: P[] = [
  // চাল ও ডাল — m1
  ["miniket-rice", "মিনিকেট চাল", "Miniket Rice", "c-rice", "m1", [["৫ কেজি", "5 kg", 395, 60, 420], ["১০ কেজি", "10 kg", 780, 30]]],
  ["nazirshail-rice", "নাজিরশাইল চাল", "Nazirshail Rice", "c-rice", "m1", [["৫ কেজি", "5 kg", 430, 40], ["২৫ কেজি", "25 kg", 2100, 12]]],
  ["chinigura-rice", "চিনিগুঁড়া পোলাও চাল", "Chinigura Aromatic Rice", "c-rice", "m1", [["১ কেজি", "1 kg", 145, 50], ["২ কেজি", "2 kg", 285, 30]]],
  ["mosur-dal", "দেশি মসুর ডাল", "Red Lentils (Deshi)", "c-rice", "m1", [["১ কেজি", "1 kg", 140, 70]]],
  ["mug-dal", "মুগ ডাল", "Mung Dal", "c-rice", "m1", [["১ কেজি", "1 kg", 165, 45]]],
  ["chola-boot", "ছোলা বুট", "Chickpeas", "c-rice", "m1", [["১ কেজি", "1 kg", 115, 80]]],
  // শাকসবজি — m2
  ["potato", "আলু", "Potato", "c-veg", "m2", [["১ কেজি", "1 kg", 45, 200], ["৩ কেজি", "3 kg", 130, 60]]],
  ["onion", "দেশি পেঁয়াজ", "Local Onion", "c-veg", "m2", [["১ কেজি", "1 kg", 85, 150]]],
  ["tomato", "টমেটো", "Tomato", "c-veg", "m2", [["৫০০ গ্রাম", "500 g", 40, 90]]],
  ["brinjal", "বেগুন", "Brinjal", "c-veg", "m2", [["৫০০ গ্রাম", "500 g", 35, 80]]],
  ["green-chili", "কাঁচা মরিচ", "Green Chili", "c-veg", "m2", [["২৫০ গ্রাম", "250 g", 30, 100]]],
  ["cauliflower", "ফুলকপি", "Cauliflower", "c-veg", "m2", [["১ পিস", "1 pc", 45, 40]]],
  // শাকসবজি — farmers
  ["deshi-lau", "দেশি লাউ", "Bottle Gourd", "c-veg", "f1", [["১ পিস", "1 pc", 55, 25]], "2026-11-28"],
  ["lal-shak", "লাল শাক", "Red Amaranth", "c-veg", "f1", [["১ আঁটি", "1 bunch", 20, 60]], "2026-11-30"],
  ["shim", "শিম", "Flat Beans", "c-veg", "f6", [["৫০০ গ্রাম", "500 g", 45, 40]], "2026-11-29"],
  // ফল — m6
  ["sagor-kola", "সাগর কলা", "Sagor Banana", "c-fruit", "m6", [["১ হালি", "4 pcs", 40, 80], ["১ ডজন", "12 pcs", 115, 30]]],
  ["guava", "পেয়ারা", "Guava", "c-fruit", "m6", [["১ কেজি", "1 kg", 90, 40]]],
  ["papaya", "পাকা পেঁপে", "Ripe Papaya", "c-fruit", "m6", [["১ কেজি", "1 kg", 80, 30]]],
  ["malta", "মাল্টা", "Malta Orange", "c-fruit", "m6", [["১ কেজি", "1 kg", 240, 35]]],
  ["apple", "আপেল", "Apple", "c-fruit", "m6", [["১ কেজি", "1 kg", 290, 25]]],
  // মাছ — m3
  ["rui-fish", "রুই মাছ", "Rui Fish", "c-fish", "m3", [["১ কেজি", "1 kg", 360, 30], ["২ কেজি (কাটা)", "2 kg (cut)", 740, 12]]],
  ["katla-fish", "কাতলা মাছ", "Katla Fish", "c-fish", "m3", [["১ কেজি", "1 kg", 380, 20]]],
  ["ilish", "ইলিশ মাছ", "Hilsa Fish", "c-fish", "m3", [["১ পিস (~৮০০ গ্রাম)", "1 pc (~800 g)", 1250, 15]]],
  ["pangas", "পাঙ্গাস মাছ", "Pangas Fish", "c-fish", "m3", [["১ কেজি", "1 kg", 190, 40]]],
  // মাংস — m4
  ["beef", "গরুর মাংস", "Beef", "c-meat", "m4", [["১ কেজি", "1 kg", 780, 40], ["৫০০ গ্রাম", "500 g", 395, 40]]],
  ["mutton", "খাসির মাংস", "Mutton", "c-meat", "m4", [["১ কেজি", "1 kg", 1150, 15]]],
  ["broiler", "ব্রয়লার মুরগি", "Broiler Chicken", "c-meat", "m4", [["১ কেজি", "1 kg", 195, 50]]],
  ["deshi-murgi", "দেশি মুরগি", "Deshi Chicken", "c-meat", "f2", [["১ পিস (~১ কেজি)", "1 pc (~1 kg)", 560, 12]], "2026-11-30"],
  // ডিম ও দুধ
  ["farm-egg", "ফার্মের ডিম", "Farm Eggs", "c-egg", "m5", [["১ ডজন", "12 pcs", 145, 100], ["৩০ পিস", "30 pcs", 355, 30]]],
  ["liquid-milk", "পাস্তুরিত তরল দুধ", "Pasteurised Milk", "c-egg", "m5", [["১ লিটার", "1 L", 95, 60]]],
  ["mishti-doi", "মিষ্টি দই", "Sweet Yogurt", "c-egg", "m5", [["৫০০ গ্রাম", "500 g", 120, 30]]],
  ["duck-egg", "হাঁসের ডিম", "Duck Eggs", "c-egg", "f2", [["১ হালি", "4 pcs", 80, 40]], "2026-11-30"],
  // মুদি — m1
  ["sugar", "চিনি", "Sugar", "c-grocery", "m1", [["১ কেজি", "1 kg", 130, 80]]],
  ["salt", "আয়োডিনযুক্ত লবণ", "Iodised Salt", "c-grocery", "m1", [["১ কেজি", "1 kg", 42, 120]]],
  ["atta", "লাল আটা", "Whole Wheat Atta", "c-grocery", "m1", [["২ কেজি", "2 kg", 125, 60]]],
  ["suji", "সুজি", "Semolina", "c-grocery", "m1", [["৫০০ গ্রাম", "500 g", 45, 50]]],
  // মসলা — m11
  ["turmeric", "হলুদ গুঁড়া", "Turmeric Powder", "c-spice", "m11", [["২০০ গ্রাম", "200 g", 80, 60]]],
  ["chili-powder", "মরিচ গুঁড়া", "Chili Powder", "c-spice", "m11", [["২০০ গ্রাম", "200 g", 95, 60]]],
  ["cumin", "জিরা", "Cumin", "c-spice", "m11", [["১০০ গ্রাম", "100 g", 85, 50]]],
  ["garlic", "দেশি রসুন", "Local Garlic", "c-spice", "m11", [["৫০০ গ্রাম", "500 g", 110, 70]]],
  ["ginger", "আদা", "Ginger", "c-spice", "m11", [["২৫০ গ্রাম", "250 g", 60, 60]]],
  // তেল — m1
  ["soybean-oil", "সয়াবিন তেল", "Soybean Oil", "c-oil", "m1", [["১ লিটার", "1 L", 175, 80], ["৫ লিটার", "5 L", 850, 25, 875]]],
  ["mustard-oil", "খাঁটি সরিষার তেল", "Mustard Oil", "c-oil", "m1", [["১ লিটার", "1 L", 260, 40]]],
  ["rice-bran-oil", "রাইস ব্র্যান তেল", "Rice Bran Oil", "c-oil", "m1", [["১ লিটার", "1 L", 210, 30]]],
  // বেকারি — m7
  ["bread", "পাউরুটি", "Bread Loaf", "c-bakery", "m7", [["১ প্যাকেট", "1 pack", 60, 40]]],
  ["toast-biscuit", "টোস্ট বিস্কুট", "Toast Biscuits", "c-bakery", "m7", [["৩০০ গ্রাম", "300 g", 70, 50]]],
  ["pound-cake", "পাউন্ড কেক", "Pound Cake", "c-bakery", "m7", [["৩৫০ গ্রাম", "350 g", 150, 20]]],
  // পানীয় — m8
  ["tea-leaves", "চা পাতা", "Tea Leaves", "c-drink", "m8", [["৪০০ গ্রাম", "400 g", 210, 50]]],
  ["mineral-water", "মিনারেল ওয়াটার", "Mineral Water", "c-drink", "m8", [["১.৫ লিটার", "1.5 L", 35, 100], ["৬ বোতলের প্যাক", "6-bottle pack", 200, 20]]],
  ["mango-juice", "আমের জুস", "Mango Juice", "c-drink", "m8", [["১ লিটার", "1 L", 120, 40]]],
  // গৃহস্থালি — m9
  ["detergent", "ডিটারজেন্ট পাউডার", "Detergent Powder", "c-house", "m9", [["১ কেজি", "1 kg", 150, 50]]],
  ["dish-wash", "ডিশ ওয়াশ লিকুইড", "Dish Wash Liquid", "c-house", "m9", [["৫০০ মি.লি.", "500 ml", 110, 50]]],
  ["mosquito-coil", "মশার কয়েল", "Mosquito Coil", "c-house", "m9", [["১ প্যাকেট (১০টি)", "1 pack (10)", 85, 60]]],
  // ব্যক্তিগত পরিচর্যা — m10
  ["bath-soap", "গোসলের সাবান", "Bath Soap", "c-care", "m10", [["১০০ গ্রাম", "100 g", 55, 80], ["৪টির প্যাক", "4-pack", 210, 25]]],
  ["shampoo", "শ্যাম্পু", "Shampoo", "c-care", "m10", [["১৮০ মি.লি.", "180 ml", 240, 30]]],
  ["toothpaste", "টুথপেস্ট", "Toothpaste", "c-care", "m10", [["১৪০ গ্রাম", "140 g", 130, 40]]],
  // কৃষিপণ্য — farmers
  ["khejur-gur", "খেজুরের গুড়", "Date Palm Molasses", "c-agri", "f3", [["৫০০ গ্রাম", "500 g", 220, 25], ["১ কেজি", "1 kg", 430, 10]], "2026-11-25"],
  ["honey", "প্রাকৃতিক মধু", "Natural Honey", "c-agri", "f4", [["৫০০ গ্রাম", "500 g", 450, 20]], "2026-11-10"],
  ["gorur-dudh", "খাঁটি গরুর দুধ", "Fresh Cow Milk", "c-agri", "f5", [["১ লিটার", "1 L", 90, 30]], "2026-12-01"],
  ["mishti-kumra", "মিষ্টি কুমড়া", "Sweet Pumpkin", "c-agri", "f6", [["১ কেজি", "1 kg", 50, 45]], "2026-11-27"],
  ["deshi-alu", "দেশি লাল আলু", "Deshi Red Potato", "c-agri", "f7", [["২ কেজি", "2 kg", 110, 50]], "2026-11-26"],
];

function buildProducts(): Product[] {
  return PRODUCTS.map(([slug, nameBn, nameEn, categoryId, seller, vs, harvest], i) => {
    const sellerType = seller.startsWith("f") ? "farmer" : "merchant";
    return {
      id: `p${i + 1}`,
      slug,
      nameBn,
      nameEn,
      descriptionBn: `${nameBn} — স্থানীয় বিক্রেতার কাছ থেকে সরাসরি। দাম ডেমো ডেটা।`,
      categoryId,
      sellerType,
      sellerId: seller,
      variants: vs.map(([labelBn, labelEn, taka, stock, cmp], j) => ({
        id: `p${i + 1}v${j + 1}`,
        labelBn,
        labelEn,
        priceMinor: tk(taka),
        compareAtMinor: cmp ? tk(cmp) : undefined,
        stock,
      })),
      status: "active",
      featured: [0, 6, 20, 24, 28, 41, 56].includes(i),
      harvestDate: harvest,
      rating: [4.2, 4.5, 4.7, 4.4, 4.8, 4.3, 4.6][i % 7],
      ratingCount: 8 + ((i * 7) % 40),
      createdAt: day(-30 + (i % 20)),
    } satisfies Product;
  });
}

const CUSTOMER_NAMES: [string, string, string][] = [
  ["u-c1", "রহিম উদ্দিন", "BD"],
  ["u-x1", "করিম মিয়া", "IQ"],
  ["u-x2", "শফিকুল ইসলাম", "SA"],
  ["u-x3", "মোস্তফা কামাল", "AE"],
  ["u-x4", "আরিফ হোসেন", "MY"],
  ["u-x5", "নাজমুল হক", "IT"],
  ["u-x6", "সাইফুল আলম", "QA"],
  ["u-c2", "ফাতেমা বেগম", "BD"],
  ["u-c3", "আয়েশা সিদ্দিকা", "BD"],
  ["u-c4", "জাহিদ হাসান", "BD"],
  ["u-c5", "তাসলিমা নাসরিন", "BD"],
  ["u-c6", "মাহমুদুল হাসান", "BD"],
  ["u-c7", "শাহানা পারভীন", "BD"],
  ["u-c8", "রাশেদুল করিম", "BD"],
  ["u-c9", "নূরজাহান বেগম", "BD"],
  ["u-c10", "আলমগীর হোসেন", "BD"],
  ["u-c11", "সুমাইয়া আক্তার", "BD"],
  ["u-c12", "কামরুল হাসান", "BD"],
  ["u-c13", "লাভলী আক্তার", "BD"],
  ["u-x7", "ইমরান খান", "KW"],
];

function buildProfiles(): Profile[] {
  const list: Profile[] = CUSTOMER_NAMES.map(([id, name, cc], i) => ({
    id,
    name,
    phone: `0171${String(1000000 + i * 1371).slice(0, 7)}`,
    roles: [cc === "BD" ? "CUSTOMER" : "EXPAT_CUSTOMER"],
    countryCode: cc,
    status: "active",
    createdAt: day(-60 + i),
  }));
  merchants.forEach((m, i) =>
    list.push({ id: m.ownerId, name: `${m.nameBn} (মালিক)`, phone: m.phone, roles: ["MERCHANT"], countryCode: "BD", status: "active", createdAt: day(-90 + i) }),
  );
  farmers.forEach((f, i) =>
    list.push({ id: f.userId, name: f.nameBn, phone: `0190000${1000 + i}`, roles: ["FARMER"], countryCode: "BD", status: "active", createdAt: day(-80 + i) }),
  );
  riders.forEach((r, i) =>
    list.push({ id: r.userId, name: r.nameBn, phone: r.phone, roles: ["DELIVERY_PARTNER"], countryCode: "BD", status: "active", createdAt: day(-70 + i) }),
  );
  list.push({ id: "u-admin", name: "প্ল্যাটফর্ম অ্যাডমিন", phone: "01700000000", roles: ["ADMIN", "SUPER_ADMIN"], countryCode: "BD", status: "active", createdAt: day(-120) });
  return list;
}

function buildRecipients(): Recipient[] {
  return [
    { id: "r1", ownerId: "u-x1", name: "আমেনা খাতুন", relation: "মা", phone: "01711000101", addressLine: "বাড়ি নং ১২, নমুনা গ্রাম-১, করিমগঞ্জ", zoneId: "z2", landmark: "মসজিদের পাশে", isDefault: true },
    { id: "r2", ownerId: "u-x1", name: "জসিম মিয়া", relation: "ভাই", phone: "01711000102", addressLine: "পৌর এলাকা, ওয়ার্ড ১ (নমুনা), করিমগঞ্জ", zoneId: "z1" },
    { id: "r3", ownerId: "u-c1", name: "রহিম উদ্দিন", relation: "নিজে", phone: "01711000201", addressLine: "কলেজ রোড (নমুনা), করিমগঞ্জ পৌর এলাকা", zoneId: "z1", isDefault: true },
    { id: "r4", ownerId: "u-x2", name: "মরিয়ম বেগম", relation: "স্ত্রী", phone: "01711000301", addressLine: "নমুনা গ্রাম-২, করিমগঞ্জ", zoneId: "z3", isDefault: true },
    { id: "r5", ownerId: "u-x3", name: "হালিমা খাতুন", relation: "মা", phone: "01711000401", addressLine: "নমুনা গ্রাম-১, করিমগঞ্জ", zoneId: "z4", isDefault: true },
  ];
}

const packages = (products: Product[]): GroceryPackage[] => {
  const ref = (slug: string, qty = 1, v = 0) => {
    const p = products.find((x) => x.slug === slug)!;
    return { productId: p.id, variantId: p.variants[v].id, qty };
  };
  return [
    { id: "pk1", slug: "small-family-weekly", nameBn: "ছোট পরিবারের সাপ্তাহিক বাজার", nameEn: "Small Family Weekly", descriptionBn: "৩–৪ জনের পরিবারের এক সপ্তাহের মৌলিক বাজার।", descriptionEn: "Weekly basics for a family of 3–4.", customizable: true,
      items: [ref("miniket-rice"), ref("mosur-dal"), ref("soybean-oil"), ref("potato", 1, 1), ref("onion", 2), ref("farm-egg"), ref("broiler", 2), ref("salt")] },
    { id: "pk2", slug: "monthly-family", nameBn: "মাসিক পারিবারিক বাজার", nameEn: "Monthly Family", descriptionBn: "পুরো মাসের চাল, ডাল, তেল, মসলা ও গৃহস্থালি।", descriptionEn: "A month of staples, spices and household items.", customizable: true,
      items: [ref("nazirshail-rice", 1, 1), ref("mosur-dal", 3), ref("soybean-oil", 1, 1), ref("sugar", 2), ref("salt", 2), ref("turmeric"), ref("chili-powder"), ref("detergent"), ref("bath-soap", 1, 1), ref("tea-leaves")] },
    { id: "pk3", slug: "for-parents", nameBn: "বাবা-মায়ের জন্য বাজার", nameEn: "For Parents", descriptionBn: "সহজে রান্নার উপযোগী পুষ্টিকর বাজার।", descriptionEn: "Nutritious, easy-to-cook essentials.", customizable: true,
      items: [ref("chinigura-rice"), ref("liquid-milk", 4), ref("farm-egg"), ref("sagor-kola", 1, 1), ref("rui-fish"), ref("honey"), ref("mishti-doi")] },
    { id: "pk4", slug: "ramadan", nameBn: "রমজান বাজার প্যাকেজ", nameEn: "Ramadan Package", descriptionBn: "ইফতার ও সেহরির প্রয়োজনীয় পণ্য।", descriptionEn: "Iftar and suhoor essentials.", customizable: true,
      items: [ref("chola-boot", 2), ref("sugar", 2), ref("soybean-oil", 1, 1), ref("mango-juice", 2), ref("sagor-kola", 1, 1), ref("mosur-dal", 2), ref("suji")] },
    { id: "pk5", slug: "eid", nameBn: "ঈদ বাজার প্যাকেজ", nameEn: "Eid Package", descriptionBn: "পোলাও, মাংস, সেমাই-সুজি ও মসলা।", descriptionEn: "Polao rice, meat, semolina and spices.", customizable: true,
      items: [ref("chinigura-rice", 1, 1), ref("beef", 2), ref("broiler", 2), ref("suji", 2), ref("sugar"), ref("cumin"), ref("ginger"), ref("garlic"), ref("liquid-milk", 2)] },
    { id: "pk6", slug: "custom", nameBn: "কাস্টম বাজার প্যাকেজ", nameEn: "Custom Package", descriptionBn: "নিজের মতো পণ্য বেছে প্যাকেজ বানান।", descriptionEn: "Build your own package.", customizable: true,
      items: [ref("miniket-rice"), ref("soybean-oil")] },
  ];
};

/** Deterministic pseudo-random generator so seed orders are identical on every reset. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function createSeed(): DB {
  const products = buildProducts();
  const db: DB = {
    version: SEED_VERSION,
    profiles: buildProfiles(),
    countries,
    locations,
    markets: [
      { id: "mk1", nameBn: "করিমগঞ্জ কেন্দ্রীয় বাজার (নমুনা)", nameEn: "Karimganj Central Bazar (sample)", unionId: "loc-mun" },
      { id: "mk2", nameBn: "সাপ্তাহিক হাট (নমুনা)", nameEn: "Weekly Haat (sample)", unionId: "loc-u1" },
    ],
    zones,
    categories,
    merchants,
    farmers,
    riders,
    products,
    packages: packages(products),
    recipients: buildRecipients(),
    orders: [],
    payments: [],
    refunds: [],
    coupons: [
      { code: "WELCOME50", kind: "flat", value: tk(50), minOrderMinor: tk(500), expiresAt: "2027-06-30T23:59:59Z", active: true, usageLimit: 1000, used: 37 },
      { code: "FRESH5", kind: "percent", value: 5, minOrderMinor: tk(300), expiresAt: "2026-10-31T23:59:59Z", active: true, usageLimit: 200, used: 200 },
    ],
    banners: [
      { id: "b1", titleBn: "পরিবারের বাজার: প্রথম তিন অর্ডারে বিশেষ সুবিধা", titleEn: "Family grocery rewards for your first three orders", subtitleBn: "প্রবাসী কোডে ২% ছাড়, সর্বোচ্চ ১০০ টাকা", href: "/expat", active: true },
      { id: "b2", titleBn: "শীতের তাজা সবজি সরাসরি কৃষকের কাছ থেকে", titleEn: "Winter vegetables direct from farmers", subtitleBn: "কৃষকের পণ্য দেখুন", href: "/farmers", active: true },
      { id: "b3", titleBn: "প্রথম অর্ডারে ৳৫০ ছাড়", titleEn: "৳50 off your first order", subtitleBn: "কোড WELCOME50 (ডেমো অফার)", href: "/products", active: true },
    ],
    reviews: [],
    tickets: [
      { id: "t1", userId: "u-c2", userName: "ফাতেমা বেগম", orderCode: "KB-10003", subject: "ডেলিভারি দেরি", message: "অর্ডার কখন পৌঁছাবে জানাবেন?", status: "open", createdAt: day(26) },
      { id: "t2", userId: "u-x2", userName: "শফিকুল ইসলাম", subject: "কার্ড পেমেন্ট", message: "সৌদি কার্ড দিয়ে পেমেন্ট করা যাবে কি?", status: "resolved", createdAt: day(20) },
    ],
    settlements: [],
    audit: [],
    notifications: [],
    settings: {
      commissionRateBp: 800,
      expatServiceFeeBp: 300,
      riderFeeMinor: tk(25),
      freeDeliveryThresholdMinor: tk(2500),
      codEnabled: true,
      merchantSubscriptionMinor: tk(500),
      featuredListingMinor: tk(200),
      sponsoredListingMinor: tk(1000),
      supportPhone: "০১৭০০-০০০০০০ (ডেমো)",
    },
  };

  seedOrders(db);
  seedSettlements(db);
  db.audit.unshift({ id: "aud-seed", actorRole: "SYSTEM", actorName: "seed", action: "demo.seeded", entity: "db", entityId: `v${SEED_VERSION}`, at: day(29) });
  return db;
}

function seedOrders(db: DB) {
  const r = rng(42);
  const customers = db.profiles.filter((p) => p.roles.includes("CUSTOMER") || p.roles.includes("EXPAT_CUSTOMER"));
  const active = db.products.filter((p) => p.status === "active");
  // Target final states for the 30 seed orders
  const plan: string[] = [
    ...Array(16).fill("delivered"), "out_for_delivery", "picked_up", "rider_assigned", "ready_for_pickup", "ready_for_pickup",
    "preparing", "preparing", "accepted", "placed", "placed", "placed", "cancelled", "rejected", "delivered",
  ];
  plan.forEach((target, i) => {
    const cust = customers[i % customers.length];
    const isExpat = cust.countryCode !== "BD";
    const n = 1 + Math.floor(r() * 3);
    const items = Array.from({ length: n }, () => {
      const p = active[Math.floor(r() * active.length)];
      return { productId: p.id, variantId: p.variants[0].id, qty: 1 + Math.floor(r() * 2) };
    });
    // seed orders for the merchant demo dashboard include Haji General Store (m1) often
    if (i % 3 === 0) items.push({ productId: "p1", variantId: "p1v1", qty: 1 });
    const recipient = db.recipients.find((x) => x.ownerId === cust.id) ?? {
      id: `r-${cust.id}`, ownerId: cust.id, name: cust.name, relation: "নিজে", phone: cust.phone,
      addressLine: "নমুনা ঠিকানা, করিমগঞ্জ", zoneId: db.zones[i % db.zones.length].id,
    };
    const at = day(i, 2 + (i % 8));
    const res = placeOrder(db, {
      customerId: cust.id, items, isExpat, buyerCountry: cust.countryCode, recipient,
      scheduledDate: at.slice(0, 10), slot: "সকাল ১০টা – দুপুর ১টা",
      paymentMethod: isExpat ? "card_intl" : i % 2 ? "cod" : "bkash",
      idempotencyKey: `seed-${i}`, at,
    });
    if (!res.ok) return;
    const o = res.order;
    const t = (h: number) => new Date(new Date(at).getTime() + h * 3600000).toISOString();
    const sellers = o.sellerOrders;
    if (target === "placed") return;
    if (target === "cancelled") return cancelOrder(db, o.id, { role: "CUSTOMER", name: cust.name }, "পরিকল্পনা পরিবর্তন");
    if (target === "rejected") {
      sellers.forEach((s) => advanceSellerOrder(db, o.id, s.id, "rejected", { role: "MERCHANT", name: "seed" }, t(1)));
      return;
    }
    sellers.forEach((s) => advanceSellerOrder(db, o.id, s.id, "accepted", { role: "MERCHANT", name: "seed" }, t(0.3)));
    if (target === "accepted") return;
    sellers.forEach((s) => advanceSellerOrder(db, o.id, s.id, "preparing", { role: "MERCHANT", name: "seed" }, t(0.6)));
    if (target === "preparing") return;
    sellers.forEach((s) => advanceSellerOrder(db, o.id, s.id, "ready", { role: "MERCHANT", name: "seed" }, t(1)));
    if (target === "ready_for_pickup") return;
    const rider = db.riders[i % 3];
    riderAccept(db, o.id, rider.id, { role: "DELIVERY_PARTNER", name: rider.nameBn }, t(1.2));
    if (target === "rider_assigned") return;
    riderAdvance(db, o.id, rider.id, { role: "DELIVERY_PARTNER", name: rider.nameBn }, t(1.5));
    if (target === "picked_up") return;
    riderAdvance(db, o.id, rider.id, { role: "DELIVERY_PARTNER", name: rider.nameBn }, t(1.7));
    if (target === "out_for_delivery") return;
    confirmDelivery(db, o.id, rider.id, o.deliveryOtp, { role: "DELIVERY_PARTNER", name: rider.nameBn }, t(2.4));
  });
  db.notifications = [];
}

function seedSettlements(db: DB) {
  for (const m of db.merchants.filter((x) => x.status === "approved").slice(0, 6)) {
    const gross = tk(8000 + m.ratingCount * 37);
    const commission = Math.floor((gross * db.settings.commissionRateBp) / 10000);
    db.settlements.push({ id: `st-${m.id}-1`, sellerType: "merchant", sellerId: m.id, periodBn: "অক্টোবর ২০২৬ (ডেমো)", grossMinor: gross, commissionMinor: commission, payoutMinor: gross - commission, status: "paid", createdAt: day(-25) });
  }
}

export const DEMO_USERS: Record<string, string> = {
  CUSTOMER: "u-c1",
  EXPAT_CUSTOMER: "u-x1",
  MERCHANT: "u-m1",
  FARMER: "u-f1",
  DELIVERY_PARTNER: "u-d1",
  ADMIN: "u-admin",
  SUPER_ADMIN: "u-admin",
};
