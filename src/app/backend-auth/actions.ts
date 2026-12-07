"use server";

import { randomUUID } from "node:crypto";
import { MAX_STAGING_IMAGE_BYTES,stagingImageType } from "@/lib/staging-product-image";
import { redirect } from "next/navigation";
import { createStagingAuthClient } from "@/lib/bazar-staging-auth";

export async function startStagingLogin(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !password || password.length > 1024) redirect("/backend-auth?error=1");
  const client = await createStagingAuthClient();
  if (!client) redirect("/backend-auth");
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) redirect("/backend-auth?error=1");
  redirect("/backend-auth");
}

export async function endStagingLogin() {
  const client = await createStagingAuthClient();
  if (client) {
    const {error}=await client.auth.signOut({ scope:"local" });
    if(error) redirect("/backend-auth?error=1");
  }
  redirect("/backend-auth");
}

export async function uploadStagingProductImage(form:FormData) {
  const client=await createStagingAuthClient();
  if(!client) redirect("/backend-auth");
  const {data:{user}}=await client.auth.getUser();
  if(!user) redirect("/backend-auth");
  const shopId=String(form.get("shop")??"");
  const file=form.get("image");
  if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(shopId) ||
     !(file instanceof File) || !file.size || file.size>MAX_STAGING_IMAGE_BYTES) redirect("/backend-auth?image=invalid");
  const {data:shop}=await client.from("market_shops").select("id").eq("id",shopId).eq("owner_id",user.id).eq("active",true).maybeSingle();
  if(!shop) redirect("/backend-auth?image=denied");
  const bytes=new Uint8Array(await file.arrayBuffer());
  const format=stagingImageType(bytes);
  if(!format || file.type!==format.mime) redirect("/backend-auth?image=invalid");
  const {error}=await client.storage.from("market-product-images").upload(shop.id+"/"+randomUUID()+"."+format.ext,bytes,{contentType:format.mime,upsert:false});
  if(error) redirect("/backend-auth?image=failed");
  redirect("/backend-auth?image=saved");
}
