"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, LifeBuoy, Phone } from "lucide-react";
import { toast } from "sonner";
import { useCurrentUser, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { ERR_BN, ticketSchema, type TicketForm } from "@/lib/validation";
import { uid, nowIso } from "@/lib/db/ops";
import { Badge, Button, Card, Field, Input, Textarea } from "@/components/ui";

function Inner() {
  const { t, lang, date } = useT();
  const user = useCurrentUser();
  const mutate = useStore((s) => s.mutate);
  const db = useStore((s) => s.db);
  const orderCode = useSearchParams().get("order") ?? "";
  const { register, handleSubmit, reset, formState } = useForm<TicketForm>({ resolver: zodResolver(ticketSchema), defaultValues: { subject: "", orderCode, message: "" } });
  const err = (k: keyof TicketForm) => { const m = formState.errors[k]?.message; return m ? ERR_BN[m]?.[lang === "bn" ? 0 : 1] ?? m : undefined; };
  const mine = db.tickets.filter((x) => x.userId === user?.id);
  const faqs: [string, string, string, string][] = [
    ["প্রবাস থেকে কীভাবে পেমেন্ট করব?", "How do I pay from abroad?", "আন্তর্জাতিক কার্ড দিয়ে (প্রোডাকশনে গেটওয়ে অনুমোদনের পর)। এই ডেমোতে পেমেন্ট সিমুলেটেড।", "With an international card (once a gateway is approved in production). Payments are simulated in this demo."],
    ["পরিবার কীভাবে ডেলিভারি নিশ্চিত করবে?", "How does my family confirm delivery?", "প্রতিটি অর্ডারের একটি ওটিপি থাকে। পণ্য হাতে পেলে ডেলিভারি কর্মীকে কোড দেবেন।", "Each order has an OTP. The recipient gives it to the rider on receipt."],
    ["অর্ডার বাতিল করা যাবে?", "Can I cancel?", "দোকান গ্রহণ করার আগে পর্যন্ত। অগ্রিম পেমেন্ট হলে রিফান্ড অনুরোধ তৈরি হয়।", "Until a seller accepts. Prepaid orders get a refund request."],
    ["ওষুধ কেনা যাবে?", "Can I buy medicines?", "এখনো না। ফার্মেসি নিয়ন্ত্রিত ক্যাটাগরি হিসেবে লাইসেন্স ও প্রেসক্রিপশন যাচাই সহ ভবিষ্যতে আসবে।", "Not yet. Pharmacy will come later as a regulated category with licence and prescription checks."],
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><LifeBuoy className="h-6 w-6 text-secondary" /> {t("গ্রাহক সহায়তা", "Customer support")}</h1>
        <p className="mt-1 flex items-center gap-2 text-sm text-ink/65"><Phone className="h-4 w-4" /> {db.settings.supportPhone}</p>
        <div className="mt-5 space-y-2">
          {faqs.map(([qb, qe, ab, ae]) => (
            <details key={qb} className="group rounded-2xl border border-border bg-white p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between font-medium">{lang === "bn" ? qb : qe}<ChevronDown className="h-4 w-4 transition group-open:rotate-180" /></summary>
              <p className="mt-2 text-sm text-ink/70">{lang === "bn" ? ab : ae}</p>
            </details>
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <Card className="p-5">
          <h2 className="mb-3 font-semibold">{t("সমস্যা জানান", "Open a ticket")}</h2>
          <form noValidate className="space-y-3" onSubmit={handleSubmit((v) => {
            if (!user) return;
            mutate((d) => { d.tickets.unshift({ id: uid("tkt"), userId: user.id, userName: user.name, orderCode: v.orderCode || undefined, subject: v.subject, message: v.message, status: "open", createdAt: nowIso() }); });
            reset({ subject: "", orderCode: "", message: "" });
            toast.success(t("টিকিট জমা হয়েছে। শীঘ্রই যোগাযোগ করা হবে।", "Ticket submitted. We'll be in touch."));
          })}>
            <Field label={t("বিষয়", "Subject")} htmlFor="tk-s" error={err("subject")}><Input id="tk-s" {...register("subject")} /></Field>
            <Field label={t("অর্ডার নম্বর (ঐচ্ছিক)", "Order number (optional)")} htmlFor="tk-o"><Input id="tk-o" placeholder="KB-10001" {...register("orderCode")} /></Field>
            <Field label={t("বিস্তারিত", "Details")} htmlFor="tk-m" error={err("message")}><Textarea id="tk-m" {...register("message")} /></Field>
            <Button type="submit" className="w-full">{t("জমা দিন", "Submit")}</Button>
          </form>
        </Card>
        {mine.length > 0 && (
          <Card className="divide-y divide-border">
            {mine.map((x) => (
              <div key={x.id} className="p-4 text-sm">
                <div className="flex justify-between"><span className="font-semibold">{x.subject}</span><Badge tone={x.status === "resolved" ? "green" : "gold"}>{x.status}</Badge></div>
                <p className="text-ink/70">{x.message}</p>
                <p className="text-xs text-ink/50">{date(x.createdAt)} {x.orderCode && `· ${x.orderCode}`}</p>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}

export default function SupportPage() {
  return <Suspense><Inner /></Suspense>;
}
