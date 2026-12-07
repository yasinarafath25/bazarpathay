import { createStagingAuthClient } from "@/lib/bazar-staging-auth";
import { endStagingLogin, startStagingLogin, uploadStagingProductImage } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "বাজার পাঠাই | স্টেজিং লগইন", robots: { index:false, follow:false } };

export default async function BackendAuth({searchParams}: {searchParams:Promise<{error?:string; image?:string}>}) {
 const client=await createStagingAuthClient();
 const {error,image}=await searchParams;
 const user=client ? (await client.auth.getUser()).data.user : null;
 const shops=client&&user ? (await client.from("market_shops").select("id,name").eq("owner_id",user.id).eq("active",true).order("name")).data??[] : [];
 return <main lang="bn" className="mx-auto max-w-lg space-y-4 px-5 py-12">
  <h1 className="text-2xl font-bold">বাজার পাঠাই: স্টেজিং লগইন</h1>
  <p className="text-sm">এই পেজ শুধু ব্যাকএন্ড পরীক্ষার জন্য। ডেমোর কার্ট, রোল আর অর্ডার আলাদা।</p>
  {error && <p role="alert">কাজটি হয়নি। তথ্য মিলিয়ে আবার চেষ্টা করুন।</p>}
  {!client ? <p>পরীক্ষার Supabase প্রজেক্ট এখনো সংযুক্ত নয়।</p> : user ? <>
   <p>পরীক্ষার অ্যাকাউন্ট যাচাই হয়েছে। এই লগইন থেকে ডেমো অ্যাডমিনের কোনো অনুমতি পাওয়া যায় না।</p>
   {image==="saved" && <p role="status">ছবিটি পরীক্ষার স্টোরেজে রাখা হয়েছে।</p>}
   {image && image!=="saved" && <p role="alert">{image==="invalid"?"৭৫০ কিবির মধ্যে JPG, PNG বা WebP ছবি দিন।":"ছবি রাখা যায়নি। দোকানের অনুমতি বা সংযোগ যাচাই করুন।"}</p>}
   {shops.length ? <form action={uploadStagingProductImage} className="space-y-3 rounded border p-4">
    <h2 className="font-semibold">দোকানের পণ্যের ছবি আপলোড</h2>
    <label className="block">দোকান<select name="shop" required className="block w-full rounded border p-2">{shops.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    <label className="block">JPG, PNG বা WebP, সর্বোচ্চ ৭৫০ কিবি<input name="image" type="file" required accept="image/jpeg,image/png,image/webp" className="block w-full rounded border p-2"/></label>
    <button className="rounded bg-primary px-4 py-2 text-white">পরীক্ষার ছবি রাখুন</button>
   </form> : <p>ছবি আপলোডের জন্য অনুমোদিত দোকান প্রয়োজন।</p>}
   <form action={endStagingLogin}><button className="rounded bg-primary px-4 py-2 text-white">লগআউট</button></form>
  </> : <form action={startStagingLogin} className="space-y-3">
   <label className="block">ইমেইল<input type="email" name="email" required autoComplete="username" maxLength={254} className="block w-full rounded border p-2"/></label>
   <label className="block">পাসওয়ার্ড<input type="password" name="password" required autoComplete="current-password" maxLength={1024} className="block w-full rounded border p-2"/></label>
   <button className="rounded bg-primary px-4 py-2 text-white">পরীক্ষার লগইন</button>
  </form>}
 </main>;
}
