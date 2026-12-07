import { expect, it } from "vitest";
import { createSeed } from "@/lib/seed";
import { saveDeliveryPartner, setDeliveryPartnerSuspended } from "@/lib/db/ops";

it("lets only a super admin add, edit and suspend a delivery worker without losing the record", () => {
 const db=createSeed();
 const actor={role:"SUPER_ADMIN" as const,userId:db.profiles.find(p=>p.roles.includes("SUPER_ADMIN"))!.id,name:"boss"};
 const input={nameBn:"Test Rider",phone:"01799998877",vehicleBn:"Bicycle",zoneIds:[db.zones.find(z=>z.active)!.id]};
 expect(()=>saveDeliveryPartner(db,input,{...actor,role:"ADMIN"})).toThrow();
 expect(()=>saveDeliveryPartner(db,{...input,phone:"123"},actor)).toThrow();
 const rider=saveDeliveryPartner(db,input,actor);
 expect(rider.online).toBe(false);
 expect(db.profiles.find(p=>p.id===rider.userId)?.roles).toEqual(["DELIVERY_PARTNER"]);
 expect(()=>saveDeliveryPartner(db,{...input,phone:"+8801799998877"},actor)).toThrow();
 expect(saveDeliveryPartner(db,{...input,id:rider.id,nameBn:"Updated Rider"},actor).id).toBe(rider.id);
 expect(db.profiles.find(p=>p.id===rider.userId)?.name).toBe("Updated Rider");
 expect(()=>setDeliveryPartnerSuspended(db,rider.id,true,{...actor,role:"ADMIN"})).toThrow();
 setDeliveryPartnerSuspended(db,rider.id,true,actor);
 expect(db.riders.find(r=>r.id===rider.id)?.status).toBe("suspended");
 setDeliveryPartnerSuspended(db,rider.id,false,actor);
 expect(db.riders.find(r=>r.id===rider.id)?.status).toBe("active");
 expect(db.audit.filter(x=>x.entityId===rider.id).map(x=>x.action)).toEqual(expect.arrayContaining(["rider.created","rider.updated","rider.suspended","rider.active"]));
});
