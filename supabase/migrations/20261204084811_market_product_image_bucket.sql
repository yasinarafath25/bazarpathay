insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('market-product-images', 'market-product-images', false, 5242880, array['image/jpeg','image/png','image/webp']);

create policy market_product_image_owner_insert on storage.objects
for insert to authenticated with check (
  bucket_id = 'market-product-images'
  and cardinality(storage.foldername(name)) = 1
  and storage.filename(name) ~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|png|webp)$'
  and exists (select 1 from public.market_shops s
    where s.id::text = (storage.foldername(name))[1]
      and s.owner_id = (select auth.uid()) and s.active)
);

create policy market_product_image_owner_read on storage.objects
for select to authenticated using (
  bucket_id = 'market-product-images'
  and exists (select 1 from public.market_shops s
    where s.id::text = (storage.foldername(name))[1]
      and s.owner_id = (select auth.uid()) and s.active)
);
