import { io, Socket } from "socket.io-client";
import type {
  Booking,
  BusDelay,
  BusPosition,
  Need,
  Profile,
  SosRaised,
  Stop,
  Trip,
  TripsSearchResult,
  VoiceIntentResponse,
} from "../types";
import { getKolkataDateForTime, getKolkataToday, getKolkataTime, toMinutes } from "../utils/schedule";
import { getFareQuote } from "../utils/fares";

export const VITE_API_URL = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");
export const IS_REAL_BACKEND = Boolean(VITE_API_URL);
export const ALLOW_DEMO_FALLBACK = import.meta.env.DEV;

export interface BackendHealth {
  ok: boolean;
  serviceMode: "sample" | "unavailable" | "unknown";
}

export async function checkBackendHealth(): Promise<BackendHealth> {
  if (!IS_REAL_BACKEND) return { ok: false, serviceMode: "unknown" };

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${VITE_API_URL}/health`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) return { ok: false, serviceMode: "unknown" };
    const health = (await response.json()) as { ok?: boolean; service?: { mode?: string } };
    const mode = health.service?.mode;
    return {
      ok: health.ok === true,
      serviceMode: mode === "sample" || mode === "unavailable" ? mode : "unknown",
    };
  } catch {
    return { ok: false, serviceMode: "unknown" };
  } finally {
    window.clearTimeout(timeout);
  }
}
let fallbackActive = !IS_REAL_BACKEND;

function setFallbackActive(active: boolean, operation?: string) {
  if (fallbackActive === active) return;
  fallbackActive = active;
  if (active) {
    window.dispatchEvent(new CustomEvent('hey-buss:backend-mode', {
      detail: { mode: 'mock', operation },
    }));
  }
}

function warnMockFallback(operation: string, reason?: unknown) {
  setFallbackActive(true, operation);
  const detail = reason instanceof Error
    ? reason.message
    : reason === undefined
      ? "VITE_API_URL is not set."
      : String(reason);
  console.warn(`[Hey Buss] ${operation} is using mock data. ${detail}`);
}

function reportBackendRequestError(operation: string) {
  if (fallbackActive) return;
  fallbackActive = true;
  window.dispatchEvent(new CustomEvent('hey-buss:backend-mode', {
    detail: { mode: 'error', operation },
  }));
}

export class ApiResponseError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'ApiResponseError';
    this.status = status;
    this.code = code;
  }
}

async function apiResponseError(response: Response, fallbackMessage: string): Promise<ApiResponseError> {
  let message = fallbackMessage;
  let code: string | undefined;
  try {
    const body = await response.json() as { error?: unknown; code?: unknown };
    if (typeof body.error === 'string' && body.error.trim()) message = body.error;
    if (typeof body.code === 'string' && body.code.trim()) code = body.code;
  } catch {
    // Keep the endpoint-specific message when the error body is not JSON.
  }
  return new ApiResponseError(response.status, message, code);
}

function fallbackOrThrow(operation: string, reason: unknown, unavailableMessage: string): void {
  if (ALLOW_DEMO_FALLBACK) {
    warnMockFallback(operation, reason);
    return;
  }

  reportBackendRequestError(operation);
  if (reason instanceof ApiResponseError) throw reason;
  throw new Error(unavailableMessage);
}

// Kolkata sample data mirrors the demo backend when its API is unavailable.
export const MOCK_STOPS: Stop[] = [
  { id: "esplanade", name: "Esplanade", lat: 22.5657, lng: 88.3433, note: "Ramp at Gate 2; step-free waiting area." },
  { id: "sealdah", name: "Sealdah", lat: 22.566, lng: 88.3683, note: "Low-floor boarding at the east entrance." },
  { id: "park-circus", name: "Park Circus", lat: 22.5391, lng: 88.371, note: "Sheltered stop beside the footbridge." },
  { id: "howrah", name: "Howrah Station", lat: 22.585, lng: 88.3468, note: "Accessible bay outside the main gate." },
  { id: "salt-lake", name: "Salt Lake Sector V", lat: 22.5735, lng: 88.4312, note: "Wide curb and clear boarding lane." },
  { id: "college-street", name: "College Street", lat: 22.5751, lng: 88.3624, note: "Quiet platform with tactile paving." },
  { id: "tollygunge", name: "Tollygunge", lat: 22.4998, lng: 88.3421, note: "Ramp space at the south entrance." },
  { id: "airport", name: "Airport Gate 3", lat: 22.654, lng: 88.4462, note: "Low curb and staff assistance point." },
  { id: "park-street", name: "Park Street", lat: 22.5548, lng: 88.3511, note: "Sample stop; accessibility details need operator verification." },
  { id: "gariahat", name: "Gariahat", lat: 22.5183, lng: 88.3663, note: "Sample stop; accessibility details need operator verification." },
  { id: "jadavpur-8b", name: "Jadavpur 8B", lat: 22.4964, lng: 88.3692, note: "Sample stop; accessibility details need operator verification." },
  { id: "new-town-aa1", name: "New Town Action Area I", lat: 22.5794, lng: 88.4701, note: "Sample stop; accessibility details need operator verification." },
  { id: "victoria-memorial", name: "Victoria Memorial", lat: 22.5448, lng: 88.3426, note: "Sample stop; accessibility details need operator verification." },
  { id: "shyambazar", name: "Shyambazar", lat: 22.6013, lng: 88.3737, note: "Sample stop; accessibility details need operator verification." },
];

export const MOCK_TRIPS: Trip[] = [
  { id: "HB-805", route: "S12", from: "Esplanade", to: "Salt Lake Sector V", departs: "07:30", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 2, vehicleNumber: "DEMO-805" },
  { id: "HB-801", route: "S12", from: "Esplanade", to: "Salt Lake Sector V", departs: "08:30", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 2, vehicleNumber: "WB04A-801" },
  { id: "HB-802", route: "S12", from: "Esplanade", to: "Salt Lake Sector V", departs: "08:48", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 2, vehicleNumber: "WB04A-802" },
  { id: "HB-803", route: "S12", from: "Esplanade", to: "Salt Lake Sector V", departs: "09:00", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "WB04A-803" },
  { id: "HB-804", route: "S12", from: "Esplanade", to: "Salt Lake Sector V", departs: "09:18", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 2, vehicleNumber: "WB04A-804" },
  { id: "HB-806", route: "S12", from: "Esplanade", to: "Salt Lake Sector V", departs: "10:00", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-806" },
  { id: "HB-807", route: "S12", from: "Esplanade", to: "Salt Lake Sector V", departs: "15:30", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 2, vehicleNumber: "DEMO-807" },
  { id: "HB-903", route: "A4", from: "Howrah Station", to: "Airport Gate 3", departs: "07:50", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-903" },
  { id: "HB-901", route: "A4", from: "Howrah Station", to: "Airport Gate 3", departs: "09:35", delayMin: 0, status: "ON_TIME", ramp: false, baysFree: 0, vehicleNumber: "WB19-901" },
  { id: "HB-902", route: "A4", from: "Howrah Station", to: "Airport Gate 3", departs: "10:10", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "WB19-902" },
  { id: "HB-904", route: "A4", from: "Howrah Station", to: "Airport Gate 3", departs: "12:15", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 2, vehicleNumber: "DEMO-904" },
  { id: "HB-905", route: "A4", from: "Howrah Station", to: "Airport Gate 3", departs: "16:30", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-905" },
  { id: "HB-1003", route: "D1", from: "Sealdah", to: "Shyambazar", departs: "07:45", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-1003" },
  { id: "HB-1001", route: "D1", from: "Sealdah", to: "Shyambazar", departs: "09:40", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 2, vehicleNumber: "DEMO-1001" },
  { id: "HB-1002", route: "D1", from: "Sealdah", to: "Shyambazar", departs: "10:15", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-1002" },
  { id: "HB-1004", route: "D1", from: "Sealdah", to: "Shyambazar", departs: "12:00", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 2, vehicleNumber: "DEMO-1004" },
  { id: "HB-1005", route: "D1", from: "Sealdah", to: "Shyambazar", departs: "16:20", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-1005" },
  { id: "HB-1103", route: "D2", from: "Park Street", to: "Victoria Memorial", departs: "08:10", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-1103" },
  { id: "HB-1101", route: "D2", from: "Park Street", to: "Victoria Memorial", departs: "11:10", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 2, vehicleNumber: "DEMO-1101" },
  { id: "HB-1102", route: "D2", from: "Park Street", to: "Victoria Memorial", departs: "11:40", delayMin: 0, status: "ON_TIME", ramp: false, baysFree: 0, vehicleNumber: "DEMO-1102" },
  { id: "HB-1104", route: "D2", from: "Park Street", to: "Victoria Memorial", departs: "13:00", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-1104" },
  { id: "HB-1105", route: "D2", from: "Park Street", to: "Victoria Memorial", departs: "16:40", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 2, vehicleNumber: "DEMO-1105" },
  { id: "HB-1203", route: "D3", from: "Gariahat", to: "Jadavpur 8B", departs: "07:25", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-1203" },
  { id: "HB-1201", route: "D3", from: "Gariahat", to: "Jadavpur 8B", departs: "12:20", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-1201" },
  { id: "HB-1202", route: "D3", from: "Gariahat", to: "Jadavpur 8B", departs: "12:50", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 2, vehicleNumber: "DEMO-1202" },
  { id: "HB-1204", route: "D3", from: "Gariahat", to: "Jadavpur 8B", departs: "10:30", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 2, vehicleNumber: "DEMO-1204" },
  { id: "HB-1205", route: "D3", from: "Gariahat", to: "Jadavpur 8B", departs: "15:50", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-1205" },
  { id: "HB-1303", route: "D4", from: "New Town Action Area I", to: "Airport Gate 3", departs: "07:15", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-1303" },
  { id: "HB-1301", route: "D4", from: "New Town Action Area I", to: "Airport Gate 3", departs: "14:15", delayMin: 0, status: "ON_TIME", ramp: false, baysFree: 0, vehicleNumber: "DEMO-1301" },
  { id: "HB-1302", route: "D4", from: "New Town Action Area I", to: "Airport Gate 3", departs: "14:45", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-1302" },
  { id: "HB-1304", route: "D4", from: "New Town Action Area I", to: "Airport Gate 3", departs: "11:45", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 2, vehicleNumber: "DEMO-1304" },
  { id: "HB-1305", route: "D4", from: "New Town Action Area I", to: "Airport Gate 3", departs: "16:55", delayMin: 0, status: "ON_TIME", ramp: true, baysFree: 1, vehicleNumber: "DEMO-1305" },
];

export const MOCK_ROUTE_OPTIONS = Array.from(
  new Map(MOCK_TRIPS.map(({ from, to }) => [from, { from, to }])).values()
);

const MOCK_STOP_ALIASES: Record<string, string[]> = {
  Esplanade: ["एस्प्लेनेड"],
  Sealdah: ["सियालदह", "सियालदा"],
  "Park Circus": ["पार्क सर्कस"],
  "Howrah Station": ["हावड़ा", "हावड़ा स्टेशन"],
  "Salt Lake Sector V": ["साल्ट लेक", "साल्ट लेक सेक्टर वी"],
  "College Street": ["कॉलेज स्ट्रीट"],
  Tollygunge: ["टॉलीगंज", "टॉलीगंज़"],
  "Airport Gate 3": ["एयरपोर्ट", "एयरपोर्ट गेट 3"],
  "Park Street": ["पार्क स्ट्रीट"],
  Gariahat: ["गरियाहाट"],
  "Jadavpur 8B": ["जादवपुर", "जादवपुर 8बी"],
  "New Town Action Area I": ["न्यू टाउन", "न्यू टाउन एक्शन एरिया वन"],
  "Victoria Memorial": ["विक्टोरिया मेमोरियल"],
  Shyambazar: ["श्यामबाजार", "श्यामबाज़ार"],
};

const MOCK_STOP_HINDI_LABELS: Record<string, string> = {
  Esplanade: "एस्प्लेनेड",
  Sealdah: "सियालदह",
  "Park Circus": "पार्क सर्कस",
  "Howrah Station": "हावड़ा स्टेशन",
  "Salt Lake Sector V": "साल्ट लेक सेक्टर पाँच",
  "College Street": "कॉलेज स्ट्रीट",
  Tollygunge: "टॉलीगंज",
  "Airport Gate 3": "एयरपोर्ट गेट तीन",
  "Park Street": "पार्क स्ट्रीट",
  Gariahat: "गरियाहाट",
  "Jadavpur 8B": "जादवपुर 8बी",
  "New Town Action Area I": "न्यू टाउन एक्शन एरिया एक",
  "Victoria Memorial": "विक्टोरिया मेमोरियल",
  Shyambazar: "श्यामबाज़ार",
};

function getMentionedMockStops(text: string) {
  return MOCK_STOPS
    .map((stop) => {
      const aliases = [stop.name, ...(MOCK_STOP_ALIASES[stop.name] || [])];
      const position = aliases.reduce((first, alias) => {
        const index = text.indexOf(alias.toLowerCase());
        return index >= 0 && (first < 0 || index < first) ? index : first;
      }, -1);
      return { name: stop.name, position };
    })
    .filter((stop) => stop.position >= 0)
    .sort((a, b) => a.position - b.position);
}

function getMockRouteInfo(
  text: string,
  profile: Profile,
  state: MockSessionState
): VoiceIntentResponse | null {
  const asksRouteInfo = /\b(route|routes|line|stop|stops|stoppage|stoppages|via|schedule|times?|timings?|departures?|when|next(?:\s+(?:bus|departure|one))?|wheelchair|ramp|accessible|accessibility|fare|price|cost|how long|travel time|duration|arrival time|how far|what can i ask|about|which bus|what bus|today|tomorrow)\b|मार्ग|रास्ता|स्टॉप|ठहराव|समय|अगली बस|व्हीलचेयर|रैंप|सुगम|दिव्यांग|किराया|कीमत|कितना समय|कब पहुँच|क्या पूछ|आज|कल/u.test(text);
  const asksSchedule = /\b(schedule|times?|timings?|departures?|what time|when|next(?:\s+(?:bus|departure|one))?|first bus|last bus|today|tomorrow)\b|समय|अगली बस|पहली बस|आखिरी बस|आज|कल/u.test(text);
  const asksFullSchedule = /\b(schedule|times|timings?|departures?|all times)\b|समय-सारणी|समय सारणी/u.test(text);
  const asksNext = /\bnext(?:\s+(?:bus|departure|one))?\b|अगली बस/u.test(text);
  const asksTomorrow = /\b(tomorrow|next day)\b|कल/u.test(text);
  const asksToTakeNext = /\b(?:take|get|catch|ride|board)\s+(?:the\s+)?next(?:\s+accessible)?(?:\s+(?:bus|one))?\b|अगली बस लें/u.test(text);
  const isBookingRequest = /\b(?:book|reserve|ticket|booking)\b|बुक|आरक्षित/u.test(text);
  const asksUnavailableMetric = /\b(fare|price|cost|how long|travel time|duration|arrival time|how far)\b|किराया|कीमत|कितना समय|कब पहुँच/u.test(text);
  const routeTrips = [...new Set(MOCK_TRIPS.map((trip) => trip.route))];
  const routeCode = routeTrips.find((route) => new RegExp(`\\b${route}\\b`, "i").test(text));
  const mentionedStops = getMentionedMockStops(text);
  const asksAllRoutes = asksSchedule && (/\b(?:all|every)\b|सभी|सारे|सारी|हर/u.test(text));
  const asksGeneralHelp = /\bwhat can i ask\b|\bwhat can you do\b/i.test(text);
  const hasRouteContext = Boolean(routeCode) || mentionedStops.length > 0 || /\b(routes?|lines?)\b|मार्ग|रास्ता/u.test(text);
  if (isBookingRequest || asksToTakeNext || ((!asksRouteInfo || (!hasRouteContext && !asksSchedule)) && !asksGeneralHelp && !asksUnavailableMetric)) return null;

  const matchingTrips = routeCode
    ? MOCK_TRIPS.filter((trip) => trip.route === routeCode)
    : mentionedStops.length >= 2
      ? MOCK_TRIPS.filter((trip) => trip.from === mentionedStops[0].name && trip.to === mentionedStops[1].name)
      : mentionedStops.length === 1
        ? MOCK_TRIPS.filter((trip) => trip.from === mentionedStops[0].name || trip.to === mentionedStops[0].name)
        : state.routeContext && !asksAllRoutes
          ? MOCK_TRIPS.filter((trip) => trip.from === state.routeContext?.from && trip.to === state.routeContext?.to)
          : [];
  const sortedTrips = [...matchingTrips].sort((a, b) => toMinutes(a.departs) - toMinutes(b.departs));
  const route = sortedTrips[0];
  const hindi = profile.language === "hi";
  const label = (name: string) => hindi ? MOCK_STOP_HINDI_LABELS[name] || name : name;
  const asksFare = /\b(fare|price|cost)\b|किराया|कीमत/u.test(text);
  const asksDuration = /\b(how long|travel time|duration|how far|arrival time)\b|कितना समय|कब पहुँच/u.test(text);
  const routeIsUnambiguous = routeCode !== undefined ||
    mentionedStops.length >= 2 ||
    (mentionedStops.length === 1 && new Set(sortedTrips.map((trip) => trip.route)).size === 1);
  if (route && routeIsUnambiguous) {
    state.routeContext = { from: route.from, to: route.to };
  }

  if (!route) {
    if (mentionedStops.length >= 2) {
      const spokenReply = hindi
        ? `डेमो समय-सारणी में ${label(mentionedStops[0].name)} से ${label(mentionedStops[1].name)} तक कोई सीधा मार्ग सूचीबद्ध नहीं है।`
        : `There is no direct route from ${mentionedStops[0].name} to ${mentionedStops[1].name} in the demo schedule.`;
      return {
        intent: "ROUTE_INFO",
        entities: { from: mentionedStops[0].name, to: mentionedStops[1].name },
        spokenReply,
        uiAction: { type: "NONE" },
        needsConfirmation: false,
      };
    }

    const listedRoutes = [...new Map(MOCK_TRIPS.map((trip) => [trip.route, trip])).values()];
    const informationParts: string[] = [];
    if (asksSchedule && asksNext && !asksFullSchedule) {
      const descriptions = listedRoutes.map((trip) => hindi
        ? `${trip.route}: ${label(trip.from)} से ${label(trip.to)}`
        : `${trip.route}: ${trip.from} to ${trip.to}`
      ).join("; ");
      informationParts.push(hindi
        ? `अगली बस का सही समय बताने के लिए मार्ग नंबर या शुरुआत और मंज़िल बताएं। नमूना मार्ग: ${descriptions}।`
        : `Name a route or both stops for its next departure. Sample routes: ${descriptions}.`);
    } else if (asksSchedule) {
      const schedules = listedRoutes.map((routeTrip) => {
        const times = MOCK_TRIPS
          .filter((trip) => trip.route === routeTrip.route)
          .sort((a, b) => toMinutes(a.departs) - toMinutes(b.departs))
          .map((trip) => trip.departs)
          .join(", ");
        return hindi
          ? `${routeTrip.route} (${label(routeTrip.from)} से ${label(routeTrip.to)}): ${times}`
          : `${routeTrip.route} (${routeTrip.from} to ${routeTrip.to}): ${times}`;
      });
      informationParts.push(hindi
        ? `सभी नमूना मार्गों के सूचीबद्ध प्रस्थान समय: ${schedules.join("; ")}। यह डेमो समय-सारणी है, लाइव सेवा नहीं।`
        : `Listed sample departure times for all routes: ${schedules.join("; ")}. This is a demo timetable, not live service.`);
    }
    if (asksTomorrow && asksSchedule) {
      informationParts.push(hindi
        ? "यह नमूना समय-सारणी रोज़ दोहराई जाती है; इसमें कल के लाइव बदलाव उपलब्ध नहीं हैं।"
        : "This sample timetable repeats daily; live changes for tomorrow are not available.");
    }
    if (asksFare) informationParts.push(hindi
      ? "इस डेमो में वास्तविक किराया राशि उपलब्ध नहीं है। बुकिंग का किराया ऑपरेटर से जाँचें।"
      : "This demo does not contain real fare amounts. Check the fare with the operator.");
    if (asksDuration) informationParts.push(hindi
      ? "इस डेमो में यात्रा की अवधि या लाइव आगमन समय उपलब्ध नहीं है।"
      : "This demo does not include trip durations or live arrival times.");
    if (informationParts.length) {
      return {
        intent: "ROUTE_INFO",
        entities: {},
        spokenReply: informationParts.join(" "),
        uiAction: { type: "NONE" },
        needsConfirmation: false,
      };
    }

    const descriptions = listedRoutes.map((trip) => hindi
      ? `${trip.route}: ${label(trip.from)} से ${label(trip.to)}`
      : `${trip.route}: ${trip.from} to ${trip.to}`
    ).join("; ");
    const spokenReply = hindi
      ? `मैं नमूना मार्ग, स्टॉप, समय और रैंप की जानकारी दे सकता हूँ। मार्ग: ${descriptions}। किसी मार्ग का नाम पूछें।`
      : `I can answer about sample routes, listed stops, times, and ramp availability. Routes include ${descriptions}. Ask about a route or stop.`;
    return { intent: "ROUTE_INFO", entities: {}, spokenReply, uiAction: { type: "NONE" }, needsConfirmation: false };
  }

  const asksStops = /\b(stops?|stoppages?|via|pass(?:es)? through|where does|how many stops?)\b|स्टॉप|ठहराव|कहाँ/u.test(text);
  const asksAccessibility = /\b(wheelchair|ramp|accessible|accessibility|step[- ]free)\b|व्हीलचेयर|रैंप|सुगम|दिव्यांग/u.test(text);
  const asksStopFacilities = /\b(facilit(?:y|ies)|entrance|boarding|tactile|shelter|accessible stop|stop access)\b|सुविधा|प्रवेश|चढ़ने/u.test(text) ||
    (asksAccessibility && mentionedStops.length === 1 && !routeCode);
  const requestedTime = extractVoiceTime(text);
  const suitableTrips = sortedTrips
    .filter((trip) => trip.status !== "FULL" && trip.status !== "CANCELLED")
    .filter((trip) => !(profile.needs.includes("wheelchair") || asksAccessibility) || (trip.ramp && trip.baysFree > 0));
  const parts = [hindi
    ? `नमूना मार्ग ${route.route}: ${label(route.from)} से ${label(route.to)} तक।`
    : `Sample route ${route.route} runs from ${route.from} to ${route.to}.`];

  if (!routeCode && mentionedStops.length === 1 && new Set(sortedTrips.map((trip) => trip.route)).size > 1) {
    const options = [...new Map(sortedTrips.map((trip) => [trip.route, trip])).values()]
      .map((trip) => hindi
        ? `${trip.route}: ${label(trip.from)} से ${label(trip.to)}`
        : `${trip.route}: ${trip.from} to ${trip.to}`);
    const stop = MOCK_STOPS.find((item) => item.name === mentionedStops[0].name);
    const details = asksStopFacilities && stop
      ? (hindi
        ? ` डेमो स्टॉप नोट: ${stop.note} स्टॉप की जानकारी ऑपरेटर से सत्यापित नहीं है।`
        : ` Sample stop note: ${stop.note} Stop details are not operator-verified.`)
      : "";
    return {
      intent: "ROUTE_INFO",
      entities: {},
      spokenReply: hindi
        ? `${label(mentionedStops[0].name)} एक से अधिक नमूना मार्गों पर है: ${options.join("; ")}। सही समय या स्टॉप की जानकारी के लिए मार्ग नंबर या शुरुआत और मंज़िल बताएं।${details}`
        : `${mentionedStops[0].name} appears on more than one sample route: ${options.join("; ")}. Name the route or both your starting stop and destination for exact times or stop information.${details}`,
      uiAction: { type: "NONE" },
      needsConfirmation: false,
    };
  }

  if (asksStops || (!asksSchedule && !asksAccessibility && !asksStopFacilities && !asksFare && !asksDuration)) {
    parts.push(hindi
      ? `इस डेमो में केवल शुरुआती स्टॉप ${label(route.from)} और अंतिम स्टॉप ${label(route.to)} दर्ज हैं। बीच के स्टॉप की सूची उपलब्ध नहीं है।`
      : `The demo records ${route.from} as the starting stop and ${route.to} as the destination. Intermediate stops are not configured, so I cannot provide a complete stop-by-stop list.`);
  }
  if (asksSchedule && !asksDuration) {
    if (asksFullSchedule || !asksNext) {
      parts.push(hindi
        ? `सूचीबद्ध प्रस्थान समय: ${sortedTrips.map((trip) => trip.departs).join(", ")}।`
        : `Listed departure times: ${sortedTrips.map((trip) => trip.departs).join(", ")}.`);
    }
    if (asksNext) {
      const nextToday = suitableTrips.find((trip) => toMinutes(trip.departs) >= toMinutes(getKolkataTime()));
      const next = nextToday || suitableTrips[0];
      parts.push(nextToday
        ? (hindi ? `आज की अगली सूचीबद्ध नमूना बस ${nextToday.departs} बजे है।` : `The next listed sample departure today is ${nextToday.departs}.`)
        : next
          ? (hindi
            ? `अगली सूचीबद्ध नमूना बस कल ${next.departs} बजे है; यह समय-सारणी रोज़ दोहराई जाती है।`
            : `The next listed sample departure is tomorrow at ${next.departs}; this sample timetable repeats daily.`)
          : (hindi ? "इस मार्ग पर कोई उपलब्ध सुगम नमूना बस सूचीबद्ध नहीं है।" : "No available accessible sample departures are listed for this route."));
    }
    if (asksTomorrow) {
      parts.push(hindi
        ? "यह नमूना समय-सारणी रोज़ दोहराई जाती है; इसमें कल के लाइव बदलाव उपलब्ध नहीं हैं।"
        : "This sample timetable repeats daily; live changes for tomorrow are not available.");
    }
  }
  if (asksAccessibility) {
    const available = sortedTrips.filter((trip) => trip.ramp && trip.baysFree > 0);
    const unavailable = sortedTrips.filter((trip) => !trip.ramp || trip.baysFree < 1);
    const selected = requestedTime ? sortedTrips.find((trip) => trip.departs === requestedTime) : undefined;
    parts.push(selected
      ? (hindi
        ? `${requestedTime} बजे की नमूना बस में ${selected.ramp && selected.baysFree > 0 ? "रैंप और खाली व्हीलचेयर जगह उपलब्ध है" : "रैंप या खाली व्हीलचेयर जगह उपलब्ध नहीं है"}।`
        : `The ${requestedTime} sample departure ${selected.ramp && selected.baysFree > 0 ? "has a listed ramp and an available wheelchair bay" : "does not have both a listed ramp and a free wheelchair bay"}.`)
      : (hindi
        ? `${available.length} में से ${sortedTrips.length} सूचीबद्ध प्रस्थान में रैंप और खाली जगह दर्ज है${unavailable.length ? `; ${unavailable.map((trip) => trip.departs).join(", ")} पर यह उपलब्ध नहीं है` : ""}।`
        : `${available.length} of ${sortedTrips.length} listed departures show a ramp and free bay${unavailable.length ? `; they are not listed at ${unavailable.map((trip) => trip.departs).join(", ")}` : ""}.`));
  }
  if (asksStopFacilities && mentionedStops.length === 1) {
    const stop = MOCK_STOPS.find((item) => item.name === mentionedStops[0].name);
    if (stop) {
      parts.push(hindi
        ? `डेमो स्टॉप नोट: ${stop.note} स्टॉप की जानकारी ऑपरेटर से सत्यापित नहीं है।`
        : `Sample stop note: ${stop.note} Stop details are not operator-verified.`);
    }
  }
  if (asksFare) {
    parts.push(profile.disabilityFareEligible === true
      ? (hindi
        ? "आपकी डेमो प्रोफ़ाइल में दिव्यांग यात्री के लिए शून्य किराया दिखाया गया है। यह वास्तविक ऑपरेटर किराया नहीं है।"
        : "Your demo profile shows zero fare for disability eligibility. This is not an operator-verified fare.")
      : (hindi
        ? "इस डेमो में वास्तविक किराया राशि उपलब्ध नहीं है। ऑपरेटर से किराया जाँचें।"
        : "This demo does not contain real fare amounts. Check the fare with the operator."));
  }
  if (asksDuration) {
    parts.push(hindi
      ? "इस डेमो में यात्रा की अवधि या लाइव आगमन समय उपलब्ध नहीं है।"
      : "This demo does not include trip durations or live arrival times.");
  }
  parts.push(hindi
    ? "समय और सुगम्यता की जानकारी केवल डेमो डेटा है, लाइव सेवा नहीं।"
    : "Times and accessibility details are sample data, not live service information.");

  return {
    intent: "ROUTE_INFO",
    entities: { from: route.from, to: route.to },
    spokenReply: parts.join(" "),
    uiAction: { type: "NONE" },
    needsConfirmation: false,
  };
}

function timeForNextSampleTrip(from: string, to: string): string {
  return MOCK_TRIPS
    .filter((trip) => trip.from === from && trip.to === to)
    .sort((a, b) => toMinutes(a.departs) - toMinutes(b.departs))[0]?.departs || '08:30';
}

// Helper to calculate minutes offset
function formatTime(offsetMin = 0): string {
  const target = (toMinutes(getKolkataTime()) + offsetMin + 24 * 60) % (24 * 60);
  const hh = String(Math.floor(target / 60)).padStart(2, "0");
  const mm = String(target % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

// In-memory mock state for interactive demo
interface MockSessionState {
  step: "IDLE" | "AWAITING_TIME" | "AWAITING_CONFIRM";
  from: string;
  to: string;
  routeContext: { from: string; to: string } | null;
  time: string;
  travelDate: string;
  selectedTrip: Trip | null;
  activeBooking: Booking | null;
}

const mockSessions = new Map<string, MockSessionState>();

function getSessionState(sessionId: string): MockSessionState {
  if (!mockSessions.has(sessionId)) {
    mockSessions.set(sessionId, {
      step: "IDLE",
      from: "Esplanade",
      to: "Salt Lake Sector V",
      routeContext: null,
      time: getKolkataTime(),
      travelDate: getKolkataToday(),
      selectedTrip: null,
      activeBooking: null,
    });
  }
  return mockSessions.get(sessionId)!;
}

function extractVoiceTime(text: string): string | undefined {
  const meridiem = text.match(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b/i);
  const clock = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  const atTime = text.match(/\b(?:at|around|by)\s+([01]?\d|2[0-3])(?::([0-5]\d))?\b/i);
  const spoken = text.match(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(?:baje|o'clock)\b/i);
  const match = meridiem || clock || atTime || spoken;
  if (!match) return undefined;
  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  const suffix = meridiem ? meridiem[3].toLowerCase() : '';
  if (suffix === 'pm' && hour < 12) hour += 12;
  if (suffix === 'am' && hour === 12) hour = 0;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

let activeMockBooking: Booking | null = null;

// Socket listener registry
type EventCallbacks = {
  onBookingUpdated?: (booking: Booking) => void;
  onBusPosition?: (pos: BusPosition) => void;
  onBusDelay?: (delay: BusDelay) => void;
  onSosRaised?: (sos: SosRaised) => void;
};

const listeners = new Set<EventCallbacks>();

// Emit mock events for simulation
function broadcastBookingUpdate(booking: Booking) {
  activeMockBooking = booking;
  for (const l of listeners) {
    l.onBookingUpdated?.(booking);
  }
}

// Periodic simulator for bus movement when a booking is active
let simInterval: number | null = null;
let currentStopsAway = 3;
let currentEta = 6;

function startMockBusSimulation(tripId: string) {
  if (simInterval) clearInterval(simInterval);
  currentStopsAway = 3;
  currentEta = 6;

  simInterval = window.setInterval(() => {
    if (currentStopsAway > 1) {
      currentStopsAway -= 1;
      currentEta = Math.max(1, currentEta - 2);
    } else if (currentStopsAway === 1 && currentEta > 1) {
      currentEta -= 1;
    } else if (currentStopsAway === 1 && currentEta <= 1) {
      currentStopsAway = 0;
      currentEta = 0;
      if (activeMockBooking && activeMockBooking.status === "AT_STOP") {
        const updated: Booking = {
          ...activeMockBooking,
          status: "BUS_HERE",
          message: "Demo bus reached the boarding stop. No crew notification was sent.",
        };
        broadcastBookingUpdate(updated);
      }
    }

    const pos: BusPosition = {
      tripId,
      lat: 22.5657 + (3 - currentStopsAway) * 0.003,
      lng: 88.3433 + (3 - currentStopsAway) * 0.003,
      stopsAway: currentStopsAway,
      etaMin: currentEta,
    };

    for (const l of listeners) {
      l.onBusPosition?.(pos);
    }
  }, 10000);
}

// API Client implementation
export const apiClient = {
  async getStops(): Promise<Stop[]> {
    if (IS_REAL_BACKEND) {
      try {
        const res = await fetch(`${VITE_API_URL}/api/stops`);
        if (!res.ok) throw new Error("Failed to fetch stops");
        setFallbackActive(false);
        return await res.json();
      } catch (err) {
        if (!ALLOW_DEMO_FALLBACK) {
          reportBackendRequestError("GET /api/stops");
          return [];
        }
        warnMockFallback("GET /api/stops", err);
      }
    } else {
      if (!ALLOW_DEMO_FALLBACK) return [];
      warnMockFallback("GET /api/stops");
    }
    return MOCK_STOPS;
  },

  async searchTrips(
    from = "Esplanade",
    to = "Salt Lake Sector V",
    time = getKolkataTime(),
    needs: Need[] = [],
    travelDate = getKolkataToday()
  ): Promise<TripsSearchResult> {
    if (IS_REAL_BACKEND) {
      try {
        const needsQuery = needs.join(",");
        const res = await fetch(
          `${VITE_API_URL}/api/trips/search?from=${encodeURIComponent(
            from
          )}&to=${encodeURIComponent(to)}&time=${encodeURIComponent(
            time
          )}&needs=${encodeURIComponent(needsQuery)}`
          + `&travelDate=${encodeURIComponent(travelDate)}`
        );
        if (!res.ok) throw await apiResponseError(res, "Search failed");
        setFallbackActive(false);
        return await res.json();
      } catch (err) {
        if (err instanceof ApiResponseError && err.status < 500) throw err;
        fallbackOrThrow("GET /api/trips/search", err, "Live transit data is unavailable. No bus options have been confirmed.");
      }
    } else {
      fallbackOrThrow("GET /api/trips/search", undefined, "Live transit data is unavailable. No bus options have been confirmed.");
    }

    const routeTrips = MOCK_TRIPS.filter((trip) => trip.from === from && trip.to === to);
    const isToday = travelDate === getKolkataToday();
    const currentMinutes = toMinutes(getKolkataTime());
    const usable = routeTrips.filter((trip) => trip.status !== "FULL" && trip.status !== "CANCELLED")
      .filter((trip) => !needs.includes("wheelchair") || (trip.ramp && trip.baysFree > 0));
    const bookable = usable.filter((trip) => !isToday || toMinutes(trip.departs) >= currentMinutes);
    const target = toMinutes(time);
    const nearby = bookable.filter((trip) => Math.abs(toMinutes(trip.departs) - target) <= 180);
    const exact = nearby.find((trip) => trip.departs === time) || null;
    const earlier = nearby.filter((trip) => toMinutes(trip.departs) < target).at(-1) || null;
    const later = nearby.find((trip) => toMinutes(trip.departs) > target) || null;
    const first = usable[0];
    const last = usable.at(-1);
    let reason = exact
      ? `${time} is available.`
      : `Closest buses for ${from} to ${to}, within three hours of the requested time.`;
    if (isToday && usable.length && !bookable.length) {
      reason = `This sample service runs from ${first?.departs} to ${last?.departs}. No more buses are listed today.`;
    } else if (!nearby.length && first && target < toMinutes(first.departs)) {
      reason = `This sample service runs from ${first.departs} to ${last?.departs}. The first bus is ${first.departs}; no bus is available within three hours of ${time}.`;
    } else if (last && target > toMinutes(last.departs)) {
      reason = `This sample service runs from ${first?.departs} to ${last.departs}. No later departure is listed for this date.`;
    }
    if (!usable.length) {
      reason = routeTrips.some((trip) => trip.departs === time)
        ? `${time} is full or does not meet the accessibility requirements.`
        : "No listed departures meet the selected accessibility needs.";
    }
    return { exact, earlier, later, trips: nearby, available: bookable, reason };
  },

  async sendVoiceIntent(
    transcript: string,
    sessionId: string,
    profile: Profile
  ): Promise<VoiceIntentResponse> {
    if (IS_REAL_BACKEND) {
      try {
        const res = await fetch(`${VITE_API_URL}/api/voice/intent`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transcript, sessionId, profile }),
        });
        if (!res.ok) throw await apiResponseError(res, "Voice intent failed");
        setFallbackActive(false);
        return await res.json();
      } catch (err) {
        if (err instanceof ApiResponseError && err.status < 500) throw err;
        fallbackOrThrow("POST /api/voice/intent", err, "Live journey assistance is unavailable. No booking was made.");
      }
    } else {
      fallbackOrThrow("POST /api/voice/intent", undefined, "Live journey assistance is unavailable. No booking was made.");
    }

    const clean = transcript.toLowerCase().trim();
    const state = getSessionState(sessionId);

    // Emergency / SOS
    if (/\b(sos|emergency|send help)\b|आपातकाल|बचाओ|मदद\s+(?:भेजें|भेजो|बुलाएँ|बुलाओ)/iu.test(clean)) {
      state.selectedTrip = null;
      state.step = "IDLE";
      return {
        intent: "SOS",
        entities: {},
        spokenReply:
          profile.language === "hi"
            ? "एसओएस पुष्टि खोल दी गई है। डेमो चेतावनी भेजने के लिए स्क्रीन पर पुष्टि करें। यह आपातकालीन सेवाओं से संपर्क नहीं करता।"
            : "SOS confirmation opened. Confirm on screen to send a demo alert. This does not contact emergency services.",
        uiAction: { type: "SOS" },
        needsConfirmation: false,
      };
    }

    if (/\b(joke|funny|make me laugh)\b|चुटकुल|मज़ाक|मजाक/iu.test(clean) && state.step !== "AWAITING_CONFIRM") {
      return {
        intent: "HELP",
        entities: {},
        spokenReply: profile.language === "hi"
          ? "बस कैलेंडर क्यों लाई? ताकि हर स्टॉप पर समय से पहुँच सके!"
          : "Why did the bus bring a calendar? It wanted to make every stop on time.",
        uiAction: { type: "NONE" },
        needsConfirmation: false,
      };
    }

    // Cancel
    if (clean.includes("cancel") || clean.includes("रद्द")) {
      const hadPendingTrip = state.step === "AWAITING_CONFIRM" && Boolean(state.selectedTrip);
      state.selectedTrip = null;
      state.step = "IDLE";
      return {
        intent: "CANCEL",
        entities: {},
        spokenReply:
          hadPendingTrip
            ? profile.language === "hi" ? "ठीक है, बुकिंग नहीं की गई।" : "Okay, no booking was made."
            : profile.language === "hi"
              ? "कोई पुष्टि की प्रतीक्षा कर रही बुकिंग नहीं है। मौजूदा टिकट नहीं बदला है; उसे रद्द करने के लिए टिकट के नियंत्रण इस्तेमाल करें।"
              : "There is no unconfirmed trip. I have not changed an existing ticket; use the ticket controls to cancel one.",
        uiAction: { type: "NONE" },
        needsConfirmation: false,
      };
    }

    if (state.step === "AWAITING_CONFIRM" && (/^(?:no|nope|nah|nahi|nahin|नहीं|नही)(?:[\s,.!?]+(?:please|thanks|thank you|धन्यवाद|शुक्रिया))?[\s,.!?]*$|\b(?:don't book|do not book|not now|stop|mat\s+book(?:\s+(?:karo|karna))?|book\s+mat(?:\s+(?:karo|karna))?)\b|(?:मत\s+बुक(?:\s+करें|\s+करो)?|बुक\s+मत(?:\s+करें|\s+करो)?|बुक\s+नहीं\s+करना)/iu.test(clean))) {
      state.selectedTrip = null;
      state.step = "IDLE";
      return {
        intent: "CANCEL",
        entities: {},
        spokenReply: profile.language === "hi" ? "ठीक है, बुकिंग नहीं की गई।" : "Okay, I did not book that trip.",
        uiAction: { type: "NONE" },
        needsConfirmation: false,
      };
    }

    // Track bus
    if (clean.includes("track") || clean.includes("where is") || clean.includes("कहाँ है")) {
      return {
        intent: "TRACK_BUS",
        entities: {},
        spokenReply:
          profile.language === "hi"
            ? "आपकी बस की स्थिति डेमो स्क्रीन पर दिखाई जाएगी। स्थान और समय नमूना डेटा हो सकते हैं।"
            : "I opened the bus status screen. Its sample location and arrival time may be simulated.",
        uiAction: { type: "SHOW_TRACKING" },
        needsConfirmation: false,
      };
    }

    const routeInfo = getMockRouteInfo(clean, profile, state);
    if (routeInfo) return routeInfo;

    // Take next
    if (clean.includes("next") || clean.includes("अगली")) {
      return {
        intent: "TAKE_NEXT",
        entities: { preference: "later" },
        spokenReply:
          profile.language === "hi"
            ? "आपकी बुकिंग में कोई बदलाव नहीं किया है। अगली सूचीबद्ध बस देखने के लिए मार्ग का नाम बताएं।"
            : "I have not changed your booking. Name the route to check its next listed bus.",
        uiAction: { type: "NONE" },
        needsConfirmation: false,
      };
    }

    // Confirm booking
    if (
      state.step === "AWAITING_CONFIRM" &&
      /^(?:yes|yeah|yep|sure|okay|ok|confirm(?: it| booking)?|book (?:it|this|that)|please book (?:it|this|that)|haan|ha|हाँ|हां|पक्का|जी(?:\s+(?:हाँ|हां))?|ठीक(?:\s+है)?|theek hai|bilkul)(?:[\s,.!?]+(?:please|thanks|thank you|जी|ji|धन्यवाद))?[\s,.!?]*$/iu.test(clean)
    ) {
      if (!state.selectedTrip) {
        return {
          intent: "SEARCH_TRIP",
          entities: { from: state.from, to: state.to, time: state.time },
          spokenReply: profile.language === "hi"
            ? "इस समय के लिए कोई बस नहीं मिली। कृपया सूची में उपलब्ध बस चुनें या दूसरा समय खोजें।"
            : "No exact bus is available for that time. Choose one of the listed buses or search another time.",
          uiAction: { type: "SHOW_TRIPS", trips: await apiClient.searchTrips(state.from, state.to, state.time, profile.needs, state.travelDate) },
          needsConfirmation: false,
        };
      }
      const booking: Booking = {
        id: `bk-${Date.now().toString(36)}`,
        tripId: state.selectedTrip?.id || "HB-801",
        from: state.from,
        to: state.to,
        departs: state.selectedTrip?.departs || state.time,
        status: "CONFIRMED",
        profile,
        route: state.selectedTrip?.route || "S12",
        travelDate: state.travelDate,
        vehicleNumber: state.selectedTrip?.vehicleNumber,
        bayLabel: profile.needs.includes("wheelchair") ? "Accessible bay listed in demo schedule" : "No wheelchair bay requested",
        ...getFareQuote(profile),
        message: "Saved on this device; this demo did not notify bus crew.",
      };
      state.activeBooking = booking;
      state.step = "IDLE";
      broadcastBookingUpdate(booking);
      startMockBusSimulation(booking.tripId);

      return {
        intent: "CONFIRM",
        entities: {},
        spokenReply:
          profile.language === "hi"
            ? `डेमो बुकिंग ${booking.route} पर ${booking.travelDate === getKolkataToday() ? 'आज' : 'कल'} ${booking.departs} बजे के लिए सेव हुई। ${profile.disabilityFareEligible === true ? 'कुल किराया शून्य रुपये है। ' : ''}बस कर्मचारियों को सूचित नहीं किया गया। यह वास्तविक बस टिकट नहीं है।`
            : `Demo booking saved for route ${booking.route}, ${booking.travelDate === getKolkataToday() ? 'today' : 'tomorrow'} at ${booking.departs}. ${profile.disabilityFareEligible === true ? 'The total fare is zero rupees. ' : ''}Bus crew was not notified. This is a demo only; no real ticket was reserved.`,
        uiAction: { type: "BOOKED", booking },
        needsConfirmation: false,
      };
    }

    // Resolve both stops from the caller's phrase instead of treating the origin as a destination.
    const mentionedStops = getMentionedMockStops(clean);
    const routePairs = MOCK_ROUTE_OPTIONS;
    if (mentionedStops.length >= 2) {
      state.from = mentionedStops[0].name;
      state.to = mentionedStops[1].name;
    } else if (mentionedStops.length === 1) {
      const mentioned = mentionedStops[0].name;
      const route = routePairs.find((pair) => pair.from === mentioned || pair.to === mentioned);
      if (route) {
        const beforeStop = clean.slice(0, mentionedStops[0].position).trim();
        const spokenAsDestination = /\b(to|toward|towards)\s*$|\bजाना\s+है\s*$/i.test(beforeStop);
        state.from = route.from;
        state.to = spokenAsDestination && route.from !== mentioned ? mentioned : route.to;
      } else {
        state.to = mentioned;
      }
    }
    if (mentionedStops.length) {
      state.routeContext = { from: state.from, to: state.to };
    }

    // Check if time is mentioned
    const recognizedTime = extractVoiceTime(clean);
    if (recognizedTime) {
      state.time = recognizedTime;
      state.travelDate = getKolkataDateForTime(state.time);
    } else if (clean.includes("next") && mentionedStops.length) {
      const routeTrips = MOCK_TRIPS
        .filter((trip) => trip.from === state.from && trip.to === state.to)
        .sort((a, b) => toMinutes(a.departs) - toMinutes(b.departs));
      const routeTrip = routeTrips.find((trip) => toMinutes(trip.departs) >= toMinutes(getKolkataTime()))
        || routeTrips[0];
      if (routeTrip) {
        state.time = routeTrip.departs;
        state.travelDate = getKolkataDateForTime(routeTrip.departs);
      }
    } else if (mentionedStops.length >= 2 && state.step !== "AWAITING_TIME") {
      state.step = "AWAITING_TIME";
      return {
        intent: "SEARCH_TRIP",
        entities: { from: state.from, to: state.to },
        spokenReply: profile.language === "hi" ? "आप किस समय निकलना चाहते हैं?" : "What time would you like to leave?",
        uiAction: { type: "NONE" },
        needsConfirmation: false,
      };
    }

    // If destination is known, show trips
    if (mentionedStops.length || state.step === "AWAITING_TIME" || clean.includes("go") || clean.includes("trip") || clean.includes("bus")) {
      const tripsRes = await apiClient.searchTrips(state.from, state.to, state.time, profile.needs, state.travelDate);
      state.selectedTrip = tripsRes.exact;
      state.step = "AWAITING_CONFIRM";

      const fareSummary = profile.disabilityFareEligible === true
        ? profile.language === "hi" ? " दिव्यांग यात्री के लिए कुल किराया शून्य रुपये है।" : " The total disability fare is zero rupees."
        : "";
      const departureDay = state.travelDate === getKolkataToday()
        ? profile.language === "hi" ? "आज" : "today"
        : profile.language === "hi" ? "कल" : "tomorrow";
      const spoken =
        profile.language === "hi"
          ? tripsRes.exact ? `डेमो मार्ग ${tripsRes.exact.route} की बस ${departureDay} ${tripsRes.exact.departs} बजे सूचीबद्ध है। यह वास्तविक टिकट नहीं है।${fareSummary} क्या आप डेमो बुकिंग करना चाहते हैं?` : `इस नमूना समय-सारणी में बस नहीं मिली। ${tripsRes.reason}`
          : tripsRes.exact ? `Demo route ${tripsRes.exact.route} is listed ${departureDay} at ${tripsRes.exact.departs}. This is not a real reservation.${fareSummary} Would you like to save a demo booking?` : `No bus was found in this sample schedule. ${tripsRes.reason}`;

      return {
        intent: "SEARCH_TRIP",
        entities: { from: state.from, to: state.to, time: state.time, travelDate: state.travelDate },
        spokenReply: spoken,
        uiAction: { type: "SHOW_TRIPS", trips: tripsRes },
        needsConfirmation: true,
      };
    }

    // Default intro / help
    return {
      intent: "HELP",
      entities: {},
      spokenReply:
        profile.language === "hi"
          ? "नमस्ते, मैं हे बस हूँ। आप कहाँ जाना चाहते हैं?"
          : "Hi, I'm Hey Buss. Where would you like to go?",
      uiAction: { type: "NONE" },
      needsConfirmation: false,
    };
  },

  async createBooking(
    tripId: string,
    from: string,
    to: string,
    profile: Profile,
    travelDate = getKolkataToday()
  ): Promise<Booking> {
    if (IS_REAL_BACKEND) {
      try {
        const res = await fetch(`${VITE_API_URL}/api/bookings`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tripId, from, to, travelDate, profile }),
        });
        if (!res.ok) throw await apiResponseError(res, "Booking failed");
        setFallbackActive(false);
        const booking = await res.json() as Booking;
        return { ...booking, travelDate: booking.travelDate || travelDate };
      } catch (err) {
        fallbackOrThrow("POST /api/bookings", err, "The live booking service is unavailable. No reservation was made.");
      }
    } else {
      fallbackOrThrow("POST /api/bookings", undefined, "The live booking service is unavailable. No reservation was made.");
    }

    const trip = MOCK_TRIPS.find((item) => item.id === tripId);
    const booking: Booking = {
      id: `bk-${Date.now().toString(36)}`,
      tripId,
      from,
      to,
      departs: trip?.departs || timeForNextSampleTrip(from, to),
      status: "CONFIRMED",
      profile,
      route: trip?.route,
      travelDate,
      vehicleNumber: trip?.vehicleNumber || "Not assigned in demo",
      bayLabel: profile.needs.includes("wheelchair")
        ? "Accessible ramp bay reserved (demo; bay number is not assigned)"
        : "No wheelchair bay requested",
      ...getFareQuote(profile),
      message: "Assistance instructions are saved to this demo ticket; the bus crew was not notified.",
    };

    activeMockBooking = booking;
    broadcastBookingUpdate(booking);
    startMockBusSimulation(tripId);
    return booking;
  },

  async sendBookingEvent(
    booking: Booking,
    type: "AT_STOP" | "BUS_HERE" | "ASSISTING" | "TAKE_NEXT"
  ): Promise<Booking> {
    const id = booking.id;
    if (IS_REAL_BACKEND) {
      try {
        const res = await fetch(`${VITE_API_URL}/api/bookings/${id}/event`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type }),
        });
        if (!res.ok) throw await apiResponseError(res, "Booking event failed");
        setFallbackActive(false);
        return await res.json();
      } catch (err) {
        fallbackOrThrow(`POST /api/bookings/${id}/event`, err, "The journey update was not confirmed by a live service.");
      }
    } else {
      fallbackOrThrow(`POST /api/bookings/${id}/event`, undefined, "The journey update was not confirmed by a live service.");
    }

    if (!activeMockBooking || activeMockBooking.id !== id) activeMockBooking = { ...booking };

    if (type === "AT_STOP") {
      activeMockBooking.status = "AT_STOP";
      activeMockBooking.message = "Passenger is at the designated stop boarding bay.";
    } else if (type === "BUS_HERE") {
      activeMockBooking.status = "BUS_HERE";
      activeMockBooking.message = "Demo bus arrival status saved. Bus crew was not notified.";
    } else if (type === "ASSISTING") {
      activeMockBooking.status = "ASSISTING";
      activeMockBooking.message = "Assistance status saved in the demo. Bus crew was not notified.";
    } else if (type === "TAKE_NEXT") {
      activeMockBooking.status = "REASSIGNED";
      activeMockBooking.departs = formatTime(25);
      activeMockBooking.message = "The demo booking was moved to a sample later departure.";
    }

    broadcastBookingUpdate(activeMockBooking);
    return activeMockBooking;
  },

  async undoBooking(id: string, booking: Booking): Promise<Booking> {
    if (IS_REAL_BACKEND) {
      try {
        const res = await fetch(`${VITE_API_URL}/api/bookings/${id}/undo`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });
        if (!res.ok) throw await apiResponseError(res, "Undo failed");
        setFallbackActive(false);
        return await res.json();
      } catch (err) {
        fallbackOrThrow(`POST /api/bookings/${id}/undo`, err, "The live booking service did not confirm cancellation.");
      }
    } else {
      fallbackOrThrow(`POST /api/bookings/${id}/undo`, undefined, "The live booking service did not confirm cancellation.");
    }

    if (!activeMockBooking || activeMockBooking.id !== id) activeMockBooking = { ...booking };

    activeMockBooking.status = "CANCELLED";
    activeMockBooking.message = "Booking cancelled in the local demo.";
    if (simInterval) clearInterval(simInterval);
    broadcastBookingUpdate(activeMockBooking);
    return activeMockBooking;
  },

  async sendSos(
    bookingId: string | undefined,
    lat: number | null,
    lng: number | null,
    profile: Profile
  ): Promise<{ ok: boolean; mocked: boolean; locationAvailable: boolean }> {
    if (IS_REAL_BACKEND) {
      try {
        const res = await fetch(`${VITE_API_URL}/api/sos`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookingId, name: profile.name, howToHelp: profile.howToHelp, lat, lng }),
        });
        if (!res.ok) throw await apiResponseError(res, "SOS alert could not be sent");
        setFallbackActive(false);
        const result = await res.json() as { ok: boolean; mocked?: boolean; locationAvailable?: boolean };
        return { ...result, mocked: result.mocked === true, locationAvailable: result.locationAvailable ?? lat !== null };
      } catch (err) {
        reportBackendRequestError("POST /api/sos");
        console.error("[Hey Buss] SOS request failed. No backend alert was confirmed.", err);
        throw err;
      }
    }

    fallbackOrThrow("POST /api/sos", undefined, "No alert provider is configured. No alert was sent. Call emergency services directly if you are in danger.");

    const sosPayload: SosRaised = {
      bookingId,
      name: activeMockBooking?.profile.name || profile.name,
      lat,
      lng,
      howToHelp: activeMockBooking?.profile.howToHelp || profile.howToHelp,
    };

    for (const l of listeners) {
      l.onSosRaised?.(sosPayload);
    }

    return { ok: true, mocked: true, locationAvailable: lat !== null && lng !== null };
  },

  subscribeEvents(cbs: EventCallbacks): () => void {
    listeners.add(cbs);

    let socket: Socket | null = null;
    if (IS_REAL_BACKEND) {
      try {
        socket = io(VITE_API_URL, {
          transports: ["websocket", "polling"],
        });

        socket.on("booking:updated", (b: Booking) => cbs.onBookingUpdated?.(b));
        socket.on("bus:position", (p: BusPosition) => cbs.onBusPosition?.(p));
        socket.on("bus:delay", (d: BusDelay) => cbs.onBusDelay?.(d));
        socket.on("sos:raised", (s: SosRaised) => cbs.onSosRaised?.(s));
      } catch (e) {
        console.warn("Socket connection failed, mock events active:", e);
      }
    }

    return () => {
      listeners.delete(cbs);
      if (socket) {
        socket.disconnect();
      }
    };
  },
};
