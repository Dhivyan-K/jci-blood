# JCI Blood Connect Admin

The Admin dashboard is a React + Vite client for the authenticated Express/MongoDB APIs. It does
not use the old browser-only fixtures or demo credentials.

## Run locally

1. Configure and start the backend from `../../backend` (see `../README.md`).
2. Set `VITE_API_BASE_URL=/api` and `VITE_DEV_PROXY_TARGET=http://localhost:5000` in `.env`.
3. Run:

   ```bash
   npm install
   npm run dev
   ```

4. Open `http://localhost:5175` and sign in with an administrator provisioned by
   `npm run seed:admin` in the backend directory.

The seed command requires `ADMIN_USERNAME`, `ADMIN_PASSWORD` (6–128 characters), and
`ADMIN_FULL_NAME` in `backend/.env`. Do not commit credentials or use demo accounts.
Choose and set all three values yourself before running the seed command; the example provides
no default credentials and public Admin registration is disabled.

## Production bundle

```bash
npm run build
npm run preview
```

Admin login and all protected requests use JWT bearer tokens from the backend. The dashboard
provides Dashboard, Users, Donors, Blood Requests, Notifications and Settings sections. Request
matching, assignment responses, donation confirmations, requester fulfillment decisions and
donation-date corrections are persisted in MongoDB; these workflows require MongoDB replica-set
transactions.

The Admin sidebar uses the shared JCI Karur Diamond logo from `../public/brand/jci-logo.jpeg`.

The Donors and Blood Requests sections export the current filtered records to PDF or Excel, with
individual profile downloads and a confirmed-donation donor ranking. These downloads use the
protected Admin APIs; the ranking counts confirmed MongoDB donation records, not self-reported dates.
