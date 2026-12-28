# ParkEase — Smart Parking Management Platform (MMR IoT Edition)

**Park Smart. Live Easy.**

- **Repository:** https://github.com/anassk-cell/ParkEase

## Live Links

- **Client app (GitHub Pages):** https://anassk-cell.github.io/ParkEase/
- **Cinematic 3D website (GitHub Pages):** https://anassk-cell.github.io/ParkEase/website/

![ParkEase cinematic website](docs/screenshots/website-hero.png)

> Note: On the static GitHub Pages preview, backend `/api` calls are offline and the landing page gracefully displays demo Mumbai Metropolitan Region (MMR) telemetry. Run the Express backend locally for full authentication, booking, and operator/admin workflows.

## Key Features
- **Scroll-Drawn Line Story Hero (`GSAP` + `ScrollTrigger` + `Lenis`)**: Pinned `#intro` timeline drawing a responsive normalized Bezier SVG curve with blurred word swaps (`.b1` → `.b2` → `.b3` → finale logo & sliding accent band).
- **Telemetry & Motion Sections**:
  - Highlighted headlines (`.hl`) with scroll-triggered sliding `.blk` bars
  - Pure CSS dual-row infinite marquee (`.mq`)
  - Expanding 5-pillar strip (`.strip` / `.pc`, `flex: 1` → `flex: 6`) with vertical inactive labels
  - Scroll-scrubbed MMR hub index (`.hub-row`, `opacity: 0.12` → `1`)
- **Authoritative MMR Geo-Fencing**: 6,068-vertex Mumbai Metropolitan Region boundary validation on both Express API and Leaflet map client.
- **Role-Based Consoles**: Commuter, Operator, and Admin dashboards with conflict-free reservation locks, block rebalancing, and Linear Regression ETA prediction.

## Architecture
- `client/` — React + Vite + Tailwind CSS + GSAP + ScrollTrigger + Lenis + Leaflet + Recharts + Lucide React + Axios
- `server/` — Node.js + Express + MongoDB/Mongoose + JWT + bcryptjs (auto-falls back to `mongodb-memory-server` if local `mongod` is unavailable)
- `ml-service/` — Standalone Python FastAPI + scikit-learn Linear Regression ETA prediction API

## Quick Start

### 1. Start the Backend API
```bash
cd server
npm install
npm start
```
Runs on `http://localhost:5000` and auto-seeds 4 demo users, 10 MMR smart parking facilities, 15 blocks, 120 slots, reservations, activity logs, and sample ETA predictions.

### 2. Start the Frontend
```bash
cd client
npm install
npm run dev
```
Runs on `http://localhost:5173` (proxies `/api` to `http://localhost:5000`).

### Demo Credentials
- **Parking User:** `user@parkease.io` / `ParkEase@123`
- **Parking Operator:** `operator@parkease.io` / `ParkEase@123`
- **Administrator:** `admin@parkease.io` / `ParkEase@123`
