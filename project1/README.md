# MEDIGUARD AI frontend

Next.js frontend for the FastAPI backend supplied with the request. The backend source and existing database are not included or modified.

## Setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL` to the browser-reachable FastAPI origin. Use HTTPS outside localhost. For a deployed frontend, localhost refers to the visitor's own device; deploy the backend separately and use its HTTPS address.
3. Run `npm run dev`. The backend must be running and configured with its own JWT and Groq credentials. Do not put those secrets in the frontend.

## Security and compatibility

**Do not use with sensitive or production data until the backend is secured.** The supplied FastAPI code requires a bearer JWT only for `/auth/me`. Its medicine, hospital, inventory, analytics, stockout, reorder and AI endpoints currently have no authentication or authorization; anybody who can reach the backend can access them directly. Frontend navigation gating cannot secure an API. The backend also has wildcard CORS and no resource-level or tenant authorization. Add server-side authentication, authorization and restrictive CORS to every relevant endpoint before production.

The backend returns a bearer token rather than a secure HttpOnly session cookie. This frontend holds it in memory only and verifies `/auth/me` on login. A page refresh or closing the tab signs the user out. This reduces persistence but does not protect the token from injected JavaScript; use a secure server-managed HttpOnly session after adding backend support. Remember-me is deliberately unavailable. Expiry clears the local session; frontend logout cannot revoke a backend JWT.

The supplied backend exposes POST `/register`, `/login`, `/medicines`, `/inventory`, `/ai-assistant`; GET `/auth/me`, `/hospitals`, `/medicines`, `/inventory`, `/stockout-analysis`, `/reorder-recommendations`, `/analytics`. There are no password-reset, profile-edit, change-password, medicine edit/delete, inventory-update, batch, movement-history, historical time-series, report-export, persistent notifications or chat-history APIs. Unsupported functions are identified in the interface rather than simulated. Notifications shown here are derived from the current stock analysis and are not stored backend notifications. Risk and reorder calculations are backend rules, not trained ML. Reorder recommendations require human approval; this frontend does not submit orders.

Current totals are computed from returned records; stock quantities may use different units and should not be treated as a clinical measure. Category and hospital charts represent current snapshots, not historical consumption. Chat is transient and sends one question per request; no history is sent to the backend.
