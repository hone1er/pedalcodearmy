"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Droplets,
  Eye,
  Flame,
  Gauge,
  Lock,
  MapPin,
  Minus,
  Package,
  Paintbrush,
  Play,
  Plus,
  Power,
  RotateCcw,
  ShoppingBag,
  Sliders,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import {
  PulseSynth,
  loadSimMutedPreference,
} from "@/lib/simulator/audio/pulse-synth";
import { playUiSfx, triggerHaptic } from "@/lib/simulator/audio/ui-sfx";
import type {
  HotspotId,
  PartSlot,
  PartSpec,
  PlugColor,
  ToolReading,
} from "@/lib/simulator/contract";
import {
  getCustomerJobById,
  isCustomerBikeId,
} from "@/lib/simulator/contracts/jobs";
import { DIAGNOSTIC_TOOLS, getToolById } from "@/lib/simulator/diagnostics/tools";
import { computeBuildStats } from "@/lib/simulator/economy/build-stats";
import {
  getPartById,
  PARTS_CATALOG,
  SERVICEABLE_SLOTS,
} from "@/lib/simulator/economy/catalog";
import {
  getActiveBike,
  simStore,
  useSimStore,
} from "@/lib/simulator/store/sim-store";
import { DynoBench } from "./dyno-bench";
import { MopedWorkbench } from "./moped-workbench";
import { PlugViewer } from "./plug-viewer";

const PAINT_LIVERIES: Array<{
  name: string;
  colorHex: string;
  accentHex: string;
}> = [
  { name: "East Bay Gold", colorHex: "#EAB308", accentHex: "#18181B" },
  { name: "Puch Racing Red", colorHex: "#DC2626", accentHex: "#F5F5F4" },
  { name: "Stealth Cafe", colorHex: "#18181B", accentHex: "#E09F1F" },
  { name: "Caldecott Cobalt", colorHex: "#2563EB", accentHex: "#E5E7EB" },
  { name: "Temescal Mint", colorHex: "#10B981", accentHex: "#FAFAF9" },
  { name: "Safety Cone", colorHex: "#EA580C", accentHex: "#18181B" },
  { name: "Oxblood Vintage", colorHex: "#991B1B", accentHex: "#F5F5F4" },
  { name: "Alameda Cream", colorHex: "#E7E5E4", accentHex: "#DC2626" },
];

const HOTSPOT_LABELS: Record<HotspotId, string> = {
  "spark-plug": "Spark Plug",
  cylinder: "Cylinder",
  carburetor: "Carburetor",
  "intake-gasket": "Intake Gasket",
  "fuel-filter": "Fuel Filter",
  exhaust: "Exhaust",
  ignition: "Ignition",
  clutch: "Clutch",
  "gas-tank": "Gas Tank",
  "rear-wheel": "Rear Wheel",
};

const HARDWARE_SLOTS: Array<{ slot: PartSlot; label: string }> = [
  { slot: "spark-plug", label: "Spark Plug" },
  { slot: "carburetor", label: "Carburetor" },
  { slot: "exhaust", label: "Exhaust Pipe" },
  { slot: "cylinder", label: "Cylinder Kit" },
  { slot: "air-filter", label: "Air Filter" },
  { slot: "fuel-filter", label: "Fuel Filter" },
  { slot: "ignition", label: "Ignition" },
  { slot: "intake-gasket", label: "Intake Gasket" },
  { slot: "clutch", label: "Clutch" },
  { slot: "belt", label: "Drive Belt" },
];

const HARDWARE_SLOT_SET = new Set<PartSlot>(HARDWARE_SLOTS.map((s) => s.slot));

const NEEDLE_CLIPS: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];

type InspectorTab = "tune" | "parts" | "dyno" | "log";

function severityStyles(severity: ToolReading["severity"]): string {
  if (severity === "danger") {
    return "border-red-500/70 bg-red-950/35 text-red-100";
  }
  if (severity === "clue") {
    return "border-amber/70 bg-amber/10 text-amber-100";
  }
  return "border-emerald-500/60 bg-emerald-950/30 text-emerald-100";
}

export interface GarageViewProps {
  onShopForSlot?: (slot: PartSlot) => void;
}

