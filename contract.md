# Hey Buss API Contract

> **Implementation status:** the endpoints below document the non-production sample contract. In production, `/api/*` returns `503 PROVIDERS_NOT_CONFIGURED` until authorized transit, booking, and alert providers exist. This contract is not evidence that an operator reservation or notification was made. See [the production readiness plan](./docs/production-readiness-plan.md).

BASE URL: env VITE_API_URL (frontend) / PORT 4000 (backend). JSON everywhere. CORS is restricted to configured browser origins in production.
Times are strings "HH:MM" (24h, today).

## Types
```typescript
type Need     = "blind" | "deaf" | "wheelchair";
type Profile  = { name: string, language: "en"|"hi", needs: Need[], howToHelp: string[], disabilityFareEligible?: boolean };
type Stop     = { id: string, name: string, lat: number, lng: number, note: string };
type Trip     = { id: string, route: string, from: string, to: string, departs: string,
                  delayMin: number, status: "ON_TIME"|"DELAYED"|"FULL"|"CANCELLED",
                  ramp: boolean, baysFree: number };
type Booking  = { id: string, tripId: string, from: string, to: string, departs: string,
                  status: "CONFIRMED"|"AT_STOP"|"BUS_HERE"|"ASSISTING"|"REASSIGNED"|"CANCELLED",
                  profile: Profile, fareAmountPaise?: number, fareCurrency?: "INR", fareLabel?: string, message?: string };
```

## REST Endpoints
- `GET /health` -> `{ ok: true }`
- `GET /api/stops` -> `Stop[]`
- `GET /api/trips/search?from=&to=&time=HH:MM&needs=wheelchair,blind` -> `{ exact: Trip|null, earlier: Trip|null, later: Trip|null, reason: string }`
- `POST /api/voice/intent` `{ transcript, sessionId, profile }` -> `{ intent, entities, spokenReply, uiAction, needsConfirmation }`
  - `intent`: `"SEARCH_TRIP" | "BOOK_TRIP" | "CONFIRM" | "CANCEL" | "TRACK_BUS" | "TAKE_NEXT" | "SOS" | "HELP" | "UNKNOWN"`
  - `entities`: `{ from?: string, to?: string, time?: string, preference?: "earlier"|"later" }`
  - `uiAction`: `{ type: "NONE"|"SHOW_TRIPS"|"ASK_CONFIRM"|"BOOKED"|"SHOW_TRACKING"|"SOS", trips?: { exact: Trip|null, earlier: Trip|null, later: Trip|null, reason: string }, booking?: Booking }`
- `POST /api/bookings` `{ tripId, from, to, profile }` -> `Booking`
- `POST /api/bookings/:id/event` `{ type: "AT_STOP"|"BUS_HERE"|"ASSISTING"|"TAKE_NEXT" }` -> `Booking`
- `POST /api/bookings/:id/undo` -> `Booking` (sample cancellation; production requires the operator booking provider)
- `POST /api/sos` `{ bookingId, lat, lng }` -> `{ ok: true, mocked: true }` in sample mode; it does not contact staff or emergency services
- `POST /api/demo/delay | /api/demo/full | /api/demo/reset` -> `{ ok: true }`

## Socket.IO events (server -> client)
- `bus:position`: simulated sample positions in non-production mode only
- `bus:delay`: sample delay/full events in non-production mode only

Booking updates are returned by the request that changed them. They are not broadcast until authenticated private booking channels are implemented. SOS details are never broadcast over public sockets.
