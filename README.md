# Getnudged

Getnudged is a React dashboard and embeddable popup service backed by an Express API and SQLite. Campaigns, websites, leads, events, variants, webhook destinations, accounts, and billing records are persisted through the API.

## Local development

1. Install dependencies with `npm ci`.
2. Set `AUTH_SECRET` to a random value of at least 32 characters. For local work, use a separate test value and database path.
3. Start the API with `npm run api` (defaults to `http://localhost:3000`).
4. In another terminal, start the frontend with `npm run dev`.

The Vite development proxy routes `/api`, `/health`, and the widget assets to port 3000. The API uses `./data/nudge.sqlite` by default; point `DATABASE_PATH` outside the repository when using disposable test data.

## Page routes

The frontend supports direct navigation, browser history, and refreshes on these page URLs:

- Public: `/`, `/features`, `/templates`, `/pricing`, `/integrations`, `/contact`, `/about`, `/docs`, `/faq`.
- Authentication: `/signup`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email`.
- Workspace: `/app`, `/app/onboarding`, `/app/websites`, `/app/website/:id`, `/app/installation`, `/app/popups`, `/app/popups/new`, `/app/popups/:id/edit`, `/app/templates`, `/app/analytics`, `/app/leads`, `/app/integrations`, `/app/ab-testing`, `/app/ai`, `/app/notifications`, `/app/profile`, `/app/settings`, `/app/security`, `/app/billing`, `/app/subscription`, `/app/usage`, `/app/support`.
- Administration: `/admin/overview`, `/admin/users`, `/admin/websites`, `/admin/popups`, `/admin/templates`, `/admin/subscriptions`, `/admin/payments`, `/admin/analytics`, `/admin/integrations`, `/admin/ai`, `/admin/notifications`, `/admin/support`, `/admin/monitoring`, `/admin/audit-logs`, `/admin/settings`.

## Frontend structure

`src/routes.js` is the canonical route registry. Public and authentication routes have page modules under `src/pages/public/` and `src/pages/auth/`. Workspace page modules under `src/pages/workspace/` cover the overview, popups, websites, installation, leads, analytics, A/B tests, templates, onboarding, AI assistant, and notifications. Shared shells live under `src/layouts/` for the public site, authentication, workspace, administration, and fullscreen editor. `src/App.jsx` retains session/API orchestration and still contains the account and admin management views.

Password recovery uses `/api/auth/forgot-password` and `/api/auth/reset-password`. Reset completion is implemented, but reset email delivery is deliberately disabled until `APP_URL`, `PASSWORD_RESET_DELIVERY_URL`, and `PASSWORD_RESET_DELIVERY_TOKEN` are configured. The HTTPS delivery webhook receives a `POST` with `{ type: "password_reset", to, resetUrl, expiresAt }`; unknown accounts are sent with all three values null, and the receiver must ignore those requests. For known accounts it must deliver the link and must not log or expose the token. Without that hook, requests return `503 PASSWORD_RESET_DELIVERY_NOT_CONFIGURED` and no token is created or disclosed. Email verification is not configured. Several account and admin routes identify management capabilities that still need implementation; they do not simulate missing functionality.

## Production deployment

1. Provision a persistent volume for `DATABASE_PATH`, then install dependencies and build the frontend with `npm ci && npm run build`.
2. Configure `AUTH_SECRET`, `DATABASE_PATH`, `APP_URL`, `PUBLIC_API_URL`, `CORS_ORIGINS`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` from `.env.example`. `AUTH_SECRET` must be a unique, random secret of at least 32 characters.
3. Set `PUBLIC_API_URL` to the public HTTPS origin that serves both the API and `widget.js`. Set `APP_URL` to the dashboard origin. Put every dashboard origin in `CORS_ORIGINS` as a comma-separated value, including `https://getnudged.dockhive.sh` if using that hostname.
4. Configure `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for a Google OAuth web client. Add `${APP_URL}/api/auth/google/callback` as an authorized redirect URI in Google Cloud. The sign-in flow uses authorization code, PKCE, verified Google email, and the existing application session.
5. Start the API with `npm start` under `NODE_ENV=production`. The Express server serves the built dashboard and SDK from the same origin. Terminate TLS at a trusted reverse proxy and forward requests to the configured API port.
6. To grant platform-admin access, set `ADMIN_USER_IDS` to explicitly provisioned user IDs. Do not grant roles based on public email addresses.
7. To enable payments, configure the Bachs values in `.env.example`: choose the sandbox API URL with an `sk_sandbox_` key or the live API URL with an `sk_live_` key, set `BACHS_WEBHOOK_SECRET`, `APP_URL`, and the Bachs product IDs for each paid plan. Configure Bachs to send signed billing events to `/api/billing/webhook`. Checkout redirects alone do not activate access; signed Bachs events do.
8. To enable the low-cost AI popup generator, create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey), then set `AI_PROVIDER=gemini`, `GEMINI_API_KEY`, and `GEMINI_MODEL=gemini-3.5-flash-lite` on the server. The assistant uses a small Flash-Lite model and generates popup copy, format, trigger, and lead-form settings from a plain-language instruction. The AI API key is never sent to the browser. Optional OpenAI support is available with `AI_PROVIDER=openai`, `OPENAI_API_KEY`, and `OPENAI_MODEL`. Review the provider's current pricing and data-use terms before using it with production data.
9. To enable password recovery, configure `PASSWORD_RESET_DELIVERY_URL` to a trusted HTTPS webhook and `PASSWORD_RESET_DELIVERY_TOKEN` as its bearer credential. Set `APP_URL` to the dashboard origin. The receiver must handle the documented JSON payload by delivering the single-use link; tokens expire after 30 minutes. Use localhost HTTP only for local development and testing.

For the production domain, attach `getnudged.online` to the app port at the hosting provider, then add the provider's requested DNS records at the domain registrar. Keep `APP_URL`, `PUBLIC_API_URL`, and `CORS_ORIGINS` aligned with `https://getnudged.online`.

SQLite is configured for WAL mode and foreign keys. Back up the database using a SQLite-aware backup procedure and retain the volume across deployments. The built-in rate limiter is process-local; use shared edge/API rate limiting for multi-instance deployments.

## Privacy and external-site installation

Create a website in the dashboard, install its unique `widget.js` snippet, and publish a campaign. The public delivery API validates the requesting website origin against that website's configured domains. Lead capture requires the visitor to check an explicit consent box. Analytics events are not sent unless the site grants analytics consent using `data-consent="granted"` on the widget script or `window.nudgeConsent = true`.

## Release readiness notes

- Bachs checkout remains unavailable until matching environment credentials and product IDs are supplied. The actual checkout amount is controlled by the Bachs product configuration; this repository does not invent display prices.
- Entitlements are recorded from verified processor events, but plan-specific usage limits are not enforced yet.
- Webhook destinations are validated and stored, but a durable event-delivery worker, retry policy, and delivery logs still need to be deployed before promising automatic webhook delivery.
- Dedicated email-marketing provider connections and verified social-proof event sources are not included. Do not present synthetic activity as customer activity.
- The database and API have focused unit coverage, but production deployment, load testing, privacy/legal review, backups/restore drills, and provider credentials must be completed in the target environment.

## Commands

- `npm run dev` — Vite development server.
- `npm run api` — local Express API.
- `npm run build` — production frontend build.
- `npm start` — production API and built frontend.
- `npm test` — backend unit tests.
