# Stylist

[![CI](https://github.com/aagilly/stylist/actions/workflows/ci.yml/badge.svg)](https://github.com/aagilly/stylist/actions/workflows/ci.yml)

A personal styling tool that helps women find clothes that suit their shape.

You enter your measurements and rate garment features (waistlines, sleeves, lengths, necklines and so on). The app then ranks products, shows a plain-English reason for each match, and links through to the retailer to buy.

> **Status: in development.** The app currently runs on a mock product feed. Real retailer feeds will replace it as affiliate programme applications are approved.

<!-- Add screenshots here: the product list, the profile page, and "Calculate my style" -->
<!-- ![Product list](docs/product-list.png) -->
<!-- ![Profile](docs/profile.png) -->

## How it works

1. **Ingest:** product data is loaded from a CSV in the Awin product feed format into SQLite.
2. **Classify:** Claude tags each garment (type, waistline, silhouette, length, sleeve, neckline).
3. **Score:** each user has a set of preference rows (a dimension, a value and points). A product's score is the sum of the points for its attributes. Items that score below zero are hidden.
4. **Serve:** a Fastify API returns the ranked products and the user's profile.
5. **Show:** a React UI displays the ranked products with the reasons for each match.

```
data/*.csv  ->  ingest  ->  SQLite  ->  classify (Claude)
                              |
                      scoring engine  <-  user preferences
                              |
                         Fastify API  ->  React UI
```

### Preference states

| State | Points |
|---|---|
| Love | +3 |
| Like | +1 |
| Neutral | 0 |
| Not for me | -99 |

"Calculate my style" asks Claude to suggest starting preferences from the measurements. The suggestions are only a starting point: the user can change every one of them.

## Tech stack

- TypeScript and Node
- Fastify (API)
- SQLite through Node's built-in `node:sqlite` (needs Node 22.5 or later)
- React, Vite and TypeScript (UI, in `ui/`)
- Anthropic API (Claude Haiku) for classification and style suggestions
- `tsx`, `zod`, `csv-parse`, `dotenv`

## Running it

You need Node 22.5 or later and an Anthropic API key.

```bash
# 1. Install dependencies (root and ui/)
npm run setup

# 2. Create a .env file in the project root (next to package.json)
#    with one line, using your key from console.anthropic.com:
#
#    ANTHROPIC_API_KEY=your-key-here
#
#    The .env file is in .gitignore, so it is never committed.

# 3. First run only: create the user and default preferences
npm run seedUsers

# 4. Load and classify the products
npm run data

# 5. Start the API (port 3000) and the UI (port 5173)
npm run dev
```

Then open http://localhost:5173.

The UI calls the API at `http://localhost:3000` by default. To point a build at another API, set `VITE_API_URL` when building, for example `VITE_API_URL=https://api.example.com npm run build --prefix ui`.

`npm run seedUsers` resets the saved profile to its defaults, so only run it on a fresh setup.

The API key is only used on the server. It is never sent to the browser.

## Project layout

```
src/
  api/          Fastify server and routes
  engine/       scoring engine
  enrich/       classification and "Calculate my style" (Claude)
  ingest/       feed ingestion
  repository/   database access
ui/src/
  components/   ProductCard, ProfilePanel
  hooks/        useProducts, useProfile
data/           mock feed (SQLite database is not committed)
```

## Roadmap

- Real retailer feeds (Awin), replacing the mock data
- Size filtering from the user's profile, and product images
- Real user accounts and a hosted database
- Tests for the scoring engine
- Deployment

## Affiliate disclosure

Some links in this project are affiliate links, and I may earn a commission if you buy through them. This doesn't affect how products are ranked: scoring uses only the garment features and the preferences you set.

This is an independent project. It is not affiliated with, endorsed by or sponsored by any retailer it links to.
