-- ============================================================
-- Wardrobe Stylist — Supabase Schema
-- Run this entire file in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- 1. Items table — stores clothing & jewelry metadata
create table if not exists items (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  category     text not null,
  colors       text[] not null default '{}',
  formality    text[] not null default '{}',
  season       text[] not null default '{}',
  image_path   text,          -- path inside the 'wardrobe' storage bucket
  image_url    text,          -- public URL for fast reads
  user_id      text not null default 'default', -- extend with auth later
  created_at   timestamptz default now()
);

-- 2. Plans table — stores per-day outfit plans
create table if not exists plans (
  id           uuid primary key default gen_random_uuid(),
  day_key      text not null,  -- e.g. "Mon May 12 2026"
  item_ids     uuid[] not null default '{}',
  is_remote    boolean default false,
  is_office    boolean default false,
  has_meeting  boolean default false,
  note         text,
  user_id      text not null default 'default',
  created_at   timestamptz default now(),
  unique(day_key, user_id)
);

-- 3. Indexes for fast queries
create index if not exists items_user_idx on items(user_id);
create index if not exists items_category_idx on items(category);
create index if not exists plans_user_day_idx on plans(user_id, day_key);

-- 4. Storage bucket for clothing images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'wardrobe',
  'wardrobe',
  true,
  52428800,   -- 50 MB max per file (free tier hard limit)
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- 5. Storage RLS — allow public reads, open writes (add auth later)
create policy "Public read wardrobe images"
  on storage.objects for select
  using (bucket_id = 'wardrobe');

create policy "Anyone can upload wardrobe images"
  on storage.objects for insert
  with check (bucket_id = 'wardrobe');

create policy "Anyone can delete wardrobe images"
  on storage.objects for delete
  using (bucket_id = 'wardrobe');

-- 6. Table RLS (enable then allow all for now — add auth scoping later)
alter table items enable row level security;
alter table plans enable row level security;

create policy "Allow all on items" on items for all using (true) with check (true);
create policy "Allow all on plans" on plans for all using (true) with check (true);

-- Done! You should see 'items' and 'plans' tables in Table Editor,
-- and a 'wardrobe' bucket in Storage.
