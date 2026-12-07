"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Coffee,
  Compass,
  Droplets,
  Flame,
  Flag,
  Lock,
  MapPin,
  Moon,
  Mountain,
  Power,
  ShoppingBag,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Tag,
  Thermometer,
  TrafficCone,
  Trophy,
  Wrench,
  Zap,
} from "lucide-react";
import {
  playGarageSfx,
  playUiSfx,
  triggerHaptic,
} from "@/lib/simulator/audio/ui-sfx";
import type {
  RouteId,
  RouteMedal,
  RouteSpec,
  SimPhase,
} from "@/lib/simulator/contract";
import { ROUTE_PAR_SEC, ROUTES } from "@/lib/simulator/ride/routes";
import { getActiveBike, useSimStore } from "@/lib/simulator/store/sim-store";

export const ROUTE_MEDAL_ORDER: RouteMedal[] = [
  "finished",
  "speed",
  "cool-head",
  "hot-coffee",
];

export function getRouteMedalMeta(
  medal: RouteMedal,
  hasCoffeeCup?: boolean,
): {
  label: string;
  icon: typeof CheckCircle2;
  className: string;
} {
  switch (medal) {
    case "finished":
      return {
        label: "Cleared",
        icon: CheckCircle2,
        className: "border-emerald-500/60 bg-emerald-950/60 text-emerald-200",
      };
    case "speed":
      return {
        label: "Speed",
        icon: Zap,
        className: "border-amber/60 bg-amber/15 text-amber",
      };
    case "cool-head":
      return {
        label: "Cool Head",
        icon: Thermometer,
        className: "border-cyan-400/60 bg-cyan-950/60 text-cyan-200",
      };
    case "hot-coffee":
      return {
        label: hasCoffeeCup ? "Hot Coffee" : "Clean Run",
        icon: hasCoffeeCup ? Coffee : Sparkles,
        className: "border-orange-400/60 bg-orange-950/60 text-orange-200",
      };
  }
}

function getMedalTargetText(medal: RouteMedal, route: RouteSpec): string {
  switch (medal) {
    case "finished":
      return "Finish route";
    case "speed":
      return `≤ ${ROUTE_PAR_SEC[route.id]}s`;
    case "cool-head":
      return "CHT < 190°C";
    case "hot-coffee":
      return route.hasCoffeeCup ? "Keep coffee hot" : "No breakdowns";
  }
}

const DIFFICULTY_STYLES: Record<
  RouteSpec["difficulty"],
  { label: string; className: string }
> = {
  chill: {
    label: "CHILL",
    className: "border-emerald-500/60 bg-emerald-950/50 text-emerald-300",
  },
  tricky: {
    label: "TRICKY",
    className: "border-amber/60 bg-amber/15 text-amber",
  },
  spicy: {
    label: "SPICY",
    className: "border-orange-500/60 bg-orange-950/50 text-orange-300",
  },
  "send-it": {
    label: "SEND IT",
    className: "border-red-500/70 bg-red-950/60 text-red-300",
  },
};

const TIME_META: Record<
  RouteSpec["timeOfDay"],
  { label: string; icon: typeof Sun }
> = {
  morning: { label: "Morning", icon: Sunrise },
  golden: { label: "Golden Hour", icon: Sun },
  sunset: { label: "Sunset", icon: Sunset },
  night: { label: "Midnight", icon: Moon },
};

interface OverworldRouteNode {
  routeId: RouteId;
  shortLabel: string;
  biomeLabel: string;
  pinX: number;
  pinY: number;
  pathD: string;
}

const OVERWORLD_ROUTES: OverworldRouteNode[] = [
  {
    routeId: "telegraph-coffee",
    shortLabel: "Telegraph",
    biomeLabel: "Downtown Oakland → Berkeley",
    pinX: 432,
    pinY: 162,
    pathD: "M 426 232 L 430 192 L 434 114",
  },
  {
    routeId: "lake-merritt-cruise",
    shortLabel: "Lake Merritt",
    biomeLabel: "Lakeshore & Necklace of Lights",
    pinX: 486,
    pinY: 254,
    pathD: "M 465 246 Q 486 220 508 248 Q 512 278 484 282 Q 458 274 465 246 Z",
  },
  {
    routeId: "alameda-shoreline",
    shortLabel: "Alameda",
    biomeLabel: "Alameda Island & USS Hornet",
    pinX: 378,
    pinY: 342,
    pathD: "M 498 318 L 462 346 L 380 344 L 308 320",
  },
  {
    routeId: "san-pablo-taco",
    shortLabel: "San Pablo",
    biomeLabel: "Emeryville → El Cerrito Night",
    pinX: 368,
    pinY: 112,
    pathD: "M 366 196 L 368 128 L 352 46",
  },
  {
    routeId: "grizzly-peak-climb",
    shortLabel: "Grizzly Peak",
    biomeLabel: "Berkeley Hills Redwoods",
    pinX: 598,
    pinY: 98,
    pathD: "M 518 136 Q 558 118 598 98 Q 626 84 654 66",
  },
  {
    routeId: "skyline-ridge",
    shortLabel: "Skyline Blvd",
    biomeLabel: "Oakland Crest & Chabot Dome",
    pinX: 678,
    pinY: 282,
    pathD: "M 604 226 Q 642 254 678 282 Q 714 316 742 356",
  },
  {
    routeId: "midnight-tunnel",
    shortLabel: "Caldecott",
    biomeLabel: "Hwy 24 Bore → Orinda Valley",
    pinX: 736,
    pinY: 162,
    pathD: "M 500 202 L 604 176 L 716 164 L 826 154",
  },
];

