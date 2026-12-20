# ParkEase

> **Park Smart. Live Easy.**  
> A smart parking management concept focused on the Mumbai Metropolitan Region (MMR).

[![Deploy static preview](https://github.com/anassk-cell/ParkEase/actions/workflows/pages.yml/badge.svg)](https://github.com/anassk-cell/ParkEase/actions/workflows/pages.yml)

**Preview status:** GitHub Pages deployment is currently being debugged; check the repository Actions tab for the latest deployment status.  
**Repository:** https://github.com/anassk-cell/ParkEase

> The GitHub Pages link hosts the frontend only. API-backed features such as live facility search, authentication, and bookings require the Express server. The full demo can be run locally using the instructions below.

## Overview

Finding available parking in busy urban areas can be frustrating. ParkEase explores how a location-aware platform could help drivers discover parking facilities and understand availability within the MMR.

The project is built as a React frontend with an Express API and MongoDB integration. Its regional boundary checks are designed to avoid presenting unverified locations as valid MMR facilities.

## Key features

- Parking facility discovery and search UI.
- Facility details and slot availability views.
- User authentication and role-based operator/admin workflows.
- Operator occupancy controls.
- Booking and cancellation API flows.
- MMR boundary validation in production mode when an authoritative boundary dataset is configured.
- Demo ETA endpoint with clearly labelled demo estimates.
- Animated interface using GSAP and Lenis.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| UI / motion | GSAP, Lenis, Lucide |
| Maps / geospatial | Google Maps JavaScript API, Turf |
| Security | Helmet, rate limiting, HTTP-only session cookies |

## Run locally

**Requirements:** Node.js 20+ and npm.

```bash
git clone https://github.com/anassk-cell/ParkEase.git
cd ParkEase
npm install
```

Create your local environment file:

```bash
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Start the demo:

```bash
npm run dev
```

Open the local URL printed in your terminal (normally `http://127.0.0.1:5173`).

In the default `DEMO_MODE=true`, sample facilities and the demo ETA endpoint can run without MongoDB. Demo records are read-only and cannot be reserved.

## Environment configuration

The `.env.example` file lists the supported variables. Production mode requires a MongoDB connection and a verified, authoritative MMR boundary GeoJSON file before write operations are enabled.

Google Maps also requires a browser key restricted to your own development and production referrers. A browser key is visible to users; do not store server secrets in frontend variables.

Never commit your real `.env` file, database credentials, JWT secrets, or private API keys.

## GitHub Pages preview

GitHub Pages serves the built frontend as a static site. This repository includes a GitHub Actions workflow that builds and publishes the Vite frontend whenever changes are pushed to `main`.

To enable it:

1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, choose **GitHub Actions** as the source.
3. Open the **Actions** tab and wait for the **Deploy static preview** workflow to finish.
4. Visit https://anassk-cell.github.io/ParkEase/.

The Pages preview does not run Express or MongoDB. For the complete API-backed demo, run the project locally or deploy the Node service to a backend-capable host.

## API overview

API routes are grouped under `/api`. They include health status, authentication, facility search and management, bookings, ETA estimates, geospatial boundary data, and admin operations. See the server source for the current route definitions.

## Current implementation status

Transparency matters: the following integrations are not represented as complete production features.

- **MMR boundary data:** The authoritative boundary dataset must be supplied and verified before production search, facility registration, map display, and booking writes are enabled.
- **Google Maps:** The client integration is prepared, but a restricted API key and verified boundary data are required for the full map experience.
- **ETA model:** The current endpoint returns a deterministic demo estimate. It is not connected to the previously evaluated Linear Regression model.
- **IoT:** Operators can update occupancy through the app; physical sensors, device identity, and a sensor communication protocol are not integrated.
- **Payments:** No payment gateway or payment collection flow is implemented.

## Quality checks

```bash
npm test
npm run lint
npm run build
```

## Roadmap

- Connect and validate the authoritative MMR boundary dataset.
- Complete the Google Maps experience with a restricted key.
- Integrate and evaluate a real ETA prediction service.
- Add verified IoT sensor integration with authenticated device communication.
- Integrate a payment provider if required.

---

Built as a learning and portfolio project exploring urban mobility and full-stack development.
