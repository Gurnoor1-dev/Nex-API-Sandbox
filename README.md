# NEX API Sandbox

A real, browser-based OAuth 2.0 PKCE client for the production NEX API. The calendar makes live requests to `/v1/events` and `/v1/atc-schedule`; it does not use mock/example data.

## Registered first-party client

The production sandbox client is already registered and approved in NEX:

- Client name: `NEX API Sandbox`
- Developer: `VEYRO`
- Client type: `Public PKCE`
- Website URL: `https://nex-sandbox.veyro-group.com`
- Redirect URI: `https://nex-sandbox.veyro-group.com/auth/callback`
- Scopes: `events`, `atc-schedule`

The Vercel project already has `NEXT_PUBLIC_NEX_CLIENT_ID` and `NEXT_PUBLIC_NEX_API_BASE` configured for production, preview, and development. The client ID is public by design. There is no client secret in this frontend.

## Local development

For local OAuth testing, register a separate public PKCE client in the NEX developer dashboard:

- Website URL: `http://localhost:3000` (the dashboard requires HTTPS for registered websites; use an HTTPS local tunnel if necessary)
- Redirect URI: `http://localhost:3000/auth/callback`
- Scopes: `events`, `atc-schedule`

Then set:

```env
NEXT_PUBLIC_NEX_API_BASE=https://nex.veyro-group.com
NEXT_PUBLIC_NEX_CLIENT_ID=nex_client_your_local_client_id
```

Never create a confidential client or put a client secret in this frontend or in a `NEXT_PUBLIC_*` variable.

## Deploy

The Vercel project is connected to `Gurnoor1-dev/Nex-API-Sandbox` and the custom domain `nex-sandbox.veyro-group.com` is attached to the project.

## Behaviour

- Authorization Code + PKCE (S256), with NEX consent.
- Access token held in sessionStorage only; no token or secret is persisted to a database.
- Month view requests use the live Timeline endpoints.
- Selecting a day makes a fresh request for that date.
- Events and ATC calendars share the same responsive interface.
