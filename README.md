# Crossing

**The Operating System for Modern Card Shops.**

Crossing is a cloud operating system and B2B dealer network for sports-card / trading-card stores. It turns the way a shop runs its back office — pricing, intake, inventory, and margin — into one connected workflow, and links participating stores into a shared dealer network.

A card flows through the system end to end:

> **Scan → Quote → Pay → Inventory → Marketplace → Sell → Analyze**

## Features

- **Smart buy desk** — scan a PSA cert number, get market reference price, POP data, and a layered suggested buy / retail price.
- **One-tap intake** — record the seller payment (HQ remote payout or store cash) and add the card to cloud inventory.
- **Cloud inventory** — every card in one searchable, filterable system with cost basis, est. retail, status, and time in inventory.
- **B2B marketplace** — pool eligible inventory into a cross-store dealer network: move slow stock, source cards from other shops.
- **Owner dashboard** — GMV, gross profit, gross margin, sell-through, aging inventory, store & staff performance.
- **Crossing AI assistant** — an LLM (OpenAI-compatible) card expert with photo support for identification, grading, and pricing questions.
- **Role-based access** — clerks, owners, and platform/HQ ops each get the right surface; owner-level data stays protected.
- **Multi-tenant** — single store, multi-store operator, or franchise / dealer network, with a platform (HQ) console.

## Tech stack

- [Next.js 15](https://nextjs.org/) (App Router) · React 19 · TypeScript
- [Prisma 6](https://www.prisma.io/) + SQLite
- Tailwind CSS 3
- OpenAI-compatible LLM proxy (LiteLLM) for the AI assistant

## Getting started

```bash
pnpm install

# configure environment
cp .env.example .env        # then fill in the values

# set up the database + seed demo data (stores, users, real graded cards)
pnpm db:push
pnpm db:seed

# run the dev server
pnpm dev                    # http://localhost:3000
```

`pnpm db:seed` creates demo tenants, stores, and accounts (store owner, clerk, and platform ops) so you can sign in and explore.

### Environment variables

See [`.env.example`](.env.example). All keys are **server-side only** and are never exposed to the client:

| Var | Purpose |
|---|---|
| `DATABASE_URL` | SQLite connection string |
| `SESSION_SECRET` | HMAC secret for signed session cookies |
| `POKEPRICE_URL` / `POKEPRICE_API_KEY` | Market price + POP data source |
| `LITELLM_URL` / `LITELLM_API_KEY` / `LITELLM_MODEL` | LLM proxy for the AI assistant |

## Scripts

| Script | Description |
|---|---|
| `pnpm dev` | Dev server on port 3000 |
| `pnpm build` / `pnpm start` | Production build / serve |
| `pnpm db:push` | Apply the Prisma schema to the database |
| `pnpm db:seed` | Seed demo data |
| `pnpm lint` | Lint |

## Project structure

```
app/         Next.js routes — (auth), (store), (platform), marketing landing
components/  Shared UI primitives, store/platform components, marketing landing
lib/         Auth, tenancy, pricing, LLM + market-data helpers
prisma/      Schema + seed
```
