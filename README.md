# HomeConnect — Real Estate Portal

A complete, responsive real estate portal for buying, selling, and renting properties — built exclusively with **100% free, no-credit-card services**.

## Free Tech Stack

- **Framework:** Next.js 14 (App Router), React, Tailwind CSS
- **Database, Auth & Storage:** Supabase (PostgreSQL + Email/Password & Magic Link Auth + `property-images` Storage bucket)
- **Interactive Maps & Geocoding:** Leaflet + OpenStreetMap tiles + Nominatim address search (no API key required)
- **Email Notifications:** Nodemailer with a free Gmail App Password (`/api/notify-inquiry`)
- **Direct Messaging:** WhatsApp `wa.me` deep links with pre-filled property details

---

## Features

1. **Home / Browse (`/`)**: Split-screen list + sticky Leaflet map on desktop, mobile List/Map toggle, filters for Buy/Rent, City/Location, Property Type (`House`, `Apartment/Flat`, `Villa`, `Plot`, `Commercial`), Min/Max Price, and Bedrooms. Clicking a map pin highlights the matching property card; clicking a card opens the property detail page. Only `approved` listings are publicly visible.
2. **Property Detail (`/properties/[id]`)**: Photo gallery carousel, full specifications, embedded Leaflet pin map, **Send Inquiry** form (persists to PostgreSQL + sends Nodemailer email to Admin and Owner with `reply-to` set to the buyer's email), and a **Chat on WhatsApp** button.
3. **Authentication (`/login`, `/signup`)**: Email & Password sign-in, one-click Magic Link login, and Sign Up with `full_name` and `phone` automatically synced to `public.profiles` via a PostgreSQL trigger.
4. **List a Property (`/list`)**: Protected route with multi-image upload to Supabase Storage (`property-images`) and an interactive Nominatim + Leaflet map pin picker. New listings default to `pending`.
5. **User Dashboard (`/my-listings`)**: View your listings with status badges (`Pending`, `Approved`, `Rejected`, `Sold`, `Rented`), edit listings (`/my-listings/[id]/edit`), mark as `Sold`/`Rented`, delete listings, and read received buyer inquiries.
6. **Admin Panel (`/admin`)**: Strictly restricted to users with `role = 'admin'`. Includes **Listing Requests** (`Pending`, `Approved`, `Rejected`, `All` with one-click Approve/Reject/Delete), **Users** (role management), and **Inquiries** (platform-wide inquiry overview).

---

## Setup Instructions

### 1. Create a Free Supabase Project
1. Sign up at [supabase.com](https://supabase.com) and create a new project.
2. Open **SQL Editor -> New query**, paste the entire contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
3. Go to **Project Settings -> API** and copy:
   - `Project URL` (`NEXT_PUBLIC_SUPABASE_URL`)
   - `anon public` key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `service_role` key (`SUPABASE_SERVICE_ROLE_KEY`)
4. *(Optional for local testing)* Under **Authentication -> Providers -> Email**, you can disable "Confirm email" to test signups immediately.

### 2. Create a Free Gmail App Password (for Email Alerts)
1. Enable **2-Step Verification** on your Google Account.
2. Visit **Google Account -> Security -> App passwords** and generate an App Password for Mail.
3. Save your Gmail address (`GMAIL_USER`) and 16-character App Password (`GMAIL_APP_PASSWORD`).

### 3. Configure Environment Variables
Copy `.env.local.example` to `.env.local` and fill in your credentials:

```bash
cp .env.local.example .env.local
```

Required variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GMAIL_USER`
- `GMAIL_APP_PASSWORD`
- `ADMIN_EMAIL`
- `NEXT_PUBLIC_SITE_URL`

### 4. Install & Run Locally

```bash
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

### 5. Promote Your Account to Admin
1. Sign up on `/signup` with your email address.
2. In the **Supabase SQL Editor**, run the following query (replacing `you@example.com` with your email):

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

3. Refresh HomeConnect — the **Admin** link will now appear in the top navigation bar and `/admin` will be unlocked.

---

## Project Structure

```text
app/
  page.js                      # Browse page (filters, split list + Leaflet map)
  properties/[id]/page.js      # Property detail, carousel, map, inquiry form, WhatsApp
  list/page.js                 # Protected property submission form
  my-listings/page.js          # User dashboard & received inquiries
  my-listings/[id]/edit/page.js# Edit owned property listing
  admin/page.js                # Admin panel (Listings, Users, Inquiries)
  login/page.js                # Email/Password + Magic Link login
  signup/page.js               # Signup with name & phone
  api/notify-inquiry/route.js  # Nodemailer Gmail alert endpoint
components/
  Navbar.js                    # Responsive navigation bar
  PropertyCard.js              # Property summary card
  PropertyForm.js              # Shared create/edit property form
  MapView.js                   # Leaflet map with price pins (SSR-safe)
  MapPicker.js                 # Leaflet + Nominatim location picker (SSR-safe)
  ToastProvider.js             # Toast notification system
lib/
  supabase.js                  # Supabase client
  useAuth.js                   # Auth & profile hook
  format.js                    # Currency & compact price formatting
  constants.js                 # Property types, status badges, WhatsApp helper
supabase/
  schema.sql                   # Complete PostgreSQL schema, triggers, RLS & Storage
.env.local.example             # Environment variable template
```
