# Gust Limit

Adjust 10 m wind forecasts to each temporary structure's height, evaluate utilisation and overturning factor of safety against ballast and open-face orientation, and compute stand-down call-by times for winter markets, rinks, and lights trails.

![Screenshot](apps/gust-limit/docs/screenshot.png)


## This repository

```text
apps/gust-limit/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## Problem & Standard

Temporary winter-market structures stand from 3 m to 20 m tall and carry distinct manufacturer gust limits, mean-wind limits, and stand-down lead times. Gust Limit applies power-law wind shear (`α = 0.22` open / `0.30` urban), directional overturning (`FS = M_r / M_o`), and non-overridable inflatable and mean-wind safety limits.

## What It Looks Like

- **Centrepiece (The Windsock Row):** A flat winter field edge at first light (SVG) with a row of 18 calibrated windsocks whose angle from vertical is `90° × min(1, u)`, standing horizontal at 100% limit, backed by true-proportion structure silhouettes and a 72-hour scrubber.
- **Lenses (1–5):** Utilisation, Overturning FS, Call-by time, Wind direction, and Kind.
- **Tools:** Anemometer (72h wind chart, entry & CSV import), Rigging sheet (structure particulars), Strike call (decisions with model beside call & override governance), and Pennant wall (printable stand-down schedule).
- **Fallbacks:** Full accessible List view (`ViewToggle`), reduced-motion support, and responsive 390 px mobile layout.

## Prerequisites

- Microsoft Fabric Apps workload on a Fabric capacity with Edit permission
- Node.js 20+

## Run Locally

```bash
npm install # at repo root
cd apps/gust-limit
npm run dev        # Demo mode with deterministic seed & persona switcher (port 5332)
npm run dev:fabric # Connected to Microsoft Fabric
```

## Deploy

```bash
npx rayfin up --workspace-id <workspace-id>
```

## Seed

```bash
npm run seed:fabric -- --admin-email you@org.com
```

## How It Works

| Entity | Purpose | Row Security |
| --- | --- | --- |
| `MarketEvent` | Event window & terrain exponent `α` | Read all authenticated; write owner (`createdBy`) |
| `Structure` | Dimensions, ballast, open face, limits, lead | Read all authenticated; write owner (`createdBy`) |
| `WindHour` | 72-hour mean, gust, direction series | Read all authenticated; write owner (`createdBy`) |
| `GustCall` | Append-only wind calls & director overrides | Read all authenticated; create owner (`decidedBy`), no update/delete |

## Known Limits

- Non-overridable inflatable/mean-wind close rules and 40-character Event director override governance are enforced in `src/domain/rules.ts` (`validateGustCall`).
- Models structures and hours, not visitor counts or crowd evacuation routing.

## Later

- Live ultrasonic anemometer feed integration.
- Multi-site winter festival dashboard.

## Gallery

**12 Days of Fabric Apps: Day 10.10 – Gust Limit**

Winter markets and lights trails rely on temporary marquees, stalls, inflatables, and observation wheels that face different wind speeds at 3 m versus 20 m. Gust Limit adjusts 10 m gusts by height, checks overturning safety against ballast and open-face orientation, and visualises every structure on a calibrated windsock row that stands horizontal at 100% limit. Scrub 72 hours ahead, track stand-down call-by times, and enforce non-overridable inflatable safety rules—built on Microsoft Fabric Apps for AI at Work.

Tags: `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
