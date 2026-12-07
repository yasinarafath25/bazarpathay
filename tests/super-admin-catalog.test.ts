import { expect, test } from "vitest";
import { createSeed } from "@/lib/seed";
import { saveAdminCategory,removeAdminCategory,saveAdminCoupon,setAdminCouponActive,saveAdminBanner,setAdminBannerActive,saveAdminUser,setAdminUserBlocked,saveAdminZone,setAdminZoneActive,saveAdminPackage,setAdminPackageHidden,saveAdminFamilyPromo,placeOrder } from "@/lib/db/ops";
import {DEFAULT_FAMILY_PROMO,EXPAT_COUPON,familyOfferProgress,validateCoupon} from "@/lib/pricing";
function setup() {const db=createSeed();const boss={userId:db.profiles.find(p=>p.roles.includes("SUPER_ADMIN"))!.id,role:"SUPER_ADMIN" as const,name:"boss"};return {db,boss};}
test("catalog edits keep referenced categories and ordinary admins cannot change owner controls",()=>{
 const {db,boss}=setup();
 expect(()=>saveAdminCategory(db,"","Test","Test",{...boss,role:"ADMIN"})).toThrow();
 saveAdminCategory(db,"","Test","Test",boss);
 const cat=db.categories.find(c=>c.nameBn==="Test")!;
 saveAdminCategory(db,cat.id,"Edited","Edited",boss);
 expect(cat.nameBn).toBe("Edited");
 removeAdminCategory(db,cat.id,boss);expect(db.categories.some(c=>c.id===cat.id)).toBe(false);
 expect(()=>removeAdminCategory(db,db.products[0].categoryId,boss)).toThrow();
});
test("coupon and banner can be edited and disabled without erasing history",()=>{
 const {db,boss}=setup();
 const c={code:"TEST42",kind:"flat" as const,value:1000,minOrderMinor:0,expiresAt:"2027-06-30T23:59:59Z"};
 saveAdminCoupon(db,c,boss);const cp=db.coupons.find(x=>x.code===c.code)!;cp.used=2;
 saveAdminCoupon(db,{...c,value:1500},boss,c.code);setAdminCouponActive(db,c.code,false,boss);
 expect(cp).toMatchObject({used:2,active:false,value:1500});
 const b={titleBn:"Test banner",titleEn:"Test banner",subtitleBn:"Details",href:"/products"};
 expect(()=>saveAdminBanner(db,{...b,href:"//other.invalid"},boss)).toThrow();
 saveAdminBanner(db,b,boss);const row=db.banners.find(x=>x.titleBn===b.titleBn)!;
 expect(row.active).toBe(false);setAdminBannerActive(db,row.id,true,boss);expect(row.active).toBe(true);
});
test("blocking and inactive delivery zones stop new orders without touching history",()=>{
 const {db,boss}=setup();
 saveAdminUser(db,{name:"Test customer",phone:"01799995555"},boss);
 const p=db.profiles.find(x=>x.phone==="01799995555")!;
 saveAdminZone(db,{nameBn:"Test zone",nameEn:"Test zone",feeMinor:4500},boss);
 const z=db.zones.find(x=>x.nameEn==="Test zone")!;
 const input={customerId:p.id,items:[{productId:"p1",variantId:"p1v1",qty:1}],isExpat:false,buyerCountry:"BD",recipient:{...db.recipients[0],zoneId:z.id},scheduledDate:"2026-12-05",slot:"day",paymentMethod:"cod" as const,idempotencyKey:"admin-workflow"};
 const count=db.orders.length;
 setAdminUserBlocked(db,p.id,true,boss);expect(placeOrder(db,input)).toEqual({ok:false,code:"customer_blocked"});
 setAdminUserBlocked(db,p.id,false,boss);setAdminZoneActive(db,z.id,false,boss);expect(placeOrder(db,input)).toEqual({ok:false,code:"zone_unavailable"});
 expect(db.orders).toHaveLength(count);
});
test("packages can be drafted, shown and hidden with original contents retained",()=>{
 const {db,boss}=setup(),item=db.products.find(p=>p.slug==="miniket-rice")!;
 const draft={nameBn:"Test pack",nameEn:"Test pack",descriptionBn:"",descriptionEn:"",items:[{productId:item.id,variantId:item.variants[0].id,qty:2}]};
 saveAdminPackage(db,draft,boss);const p=db.packages.find(x=>x.nameBn===draft.nameBn)!;
 expect(p.hidden).toBe(true);setAdminPackageHidden(db,p.id,false,boss);expect(p.hidden).toBe(false);
 setAdminPackageHidden(db,p.id,true,boss);expect(p.items).toEqual(draft.items);
});

test("special offers use owner settings and retain historical order totals",()=>{
 const {db,boss}=setup(),before=db.orders.map(o=>o.totalMinor);
 saveAdminFamilyPromo(db,{...DEFAULT_FAMILY_PROMO,enabled:false,couponEnabled:false},boss);
 expect(familyOfferProgress(db,"u-x1",100000)).toBeUndefined();
 expect(validateCoupon(db,EXPAT_COUPON,100000,new Date(),true)).toEqual({error:"inactive"});
 expect(db.orders.map(o=>o.totalMinor)).toEqual(before);
});
