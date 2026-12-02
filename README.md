<div align="center">

<img src="./frontend/public/icon.svg" width="120" alt="Hey Buss logo">

# Hey Buss

### A bus that is ready for you.

**An accessible, voice-first transit companion for Kolkata**

[![Open Live App](https://img.shields.io/badge/OPEN_LIVE_APP-1238C9?style=for-the-badge&logo=googlechrome&logoColor=white)](https://hey-buss.vercel.app/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=0B1330)](./frontend)
[![Express](https://img.shields.io/badge/Express-Backend-17243C?style=for-the-badge&logo=express&logoColor=white)](./backend)
[![Accessibility](https://img.shields.io/badge/EN--हिंदी--বাংলা-007A4D?style=for-the-badge)](#accessibility)

<br />

**[Try Hey Buss](https://hey-buss.vercel.app/) · [How it works](#how-it-works) · [Architecture](./ARCHITECTURE.md) · [API](./contract.md)**

</div>

---

## Why Hey Buss exists

For many people, catching a bus is not simply about finding a route.

It can mean asking whether a ramp is available, finding out which stop is safest, hearing the right announcement, seeing the live route clearly, or trying to explain an assistance need without pressure.

**Hey Buss turns that uncertainty into a simple conversation.**

> Say where you are going. Choose the support you need. Confirm the bus. Know what happens next.

Hey Buss is being built for real passenger use, especially for passengers who are blind or visually impaired, deaf or hard of hearing, wheelchair users, older adults, neurodivergent passengers, or people travelling with an escort. The deployed app is an interactive presentation demo: voice-guided sample trip search and simulated bookings work, but it is not connected to a bus operator, live transit feed, real reservation system, or crew-alert service.

---

## The idea in one sentence

**Hey Buss is intended to be an accessibility-first bus journey assistant for searching, booking, tracking, and assistance through voice, touch, text, or a preferred language.** Those operational actions become available only after their authoritative transit providers are integrated.

It is designed around a simple promise:

<table>
  <tr>
    <td><strong>Understand me</strong><br />Use familiar words, clear questions, and no unnecessary complexity.</td>
    <td><strong>Protect me</strong><br />Read back the route, time, and wheelchair support before booking.</td>
    <td><strong>Include me</strong><br />Offer the same journey through voice, buttons, captions, and text.</td>
  </tr>
</table>

---

## What makes Hey Buss different

<table>
  <tr>
    <td width="50%">
      <h3>🗣️ It speaks, but it also listens</h3>
      The passenger can tap <strong>Talk</strong>, describe a journey, answer a follow-up question, or confirm a selection. Spoken replies are also shown as live captions.
    </td>
    <td width="50%">
      <h3>♿ Accessibility comes before the route</h3>
      A passenger can set their language and assistance needs, while the trip experience considers wheelchair bays, ramps, low-floor access, and other support.
    </td>
  </tr>
  <tr>
    <td>
      <h3>🚌 The app explains choices</h3>
      It can compare exact, earlier, and later buses instead of pretending that every requested time has a perfect match.
    </td>
    <td>
      <h3>🤝 Assistance needs are part of the design</h3>
      Passenger assistance information is currently stored locally in the sample flow. It is not delivered to a bus crew; production staff workflows require an authenticated operator integration.
    </td>
  </tr>
  <tr>
    <td>
      <h3>🌏 Kolkata feels familiar</h3>
      Development fixtures use Kolkata place names such as Esplanade, Howrah, Sealdah, Tollygunge, Salt Lake Sector V, and Airport Gate 3. Routes and stop details must be verified against an authorized operator feed before travel.
    </td>
    <td>
      <h3>🎨 Every passenger can shape the display</h3>
      Light, dark, and high-contrast themes pair with text scaling and reduced-motion preferences.
    </td>
  </tr>
</table>

---

## Ask the voice assistant

With **Talk** active, ask one question or combine several questions in one sentence:

- “What stops are listed on S12, what are its timings, and which departures have a ramp?”
- “When is the next accessible A4 bus from Howrah Station to Airport Gate 3?”
- “Find a bus from Esplanade to Salt Lake Sector V at 9am.”
- “Where is my bus?” or “What can I ask?”

The assistant can answer using the demo's route endpoints, departure list, and sample ramp/bay values. The demo does **not** contain ordered intermediate stops, verified stop facilities, live arrivals, transfers, or operator-approved fares, so it will say when those details are unavailable rather than inventing them. All route and accessibility values are examples, not live service information.

---

## How it works

```mermaid
flowchart LR
    A[Passenger chooses language & needs] --> B[Voice or manual search]
    B --> C[Find the accessible alternatives]
    C --> D[Read back route, time & bay]
    D --> E{Passenger confirms}
    E -->|Yes| F[Create reservation through operator]
    E -->|No| C
    F --> G[Operator ticket & verified tracking]
    F --> H[Authenticated crew assistance]
```

### A typical journey

1. **Start the journey** — open Hey Buss and choose an English, Hindi, or Bengali experience.
2. **Describe the trip** — say or type where to board, where to go, and when to travel.
3. **Review available options** — compare exact, earlier, and later buses from an authorized operator source.
4. **Confirm safely** — the assistant recaps the route, departure time, and accessibility support.
5. **Receive the ticket** — keep an operator-issued pass that can be verified by the operator.
6. **Stay informed** — receive location and assistance updates from verified operator systems.

The app is designed so the same journey remains possible for people who cannot use voice recognition, cannot hear spoken guidance, or need larger text and stronger contrast.

---

## The experience

| Passenger view | Designed for |
|---|---|
| Landing and onboarding | A first, clear introduction to the journey |
| Home and voice assistant | Fast trip requests and concise spoken replies |
| Accessible booking | Three-step route, bus, and confirmation flow |
| Tracking | A live-style route map with a text-only alternative |
| Tickets | Booking status and operator-verifiable pass (not connected yet) |
| Help | Type-to-speak phrases and accessibility guidance |
| Profile and display settings | Name, needs, language, themes, and text size |

### For conductors

The repository contains a non-production staff screen. It does not authenticate staff or deliver passenger bookings. Production staff workflows must use operator authentication and private, authorized booking access. Sample states include:

- `AT_STOP`
- `BUS_HERE`
- `ASSISTING`
- `TAKE_NEXT`

The sample interface shows how passenger needs and route details could be presented to staff while preserving clear, visible, and urgent SOS messaging.

---

## Built with

```mermaid
flowchart TB
    PWA[Passenger PWA<br/>React 19 + Vite]
    Router[React Router]
    State[Zustand profile & booking state]
    API[Express REST API]
    Socket[Socket.IO realtime events]
    Voice[Voice parser + optional Gemini]
    Store[In-memory stop, trip & booking store]
    Conductor[Conductor dashboard]

    PWA --> Router
    PWA --> State
    PWA -->|JSON| API
    PWA <-->|Events| Socket
    API --> Voice
    API --> Store
    Socket --> Conductor
```

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, TypeScript, React Router, Zustand |
| PWA | Installable web app, offline assets, responsive layout |
| Backend | Node.js, Express, TypeScript, Zod |
| Real-time | Socket.IO |
| Voice | Browser speech APIs with optional Gemini understanding |
| UI support | Leaflet / MapLibre, QR generation, system themes |
| Hosting | Vercel frontend and Render backend blueprint |

---

## Accessibility

Hey Buss aims to follow the principles of **WCAG 2.2 AA** and **GIGW 3.0**. It is not a certified accessibility claim.

The project currently includes or targets:

- English, Hindi, and Bengali interfaces
- Voice search and visible live captions
- Light, dark, and high-contrast themes
- Text scaling and reduced-motion settings
- Large controls and responsive mobile navigation
- Keyboard focus styles and screen-reader labels
- Text alternatives for visual tracking
- Typed, touch, and voice paths for key actions

Before real-world use, this experience needs testing with TalkBack, VoiceOver, desktop and mobile browsers, Firefox fallback, 320px layouts, and 200% text.

---

## 90-second sample walkthrough (development only)

```text
0:00  Open Hey Buss and introduce the everyday problem.
0:10  Choose a language and accessibility needs.
0:20  Say or type: “Esplanade to Salt Lake Sector V at 9 AM.”
0:35  Compare exact, earlier, and later buses.
0:50  Read back the route, departure time, ramp, and wheelchair bay.
1:05  Confirm and open the QR boarding pass.
1:15  In non-production sample mode, open the staff-screen concept or trigger a sample delay/full-bus event.
1:30  Show the accessible alternative and finish in high contrast.
```

---

## App preview

<div align="center">

[![Explore Hey Buss](https://img.shields.io/badge/EXPLORE_HEY_BUSS-FFB800?style=for-the-badge&logo=googlechrome&logoColor=0B1330)](https://hey-buss.vercel.app/)

</div>

---

## Current service limitations

Hey Buss is being developed as a real passenger service, but the current implementation is not an operational transport service. The current production configuration disables API actions until live providers are integrated; an existing hosted build must be redeployed before it receives that safeguard.

- Development timetables and bus positions are fixtures, not operator data.
- Mock SMS and staff notifications do not contact real people.
- An SOS flow does not replace calling **112** or local emergency services.
- Sample backend bookings stay in memory and may reset when the server restarts; they are not operator reservations.
- Voice accuracy depends on the browser, device, network, and speech service.
- Authorized operator schedules, vehicle feeds, capacity and reservation APIs, durable booking storage, fares, staff dispatch, and identity workflows require separate integrations.

See the [production readiness plan](./docs/production-readiness-plan.md) and [provider matrix](./docs/provider-matrix.md) for the integration gate and phased work. GTFS and GTFS-Realtime can provide schedule/realtime feed data; the operator still needs to authorize the feeds and provide reservation and dispatch workflows.

---

## Repository

| Area | Open |
|---|---|
| Frontend | [frontend/](./frontend) |
| Backend | [backend/](./backend) |
| Architecture | [ARCHITECTURE.md](./ARCHITECTURE.md) |
| Deployment | [DEPLOY.md](./DEPLOY.md) |
| API contract | [contract.md](./contract.md) |

### Development checks

```bash
cd frontend
npm run lint
npm run build

cd ../backend
npm test
npm run build
```

---

<div align="center">

## Hey Buss asks one simple question

### “How would you like to travel today?”

And then it works to make the answer feel possible.

<br />

**A clearer journey is a kinder journey.**

</div>
