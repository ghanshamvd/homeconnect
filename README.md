# NestMap: real estate portal

Buy, sell and rent property, with a map of every listing and an admin panel that approves new listings.

**Stack (all free):** Next.js 14, Supabase (PostgreSQL + login + photo storage), Leaflet + OpenStreetMap maps, Vercel hosting.

## What it does

- **Visitors:** browse approved listings, filter by buy/rent, city, price and bedrooms, see price pins on a map.
- **Users:** sign up and log in, list a property (photos, details, map pin), message owners, see their own listings and incoming messages, mark a listing sold or rented.
- **Admin panel (`/admin`):** approve, reject or delete listings, and promote or demote users. Every new listing starts as "pending" and is hidden until an admin approves it.

## Setup (about 15 minutes)

### 1. Create the free database
1. Go to https://supabase.com, create a free account and a new project.
2. Open **SQL Editor -> New query**, paste the whole of `supabase/schema.sql`, and click **Run**.
3. Open **Project Settings -> API** and copy the *Project URL* and the *anon public* key.
4. For easy testing, go to **Authentication -> Providers -> Email** and turn off "Confirm email". Turn it back on before going live.

### 2. Run the website
```bash
npm install
cp .env.local.example .env.local     # then paste your URL and anon key into .env.local
npm run dev
```
Open http://localhost:3000

### 3. Make yourself the admin
1. Sign up on the website with your email.
2. In the Supabase SQL Editor, run (with your email):
```sql
update public.profiles set role = 'admin'
  where id = (select id from auth.users where email = 'you@example.com');
```
3. Reload the site. An **Admin** link appears in the top bar.

### 4. Put it online (free)
Push the folder to GitHub, import it on https://vercel.com, and add the same two environment variables
(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) in the Vercel project settings.

## Project layout

```
app/page.js                  Browse page: filters + list + map
app/properties/[id]/page.js  Property detail, gallery, map, message form
app/list-property/page.js    Listing form with photo upload and map pin picker
app/my-listings/page.js      Owner's listings and received messages
app/admin/page.js            Admin panel (listings and users)
app/login, app/signup        Authentication pages
components/                  Navbar, PropertyCard, MapView, MapPicker
lib/                         Supabase client, auth hook, price formatting
supabase/schema.sql          Tables, security rules, photo storage, admin setup
```

## Good to know

- **Currency:** change `CURRENCY` and `LOCALE` in `lib/format.js` (default INR / en-IN).
- **Security:** access rules are enforced in the database (row level security), not just in the pages. Only admins can approve listings or change roles, and users can only touch their own data.
- **Maps:** OpenStreetMap tiles and Nominatim address search are free but meant for light use. For heavy traffic, switch to a paid tile provider.
- **Editing a listing** is not built yet. Owners can delete and re-submit, or an admin can edit in the Supabase table editor.
- **Free tier limits:** Supabase pauses free projects after about a week of no activity (they can be resumed from the dashboard).
