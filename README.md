# ParkEase

ParkEase is an MMR-focused smart parking management project. This repository contains a React/Vite web app and an Express/MongoDB API. The page uses the scroll-drawn intro, pinned GSAP timeline, marquee, counters, theme control, and expandable content strip from the supplied tribute source as its interaction reference.

## Run the demo

Requirements: Node.js 20+ and npm.

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://127.0.0.1:5173`). In the default `DEMO_MODE=true`, facility search and the sample ETA endpoint work without MongoDB. Demo records are labelled and read-only; they cannot be reserved.

## Deploy a live demo to Render

The included `render.yaml` configures a free Node web service that builds the Vite app and serves it with the Express API. Create a new Blueprint in Render from this GitHub repository and deploy it. The demo runs without MongoDB; account and reservation writes stay disabled until a database and verified MMR boundary are configured.

## Enable real accounts, facilities, and bookings

1. Use a MongoDB deployment with geospatial index support.
2. Obtain and verify the authoritative official MMR boundary GeoJSON. Do not substitute a radius, hand-drawn polygon, or geocoder result.
3. Configure the local `.env` file:

   ```dotenv
   DEMO_MODE=false
   MONGODB_URI=mongodb://127.0.0.1:27017/parkease
   JWT_SECRET=<a-random-secret-of-at-least-32-characters>
   MMR_BOUNDARY_GEOJSON=C:\path\to\verified-mmr-boundary.geojson
   VITE_GOOGLE_MAPS_API_KEY=<restricted-browser-key>
   ```

4. Enable Google Maps JavaScript API and restrict the browser key to your own development/production referrers. The key is public in browser code; never treat it as a server secret.
5. Restart the dev server. `/api/health` reports whether MongoDB, the boundary, and Google Maps are ready.
6. To bootstrap the first admin, set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` (minimum 16 characters) in `.env`, start the API once, then remove the bootstrap password after the account has been created.
7. An admin can promote accounts to operator. Operators can register facilities with longitude/latitude coordinates; the backend validates each point against the configured boundary before saving it.

When `DEMO_MODE=false`, MongoDB and the boundary file are required for writes. Facility search is constrained by MongoDB `$geoWithin` and checked again with point-in-polygon validation. Facility registration and booking return an explicit error if the authoritative boundary is missing. Slot assignment is an atomic conditional update so two users cannot take the same available slot.

## API

All API paths are under `/api`:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Database, boundary, map, and capability status |
| POST | `/auth/register` | Register a regular user |
| POST | `/auth/login` | Sign in using an HTTP-only session cookie |
| POST | `/auth/logout` | Clear the session |
| GET | `/auth/me` | Current account |
| GET | `/facilities?area=&q=` | Search (sample-only in demo mode; MMR-filtered in production) |
| POST | `/facilities` | Operator/admin registration with server-side MMR validation |
| GET | `/facilities/mine` | Operator/admin facilities |
| PATCH | `/facilities/:id/slots/:slotNumber` | Operator occupancy update |
| GET | `/facilities/:id` | Facility availability and slot numbers |
| GET/POST | `/bookings/mine`, `/bookings` | View or create authenticated reservations |
| DELETE | `/bookings/:id` | Cancel an upcoming reservation |
| POST | `/eta/estimate` | Clearly labelled demo ETA estimate |
| GET | `/geo/boundary` | Verified region and validated facility markers for Google Maps |
| GET | `/admin/overview`, `/admin/users` | Admin overview and account management |
| PATCH | `/admin/users/:id/role` | Admin assigns/removes operator role |

## Integration status and limits

- **Google Maps:** The client loader is wired to `VITE_GOOGLE_MAPS_API_KEY`, but the actual map remains gated until both a restricted key and verified MMR GeoJSON are configured. It does not show approximate locations as if they were validated.
- **MMR boundary:** No boundary dataset was supplied. Search, registration, map display, and allocation remain disabled in production mode until a verified dataset is provided.
- **ETA:** `/api/eta/estimate` is a deterministic demo calculation, not the previously evaluated Linear Regression service. Connect a validated Python model endpoint before describing estimates as model output.
- **IoT:** The app models operator occupancy controls, but no sensor hardware, device identity, or transport protocol was supplied. Do not expose a public unauthenticated sensor-write endpoint.
- **Payments:** No payment provider or payment flow was specified; bookings do not charge users.

## Verify

```powershell
npm test
npm run lint
npm run build
```
