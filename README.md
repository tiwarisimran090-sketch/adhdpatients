# ADHD, Amnesia & Dementia Cognitive Care Platform

A multi-condition cognitive-care companion designed for **ADHD**, **Amnesia**, and **Dementia** support—connecting patients, caregivers, doctors, and specialists with condition-specific dashboards, 50-level adaptive cognitive games, reminders, family memories, private photos and recordings, appointments, care notifications, and consent-based safety zones.

### Supported Conditions & Pathways
- **ADHD** (`/adhd/login`): Roles for **Patient**, **Caregiver**, and **Specialist** — 10 executive-function and attention-focused games (50 levels each), reaction-time & inhibition telemetry, and adaptive difficulty scaling.
- **Amnesia** (`/amnesia/login`): Roles for **Patient**, **Caregiver**, and **Doctor** — 10 memory-reconstruction and recall games (50 levels each), family-memory cues, and longitudinal recall tracking.
- **Dementia** (`/dementia/login`): Roles for **Patient**, **Caregiver**, and **Doctor** — cognitive stimulation activities, daily routine monitoring, caregiver support, and CDR-aligned risk trajectory analysis.

The application runs on **Next.js App Router**, with **Supabase Auth, Postgres, and private Storage** (plus resilient local/offline session fallback). The React UI, game scoring, ML pipeline, and voice command system are retained. The Python files in `backend/` are an optional voice service, not the application backend.

## Local development

Use Node.js 22.13 or newer (Node 22 LTS recommended) and npm. Linux-only install/build wrappers are no longer used.

```bash
npm ci
# Only when .env.local does not already exist:
cp .env.example .env.local
# Enter the values in your editor and SAVE the file; do not put secrets in chat.
npm run dev
```

Open `http://localhost:3000`. Required variables:

| Variable | Scope | Value |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser/server | Confirmed development project's URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser/server | Publishable API key |
| `DATABASE_URL` | Server only | Supabase Connect → transaction pooler connection string; URL-encode its password |

The database connection must support `SET LOCAL ROLE authenticated` and reading `auth.sessions`. The Supabase `postgres` pooler connection supports this; keep it server-only. Every application query runs after server-side `getUser()` verification, a live-session check, and a transaction-local switch to the authenticated role with the verified user's UUID. Application SQL is not exposed as an RPC.

Optional variables for a private model endpoint are `FREE_LLM_BASE_URL`, `FREE_LLM_API_KEY`, and `FREE_LLM_MODEL`. Leaving the URL empty uses the existing local memory retrieval. `NEXT_PUBLIC_VOICE_SLM_MODEL` and `NEXT_PUBLIC_WHISPER_MODEL` override browser model names. Never use a public variable for a service-role key, database password, or model API secret.

## Supabase setup

The initial migration is already applied to the confirmed project. The checked-in filename matches remote migration history. For another **new, empty project that you own**, use:

```bash
npx supabase login
npx supabase link --project-ref YOUR_NEW_PROJECT_REF
npx supabase migration list --linked
npx supabase db push --linked --dry-run
npx supabase db push --linked
```

Enter credentials only in local CLI prompts or secret management. Do not run `db reset`, import `drizzle/`, use the old D1 setup script, or push this schema into another existing production database. There is no automatic seed. See [migration and verification notes](docs/SUPABASE_NETLIFY_MIGRATION.md).

In Supabase Authentication → URL Configuration, set the Site URL to `http://localhost:3000` during development, and add:

```text
http://localhost:3000/auth/callback
http://localhost:3000/auth/callback?portal=doctor
http://localhost:3000/auth/callback?recovery=1
```

Add the same three paths on your real HTTPS deployment origin before testing deployment emails. Set the deployed origin as Site URL when deploying. Enable email confirmations. Confirmation and recovery links use PKCE: open the email link in the browser that requested it. The callback exchanges the code, sets session cookies, and sends recovery users to the password-reset form. Use reliable SMTP for deployment; enable leaked-password protection if available on your plan.

Patients approve caregiver requests inside their dashboard. Sharing a patient code sends a pending request; it does not grant access. Linked caregivers can select a doctor. Doctor registration details stay pending until reviewed by the project operator; entering a registration number does not verify a doctor. Roles become immutable after onboarding.

## Verification

```bash
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:mobile
npm run test:db
```

`npm test` starts a temporary Next.js production server on port 3217, so run the build first. It covers ML/voice/UI checks, public rendering, protected redirects, and missing/forged-token API rejection. Mobile tests cover dialog geometry at 360, 390, and 430 pixels. `test:db` requires `DATABASE_URL` in `.env.local` and runs four synthetic identities in a transaction that is rolled back.

These checks do **not** substitute for real registration/email/recovery, authenticated browser workflows, microphone hardware, or a Netlify deployment test. Current results and remaining blockers are recorded in the [verification matrix](docs/SUPABASE_NETLIFY_MIGRATION.md#verification).

## Netlify

Connect this repository as a Next.js project. `netlify.toml` sets Node 22, build command `npm run build`, and publish directory `.next`. Use Netlify's automatic Next.js adapter; do not configure a static SPA redirect or deploy the old `dist/` Worker artifact.

Set the required environment variables in Netlify, with public variables available at build time and `DATABASE_URL` available only to the server runtime. Rebuild after changing public variables. Add your HTTPS callback URLs to Supabase before testing email flows. No Netlify site has been deployed as part of this migration.

Private photo/recording requests validate MIME type, file signature, ownership, and a **4 MB file limit** suitable for the buffered serverless upload path. Retrieval stays authenticated; the application creates temporary browser object URLs, not public bucket URLs. Replacement and deletion keep a durable cleanup queue for failed storage deletes.

## Inspecting saved data

Use Supabase Table Editor → `public`. The 19 tables cover profiles, caregiver/doctor relationships, patient details, reminders/history, family, memory metadata, activities/progress/AI decisions, appointments, notifications, safety, request receipts, and storage cleanup. Auth users appear under Authentication → Users. Media is in Storage → private `patient-media`.

For compatibility, columns such as `email` and `patient_email` now contain **Auth UUIDs**, not email strings. Match them to Authentication → Users. Dashboard SQL runs as an administrator and bypasses RLS; use `npm run test:db` to test account isolation.

## Project documentation

- [Migration, architecture, API inventory, and limitations](docs/SUPABASE_NETLIFY_MIGRATION.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Voice accessibility](docs/VOICE_ACCESSIBILITY.md)
- [Doctor care and safety](docs/DOCTOR_CARE_AND_SAFETY.md)
- [AI/ML documentation](docs/AI_ML_DOCUMENTATION.md)

`worker/`, `build/`, `.openai/`, `vite.config.ts`, `drizzle/`, and `db/schema.ts` are historical Sites references, excluded from the active runtime. Do not use them to provision this database.

## Authors & Contributors

Co-created and maintained by:
- **Simran Tiwary** ([@tiwarisimran090-sketch](https://github.com/tiwarisimran090-sketch))
- **Amber Kumar Tiwary** ([@ambertiwary27](https://github.com/ambertiwary27))

Licensed under the [MIT License](LICENSE).
