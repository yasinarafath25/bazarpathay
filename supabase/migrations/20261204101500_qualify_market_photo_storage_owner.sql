begin;
alter policy market_product_image_owner_insert on storage.objects
with check (
  bucket_id = 'market-product-images'
  and cardinality(storage.foldername(name)) = 1
  and storage.filename(name) ~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|png|webp)$'
  and exists (select 1 from public.market_shops s
    where s.id::text = (storage.foldername(objects.name))[1]
      and s.owner_id = (select auth.uid()) and s.active)
);
alter policy market_product_image_owner_read on storage.objects
using (
  bucket_id = 'market-product-images'
  and exists (select 1 from public.market_shops s
    where s.id::text = (storage.foldername(objects.name))[1]
      and s.owner_id = (select auth.uid()) and s.active)
);
commit;
