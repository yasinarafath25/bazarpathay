import { z } from "zod";

// Shared zod schemas. In production the same schemas validate Server Action inputs.

export const bdPhone = z.string().trim().regex(/^01[3-9]\d{8}$/, "phone");

export const recipientSchema = z.object({
  name: z.string().trim().min(2, "name").max(60, "name"),
  relation: z.string().trim().min(1, "relation").max(30),
  phone: bdPhone,
  addressLine: z.string().trim().min(8, "address").max(200, "address"),
  zoneId: z.string().min(1, "zone"),
  landmark: z.string().trim().max(80).optional(),
});
export type RecipientForm = z.infer<typeof recipientSchema>;

export const productSchema = z.object({
  nameBn: z.string().trim().min(2, "name").max(80),
  nameEn: z.string().trim().min(2, "name").max(80),
  categoryId: z.string().min(1, "category"),
  labelBn: z.string().trim().min(1, "unit").max(30),
  price: z.coerce.number().positive("price").max(1_000_000, "price"),
  stock: z.coerce.number().int("stock").min(0, "stock").max(100_000),
  image: z.union([z.literal(""), z.string().trim().startsWith("/"), z.url()]).optional(),
  harvestDate: z.string().optional(),
});
export type ProductForm = z.infer<typeof productSchema>;

export const ticketSchema = z.object({
  subject: z.string().trim().min(3, "subject").max(80),
  orderCode: z.string().trim().max(20).optional(),
  message: z.string().trim().min(10, "message").max(1000),
});
export type TicketForm = z.infer<typeof ticketSchema>;

export const ERR_BN: Record<string, [string, string]> = {
  phone: ["সঠিক মোবাইল নম্বর দিন (যেমন ০১৭XXXXXXXX)", "Enter a valid BD mobile number (e.g. 017XXXXXXXX)"],
  name: ["নাম কমপক্ষে ২ অক্ষরের হতে হবে", "Name must be at least 2 characters"],
  relation: ["সম্পর্ক লিখুন", "Enter relation"],
  address: ["পূর্ণ ঠিকানা লিখুন (কমপক্ষে ৮ অক্ষর)", "Enter a full address (min 8 characters)"],
  zone: ["এলাকা নির্বাচন করুন", "Select an area"],
  category: ["ক্যাটাগরি নির্বাচন করুন", "Select a category"],
  unit: ["ইউনিট লিখুন", "Enter a unit"],
  price: ["সঠিক দাম লিখুন", "Enter a valid price"],
  stock: ["সঠিক স্টক সংখ্যা লিখুন", "Enter a valid stock quantity"],
  subject: ["বিষয় লিখুন", "Enter a subject"],
  message: ["কমপক্ষে ১০ অক্ষরে বিস্তারিত লিখুন", "Describe in at least 10 characters"],
};
