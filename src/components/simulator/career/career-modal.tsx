"use client";

import { useEffect, useRef } from "react";
import {
  Award,
  CheckCircle2,
  Flame,
  Gauge,
  Lock,
  MapPin,
  Trophy,
  Wrench,
  X,
} from "lucide-react";
import { playUiSfx, triggerHaptic } from "@/lib/simulator/audio/ui-sfx";
import { isCustomerBikeId } from "@/lib/simulator/contracts/jobs";
import { getPartById } from "@/lib/simulator/economy/catalog";
import { ROUTES } from "@/lib/simulator/ride/routes";
import {
  BADGES,
  type BadgeId,
  useSimStore,
} from "@/lib/simulator/store/sim-store";
import { ROUTE_MEDAL_ORDER, getRouteMedalMeta } from "../map/route-map";
import { MopedPreviewSvg } from "../shared/bike-frame-svg";

const MECHANIC_RANKS = [
  { minScore: 0, title: "Craigslist Lurker", color: "text-cream/80" },
  { minScore: 40, title: "Spark Plug Swapper", color: "text-cyan-300" },
  { minScore: 110, title: "Backyard Wrench", color: "text-emerald-400" },
  { minScore: 220, title: "East Bay Tuner", color: "text-amber" },
  { minScore: 380, title: "2-Stroke Wizard", color: "text-orange-400" },
  { minScore: 580, title: "Oakland Legend", color: "text-amber-bright" },
] as const;

const ALL_BADGE_IDS: BadgeId[] = [
  "first-fix",
  "clutch-hero",
  "full-send",
  "leg-day",
  "parts-cannon",
  "master-wrench",
  "dyno-queen",
  "fleet-boss",
  "drag-king",
];

export interface CareerModalProps {
  open: boolean;
  onClose: () => void;
}

