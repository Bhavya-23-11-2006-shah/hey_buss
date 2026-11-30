# Hey Buss provider and data-source matrix

Status for this repository branch. “Required source” names the kind of operator integration needed; it does not mean one is configured.

| Data or action | Required source of truth | Current implementation | Production status |
|---|---|---|---|
| Stops, routes, schedules, service calendars | Authorized operator GTFS Schedule feed or documented operator API | Hard-coded Kolkata fixtures | Disabled |
| Live positions, delays, cancellations, service alerts | Authorized operator GTFS-Realtime feed or AVL API, with timestamps and freshness rules | Simulated locations and sample delay events | Disabled |
| Ramp, low-floor access, wheelchair-bay inventory | Operator-maintained vehicle/trip accessibility and capacity system | Fixture booleans and an in-memory counter | Disabled |
| Reservation, cancellation, reassignment, capacity | Operator booking API with idempotency and atomic inventory updates | In-memory `Map`; no operator transaction | Disabled |
| Fare, concession, payment, refund | Operator fare/payment contract, funding/settlement rules, and verified ticket format | A passenger-selected disability-fare preference quotes ₹0 in sample bookings; no operator settlement exists | Production fare settlement disabled |
| QR boarding validation | Operator-issued or operator-verifiable ticketing system | Local QR containing a Hey Buss identifier | Not valid for boarding |
| Passenger assistance to staff | Authenticated operator dispatch/staff system with delivery acknowledgement | Local state only; no crew notification | Disabled |
| SOS / emergency workflow | Named, staffed alert destination with acknowledgement, retries, escalation, and operational agreement | Mock adapter; does not contact staff or responders | Disabled |
| Passenger profile and trip history | Authenticated account system and durable store, with retention and access policy | Browser storage plus in-memory backend bookings | Local-only; no cross-device guarantee |
| Realtime booking updates | Authenticated per-booking channel with ownership checks | Previous code broadcast booking profile data globally; this branch disables that broadcast | Disabled pending private channels |
| Health and operational readiness | Separate process, database, feed-freshness, booking, and dispatch health checks | `/health` reports process health and provider mode | Web process only; not service readiness |

## Provider decisions still needed

- Transit operator(s), authorized contact, published feed/API URLs, licenses, and staging access.
- Whether schedules and stop data come from GTFS Schedule or a vendor-specific API; GTFS-Realtime/AVL availability and freshness threshold.
- Operator booking/capacity API, reservation rules, fare policy, QR verification, and cancellation contract.
- Product rule: a passenger requesting the disability fare sees a ₹0 total, including app/convenience fees. Agree operator funding/settlement and eligibility rules before live bookings; companion eligibility remains a separate policy.
- Staff notification and emergency escalation destinations, including on-call ownership and delivery acknowledgement.
- Authentication, persistent database, data-retention period, backup/recovery, and monitoring owners.

Do not replace an unavailable provider with estimated headways or sample IDs in a production booking flow. The [community-generated Calcutta Transport dataset](https://github.com/arkodeepg/calcutta-transport) documents estimated bus frequencies; it may support exploratory mapping after license review, but it is not an operator availability or reservation source.
