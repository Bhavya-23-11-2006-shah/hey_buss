# Hey Buss — real-service readiness and phased remediation prompt

**Product intent:** Hey Buss is intended to support real passengers and real bus journeys. The current repository still contains sample routes, in-memory bookings, simulated locations, and mock alerts; a production UI or deployment does not turn those into operational services.

## How to use this prompt

Work in order. Inspect the current code before each phase, preserve earlier fixes, and make one reviewable commit per completed phase. Do not claim “production ready,” “live,” “booked,” “staff notified,” or “SOS sent” without evidence from the responsible system. Keep credentials out of source control. Do not create accounts, sign in, alter provider settings, or deploy without explicit authorization. If a phase needs an operator agreement, feed URL, credentials, database, or real-device check, complete independent work and state the exact remaining dependency.

## Phase 0 — operational source and safety gate

- [ ] Identify the bus operator(s), service owner, service area, authorized technical contact, data license, and source of truth for every passenger-facing field.
- [ ] Obtain an authorized **static schedule and stop source**: preferably the operator’s GTFS Schedule feed, or a documented operator API. Validate service calendars, exceptions, timezone, route/stop/trip identifiers, stop order, accessibility attributes, feed validity dates, provenance, and update cadence.
- [ ] Obtain an authorized **realtime source** for vehicle positions, trip updates, cancellations, service alerts, and freshness timestamps: preferably the operator’s GTFS-Realtime feed or documented AVL API. If it is absent or stale, show “location unavailable” and its last update; never simulate movement.
- [ ] Select the **authoritative booking/capacity system**. GTFS schedules do not reserve seats or wheelchair bays, accept/cancel reservations, settle fares, or notify a bus crew. Those actions require a separately authorized operator API or dispatch workflow. Define idempotency, inventory locking, cancellation rules, fare/concession rules, booking ownership, and reconciliation. Hey Buss product policy is a ₹0 total for a passenger requesting the disability fare, including app/convenience fees; agree operator funding and settlement before live bookings.
- [ ] Select actual **crew-assistance and emergency-alert destinations**. An app-owned event, websocket broadcast, SMS mock, or database write is not proof that a person received an alert. Define delivery acknowledgement, retries, escalation, audit trail, and failure instructions. Keep emergency-service wording explicit.
- [ ] Choose durable application storage (PostgreSQL-compatible by default unless the operator requires its own system). Specify migrations, backups, retention, recovery, and data ownership. Do not store passenger profile/health/precise-location data longer than needed.
- [ ] Define authentication and authorization for passengers, operator staff, and admins; restrict booking/event reads to the owner and staff with an operational need. Do not broadcast passenger names, assistance needs, phone numbers, or locations over public sockets or logs.
- [ ] Add a provider/health status contract and a staging environment. Production must return a clear unavailable state and reject service actions while required providers are not configured. Development fixtures must be opt-in and isolated from production.
- [ ] Record feed/API ownership, terms, rate limits, freshness threshold, incident contact, uptime expectations, and deployment rollback procedure.

**Phase 0 exit:** a written provider matrix lists each data/action field, its authoritative source, owner, permission, freshness/error behavior, and test environment. If any critical source or authorization is missing, production booking/tracking/crew claims remain disabled. GTFS is a feed format, not a booking or dispatch integration.

Current inventory: [provider and data-source matrix](./provider-matrix.md).

