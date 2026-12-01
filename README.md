# GoMadlers Tribe

GoMadlers Tribe is a responsive Next.js travel and outdoor-experience site for guided treks, weekend trips, fitness experiences and private groups from Bengaluru. It includes a public catalogue, trip detail pages, checkout seat holds, Supabase-backed authentication and bookings, and an admin control panel.

The visual direction is inspired by the reference site you shared, but the brand, copy and content are original to GoMadlers.

## Run locally

Requirements: Node.js 20+ and pnpm.

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

For a production-style local check:

```bash
pnpm lint
pnpm build
pnpm start
```

## Environment variables

Copy `.env.example` to `.env.local` and fill in the values you have:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

The checked-in `.env.local` currently points at the connected Supabase project. Keep it private and never commit it.

## Supabase

The schema and starter catalogue are in `supabase/migrations/20261118093648_gautam_travels_initial.sql`. It creates:

- trips, departures, pickup points and coupons;
- bookings, payments and enquiries;
- Supabase Auth profiles and admin allowlisting;
- RLS policies and transactional booking-hold functions.

To grant admin access after registering an account at `/account/register`, run this in the Supabase SQL editor:

```sql
insert into public.admin_users (user_id)
select id from auth.users
where lower(email) = lower('your-admin-email@example.com')
on conflict (user_id) do nothing;
```

Then sign in at `/account/login` and open `/admin`.

## Admin control panel

The admin area includes:

- `/admin` — bookings, confirmed count, captured revenue and new-enquiry totals;
- `/admin/trips` — create or edit experience copy, cover image, difficulty and published status;
- `/admin/bookings` — latest booking records and statuses;
- `/admin/enquiries` — review enquiries and move them between new, in progress and resolved.

With Supabase configured, these changes persist in the database. Without Supabase, the app runs in local demo mode with in-memory data for previewing the UI.

## Publish it on Vercel

1. Create a GitHub repository, for example `gomadlers-tribe`.
2. From this folder, run:

   ```bash
   git add app components lib middleware.ts tsconfig.json README.md .env.example
   git commit -m "Build GoMadlers Tribe travel platform"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/gomadlers-tribe.git
   git push -u origin main
   ```

   If `origin` already points to the right repository, use `git push -u origin main` without adding it again.

3. Go to [vercel.com](https://vercel.com), choose **Add New → Project**, import the GitHub repository, and keep the framework as **Next.js**.
4. Add these Vercel environment variables:

   - `NEXT_PUBLIC_SITE_URL` — your eventual public URL;
   - `NEXT_PUBLIC_SUPABASE_URL`;
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`;
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` once payment is configured.

5. Deploy. Vercel gives you a public `*.vercel.app` URL immediately.
6. In Supabase Auth → URL Configuration, add the Vercel URL to **Site URL** and add `https://YOUR-VERCEL-DOMAIN/auth/callback` to **Redirect URLs**.
7. To use `gomadlers.com`, buy the domain from a registrar, add it under Vercel **Settings → Domains**, and copy the DNS records Vercel shows into the registrar. Set `NEXT_PUBLIC_SITE_URL=https://gomadlers.com` and redeploy.

## What still needs your accounts

The app is buildable and deployable, but I cannot publish to your GitHub/Vercel/Supabase accounts or register `gomadlers.com` without those accounts being connected to this workspace. Checkout currently creates and tracks a 10-minute seat hold; add Razorpay credentials and a server-side order/webhook implementation before accepting real money. Review trip dates, prices, contact details, legal text and images before launch.
