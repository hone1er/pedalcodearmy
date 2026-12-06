"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Coffee,
  Droplets,
  Lock,
  MapPin,
  Moon,
  Mountain,
  Power,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
  TrafficCone,
  Trophy,
  Zap,
} from "lucide-react";
import {
  playGarageSfx,
  playUiSfx,
  triggerHaptic,
} from "@/lib/simulator/audio/ui-sfx";
import type { RouteMedal, RouteSpec } from "@/lib/simulator/contract";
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
              <MapPin className="h-3 w-3" aria-hidden="true" />
              510 Street Shakedowns
            </span>
            <h2 className="mt-2 font-display text-4xl font-extrabold uppercase leading-none tracking-wide text-cream">
              East Bay Route Map
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-muted-dark">
              Shakedown <strong className="text-cream">{bike.nickname}</strong>{" "}
              across Oakland &amp; Berkeley. Listen to the exhaust note, watch
              head temp, and stack medals for cash &amp; rep.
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

      {/* 4 East Bay Routes Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {ROUTES.map((route) => {
          const cleared = save.completedRoutes.includes(route.id);
          const locked = save.rep < route.repRequired;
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
              className={`flex flex-col justify-between rounded-[2px] border bg-[#141210] p-5 transition-colors ${
                locked
                  ? "border-cream/10 opacity-75"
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
                      {route.id === "midnight-tunnel" ? "Night Tunnel" : "Night Run"}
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
                    onClick={() => {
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
