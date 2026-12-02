# Hey Buss deployment

## Public demonstration mode

The Render blueprint sets `SERVICE_MODE=demo` so the deployed app can demonstrate the voice assistant, sample schedules, simulated bus updates, and end-to-end sample booking flow. Demo bookings are not real reservations: no real bus seat, payment, crew notification, or emergency alert is created. Use test details only.

This codebase does not yet have an authorized operator schedule/vehicle feed, booking and capacity API, persistent reservation store, or staff/emergency alert provider. It is not ready to accept real passenger reservations. Complete [the production readiness plan](./docs/production-readiness-plan.md) with the bus operator before offering live service. GTFS/GTFS-Realtime may supply schedules, alerts, and positions when the operator authorizes a feed, but booking/capacity and dispatch still need their own systems.

## Render backend

1. Push this repository to GitHub.
2. In Render, choose **New + → Blueprint** and connect this repository.
3. Render reads the root-level `render.yaml`. Confirm the service is named `hey-buss-backend`, uses `backend` as its root directory, and has the health check path `/health`.
4. Keep `SERVICE_MODE=demo` for the public presentation deployment and `FRONTEND_ORIGIN=https://hey-buss.vercel.app` as defined by the blueprint. The demo mode is an explicit opt-in to sample API behavior, including when hosted in production. Switch to `SERVICE_MODE=production` to disable demo API actions; do so before any future live-provider rollout until that integration has been implemented and verified.
5. Create or apply the Blueprint and wait for the deploy to finish.
6. Check `<service-url>/health`. In demo mode it should return `ok: true` and `service.mode: "sample"`. Sample routes and simulated bookings should work, but do not describe them as live transit or real reservations.

## Vercel frontend

1. In Vercel, import the same GitHub repository as a project.
2. Set **Root Directory** to `frontend` and keep the Vite framework preset and build/output settings (`npm run build`, output directory `dist`). The included `vercel.json` provides SPA route rewrites.
3. In **Settings → Environment Variables**, add `VITE_API_URL` with the Render service URL. Do not include a trailing slash. Apply it to the environments you will deploy, such as Production and Preview.
4. Redeploy after saving the variable. Vite embeds `VITE_API_URL` when it builds the frontend, so an existing deployment will not pick up a changed value until it is rebuilt.
5. Open the deployed site. It should show the demo/sample-data status; the booking flow uses sample trips and simulated reservations.

## Provider verification checklist (before real passenger use)

- Verify the schedule feed and route/stop IDs against the operator's current source and license.
- Verify realtime vehicle positions, service alerts, timestamps, and stale-feed behavior.
- Verify the operator booking/capacity API with duplicate requests, concurrent reservations, cancellation, and recovery.
- Verify staff assistance delivery with acknowledgement and escalation; verify no passenger data is broadcast to unauthorized users.
- Verify persistence, database backups, access controls, logs, rate limits, monitoring, rollback, and accessibility with real passengers and assistive technology.
- Confirm every production action comes from its authoritative provider. `/health` alone only proves the web process responded.

The blueprint currently selects Render's `free` plan. Check that the selected plan's availability fits the service's agreed uptime and response-time targets before real passenger use; select a suitable always-on plan if it does not. This plan change may affect billing and is not made by this code change.
