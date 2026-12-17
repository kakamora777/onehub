# OneHub

OneHub is a responsive React + TypeScript + Tailwind starter for discovering education, finance, healthcare and agriculture services in one connected experience.

## Run locally

Requirements: Node.js 20.19+ or 22.12+, npm.

```bash
npm install
npm run dev
```

Create a production build with `npm run build`; preview it with `npm run preview`.

## What works in this MVP

- Responsive overview, domain pages, sidebar navigation and cross-domain search with common-query aliases plus domain, category, location and maximum-price filters. Searches without a sample match can fall through to the AI assistant.
- Light mode by default, with a persistent black-and-purple dark theme available in the header and Settings.
- Demo profile editing, service shortlisting, draft education applications, appointment requests, cancellation requests, notifications and sample transaction states.
- Education pathways for degree, intermediate/PUC and school learners, with filters for resource type, board, class, exam year and regulation. Sample listings cover internships, hackathons, certificates, scholarships, PYQ indexes, revision guides and syllabus references; official papers and links still need verification.
- A saved monthly budget planner, working EMI calculator, healthcare provider discovery and crop/market-filtered sample agriculture prices.
- Sample agriculture scheme guidance, clearly labeled as unverified navigation information rather than an application or official offer.
- A guided discovery assistant with local sample matching by default and an optional Gemini integration through a Supabase Edge Function. With the cache migration applied, generated answers can be reused for 30 days; only a hash and answer are stored, not the original query text.
- Local provider submissions and admin moderation/listing management, including the pending-review visibility rule.
- Document selection, preview and deletion using this browser's local storage.
- Browser persistence for demo profile, role, saved services, drafts, bookings, custom listings and documents.

## Demo and production boundaries

The app opens on a standalone sign-in screen and requires authentication before showing the workspace. Configure Supabase to enable sign-in and member registration; without it, the workspace remains locked and the page explains which settings are missing. The account role comes from the protected `profiles` table; new accounts are members by default, and the browser cannot assign itself admin access.

The rest of the app is still a demo. Profile details, saved items, draft applications, bookings, budgets and documents are stored in browser local storage (separated by signed-in account on that browser), not synced to a backend or protected like a secure vault. Documents are stored as data URLs (up to 1.5 MB per file). Do not upload sensitive files.

Bundled services, providers, prices, market data and availability are illustrative sample data and are not verified offers, live market prices, medical advice or confirmed appointment availability. The application does not submit government or provider applications, book external appointments, or charge or record real payments. Use official sources and contact providers directly.

## Enable account sign-in

1. Create a Supabase project and configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as described below. Set Supabase Auth's Site URL and allowed redirect URLs to the deployed OneHub URL; the sign-up flow redirects confirmation links back to the current app page. Keep the publishable key public; never put a service-role key in the app.
2. Apply the migrations with `supabase db push`. The auth-profile migration creates each new user's `member` profile from Supabase Auth.
3. Use the OneHub sign-up page with a valid email address and a password you choose. This project requires email confirmation before first sign-in; check the inbox and spam folder, or use the page's resend-confirmation button. If Supabase does not deliver the message, configure a custom SMTP provider in Supabase Auth settings. There are no built-in `admin/admin` or `djay` credentials; `djay` by itself is not a valid email address.
4. To grant your account admin access, first sign up, then run this in the Supabase SQL Editor as the project owner, replacing the example with the same verified email:

   ```sql
   update public.profiles as profile
   set role = 'admin'
   from auth.users as account
   where profile.user_id = account.id
     and account.email = 'you@example.com'
     and account.email_confirmed_at is not null;
   ```

   The join uses the email owned by Supabase Auth, not the editable profile email. Confirm that exactly one profile row was updated. Sign out and back in to refresh the role. Never expose the SQL Editor or service-role key to browser users.

The authentication screen remains disabled until the Supabase URL and publishable key are configured. Account identity and role are authenticated, but service management, profile details and documents are still demo-only and are not yet backed by Supabase.

## Enable Gemini

