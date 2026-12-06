// East Bay ride missions for Ran When Parked.

import { mulberry32, nextRange } from "../core/rng";
import type { RouteId, RouteSegment, RouteSpec } from "../contract";

export const ROUTES: RouteSpec[] = [
  {
    id: "telegraph-coffee",
    name: "Telegraph Coffee Run",
    subtitle: "Oakland → Berkeley • morning",
    lengthM: 1600,
    rewardCash: 55,
    rewardRep: 15,
    repRequired: 0,
    difficulty: "chill",
    hasCoffeeCup: true,
    timeOfDay: "morning",
    description:
      "Grab a cortado on Telegraph and get it to the crew at the shop while it's still hot. Two stoplights — a perfect idle test. Watch the potholes.",
    segments: [
      { startM: 0, endM: 220, gradePct: 0, potholeDensity: 0.15, landmark: "Fox Theater" },
      { startM: 220, endM: 520, gradePct: 1.5, potholeDensity: 0.35, hasStoplight: true, landmark: "Telegraph & 27th" },
      { startM: 520, endM: 860, gradePct: 2, potholeDensity: 0.25, landmark: "Temescal murals" },
      { startM: 860, endM: 1180, gradePct: 0.5, potholeDensity: 0.4, hasStoplight: true, landmark: "Telegraph & Alcatraz" },
      { startM: 1180, endM: 1600, gradePct: 1, potholeDensity: 0.2, landmark: "Coffee shop on Telegraph" },
    ],
  },
  {
    id: "lake-merritt-cruise",
    name: "Lake Merritt Cruise",
    subtitle: "Lakeshore loop • golden hour",
    lengthM: 2000,
    rewardCash: 70,
    rewardRep: 25,
    repRequired: 10,
    difficulty: "chill",
    timeOfDay: "golden",
    description:
      "Rolling lakeside loop past the pergola and the geese. Easy hills, long open stretches — find out how your bike pulls at cruising speed.",
    segments: [
      { startM: 0, endM: 300, gradePct: 0, potholeDensity: 0.1, landmark: "Grand Lake Theatre" },
      { startM: 300, endM: 650, gradePct: 3, potholeDensity: 0.15, landmark: "Pergola" },
      { startM: 650, endM: 950, gradePct: -2.5, potholeDensity: 0.1, hasStoplight: true, landmark: "Lakeshore Ave" },
      { startM: 950, endM: 1400, gradePct: 1.5, potholeDensity: 0.2, landmark: "Necklace of Lights" },
      { startM: 1400, endM: 1700, gradePct: -1.5, potholeDensity: 0.1, landmark: "Boat house" },
      { startM: 1700, endM: 2000, gradePct: 0.5, potholeDensity: 0.15, landmark: "Children's Fairyland" },
    ],
  },
  {
    id: "alameda-shoreline",
    name: "Alameda Shoreline Sprint",
    subtitle: "Alameda Island • golden hour",
    lengthM: 2100,
    rewardCash: 85,
    rewardRep: 30,
    repRequired: 15,
    difficulty: "tricky",
    timeOfDay: "golden",
    description:
      "Pop over the Park Street Bridge onto the flat island grid. Fast shoreline straights, bumpy causeway joints, and stoplight tests along the bay.",
    segments: [
      { startM: 0, endM: 350, gradePct: 3.5, potholeDensity: 0.2, landmark: "Park Street Bridge" },
      { startM: 350, endM: 700, gradePct: -3.5, potholeDensity: 0.25, hasStoplight: true, landmark: "Park St & Encinal" },
      { startM: 700, endM: 1200, gradePct: 0, potholeDensity: 0.35, landmark: "Shoreline Dr Flats" },
      { startM: 1200, endM: 1600, gradePct: 0.5, potholeDensity: 0.45, hasStoplight: true, landmark: "Webster St Tube" },
      { startM: 1600, endM: 2100, gradePct: 0, potholeDensity: 0.15, landmark: "USS Hornet Pier" },
    ],
  },
  {
    id: "san-pablo-taco",
    name: "San Pablo Late-Night Taco Run",
    subtitle: "Emeryville → El Cerrito • night",
    lengthM: 1900,
    rewardCash: 95,
    rewardRep: 35,
    repRequired: 20,
    difficulty: "tricky",
    hasCoffeeCup: true,
    timeOfDay: "night",
    description:
      "Three stoplights, beat-up East Bay asphalt, and a hot late-night takeout cup strapped to the rack. Hold a clean idle at the reds and dodge the craters.",
    segments: [
      { startM: 0, endM: 320, gradePct: 0.5, potholeDensity: 0.35, landmark: "Emeryville Market" },
      { startM: 320, endM: 680, gradePct: 1, potholeDensity: 0.45, hasStoplight: true, landmark: "San Pablo & 40th" },
      { startM: 680, endM: 1080, gradePct: 0, potholeDensity: 0.4, hasStoplight: true, landmark: "San Pablo & University" },
      { startM: 1080, endM: 1500, gradePct: 1.5, potholeDensity: 0.45, hasStoplight: true, landmark: "Solano Ave Crossing" },
      { startM: 1500, endM: 1900, gradePct: 0, potholeDensity: 0.25, landmark: "El Cerrito Taco Truck" },
    ],
  },
  {
    id: "grizzly-peak-climb",
    name: "Grizzly Peak Climb",
    subtitle: "Berkeley Hills • sunset",
    lengthM: 1800,
    rewardCash: 110,
    rewardRep: 40,
    repRequired: 25,
    difficulty: "spicy",
    timeOfDay: "sunset",
    description:
      "A sustained 6–12% climb up to the overlook. Keep the head temp in check — pedal-assist (LPA) on the steep parts, and if it pings, back off before it seizes.",
    segments: [
      { startM: 0, endM: 250, gradePct: 3, potholeDensity: 0.2, landmark: "Claremont Ave" },
      { startM: 250, endM: 600, gradePct: 6, potholeDensity: 0.25, landmark: "Fish Ranch Rd" },
      { startM: 600, endM: 950, gradePct: 9, potholeDensity: 0.3, landmark: "Switchbacks" },
      { startM: 950, endM: 1250, gradePct: 12, potholeDensity: 0.35, landmark: "The Wall" },
      { startM: 1250, endM: 1550, gradePct: 8, potholeDensity: 0.25, landmark: "Steam Trains" },
      { startM: 1550, endM: 1800, gradePct: 6, potholeDensity: 0.15, landmark: "Grizzly Peak Overlook" },
    ],
  },
  {
    id: "skyline-ridge",
    name: "Skyline Blvd Ridge Run",
    subtitle: "Oakland Hills • sunset",
    lengthM: 2300,
    rewardCash: 135,
    rewardRep: 50,
    repRequired: 35,
    difficulty: "spicy",
    timeOfDay: "sunset",
    description:
      "Redwoods, coastal fog, and punishing rollers along the Oakland crest. Steep pitches expose slipping clutches and lean jets; descents reward a brave tuck.",
    segments: [
      { startM: 0, endM: 350, gradePct: 4.5, potholeDensity: 0.2, landmark: "Joaquin Miller Park" },
      { startM: 350, endM: 750, gradePct: 9.5, potholeDensity: 0.25, landmark: "Redwood Regional" },
      { startM: 750, endM: 1150, gradePct: -4, potholeDensity: 0.2, landmark: "Pinehurst Descent" },
      { startM: 1150, endM: 1550, gradePct: 10.5, potholeDensity: 0.3, landmark: "Chabot Space Center" },
      { startM: 1550, endM: 1950, gradePct: -3, potholeDensity: 0.2, landmark: "Snake Rd Overlook" },
      { startM: 1950, endM: 2300, gradePct: 5, potholeDensity: 0.15, landmark: "Sibley Volcanic Ridge" },
    ],
  },
  {
    id: "midnight-tunnel",
    name: "Midnight Tunnel Blast",
    subtitle: "Caldecott Tunnel • night",
    lengthM: 2400,
    rewardCash: 150,
    rewardRep: 60,
    repRequired: 50,
    difficulty: "send-it",
    timeOfDay: "night",
    description:
      "Late-night top-speed run through the Caldecott with the crew. Long, flat and fast — tuck in, get on the pipe, and keep it out of the red.",
    segments: [
      { startM: 0, endM: 400, gradePct: 1, potholeDensity: 0.1, landmark: "Broadway on-ramp" },
      { startM: 400, endM: 800, gradePct: 2.5, potholeDensity: 0.1, landmark: "Tunnel approach" },
      { startM: 800, endM: 1800, gradePct: 0, potholeDensity: 0.05, landmark: "Caldecott Tunnel" },
      { startM: 1800, endM: 2400, gradePct: -2, potholeDensity: 0.15, landmark: "Orinda exit" },
    ],
  },
];

