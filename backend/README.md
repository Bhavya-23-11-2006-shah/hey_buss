# Hey Buss Backend

> Repository documentation: [root README](../README.md) · [deployment](../DEPLOY.md)

Node.js, Express, TypeScript, Socket.IO, Zod, and sample in-memory data for Hey Buss. This backend currently has no operator feed, durable booking store, reservation API, or real alert destination.

## Run locally

```bash
cd backend
npm install
Copy `.env.example` to `.env` if you want to override local settings. Local development defaults to sample mode; production mode disables the sample API.
npm run dev
```

The Render blueprint sets `SERVICE_MODE=demo` for the public presentation. This explicitly enables sample API behavior, even on a production host; bookings, bus positions, and alerts are simulated and do not contact an operator, crew, or emergency service. Use test details only. Set `SERVICE_MODE=production` to fail closed and disable sample API actions.


## Pages

- `/conductor` - tablet and phone conductor screen
- `/admin` - demo controls
- `/test` - plain API test page

Press `Ctrl+Shift+D` on the conductor page to open the admin panel.

## API summary

- `GET /health`
- `GET /api/stops`
- `GET /api/trips/search?from=&to=&time=HH:MM&needs=wheelchair,blind`
- `POST /api/voice/intent`
- `POST /api/bookings`
- `POST /api/bookings/:id/event`
- `POST /api/bookings/:id/undo`
- `POST /api/sos`
- `POST /api/demo/delay`
- `POST /api/demo/full`
- `POST /api/demo/reset`

In sample mode, Socket.IO emits simulated vehicle positions and delay events. Booking updates are not broadcast with passenger profile data. SOS responses are explicitly marked as mocked and do not contact staff or emergency services.

Set `GEMINI_API_KEY` and `GEMINI_MODEL` for Gemini voice parsing. The keyword fallback works without them.

## Deploy to Render

Use the root-level `render.yaml` blueprint. It sets `SERVICE_MODE=demo`, limits browser origins to the Vercel app, builds this backend, and leaves `/health` available. For real passenger service, keep demo actions disabled with `SERVICE_MODE=production` until authorized operator providers are implemented and verified.

## 3-minute demo script

1. Open `/test`. Send “Hey Buss, find a bus from Esplanade to Salt Lake at 9”.
2. Search or book the 9:00 trip with the wheelchair profile.
3. Open `/conductor`, enter the PIN, and show the passenger instructions.
4. Click **Acknowledge**, then **Assisting**.
5. Open `/admin` and make the 9:00 bus full.
6. Search again to show the 8:48 and 9:18 alternatives.