Standards references: [GTFS Schedule](https://gtfs.org/documentation/schedule/reference/) and [GTFS-Realtime](https://gtfs.org/documentation/realtime/reference/). These standards define feed structures; the operator still has to authorize and publish the data.

---

# Existing phased UX and accessibility requirements (continue in order)

Current deployment targets: frontend https://hey-buss.vercel.app · backend https://hey-buss-backend.onrender.com (URLs are not evidence that transit providers are connected).
Routes: `/`, `/app`, `/app/book`, `/app/track`, `/app/tickets`, `/app/tickets/:id`, `/app/help`,
`/app/profile`, `/app/settings` (unknown → `/app`).
Storage: `hey-buss-storage` (profile), `hb-display` (theme/text scale).
Stack: Vite + React + TypeScript + Tailwind, React Router, Leaflet + MapLibre GL, socket.io-client, Node backend.

**How to work:** complete one phase before starting the next. Do not mark a phase done until its exit criteria pass.
Commit per phase. If a requirement cannot be done (browser limit, missing API), say so in the phase report instead of
faking it. Never regress an earlier phase.

**Global bar for every phase:** WCAG 2.2 AA; 44×44 px targets; 4.5:1 body contrast; visible focus; no keyboard traps;
200 % text without clipping or horizontal scroll; no colour-only meaning; no audio-only information; `<html lang>` and a
unique `<title>` per route; never display a state the app is not actually in (“listening”, “live”, “connected”).

---

## Phase 1 — P0 blockers (ship-stopping; do these first)

- [ ] **P0-1 · Bookings survive everything.**
  A confirmed booking disappears on reload; `/app/tickets/<id>` is empty; Undo is memory-only; Past History is always
  empty; saved assistance instructions render unchecked after reload.
  → Persist bookings, ride history and undo across reload/tab close/deep link; hydrate the ticket by id with its QR;
  give Undo a path that survives reload (or replace it with a non-expiring confirmation); hydrate and show the
  assistance instructions; populate Past Travel History (completed, cancelled, undone).

- [ ] **P0-2 · Schedule and pass tell the truth.**
  At 19:11 home says “Next: 09:00, On Schedule”; a 02:00 search offers 08:30 as “+390 min later”; the time field has
  no min/max and is not required; the pass has no date, bay, vehicle or fare; search says S12, badge says 802.
  → “Next service” computed from current date/time, with the date shown, service hours, first/last bus and a
  “no more buses today” state; add a date picker; reject or explain out-of-hours times; never present a six-hour-later
  bus as normal; consistent 12/24-hour wording; pass shows date, departure, validity, route code, boarding stop and
  bay, vehicle number, fare; label and reconcile S12 vs 802.

- [ ] **P0-3 · Stop the app claiming states it is not in.**
  “Live backend” is shown even when fallback data is used; the header says “VOICE ASSISTANT ACTIVE” while idle; the
  tracker says “Updates every 2s” while polling every 10 s.
  → Health badge reflects real backend state (degraded/offline when fallback is in use); the active/listening marker
  appears only during a live voice session; displayed update interval matches the real one.

- [ ] **P0-4 · Voice stops lying about listening.**
  Tapping TALK with no microphone permission shows “LISTENING…” (and “सुन रहा हूँ…”) with no error, no transcript and
  no stop control; locale is `en-US`/`hi-IN`.
  → Distinct states idle → permission → listening → processing → done/error; permission denied, no mic, unsupported
  browser, no speech and network failure each show a readable, spoken and captioned message with retry and
  “type instead”; live interim transcript plus retained final transcript; large labelled Stop control in the panel and
  the caption bar; locale `en-IN` and `hi-IN`.

- [ ] **P0-5 · Mobile layout must not block tasks.**
  At 390 px the fixed SOS covers the boarding-stop select, the phone field and card copy; content runs under the fixed
  bottom nav; Help/Profile/Settings are missing from mobile navigation; Profile and Settings are the same page.
  → SOS safe-area aware and never over interactive or readable content; every screen ends above the nav at
  360×640, 390×844, 768, 1440; mobile nav reaches Help, Profile and Settings; one settings destination, distinct
  profile page (identity, emergency contact, assistance profile).

- [ ] **P0-6 · Conductor promise: build it or remove it.**
  `/conductor` redirects to `/app` while Help, trust cards and the ticket promise a conductor view.
  → Decide in this phase: remove every claim that it exists, **or** commit to building it in P5-4. Do not leave copy
  promising a route that redirects.

- [ ] **P0-7 · SOS is usable and honest (safety).**
  SOS requires a 2-second hold with only a pulsing dot; no confirmation, cancel or “alert sent” state; emergency
  numbers and the “not a real emergency service” disclaimer exist only on Help.
  → Single-tap option with confirm and cancel, visible progress and state (“alert sent”, “cancelled”), spoken and
  captioned confirmation, no hold-only path; emergency numbers and the disclaimer on the ticket and in the SOS
  confirmation.

**Exit criteria P1:** booking → reload → ticket URL in a new tab still shows the pass and QR; history populates; “next
service” is correct at any hour; no false live/listening state anywhere; every form control is tappable at 390 px; Help
reachable on mobile; SOS completable in one tap with clear state; `npm run build` and `tsc --noEmit` pass.

---

## Phase 2 — Blind and low vision

- [ ] **P2-1 · One hands-free voice session for the whole task.**
  The UI already promises “Tap Talk once… keeps listening through follow-up questions and stops when your request is
  complete.” Implement it:
  - One TALK activation keeps the session open across search → bus selection → confirm → ticket, with no re-tapping.
  - Recognition restarts automatically after each utterance, with a spoken “Still listening” cue and a visible mic
    indicator that stays on for the session.
  - Every assistant reply is spoken and captioned; the final transcript remains on screen after the session.
  - Barge-in: speech stops immediately if the user starts talking, then listening resumes.
  - Session ends only on: booking confirmed (speak the full summary — route, time, boarding stop and bay, destination —
    then “Session closed”); “stop”/“cancel”/“bas” or the persistent Stop control; or a defined silence after one
    warning (“I'll close in 15 seconds, say ‘keep listening’”).
  - Stop is one large labelled button, always visible, reachable by screen-reader rotor and keyboard — never a
    double-tap.
  - Mic interrupted (call, backgrounded app, revoked permission): re-read the pending question, keep its typed
    equivalent on screen, continue without restarting the task.
  - Wake-phrase (“Hey Buss”) is opt-in with a visible indicator and battery warning; push-to-talk always works.
  - No `SpeechRecognition` support → TALK falls back to type-to-speak, never a dead button.

- [ ] **P2-2 · Screen-reader-safe activation.** “Double-tap anywhere to speak” conflicts with VoiceOver/TalkBack
  activation. Remove the hijack, use an explicit labelled control, announce the mode change, keep push-to-talk.

- [ ] **P2-3 · Navigation is announced.** After in-app navigation focus stays on `BODY`, the title never changes and
  nothing is announced. → Move focus to the page heading, update the document title, announce the page; unique title
  per route. Announce booking, cancellation, delay, arrival, ramp/bay change and SOS once, with context, in a polite
  live region — never decorative or idle text.

- [ ] **P2-4 · Kill the marquee.** It is a `role="status"` that announces “VOICE ASSISTANT ACTIVE” forever, still
  `animationPlayState: running` with “Motion Off” (transform −459 px), and renders blank at 390 px (175 px container,
  558 px text). → Static status text plus, if needed, a manual “next update” control; `prefers-reduced-motion` and
  Motion Off stop all motion; readable at 390 px.

- [ ] **P2-5 · Read Page is controllable.** A second press leaves `speechSynthesis.speaking === true`. → Pause/stop,
  read in the selected language, and scope output to main content (not hidden nav).

- [ ] **P2-6 · Text-only tracking has parity.** Today: “Waiting for the first bus location update” indefinitely. →
  Every stop in order, position in words (“3 stops away, approaching Ballygunge”), ETA, last-updated time, and a
  retry/error state. No dead waiting state.

- [ ] **P2-7 · Stops are describable.** Every stop needs a name and accessible description: shelter, bench, lighting,
  tactile paving, curb/level boarding, nearest accessible entrance, plus landmark walking guidance (“Gate 2, opposite
  the pharmacy, 120 m ahead”); only “Wide curb and boarding lane” exists today.

- [ ] **P2-8 · Map is readable.** Keep the real basemap (it renders). → Stop-name labels and a legend instead of bare
  numbers 1–8, route line, distinct bus marker, and attribution kept clear of the bottom nav; same order as the text
  alternative.

- [ ] **P2-9 · Bus identity is announceable.** Route code and vehicle number displayed and spoken (“S12 to Salt Lake
  Sector V”).

- [ ] **P2-10 · 200 % text works.** At 200 % the page is 466 px wide in a 356 px viewport, pushing the language button,
  Read Page and the Tickets tab off-screen; the hero stays 67.5 px; sidebar labels are 11 px. → Everything scales
  together to 200 % with no horizontal scroll, labels ≥12 px.

- [ ] **P2-11 · Themes are usable.** Dark leaves `body` white with a ~2.4:1 button; High Contrast is yellow-on-yellow;
  light-theme name/phone inputs are black. → Light/dark/high-contrast token sets meeting AA, inputs matching the theme,
  Windows forced-colors support, theme applied before first paint with no flash, `html`/`body` backgrounds agreeing.

**Exit criteria P2:** a screen-reader user can book hands-free without re-tapping and hears each step; navigation is
announced with correct titles; no motion with Motion Off; text-only tracking gives position in words; the map is
labelled and legible; 200 % text and all three themes pass on every route.

---

## Phase 3 — Deaf and hard of hearing

- [ ] **P3-1 · Caption every spoken output** — assistant replies, Read Page, alert speech.
- [ ] **P3-2 · Visual alerts** (text + icon + colour) for bus arriving, delay, ramp/bay change, booking
  confirmed/cancelled, SOS — not just text appearing somewhere in the page.
- [ ] **P3-3 · Flash is safe and optional**: independently switchable, never more than 3 flashes per second.
- [ ] **P3-4 · Haptics are specified**: documented, distinguishable vibration patterns, each with a non-haptic
  equivalent.
- [ ] **P3-5 · Phrase cards** are large, high-contrast, offline-capable and reachable in one tap from the ticket (today
  they exist only on Help).

**Exit criteria P3:** with sound off, every audio event has a visible equivalent; no alert relies on hearing; flash and
vibration can each be turned off without losing information.

---

## Phase 4 — Mobility, motor, speech and cognitive needs

- [ ] **P4-1 · No precision or stamina requirements.** No hold-only (SOS handled in P0-7), drag-only, hover-only or
  gesture-only action; slide-to-confirm keeps its tap alternative; targets ≥44×44 px with spacing (toolbar buttons
  currently 31–41 px); labels ≥12 px.
- [ ] **P4-2 · Assistance travels with the booking**: ramp, “speak facing me”, “wait until I am seated”, “announce my
  stop”, “guide me to the bay” — editable, stored, shown on the ticket, and available to the conductor (built in
  P5-4). Handle “bus full / bay occupied” so “take next accessible bus” completes a real flow.
- [ ] **P4-3 · Typed parity for every voice task** (book, track, next bus, SOS) on the same screen; quick phrase board
  available during booking, not only Help; voice is never the only route.
- [ ] **P4-4 · Cognitive clarity**: plain language, one icon set (no emoji mixed with SVG), no underlined nav items, no
  auto-advancing content, visible step progress, errors that state the next action, no action recoverable only by a
  timer.

**Exit criteria P4:** one-handed operation completes the full booking; every voice task has a typed twin; instructions
reach the conductor; no timed-only recovery anywhere.

---

## Phase 5 — Daily-use completeness

- [ ] **P5-1 · Arrival experience**: “3 stops away · 6 min”, live and readable as text, plus a notification, vibration
  or flash at 1–2 stops with a permission flow and a manual fallback. (The bundle has no `Notification` API,
  `pushManager` or `new Notification` at all.)
- [ ] **P5-2 · Service alerts banner** for delay, diversion and bay change, outside the tracker.
- [ ] **P5-3 · Full-screen, high-brightness pass** opened in one tap, showing route, bay and vehicle at a glance, with a
  short numeric fallback code beside the QR.
- [ ] **P5-4 · Conductor card and view**: one-tap “show the conductor” card with needs in large type from the ticket; an
  explicit “conductor notified / ramp requested” state; a real conductor view (booking, passenger, boarding stop,
  assistance instructions, reserved bay, arrival status) if P0-6 chose to build it.
- [ ] **P5-5 · On-board support**: next-stop announcements, a “my stop is coming” alert, and an alighting-assistance
  request.
- [ ] **P5-6 · Honest journey actions**: “I'm at the Stop” and “Bus is Here (Deploy Ramp)” get visible state machines,
  not demo toggles.
- [ ] **P5-7 · Money**: fare and disabled concession/pass information, or an explicit “fare paid on board” statement
  (no fare/₹/payment string exists today).
- [ ] **P5-8 · Support paths**: feedback and lost-item contact.
- [ ] **P5-9 · Repeat use**: saved home stop, saved destinations, one-tap “book my usual trip”, repeat-from-history,
  history with receipts and “book again”.
- [ ] **P5-10 · Identity portability**: stable local identity without accounts; export/import a profile code so a new
  device does not silently lose the assistance profile; explicit “reset profile”.

**Exit criteria P5:** a daily commuter can reopen yesterday’s trip, rebook in one tap, be alerted before the bus
arrives, board with a pass that carries their needs, and be told when their stop is next.

---

## Phase 6 — Platform, resilience and language

- [ ] **P6-1 · Hindi**: complete every user-facing string through one dictionary (`t()`), `lang="hi"`, Devanagari font,
  persisted — or remove the toggle. Partial translation is not acceptable; no mixed-script screens.
- [ ] **P6-2 · Honest fallback data**: same Kolkata dataset (today “Central Bus Station”, “Civil Hospital”, route 102),
  clearly labelled offline/demo; stop/route copy consistent with pickers (2 routes, 8 stops, 4 selectable).
- [ ] **P6-3 · Lite Mode honesty**: describe only what it does; remove the satellite-tile claim.
- [ ] **P6-4 · Installable, offline-capable PWA**: 192/512 PNG, maskable icon, screenshots, `start_url`, theme and
  background colours, iOS meta; offline shell in which the open ticket, its QR and the help/emergency page open from
  the home screen; Install button only when `beforeinstallprompt` fires, with manual instructions otherwise.
- [ ] **P6-5 · Self-host fonts and Leaflet CSS** (today unpkg + Google Fonts), with a working fallback stack.
- [ ] **P6-6 · Route-level code splitting** for Home, Book, Track, Tickets and the conductor view (one 419 KB bundle
  today).
- [ ] **P6-7 · Real not-found page** instead of redirecting unknown URLs to `/app`.
- [ ] **P6-8 · Form details**: phone field `type="tel"` + `inputmode`, validation and inline errors tied to the field,
  unsaved-changes state on “Save All Preferences”.
- [ ] **P6-9 · Ticket UI**: Undo toast must not overlap the pass; Share and Cancel have clear states.
- [ ] **P6-10 · Copy accuracy**: “8 stops”, “30-second cancellation”, “2-second SOS”, “Guaranteed ramp buses”, “No
  stranded guarantee” must match what the demo does.

**Exit criteria P6:** full Hindi journey with `lang="hi"`; app installs and opens the ticket offline; no third-party
blocking assets; unknown URLs show a real 404.

---

## Phase 7 — Polish

- [ ] **P7-1** Consolidate the duplicated status information (header band, ticker, hero).
- [ ] **P7-2** Balance the empty right column on Track, Tickets and Settings at 1440 px.
- [ ] **P7-3** Consistent radii, weights, borders and shadows across cards, buttons and inputs (pill SOS vs square
  inputs vs black install button in the light theme).

---

## Phase 8 — Verification and handover (run after Phases 1–7)

- [ ] `npm run build` and `tsc --noEmit` pass.
- [ ] axe (or Lighthouse) on Home, Book, Track, Tickets, Help, Settings: no serious or critical findings.
- [ ] Keyboard-only pass: skip link, forms, dialogs, SOS, map-free tracking; no traps; focus visible and restored.
- [ ] Screen-reader pass with NVDA (Windows) and VoiceOver or TalkBack (mobile): headings, landmarks, labels, live
  announcements, route changes.
- [ ] 200 % text and 200 % browser zoom at 320 px width: no clipping or horizontal scroll.
- [ ] Light/dark/high-contrast on every route, plus OS high-contrast mode.
- [ ] Reduced motion: no marquee, no gliding bus, no pulsing SOS, no auto-advance.
- [ ] Reload + deep-link ticket; offline shell, open ticket and Help.
- [ ] Voice matrix: granted, denied, no mic, unsupported browser, no speech, network failure, mic interrupted — plus a
  full hands-free booking with no second tap ending in “Session closed”.
- [ ] Hindi pass on every route with `lang="hi"` and no mixed-language screens.
- [ ] Final report: per-phase summary of what changed, files touched, tests run, what passed, what failed, and
  anything needing a physical device or real assistive technology.

**Production constraint:** preserve the accessibility and phased-remediation requirements above. Never expose sample stops, schedules, capacity, fares, booking confirmations, vehicle positions, crew notifications, or SOS delivery as production functionality. Fixtures may run only in explicit non-production mode. Production must fail closed while the required operator/provider integration is missing.

## Production acceptance gate

The original phase requirements below improve the passenger experience; they do not by themselves establish a real transit service. Before enabling production routes or bookings, verify authorized operator data, durable storage, booking ownership/capacity transactions, staff delivery, privacy controls, monitoring, rollback, and real-device accessibility. A live URL with unavailable provider integrations is not a successful production launch.
