import type { CartItem, DB, Order } from "./types";

export type WeeklyKind = "family" | "business";
export const WEEKLY_SLOT = "সকাল ৮টা–১১টা";
const WEEKLY_DAYS: Readonly<Record<string, number>> = { z1: 5, z2: 6 };

export function weeklyDates(db: Pick<DB, "zones">, zoneId: string, now = new Date()): string[] {
  const day = WEEKLY_DAYS[zoneId];
  if (day === undefined || !db.zones.some(z => z.id === zoneId && z.active)) return [];
  const parts = new Intl.DateTimeFormat("en-US", {timeZone:"Asia/Dhaka",year:"numeric",month:"numeric",day:"numeric"}).formatToParts(now);
  const get = (type: string) => Number(parts.find(p=>p.type===type)?.value);
  const today = new Date(Date.UTC(get("year"),get("month")-1,get("day")));
  const first = ((day - today.getUTCDay() + 6) % 7) + 1;
  return [first,first+7].map(d => new Date(today.getTime()+d*86400000).toISOString().slice(0,10));
}

const PRESETS: Record<WeeklyKind, readonly (readonly [string,number,number])[]> = {
  family: [["miniket-rice",0,1],["mosur-dal",0,1],["soybean-oil",0,1],["farm-egg",0,1],["onion",0,1]],
  business: [["miniket-rice",1,2],["mosur-dal",0,3],["soybean-oil",1,1],["farm-egg",1,2],["onion",0,4]],
};
export function starterList(db: Pick<DB, "products">, kind: WeeklyKind): CartItem[] {
  return PRESETS[kind].flatMap(([slug,i,qty])=>{
    const p = db.products.find(p=>p.slug===slug&&p.status==="active");
    const v = p?.variants[i];
    return p&&v ? [{productId:p.id,variantId:v.id,qty}] : [];
  });
}

// Merge only available units, counting regular and discounted lines against the same stock.
export function mergeWeeklyBasket(db: Pick<DB, "products">, cart: CartItem[], list: CartItem[]) {
  const result = cart.map(x=>({...x}));
  let added = 0;
  for (const item of list) {
    const p = db.products.find(p=>p.id===item.productId&&p.status==="active");
    const v = p?.variants.find(v=>v.id===item.variantId);
    if (!v) continue;
    const same = (line:CartItem) => line.productId===item.productId && line.variantId===item.variantId;
    const already = result.filter(same).reduce((s,l)=>s+l.qty,0);
    const qty = Math.max(0,Math.min(Number.isFinite(item.qty)?Math.trunc(item.qty):0,v.stock-already,99-already));
    if (!qty) continue;
    const regular = result.find(line=>same(line)&&!line.packageOffer);
    if (regular) regular.qty+=qty;
    else result.push({productId:item.productId,variantId:item.variantId,qty});
    added+=qty;
  }
  return {cart:result,added};
}

export function weeklyGroups(orders: Order[]) {
  const groups = new Map<string, { key:string; zoneId:string; date:string; orders:Order[] }>();
  for (const order of orders) {
    if (!order.weeklyKind || !["succeeded","cod_due","cod_collected"].includes(order.paymentStatus) || ["delivered","cancelled","rejected","failed_delivery"].includes(order.status)) continue;
    const {zoneId} = order.recipient;
    const key = JSON.stringify([order.scheduledDate,zoneId]);
    const batch = groups.get(key) ?? {key,zoneId,date:order.scheduledDate,orders:[]};
    batch.orders.push(order);
    groups.set(key,batch);
  }
  return [...groups.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.zoneId.localeCompare(b.zoneId));
}
