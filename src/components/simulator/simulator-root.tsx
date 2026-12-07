"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Flag,
  Flame,
  LogOut,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Tag,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { loadSimMutedPreference } from "@/lib/simulator/audio/pulse-synth";
import {
  playUiSfx,
  setGlobalSimMuted,
  triggerHaptic,
} from "@/lib/simulator/audio/ui-sfx";
import type { PartSlot, RideSummary, SimPhase } from "@/lib/simulator/contract";
import { getPartById } from "@/lib/simulator/economy/catalog";
import { getRouteById } from "@/lib/simulator/ride/routes";
import { getActiveBike, useSimStore } from "@/lib/simulator/store/sim-store";
import { MopedPreviewSvg } from "./shared/bike-frame-svg";
import { CareerModal } from "./career/career-modal";
import { ContractsBoard } from "./contracts/contracts-board";
import { DragView } from "./drag/drag-view";
import { GarageView } from "./garage/garage-view";
import {
  ROUTE_MEDAL_ORDER,
  RouteMap,
  getRouteMedalMeta,
} from "./map/route-map";
import { RideView } from "./ride/ride-view";
import { RunnerView } from "./runner/runner-view";
import { CraigslistMarket } from "./shop/craigslist-market";
import { PartsCounter } from "./shop/parts-counter";

const PHASE_TABS: Array<{
  phase: Extract<
    SimPhase,
    "GARAGE" | "MAP" | "RUNNER" | "DRAG" | "SHOP" | "CRAIGSLIST" | "JOBS"
  >;
  label: string;
  shortLabel: string;
  zoneTitle: string;
  hotkey: string;
  icon: typeof Wrench;
}> = [
  {
    phase: "GARAGE",
    label: "Garage",
    shortLabel: "Bay",
    zoneTitle: "GARAGE BAY",
    hotkey: "1",
    icon: Wrench,
  },
  {
    phase: "MAP",
    label: "Tuning Rides",
    shortLabel: "Rides",
    zoneTitle: "EAST BAY ROUTES",
    hotkey: "2",
    icon: MapPin,
  },
  {
    phase: "RUNNER",
    label: "Street Runner",
    shortLabel: "Run",
    zoneTitle: "OAKLAND STREET RUNNER",
    hotkey: "3",
    icon: Zap,
  },
  {
    phase: "DRAG",
    label: "Drag Strip",
    shortLabel: "Drag",
    zoneTitle: "510 UNDERGROUND DRAG STRIP",
    hotkey: "4",
    icon: Flag,
  },
  {
    phase: "SHOP",
    label: "Parts Shop",
    shortLabel: "Parts",
    zoneTitle: "SPEED SHOP COUNTER",
    hotkey: "5",
    icon: ShoppingBag,
  },
  {
    phase: "CRAIGSLIST",
    label: "Craigslist",
    shortLabel: "Bikes",
    zoneTitle: "EAST BAY CLASSIFIEDS",
    hotkey: "6",
    icon: Tag,
  },
  {
    phase: "JOBS",
    label: "Repair Jobs",
    shortLabel: "Jobs",
    zoneTitle: "CUSTOMER REPAIR JOBS",
    hotkey: "7",
    icon: ClipboardList,
  },
];

function noticeToneClass(tone: "gold" | "green" | "red" | "cyan"): string {
  if (tone === "green") {
    return "border-emerald-400/80 bg-[#0c1d15]/95 text-emerald-200";
  }
  if (tone === "red") {
    return "border-red-500/90 bg-[#230e0c]/95 text-red-200";
  }
  if (tone === "cyan") {
    return "border-cyan-400/80 bg-[#0b1c22]/95 text-cyan-200";
  }
  return "border-amber bg-[#191610]/95 text-amber";
}

