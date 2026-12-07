import { expect, it } from "vitest";
import { createSeed } from "@/lib/seed";
import { saveManagedSeller, setManagedSellerStatus } from "@/lib/db/ops";
import { sellerCanSell } from "@/lib/pricing";

it("lets a super admin add and edit shops and farmers, grant role on approval, and suspend without erasing records", () => {
 const db=createSeed(), account=db.profiles.find(p=>p.id==="u-c1")!;
 const actor={role:"SUPER_ADMIN" as const,userId:db.profiles.find(p=>p.roles.includes("SUPER_ADMIN"))!.id,name:"boss"};
 const draft={accountId:account.id,nameBn:"New Shop",nameEn:"",place:db.markets[0].id,detail:"Grocery",phone:"01799998876",zoneIds:[db.zones[0].id]};
 expect(()=>saveManagedSeller(db,"merchants",draft,{...actor,role:"ADMIN"})).toThrow();
 const id=saveManagedSeller(db,"merchants",draft,actor);
 const ref={sellerType:"merchant" as const,sellerId:id};
 expect(sellerCanSell(db,ref)).toBe(false);
 expect(account.roles).not.toContain("MERCHANT");
 setManagedSellerStatus(db,"merchants",id,"approved",actor);
 expect(sellerCanSell(db,ref)).toBe(true);
 expect(account.roles).toContain("MERCHANT");
 saveManagedSeller(db,"merchants",{...draft,id,nameBn:"Edited Shop",accountId:"ignored"},actor);
 expect(db.merchants.find(s=>s.id===id)).toMatchObject({nameBn:"Edited Shop",ownerId:account.id});
 setManagedSellerStatus(db,"merchants",id,"suspended",actor);
 expect(sellerCanSell(db,ref)).toBe(false);
 expect(db.merchants.find(s=>s.id===id)).toBeDefined();
 const f=saveManagedSeller(db,"farmers",{...draft,place:"Village",detail:"Rice"},actor);
 setManagedSellerStatus(db,"farmers",f,"approved",actor);
 expect(account.roles).toContain("FARMER");
 expect(sellerCanSell(db,{sellerType:"farmer",sellerId:f})).toBe(true);
});