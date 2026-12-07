create table public.market_products (
 id uuid primary key default gen_random_uuid(),
 shop_id uuid not null references public.market_shops(id),
 name text not null check (char_length(btrim(name)) between 2 and 120),
 unit_name text not null check (char_length(btrim(unit_name)) between 1 and 50),
 price_minor integer not null check (price_minor between 1 and 100000000),
 stock_on_hand integer not null default 0 check (stock_on_hand between 0 and 1000000),
 stock_reserved integer not null default 0 check (stock_reserved between 0 and stock_on_hand),
 image_path text check (image_path is null or (
   split_part(image_path,'/',1) = shop_id::text
   and image_path ~ '^[a-f0-9-]+/[a-f0-9-]+\.(jpg|png|webp)$'
 )),
 state text not null default 'draft' check (state in ('draft','active','hidden')),
 created_at timestamptz not null default now()
);
create index market_products_shop_state_idx on public.market_products(shop_id,state);
alter table public.market_products enable row level security;
revoke all on public.market_products from public, anon, authenticated;
grant select on public.market_products to authenticated;
grant insert (shop_id,name,unit_name,price_minor,stock_on_hand,image_path) on public.market_products to authenticated;
grant update (name,unit_name,price_minor,stock_on_hand,image_path) on public.market_products to authenticated;
create policy market_product_owner_read on public.market_products for select to authenticated
using (exists (select 1 from public.market_shops s where s.id=shop_id and s.owner_id=(select auth.uid()) and s.active) or (select bazar_private.is_market_admin()));
create policy market_product_owner_add on public.market_products for insert to authenticated
with check (state='draft' and stock_reserved=0 and exists (select 1 from public.market_shops s where s.id=shop_id and s.owner_id=(select auth.uid()) and s.active));
create policy market_product_owner_update on public.market_products for update to authenticated
using (exists (select 1 from public.market_shops s where s.id=shop_id and s.owner_id=(select auth.uid()) and s.active))
with check (exists (select 1 from public.market_shops s where s.id=shop_id and s.owner_id=(select auth.uid()) and s.active));
