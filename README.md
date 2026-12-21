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
- A saved monthly budget planner, working EMI calculator, healthcare provider discovery and a rural telehealth access guide linking to the official eSanjeevani portal, with assisted-access guidance. Telemedicine access and availability must be confirmed on the official service.
- Sample agriculture scheme guidance, clearly labeled as unverified navigation information rather than an application or official offer.
- A guided discovery assistant that checks a Firebase-authenticated Firestore answer library before optionally calling a Cloudflare Worker for Gemini. Newly generated answers and their questions are stored in that shared library; avoid entering personal details.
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
5. In Firebase **Build → Firestore Database**, create a database. From a terminal with Firebase CLI access, deploy the included security rules and indexes:

   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules,firestore:indexes --project onehub-189bc
   ```

6. In GitHub **Settings → Secrets and variables → Actions → Variables**, add the four `VITE_FIREBASE_*` variable names and values, then deploy the GitHub Pages workflow.
7. Open OneHub, create an account with an email address you control and a new password, then sign in. Firebase creates and signs in the member account directly; no SMTP step is needed.

The login page also offers **Continue with Google**. Firebase handles the OAuth redirect and restores the result when the app returns. Google sign-in must be enabled in the Firebase Authentication provider settings, and the deployed domain must be authorized.

Firebase web configuration values are intended to be present in client apps. Firestore access is protected by the included rules, and admin/provider roles remain restricted until trusted server-side provisioning is implemented. Existing Supabase auth users do not migrate automatically; create a new account through OneHub.

This replaces Supabase for account authentication. Firestore is used only for the shared AI answer library; the rest of the profile and demo data remains in browser storage. The legacy Supabase schema and function are not used by the app.

## Enable Gemini

The assistant first searches `solutions` in Firestore by keyword and, when selected, domain. Signed-in users can read shared answers, but browser clients cannot write them. On a miss, the browser sends only the question and selected domain to the Worker with the user's Firebase ID token. The Worker verifies the token, restricts browser origins, rate-limits each Firebase user, calls Gemini with a server-side secret, then saves the result using a server-side service account. It does not receive profile details, documents, or service listings. The Gemini response is unverified and is not grounded in a live catalog; verify official information. Do not enter personal or sensitive details.

1. Create a Gemini API key in Google AI Studio and a Cloudflare account. Never put the Gemini key in browser code, `.env.local`, or a `VITE_` variable.
2. In `worker/wrangler.toml`, set `FIREBASE_PROJECT_ID` to your Firebase project ID and `ALLOWED_ORIGINS` to the exact origins serving the app, comma-separated. The included defaults match the OneHub Firebase project, local Vite, and its GitHub Pages host. If Cloudflare reports a rate-limit namespace collision, change `namespace_id` to an unused numeric ID.
3. In Google Cloud Console, create a service account for the Worker, grant it the **Cloud Datastore User** role, and create a JSON key. Add the service account email and its `private_key` as Wrangler secrets; do not commit the key or share it in chat.
4. From a terminal, deploy the Worker and add the Gemini and Firebase service-account values as Cloudflare secrets:

   ```bash
   cd worker
   npx wrangler login
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_EMAIL
   npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY
   npx wrangler deploy
   ```

   Paste each value only into its matching Wrangler secret prompt. For the private key, copy the `private_key` value from the downloaded JSON without its surrounding quotes; leave its literal `\n` sequences intact. The Worker URL is printed after deployment.
5. Set `VITE_GEMINI_WORKER_URL` in `.env.local` for local development and restart Vite. Add the same variable in GitHub **Settings → Secrets and variables → Actions → Variables** so Pages can build with the Worker URL.

Without a Worker URL, the assistant remains in local sample mode. Firestore must be enabled and its rules/indexes deployed for shared answer lookup and storage. Gemini requests require a signed-in Firebase account.

## Launch the web app

`vercel.json` configures the Vite build and SPA fallback. Import the repository into Vercel, set the four `VITE_FIREBASE_*` variables and optionally `VITE_GEMINI_WORKER_URL`. Add the final Vercel/custom-domain origin to `ALLOWED_ORIGINS` in the Worker and redeploy it.

GitHub Pages deployment is also configured. Push to `main` or `kakamora777-onehub-product-build` to build and publish the site at `https://kakamora777.github.io/onehub/`. Add the four Firebase Actions variables to enable account sign-in, and `VITE_GEMINI_WORKER_URL` to enable Gemini. Without the Worker URL, the assistant stays in local sample mode.

I could not verify `inehub.dev`: it failed DNS/connection when checked. No public deployment or domain change has been performed from this repository; a hosting account and control of the intended domain are required.

## Legacy files

The `supabase/` directory contains earlier migrations and an Edge Function. It is not used by OneHub; Firebase Authentication, Firestore, and the Cloudflare Worker are the active backend path.

## Project structure

```text
src/
  App.tsx       Main views, navigation and demo/Firebase assistant workflows
  data.ts       Clearly labeled sample directory and market snapshot
  styles.css    Tailwind base plus responsive OneHub design system
worker/         Cloudflare Worker that verifies Firebase users and calls Gemini
firestore.rules Firestore rules for the shared answer library
supabase/       Legacy SQL migrations and Edge Function; not used by the app
```
Cloudflare Worker deployment setup.
