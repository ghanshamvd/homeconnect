-- NestMap database schema for Supabase (PostgreSQL).
-- Run this whole file once in: Supabase dashboard -> SQL Editor -> New query.

-- ---------- Tables ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

create table public.properties (
  id bigserial primary key,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  listing_type text not null check (listing_type in ('sale','rent')),
  property_type text,
  price numeric not null check (price >= 0),
  bedrooms int,
  bathrooms int,
  area_sqft numeric,
  address text,
  city text,
  latitude double precision,
  longitude double precision,
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','sold','rented')),
  created_at timestamptz not null default now()
);

create table public.property_images (
  id bigserial primary key,
  property_id bigint not null references public.properties(id) on delete cascade,
  image_url text not null
);

create table public.inquiries (
  id bigserial primary key,
  property_id bigint not null references public.properties(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_name text,
  sender_phone text,
  message text not null,
  created_at timestamptz not null default now()
);

create index properties_status_idx on public.properties(status);
create index properties_city_idx on public.properties(city);
create index properties_type_idx on public.properties(listing_type);

-- ---------- Helper functions ----------
create or replace function public.is_admin()
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.my_role()
returns text language sql security definer set search_path = public stable as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Create a profile row automatically when someone signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row level security ----------
alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;
alter table public.inquiries enable row level security;

-- profiles
create policy "read own profile or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "update own profile, not role" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = public.my_role());
create policy "admin updates any profile" on public.profiles
  for update using (public.is_admin());

-- properties
create policy "public sees approved, owner sees own, admin sees all" on public.properties
  for select using (
    status in ('approved','sold','rented') or owner_id = auth.uid() or public.is_admin()
  );
create policy "users submit own pending listings" on public.properties
  for insert to authenticated
  with check (owner_id = auth.uid() and status = 'pending');
create policy "owner can resubmit or close own listing" on public.properties
  for update using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and status in ('pending','sold','rented'));
create policy "admin updates any listing" on public.properties
  for update using (public.is_admin());
create policy "owner or admin deletes listing" on public.properties
  for delete using (owner_id = auth.uid() or public.is_admin());

-- property images
create policy "anyone reads images" on public.property_images
  for select using (true);
create policy "owner adds images" on public.property_images
  for insert to authenticated
  with check (exists (select 1 from public.properties p
                      where p.id = property_id and p.owner_id = auth.uid()));
create policy "owner or admin deletes images" on public.property_images
  for delete using (
    public.is_admin() or exists (select 1 from public.properties p
                                 where p.id = property_id and p.owner_id = auth.uid())
  );

-- inquiries
create policy "logged-in users send inquiries" on public.inquiries
  for insert to authenticated with check (sender_id = auth.uid());
create policy "sender, listing owner or admin reads inquiries" on public.inquiries
  for select using (
    sender_id = auth.uid() or public.is_admin()
    or exists (select 1 from public.properties p
               where p.id = property_id and p.owner_id = auth.uid())
  );

-- ---------- Image storage ----------
insert into storage.buckets (id, name, public)
values ('property-images', 'property-images', true)
on conflict (id) do nothing;

create policy "public reads property images" on storage.objects
  for select using (bucket_id = 'property-images');
create policy "users upload into own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'property-images'
              and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner or admin deletes stored images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'property-images'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ---------- Make yourself the first admin ----------
-- 1) Sign up on the website with your email.
-- 2) Uncomment, put your email below, and run this line:
-- update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'you@example.com');
