# OneHub

OneHub is a responsive React + TypeScript + Tailwind starter for discovering education, finance, healthcare and agriculture services in one connected experience.

## Run locally

Requirements: Node.js 24.12+, npm.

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

The app opens on a standalone sign-in screen and requires Firebase Authentication before showing the workspace. New accounts are members and sign in immediately after registration; confirmation email delivery is not part of this flow. Privileged admin/provider access is not enabled by this Firebase-only setup and must never be granted by browser-side settings.

The rest of the app is still a demo. Profile details, saved items, draft applications, bookings, budgets and documents are stored in browser local storage (separated by signed-in account on that browser), not synced to a backend or protected like a secure vault. Documents are stored as data URLs (up to 1.5 MB per file). Do not upload sensitive files.

Bundled services, providers, prices, market data and availability are illustrative sample data and are not verified offers, live market prices, medical advice or confirmed appointment availability. The application does not submit government or provider applications, book external appointments, or charge or record real payments. Use official sources and contact providers directly.

## Enable account sign-in

1. Create a project at [Firebase Console](https://console.firebase.google.com/) and add a **Web app** to it.
2. In **Build → Authentication → Sign-in method**, enable **Email/Password** and **Google**. For Google, choose a support email and save the provider. Email verification is not required by the OneHub login flow.
3. In **Authentication → Settings → Authorized domains**, add `kakamora777.github.io` (and `localhost` for local development).
4. Copy the Firebase web app's `apiKey`, `authDomain`, `projectId`, and `appId` into `.env.local` as `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID`. These enable email and Google sign-in.
5. In GitHub **Settings → Secrets and variables → Actions → Variables**, add those same four variable names and values, then deploy the GitHub Pages workflow.
6. Open OneHub, create an account with an email address you control and a new password, then sign in. Firebase creates and signs in the member account directly; no SMTP step is needed.

The login page also offers **Continue with Google**. Firebase handles the OAuth redirect and restores the result when the app returns. Google sign-in must be enabled in the Firebase Authentication provider settings, and the deployed domain must be authorized.

Firebase web configuration values are intended to be present in client apps; protect accounts with Firebase Authentication and security rules for any future Firebase data. Existing Supabase auth users do not migrate automatically; create a new account through OneHub. Admin/provider roles are intentionally restricted until trusted server-side provisioning is implemented.

This replaces Supabase for **account authentication**. The optional Gemini assistant still uses the existing Supabase Edge Function; without its configuration, the assistant remains in local sample mode. The Supabase migrations and schema are not used by login.

## Enable Gemini

The assistant calls Gemini only through the optional `supabase/functions/assistant`; the Gemini API key is never put in browser code. The function receives the user's question and a small set of public sample listing fields. It does not receive profile details or documents. Without Supabase assistant settings, the UI stays in local sample-matching mode. A configured browser endpoint means only that settings are present; the function and Gemini secret must also be deployed.

1. Create a Supabase project and a Gemini API key in Google AI Studio. Do not commit the Gemini key or add it to a `VITE_` variable.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` using the project's public URL and default publishable API key. These variables are only for Gemini, not account sign-in.
3. Apply the `202612170002_assistant_query_cache.sql` migration before deploying the function; Firebase Authentication does not use Supabase migrations.
4. Configure the Edge Function secrets for the origins you will actually serve:

   ```bash
   supabase secrets set GEMINI_API_KEY=your-server-side-key GEMINI_MODEL=gemini-4-neon APP_ALLOWED_ORIGINS=http://localhost:5173,https://your-domain.example
   supabase functions deploy assistant
   ```

5. Restart `npm run dev`. When a search has no local match, OneHub can show a Gemini response. If Supabase/Gemini is not configured, it stays in local sample mode.

The Edge Function checks the request method, origin, prompt length and payload size, validates catalog records, constrains generated service IDs to the supplied catalog, and uses server-side timeouts. Cache reads and writes use the Edge Function's server-side service role; browser clients cannot read the cache. The query text is hashed with the sample catalog and model before lookup, and is never written to the database. Entries expire after 30 days; obvious personal identifiers are not cached. The function uses Supabase's `publishable` auth mode with `verify_jwt = false` because publishable API keys are not user JWTs; this requires the default publishable API key, **not** a signed-in user. Avoid entering personal or sensitive details: the prompt is sent to Gemini, and model answers can be wrong or incomplete. For a public launch, add effective per-user/IP rate limits, usage quotas/alerts, abuse controls and a real authentication policy (for example, require a Supabase user JWT); configure Supabase/Google billing limits and review privacy/retention requirements.

## Launch the web app

`vercel.json` configures the Vite build and SPA fallback. Import the repository into Vercel, set the four `VITE_FIREBASE_*` variables for sign-in and, optionally, `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for Gemini. Configure the Gemini Edge Function's `APP_ALLOWED_ORIGINS` to include the final HTTPS origin, then add a custom domain you own in the Vercel project and follow the DNS records Vercel gives you.

GitHub Pages deployment is also configured. Push to `main` or `kakamora777-onehub-product-build` to build and publish the site at `https://kakamora777.github.io/onehub/`. Add the four Firebase Actions variables to enable account sign-in. To enable Gemini, also add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` and deploy the Supabase Edge Function with its server-side Gemini secret as described above. Without the Gemini settings, the assistant uses local sample matching.

I could not verify `inehub.dev`: it failed DNS/connection when checked. No public deployment or domain change has been performed from this repository; a hosting account and control of the intended domain are required.

## Legacy Supabase schema

The SQL files under `supabase/migrations` are a legacy database foundation. OneHub sign-in no longer uses Supabase Auth or the auth-profile trigger. Only the optional Gemini Edge Function uses Supabase when configured.

The schema is a foundation, not a production security review. Before connecting it to a Supabase project:

1. Review and test every RLS policy, especially provider/admin review and order/payment transitions. Do not let clients set privileged roles or payment outcomes.
2. Create private Storage buckets and policies for documents; persist only storage paths in the database. Do not move browser demo documents into a public bucket.
3. Use Firebase Authentication for accounts and trusted server-side code for privileged status changes, provider verification, application submissions and payment-provider webhooks.
4. Configure real, verified content sources and operational monitoring before publishing live offers, appointments or market data.
5. Keep Firebase web config and the Supabase publishable key public. Never put a Supabase service-role key or Gemini API key in browser code.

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