interface OverworldStation {
  id: string;
  label: string;
  sub: string;
  phase: SimPhase;
  x: number;
  y: number;
  color: string;
  icon: typeof Wrench;
}

const OVERWORLD_STATIONS: OverworldStation[] = [
  {
    id: "garage",
    label: "Garage Bay",
    sub: "Wrench & Dyno",
    phase: "GARAGE",
    x: 416,
    y: 236,
    color: "#E09F1F",
    icon: Wrench,
  },
  {
    id: "drag",
    label: "510 Drag Strip",
    sub: "Port Waterfront",
    phase: "DRAG",
    x: 266,
    y: 238,
    color: "#EF4444",
    icon: Flag,
  },
  {
    id: "runner",
    label: "Street Runner",
    sub: "Bay Bridge Arcade",
    phase: "RUNNER",
    x: 214,
    y: 176,
    color: "#F97316",
    icon: Flame,
  },
  {
    id: "shop",
    label: "Speed Shop",
    sub: "Parts Counter",
    phase: "SHOP",
    x: 408,
    y: 286,
    color: "#38BDF8",
    icon: ShoppingBag,
  },
  {
    id: "craigslist",
    label: "Craigslist",
    sub: "510 Mopeds",
    phase: "CRAIGSLIST",
    x: 344,
    y: 184,
    color: "#A855F7",
    icon: Tag,
  },
  {
    id: "jobs",
    label: "Repair Jobs",
    sub: "Customer Bays",
    phase: "JOBS",
    x: 540,
    y: 294,
    color: "#34D399",
    icon: ClipboardList,
  },
];

interface ElevationPoint {
  x: number;
  y: number;
  elev: number;
  hasStoplight?: boolean;
  landmark?: string;
}

function buildElevationGraph(route: RouteSpec): {
  polyline: string;
  areaPath: string;
  stoplightPoints: ElevationPoint[];
  maxGradePct: number;
} {
  const width = 280;
  const height = 74;
  const padX = 8;
  const padTop = 12;
  const padBottom = 10;

  let currentElev = 0;
  const rawPoints: Array<{
    dist: number;
    elev: number;
    hasStoplight?: boolean;
    landmark?: string;
  }> = [{ dist: 0, elev: 0 }];

  let maxGradePct = 0;

  for (const seg of route.segments) {
    const segLen = Math.max(1, seg.endM - seg.startM);
    maxGradePct = Math.max(maxGradePct, seg.gradePct);
    const deltaElev = (segLen * seg.gradePct) / 100;
    currentElev += deltaElev;
    rawPoints.push({
      dist: seg.endM,
      elev: currentElev,
      hasStoplight: seg.hasStoplight,
      landmark: seg.landmark,
    });
  }

  const totalDist = Math.max(1, route.lengthM);
  const minElev = Math.min(...rawPoints.map((p) => p.elev));
  const maxElev = Math.max(...rawPoints.map((p) => p.elev));
  const elevSpan = Math.max(12, maxElev - minElev);

  const mapped: ElevationPoint[] = rawPoints.map((p) => {
    const x =
      padX + (Math.min(p.dist, totalDist) / totalDist) * (width - padX * 2);
    const normElev = (p.elev - minElev) / elevSpan;
    const y = height - padBottom - normElev * (height - padTop - padBottom);
    return {
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      elev: p.elev,
      hasStoplight: p.hasStoplight,
      landmark: p.landmark,
    };
  });

  const polyline = mapped.map((p) => `${p.x},${p.y}`).join(" ");
  const first = mapped[0] ?? { x: padX, y: height - padBottom };
  const last = mapped[mapped.length - 1] ?? {
    x: width - padX,
    y: height - padBottom,
  };
  const areaPath = `M ${first.x} ${height - padBottom} L ${mapped
    .map((p) => `${p.x} ${p.y}`)
    .join(" L ")} L ${last.x} ${height - padBottom} Z`;

  const stoplightPoints = mapped.filter((p) => p.hasStoplight);

  return { polyline, areaPath, stoplightPoints, maxGradePct };
}

