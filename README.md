# Six Percent Club

A dog-adoption awareness pledge site. Built for The Olive Foundation.

**Premise:** if 6% of US dog shoppers adopted instead of buying, every shelter in the country could empty.

## What it is

A single-page mobile-first React site designed to convert visitors into pledge-takers. The flow: emotional context → the math (interactive 100-dot grid where you click your six dogs) → real adopter stories → the pledge form (two-step commit → email).

## Stack

- Vite 8 + React 19
- Tailwind CSS 4 (`@theme` in CSS, no `tailwind.config.js`)
- Custom Vercel REST API deploy script (no CLI)
- Schema.org NGO structured data
- LocalStorage pledge counter

## Run locally

```bash
npm install
npm run dev
```

## Deploy

```bash
npm run build
VERCEL_TOKEN=… npm run deploy
```

The deploy script uploads `dist/` to the Vercel API at `https://api.vercel.com/v13/deployments`.

## Live

[six-percent-club.vercel.app](https://six-percent-club-nine.vercel.app)
