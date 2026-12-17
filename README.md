# NEX API Sandbox

A real, browser-based OAuth 2.0 PKCE client for the production NEX API. The calendar makes live requests to `/v1/events` and `/v1/atc-schedule`; it does not use mock/example data.

## Register the sandbox client

In the NEX developer dashboard, create a **separate Public PKCE application**:

- Client name: `NEX API Sandbox`
- Developer name: `VEYRO`
- Website URL: `https://nex-sandbox.veyro-group.com`
- Client type: `Public PKCE`
- Redirect URI: `https://nex-sandbox.veyro-group.com/auth/callback`
- Scopes: `events`, `atc-schedule`

Submit the application and have it approved. Do not create a confidential client or put a client secret in this frontend. Public PKCE clients do not have a client secret.

## Environment variables

Set these in the Vercel project:

```env
NEXT_PUBLIC_NEX_API_BASE=https://nex.veyro-group.com
NEXT_PUBLIC_NEX_CLIENT_ID=nex_client_...
```

The client ID is public by design. Never add a client secret to this repository or to a `NEXT_PUBLIC_*` variable.

## Deploy

Import `Gurnoor1-dev/Nex-API-Sandbox` into Vercel, set the environment variables above, deploy, then add the custom domain `nex-sandbox.veyro-group.com`. Register that exact origin on the NEX client so the NEX API CORS allowlist recognizes browser requests.

## Local development

```bash
npm install
npm run dev
```

Use a local public-client registration with redirect URI `http://localhost:3000/auth/callback` for local OAuth testing.

## Behaviour

- Authorization Code + PKCE (S256), with NEX consent.
- Access token held in sessionStorage only; no token or secret is persisted to a database.
- Month view requests use the live Timeline endpoints.
- Selecting a day makes a fresh request for that date.
- Events and ATC calendars share the same responsive interface.
