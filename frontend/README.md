# JCI Blood Connect — User Frontend (v2)

## Full-stack run instructions

The project now includes a Node.js/Express/MongoDB backend in `../backend`.

1. Install dependencies:
   ```bash
   cd backend
   npm install
   cp .env.example .env
   ```
2. Set `MONGODB_URI` and a strong `JWT_SECRET` in `backend/.env`.
3. Start MongoDB, then start the API:
   ```bash
   npm run dev
   ```
4. In another terminal:
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```
5. Open `http://localhost:5173`.

The frontend is configured for the Vite proxy to `http://localhost:5000`; Vite may
choose port `5174` if `5173` is occupied, but the `/api` requests are still proxied.
A production deployment should set `VITE_API_BASE_URL` to the API origin or public
`/api` path and set `CLIENT_ORIGIN` in the backend to the frontend origin.

A React/Vite/Tailwind user application for JCI Blood Connect, with registration, login, donor
management, blood requests, assignment responses, donation confirmations and user activity pages.
The authenticated Admin dashboard is in `admin/`; both frontends use the Express/MongoDB backend
in `../backend`.

## Run it

```bash
cd frontend
npm install
cp .env.example .env     # then fill in the backend settings (see below)
npm run dev              # http://localhost:5173
npm run build            # production build into dist/
npm run preview          # serve the production build
```

Configure the frontend `.env` and start the backend before using protected features. The app does
not fake authentication or form submissions.

## Admin dashboard

The Admin frontend runs from `admin/` (default `http://localhost:5175`) and uses the same backend.
Set `VITE_API_BASE_URL=/api` and `VITE_DEV_PROXY_TARGET=http://localhost:5000` in
`admin/.env`. Provision an administrator using `ADMIN_USERNAME`, a chosen `ADMIN_PASSWORD`
(6–128 characters), and `ADMIN_FULL_NAME` in `backend/.env`, then run `npm run seed:admin`
from `backend/`. There is no default password. Do not use shared demo credentials or commit
real secrets.

## Donation and request fulfillment workflow

Actual donation confirmations record the date and optional notes, without quantities. A confirmed
donation does not complete a request: the requester must explicitly confirm whether the blood
requirement has been fulfilled. If it has not, the request remains active for further donor
coordination. Donation-date corrections, fulfillment decisions, and Admin donor assignments use
MongoDB transactions. Local MongoDB must run as a replica set; add `?replicaSet=rs0` to its
connection URI after configuring the replica set. The API returns an explicit service error when
transactions are unavailable; it does not report an operation as saved when the database rejects it.

## Colour system

| Share | Colours | Where |
| --- | --- | --- |
| ~70% blood | `blood-*` reds, `blush-*` tints, `warm-*` neutrals | `tailwind.config.js` |
| ~30% JCI | `jci`, `jci-deep`, `jci-soft` | CSS variables in `src/styles/index.css` |

**The JCI values are placeholders, not the verified brand colour.** Set the exact colour once in
`src/styles/index.css`: `--jci-rgb`, `--jci-deep-rgb`, `--jci-soft-rgb` (space-separated `R G B`).
Everything JCI-coloured follows those variables: the auth wave, focus bars, badges, the Request icon, the avatar ring.

**Logo:** the supplied JCI Karur Diamond image is served from `public/brand/jci-logo.jpeg` and used
in the navbar and auth panel. The Admin frontend imports this shared asset.

## Backend integration

- `.env`: `VITE_API_BASE_URL`, `VITE_AUTH_REGISTER_PATH`, `VITE_AUTH_LOGIN_PATH`,
  `VITE_AUTH_HEADER_SCHEME`, `VITE_API_WITH_CREDENTIALS`, and optional `VITE_DEV_PROXY_TARGET`.
- `src/lib/apiContract.js`: API endpoints and authentication response mapping.
- `src/lib/authService.js` and `src/lib/userService.js`: authentication, profile, donor,
  blood-request and assignment API calls.

For local development use `VITE_API_BASE_URL=/api` and `VITE_DEV_PROXY_TARGET=http://localhost:5000`.
For direct backend use set `VITE_API_BASE_URL=http://localhost:5000/api`. Set `CLIENT_ORIGIN` in
`backend/.env` to the frontend origin for CORS.

Passwords are stored only as bcrypt hashes. JWT bearer tokens are kept in localStorage for the
current frontend session. User data and assignment/contact sharing endpoints enforce ownership
and consent rules in the backend.

## Structure

```
frontend/
  public/            favicon.svg, brand/jci-logo.jpeg
  src/
    assets/          bundled assets (logo is served from public/brand instead)
    components/      BrandLogo, BloodBackground, BloodCell, PulseLine, DropHero, FloatingField,
                     PrimaryButton, Alert, Popover, Navbar, BottomTabs, ActionPanel, AuthPanel,
                     ComingSoon, Skeletons, RouteGuards, navItems
    context/         AuthContext (session state)
    hooks/           useAuth, useForm, useClickOutside, useGreeting
    layouts/         AuthLayout (persistent brand panel), AppLayout (floating nav + tabs)
    lib/             apiContract, authService, http, validators, storage, motion, brand
    pages/           RegisterPage, LoginPage, HomePage, DonatePage, RequestPage
    styles/          index.css (theme variables + Tailwind)
    App.jsx, main.jsx
```

## Routes

| Path | Access |
| --- | --- |
| `/` | Redirects to `/register` (new visitor) or `/home` (signed in) |
| `/register`, `/login` | Guests only. Signed-in users are redirected to `/home` |
| `/home`, `/donate`, `/request`, `/activity` | Signed-in only. Others are redirected to `/login` |

## Design and motion

- Auth screens: a persistent deep-red brand panel with a JCI-colour wave and heartbeat trace; only the form
  area animates between Register and Login. Inputs use floating labels, an accent bar that draws in on focus,
  and a small shake on error.
- Home: floating pill navbar (bottom tab bar on phones), animated hero drop, and two large action panels that
  lift, sheen and (on large screens) gently take more room when hovered.
- Background: drifting red blood cells and a heartbeat line, low contrast.
- Signed-in pages are lazy-loaded behind shimmer skeletons.
- Reduced motion: `MotionConfig reducedMotion="user"` plus `useReducedMotion` in the pulse and drop visuals.

## Verification status

Verified:

- Frontend production build passes.
- Backend dependencies install and the API starts successfully with MongoDB.
- `/api/health` responds successfully.
- Live smoke test registered and logged in a test user.
- Live smoke test created both a donor profile and a blood request.
