"use client";

import Link from "next/link";
import { ArrowRight, BadgePercent, CalendarDays, Clock, CreditCard, Headphones, MapPin, Package, Plane, ShieldCheck, ShoppingBag, Star, Store, Truck, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { Badge, buttonVariants, Card, DemoTag, SectionHeader, cn } from "@/components/ui";
import { CategoryPhoto, ProductRow, ShopLogo } from "@/components/shop/product-bits";
import { PackageCard } from "@/components/shop/package-card";

export default function HomePage() {
  const { t, pick, money, n, lang } = useT();
  const db = useStore((s) => s.db);
  const active = db.products.filter((p) => p.status === "active");
  const popular = [...active].sort((a, b) => b.ratingCount - a.ratingCount).slice(0, 10);
  const veg = active.filter((p) => p.categoryId === "c-veg").slice(0, 10);
  const farm = active.filter((p) => p.sellerType === "farmer").slice(0, 10);
  const shops = db.merchants.filter((m) => m.status === "approved").slice(0, 6);
  const priceBoard = ["miniket-rice", "mosur-dal", "soybean-oil", "potato", "onion", "farm-egg", "broiler", "rui-fish"]
    .map((s) => active.find((p) => p.slug === s))
    .filter(Boolean) as typeof active;
  const trend = [1, 0, -1, -1, 1, 0, -1, 1];

  return (
    <div className="space-y-12 md:space-y-16">
      {/* Hero */}
      <section className="role-cover role-banner role-banner-shop">
        <div className="role-cover-content">
          <Badge className="mb-4 bg-gold text-ink">
            <MapPin className="h-3 w-3" /> {t("করিমগঞ্জ, কিশোরগঞ্জ", "Karimganj, Kishoreganj")}
          </Badge>
          <h1 className="text-3xl font-bold leading-tight md:text-[2.6rem]">আপনার এলাকার বাজার, এখন আপনার হাতের মুঠোয়।</h1>
          <p className="mt-4 max-w-lg text-[15px] text-cream/85 md:text-base">
            দেশে কিংবা প্রবাসে, করিমগঞ্জের স্থানীয় বাজার থেকে পরিবারের প্রয়োজনীয় পণ্য পৌঁছে দিন ঘরের দরজায়।
          </p>
          {lang === "en" && (
            <p className="mt-2 text-sm text-cream/70">Your local bazar, now in your hand — from home or abroad, deliver family essentials to the door.</p>
          )}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/products" className={cn(buttonVariants({ variant: "gold", size: "lg" }))}>
              <ShoppingBag /> এখনই বাজার করুন
            </Link>
            <Link href="/expat" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "border-cream/40 bg-transparent text-cream hover:bg-cream/10 hover:text-white")}>
              <Plane /> প্রবাস থেকে পরিবারের জন্য কিনুন
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-cream/80">
            <span className="flex items-center gap-1.5"><Truck className="h-4 w-4" /> {t("একই দিনে ডেলিভারি", "Same-day delivery")}</span>
            <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" /> {t("ওটিপি দিয়ে ডেলিভারি নিশ্চিত", "OTP-confirmed delivery")}</span>
          </div>
        </div>
        <div className="role-banner-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/role-headers/customer.webp" alt="" width={840} height={560} decoding="async" />
        </div>
      </section>

      {/* Expat */}
      <section className="grid gap-5 rounded-3xl border border-border bg-white p-6 md:grid-cols-[1.2fr_1fr] md:p-8">
        <div>
          <Badge tone="blue"><Plane className="h-3 w-3" /> {t("প্রবাসীদের জন্য বাজার", "For expatriates")}</Badge>
          <h2 className="mt-3 text-2xl font-bold">{t("ইরাক, সৌদি, দুবাই, মালয়েশিয়া — যেখানেই থাকুন", "Iraq, Saudi, Dubai, Malaysia — wherever you are")}</h2>
          <p className="mt-2 text-ink/70">
            {t(
              "পণ্য বেছে নিন, পরিবারের ঠিকানা দিন, অনলাইনে পেমেন্ট করুন। ডেলিভারির প্রতিটি ধাপ দেখুন — পরিবার ওটিপি দিয়ে গ্রহণ নিশ্চিত করবে।",
              "Pick products, add your family's address, pay online and follow every step. Your family confirms receipt with an OTP.",
            )}
          </p>
          <Link href="/expat" className={cn(buttonVariants({ size: "lg" }), "mt-5")}>
            {t("প্রবাসী বাজার শুরু করুন", "Start expat shopping")} <ArrowRight />
          </Link>
        </div>
        <ol className="grid gap-3 text-sm">
          {[
            [Plane, t("দেশ নির্বাচন — নিজের মুদ্রায় আনুমানিক দাম", "Pick your country — estimated price in your currency")],
            [Package, t("পণ্য বা তৈরি প্যাকেজ কার্টে যোগ", "Add products or a ready package")],
            [CalendarDays, t("পরিবারের সদস্য ও ডেলিভারির তারিখ", "Choose family member & date")],
            [CreditCard, t("আন্তর্জাতিক কার্ডে পেমেন্ট (ডেমোতে সিমুলেটেড)", "Pay by international card (simulated in demo)")],
            [Truck, t("লাইভ স্ট্যাটাস ও ডেলিভারি নিশ্চিতকরণ", "Live status & delivery confirmation")],
          ].map(([Icon, label], i) => {
            const I = Icon as typeof Plane;
            return (
              <li key={i} className="flex items-center gap-3 rounded-xl bg-cream p-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-white"><I className="h-4 w-4" /></span>
                <span className="font-medium">{label as string}</span>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Categories */}
      <section>
        <SectionHeader title={t("ক্যাটাগরি", "Categories")} action={<Link href="/products" className="text-sm font-semibold text-primary">{t("সব দেখুন", "View all")}</Link>} />
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-8">
          {db.categories.map((c) => (
            <Link
              key={c.id}
              href={c.regulated ? "/support" : `/categories/${c.slug}`}
              className="group flex flex-col items-center overflow-hidden rounded-2xl border border-border bg-white p-1.5 pb-2 text-center hover:border-secondary focus-visible:outline-2 focus-visible:outline-primary sm:p-2"
            >
              <CategoryPhoto category={c} className="aspect-[4/3] w-full rounded-xl" />
              <span className="mt-2 text-xs font-medium leading-tight sm:text-sm">{pick(c)}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Today's prices */}
      <section>
        <SectionHeader
          title={t("আজকের বাজারদর", "Today's market prices")}
          subtitle={t("করিমগঞ্জ কেন্দ্রীয় বাজার (নমুনা) — দাম ও পরিবর্তন ডেমো ডেটা", "Karimganj central bazar (sample) — prices and changes are demo data")}
          action={<DemoTag />}
        />
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border sm:grid sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4">
            {priceBoard.map((p, i) => {
              const d = trend[i];
              const Icon = d > 0 ? TrendingUp : d < 0 ? TrendingDown : Minus;
              return (
                <li key={p.id} className="flex items-center justify-between gap-3 p-4 sm:border-b sm:border-border">
                  <Link href={`/products/${p.slug}`} className="min-w-0">
                    <div className="truncate font-medium">{pick(p)}</div>
                    <div className="text-xs text-ink/55">{lang === "bn" ? p.variants[0].labelBn : p.variants[0].labelEn}</div>
                  </Link>
                  <div className="text-right">
                    <div className="font-bold text-primary">{money(p.variants[0].priceMinor)}</div>
                    <div className={cn("flex items-center justify-end gap-0.5 text-xs", d > 0 ? "text-[#B3261E]" : d < 0 ? "text-secondary" : "text-ink/50")}>
                      <Icon className="h-3 w-3" /> {d === 0 ? t("অপরিবর্তিত", "No change") : d > 0 ? t("বেড়েছে", "Up") : t("কমেছে", "Down")}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>

      <section>
        <SectionHeader title={t("জনপ্রিয় পণ্য", "Popular products")} action={<Link href="/products" className="text-sm font-semibold text-primary">{t("সব দেখুন", "View all")}</Link>} />
        <ProductRow products={popular} />
      </section>

      <section>
        <SectionHeader title={t("তাজা শাকসবজি", "Fresh vegetables")} action={<Link href="/categories/vegetables" className="text-sm font-semibold text-primary">{t("সব দেখুন", "View all")}</Link>} />
        <ProductRow products={veg} />
      </section>

      <section className="rounded-3xl bg-[#EEF3E6] p-5 md:p-8">
        <SectionHeader
          title={t("স্থানীয় কৃষকের পণ্য", "From local farmers")}
          subtitle={t("মধ্যস্বত্বভোগী ছাড়া সরাসরি কৃষকের কাছ থেকে", "Straight from the farmer, no middlemen")}
          action={<Link href="/farmers" className="text-sm font-semibold text-primary">{t("কৃষকদের দেখুন", "Meet farmers")}</Link>}
        />
        <ProductRow products={farm} />
      </section>

      <section>
        <SectionHeader title={t("কাছাকাছি দোকান", "Nearby shops")} action={<Link href="/shops" className="text-sm font-semibold text-primary">{t("সব দোকান", "All shops")}</Link>} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shops.map((m) => (
            <Link key={m.id} href={`/shops/${m.slug}`} className="flex items-center gap-3 rounded-2xl border border-border bg-white p-4 hover:border-secondary">
              <ShopLogo name={m.nameBn} color={m.logoColor} />
              <div className="min-w-0">
                <div className="truncate font-semibold">{pick(m)}</div>
                <div className="text-xs text-ink/60">{lang === "bn" ? m.typeBn : m.typeEn}</div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-ink/70">
                  <span className="flex items-center gap-0.5"><Star className="h-3 w-3 fill-gold text-gold" /> {n(m.rating.toFixed(1))}</span>
                  <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" /> {m.hours}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader title={t("বিশেষ অফার", "Special offers")} action={<DemoTag />} />
        <div className="grid gap-3 md:grid-cols-3">
          {db.banners.filter((b) => b.active).map((b, i) => (
            <Link
              key={b.id}
              href={b.href}
              className={cn("flex min-h-32 flex-col justify-between rounded-2xl p-5", i === 0 ? "bg-gold text-ink" : i === 1 ? "bg-secondary text-white" : "bg-white border border-border")}
            >
              <BadgePercent className="h-6 w-6" />
              <div>
                <div className="text-lg font-bold leading-snug">{lang === "bn" ? b.titleBn : b.titleEn}</div>
                <div className="mt-1 text-sm opacity-80">{b.subtitleBn}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader title={t("পারিবারিক বাজার প্যাকেজ", "Family grocery packages")} action={<Link href="/packages" className="text-sm font-semibold text-primary">{t("সব প্যাকেজ", "All packages")}</Link>} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {db.packages.filter(p=>!p.hidden).slice(0, 3).map((p) => (
            <PackageCard key={p.id} pkg={p} />
          ))}
        </div>
      </section>

      <section>
        <SectionHeader title={t("কীভাবে কাজ করে", "How it works")} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [Store, t("দোকান ও পণ্য বাছুন", "Choose shop & products"), t("করিমগঞ্জের দোকান ও কৃষকের পণ্য এক জায়গায়।", "Local shops and farmers in one place.")],
            [ShoppingBag, t("কার্টে যোগ করুন", "Add to cart"), t("দাম, ডেলিভারি চার্জ সব আগেই দেখুন।", "See prices and delivery fee upfront.")],
            [CreditCard, t("পেমেন্ট করুন", "Pay"), t("ক্যাশ অন ডেলিভারি, মোবাইল ব্যাংকিং বা কার্ড।", "Cash on delivery, mobile wallet or card.")],
            [Truck, t("ঘরে পৌঁছে যাবে", "Delivered home"), t("স্থানীয় ডেলিভারি কর্মী ওটিপি দিয়ে হস্তান্তর করবেন।", "A local rider hands over with an OTP.")],
          ].map(([Icon, title, body], i) => {
            const I = Icon as typeof Store;
            return (
              <Card key={i} className="p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-gold/25 font-bold text-ink">{n(i + 1)}</span>
                  <I className="h-5 w-5 text-secondary" />
                </div>
                <h3 className="mt-3 font-semibold">{title as string}</h3>
                <p className="mt-1 text-sm text-ink/65">{body as string}</p>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-border bg-white p-6 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-primary text-white"><Headphones className="h-6 w-6" /></span>
          <div>
            <h2 className="text-lg font-bold">{t("সাহায্য দরকার?", "Need help?")}</h2>
            <p className="text-sm text-ink/65">{t("অর্ডার, পেমেন্ট বা ডেলিভারি নিয়ে আমাদের জানান।", "Tell us about any order, payment or delivery issue.")} ({db.settings.supportPhone})</p>
          </div>
        </div>
        <Link href="/support" className={buttonVariants({ variant: "outline" })}>{t("সহায়তা কেন্দ্র", "Support centre")}</Link>
      </section>
    </div>
  );
}
