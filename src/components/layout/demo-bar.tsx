"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FlaskConical, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { ROLE_LABEL, useT } from "@/lib/i18n";
import type { Role } from "@/lib/types";
import { Button, Modal } from "@/components/ui";

const ROLES: { role: Role; home: string }[] = [
  { role: "CUSTOMER", home: "/" },
  { role: "EXPAT_CUSTOMER", home: "/expat" },
  { role: "MERCHANT", home: "/merchant" },
  { role: "FARMER", home: "/farmer" },
  { role: "DELIVERY_PARTNER", home: "/delivery" },
  { role: "SUPER_ADMIN", home: "/admin" },
];

export function DemoBar() {
  const { t, lang } = useT();
  const role = useStore((s) => s.session.role);
  const switchRole = useStore((s) => s.switchRole);
  const resetDemo = useStore((s) => s.resetDemo);
  const setSession = useStore((s) => s.setSession);
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="sticky top-0 z-50 bg-gold shadow-[inset_0_-1px_0_#c99232] text-ink">
      <div className="mx-auto flex h-11 max-w-7xl items-center gap-2 px-3 text-xs sm:text-sm">
        <span className="flex shrink-0 items-center gap-1 font-bold">
          <FlaskConical className="h-4 w-4" aria-hidden /> {t("ডেমো মোড", "Demo Mode")}
        </span>
        <label htmlFor="role-switch" className="sr-only">
          {t("ভূমিকা পরিবর্তন", "Switch role")}
        </label>
        <select
          id="role-switch"
          value={role === "ADMIN" ? "SUPER_ADMIN" : role}
          onChange={(e) => {
            const r = e.target.value as Role;
            switchRole(r);
            toast.success(t("ভূমিকা পরিবর্তন হয়েছে", "Role switched"), { description: ROLE_LABEL[r][lang === "bn" ? 0 : 1] });
            router.push(ROLES.find((x) => x.role === r)!.home);
          }}
          className="h-8 min-w-0 flex-1 rounded-lg border border-ink/20 bg-white/80 px-2 font-medium sm:max-w-56 sm:flex-none"
        >
          {ROLES.map((r) => (
            <option key={r.role} value={r.role}>
              {t("দেখুন: ", "View as: ")}
              {ROLE_LABEL[r.role][lang === "bn" ? 0 : 1]}
            </option>
          ))}
        </select>
        <button
          onClick={() => setSession({ lang: lang === "bn" ? "en" : "bn" })}
          className="h-8 shrink-0 rounded-lg border border-ink/20 bg-white/80 px-2 font-semibold cursor-pointer"
          aria-label={t("Switch to English", "বাংলায় দেখুন")}
        >
          {lang === "bn" ? "EN" : "বাং"}
        </button>
        <button
          onClick={() => setConfirm(true)}
          className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-ink/20 bg-white/80 px-2 font-medium cursor-pointer"
          aria-label={t("ডেমো ডেটা রিসেট", "Reset demo data")}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t("রিসেট", "Reset")}</span>
        </button>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title={t("ডেমো ডেটা রিসেট করবেন?", "Reset demo data?")}>
        <p className="text-sm text-ink/75">
          {t(
            "সব ডেমো অর্ডার, কার্ট ও পরিবর্তন মুছে প্রাথমিক নমুনা ডেটা ফিরে আসবে। এটি শুধু এই ব্রাউজারে সংরক্ষিত।",
            "All demo orders, cart and changes will be replaced with the original sample data. Data is stored only in this browser.",
          )}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirm(false)}>
            {t("না", "Cancel")}
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              resetDemo();
              setConfirm(false);
              toast.success(t("ডেমো ডেটা রিসেট হয়েছে", "Demo data reset"));
              router.push("/");
            }}
          >
            {t("রিসেট করুন", "Reset")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
