"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEMO_USERS, SEED_VERSION, createSeed } from "./seed";
import type { CartItem, DB, Lang, Role } from "./types";
import type { WeeklyKind } from "./weekly-market";
import type { Actor } from "./db/ops";

export interface Session {
  role: Role;
  userId: string;
  lang: Lang;
  expatCountry: string;
  zoneId: string;
  cart: CartItem[];
  weeklyLists?: Record<string, Partial<Record<WeeklyKind, CartItem[]>>>;
  weeklyMode?: { customerId: string; kind: WeeklyKind };
  couponCode?: string;
  wishlist: string[]; // product ids
  activeMerchantId: string; // demo: which shop the merchant dashboard shows
  activeFarmerId: string;
  activeRiderId: string;
}

interface State {
  db: DB;
  session: Session;
  /** Apply a mutation to a cloned DB. Throws through DomainErrors. */
  mutate: <T>(fn: (draft: DB) => T) => T;
  setSession: (patch: Partial<Session>) => void;
  switchRole: (role: Role) => void;
  resetDemo: () => void;
  addToCart: (productId: string, variantId: string, qty?: number, packageOffer?: boolean) => void;
  setQty: (productId: string, variantId: string, qty: number, packageOffer?: boolean) => void;
  removeFromCart: (productId: string, variantId: string, packageOffer?: boolean) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
}

const defaultSession: Session = {
  role: "CUSTOMER",
  userId: DEMO_USERS.CUSTOMER,
  lang: "bn",
  expatCountry: "IQ",
  zoneId: "z1",
  cart: [],
  wishlist: [],
  activeMerchantId: "m1",
  activeFarmerId: "f1",
  activeRiderId: "d1",
};

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      db: createSeed(),
      session: defaultSession,
      mutate: (fn) => {
        const draft = structuredClone(get().db);
        const result = fn(draft);
        set({ db: draft });
        return result;
      },
      setSession: (patch) => set((s) => ({ session: { ...s.session, ...patch } })),
      switchRole: (role) =>
        set((s) => ({ session: { ...s.session, role, userId: DEMO_USERS[role], weeklyMode: undefined } })),
      resetDemo: () => set((s) => ({ db: createSeed(), session: { ...defaultSession, lang: s.session.lang } })),
      addToCart: (productId, variantId, qty = 1, packageOffer = false) =>
        set((s) => {
          const cart = [...s.session.cart];
          const i = cart.findIndex((c) => c.productId === productId && c.variantId === variantId && !!c.packageOffer === packageOffer);
          if (i >= 0) cart[i] = { ...cart[i], qty: Math.min(99, cart[i].qty + qty) };
          else cart.push({ productId, variantId, qty: Math.min(99, qty), ...(packageOffer ? { packageOffer: true } : {}) });
          return { session: { ...s.session, cart } };
        }),
      setQty: (productId, variantId, qty, packageOffer = false) =>
        set((s) => ({
          session: {
            ...s.session,
            cart: s.session.cart
              .map((c) => (c.productId === productId && c.variantId === variantId && !!c.packageOffer === packageOffer ? { ...c, qty: Math.min(99, qty) } : c))
              .filter((c) => c.qty > 0),
          },
        })),
      removeFromCart: (productId, variantId, packageOffer = false) =>
        set((s) => ({
          session: { ...s.session, cart: s.session.cart.filter((c) => !(c.productId === productId && c.variantId === variantId && !!c.packageOffer === packageOffer)) },
        })),
      clearCart: () => set((s) => ({ session: { ...s.session, cart: [], couponCode: undefined, weeklyMode: undefined } })),
      toggleWishlist: (productId) =>
        set((s) => {
          const w = s.session.wishlist;
          return {
            session: { ...s.session, wishlist: w.includes(productId) ? w.filter((x) => x !== productId) : [...w, productId] },
          };
        }),
    }),
    {
      name: "karimganj-bazar-demo",
      version: SEED_VERSION,
      storage: createJSONStorage(() => localStorage),
      // A new seed version discards old demo data rather than migrating it.
      migrate: () => ({ db: createSeed(), session: defaultSession }) as unknown as State,
    },
  ),
);

export function useSession() {
  return useStore((s) => s.session);
}

export function useDB() {
  return useStore((s) => s.db);
}

export function useActor(): Actor {
  const session = useStore((s) => s.session);
  const db = useStore((s) => s.db);
  const p = db.profiles.find((x) => x.id === session.userId);
  return { role: session.role, name: p?.name ?? session.role, userId: session.userId };
}

export function useCurrentUser() {
  const session = useStore((s) => s.session);
  const db = useStore((s) => s.db);
  return db.profiles.find((x) => x.id === session.userId);
}

export const isExpatRole = (r: Role) => r === "EXPAT_CUSTOMER";
export const isCustomerRole = (r: Role) => r === "CUSTOMER" || r === "EXPAT_CUSTOMER";
export const isAdminRole = (r: Role) => r === "ADMIN" || r === "SUPER_ADMIN";