function outcomeBanner(outcome: RideSummary["outcome"]): {
  title: string;
  subtitle: string;
  accentClass: string;
} {
  switch (outcome) {
    case "finished":
      return {
        title: "ROUTE CLEARED",
        subtitle:
          "Your 2-stroke made it across the East Bay under its own power.",
        accentClass: "border-emerald-400 bg-emerald-400 text-[#0D0C0A]",
      };
    case "pedaled-home":
      return {
        title: "PEDALED IT HOME",
        subtitle:
          "Leg day complete. Roll it onto the workbench and see what gave up.",
        accentClass: "border-amber bg-amber text-[#0D0C0A]",
      };
    case "towed":
      return {
        title: "TOW OF SHAME",
        subtitle: "Dropped back at the garage in the back of a buddy's pickup.",
        accentClass: "border-orange-500 bg-orange-500 text-[#0D0C0A]",
      };
    case "seize-crash":
      return {
        title: "PISTON SEIZED",
        subtitle:
          "Rear wheel locked solid! Pull the plug and check compression.",
        accentClass: "border-red-500 bg-red-500 text-white",
      };
    default:
      return {
        title: "BACK TO GARAGE",
        subtitle:
          "Shakedown run ended early — time to pull tools and wrench.",
        accentClass: "border-cream/40 bg-cream text-[#0D0C0A]",
      };
  }
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function RideSummaryModal({
  summary,
  onClose,
}: {
  summary: RideSummary;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  const route = getRouteById(summary.routeId);
  const banner = outcomeBanner(summary.outcome);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key === "Tab") {
        const container = dialogRef.current;
        if (!container) return;
        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        const active = document.activeElement;
        if (event.shiftKey) {
          if (!container.contains(active) || active === first) {
            event.preventDefault();
            last.focus();
          }
        } else if (!container.contains(active) || active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ride-summary-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[2px] border-2 border-amber bg-[#12110E] text-cream"
      >
        <div
          className={`flex items-center justify-between gap-3 border-b-2 px-5 py-3.5 ${banner.accentClass}`}
        >
          <div className="flex items-center gap-2.5">
            {summary.completed ? (
              <Trophy className="h-5 w-5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            )}
            <div>
              <h2
                id="ride-summary-title"
                className="font-display text-3xl font-extrabold uppercase leading-none tracking-wider"
              >
                {banner.title}
              </h2>
              <p className="mt-0.5 font-mono text-[11px] font-bold uppercase opacity-85">
                {route?.name ?? summary.routeId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ride summary"
            className="rounded-[2px] border border-black/40 bg-black/80 p-1.5 text-amber hover:bg-black"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-sm text-cream/85">{banner.subtitle}</p>

          {/* Telemetry Cluster */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <div className="rounded-[2px] border border-cream/15 bg-[#0A0908] p-3">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted-dark">
                Distance
              </span>
              <span
                className="mt-1 block text-lg font-bold tabular-nums text-cream"
                style={{
                  fontFamily: "var(--font-orbitron), Orbitron, monospace",
                }}
              >
                {(summary.distanceM / 1609.34).toFixed(2)} MI
              </span>
            </div>
            <div className="rounded-[2px] border border-cream/15 bg-[#0A0908] p-3">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted-dark">
                Top Speed
              </span>
              <span
                className="mt-1 block text-lg font-bold tabular-nums text-cream"
                style={{
                  fontFamily: "var(--font-orbitron), Orbitron, monospace",
                }}
              >
                {Math.round(summary.topSpeedMph)} MPH
              </span>
            </div>
            <div className="rounded-[2px] border border-cream/15 bg-[#0A0908] p-3">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted-dark">
                Max CHT
              </span>
              <span
                className={`mt-1 block text-lg font-bold tabular-nums ${
                  summary.maxChtC >= 205
                    ? "text-red-400"
                    : summary.maxChtC >= 180
                      ? "text-amber"
                      : "text-emerald-400"
                }`}
                style={{
                  fontFamily: "var(--font-orbitron), Orbitron, monospace",
                }}
              >
                {Math.round(summary.maxChtC)}&deg;C
              </span>
            </div>
            <div className="rounded-[2px] border border-amber/40 bg-[#0A0908] p-3">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted-dark">
                Cash Earned
              </span>
              <span
                className="mt-1 block text-lg font-bold tabular-nums text-amber"
                style={{
                  fontFamily: "var(--font-orbitron), Orbitron, monospace",
                }}
              >
                +${summary.cashEarned}
              </span>
            </div>
            <div className="rounded-[2px] border border-cyan-500/40 bg-[#0A0908] p-3">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted-dark">
                Rep Earned
              </span>
              <span
                className="mt-1 block text-lg font-bold tabular-nums text-cyan-300"
                style={{
                  fontFamily: "var(--font-orbitron), Orbitron, monospace",
                }}
              >
                +{summary.repEarned} REP
              </span>
            </div>
            {summary.towCost > 0 && (
              <div className="rounded-[2px] border border-red-500/60 bg-red-950/30 p-3">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-red-300">
                  Tow Fee
                </span>
                <span
                  className="mt-1 block text-lg font-bold tabular-nums text-red-300"
                  style={{
                    fontFamily: "var(--font-orbitron), Orbitron, monospace",
                  }}
                >
                  -${summary.towCost}
                </span>
              </div>
            )}
          </div>

          {summary.plugChopCaptured && (
            <div className="flex items-center gap-2.5 rounded-[2px] border border-cyan-400/70 bg-cyan-950/40 p-3 text-xs font-medium text-cyan-100">
              <Flame
                className="h-4 w-4 shrink-0 text-cyan-300"
                aria-hidden="true"
              />
              Clean WOT Plug Chop captured! Use the Plug Chop tool on your spark
              plug in the garage for an exact mixture read.
            </div>
          )}

          {summary.medalsEarned && summary.medalsEarned.length > 0 && (
            <div className="rounded-[2px] border border-cream/15 bg-[#0A0908] p-3.5">
              <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-amber">
                Route Medals Earned
              </p>
              <div className="flex flex-wrap gap-2">
                {ROUTE_MEDAL_ORDER.filter((m) =>
                  summary.medalsEarned?.includes(m),
                ).map((medal) => {
                  const meta = getRouteMedalMeta(medal, route?.hasCoffeeCup);
                  const MedalIcon = meta.icon;
                  const isNew = summary.newMedals?.includes(medal);
                  return (
                    <span
                      key={medal}
                      className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-bold uppercase ${meta.className}`}
                    >
                      <MedalIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{meta.label}</span>
                      {isNew && (
                        <span className="bg-amber px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#0D0C0A]">
                          NEW
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {summary.notes.length > 0 && (
            <div className="rounded-[2px] border border-cream/15 bg-[#0A0908] p-3.5">
              <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-amber">
                Telemetry Notes
              </p>
              <ul className="space-y-1.5 text-xs text-cream/85">
                {summary.notes.map((note, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber"
                      aria-hidden="true"
                    />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-[2px] border-2 border-amber bg-amber py-3 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#0D0C0A] transition-colors hover:bg-amber-bright"
          >
            Return to Garage
          </button>
        </div>
      </div>
    </div>
  );
}

export function SimulatorRoot() {
  const {
    phase,
    save,
    runnerPlaying,
    lastRideSummary,
    lastActionNotice,
    bikeVerdict,
    selectBike,
    setPhase,
    clearNotice,
    dismissRideSummary,
    resetSave,
  } = useSimStore();

  const [showTitleScreen, setShowTitleScreen] = useState(true);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [careerOpen, setCareerOpen] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [bikeMenuOpen, setBikeMenuOpen] = useState(false);
  const [shopSlotFilter, setShopSlotFilter] = useState<PartSlot | null>(null);
  const [globalMuted, setGlobalMuted] = useState(() =>
    loadSimMutedPreference(),
  );
  const bikeMenuRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const bike = getActiveBike(save);
  const isRiding = phase === "RIDE" || phase === "ROADSIDE";
  const hideChrome = isRiding || runnerPlaying;
  const viewGroup = isRiding ? "RIDE" : phase;
  const activeTabMeta = PHASE_TABS.find((t) => t.phase === phase);

  const switchStation = (
    nextPhase: Extract<
      SimPhase,
      "GARAGE" | "MAP" | "RUNNER" | "DRAG" | "SHOP" | "CRAIGSLIST" | "JOBS"
    >,
  ) => {
    if (nextPhase !== phase) {
      playUiSfx("tab-click");
      triggerHaptic("tap");
    }
    if (nextPhase !== "SHOP") {
      setShopSlotFilter(null);
    }
    setPhase(nextPhase);
  };

  const handleShopForSlot = (slot: PartSlot) => {
    playUiSfx("tab-click");
    triggerHaptic("tap");
    setShopSlotFilter(slot);
    setPhase("SHOP");
  };

  const handleToggleGlobalMute = () => {
    const next = !globalMuted;
    setGlobalSimMuted(next);
    setGlobalMuted(next);
    if (!next) {
      playUiSfx("tab-click");
    }
    triggerHaptic("tap");
  };

  // Scroll the internal game viewport to top when switching bays
  useEffect(() => {
    viewportRef.current?.scrollTo({ top: 0, behavior: "instant" });
    setBikeMenuOpen(false);
    setGlobalMuted(loadSimMutedPreference());
  }, [viewGroup]);

  // Close bike switcher menu on outside click
  useEffect(() => {
    if (!bikeMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        bikeMenuRef.current &&
        !bikeMenuRef.current.contains(e.target as Node)
      ) {
        setBikeMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [bikeMenuOpen]);

  // Game keyboard shortcuts: 1-5 switch game modes, ESC toggles pause menu, Enter starts from title
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isTyping) return;

      if (showTitleScreen) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setShowTitleScreen(false);
        }
        return;
      }

      if (lastRideSummary) return;

      if (event.key === "Escape" && !hideChrome) {
        event.preventDefault();
        setPauseOpen((prev) => {
          if (prev) setConfirmingReset(false);
          return !prev;
        });
        return;
      }

      if (pauseOpen || hideChrome) return;

      const matchedTab = PHASE_TABS.find((t) => t.hotkey === event.key);
      if (matchedTab) {
        event.preventDefault();
        playUiSfx("tab-click");
        if (matchedTab.phase !== "SHOP") setShopSlotFilter(null);
        setPhase(matchedTab.phase);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showTitleScreen, pauseOpen, hideChrome, lastRideSummary, setPhase]);

  // Lock body overscroll while in the game cabinet
  useEffect(() => {
    if (typeof window === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
    };
  }, []);

  // Boot / Title Screen — launches like an actual game
  if (showTitleScreen) {
    return (
      <div className="relative flex h-[100dvh] w-full flex-col justify-between overflow-hidden bg-[#0D0C0A] text-cream">
        {/* Subtle instrument-grid backdrop */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(224,159,31,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(224,159,31,0.12) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(224,159,31,0.14),transparent_62%)]"
          aria-hidden="true"
        />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between border-b border-cream/10 px-5 py-3.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-ink-muted-dark transition-colors hover:text-amber"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Exit to Pedal Code Army
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted-dark">
            Oakland, CA · 2-Stroke Sim
          </span>
        </div>

        {/* Center Title Lockup */}
        <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center px-6 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-[2px] border border-amber/40 bg-amber/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-amber">
            <span className="h-1.5 w-1.5 rounded-full bg-amber" />
            Pedal Code Army Presents
          </div>

          <h1
            className="text-6xl leading-[0.9] tracking-wider text-amber drop-shadow-[4px_4px_0px_rgba(166,58,30,0.9)] sm:text-8xl"
            style={{ fontFamily: "var(--font-bangers), Bangers, cursive" }}
          >
            RAN WHEN PARKED
          </h1>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted-dark sm:text-base">
            Diagnose real 2-stroke symptoms, wrench on finicky vintage mopeds,
            shakedown across the East Bay, and dodge Oakland traffic.
          </p>

          {/* Active Moped Live Showcase */}
          <div className="mt-5 w-full max-w-md overflow-hidden rounded-[2px] border border-amber/35 bg-[#0A0908] shadow-[0_14px_34px_rgba(0,0,0,0.65)]">
            <MopedPreviewSvg
              idPrefix="title-bike"
              make={bike.make}
              colorHex={bike.colorHex}
              accentHex={bike.accentHex}
              exhaustVisual={getPartById(bike.parts.exhaust)?.visualTag ?? "stock"}
              cylinderVisual={getPartById(bike.parts.cylinder)?.visualTag ?? "stock"}
              airFilterVisual={getPartById(bike.parts["air-filter"])?.visualTag ?? "stock"}
              label={`${bike.nickname} title showcase`}
              className="h-36 w-full sm:h-44"
            />
          </div>

          {/* Active Save Slot Readout */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 rounded-[2px] border border-cream/15 bg-[#161411] px-4 py-2.5 font-mono text-xs">
            <span className="inline-flex items-center gap-2 text-cream">
              <span
                className="h-2.5 w-2.5 rounded-[1px] border border-cream/60"
                style={{ backgroundColor: bike.colorHex }}
                aria-hidden="true"
              />
              <span className="font-bold">{bike.nickname}</span>
            </span>
            <span className="text-cream/20" aria-hidden="true">
              |
            </span>
            <span className="font-bold tabular-nums text-amber">
              ${save.cash}
            </span>
            <span className="text-cream/20" aria-hidden="true">
              |
            </span>
            <span className="font-bold tabular-nums text-cyan-300">
              {save.rep} REP
            </span>
          </div>

          {/* Primary Arcade Menu Actions */}
          <div className="mt-8 flex w-full max-w-sm flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                playUiSfx("countdown-go");
                triggerHaptic("tap");
                setPhase("GARAGE");
                setShowTitleScreen(false);
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[2px] border-2 border-amber bg-amber px-6 py-4 font-mono text-sm font-bold uppercase tracking-[0.16em] text-[#0D0C0A] transition-colors hover:bg-amber-bright"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Enter Garage
            </button>

            <button
              type="button"
              onClick={() => {
                playUiSfx("countdown-go");
                triggerHaptic("tap");
                setPhase("RUNNER");
                setShowTitleScreen(false);
              }}
              className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-[2px] border border-cream/30 bg-[#181613] px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-cream transition-colors hover:border-amber hover:text-amber"
            >
              <Zap className="h-4 w-4 text-amber" aria-hidden="true" />
              Quick Play · Street Runner
            </button>
          </div>
        </div>

        {/* Bottom Prompt */}
        <div className="relative z-10 flex items-center justify-between border-t border-cream/10 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted-dark">
          <span>Press [ENTER] to Start</span>
          <span className="hidden sm:inline">
            Keys [1–5] Switch Bays · [ESC] Pause
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0D0C0A] text-cream">
      {/* Compact Top Game HUD Strip (hidden on mobile while actively driving) */}
      <header
        className={`flex min-h-[48px] shrink-0 items-center justify-between gap-2 border-b border-cream/15 bg-[#141210] px-2.5 pt-[env(safe-area-inset-top)] sm:px-4 ${
          hideChrome ? "hidden md:flex" : "flex"
        }`}
      >
        {/* Left: Pause/Exit + Bike Status Telemetry */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              playUiSfx("tab-click");
              triggerHaptic("tap");
              setPauseOpen(true);
            }}
            aria-label="Open pause menu"
            className="inline-flex h-9 min-w-[36px] items-center justify-center gap-1.5 rounded-[2px] border border-cream/20 bg-[#0D0C0A] px-2 font-mono text-[11px] font-bold uppercase tracking-wider text-cream transition-colors hover:border-amber hover:text-amber sm:h-8 sm:px-2.5"
          >
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Menu</span>
          </button>

          <span
            className="hidden text-xl leading-none tracking-wider text-amber lg:inline"
            style={{ fontFamily: "var(--font-bangers), Bangers, cursive" }}
          >
            RAN WHEN PARKED
          </span>

          {/* Active Bike LED Chip / Global Fleet Switcher */}
          <div ref={bikeMenuRef} className="relative">
            {save.bikes.length > 1 && !hideChrome ? (
              <button
                type="button"
                onClick={() => setBikeMenuOpen((open) => !open)}
                aria-expanded={bikeMenuOpen}
                aria-haspopup="listbox"
                title="Switch active moped"
                className="inline-flex min-w-0 items-center gap-1.5 rounded-[2px] border border-cream/20 bg-[#0A0908] px-2.5 py-1 font-mono text-[11px] text-cream/95 transition-colors hover:border-amber hover:text-amber"
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[1px] border border-cream/60"
                  style={{ backgroundColor: bike.colorHex }}
                  aria-hidden="true"
                />
                <span className="max-w-[110px] truncate sm:max-w-[170px]">
                  {bike.nickname}
                </span>
                {bikeVerdict === "acting-up" ? (
                  <span
                    className="relative inline-flex h-2 w-2 shrink-0"
                    title="Acting up — last ride showed symptoms"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber opacity-75 motion-reduce:animate-none"
                    />
                    <span
                      aria-hidden="true"
                      className="relative inline-flex h-2 w-2 rounded-full bg-amber"
                    />
                  </span>
                ) : bikeVerdict === "ran-clean" ? (
                  <span
                    className="inline-flex h-2 w-2 shrink-0 rounded-full bg-emerald-400"
                    title="Ran clean on last ride"
                  />
                ) : (
                  <span
                    className="inline-flex h-2 w-2 shrink-0 rounded-full bg-cyan-400/80"
                    title="Untested — take a ride"
                  />
                )}
                <ChevronDown
                  className={`h-3 w-3 shrink-0 text-ink-muted-dark transition-transform ${bikeMenuOpen ? "rotate-180 text-amber" : ""}`}
                  aria-hidden="true"
                />
              </button>
            ) : (
              <div className="inline-flex min-w-0 items-center gap-1.5 rounded-[2px] border border-cream/15 bg-[#0A0908] px-2 py-1 font-mono text-[11px] text-cream/90">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[1px] border border-cream/60"
                  style={{ backgroundColor: bike.colorHex }}
                  aria-hidden="true"
                />
                <span className="max-w-[115px] truncate sm:max-w-[180px]">
                  {bike.nickname}
                </span>
                {bikeVerdict === "acting-up" ? (
                  <span
                    className="relative inline-flex h-2 w-2 shrink-0"
                    title="Acting up — last ride showed symptoms"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber opacity-75 motion-reduce:animate-none"
                    />
                    <span
                      aria-hidden="true"
                      className="relative inline-flex h-2 w-2 rounded-full bg-amber"
                    />
                    <span className="sr-only">Acting up on last ride</span>
                  </span>
                ) : bikeVerdict === "ran-clean" ? (
                  <span
                    className="inline-flex h-2 w-2 shrink-0 rounded-full bg-emerald-400"
                    title="Ran clean on last ride"
                  />
                ) : (
                  <span
                    className="inline-flex h-2 w-2 shrink-0 rounded-full bg-cyan-400/80"
                    title="Untested — take a ride"
                  />
                )}
              </div>
            )}

            {bikeMenuOpen && save.bikes.length > 1 && !hideChrome && (
              <div
                role="listbox"
                aria-label="Select active moped"
                className="absolute left-0 top-full z-40 mt-1.5 w-60 max-w-[calc(100vw-2rem)] rounded-[2px] border border-amber/50 bg-[#141210] p-1.5 shadow-[0_12px_28px_rgba(0,0,0,0.85)]"
              >
                <div className="px-2 pb-1 pt-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted-dark">
                  Fleet ({save.bikes.length} Bikes)
                </div>
                <div className="space-y-1">
                  {save.bikes.map((candidate) => {
                    const active = candidate.id === bike.id;
                    return (
                      <button
                        key={candidate.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          playUiSfx("bike-switch");
                          triggerHaptic("tap");
                          selectBike(candidate.id);
                          setBikeMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-left font-mono text-[11px] transition-colors ${
                          active
                            ? "border-amber bg-amber text-[#0D0C0A] font-bold"
                            : "border-transparent bg-[#0D0C0A] text-cream hover:border-cream/25"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-[1px] border border-black/60"
                            style={{ backgroundColor: candidate.colorHex }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{candidate.nickname}</span>
                        </span>
                        <span
                          className={`shrink-0 text-[10px] tabular-nums ${
                            active ? "text-[#0D0C0A]/80" : "text-ink-muted-dark"
                          }`}
                        >
                          #{candidate.tuning.mainJet}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Live Zone Readout */}
        <div className="hidden items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-ink-muted-dark xl:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-amber" />
          <span>
            {runnerPlaying
              ? "STREET RUNNER — LIVE"
              : phase === "ROADSIDE"
                ? "ROADSIDE BREAKDOWN"
                : isRiding
                  ? "EAST BAY SHAKEDOWN"
                  : (activeTabMeta?.zoneTitle ?? "GARAGE BAY")}
          </span>
        </div>

        {/* Right: Global Mute + Cash + Rep HUD Counters */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleToggleGlobalMute}
            aria-label={globalMuted ? "Unmute game audio" : "Mute game audio"}
            title={globalMuted ? "Unmute game audio" : "Mute game audio"}
            className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-cream/15 bg-[#0A0908] text-cream transition-colors hover:border-amber hover:text-amber"
          >
            {globalMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
            )}
          </button>
          <div
            className="rounded-[2px] border border-amber/60 bg-[#0A0908] px-2 py-1 text-xs font-bold tabular-nums text-amber sm:px-2.5 sm:text-sm"
            style={{
              fontFamily: "var(--font-orbitron), Orbitron, monospace",
            }}
            aria-label={`Cash balance: ${save.cash} dollars`}
          >
            ${save.cash}
          </div>
          <div
            className="rounded-[2px] border border-cyan-500/50 bg-[#0A0908] px-2 py-1 text-xs font-bold tabular-nums text-cyan-300 sm:px-2.5 sm:text-sm"
            style={{
              fontFamily: "var(--font-orbitron), Orbitron, monospace",
            }}
            aria-label={`Reputation: ${save.rep}`}
          >
            {save.rep} REP
          </div>
          <button
            type="button"
            onClick={() => {
              playUiSfx("tab-click");
              triggerHaptic("tap");
              setCareerOpen(true);
            }}
            aria-label="Open Trophy Room and Fleet Wall"
            title="Trophy Room & Fleet Wall"
            className="flex h-8 items-center gap-1 rounded-[2px] border border-amber/40 bg-[#0A0908] px-2 font-mono text-[10px] font-bold uppercase text-amber transition-colors hover:border-amber hover:bg-amber hover:text-[#0D0C0A]"
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Career</span>
          </button>
        </div>
      </header>

      {/* Game Body: Left Console Rail (Desktop) + Active Viewport */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Left Mode Rail (Desktop Only, hidden while actively driving) */}
        {!hideChrome && (
          <nav
            aria-label="Game modes"
            className="hidden w-48 shrink-0 flex-col justify-between border-r border-cream/15 bg-[#12100E] p-2.5 md:flex"
          >
            <div className="space-y-1">
              <p className="px-2 pb-1.5 pt-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-ink-muted-dark">
                Stations
              </p>
              {PHASE_TABS.map(({ phase: tabPhase, label, hotkey, icon: Icon }) => {
                const active = phase === tabPhase;
                return (
                  <button
                    key={tabPhase}
                    type="button"
                    onClick={() => switchStation(tabPhase)}
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full items-center justify-between rounded-[2px] border px-3 py-2.5 text-left font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
                      active
                        ? "border-amber bg-amber text-[#0D0C0A]"
                        : "border-transparent bg-transparent text-cream/80 hover:border-cream/15 hover:bg-[#1B1916] hover:text-cream"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </span>
                    <kbd
                      className={`rounded-[2px] px-1.5 py-0.5 text-[10px] leading-none ${
                        active
                          ? "bg-[#0D0C0A]/20 text-[#0D0C0A]"
                          : "bg-cream/10 text-ink-muted-dark"
                      }`}
                    >
                      {hotkey}
                    </kbd>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-cream/10 pt-2.5">
              <Link
                href="/"
                className="flex w-full items-center gap-2 rounded-[2px] px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted-dark transition-colors hover:bg-[#1B1916] hover:text-cream"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Exit to Site
              </Link>
            </div>
          </nav>
        )}

        {/* Active Game Viewport */}
        <div
          ref={viewportRef}
          className={
            hideChrome
              ? "fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden overscroll-none bg-[#0D0C0A] p-0 md:static md:inset-auto md:z-auto md:h-full md:flex-1 md:overflow-hidden md:p-2"
              : "relative min-h-0 flex-1 overflow-y-auto bg-[#0D0C0A] px-3 py-4 pb-20 sm:px-5 sm:py-5 md:pb-6"
          }
        >
          {/* Floating Diegetic HUD Toast */}
          {lastActionNotice && (
            <div
              role="status"
              aria-live="polite"
              className={`${hideChrome ? "hidden md:flex" : "flex"} sticky top-2 z-30 mx-auto mb-4 max-w-2xl items-center justify-between gap-3 rounded-[2px] border px-4 py-2.5 font-mono text-xs font-bold backdrop-blur-sm ${noticeToneClass(
                lastActionNotice.tone,
              )}`}
            >
              <span>{lastActionNotice.text}</span>
              <button
                type="button"
                onClick={clearNotice}
                aria-label="Dismiss notification"
                className="rounded-[2px] border border-current/35 p-1 opacity-80 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Inner Stage Container */}
          <div className={hideChrome ? "h-full w-full" : "mx-auto max-w-6xl"}>
            {isRiding ? (
              <RideView />
            ) : phase === "GARAGE" ? (
              <GarageView onShopForSlot={handleShopForSlot} />
            ) : phase === "MAP" ? (
              <RouteMap />
            ) : phase === "RUNNER" ? (
              <RunnerView />
            ) : phase === "SHOP" ? (
              <PartsCounter
                initialSlotFilter={shopSlotFilter}
                onClearSlotFilter={() => setShopSlotFilter(null)}
              />
            ) : phase === "DRAG" ? (
              <DragView />
            ) : phase === "JOBS" ? (
              <ContractsBoard />
            ) : (
              <CraigslistMarket />
            )}
          </div>
        </div>
      </div>

      {/* Bottom Arcade Dock (Mobile Only, hidden while actively driving) */}
      {!hideChrome && (
        <nav
          aria-label="Game modes"
          className="grid shrink-0 grid-cols-7 border-t border-cream/15 bg-[#141210] pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          {PHASE_TABS.map(({ phase: tabPhase, shortLabel, icon: Icon }) => {
            const active = phase === tabPhase;
            return (
              <button
                key={tabPhase}
                type="button"
                onClick={() => switchStation(tabPhase)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 px-1 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
                  active
                    ? "border-t-amber bg-[#1F1C16] text-amber"
                    : "border-t-transparent text-ink-muted-dark hover:text-cream"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="truncate">{shortLabel}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* In-Game Pause / Options Menu */}
      {pauseOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Game pause menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setPauseOpen(false);
              setConfirmingReset(false);
            }
          }}
        >
          <div className="w-full max-w-sm rounded-[2px] border-2 border-amber bg-[#141210] p-6 text-cream">
            <div className="mb-5 flex items-center justify-between border-b border-cream/15 pb-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-amber">
                  Paused
                </p>
                <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-cream">
                  Ran When Parked
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPauseOpen(false);
                  setConfirmingReset(false);
                }}
                aria-label="Resume game"
                className="rounded-[2px] border border-cream/20 p-1.5 text-cream hover:border-amber hover:text-amber"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setPauseOpen(false);
                  setConfirmingReset(false);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-[2px] border-2 border-amber bg-amber py-3 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#0D0C0A] transition-colors hover:bg-amber-bright"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Resume Game
              </button>

              <button
                type="button"
                onClick={() => {
                  setPauseOpen(false);
                  setConfirmingReset(false);
                  setShowTitleScreen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-[2px] border border-cream/25 bg-[#0D0C0A] py-3 font-mono text-xs font-bold uppercase tracking-[0.14em] text-cream transition-colors hover:border-amber hover:text-amber"
              >
                Title Screen
              </button>

              {confirmingReset ? (
                <div className="rounded-[2px] border border-red-500/80 bg-red-950/40 p-3 text-center">
                  <p className="mb-2.5 font-mono text-xs font-bold uppercase text-red-200">
                    Wipe all cash, rep &amp; bikes?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetSave();
                        setConfirmingReset(false);
                        setPauseOpen(false);
                      }}
                      className="rounded-[2px] bg-red-600 py-2 font-mono text-xs font-bold uppercase text-white hover:bg-red-500"
                    >
                      Confirm Wipe
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingReset(false)}
                      className="rounded-[2px] border border-cream/25 bg-[#0D0C0A] py-2 font-mono text-xs font-bold uppercase text-cream hover:border-cream/50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-[2px] border border-red-500/40 bg-[#0D0C0A] py-3 font-mono text-xs font-bold uppercase tracking-[0.14em] text-red-300 transition-colors hover:border-red-500 hover:bg-red-950/40"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Wipe Save Data
                </button>
              )}

              <Link
                href="/"
                className="flex w-full items-center justify-center gap-2 rounded-[2px] border border-cream/15 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.14em] text-ink-muted-dark transition-colors hover:border-cream/40 hover:text-cream"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Exit to Pedal Code Army
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Mechanic Career Trophy Room & Fleet Wall Modal */}
      <CareerModal open={careerOpen} onClose={() => setCareerOpen(false)} />

      {/* Post-Ride Summary Modal */}
      {lastRideSummary && (
        <RideSummaryModal
          summary={lastRideSummary}
          onClose={() => {
            dismissRideSummary();
            setPhase("GARAGE");
          }}
        />
      )}
    </div>
  );
}