export function getRouteById(id: RouteId): RouteSpec | undefined {
  return ROUTES.find((r) => r.id === id);
}

export function segmentAt(route: RouteSpec, distanceM: number): RouteSegment | undefined {
  const d = Math.max(0, Math.min(route.lengthM - 0.001, distanceM));
  return route.segments.find((s) => d >= s.startM && d < s.endM) ?? route.segments[route.segments.length - 1];
}

/** Par finish times (seconds) for the "speed" Route Medal. */
export const ROUTE_PAR_SEC: Record<RouteId, number> = {
  "telegraph-coffee": 155,
  "lake-merritt-cruise": 165,
  "alameda-shoreline": 150,
  "san-pablo-taco": 155,
  "grizzly-peak-climb": 160,
  "skyline-ridge": 165,
  "midnight-tunnel": 135,
};

export interface RoutePothole {
  positionM: number;
  lane: 0 | 1;
  hit: boolean;
  dodged: boolean;
}

/**
 * Deterministically lay out real pothole world positions along a route from
 * each segment's `potholeDensity` (dense segments ≈ every 75 m, sparse ≈ 180 m).
 * Uses its own PRNG stream so it never perturbs the ride's physics RNG.
 */
export function generatePotholes(route: RouteSpec, seed: number): RoutePothole[] {
  let h = (seed ^ 0x5f3759df) >>> 0;
  for (let i = 0; i < route.id.length; i++) h = Math.imul(h ^ route.id.charCodeAt(i), 16777619) >>> 0;
  const rng = mulberry32(h || 1);
  const stopZones = route.segments.filter((s) => s.hasStoplight).map((s) => s.endM - 15);
  const out: RoutePothole[] = [];
  let cursor = 45; // Give the rider a clean launch off the line
  for (const seg of route.segments) {
    const density = Math.max(0, Math.min(1, seg.potholeDensity));
    if (density <= 0) {
      cursor = Math.max(cursor, seg.endM);
      continue;
    }
    // 0.05 → ~170 m spacing, 0.4+ → ~75 m spacing
    const spacing = Math.max(75, Math.min(180, 183 - density * 270));
    let pos = Math.max(cursor, seg.startM + nextRange(rng, 0.25, 0.85) * spacing);
    while (pos < seg.endM && pos < route.lengthM - 25) {
      // Keep the stoplight stop box clear so idle tests stay clean
      const nearStop = stopZones.some((z) => Math.abs(pos - z) < 14);
      if (!nearStop) {
        let lane: 0 | 1 = out.length === 0 ? 0 : rng() < 0.5 ? 0 : 1;
        if (out.length >= 2) {
          const prev1 = out[out.length - 1]!;
          const prev2 = out[out.length - 2]!;
          if (prev1.lane === lane && prev2.lane === lane) {
            lane = lane === 0 ? 1 : 0;
          }
        }
        out.push({ positionM: Math.round(pos * 10) / 10, lane, hit: false, dodged: false });
      }
      pos += spacing * nextRange(rng, 0.8, 1.2);
    }
    cursor = pos;
  }
  return out;
}
