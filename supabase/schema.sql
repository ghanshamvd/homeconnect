-- HomeConnect database schema for Supabase (PostgreSQL).
-- Paste and run this entire file once in: Supabase Dashboard -> SQL Editor -> New query.

-- ---------- Tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.properties (
  id bigserial primary key,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  listing_type text not null check (listing_type in ('sale', 'rent')),
  property_type text not null default 'House'
    check (property_type in ('House', 'Apartment/Flat', 'Villa', 'Plot', 'Commercial')),
  price numeric not null check (price >= 0),
  bedrooms int,
  bathrooms int,
  area_sqft numeric,
  address text,
  city text,
  latitude double precision,
  longitude double precision,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'sold', 'rented')),
  created_at timestamptz not null default now()
);

create table if not exists public.property_images (
  id bigserial primary key,
  property_id bigint not null references public.properties(id) on delete cascade,
  image_url text not null
);

create table if not exists public.inquiries (
  id bigserial primary key,
  property_id bigint not null references public.properties(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  buyer_name text not null,
  buyer_phone text,
  buyer_email text not null,
  message text not null,
  notified_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists properties_status_idx on public.properties(status);
create index if not exists properties_city_idx on public.properties(city);
create index if not exists properties_listing_type_idx on public.properties(listing_type);
create index if not exists properties_property_type_idx on public.properties(property_type);
create index if not exists inquiries_property_id_idx on public.inquiries(property_id);

-- ---------- Helper functions ----------
create or replace function public.is_admin()
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.my_role()
returns text language sql security definer set search_path = public stable as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Securely expose only the listing owner's display name and phone for WhatsApp contact
-- on approved listings (or to the owner/admin) without opening the profiles table publicly.
create or replace function public.get_property_contact(prop_id bigint)
returns table (owner_name text, owner_phone text)
language sql security definer set search_path = public stable as $$
  select pr.full_name, pr.phone
  from public.properties p
  join public.profiles pr on pr.id = p.owner_id
  where p.id = prop_id
    and (p.status = 'approved' or p.owner_id = auth.uid() or public.is_admin());
$$;

grant execute on function public.get_property_contact(bigint) to anon, authenticated;

-- Automatically create a profiles row whenever a user signs up in auth.users
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row Level Security (RLS) ----------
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

-- properties (public sees ONLY approved properties; owners see own; admins see all)
create policy "public sees approved, owner sees own, admin sees all" on public.properties
  for select using (
    status = 'approved' or owner_id = auth.uid() or public.is_admin()
  );

create policy "users submit own pending listings" on public.properties
  for insert to authenticated
  with check (owner_id = auth.uid() and status = 'pending');

create policy "owner can edit, resubmit, or close own listing" on public.properties
  for update using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and status in ('pending', 'sold', 'rented'));

create policy "admin updates any listing" on public.properties
  for update using (public.is_admin());

create policy "owner or admin deletes listing" on public.properties
  for delete using (owner_id = auth.uid() or public.is_admin());

-- property_images
create policy "read images of visible properties" on public.property_images
  for select using (
    exists (
      select 1 from public.properties p
      where p.id = property_id
        and (p.status = 'approved' or p.owner_id = auth.uid() or public.is_admin())
    )
  );

create policy "owner adds images" on public.property_images
  for insert to authenticated
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_id and p.owner_id = auth.uid()
    )
  );

create policy "owner or admin deletes images" on public.property_images
  for delete using (
    public.is_admin()
    or exists (
      select 1 from public.properties p
      where p.id = property_id and p.owner_id = auth.uid()
    )
  );

-- inquiries
create policy "anyone can inquire on approved properties" on public.inquiries
  for insert to anon, authenticated
  with check (
    (sender_id is null or sender_id = auth.uid())
    and exists (
      select 1 from public.properties p
      where p.id = property_id and p.status = 'approved'
    )
  );

create policy "sender, listing owner or admin reads inquiries" on public.inquiries
  for select using (
    sender_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.properties p
      where p.id = property_id and p.owner_id = auth.uid()
    )
  );

-- ---------- Storage bucket for property photos ----------
insert into storage.buckets (id, name, public)
values ('property-images', 'property-images', true)
on conflict (id) do nothing;

create policy "public reads property images" on storage.objects
  for select using (bucket_id = 'property-images');

create policy "users upload into own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'property-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "owner or admin deletes stored images" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'property-images'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- ---------- Promote your account to admin ----------
-- 1) Sign up on HomeConnect with your email.
-- 2) Replace the email below and run this query in Supabase SQL Editor:
-- update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'you@example.com');
