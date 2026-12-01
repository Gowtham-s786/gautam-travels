# GoMadlers Tribe

GoMadlers Tribe is a Next.js travel and outdoor-experience platform for treks, weekend trips and group experiences starting from Bengaluru.

## Local development

Requirements: Node.js 22+ and pnpm.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Production build checks:

```bash
pnpm lint
pnpm build
pnpm start
```

## Environment variables

Copy `.env.example` to `.env.local`.

- `NEXT_PUBLIC_SITE_URL`: public base URL.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: browser-safe Supabase connection values.
- `SUPABASE_SECRET_KEY`: server-only Supabase secret key used by booking and payment endpoints. Never prefix this with `NEXT_PUBLIC_`, commit it or send it in chat.
- `RAZORPAY_KEY_ID`: must start with `rzp_test_` for this code path.
- `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET`: server-only test credentials.

The payment endpoints intentionally refuse to run without all three Razorpay test values and the Supabase secret key.

## Supabase

The database migrations under `supabase/migrations` create the trip catalogue, departures, pickup points, bookings, payments, enquiries, Auth profiles and access policies.

After creating an account at `/account/register`, add the account as an administrator in Supabase SQL Editor:

```sql
insert into public.admin_users (user_id)
select id from auth.users
where lower(email) = lower('your-admin-email@example.com')
on conflict (user_id) do nothing;
```

Then sign in and visit `/admin`.

The catalogue currently includes six experiences carried over from the public Nomadller's Tribe listing, with their published starting prices. The source site says to confirm the next calendar departure with the team, so no new departure dates or seat counts have been invented. Add confirmed future dates, prices, seat capacity and departure-specific pickup points before enabling bookings.

## Razorpay test integration

The application includes server-side test order creation, checkout-signature verification, provider status checks and signed webhooks.

Configure these values only in Vercel Preview first:

- `SUPABASE_SECRET_KEY`
- `RAZORPAY_KEY_ID` (Razorpay test key)
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`

Configure the Razorpay webhook URL as `https://<preview-domain>/api/payments/webhook` and subscribe to `payment.captured` and `payment.failed`. Test successful, failed, abandoned, expired-hold and duplicate-webhook cases before adding live credentials. This repository deliberately rejects live Razorpay key IDs.

## Vercel and domain

The linked Vercel project is configured for Next.js, Node 22 and `pnpm run build`. Keep Preview variables separate from Production. Add `https://<preview-domain>/auth/callback` to Supabase Auth's allowed redirect URLs. Add `https://gomadlers.com/auth/callback` after the custom domain is verified.

The requested domain is `gomadlers.com`. It must be registered in your name and have the DNS records Vercel provides before it can serve the site. The custom domain should remain attached to the preview branch until the catalogue, admin, auth and payment tests pass.

## Launch checklist

- Confirm experience content, starting prices, inclusions, cancellation terms and permitted routes with the operating team.
- Publish future departures and their pickup points.
- Add the administrator account and finish trip/booking/enquiry management screens.
- Add the four server-only test/payment environment variables and complete test payments.
- Configure Supabase Auth redirect URLs and email delivery.
- Validate the domain and DNS records.
- Complete a prelaunch booking, security and mobile-browser review before switching the domain to Production.
