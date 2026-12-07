"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, ClipboardList, Heart, Languages, MapPin, Pencil, Plus, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { isCustomerRole, useCurrentUser, useStore } from "@/lib/store";
import { ROLE_LABEL, useT } from "@/lib/i18n";
import { deleteRecipient } from "@/lib/db/ops";
import type { Recipient } from "@/lib/types";
import { Badge, Button, Card, EmptyState, Modal, SectionHeader } from "@/components/ui";
import { RecipientFormView } from "@/components/shop/recipient-form";

export default function AccountPage() {
  const { t, pick, n, lang, date } = useT();
  const user = useCurrentUser();
  const db = useStore((s) => s.db);
  const session = useStore((s) => s.session);
  const setSession = useStore((s) => s.setSession);
  const mutate = useStore((s) => s.mutate);
  const [editing, setEditing] = useState<Recipient | "new" | null>(null);
  if (!user) return null;
  const isExpat = session.role === "EXPAT_CUSTOMER";
  const addresses = db.recipients.filter((r) => r.ownerId === user.id);
  const notes = db.notifications.filter((x) => x.userId === user.id).slice(0, 8);
  const L = lang === "bn" ? 0 : 1;

  return (
    <div className="space-y-8">
      <Card className="flex flex-wrap items-center gap-4 p-5">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-primary text-white"><User className="h-7 w-7" /></span>
        <div className="flex-1">
          <h1 className="text-xl font-bold">{user.name}</h1>
          <p className="text-sm text-ink/65">{n(user.phone)} · {pick(db.countries.find((c) => c.code === user.countryCode))}</p>
          <Badge tone="gold" className="mt-1">{ROLE_LABEL[session.role][L]} · {t("ডেমো অ্যাকাউন্ট", "demo account")}</Badge>
        </div>
        <Button variant="outline" onClick={() => setSession({ lang: lang === "bn" ? "en" : "bn" })}><Languages /> {lang === "bn" ? "English" : "বাংলা"}</Button>
      </Card>
      {!isCustomerRole(session.role) && <p className="text-sm text-ink/65">{t("এই পেজটি গ্রাহকদের জন্য। ডেমো বার থেকে গ্রাহক ভূমিকায় যান।", "This page is for customers. Switch role from the demo bar.")}</p>}

      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/orders" className="flex items-center gap-3 rounded-2xl border border-border bg-white p-4 hover:border-secondary"><ClipboardList className="h-5 w-5 text-secondary" /> {t("আমার অর্ডার", "My orders")} ({n(db.orders.filter((o) => o.customerId === user.id).length)})</Link>
        <Link href="/wishlist" className="flex items-center gap-3 rounded-2xl border border-border bg-white p-4 hover:border-secondary"><Heart className="h-5 w-5 text-secondary" /> {t("উইশলিস্ট", "Wishlist")} ({n(session.wishlist.length)})</Link>
        <Link href="/support" className="flex items-center gap-3 rounded-2xl border border-border bg-white p-4 hover:border-secondary"><Bell className="h-5 w-5 text-secondary" /> {t("সহায়তা", "Support")}</Link>
      </div>

      <section>
        <SectionHeader title={isExpat ? t("পরিবারের সদস্য ও ঠিকানা", "Family members & addresses") : t("সংরক্ষিত ঠিকানা", "Saved addresses")} action={<Button size="sm" onClick={() => setEditing("new")}><Plus /> {t("নতুন", "New")}</Button>} />
        {addresses.length === 0 ? (
          <EmptyState icon={<MapPin />} title={t("কোনো ঠিকানা নেই", "No addresses")} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {addresses.map((r) => (
              <Card key={r.id} className="flex justify-between gap-2 p-4">
                <div className="text-sm">
                  <div className="font-semibold">{r.name} <Badge tone="gray">{r.relation}</Badge> {r.isDefault && <Badge>{t("ডিফল্ট", "Default")}</Badge>}</div>
                  <p className="text-ink/70">{r.addressLine}</p>
                  <p className="text-ink/55">{n(r.phone)} · {pick(db.zones.find((z) => z.id === r.zoneId))}</p>
                </div>
                <div className="flex">
                  <Button variant="ghost" size="icon" aria-label={t("সম্পাদনা", "Edit")} onClick={() => setEditing(r)}><Pencil /></Button>
                  <Button variant="ghost" size="icon" className="text-[#B3261E]" aria-label={t("মুছুন", "Delete")} onClick={() => { mutate((d) => deleteRecipient(d, r.id, user.id)); toast(t("মুছে ফেলা হয়েছে", "Deleted")); }}><Trash2 /></Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionHeader title={t("নোটিফিকেশন", "Notifications")} />
        {notes.length === 0 ? (
          <p className="text-sm text-ink/60">{t("নতুন কোনো নোটিফিকেশন নেই।", "No notifications yet.")}</p>
        ) : (
          <Card className="divide-y divide-border">
            {notes.map((x) => (
              <Link key={x.id} href={x.link ?? "#"} className="block p-4 hover:bg-cream">
                <div className="text-sm font-semibold">{x.title}</div>
                <div className="text-sm text-ink/70">{x.body}</div>
                <div className="text-xs text-ink/50">{date(x.at, true)}</div>
              </Link>
            ))}
          </Card>
        )}
        <p className="mt-2 text-xs text-ink/55">{t("প্রোডাকশনে এসএমএস/পুশ নোটিফিকেশন যাবে।", "In production these are also sent by SMS/push.")}</p>
      </section>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? t("নতুন ঠিকানা", "New address") : t("ঠিকানা সম্পাদনা", "Edit address")}>
        <RecipientFormView expat={isExpat} initial={editing && editing !== "new" ? editing : undefined} onDone={() => { setEditing(null); toast.success(t("সংরক্ষণ হয়েছে", "Saved")); }} />
      </Modal>
    </div>
  );
}