export function RouteMap() {
  const {
    save,
    bikeVerdict,
    startRide,
    toggleKillSwitch,
    addPremixOil,
    setPhase,
  } = useSimStore();
  const bike = getActiveBike(save);

  const [selectedRouteId, setSelectedRouteId] = useState<RouteId>(() => {
    const firstUnclearedUnlocked = ROUTES.find(
      (r) =>
        save.rep >= r.repRequired && !save.completedRoutes.includes(r.id),
    );
    return firstUnclearedUnlocked?.id ?? ROUTES[0]!.id;
  });

  const selectedRoute =
    ROUTES.find((r) => r.id === selectedRouteId) ?? ROUTES[0]!;
  const selectedNode =
    OVERWORLD_ROUTES.find((n) => n.routeId === selectedRoute.id) ??
    OVERWORLD_ROUTES[0]!;
  const selectedGraph = buildElevationGraph(selectedRoute);
  const selectedLocked = save.rep < selectedRoute.repRequired;
  const selectedEarnedMedals = save.routeMedals?.[selectedRoute.id] ?? [];
  const selectedDiff = DIFFICULTY_STYLES[selectedRoute.difficulty];
  const selectedTime = TIME_META[selectedRoute.timeOfDay];
  const SelectedTimeIcon = selectedTime.icon;

  const totalPossibleMedals = ROUTES.length * ROUTE_MEDAL_ORDER.length;
  const totalEarnedMedals = ROUTES.reduce(
    (sum, r) => sum + (save.routeMedals?.[r.id]?.length ?? 0),
    0,
  );
  const medalProgressPct = Math.round(
    (totalEarnedMedals / Math.max(1, totalPossibleMedals)) * 100,
  );

  const hasPreFlightBlockers =
    bike.tuning.killSwitchOn || !bike.tuning.hasPremixOil;

  const readinessNotes: Array<{ id: string; text: string }> = [];
  if (bike.tuning.killSwitchOn) {
    readinessNotes.push({
      id: "kill-switch",
      text: "Kill switch is OFF (KILLED) — flip it to RUN before rolling out.",
    });
  }
  if (!bike.tuning.hasPremixOil) {
    readinessNotes.push({
      id: "premix-oil",
      text: "No 2-stroke premix oil in the tank — riding on straight gas will seize the piston.",
    });
  }
  if (readinessNotes.length === 0) {
    if (bikeVerdict === "acting-up") {
      readinessNotes.push({
        id: "acting-up",
        text: "Last ride showed symptoms — listen closely on the road and pull the plug back in the bay.",
      });
    } else if (bikeVerdict === "untested") {
      readinessNotes.push({
        id: "untested",
        text: "Freshly wrenched — roll out on a shakedown to see how this setup pulls.",
      });
    }
  }

  return (
    <div className="space-y-5">
      {/* Console Header + East Bay Medal Progress Bar */}
      <div className="rounded-[2px] border border-cream/15 bg-[#141210] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-amber/40 bg-amber/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber">
              <Compass className="h-3 w-3" aria-hidden="true" />
              510 East Bay Overworld
            </span>
            <h2 className="mt-2 font-display text-4xl font-extrabold uppercase leading-none tracking-wide text-cream">
              East Bay Route Map
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-muted-dark">
              Tap any East Bay corridor to inspect and launch{" "}
              <strong className="text-cream">{bike.nickname}</strong>, or jump
              straight to the Port Drag Strip, Bay Bridge Street Runner, Speed
              Shop, or Garage Bay.
            </p>
          </div>

          {/* Medal Progress Telemetry Module */}
          <div className="min-w-[220px] rounded-[2px] border border-cream/15 bg-[#0A0908] p-3">
            <div className="flex items-center justify-between gap-3 font-mono text-[11px] font-bold uppercase">
              <span className="inline-flex items-center gap-1.5 text-amber">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                East Bay Medals
              </span>
              <span
                className="tabular-nums text-cream"
                style={{
                  fontFamily: "var(--font-orbitron), Orbitron, monospace",
                }}
              >
                {totalEarnedMedals}/{totalPossibleMedals}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-[1px] bg-cream/10">
              <div
                className="h-full bg-amber transition-all duration-300"
                style={{ width: `${medalProgressPct}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] uppercase text-ink-muted-dark">
              <span>
                {save.completedRoutes.length}/{ROUTES.length} Routes Cleared
              </span>
              <span>{medalProgressPct}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Pre-Flight Readiness Bar with 1-Click Fixes */}
      {readinessNotes.length > 0 && (
        <div
          role="alert"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-[2px] border px-4 py-3 text-xs ${
            hasPreFlightBlockers
              ? "border-red-500/70 bg-red-950/35 text-red-100"
              : "border-amber/50 bg-amber/10 text-amber-100"
          }`}
        >
          <ul className="space-y-1">
            {readinessNotes.map((warning) => (
              <li key={warning.id} className="flex items-start gap-2">
                <AlertTriangle
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                    hasPreFlightBlockers ? "text-red-400" : "text-amber"
                  }`}
                  aria-hidden="true"
                />
                <span className="font-medium">{warning.text}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-2">
            {bike.tuning.killSwitchOn && (
              <button
                type="button"
                onClick={() => {
                  toggleKillSwitch();
                  playGarageSfx("switch-flip");
                  triggerHaptic("tap");
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border border-amber bg-amber px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-[#0D0C0A] hover:bg-amber-bright sm:min-h-0"
              >
                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                Flip Kill Switch → RUN
              </button>
            )}
            {!bike.tuning.hasPremixOil && (
              <button
                type="button"
                onClick={() => {
                  addPremixOil();
                  playGarageSfx("oil-pour");
                  triggerHaptic("success");
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border border-amber bg-amber px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-[#0D0C0A] hover:bg-amber-bright sm:min-h-0"
              >
                <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                Add 2T Premix Oil
              </button>
            )}
            {!hasPreFlightBlockers && (
              <button
                type="button"
                onClick={() => setPhase("GARAGE")}
                className="rounded-[2px] border border-amber/60 bg-[#0A0908] px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-amber hover:bg-amber hover:text-[#0D0C0A]"
              >
                Open Garage
              </button>
            )}
          </div>
        </div>
      )}

      {/* Interactive East Bay Overworld Map + Selected Route Inspector */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.65fr_1fr]">
        {/* Interactive Map Canvas */}
        <div className="overflow-hidden rounded-[2px] border border-cream/20 bg-[#0A0E14]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream/10 bg-[#141210] px-4 py-2.5">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-cream">
              <MapPin className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
              Interactive East Bay Overworld
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase text-ink-muted-dark">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-amber" />
                Route Pin
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                Cleared
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-[1px] border border-cyan-400 bg-[#0D0C0A]" />
                Hub Station
              </span>
            </div>
          </div>

          <div className="relative w-full overflow-x-auto">
            <svg
              viewBox="0 0 880 420"
              role="img"
              aria-label="Interactive East Bay overworld map showing Oakland, Berkeley, Alameda Island, Lake Merritt, Grizzly Peak, Skyline Boulevard, Caldecott Tunnel, and Orinda"
              className="block h-auto min-w-[600px] w-full select-none"
            >
              <defs>
                <pattern
                  id="bay-grid"
                  width="32"
                  height="32"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 32 0 L 0 0 0 32"
                    fill="none"
                    stroke="#38BDF8"
                    strokeOpacity="0.06"
                    strokeWidth="1"
                  />
                </pattern>
                <linearGradient id="bay-water" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#091726" />
                  <stop offset="100%" stopColor="#0C2438" />
                </linearGradient>
                <linearGradient id="hills-grad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#1B2A1E" />
                  <stop offset="100%" stopColor="#132016" />
                </linearGradient>
              </defs>

              {/* San Francisco Bay Water */}
              <rect width="880" height="420" fill="url(#bay-water)" />
              <rect width="880" height="420" fill="url(#bay-grid)" />

              {/* East Bay Landmass (Emeryville, Berkeley, Oakland, Hills, Orinda) */}
              <path
                d="M 312 0 L 880 0 L 880 420 L 534 420 L 492 332 L 456 308 L 368 286 L 260 258 L 246 218 L 304 198 L 316 142 L 298 76 Z"
                fill="#1C1917"
                stroke="#292524"
                strokeWidth="2.5"
              />

              {/* Berkeley & Oakland Hills Topographic Ridge */}
              <path
                d="M 556 0 L 880 0 L 880 420 L 664 420 L 610 318 L 570 232 L 548 148 L 520 62 Z"
                fill="url(#hills-grad)"
                stroke="#243B29"
                strokeWidth="2"
              />
              {/* Orinda / Lamorinda Valley (East of Caldecott Hills) */}
              <path
                d="M 738 0 L 880 0 L 880 284 L 764 252 L 732 162 L 748 76 Z"
                fill="#1A221A"
                stroke="#2D3D2E"
                strokeWidth="1.5"
              />
              {/* Topographic contour lines in hills */}
              <path
                d="M 594 24 Q 624 114 636 208 Q 656 302 712 400"
                fill="none"
                stroke="#34D399"
                strokeOpacity="0.14"
                strokeWidth="1.5"
                strokeDasharray="6 6"
              />
              <path
                d="M 642 14 Q 674 112 686 206 Q 704 294 756 392"
                fill="none"
                stroke="#34D399"
                strokeOpacity="0.12"
                strokeWidth="1.5"
                strokeDasharray="4 8"
              />

              {/* Alameda Island */}
              <path
                d="M 272 308 Q 340 294 422 318 L 492 346 Q 486 376 426 376 L 324 358 Q 274 342 272 308 Z"
                fill="#221E1A"
                stroke="#3F3A34"
                strokeWidth="2"
              />
              {/* Park Street Bridge & Webster Tube */}
              <line
                x1="462"
                y1="342"
                x2="494"
                y2="318"
                stroke="#A1A1AA"
                strokeWidth="3.5"
              />
              <line
                x1="378"
                y1="312"
                x2="394"
                y2="290"
                stroke="#71717A"
                strokeWidth="2.5"
                strokeDasharray="3 3"
              />

              {/* Lake Merritt */}
              <path
                d="M 468 242 Q 486 224 504 244 Q 510 272 486 278 Q 464 270 468 242 Z"
                fill="#0369A1"
                stroke="#38BDF8"
                strokeWidth="1.8"
              />
              {/* Necklace of Lights micro dots around Lake Merritt */}
              {[
                [472, 240],
                [486, 232],
                [500, 240],
                [504, 258],
                [492, 274],
                [474, 272],
                [466, 256],
              ].map(([lx, ly], idx) => (
                <circle key={idx} cx={lx} cy={ly} r="2" fill="#FFD700" />
              ))}

              {/* SF-Oakland Bay Bridge Span */}
              <path
                d="M 0 218 L 154 202 L 268 194 L 336 202"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="4"
              />
              <path
                d="M 0 218 L 154 202 L 268 194 L 336 202"
                fill="none"
                stroke="#FDE047"
                strokeWidth="1.2"
                strokeDasharray="8 8"
              />
              {/* Treasure Island / Yerba Buena */}
              <ellipse
                cx="148"
                cy="198"
                rx="18"
                ry="11"
                fill="#1E293B"
                stroke="#475569"
                strokeWidth="1.5"
              />

              {/* Major East Bay Corridors (I-80, I-880, Hwy 24) */}
              <path
                d="M 326 0 L 334 198 L 414 276 L 520 420"
                fill="none"
                stroke="#44403C"
                strokeWidth="3"
              />
              <path
                d="M 418 228 L 548 184 L 626 172"
                fill="none"
                stroke="#57534E"
                strokeWidth="3"
              />
              {/* Caldecott Tunnel Bore through the Hills */}
              <path
                d="M 626 172 L 732 162"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="4.5"
                strokeDasharray="6 4"
              />
              <path
                d="M 732 162 L 880 148"
                fill="none"
                stroke="#57534E"
                strokeWidth="3"
              />

              {/* Region Geography Watermark Labels */}
              <text
                x="88"
                y="112"
                fill="#38BDF8"
                fillOpacity="0.45"
                fontSize="12"
                fontWeight="700"
                letterSpacing="3"
                fontFamily="monospace"
              >
                SAN FRANCISCO BAY
              </text>
              <text
                x="62"
                y="236"
                fill="#94A3B8"
                fillOpacity="0.6"
                fontSize="9"
                fontWeight="700"
                letterSpacing="1.5"
                fontFamily="monospace"
              >
                BAY BRIDGE
              </text>
              <text
                x="332"
                y="36"
                fill="#A8A29E"
                fillOpacity="0.55"
                fontSize="10"
                fontWeight="700"
                letterSpacing="2"
                fontFamily="monospace"
              >
                BERKELEY / EL CERRITO
              </text>
              <text
                x="442"
                y="212"
                fill="#E7E5E4"
                fillOpacity="0.5"
                fontSize="11"
                fontWeight="700"
                letterSpacing="2.5"
                fontFamily="monospace"
              >
                OAKLAND
              </text>
              <text
                x="334"
                y="366"
                fill="#93C5FD"
                fillOpacity="0.65"
                fontSize="9.5"
                fontWeight="700"
                letterSpacing="2"
                fontFamily="monospace"
              >
                ALAMEDA ISLAND
              </text>
              <text
                x="644"
                y="148"
                fill="#F59E0B"
                fillOpacity="0.85"
                fontSize="9"
                fontWeight="700"
                letterSpacing="1.5"
                fontFamily="monospace"
              >
                CALDECOTT BORE
              </text>
              <text
                x="788"
                y="128"
                fill="#86EFAC"
                fillOpacity="0.65"
                fontSize="10.5"
                fontWeight="700"
                letterSpacing="2"
                fontFamily="monospace"
              >
                ORINDA
              </text>
              <text
                x="618"
                y="56"
                fill="#86EFAC"
                fillOpacity="0.55"
                fontSize="9.5"
                fontWeight="700"
                letterSpacing="1.8"
                fontFamily="monospace"
              >
                BERKELEY HILLS
              </text>

              {/* All 7 Route Paths (dimmed unless selected) */}
              {OVERWORLD_ROUTES.map((node) => {
                const isSelected = node.routeId === selectedRoute.id;
                const cleared = save.completedRoutes.includes(node.routeId);
                const routeSpec = ROUTES.find((r) => r.id === node.routeId);
                const locked = routeSpec
                  ? save.rep < routeSpec.repRequired
                  : false;
                return (
                  <path
                    key={`path-${node.routeId}`}
                    d={node.pathD}
                    fill="none"
                    stroke={
                      isSelected
                        ? "#FFD700"
                        : locked
                          ? "#52525B"
                          : cleared
                            ? "#34D399"
                            : "#E09F1F"
                    }
                    strokeWidth={isSelected ? 4.5 : 2.5}
                    strokeOpacity={isSelected ? 0.95 : 0.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={isSelected ? "8 5" : "4 5"}
                  />
                );
              })}

              {/* 6 Interactive Hub Station Pins (Quick-Jump to Game Modes) */}
              {OVERWORLD_STATIONS.map((st) => (
                <g
                  key={st.id}
                  transform={`translate(${st.x}, ${st.y})`}
                  onClick={() => {
                    playUiSfx("tab-click");
                    triggerHaptic("tap");
                    setPhase(st.phase);
                  }}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`Jump to ${st.label}: ${st.sub}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      playUiSfx("tab-click");
                      setPhase(st.phase);
                    }
                  }}
                >
                  <rect
                    x="-9"
                    y="-9"
                    width="18"
                    height="18"
                    rx="3"
                    fill="#09090B"
                    stroke={st.color}
                    strokeWidth="2"
                  />
                  <circle cx="0" cy="0" r="3.5" fill={st.color} />
                  <rect
                    x="-38"
                    y="12"
                    width="76"
                    height="14"
                    rx="2"
                    fill="#09090B"
                    fillOpacity="0.88"
                    stroke={st.color}
                    strokeOpacity="0.6"
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="22"
                    textAnchor="middle"
                    fill="#F4EFE6"
                    fontSize="8"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {st.label.toUpperCase()}
                  </text>
                </g>
              ))}

              {/* 7 Interactive Route Pins */}
              {OVERWORLD_ROUTES.map((node) => {
                const routeSpec = ROUTES.find((r) => r.id === node.routeId);
                if (!routeSpec) return null;
                const isSelected = node.routeId === selectedRoute.id;
                const cleared = save.completedRoutes.includes(node.routeId);
                const locked = save.rep < routeSpec.repRequired;
                const pinFill = locked
                  ? "#3F3F46"
                  : cleared
                    ? "#10B981"
                    : "#E09F1F";

                return (
                  <g
                    key={node.routeId}
                    transform={`translate(${node.pinX}, ${node.pinY})`}
                    onClick={() => {
                      playUiSfx("tab-click");
                      triggerHaptic("tap");
                      setSelectedRouteId(node.routeId);
                    }}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`Select route ${routeSpec.name}`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        playUiSfx("tab-click");
                        setSelectedRouteId(node.routeId);
                      }
                    }}
                  >
                    {isSelected && (
                      <circle
                        cx="0"
                        cy="0"
                        r="18"
                        fill="none"
                        stroke="#FFD700"
                        strokeWidth="2.5"
                        strokeOpacity="0.75"
                      />
                    )}
                    <circle
                      cx="0"
                      cy="0"
                      r={isSelected ? 11 : 8.5}
                      fill={pinFill}
                      stroke="#09090B"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx="0"
                      cy="0"
                      r={isSelected ? 4 : 3}
                      fill="#09090B"
                    />
                    {/* Crisp Route Label Pill */}
                    <rect
                      x="-42"
                      y={isSelected ? -30 : -26}
                      width="84"
                      height="15"
                      rx="2"
                      fill={isSelected ? "#FFD700" : "#09090B"}
                      stroke={isSelected ? "#09090B" : pinFill}
                      strokeWidth="1.4"
                    />
                    <text
                      x="0"
                      y={isSelected ? -20 : -16}
                      textAnchor="middle"
                      fill={isSelected ? "#09090B" : "#F4EFE6"}
                      fontSize="8.5"
                      fontWeight="800"
                      fontFamily="monospace"
                    >
                      {locked ? "🔒 " : ""}
                      {node.shortLabel.toUpperCase()}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Quick-Jump Station Bar below SVG for effortless mobile tapping */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-cream/10 bg-[#141210] px-3 py-2.5">
            <span className="mr-1 font-mono text-[10px] font-bold uppercase text-ink-muted-dark">
              Jump To:
            </span>
            {OVERWORLD_STATIONS.map((st) => {
              const Icon = st.icon;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    playUiSfx("tab-click");
                    triggerHaptic("tap");
                    setPhase(st.phase);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-cream/15 bg-[#0A0908] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-cream/90 transition-colors hover:border-amber hover:text-amber"
                >
                  <Icon
                    className="h-3 w-3"
                    style={{ color: st.color }}
                    aria-hidden="true"
                  />
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Route Inspector Card */}
        <aside className="flex flex-col justify-between rounded-[2px] border border-amber/40 bg-[#141210] p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${selectedDiff.className}`}
                >
                  {selectedDiff.label}
                </span>
                <span className="inline-flex items-center gap-1 rounded-[2px] border border-cream/15 bg-[#0A0908] px-2 py-0.5 font-mono text-[10px] uppercase text-cream/80">
                  <SelectedTimeIcon
                    className="h-3 w-3 text-amber"
                    aria-hidden="true"
                  />
                  {selectedTime.label}
                </span>
              </div>
              <span className="font-mono text-[10px] font-bold uppercase text-amber tabular-nums">
                {selectedEarnedMedals.length}/4 Medals
              </span>
            </div>

            <h3 className="mt-3 font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-cream">
              {selectedRoute.name}
            </h3>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-amber">
              {selectedNode.biomeLabel}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted-dark">
              {selectedRoute.description}
            </p>

            {/* Elevation Sparkline */}
            <div className="mt-3.5 rounded-[2px] border border-cream/10 bg-[#0A0908] p-2.5">
              <div className="mb-1 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted-dark">
                <span>Grade Profile</span>
                <span className="text-amber">
                  Max:{" "}
                  {selectedGraph.maxGradePct > 0
                    ? `+${selectedGraph.maxGradePct}%`
                    : "Flat"}
                </span>
              </div>
              <svg
                viewBox="0 0 280 74"
                role="img"
                aria-label={`${selectedRoute.name} elevation profile`}
                className="h-14 w-full"
              >
                <defs>
                  <linearGradient
                    id="overworld-elev-grad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#E09F1F" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#E09F1F" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                <line
                  x1="8"
                  y1="64"
                  x2="272"
                  y2="64"
                  stroke="#2A2722"
                  strokeWidth="1.5"
                />
                <path
                  d={selectedGraph.areaPath}
                  fill="url(#overworld-elev-grad)"
                />
                <polyline
                  points={selectedGraph.polyline}
                  fill="none"
                  stroke="#E09F1F"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {selectedGraph.stoplightPoints.map((pt, i) => (
                  <circle
                    key={i}
                    cx={pt.x}
                    cy={pt.y}
                    r="4"
                    fill="#EF4444"
                    stroke="#0D0C0A"
                    strokeWidth="1.5"
                  />
                ))}
              </svg>
            </div>

            {/* 4 Medal Targets */}
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {ROUTE_MEDAL_ORDER.map((medal) => {
                const earned = selectedEarnedMedals.includes(medal);
                const meta = getRouteMedalMeta(
                  medal,
                  selectedRoute.hasCoffeeCup,
                );
                const MedalIcon = meta.icon;
                return (
                  <div
                    key={medal}
                    className={`flex items-center justify-between gap-1 rounded-[2px] border px-2 py-1 font-mono text-[10px] ${
                      earned
                        ? meta.className
                        : "border-cream/10 bg-[#0A0908] text-ink-muted-dark"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 font-bold uppercase">
                      <MedalIcon
                        className="h-3 w-3 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">{meta.label}</span>
                    </span>
                    <span className="shrink-0 text-[9px] opacity-80">
                      {earned ? "✓" : getMedalTargetText(medal, selectedRoute)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Payout & Distance */}
            <div className="mt-3 grid grid-cols-3 gap-2 rounded-[2px] border border-cream/10 bg-[#0A0908] p-2 text-center">
              <div>
                <span className="block font-mono text-[9px] uppercase text-ink-muted-dark">
                  Distance
                </span>
                <span
                  className="text-xs font-bold tabular-nums text-cream"
                  style={{
                    fontFamily: "var(--font-orbitron), Orbitron, monospace",
                  }}
                >
                  {(selectedRoute.lengthM / 1609.34).toFixed(1)} MI
                </span>
              </div>
              <div className="border-x border-cream/10">
                <span className="block font-mono text-[9px] uppercase text-ink-muted-dark">
                  Cash
                </span>
                <span
                  className="text-xs font-bold tabular-nums text-amber"
                  style={{
                    fontFamily: "var(--font-orbitron), Orbitron, monospace",
                  }}
                >
                  +${selectedRoute.rewardCash}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[9px] uppercase text-ink-muted-dark">
                  Rep
                </span>
                <span
                  className="text-xs font-bold tabular-nums text-cyan-300"
                  style={{
                    fontFamily: "var(--font-orbitron), Orbitron, monospace",
                  }}
                >
                  +{selectedRoute.rewardRep}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4">
            {selectedLocked ? (
              <div className="flex items-center justify-center gap-2 rounded-[2px] border border-cream/10 bg-[#0A0908] py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-ink-muted-dark">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Requires {selectedRoute.repRequired} Rep ({save.rep}/
                {selectedRoute.repRequired})
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playUiSfx("countdown-go");
                  triggerHaptic("tap");
                  startRide(selectedRoute.id);
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] border-2 border-amber bg-amber py-2.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#0D0C0A] transition-colors hover:bg-amber-bright"
              >
                Kickstart &amp; Ride
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* All 7 East Bay Routes Directory */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {ROUTES.map((route) => {
          const cleared = save.completedRoutes.includes(route.id);
          const locked = save.rep < route.repRequired;
          const isSelected = route.id === selectedRoute.id;
          const diff = DIFFICULTY_STYLES[route.difficulty];
          const timeInfo = TIME_META[route.timeOfDay];
          const TimeIcon = timeInfo.icon;
          const graph = buildElevationGraph(route);
          const hasStoplights = route.segments.some((s) => s.hasStoplight);
          const miles = (route.lengthM / 1609.34).toFixed(1);
          const landmarks = route.segments
            .map((s) => s.landmark)
            .filter((l): l is string => Boolean(l));
          const earnedMedals = save.routeMedals?.[route.id] ?? [];

          return (
            <article
              key={route.id}
              onClick={() => setSelectedRouteId(route.id)}
              className={`flex cursor-pointer flex-col justify-between rounded-[2px] border bg-[#141210] p-5 transition-colors ${
                locked
                  ? "border-cream/10 opacity-75"
                  : isSelected
                    ? "border-amber"
                    : cleared
                      ? "border-emerald-500/45 hover:border-emerald-400/70"
                      : "border-cream/20 hover:border-amber/60"
              }`}
            >
              <div>
                {/* Top badges */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${diff.className}`}
                    >
                      {diff.label}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-[2px] border border-cream/15 bg-[#0A0908] px-2 py-0.5 font-mono text-[10px] uppercase text-cream/80">
                      <TimeIcon
                        className="h-3 w-3 text-amber"
                        aria-hidden="true"
                      />
                      {timeInfo.label}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] font-bold uppercase text-ink-muted-dark tabular-nums">
                    {earnedMedals.length}/4 Medals
                  </span>
                </div>

                {/* Title & Description */}
                <h3 className="mt-3 font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-cream">
                  {route.name}
                </h3>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-amber">
                  {route.subtitle}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted-dark sm:text-sm">
                  {route.description}
                </p>

                {/* Explicit Medal Unlock Targets (all 4 shown) */}
                <div
                  aria-label="Route medal targets"
                  className="mt-3.5 grid grid-cols-2 gap-1.5"
                >
                  {ROUTE_MEDAL_ORDER.map((medal) => {
                    const earned = earnedMedals.includes(medal);
                    const meta = getRouteMedalMeta(medal, route.hasCoffeeCup);
                    const MedalIcon = meta.icon;
                    return (
                      <div
                        key={medal}
                        className={`flex items-center justify-between gap-1.5 rounded-[2px] border px-2 py-1 font-mono text-[10px] ${
                          earned
                            ? meta.className
                            : "border-cream/10 bg-[#0A0908] text-ink-muted-dark"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1 font-bold uppercase">
                          <MedalIcon
                            className="h-3 w-3 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{meta.label}</span>
                        </span>
                        <span className="shrink-0 text-[9px] opacity-80">
                          {earned ? "✓" : getMedalTargetText(medal, route)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Mini SVG Elevation Profile Graph */}
                <div className="mt-3.5 rounded-[2px] border border-cream/10 bg-[#0A0908] p-3">
                  <div className="mb-1 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted-dark">
                    <span>Elevation Profile</span>
                    <span className="text-amber">
                      Max Grade:{" "}
                      {graph.maxGradePct > 0 ? `+${graph.maxGradePct}%` : "Flat"}
                    </span>
                  </div>
                  <svg
                    viewBox="0 0 280 74"
                    role="img"
                    aria-label={`${route.name} elevation profile with maximum grade ${graph.maxGradePct} percent`}
                    className="h-16 w-full"
                  >
                    <defs>
                      <linearGradient
                        id={`elev-${route.id}`}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor="#E09F1F" stopOpacity="0.4" />
                        <stop
                          offset="100%"
                          stopColor="#E09F1F"
                          stopOpacity="0.02"
                        />
                      </linearGradient>
                    </defs>
                    <line
                      x1="8"
                      y1="64"
                      x2="272"
                      y2="64"
                      stroke="#2A2722"
                      strokeWidth="1.5"
                    />
                    <path d={graph.areaPath} fill={`url(#elev-${route.id})`} />
                    <polyline
                      points={graph.polyline}
                      fill="none"
                      stroke="#E09F1F"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                    {graph.stoplightPoints.map((pt, i) => (
                      <circle
                        key={i}
                        cx={pt.x}
                        cy={pt.y}
                        r="4"
                        fill="#EF4444"
                        stroke="#0D0C0A"
                        strokeWidth="1.5"
                      />
                    ))}
                  </svg>
                  {landmarks.length > 0 && (
                    <p
                      title={`Landmarks: ${landmarks.join(" → ")}`}
                      className="mt-1 truncate font-mono text-[10px] uppercase text-ink-muted-dark"
                    >
                      {landmarks.join(" → ")}
                    </p>
                  )}
                </div>

                {/* Special Mission Callouts */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {route.hasCoffeeCup && (
                    <span className="inline-flex items-center gap-1 rounded-[2px] border border-amber/40 bg-amber/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-amber">
                      <Coffee className="h-3 w-3" aria-hidden="true" />
                      Hot Coffee Cup
                    </span>
                  )}
                  {hasStoplights && (
                    <span className="inline-flex items-center gap-1 rounded-[2px] border border-red-500/40 bg-red-950/40 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-red-300">
                      <TrafficCone className="h-3 w-3" aria-hidden="true" />
                      Stoplight Idling
                    </span>
                  )}
                  {graph.maxGradePct >= 8 && (
                    <span className="inline-flex items-center gap-1 rounded-[2px] border border-orange-500/40 bg-orange-950/40 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-orange-300">
                      <Mountain className="h-3 w-3" aria-hidden="true" />
                      Steep Climb (+{graph.maxGradePct}%)
                    </span>
                  )}
                  {route.timeOfDay === "night" && (
                    <span className="inline-flex items-center gap-1 rounded-[2px] border border-cyan-500/40 bg-cyan-950/40 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-cyan-300">
                      <Moon className="h-3 w-3" aria-hidden="true" />
                      {route.id === "midnight-tunnel"
                        ? "Night Tunnel"
                        : "Night Run"}
                    </span>
                  )}
                </div>

                {/* Distance & Payout Stats */}
                <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-[2px] border border-cream/10 bg-[#0A0908] p-2.5 text-center">
                  <div>
                    <span className="block font-mono text-[9px] uppercase text-ink-muted-dark">
                      Distance
                    </span>
                    <span
                      className="text-xs font-bold tabular-nums text-cream"
                      style={{
                        fontFamily: "var(--font-orbitron), Orbitron, monospace",
                      }}
                    >
                      {miles} MI
                    </span>
                  </div>
                  <div className="border-x border-cream/10">
                    <span className="block font-mono text-[9px] uppercase text-ink-muted-dark">
                      Cash
                    </span>
                    <span
                      className="text-xs font-bold tabular-nums text-amber"
                      style={{
                        fontFamily: "var(--font-orbitron), Orbitron, monospace",
                      }}
                    >
                      +${route.rewardCash}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[9px] uppercase text-ink-muted-dark">
                      Street Rep
                    </span>
                    <span
                      className="text-xs font-bold tabular-nums text-cyan-300"
                      style={{
                        fontFamily: "var(--font-orbitron), Orbitron, monospace",
                      }}
                    >
                      +{route.rewardRep} REP
                    </span>
                  </div>
                </div>
              </div>

              {/* Kickstart & Ride CTA */}
              <div className="mt-4">
                {locked ? (
                  <div className="flex items-center justify-center gap-2 rounded-[2px] border border-cream/10 bg-[#0A0908] py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-ink-muted-dark">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Requires {route.repRequired} Rep ({save.rep}/
                    {route.repRequired})
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playUiSfx("countdown-go");
                      triggerHaptic("tap");
                      startRide(route.id);
                    }}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] border-2 border-amber bg-amber py-2.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#0D0C0A] transition-colors hover:bg-amber-bright"
                  >
                    Kickstart &amp; Ride
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