The assistant calls Gemini only through `supabase/functions/assistant`; the Gemini API key is never put in browser code. The function receives the user's question and a small set of public sample listing fields. It does not receive profile details or documents. Without Supabase client settings, the UI stays in local sample-matching mode. A configured browser endpoint means only that settings are present; the function and Gemini secret must also be deployed.

1. Create a Supabase project and a Gemini API key in Google AI Studio. Do not commit the Gemini key or add it to a `VITE_` variable.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` using the project's public URL and default publishable API key.
3. Apply the migrations with `supabase db push` so the auth profile trigger and private `assistant_query_cache` table exist before deploying the function.
4. Configure the Edge Function secrets for the origins you will actually serve:

   ```bash
   supabase secrets set GEMINI_API_KEY=your-server-side-key GEMINI_MODEL=gemini-4-neon APP_ALLOWED_ORIGINS=http://localhost:5173,https://your-domain.example
   supabase functions deploy assistant
   ```

5. Restart `npm run dev`. When a search has no local match, OneHub can show a Gemini response. If Supabase/Gemini is not configured, it stays in local sample mode.

The Edge Function checks the request method, origin, prompt length and payload size, validates catalog records, constrains generated service IDs to the supplied catalog, and uses server-side timeouts. Cache reads and writes use the Edge Function's server-side service role; browser clients cannot read the cache. The query text is hashed with the sample catalog and model before lookup, and is never written to the database. Entries expire after 30 days; obvious personal identifiers are not cached. The function uses Supabase's `publishable` auth mode with `verify_jwt = false` because publishable API keys are not user JWTs; this requires the default publishable API key, **not** a signed-in user. Avoid entering personal or sensitive details: the prompt is sent to Gemini, and model answers can be wrong or incomplete. For a public launch, add effective per-user/IP rate limits, usage quotas/alerts, abuse controls and a real authentication policy (for example, require a Supabase user JWT); configure Supabase/Google billing limits and review privacy/retention requirements.

## Launch the web app

`vercel.json` configures the Vite build and SPA fallback. Import the repository into Vercel, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the deployment's environment settings, and deploy. Configure the Gemini Edge Function's `APP_ALLOWED_ORIGINS` to include the final HTTPS origin, then add a custom domain you own in the Vercel project and follow the DNS records Vercel gives you.

GitHub Pages deployment is also configured. Push to `main` or `kakamora777-onehub-product-build` to build and publish the site at `https://kakamora777.github.io/onehub/`. To enable Gemini in that deployment, add the repository Actions variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, then deploy the Supabase Edge Function with its server-side Gemini secret as described above. Without those settings, the published assistant uses local sample matching.

I could not verify `inehub.dev`: it failed DNS/connection when checked. No public deployment or domain change has been performed from this repository; a hosting account and control of the intended domain are required.

## Supabase foundation

`supabase/migrations/202612170001_initial_schema.sql` defines an initial PostgreSQL model for profiles, domains/categories, providers/services, education and finance listings, appointments, agricultural listings/prices, applications, private documents, saved services, orders, payments, refunds, notifications, reviews and audit logs. `202612170003_auth_profiles.sql` creates a member profile whenever Supabase Auth creates an account. The schema enables row-level security and includes starter policies and indexes.

The schema is a foundation, not a production security review. Before connecting it to a Supabase project:

1. Review and test every RLS policy, especially provider/admin review and order/payment transitions. Do not let clients set privileged roles or payment outcomes.
2. Create private Storage buckets and policies for documents; persist only storage paths in the database. Do not move browser demo documents into a public bucket.
3. Use Supabase Auth for accounts and Edge Functions or another trusted server for privileged status changes, provider verification, application submissions and payment-provider webhooks.
4. Configure real, verified content sources and operational monitoring before publishing live offers, appointments or market data.
5. Keep `VITE_SUPABASE_PUBLISHABLE_KEY` public and scoped by RLS. Never put a Supabase secret/service-role key or Gemini API key in browser code.

## Project structure

```text
src/
  App.tsx       Main views, navigation and demo/Gemini assistant workflows
  data.ts       Clearly labeled sample directory and market snapshot
  styles.css    Tailwind base plus responsive OneHub design system
supabase/
  functions/    Server-side Gemini assistant
  migrations/   Initial relational schema and RLS policies
```
