# MB Store

Storefront for Maridalen Brenneri (`apps/mb-store`). Remix + React + TypeScript, with WooCommerce REST (`wc/v3`) behind a server-side client and repositories.

```bash
cd apps/mb-store
cp .env.example .env   # first time — fill in Woo keys
bun install
bun run dev
```

App runs at http://localhost:4002

## Environment

| Variable | Description |
|----------|-------------|
| `WOO_API_BASE_URL` | Defaults to `https://maridalenbrenneri.no/wp-json/wc/v3/` |
| `WOO_CONSUMER_KEY` | Woo REST consumer key |
| `WOO_CONSUMER_SECRET` | Woo REST consumer secret |
| `SESSION_SECRET` | Random string for signed customer session cookies |

Keys: WordPress admin → WooCommerce → Settings → Advanced → REST API.

Customer login uses the shop’s existing **JWT Authentication** plugin (`/wp-json/jwt-auth/v1/token`), then loads profile/orders via Woo REST with the server keys.

## Woo layer

All Woo HTTP goes through `app/woo`:

- `client.ts` — shared `WooClient` (auth, errors, pagination headers)
- `auth.ts` — JWT login for existing customers
- `products/repository.ts` — `listPublished()`, `getById()`, `getBySlug()`
- `customers/repository.ts` — `getById()`, `getByEmail()`
- `orders/repository.ts` — `listByCustomer()`
- `subscriptions/repository.ts` — `listByCustomer()`, `getById()`
- Add further repositories beside these; routes should call repositories only

## Customer account

- `/login` — e-post/brukernavn + passord (same as maridalenbrenneri.no)
- `/profile` — kontaktinfo, adresser, ordrer
- `/logout`

## Build / start

```bash
bun run build
bun run start
```