export function CareerModal({ open, onClose }: CareerModalProps) {
  const { save, selectBike, setPhase } = useSimStore();
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const totalMedals = ROUTES.reduce(
    (sum, r) => sum + (save.routeMedals?.[r.id]?.length ?? 0),
    0,
  );
  const maxMedals = ROUTES.length * ROUTE_MEDAL_ORDER.length;
  const runnerBestM = save.runnerBestDistanceM ?? 0;

  // Composite career score from Rep, Medals, Fixes, Badges & Fleet
  const careerScore =
    save.rep * 2 +
    totalMedals * 15 +
    save.stats.totalFixes * 12 +
    save.badges.length * 25 +
    (save.bikes.length - 1) * 20;

  let currentRankIdx = 0;
  for (let i = 0; i < MECHANIC_RANKS.length; i++) {
    if (careerScore >= MECHANIC_RANKS[i]!.minScore) currentRankIdx = i;
  }
  const currentRank = MECHANIC_RANKS[currentRankIdx]!;
  const nextRank = MECHANIC_RANKS[currentRankIdx + 1] ?? null;
  const rankPct = nextRank
    ? Math.min(
        100,
        Math.round(
          ((careerScore - currentRank.minScore) /
            Math.max(1, nextRank.minScore - currentRank.minScore)) *
            100,
        ),
      )
    : 100;

  const earnedBadgeIds = new Set(save.badges.map((b) => b.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="career-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2px] border-2 border-amber bg-[#12110E] text-cream">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-cream/15 bg-[#181612] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Trophy className="h-6 w-6 shrink-0 text-amber" aria-hidden="true" />
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-amber">
                East Bay Mechanic Profile
              </p>
              <h2
                id="career-modal-title"
                className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-cream"
              >
                Trophy Room &amp; Fleet Wall
              </h2>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close trophy room"
            className="rounded-[2px] border border-cream/20 bg-[#0A0908] p-2 text-cream hover:border-amber hover:text-amber"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="space-y-5 overflow-y-auto p-4 sm:p-5">
          {/* Rank & Lifetime Stats Banner */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
            <div className="rounded-[2px] border border-amber/40 bg-[#0A0908] p-4 md:col-span-5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-muted-dark">
                Current Street Rank
              </span>
              <p
                className={`mt-1 font-display text-3xl font-extrabold uppercase tracking-wide ${currentRank.color}`}
              >
                {currentRank.title}
              </p>
              <div className="mt-3">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase text-ink-muted-dark">
                  <span>Career Score: {careerScore}</span>
                  <span>
                    {nextRank ? `Next: ${nextRank.title}` : "MAX RANK"}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-[1px] bg-cream/10">
                  <div
                    className="h-full bg-amber transition-all duration-300"
                    style={{ width: `${rankPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:col-span-7">
              {[
                { label: "East Bay Medals", val: `${totalMedals}/${maxMedals}`, accent: "text-amber" },
                { label: "Faults Fixed", val: String(save.stats.totalFixes), accent: "text-emerald-400" },
                { label: "Seizes Saved", val: String(save.stats.seizesSaved), accent: "text-cyan-300" },
                { label: "Runner Best", val: `${runnerBestM}m`, accent: "text-orange-300" },
                { label: "Total Rides", val: String(save.stats.totalRides), accent: "text-cream" },
                { label: "Pedaled Home", val: `${save.stats.milesPedaledHome.toFixed(1)} mi`, accent: "text-cream/85" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-2.5"
                >
                  <span className="block font-mono text-[9px] font-bold uppercase text-ink-muted-dark">
                    {stat.label}
                  </span>
                  <span
                    className={`mt-1 block text-base font-bold tabular-nums ${stat.accent}`}
                    style={{
                      fontFamily: "var(--font-orbitron), Orbitron, monospace",
                    }}
                  >
                    {stat.val}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Fleet Wall */}
          <section aria-label="Garage fleet showcase" className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-amber">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                Your Garage Fleet ({save.bikes.filter((b) => !isCustomerBikeId(b.id)).length} Mopeds)
              </h3>
              <span className="font-mono text-[10px] uppercase text-ink-muted-dark">
                Click any bike to wrench
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {save.bikes.filter((b) => !isCustomerBikeId(b.id)).map((b) => {
                const isActive = b.id === save.activeBikeId;
                const exhaust = getPartById(b.parts.exhaust);
                const cyl = getPartById(b.parts.cylinder);
                const air = getPartById(b.parts["air-filter"]);
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      playUiSfx("bike-switch");
                      triggerHaptic("tap");
                      selectBike(b.id);
                      setPhase("GARAGE");
                      onClose();
                    }}
                    className={`flex flex-col overflow-hidden rounded-[2px] border bg-[#0A0908] text-left transition-colors ${
                      isActive
                        ? "border-amber"
                        : "border-cream/15 hover:border-amber/60"
                    }`}
                  >
                    <MopedPreviewSvg
                      idPrefix={`career-${b.id}`}
                      make={b.make}
                      colorHex={b.colorHex}
                      accentHex={b.accentHex}
                      exhaustVisual={exhaust?.visualTag ?? "stock"}
                      cylinderVisual={cyl?.visualTag ?? "stock"}
                      airFilterVisual={air?.visualTag ?? "stock"}
                      label={`${b.nickname} fleet preview`}
                      className="h-28 w-full"
                    />
                    <div className="flex flex-1 flex-col justify-between border-t border-cream/10 p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-display text-lg font-bold uppercase text-cream">
                          {b.nickname}
                        </span>
                        {isActive && (
                          <span className="shrink-0 rounded-[2px] bg-amber px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#0D0C0A]">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-ink-muted-dark">
                        <span>
                          Jet #{b.tuning.mainJet} ·{" "}
                          {(b.odometerM / 1609.34).toFixed(1)} mi
                        </span>
                        <span className="inline-flex items-center gap-1 text-amber">
                          <Wrench className="h-3 w-3" aria-hidden="true" />
                          Bay
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Wrench Badges Case */}
          <section aria-label="Wrench badges" className="space-y-2.5">
            <h3 className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-amber">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              Wrench Badges ({save.badges.length}/{ALL_BADGE_IDS.length})
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ALL_BADGE_IDS.map((id) => {
                const def = BADGES[id];
                const earned = earnedBadgeIds.has(id);
                return (
                  <div
                    key={id}
                    className={`flex items-start gap-2.5 rounded-[2px] border p-3 ${
                      earned
                        ? "border-amber/60 bg-amber/10"
                        : "border-cream/10 bg-[#0A0908] opacity-60"
                    }`}
                  >
                    {earned ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-amber"
                        aria-hidden="true"
                      />
                    ) : (
                      <Lock
                        className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted-dark"
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <p
                        className={`font-mono text-xs font-bold uppercase ${
                          earned ? "text-amber" : "text-cream/75"
                        }`}
                      >
                        {def.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-ink-muted-dark">
                        {def.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* East Bay Route Medals Matrix */}
          <section aria-label="Route medals matrix" className="space-y-2.5">
            <h3 className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-amber">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              East Bay Route Medals ({totalMedals}/{maxMedals})
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ROUTES.map((route) => {
                const earned = save.routeMedals?.[route.id] ?? [];
                return (
                  <div
                    key={route.id}
                    className="flex items-center justify-between gap-2 rounded-[2px] border border-cream/10 bg-[#0A0908] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-bold uppercase text-cream">
                        {route.name}
                      </p>
                      <p className="font-mono text-[10px] text-ink-muted-dark">
                        {earned.length}/4 Medals
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {ROUTE_MEDAL_ORDER.map((m) => {
                        const has = earned.includes(m);
                        const meta = getRouteMedalMeta(m, route.hasCoffeeCup);
                        const Icon = meta.icon;
                        return (
                          <span
                            key={m}
                            title={`${meta.label}: ${has ? "Earned" : "Locked"}`}
                            className={`flex h-6 w-6 items-center justify-center rounded-[2px] border ${
                              has
                                ? meta.className
                                : "border-cream/10 bg-[#141210] text-cream/20"
                            }`}
                          >
                            <Icon className="h-3 w-3" aria-hidden="true" />
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-cream/15 bg-[#181612] px-5 py-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-ink-muted-dark">
            <Gauge className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
            Keep tuning &amp; stacking medals across the 510
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[2px] border border-amber bg-amber px-4 py-1.5 font-mono text-xs font-bold uppercase text-[#0D0C0A] hover:bg-amber-bright"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
