import { describe, expect, it } from "vitest";
import { createSeed } from "@/lib/seed";
import { placeOrder } from "@/lib/db/ops";
import { mergeWeeklyBasket, starterList, WEEKLY_SLOT, weeklyDates, weeklyGroups } from "@/lib/weekly-market";

describe("regular groceries",()=>{
  it("uses Bangladesh day and limits sample routes to active configured zones",()=>{
    const db=createSeed();
    const thursday=new Date("2026-12-03T17:00:00Z");
    expect(weeklyDates(db,"z1",thursday)).toEqual(["2026-12-04","2026-12-11"]);
    expect(weeklyDates(db,"z1",new Date("2026-12-03T18:00:00Z"))).toEqual(["2026-12-11","2026-12-18"]);
    expect(weeklyDates(db,"z2",thursday)).toEqual(["2026-12-05","2026-12-12"]);
    expect(weeklyDates(db,"z3",thursday)).toEqual([]);
    db.zones.find(z=>z.id==="z1")!.active=false;
    expect(weeklyDates(db,"z1",thursday)).toEqual([]);
  });
  it("makes the business basket larger and does not oversell across discounted and regular lines",()=>{
    const db=createSeed();
    const home=starterList(db,"family"), shop=starterList(db,"business");
    expect(home).toHaveLength(5);
    expect(shop).toHaveLength(5);
    expect(shop.reduce((sum,l)=>sum+l.qty,0)).toBeGreaterThan(home.reduce((sum,l)=>sum+l.qty,0));
    const first=home[0];
    db.products.find(p=>p.id===first.productId)!.variants.find(v=>v.id===first.variantId)!.stock=3;
    const cart=[{...first,qty:2,packageOffer:true}];
    const added=mergeWeeklyBasket(db,cart,[{...first,qty:5}]);
    expect(added.cart).toEqual([...cart,{...first,qty:1}]);
    expect(added.added).toBe(1);
    expect(cart).toHaveLength(1);
  });
  it("records weekly orders only for a valid recipient and slot, groups paid orders by date and zone",()=>{
    const db=createSeed();
    db.orders=[];
    const recipient=db.recipients.find(r=>r.ownerId==="u-x1"&&r.zoneId==="z2")!;
    const input={customerId:recipient.ownerId,recipient,buyerCountry:"IQ",isExpat:true,items:starterList(db,"family"),
      scheduledDate:"2026-12-05",slot:WEEKLY_SLOT,weeklyKind:"family" as const,paymentMethod:"card_intl" as const,
      idempotencyKey:"weekly-1",at:"2026-12-03T12:00:00Z"};
    expect(placeOrder(db,{...input,scheduledDate:"2026-12-04"})).toEqual({ok:false,code:"weekly_slot_invalid"});
    expect(placeOrder(db,{...input,customerId:"different"})).toEqual({ok:false,code:"weekly_slot_invalid"});
    expect(db.orders).toHaveLength(0);
    const o=placeOrder(db,input);
    expect(o.ok&&o.order.weeklyKind).toBe("family");
    expect(placeOrder(db,{...input,idempotencyKey:"weekly-2",weeklyKind:"business"}).ok).toBe(true);
    expect(placeOrder(db,{...input,idempotencyKey:"weekly-3",simulatedOutcome:"pending"}).ok).toBe(true);
    expect(weeklyGroups(db.orders)).toHaveLength(1);
    expect(weeklyGroups(db.orders)[0]).toMatchObject({date:"2026-12-05",zoneId:"z2"});
    expect(weeklyGroups(db.orders)[0].orders).toHaveLength(2);
  });
});