export function GarageView({ onShopForSlot }: GarageViewProps) {
  const store = useSimStore();
  const {
    save,
    standTest,
    selectedTool,
    lastToolReading,
    plugViewerColor,
    garageFuelDrip,
    bikeVerdict,
    jetRange,
    selectTool,
    runToolOnHotspot,
    closePlugViewer,
    installPart,
    setMainJet,
    setNeedleClip,
    setIdleScrew,
    toggleKillSwitch,
    addPremixOil,
    cleanAirFilter,
    cleanCarburetor,
    customizeBike,
    deliverCustomerJob,
    abandonCustomerJob,
    recordDynoPeakHp,
    startStandTest,
    stopStandTest,
    setStandInput,
    kickStandTest,
    setPhase,
  } = store;

  const bike = getActiveBike(save);
  const buildStats = useMemo(() => computeBuildStats(bike), [bike]);

  const [localPlugPreview, setLocalPlugPreview] = useState<PlugColor | null>(
    null,
  );
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("tune");
  const [logSubTab, setLogSubTab] = useState<"journal" | "badges">("journal");
  const [journalScope, setJournalScope] = useState<"bike" | "fleet">("bike");
  const [workOrderDismissed, setWorkOrderDismissed] = useState(false);
  const [blippingStand, setBlippingStand] = useState(false);
  const [paintBoothOpen, setPaintBoothOpen] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState(bike.nickname);

  useEffect(() => {
    setNicknameDraft(bike.nickname);
  }, [bike.id, bike.nickname]);
  const [muted, setMuted] = useState(() => loadSimMutedPreference());
  const synthRef = useRef<PulseSynth | null>(null);

  const ensureSynth = useCallback(() => {
    synthRef.current ??= new PulseSynth(loadSimMutedPreference());
    synthRef.current.setPaused(false);
    synthRef.current.unlock();
    return synthRef.current;
  }, []);

  useEffect(() => {
    return () => {
      synthRef.current?.destroy();
      synthRef.current = null;
    };
  }, []);

  const isStandActive = Boolean(standTest);
  useEffect(() => {
    if (!isStandActive) {
      setBlippingStand(false);
      synthRef.current?.update(null);
      return;
    }
    const synth = ensureSynth();
    const unsubEvents = simStore.subscribeEvents((ev) => {
      synth.playEvent(ev);
    });
    let rafId = 0;
    const tick = () => {
      synth.update(simStore.getLatestStandSnapshot());
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    const onVisibility = () => {
      synth.setPaused(document.hidden);
    };
    const onBlur = () => {
      setBlippingStand(false);
      setStandInput({ throttle: 0 });
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);

    return () => {
      window.cancelAnimationFrame(rafId);
      unsubEvents();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      synth.update(null);
      setStandInput({ throttle: 0 });
    };
  }, [ensureSynth, isStandActive, setStandInput]);

  useEffect(() => {
    if (!isStandActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable ||
          target.closest('[role="dialog"]'))
      ) {
        return;
      }
      if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        ensureSynth();
        kickStandTest();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [ensureSynth, isStandActive, kickStandTest]);

  const activeToolSpec = getToolById(selectedTool);
  const hasStethoscope = save.upgrades.includes("tool-stethoscope");
  const hasTach = save.upgrades.includes("gauge-tach");
  const hasChtGauge = save.upgrades.includes("gauge-cht");

  // Owned main jets (+ currently installed jet) sorted numerically
  const ownedJetsMap = new Map<number, string>();
  const installedJetPart = getPartById(bike.parts["main-jet"]);
  if (installedJetPart?.jetSize) {
    ownedJetsMap.set(installedJetPart.jetSize, installedJetPart.id);
  } else {
    ownedJetsMap.set(bike.tuning.mainJet, bike.parts["main-jet"]);
  }

  for (const partId of save.inventory) {
    const part = getPartById(partId);
    if (part?.slot === "main-jet" && typeof part.jetSize === "number") {
      ownedJetsMap.set(part.jetSize, part.id);
    }
  }
  const ownedJetSizes = Array.from(ownedJetsMap.keys()).sort((a, b) => a - b);
  const currentJetIndex = ownedJetSizes.indexOf(bike.tuning.mainJet);

  const handleSetMainJet = (size: number) => {
    const prev = bike.tuning.mainJet;
    setMainJet(size);
    if (size !== prev && ownedJetsMap.has(size)) {
      ensureSynth().playGarage("jet-click");
    }
  };

  const handleStepJet = (delta: -1 | 1) => {
    if (ownedJetSizes.length <= 1) return;
    const baseIndex = currentJetIndex === -1 ? 0 : currentJetIndex;
    const nextIndex = Math.max(
      0,
      Math.min(ownedJetSizes.length - 1, baseIndex + delta),
    );
    const nextSize = ownedJetSizes[nextIndex];
    if (typeof nextSize === "number" && nextSize !== bike.tuning.mainJet) {
      handleSetMainJet(nextSize);
    }
  };

  const handleSetNeedleClip = (clip: 1 | 2 | 3 | 4 | 5) => {
    setNeedleClip(clip);
    ensureSynth().playGarage("jet-click");
  };

  const handleSetIdleScrew = (turns: number) => {
    setIdleScrew(turns);
    ensureSynth().playGarage("jet-click");
  };

  const handleStepIdleScrew = (delta: number) => {
    const next = Math.round((bike.tuning.idleScrew + delta) * 4) / 4;
    const clamped = Math.max(0.5, Math.min(3.0, next));
    handleSetIdleScrew(clamped);
  };

  const handleToggleKillSwitch = () => {
    toggleKillSwitch();
    ensureSynth().playGarage("switch-flip");
    triggerHaptic("tap");
  };

  const handleAddPremixOil = () => {
    addPremixOil();
    ensureSynth().playGarage("oil-pour");
    triggerHaptic("success");
  };

  const handleCleanAirFilter = () => {
    cleanAirFilter();
    ensureSynth().playGarage("clean-scrub");
    triggerHaptic("tap");
  };

  const handleCleanCarburetor = () => {
    cleanCarburetor();
    ensureSynth().playGarage("clean-scrub");
    triggerHaptic("tap");
  };

  const handleInstallPart = (partId: string) => {
    if (!installPart(partId)) return;
    ensureSynth().playGarage("install");
    triggerHaptic("success");
  };

  const handleHotspotClick = (hotspot: HotspotId) => {
    const synth = ensureSynth();
    const reading = runToolOnHotspot(hotspot);
    if (!reading) return;
    const spec = getToolById(reading.tool);
    if (!spec?.validHotspots.includes(hotspot)) {
      synth.playUi("error-buzz");
      return;
    }
    triggerHaptic("tap");
    if (reading.tool === "plug-chop") {
      synth.playGarage("plug-pull");
    } else if (reading.tool === "carb-spray") {
      synth.playGarage("carb-spray");
    } else if (reading.tool === "compression-gauge") {
      synth.playGarage("compression-kick");
    } else if (reading.tool === "spark-tester") {
      synth.playGarage("spark-snap", { sparkQuality: reading.sparkQuality });
    } else {
      synth.playUi("tab-click");
    }
  };

  const handleToggleMute = () => {
    const synth = ensureSynth();
    setMuted(synth.toggleMute());
  };

  const effectivePlugColor = plugViewerColor ?? localPlugPreview;
  const recentJournal = [...save.journal].reverse();
  const bikeById = new Map(save.bikes.map((b) => [b.id, b]));
  const visibleJournal =
    journalScope === "bike"
      ? recentJournal.filter((j) => j.bikeId === bike.id)
      : recentJournal;

  // Latest observable symptom/clue for the active bike (never reads bike.faults)
  const latestBikeSymptom = recentJournal.find(
    (j) =>
      j.bikeId === bike.id &&
      (j.category === "observation" || j.category === "tool"),
  );

  const workOrderSteps = [
    {
      id: "ride",
      label: "Take a shakedown ride",
      done: save.stats.totalRides >= 1,
    },
    {
      id: "tool",
      label: "Run a diagnostic tool",
      done: save.journal.some((j) => j.category === "tool"),
    },
    {
      id: "wrench",
      label: "Wrench or tune a part",
      done: save.stats.totalFixes >= 1 || bike.tuning.mainJet !== 72,
    },
    {
      id: "clear",
      label: "Fix a fault or clear a route",
      done:
        save.badges.some((b) => b.id === "first-fix") ||
        save.completedRoutes.length >= 1,
    },
  ];
  const workOrderCompletedCount = workOrderSteps.filter((s) => s.done).length;
  const showWorkOrder =
    !workOrderDismissed && workOrderCompletedCount < workOrderSteps.length;

  // Count hardware spares in the toolbox that fit the active bike (excluding main jets)
  const hardwareSparesCount = save.inventory.reduce((count, partId) => {
    const part = getPartById(partId);
    if (!part || !HARDWARE_SLOT_SET.has(part.slot)) return count;
    if (
      part.compatibleMakes !== "all" &&
      !part.compatibleMakes.includes(bike.make)
    ) {
      return count;
    }
    const isInstalled = bike.parts[part.slot] === part.id;
    if (isInstalled && !SERVICEABLE_SLOTS.includes(part.slot)) return count;
    return count + 1;
  }, 0);

  const statMeters = [
    {
      label: "Speed",
      value: buildStats.speed,
      barClass: "bg-amber",
      textClass: "text-amber",
    },
    {
      label: "Torque",
      value: buildStats.torque,
      barClass: "bg-cyan-400",
      textClass: "text-cyan-300",
    },
    {
      label: "Cooling",
      value: buildStats.cooling,
      barClass: buildStats.cooling < 45 ? "bg-red-500" : "bg-emerald-400",
      textClass: buildStats.cooling < 45 ? "text-red-400" : "text-emerald-300",
    },
    {
      label: "Reliab.",
      value: buildStats.reliability,
      barClass: buildStats.reliability < 45 ? "bg-red-500" : "bg-cream",
      textClass: buildStats.reliability < 45 ? "text-red-400" : "text-cream",
    },
  ];

  const activeCustomerJob =
    isCustomerBikeId(bike.id) && save.activeJobId
      ? getCustomerJobById(save.activeJobId)
      : undefined;

  return (
    <div className="space-y-4">
      {/* Active Customer Repair Job Ticket Banner */}
      {activeCustomerJob && (
        <section
          aria-label="Customer repair contract on lift"
          className="rounded-[2px] border-2 border-amber bg-[#191610] px-4 py-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber">
                <span>CUSTOMER REPAIR JOB</span>
                <span className="text-cream/40">·</span>
                <span className="text-cream/85">{activeCustomerJob.customerName}</span>
                <span className="text-cream/40">·</span>
                <span className="text-emerald-400">+${activeCustomerJob.rewardCash}</span>
                <span className="text-cyan-300">+{activeCustomerJob.rewardRep} REP</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-cream/90">
                &ldquo;{activeCustomerJob.complaint}&rdquo;
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const res = deliverCustomerJob();
                  if (res.passed) {
                    playUiSfx("buy-register");
                    triggerHaptic("success");
                  } else {
                    playUiSfx("error-buzz");
                    triggerHaptic("impact");
                  }
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border-2 border-emerald-400 bg-emerald-400 px-3.5 py-1.5 font-mono text-xs font-bold uppercase text-[#0D0C0A] hover:bg-emerald-300 sm:min-h-0"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Deliver &amp; Test-Run
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiSfx("tab-click");
                  abandonCustomerJob();
                }}
                className="rounded-[2px] border border-red-500/50 bg-red-950/40 px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase text-red-200 hover:bg-red-900/60"
              >
                Drop
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Compact Dismissible Onboarding Work Order */}
      {showWorkOrder && (
        <section
          aria-label="Garage work order checklist"
          className="rounded-[2px] border border-cyan-500/40 bg-[#121618] px-3.5 py-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardList
                className="h-3.5 w-3.5 text-cyan-300"
                aria-hidden="true"
              />
              <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-300">
                Work Order · {workOrderCompletedCount}/4
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setWorkOrderDismissed(true)}
              aria-label="Dismiss garage work order"
              className="rounded-[2px] border border-cream/15 bg-[#0D0C0A] p-1 text-ink-muted-dark hover:border-cyan-400 hover:text-cream"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
            {workOrderSteps.map((step, idx) => (
              <div
                key={step.id}
                className={`flex items-center gap-2 rounded-[2px] border px-2.5 py-1.5 font-mono text-[11px] ${
                  step.done
                    ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-300 line-through opacity-75"
                    : "border-cream/10 bg-[#0A0908] text-cream/85"
                }`}
              >
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${
                    step.done ? "text-emerald-400" : "text-cream/25"
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">
                  {idx + 1}. {step.label}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Split-Screen Mechanic's Bay */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* LEFT BAY (7 cols): Symptoms Strip + Workbench & Docked Stand Test + Tool Belt + Readout */}
        <div className="space-y-3.5 xl:col-span-7">
          {/* Last Ride Symptoms / Status Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-cream/15 bg-[#141210] px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <Activity
                className={`h-4 w-4 shrink-0 ${
                  bikeVerdict === "acting-up"
                    ? "text-amber"
                    : bikeVerdict === "ran-clean"
                      ? "text-emerald-400"
                      : "text-cyan-400"
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted-dark">
                    Bay Diagnostic Status
                  </span>
                  <span
                    className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                      bikeVerdict === "acting-up"
                        ? "bg-amber/20 text-amber"
                        : bikeVerdict === "ran-clean"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-cyan-500/20 text-cyan-300"
                    }`}
                  >
                    {bikeVerdict === "acting-up"
                      ? "Acting Up"
                      : bikeVerdict === "ran-clean"
                        ? "Ran Clean"
                        : "Untested"}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-cream/85">
                  {latestBikeSymptom ? (
                    <>
                      <strong className="text-cream">
                        {latestBikeSymptom.title}:
                      </strong>{" "}
                      {latestBikeSymptom.body}
                    </>
                  ) : (
                    "Roll out on a shakedown or fire it up on the center stand to hear how it runs."
                  )}
                </p>
              </div>
            </div>

            {(!bike.tuning.hasPremixOil || bike.tuning.killSwitchOn) && (
              <div className="flex shrink-0 items-center gap-1.5">
                {bike.tuning.killSwitchOn && (
                  <button
                    type="button"
                    onClick={handleToggleKillSwitch}
                    className="rounded-[2px] border border-red-500/70 bg-red-950/60 px-2 py-1 font-mono text-[10px] font-bold uppercase text-red-200 hover:bg-red-900"
                  >
                    Kill: OFF → Flip RUN
                  </button>
                )}
                {!bike.tuning.hasPremixOil && (
                  <button
                    type="button"
                    onClick={handleAddPremixOil}
                    className="rounded-[2px] border border-red-500/70 bg-red-950/60 px-2 py-1 font-mono text-[10px] font-bold uppercase text-red-200 hover:bg-red-900"
                  >
                    No Oil → Add 2T
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Interactive Moped Workbench + Docked Center-Stand Engine Test */}
          <div className="overflow-hidden rounded-[2px] border border-cream/15 bg-[#141210]">
            <MopedWorkbench
              bike={bike}
              selectedTool={selectedTool}
              garageFuelDrip={garageFuelDrip}
              bikeVerdict={bikeVerdict}
              standTest={standTest}
              lastHotspot={lastToolReading?.hotspot ?? null}
              onHotspotClick={handleHotspotClick}
            />

            {/* Docked Center-Stand Test Console Bar */}
            <section
              aria-label="Center stand engine test"
              className="border-t border-cream/15 bg-[#100E0C] px-3.5 py-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Flame
                    className={`h-4 w-4 ${
                      standTest?.engineRunning
                        ? "animate-pulse text-emerald-400"
                        : "text-amber"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-cream">
                    Center-Stand Test
                  </span>
                  {standTest && (
                    <span
                      className={`rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        standTest.engineRunning
                          ? "border-emerald-500/60 bg-emerald-950/60 text-emerald-300"
                          : "border-amber/60 bg-amber/15 text-amber"
                      }`}
                    >
                      {standTest.engineRunning ? "RUNNING" : "STALLED / OFF"}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={muted ? "Unmute garage audio" : "Mute garage audio"}
                    className="rounded-[2px] border border-cream/15 bg-[#0A0908] p-1.5 text-cream/80 hover:border-amber hover:text-amber"
                  >
                    {muted ? (
                      <VolumeX className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      ensureSynth();
                      if (standTest) {
                        stopStandTest();
                      } else {
                        startStandTest();
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-[2px] border px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                      standTest
                        ? "border-red-500/80 bg-red-950/70 text-red-200 hover:bg-red-900"
                        : "border-amber bg-amber text-[#0D0C0A] hover:bg-amber-bright"
                    }`}
                  >
                    {standTest ? (
                      <>
                        <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                        Kill Stand
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                        Fire It Up
                      </>
                    )}
                  </button>
                </div>
              </div>

              {standTest ? (
                <div className="mt-2.5 space-y-2 border-t border-cream/10 pt-2.5">
                  <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        ensureSynth();
                        kickStandTest();
                      }}
                      disabled={standTest.engineRunning || standTest.seizedHard}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border border-amber bg-amber px-3 py-1.5 font-mono text-xs font-bold uppercase text-[#0D0C0A] hover:bg-amber-bright disabled:cursor-not-allowed disabled:border-cream/10 disabled:bg-[#1B1916] disabled:text-ink-muted-dark sm:min-h-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Kick [R]
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        ensureSynth();
                        setStandInput({ choke: !standTest.choke });
                      }}
                      aria-pressed={standTest.choke}
                      className={`min-h-[40px] rounded-[2px] border px-3 py-1.5 font-mono text-xs font-bold uppercase transition-colors sm:min-h-0 ${
                        standTest.choke
                          ? "border-cyan-400 bg-cyan-400 text-[#0D0C0A]"
                          : "border-cream/20 bg-[#0A0908] text-cream hover:border-cyan-400"
                      }`}
                    >
                      Choke: {standTest.choke ? "ON" : "OFF"}
                    </button>

                    <button
                      type="button"
                      onContextMenu={(e) => e.preventDefault()}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        ensureSynth();
                        try {
                          e.currentTarget.setPointerCapture(e.pointerId);
                        } catch {
                          // ignore synthetic event
                        }
                        setBlippingStand(true);
                        setStandInput({ throttle: 0.75 });
                      }}
                      onPointerUp={() => {
                        setBlippingStand(false);
                        setStandInput({ throttle: 0 });
                      }}
                      onPointerCancel={() => {
                        setBlippingStand(false);
                        setStandInput({ throttle: 0 });
                      }}
                      onLostPointerCapture={() => {
                        setBlippingStand(false);
                        setStandInput({ throttle: 0 });
                      }}
                      className={`col-span-2 min-h-[44px] touch-none rounded-[2px] border px-4 py-1.5 font-mono text-xs font-bold uppercase transition-colors sm:col-span-1 sm:min-h-0 ${
                        blippingStand
                          ? "border-emerald-400 bg-emerald-400 text-[#0D0C0A]"
                          : "border-amber/70 bg-[#0A0908] text-amber hover:bg-amber/15"
                      }`}
                    >
                      Hold: Blip Throttle
                    </button>

                    <div className="ml-auto flex flex-wrap items-center gap-1.5">
                      {hasTach && (
                        <div
                          className="rounded-[2px] border border-cream/15 bg-[#0A0908] px-2 py-1 text-xs font-bold tabular-nums text-cyan-300"
                          style={{
                            fontFamily:
                              "var(--font-orbitron), Orbitron, monospace",
                          }}
                        >
                          {Math.round(standTest.rpm)} RPM
                        </div>
                      )}
                      {hasChtGauge && (
                        <div
                          className={`rounded-[2px] border bg-[#0A0908] px-2 py-1 text-xs font-bold tabular-nums ${
                            standTest.chtC >= 190
                              ? "border-red-500/70 text-red-300"
                              : "border-cream/15 text-amber"
                          }`}
                          style={{
                            fontFamily:
                              "var(--font-orbitron), Orbitron, monospace",
                          }}
                        >
                          {Math.round(standTest.chtC)}&deg;C
                        </div>
                      )}
                      {!hasTach && !hasChtGauge && (
                        <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted-dark">
                          Listen to idle &amp; rev
                        </span>
                      )}
                    </div>
                  </div>

                  {standTest.captions.length > 0 && (
                    <p className="rounded-[2px] border border-amber/30 bg-[#0A0908] px-2.5 py-1.5 font-mono text-xs font-bold text-amber">
                      {standTest.captions[standTest.captions.length - 1]?.text}
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-1 text-xs text-ink-muted-dark">
                  Kick it over on the stand and blip the throttle to hear rich
                  four-stroking, air-leak idle hunting, or crisp 2-stroke braaap.
                </p>
              )}
            </section>
          </div>

          {/* Diagnostic Tool Belt */}
          <section
            aria-label="Diagnostic tool tray"
            className="rounded-[2px] border border-cream/15 bg-[#141210] p-3.5"
          >
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-amber">
                Diagnostic Tool Belt
              </h2>
              <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted-dark">
                Select tool → Click hotspot on moped
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {DIAGNOSTIC_TOOLS.map((tool) => {
                const isSelected = selectedTool === tool.id;
                const locked = Boolean(
                  tool.requiresStethoscope && !hasStethoscope,
                );
                return (
                  <button
                    key={tool.id}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      playUiSfx("tab-click");
                      triggerHaptic("tap");
                      selectTool(tool.id);
                    }}
                    aria-pressed={isSelected}
                    title={
                      locked
                        ? "Buy the Mechanic's Stethoscope at the Parts Shop to unlock"
                        : tool.description
                    }
                    className={`flex flex-col items-start justify-between rounded-[2px] border px-2.5 py-2 text-left transition-colors ${
                      locked
                        ? "cursor-not-allowed border-cream/10 bg-[#0E0D0B] text-ink-muted-dark/60"
                        : isSelected
                          ? "border-amber bg-amber text-[#0D0C0A]"
                          : "border-cream/15 bg-[#0A0908] text-cream hover:border-amber/60 hover:text-amber"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="font-mono text-[11px] font-bold uppercase leading-tight">
                        {tool.shortLabel}
                      </span>
                      {locked && (
                        <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <span
                      className={`mt-0.5 line-clamp-1 text-[10px] ${
                        isSelected ? "text-[#0D0C0A]/75" : "text-ink-muted-dark"
                      }`}
                    >
                      {locked ? "Needs Stethoscope" : tool.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeToolSpec && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-cream/10 bg-[#0A0908] px-3 py-2 text-xs">
                <p className="text-cream/85">
                  <strong className="text-amber">{activeToolSpec.name}:</strong>{" "}
                  {activeToolSpec.description}
                </p>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  Targets:{" "}
                  {activeToolSpec.validHotspots
                    .map((h) => HOTSPOT_LABELS[h])
                    .join(", ")}
                </span>
              </div>
            )}
          </section>

          {/* Live Diagnostic Readout */}
          <section
            aria-label="Live diagnostic readout"
            aria-live="polite"
            className="rounded-[2px] border border-cream/15 bg-[#141210] p-3.5"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-amber">
                Diagnostic Readout
              </h2>
              {lastToolReading?.plugColor && (
                <button
                  type="button"
                  onClick={() =>
                    setLocalPlugPreview(lastToolReading.plugColor ?? null)
                  }
                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-amber/70 bg-amber/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-amber transition-colors hover:bg-amber hover:text-[#0D0C0A]"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Inspect Plug
                </button>
              )}
            </div>

            {lastToolReading ? (
              <div
                className={`rounded-[2px] border p-3.5 ${severityStyles(lastToolReading.severity)}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-wider">
                  <span className="rounded-[2px] border border-current/30 bg-black/40 px-2 py-0.5">
                    {getToolById(lastToolReading.tool)?.name ??
                      lastToolReading.tool}{" "}
                    → {HOTSPOT_LABELS[lastToolReading.hotspot]}
                  </span>
                  <span>
                    {lastToolReading.severity === "danger"
                      ? "CRITICAL"
                      : lastToolReading.severity === "clue"
                        ? "CLUE"
                        : "CHECKS OUT OK"}
                  </span>
                </div>

                <h3 className="mt-2 font-display text-xl font-bold uppercase tracking-wide text-cream">
                  {lastToolReading.headline}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-cream/85 sm:text-sm">
                  {lastToolReading.detail}
                </p>

                {/* Instrument Readout Widgets */}
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {lastToolReading.sparkQuality && (
                    <div className="flex items-center gap-2 rounded-[2px] border border-cream/15 bg-[#0A0908] px-3 py-2">
                      <Zap
                        className={`h-4 w-4 ${
                          lastToolReading.sparkQuality === "fat-blue"
                            ? "text-cyan-400"
                            : lastToolReading.sparkQuality === "weak-orange"
                              ? "text-amber"
                              : "text-red-500"
                        }`}
                        aria-hidden="true"
                      />
                      <div>
                        <span className="block font-mono text-[9px] uppercase text-ink-muted-dark">
                          Spark Tester
                        </span>
                        <span
                          className={`font-mono text-xs font-bold uppercase ${
                            lastToolReading.sparkQuality === "fat-blue"
                              ? "text-cyan-300"
                              : lastToolReading.sparkQuality === "weak-orange"
                                ? "text-amber"
                                : "text-red-400"
                          }`}
                        >
                          {lastToolReading.sparkQuality === "fat-blue"
                            ? "Fat Blue Arc"
                            : lastToolReading.sparkQuality === "weak-orange"
                              ? "Weak Orange"
                              : "No Spark"}
                        </span>
                      </div>
                    </div>
                  )}

                  {typeof lastToolReading.compressionPsi === "number" && (
                    <div className="min-w-[190px] flex-1 rounded-[2px] border border-cream/15 bg-[#0A0908] px-3 py-2">
                      <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase">
                        <span className="inline-flex items-center gap-1 text-cream/80">
                          <Gauge className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
                          Compression
                        </span>
                        <span
                          className={`tabular-nums ${
                            lastToolReading.compressionPsi >= 95
                              ? "text-emerald-400"
                              : lastToolReading.compressionPsi >= 75
                                ? "text-amber"
                                : "text-red-400"
                          }`}
                          style={{
                            fontFamily:
                              "var(--font-orbitron), Orbitron, monospace",
                          }}
                        >
                          {Math.round(lastToolReading.compressionPsi)} PSI
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-[1px] bg-cream/10">
                        <div
                          className={`h-full transition-all ${
                            lastToolReading.compressionPsi >= 95
                              ? "bg-emerald-400"
                              : lastToolReading.compressionPsi >= 75
                                ? "bg-amber"
                                : "bg-red-500"
                          }`}
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(
                                4,
                                (lastToolReading.compressionPsi / 150) * 100,
                              ),
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {typeof lastToolReading.rpmDelta === "number" && (
                    <div className="flex items-center gap-2 rounded-[2px] border border-cream/15 bg-[#0A0908] px-3 py-2">
                      <Flame
                        className={`h-4 w-4 ${
                          Math.abs(lastToolReading.rpmDelta) >= 150
                            ? "text-red-400"
                            : "text-emerald-400"
                        }`}
                        aria-hidden="true"
                      />
                      <div>
                        <span className="block font-mono text-[9px] uppercase text-ink-muted-dark">
                          Carb Spray Idle Delta
                        </span>
                        <span
                          className={`font-mono text-xs font-bold uppercase tabular-nums ${
                            Math.abs(lastToolReading.rpmDelta) >= 150
                              ? "text-red-300"
                              : "text-emerald-300"
                          }`}
                        >
                          {lastToolReading.rpmDelta > 0 ? "+" : ""}
                          {Math.round(lastToolReading.rpmDelta)} RPM{" "}
                          {Math.abs(lastToolReading.rpmDelta) >= 150
                            ? "(AIR LEAK)"
                            : "(SEALED)"}
                        </span>
                      </div>
                    </div>
                  )}

                  {lastToolReading.dripRate && (
                    <div className="flex items-center gap-2 rounded-[2px] border border-cream/15 bg-[#0A0908] px-3 py-2">
                      <Droplets
                        className={`h-4 w-4 ${
                          lastToolReading.dripRate === "steady"
                            ? "text-emerald-400"
                            : lastToolReading.dripRate === "trickle"
                              ? "text-amber"
                              : "text-red-400"
                        }`}
                        aria-hidden="true"
                      />
                      <div>
                        <span className="block font-mono text-[9px] uppercase text-ink-muted-dark">
                          Fuel Flow
                        </span>
                        <span
                          className={`font-mono text-xs font-bold uppercase ${
                            lastToolReading.dripRate === "steady"
                              ? "text-emerald-300"
                              : lastToolReading.dripRate === "trickle"
                                ? "text-amber"
                                : "text-red-400"
                          }`}
                        >
                          {lastToolReading.dripRate === "steady"
                            ? "Steady Stream"
                            : lastToolReading.dripRate === "trickle"
                              ? "Weak Trickle"
                              : "Clogged"}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-[2px] border border-dashed border-cream/15 bg-[#0A0908] p-3.5 text-xs text-ink-muted-dark">
                Pick a diagnostic tool above — like{" "}
                <strong className="text-amber">Plug Chop</strong>,{" "}
                <strong className="text-amber">Spark Tester</strong>, or{" "}
                <strong className="text-amber">Carb Spray</strong> — and click a
                glowing pin on the moped to inspect it.
              </div>
            )}
          </section>
        </div>

        {/* RIGHT BAY (5 cols): Live Build Telemetry + Paint Booth + 4-Tab Console Inspector */}
        <div className="space-y-3.5 xl:col-span-5">
          {/* Live Build Telemetry + Paint Booth + Roll Out CTA */}
          <section
            aria-label="Build telemetry and launch"
            className="rounded-[2px] border border-cream/15 bg-[#141210] p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted-dark">
                  Build Telemetry
                </p>
                <h2 className="truncate font-display text-2xl font-extrabold uppercase leading-tight tracking-wide text-cream">
                  {bike.nickname}
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playUiSfx("tab-click");
                    setPaintBoothOpen((v) => !v);
                  }}
                  aria-expanded={paintBoothOpen}
                  title="Customize paint & nickname"
                  className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                    paintBoothOpen
                      ? "border-cyan-400 bg-cyan-950/50 text-cyan-200"
                      : "border-cream/20 bg-[#0A0908] text-cream/85 hover:border-amber hover:text-amber"
                  }`}
                >
                  <Paintbrush className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Paint</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhase("MAP")}
                  className="inline-flex items-center gap-2 rounded-[2px] border-2 border-amber bg-amber px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#0D0C0A] transition-colors hover:bg-amber-bright"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  Roll Out
                </button>
              </div>
            </div>

            {/* Inline Bay Spray Booth & Nameplate */}
            {paintBoothOpen && (
              <div className="mt-3 space-y-2.5 rounded-[2px] border border-cyan-500/40 bg-[#0A0908] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-300">
                    Bay Spray Booth &amp; Nameplate
                  </span>
                  <button
                    type="button"
                    onClick={() => setPaintBoothOpen(false)}
                    aria-label="Close paint booth"
                    className="text-ink-muted-dark hover:text-cream"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    customizeBike({ nickname: nicknameDraft });
                    playUiSfx("tab-click");
                    triggerHaptic("tap");
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    maxLength={32}
                    value={nicknameDraft}
                    onChange={(e) => setNicknameDraft(e.target.value)}
                    aria-label="Moped nickname"
                    placeholder="Bike nickname…"
                    className="min-w-0 flex-1 rounded-[2px] border border-cream/20 bg-[#141210] px-2.5 py-1.5 font-mono text-xs text-cream focus:border-amber focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-[2px] border border-amber bg-amber px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[#0D0C0A] hover:bg-amber-bright"
                  >
                    Rename
                  </button>
                </form>
                <div className="grid grid-cols-4 gap-1.5">
                  {PAINT_LIVERIES.map((livery) => {
                    const selected =
                      bike.colorHex.toLowerCase() ===
                        livery.colorHex.toLowerCase() &&
                      bike.accentHex.toLowerCase() ===
                        livery.accentHex.toLowerCase();
                    return (
                      <button
                        key={livery.name}
                        type="button"
                        onClick={() => {
                          customizeBike({
                            colorHex: livery.colorHex,
                            accentHex: livery.accentHex,
                          });
                          ensureSynth().playGarage("carb-spray");
                          triggerHaptic("tap");
                        }}
                        title={livery.name}
                        className={`flex items-center gap-1.5 rounded-[2px] border px-1.5 py-1.5 text-left transition-colors ${
                          selected
                            ? "border-amber bg-amber/15"
                            : "border-cream/15 bg-[#141210] hover:border-cream/40"
                        }`}
                      >
                        <span className="flex h-4 w-4 shrink-0 flex-col overflow-hidden rounded-[1px] border border-cream/40">
                          <span
                            className="h-2/3 w-full"
                            style={{ backgroundColor: livery.colorHex }}
                          />
                          <span
                            className="h-1/3 w-full"
                            style={{ backgroundColor: livery.accentHex }}
                          />
                        </span>
                        <span className="truncate font-mono text-[9px] font-bold uppercase text-cream/85">
                          {livery.name.split(" ")[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-2">
              {statMeters.map((m) => (
                <div
                  key={m.label}
                  className="rounded-[2px] border border-cream/10 bg-[#0A0908] px-2.5 py-2"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase">
                    <span className="text-ink-muted-dark">{m.label}</span>
                    <span
                      className={`tabular-nums ${m.textClass}`}
                      style={{
                        fontFamily: "var(--font-orbitron), Orbitron, monospace",
                      }}
                    >
                      {m.value}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-[1px] bg-cream/10">
                    <div
                      className={`h-full transition-all duration-300 ${m.barClass}`}
                      style={{ width: `${m.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 4-Tab Console Inspector: TUNE | PARTS | DYNO | LOG */}
          <section
            aria-label="Garage console inspector"
            className="overflow-hidden rounded-[2px] border border-cream/15 bg-[#141210]"
          >
            {/* Segmented Tab Bar */}
            <div
              role="tablist"
              aria-label="Garage inspector tabs"
              className="grid grid-cols-4 border-b border-cream/15 bg-[#100E0C]"
            >
              {(
                [
                  { id: "tune", label: "Tune", icon: Sliders },
                  {
                    id: "parts",
                    label: `Parts${hardwareSparesCount > 0 ? ` (${hardwareSparesCount})` : ""}`,
                    icon: Package,
                  },
                  { id: "dyno", label: "Dyno", icon: Gauge },
                  {
                    id: "log",
                    label: `Log (${visibleJournal.length})`,
                    icon: BookOpen,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = inspectorTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      playUiSfx("tab-click");
                      triggerHaptic("tap");
                      setInspectorTab(tab.id);
                    }}
                    className={`flex items-center justify-center gap-1 border-b-2 px-1.5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors sm:text-[11px] ${
                      active
                        ? "border-b-amber bg-[#1A1713] text-amber"
                        : "border-b-transparent text-ink-muted-dark hover:bg-[#161411] hover:text-cream"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Content */}
            <div className="p-3.5">
              {inspectorTab === "tune" && (
                <div className="space-y-3">
                  {/* Main Jet Selector */}
                  <div className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-cream">
                          Main Jet Size
                        </span>
                        <span className="text-[11px] text-ink-muted-dark">
                          #{jetRange.min}–#{jetRange.max} · Smaller = Leaner,
                          Larger = Richer
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStepJet(-1)}
                          disabled={currentJetIndex <= 0}
                          aria-label="Step to smaller owned main jet"
                          className="rounded-[2px] border border-cream/20 bg-[#141210] p-1.5 text-cream hover:border-amber hover:text-amber disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span
                          className="min-w-[3.25rem] rounded-[2px] border border-amber/70 bg-amber/15 px-2 py-1 text-center text-sm font-bold tabular-nums text-amber"
                          style={{
                            fontFamily:
                              "var(--font-orbitron), Orbitron, monospace",
                          }}
                        >
                          #{bike.tuning.mainJet}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStepJet(1)}
                          disabled={
                            currentJetIndex === -1 ||
                            currentJetIndex >= ownedJetSizes.length - 1
                          }
                          aria-label="Step to larger owned main jet"
                          className="rounded-[2px] border border-cream/20 bg-[#141210] p-1.5 text-cream hover:border-amber hover:text-amber disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {ownedJetSizes.map((size) => {
                        const active = size === bike.tuning.mainJet;
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => handleSetMainJet(size)}
                            aria-pressed={active}
                            className={`rounded-[2px] border px-2 py-1 text-xs font-bold tabular-nums transition-colors ${
                              active
                                ? "border-amber bg-amber text-[#0D0C0A]"
                                : "border-cream/15 bg-[#141210] text-cream/85 hover:border-amber/60 hover:text-amber"
                            }`}
                            style={{
                              fontFamily:
                                "var(--font-orbitron), Orbitron, monospace",
                            }}
                          >
                            #{size}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() =>
                          onShopForSlot
                            ? onShopForSlot("main-jet")
                            : setPhase("SHOP")
                        }
                        className="ml-auto rounded-[2px] border border-dashed border-cyan-500/60 bg-cyan-950/30 px-2 py-1 font-mono text-[10px] font-bold uppercase text-cyan-300 hover:border-cyan-300 hover:bg-cyan-950/60"
                      >
                        + Buy Jets
                      </button>
                    </div>
                  </div>

                  {/* Needle Clip & Idle Air Screw */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-3">
                      <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase">
                        <span className="text-cream/85">Needle Clip</span>
                        <span className="text-amber">
                          Pos {bike.tuning.needleClip}/5
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-5 gap-1">
                        {NEEDLE_CLIPS.map((clip) => {
                          const active = bike.tuning.needleClip === clip;
                          return (
                            <button
                              key={clip}
                              type="button"
                              onClick={() => handleSetNeedleClip(clip)}
                              aria-pressed={active}
                              aria-label={`Set needle clip position ${clip}`}
                              className={`rounded-[2px] border py-1 font-mono text-xs font-bold transition-colors ${
                                active
                                  ? "border-amber bg-amber text-[#0D0C0A]"
                                  : "border-cream/15 bg-[#141210] text-cream/80 hover:border-amber/60"
                              }`}
                            >
                              {clip}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-1 flex justify-between font-mono text-[9px] uppercase text-ink-muted-dark">
                        <span>1 Lean</span>
                        <span>5 Rich</span>
                      </div>
                    </div>

                    <div className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-3">
                      <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase">
                        <span className="text-cream/85">Idle Screw</span>
                        <span
                          className="tabular-nums text-amber"
                          style={{
                            fontFamily:
                              "var(--font-orbitron), Orbitron, monospace",
                          }}
                        >
                          {bike.tuning.idleScrew.toFixed(2)}t
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStepIdleScrew(-0.25)}
                          disabled={bike.tuning.idleScrew <= 0.5}
                          aria-label="Turn idle air screw in 0.25 turns"
                          className="rounded-[2px] border border-cream/15 bg-[#141210] p-1 text-cream hover:border-amber disabled:opacity-35"
                        >
                          <Minus className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <input
                          type="range"
                          min={0.5}
                          max={3.0}
                          step={0.25}
                          value={bike.tuning.idleScrew}
                          onChange={(e) =>
                            handleSetIdleScrew(Number.parseFloat(e.target.value))
                          }
                          aria-label="Idle air screw turns out"
                          className="h-1.5 w-full cursor-pointer accent-amber"
                        />
                        <button
                          type="button"
                          onClick={() => handleStepIdleScrew(0.25)}
                          disabled={bike.tuning.idleScrew >= 3.0}
                          aria-label="Turn idle air screw out 0.25 turns"
                          className="rounded-[2px] border border-cream/15 bg-[#141210] p-1 text-cream hover:border-amber disabled:opacity-35"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="mt-1 flex justify-between font-mono text-[9px] uppercase text-ink-muted-dark">
                        <span>0.5t Rich</span>
                        <span>3.0t Lean</span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Maintenance Controls */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleToggleKillSwitch}
                      aria-pressed={bike.tuning.killSwitchOn}
                      className={`flex items-center justify-between gap-1 rounded-[2px] border px-2.5 py-2 text-left font-mono text-[11px] font-bold uppercase transition-colors ${
                        bike.tuning.killSwitchOn
                          ? "border-red-500/80 bg-red-950/60 text-red-200 hover:bg-red-900/70"
                          : "border-emerald-500/50 bg-emerald-950/30 text-emerald-200 hover:border-emerald-400"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Power className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Kill Switch</span>
                      </span>
                      <span className="shrink-0 text-[10px]">
                        {bike.tuning.killSwitchOn ? "OFF" : "RUN"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleAddPremixOil}
                      className={`flex min-h-[42px] items-center justify-between gap-1 rounded-[2px] border px-2.5 py-2 text-left font-mono text-[11px] font-bold uppercase transition-colors sm:min-h-0 ${
                        bike.tuning.hasPremixOil
                          ? "border-emerald-500/50 bg-emerald-950/30 text-emerald-200 hover:border-emerald-400"
                          : "border-red-500/80 bg-red-950/60 text-red-200 hover:bg-red-900/70"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Droplets className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>2T Oil</span>
                      </span>
                      <span className="shrink-0 text-[10px]">
                        {bike.tuning.hasPremixOil ? "50:1 OK" : "ADD!"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCleanAirFilter}
                      className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-[2px] border border-cream/15 bg-[#0A0908] px-2.5 py-2 font-mono text-[11px] font-bold uppercase text-cream/90 transition-colors hover:border-amber hover:text-amber sm:min-h-0"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
                      Clean Filter
                    </button>

                    <button
                      type="button"
                      onClick={handleCleanCarburetor}
                      className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-[2px] border border-cream/15 bg-[#0A0908] px-2.5 py-2 font-mono text-[11px] font-bold uppercase text-cream/90 transition-colors hover:border-amber hover:text-amber sm:min-h-0"
                    >
                      <Wrench className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
                      Clean Carb
                    </button>
                  </div>
                </div>
              )}

              {inspectorTab === "parts" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted-dark">
                      {hardwareSparesCount}{" "}
                      {hardwareSparesCount === 1 ? "Spare" : "Spares"} Ready to
                      Install
                    </span>
                    <button
                      type="button"
                      onClick={() => setPhase("SHOP")}
                      className="inline-flex items-center gap-1.5 rounded-[2px] border border-amber/60 bg-amber/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-amber hover:bg-amber hover:text-[#0D0C0A]"
                    >
                      <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                      Parts Shop
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {HARDWARE_SLOTS.map(({ slot, label }) => {
                      const installedId = bike.parts[slot];
                      const installedPart = installedId
                        ? getPartById(installedId)
                        : undefined;

                      const isServiceable = SERVICEABLE_SLOTS.includes(slot);
                      const swapCounts = new Map<string, number>();
                      const ownedSwaps: PartSpec[] = [];
                      for (const id of save.inventory) {
                        const p = getPartById(id);
                        if (p?.slot !== slot) continue;
                        if (p.id === installedId && !isServiceable) continue;
                        if (
                          p.compatibleMakes !== "all" &&
                          !p.compatibleMakes.includes(bike.make)
                        ) {
                          continue;
                        }
                        const prev = swapCounts.get(p.id) ?? 0;
                        swapCounts.set(p.id, prev + 1);
                        if (prev === 0) ownedSwaps.push(p);
                      }

                      if (
                        slot === "belt" &&
                        !installedId &&
                        ownedSwaps.length === 0 &&
                        !PARTS_CATALOG.some(
                          (p) =>
                            p.slot === "belt" &&
                            (p.compatibleMakes === "all" ||
                              p.compatibleMakes.includes(bike.make)),
                        )
                      ) {
                        return null;
                      }

                      return (
                        <div
                          key={slot}
                          className="rounded-[2px] border border-cream/10 bg-[#0A0908] px-3 py-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted-dark">
                              {label}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {installedPart?.visualTag && (
                                <span
                                  className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                                    installedPart.visualTag === "race"
                                      ? "bg-amber text-[#0D0C0A]"
                                      : installedPart.visualTag === "performance"
                                        ? "bg-cyan-400 text-[#0D0C0A]"
                                        : "bg-cream/10 text-ink-muted-dark"
                                  }`}
                                >
                                  {installedPart.visualTag}
                                </span>
                              )}
                              {onShopForSlot && (
                                <button
                                  type="button"
                                  onClick={() => onShopForSlot(slot)}
                                  className="rounded-[2px] border border-cream/15 bg-[#141210] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-amber/90 transition-colors hover:border-amber hover:bg-amber hover:text-[#0D0C0A]"
                                >
                                  Shop →
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="mt-0.5 text-xs font-semibold text-cream">
                            {installedPart?.name ??
                              installedId ??
                              "None installed"}
                          </p>

                          {ownedSwaps.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5 border-t border-cream/10 pt-2">
                              {ownedSwaps.map((swap) => {
                                const qty = swapCounts.get(swap.id) ?? 1;
                                return (
                                  <button
                                    key={swap.id}
                                    type="button"
                                    onClick={() => handleInstallPart(swap.id)}
                                    className="rounded-[2px] border border-amber/70 bg-amber/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-amber transition-colors hover:bg-amber hover:text-[#0D0C0A]"
                                  >
                                    {swap.id === installedId
                                      ? "Install Fresh"
                                      : "Swap"}
                                    : {swap.name}
                                    {qty > 1 ? ` (×${qty})` : ""}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {inspectorTab === "dyno" && (
                <DynoBench
                  bike={bike}
                  ensureSynth={ensureSynth}
                  onStopStandTest={stopStandTest}
                  onPullComplete={recordDynoPeakHp}
                />
              )}

              {inspectorTab === "log" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex rounded-[2px] border border-cream/15 bg-[#0A0908] p-0.5 font-mono text-[10px] font-bold uppercase">
                      <button
                        type="button"
                        onClick={() => setLogSubTab("journal")}
                        aria-pressed={logSubTab === "journal"}
                        className={`inline-flex items-center gap-1 rounded-[1px] px-2.5 py-1 transition-colors ${
                          logSubTab === "journal"
                            ? "bg-amber text-[#0D0C0A]"
                            : "text-ink-muted-dark hover:text-cream"
                        }`}
                      >
                        <BookOpen className="h-3 w-3" aria-hidden="true" />
                        Journal ({visibleJournal.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setLogSubTab("badges")}
                        aria-pressed={logSubTab === "badges"}
                        className={`inline-flex items-center gap-1 rounded-[1px] px-2.5 py-1 transition-colors ${
                          logSubTab === "badges"
                            ? "bg-amber text-[#0D0C0A]"
                            : "text-ink-muted-dark hover:text-cream"
                        }`}
                      >
                        <Award className="h-3 w-3" aria-hidden="true" />
                        Badges ({save.badges.length})
                      </button>
                    </div>

                    {logSubTab === "journal" && (
                      <div
                        role="group"
                        aria-label="Filter journal entries"
                        className="inline-flex rounded-[2px] border border-cream/15 bg-[#0A0908] p-0.5 font-mono text-[10px] font-bold uppercase"
                      >
                        <button
                          type="button"
                          onClick={() => setJournalScope("bike")}
                          aria-pressed={journalScope === "bike"}
                          className={`rounded-[1px] px-2 py-0.5 transition-colors ${
                            journalScope === "bike"
                              ? "bg-cream/20 text-cream"
                              : "text-ink-muted-dark hover:text-cream"
                          }`}
                        >
                          This Bike
                        </button>
                        <button
                          type="button"
                          onClick={() => setJournalScope("fleet")}
                          aria-pressed={journalScope === "fleet"}
                          className={`rounded-[1px] px-2 py-0.5 transition-colors ${
                            journalScope === "fleet"
                              ? "bg-cream/20 text-cream"
                              : "text-ink-muted-dark hover:text-cream"
                          }`}
                        >
                          All Fleet
                        </button>
                      </div>
                    )}
                  </div>

                  {logSubTab === "journal" ? (
                    <div className="space-y-2">
                      {visibleJournal.length === 0 ? (
                        <p className="rounded-[2px] border border-dashed border-cream/15 bg-[#0A0908] p-3 text-xs text-ink-muted-dark">
                          {journalScope === "bike"
                            ? `No mechanic's notes for ${bike.nickname} yet. Ride or run a tool to log observations.`
                            : "Your mechanic's notes will appear here as you ride and diagnose symptoms."}
                        </p>
                      ) : (
                        visibleJournal.slice(0, 14).map((entry) => {
                          const entryBike = bikeById.get(entry.bikeId);
                          return (
                            <article
                              key={entry.id}
                              className="rounded-[2px] border border-cream/10 border-l-2 bg-[#0A0908] px-3 py-2"
                              style={{
                                borderLeftColor:
                                  entry.category === "fix"
                                    ? "#34D399"
                                    : entry.category === "tool"
                                      ? "#22D3EE"
                                      : entry.category === "badge"
                                        ? "#E09F1F"
                                        : "#EA580C",
                              }}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  {journalScope === "fleet" && entryBike && (
                                    <span className="inline-flex items-center gap-1 rounded-[2px] border border-cream/15 bg-[#141210] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-cream/80">
                                      <span
                                        className="h-2 w-2 rounded-[1px]"
                                        style={{
                                          backgroundColor: entryBike.colorHex,
                                        }}
                                        aria-hidden="true"
                                      />
                                      {entryBike.nickname}
                                    </span>
                                  )}
                                  <h3 className="font-mono text-[11px] font-bold uppercase text-cream">
                                    {entry.title}
                                  </h3>
                                </div>
                                <span className="font-mono text-[9px] uppercase text-ink-muted-dark">
                                  {entry.category}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs leading-relaxed text-cream/75">
                                {entry.body}
                              </p>
                            </article>
                          );
                        })
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {save.badges.length === 0 ? (
                        <div className="rounded-[2px] border border-dashed border-cream/15 bg-[#0A0908] p-4 text-center text-xs text-ink-muted-dark">
                          <AlertTriangle
                            className="mx-auto mb-1.5 h-5 w-5 text-ink-muted-dark"
                            aria-hidden="true"
                          />
                          No wrench badges yet. Diagnose a fault, survive a
                          seize with the clutch, or pedal home to earn East Bay
                          street cred.
                        </div>
                      ) : (
                        save.badges.map((badge) => (
                          <div
                            key={badge.id}
                            className="flex items-start gap-2.5 rounded-[2px] border border-amber/40 bg-amber/10 p-2.5"
                          >
                            <CheckCircle2
                              className="mt-0.5 h-4 w-4 shrink-0 text-amber"
                              aria-hidden="true"
                            />
                            <div>
                              <p className="font-mono text-xs font-bold uppercase text-amber">
                                {badge.title}
                              </p>
                              <p className="text-xs text-cream/85">
                                {badge.description}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Close-Up Spark Plug Chop Viewer Modal */}
      <PlugViewer
        color={effectivePlugColor}
        onClose={() => {
          closePlugViewer();
          setLocalPlugPreview(null);
        }}
      />
    </div>
  );
}
