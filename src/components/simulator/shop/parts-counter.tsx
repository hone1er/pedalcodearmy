"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Filter,
  Gauge,
  Lock,
  ShoppingBag,
  Stethoscope,
  Thermometer,
  X,
} from "lucide-react";
import {
  playGarageSfx,
  playUiSfx,
  triggerHaptic,
} from "@/lib/simulator/audio/ui-sfx";
import type {
  InstrumentSpec,
  PartSlot,
  PartSpec,
  ShopVendorId,
  SimBikeMake,
  UpgradeId,
} from "@/lib/simulator/contract";
import {
  computeBuildStats,
  computePartDelta,
} from "@/lib/simulator/economy/build-stats";
import {
  getPartById,
  INSTRUMENT_UPGRADES,
  PARTS_CATALOG,
  SERVICEABLE_SLOTS,
} from "@/lib/simulator/economy/catalog";
import { getActiveBike, useSimStore } from "@/lib/simulator/store/sim-store";
import {
  InstrumentIllustration,
  PartIllustration,
} from "./part-illustration";

type ShopCategory =
  | "all"
  | "tune-jets"
  | "fuel-spark"
  | "performance"
  | "instruments";

const CATEGORY_TABS: Array<{ id: ShopCategory; label: string }> = [
  { id: "all", label: "All" },
  { id: "tune-jets", label: "Tune & Jets" },
  { id: "fuel-spark", label: "Fuel & Spark" },
  { id: "performance", label: "Performance" },
  { id: "instruments", label: "Instruments" },
];

const VENDOR_LABELS: Record<ShopVendorId, string> = {
  "bay-mopeds": "Bay Mopeds",
  "golden-gate-parts": "Golden Gate Parts",
  "east-bay-speed": "East Bay Speed",
};

const MAKE_SHORT: Record<SimBikeMake, string> = {
  "puch-maxi": "Puch Maxi",
  "honda-hobbit": "Honda Hobbit",
  "derbi-variant": "Derbi Variant",
  "tomos-a35": "Tomos A35",
};

const TUNE_SLOTS = new Set<PartSlot>([
  "main-jet",
  "carburetor",
  "air-filter",
  "intake-gasket",
]);
const FUEL_SPARK_SLOTS = new Set<PartSlot>([
  "spark-plug",
  "fuel-filter",
  "ignition",
]);
const PERFORMANCE_SLOTS = new Set<PartSlot>([
  "exhaust",
  "cylinder",
  "clutch",
  "belt",
]);

function partMatchesCategory(part: PartSpec, category: ShopCategory): boolean {
  if (category === "all") return true;
  if (category === "tune-jets") return TUNE_SLOTS.has(part.slot);
  if (category === "fuel-spark") return FUEL_SPARK_SLOTS.has(part.slot);
  if (category === "performance") return PERFORMANCE_SLOTS.has(part.slot);
  return false;
}

function getPartStatChips(part: PartSpec): string[] {
  const chips: string[] = [];
  if (typeof part.jetSize === "number") chips.push(`Jet #${part.jetSize}`);
  if (typeof part.torqueMult === "number" && part.torqueMult !== 1) {
    const pct = Math.round((part.torqueMult - 1) * 100);
    chips.push(`Torque ${pct >= 0 ? "+" : ""}${pct}%`);
  }
  if (typeof part.airflowMult === "number" && part.airflowMult !== 1) {
    const pct = Math.round((part.airflowMult - 1) * 100);
    chips.push(`Airflow ${pct >= 0 ? "+" : ""}${pct}%`);
  }
  if (typeof part.powerbandRpm === "number") {
    chips.push(`Peak ${part.powerbandRpm} RPM`);
  }
  if (typeof part.maxRpmBonus === "number" && part.maxRpmBonus > 0) {
    chips.push(`+${part.maxRpmBonus} Max RPM`);
  }
  if (typeof part.coolingBonus === "number" && part.coolingBonus > 0) {
    chips.push(`Cooling +${Math.round(part.coolingBonus * 100)}%`);
  }
  if (typeof part.sparkBonus === "number" && part.sparkBonus > 0) {
    chips.push(`Spark +${Math.round(part.sparkBonus * 100)}%`);
  }
  if (typeof part.compressionBonus === "number" && part.compressionBonus > 0) {
    chips.push(`Comp +${Math.round(part.compressionBonus * 100)}%`);
  }
  if (typeof part.clutchGrip === "number" && part.clutchGrip > 1) {
    chips.push(`Grip +${Math.round((part.clutchGrip - 1) * 100)}%`);
  }
  return chips;
}

function instrumentIcon(id: UpgradeId) {
  if (id === "gauge-tach") return Gauge;
  if (id === "gauge-cht") return Thermometer;
  return Stethoscope;
}

export interface PartsCounterProps {
  initialSlotFilter?: PartSlot | null;
  onClearSlotFilter?: () => void;
}

export function PartsCounter({
  initialSlotFilter = null,
  onClearSlotFilter,
}: PartsCounterProps) {
  const { save, buyPart, buyUpgrade, installPart } = useSimStore();
  const bike = getActiveBike(save);
  const [category, setCategory] = useState<ShopCategory>("all");
  const [compatibleOnly, setCompatibleOnly] = useState(true);
  const [hideInstalled, setHideInstalled] = useState(false);
  const [previewPart, setPreviewPart] = useState<PartSpec | null>(null);

  const baseStats = useMemo(() => computeBuildStats(bike), [bike]);
  const previewDelta = useMemo(() => {
    if (
      !previewPart ||
      previewPart.slot === "main-jet" ||
      bike.parts[previewPart.slot] === previewPart.id
    ) {
      return null;
    }
    const compat =
      previewPart.compatibleMakes === "all" ||
      previewPart.compatibleMakes.includes(bike.make);
    if (!compat) return null;
    return computePartDelta(bike, previewPart);
  }, [bike, previewPart]);

  const handleBuyPart = (partId: string): boolean => {
    const ok = buyPart(partId);
    if (ok) {
      playUiSfx("buy-register");
      triggerHaptic("success");
    } else {
      playUiSfx("error-buzz");
    }
    return ok;
  };

  const handleBuyUpgrade = (id: UpgradeId) => {
    const ok = buyUpgrade(id);
    if (ok) {
      playUiSfx("buy-register");
      triggerHaptic("success");
    } else {
      playUiSfx("error-buzz");
    }
  };

  const handleInstallPart = (partId: string) => {
    if (!installPart(partId)) return;
    playGarageSfx("install");
    triggerHaptic("tap");
  };

  const showInstruments =
    !initialSlotFilter && (category === "all" || category === "instruments");
  const showParts = Boolean(initialSlotFilter) || category !== "instruments";

  const filteredParts = showParts
    ? PARTS_CATALOG.filter((part) => {
        if (initialSlotFilter && part.slot !== initialSlotFilter) return false;
        if (!initialSlotFilter && !partMatchesCategory(part, category)) {
          return false;
        }
        if (
          compatibleOnly &&
          part.compatibleMakes !== "all" &&
          !part.compatibleMakes.includes(bike.make)
        ) {
          return false;
        }
        if (hideInstalled && bike.parts[part.slot] === part.id) {
          return false;
        }
        return true;
      })
    : [];

  const statBarItems = [
    {
      key: "speed",
      label: "Speed",
      base: baseStats.speed,
      delta: previewDelta?.speed ?? 0,
      barClass: "bg-amber",
    },
    {
      key: "torque",
      label: "Torque",
      base: baseStats.torque,
      delta: previewDelta?.torque ?? 0,
      barClass: "bg-cyan-400",
    },
    {
      key: "cooling",
      label: "Cooling",
      base: baseStats.cooling,
      delta: previewDelta?.cooling ?? 0,
      barClass: "bg-emerald-400",
    },
    {
      key: "reliability",
      label: "Reliab.",
      base: baseStats.reliability,
      delta: previewDelta?.reliability ?? 0,
      barClass: "bg-cream",
    },
  ] as const;

  return (
    <div className="space-y-4">
      {/* Speed Shop Header + Live Build Telemetry Preview */}
      <div className="rounded-[2px] border border-cream/15 bg-[#141210] p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-amber/40 bg-amber/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber">
              <ShoppingBag className="h-3 w-3" aria-hidden="true" />
              Speed Shop Counter
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-cream sm:text-4xl">
              Jets, Pipes, Kits &amp; Gauges
            </h2>
            <p className="mt-1.5 max-w-xl text-xs text-ink-muted-dark sm:text-sm">
              Building{" "}
              <strong className="text-cream">{bike.nickname}</strong> (
              {MAKE_SHORT[bike.make]}). Hover or tap a part to preview its build
              impact live.
            </p>
          </div>

          {/* Live Active Bike Build Bar (updates on card hover/focus!) */}
          <div className="w-full rounded-[2px] border border-cream/15 bg-[#0A0908] p-3 lg:w-80">
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] font-bold uppercase">
              <span className="truncate text-cream/90">
                {previewDelta && previewPart
                  ? `Preview: ${previewPart.name}`
                  : `${bike.nickname} Spec`}
              </span>
              {previewDelta && (
                <span className="shrink-0 text-amber">LIVE DELTA</span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2">
              {statBarItems.map((s) => {
                const projected = Math.max(
                  10,
                  Math.min(100, s.base + s.delta),
                );
                return (
                  <div key={s.key}>
                    <div className="flex items-center justify-between font-mono text-[9px] font-bold uppercase">
                      <span className="text-ink-muted-dark">{s.label}</span>
                      <span className="tabular-nums text-cream">
                        {projected}
                        {s.delta !== 0 && (
                          <span
                            className={`ml-1 ${
                              s.delta > 0 ? "text-emerald-400" : "text-red-400"
                            }`}
                          >
                            ({s.delta > 0 ? `+${s.delta}` : s.delta})
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="relative mt-1 h-1.5 w-full overflow-hidden rounded-[1px] bg-cream/10">
                      <div
                        className={`h-full transition-all duration-200 ${s.barClass}`}
                        style={{ width: `${Math.min(s.base, projected)}%` }}
                      />
                      {s.delta > 0 && (
                        <div
                          className="absolute inset-y-0 bg-emerald-400 transition-all duration-200"
                          style={{
                            left: `${s.base}%`,
                            width: `${projected - s.base}%`,
                          }}
                        />
                      )}
                      {s.delta < 0 && (
                        <div
                          className="absolute inset-y-0 bg-red-500/80 transition-all duration-200"
                          style={{
                            left: `${projected}%`,
                            width: `${s.base - projected}%`,
                          }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Active Slot Filter Banner (when jumped directly from Garage Parts tab) */}
      {initialSlotFilter && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-amber/60 bg-amber/10 px-3.5 py-2.5">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-amber">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Filtered to Garage Slot:{" "}
              {initialSlotFilter.replace("-", " ")}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              playUiSfx("tab-click");
              onClearSlotFilter?.();
            }}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-[2px] border border-amber bg-amber px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#0D0C0A] hover:bg-amber-bright"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            Show All Parts
          </button>
        </div>
      )}

      {/* Category & Quick Filter Bar (horizontal scroll on mobile) */}
      <div className="flex flex-col gap-2.5 rounded-[2px] border border-cream/15 bg-[#141210] p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        {!initialSlotFilter && (
          <div
            role="group"
            aria-label="Parts category filter"
            className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    playUiSfx("tab-click");
                    triggerHaptic("tap");
                    setCategory(tab.id);
                  }}
                  className={`min-h-[38px] shrink-0 rounded-[2px] border px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors sm:min-h-0 ${
                    active
                      ? "border-amber bg-amber text-[#0D0C0A]"
                      : "border-cream/15 bg-[#0A0908] text-cream/80 hover:border-amber/60 hover:text-amber"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {showParts && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              role="switch"
              aria-checked={compatibleOnly}
              onClick={() => {
                playUiSfx("tab-click");
                setCompatibleOnly((v) => !v);
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors sm:min-h-0 ${
                compatibleOnly
                  ? "border-emerald-500/70 bg-emerald-950/50 text-emerald-300"
                  : "border-cream/15 bg-[#0A0908] text-ink-muted-dark hover:border-cream/30 hover:text-cream"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  compatibleOnly ? "bg-emerald-400" : "bg-cream/25"
                }`}
              />
              Fits {MAKE_SHORT[bike.make]}
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={hideInstalled}
              onClick={() => {
                playUiSfx("tab-click");
                setHideInstalled((v) => !v);
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors sm:min-h-0 ${
                hideInstalled
                  ? "border-amber/70 bg-amber/15 text-amber"
                  : "border-cream/15 bg-[#0A0908] text-ink-muted-dark hover:border-cream/30 hover:text-cream"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  hideInstalled ? "bg-amber" : "bg-cream/25"
                }`}
              />
              Hide Installed
            </button>
          </div>
        )}
      </div>

      {/* Instruments & Tools Section */}
      {showInstruments && (
        <section
          aria-label="Instruments and diagnostic tools"
          className="space-y-2.5"
        >
          <h3 className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-amber">
            Instruments &amp; Garage Tools
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {INSTRUMENT_UPGRADES.map((spec: InstrumentSpec) => {
              const Icon = instrumentIcon(spec.id);
              const owned = save.upgrades.includes(spec.id);
              const repLocked = save.rep < spec.repRequired;
              const canAfford = save.cash >= spec.price;

              return (
                <article
                  key={spec.id}
                  className={`flex flex-col justify-between rounded-[2px] border bg-[#141210] p-4 transition-colors ${
                    owned
                      ? "border-emerald-500/50"
                      : "border-cream/15 hover:border-amber/60"
                  }`}
                >
                  <div>
                    <InstrumentIllustration id={spec.id} name={spec.name} />
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-cyan-500/50 bg-cyan-950/40 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-cyan-200">
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        Permanent
                      </span>
                      <span
                        className="text-base font-bold tabular-nums text-amber"
                        style={{
                          fontFamily:
                            "var(--font-orbitron), Orbitron, monospace",
                        }}
                      >
                        ${spec.price}
                      </span>
                    </div>

                    <h4 className="mt-2 font-display text-xl font-bold uppercase tracking-wide text-cream">
                      {spec.name}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted-dark">
                      {spec.description}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-cream/10 pt-3">
                    {owned ? (
                      <div className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border border-emerald-500/50 bg-emerald-950/40 py-2 font-mono text-[11px] font-bold uppercase text-emerald-300">
                        <CheckCircle2
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Owned &amp; Active
                      </div>
                    ) : repLocked ? (
                      <div className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border border-cream/10 bg-[#0A0908] py-2 font-mono text-[11px] font-bold uppercase text-ink-muted-dark">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        Requires {spec.repRequired} Rep
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => handleBuyUpgrade(spec.id)}
                        className="min-h-[42px] w-full rounded-[2px] border border-amber bg-amber py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#0D0C0A] transition-colors hover:bg-amber-bright disabled:cursor-not-allowed disabled:border-cream/10 disabled:bg-[#0A0908] disabled:text-ink-muted-dark/50"
                      >
                        {canAfford
                          ? `Buy Instrument ($${spec.price})`
                          : `Need $${spec.price - save.cash} More`}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Hardware Parts Shelf */}
      {showParts && (
        <section aria-label="Moped parts catalog" className="space-y-2.5">
          <h3 className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-amber">
            Parts Shelf ({filteredParts.length})
          </h3>

          {filteredParts.length === 0 ? (
            <div className="rounded-[2px] border border-dashed border-cream/15 bg-[#141210] p-6 text-center font-mono text-xs text-ink-muted-dark">
              No parts match the current filter. Try turning off &ldquo;Hide
              Installed&rdquo; or clearing the slot filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
              {filteredParts.map((part) => {
                const currentSlotId = bike.parts[part.slot];
                const currentSlotPart = currentSlotId
                  ? getPartById(currentSlotId)
                  : undefined;
                const isInstalled = currentSlotId === part.id;
                const ownedInInventory = save.inventory.filter(
                  (id) => id === part.id,
                ).length;
                const isServiceable = SERVICEABLE_SLOTS.includes(part.slot);
                const allowExtraCopy = !isServiceable && save.bikes.length > 1;
                const isOwned = isInstalled || ownedInInventory > 0;
                const isCompatible =
                  part.compatibleMakes === "all" ||
                  part.compatibleMakes.includes(bike.make);
                const repLocked = save.rep < part.repRequired;
                const canAfford = save.cash >= part.price;
                const statChips = getPartStatChips(part);

                const delta =
                  !isInstalled && isCompatible && part.slot !== "main-jet"
                    ? computePartDelta(bike, part)
                    : null;
                const deltaEntries = delta
                  ? (
                      [
                        { label: "SPD", val: delta.speed },
                        { label: "TRQ", val: delta.torque },
                        { label: "COOL", val: delta.cooling },
                        { label: "REL", val: delta.reliability },
                      ] as const
                    ).filter((d) => d.val !== 0)
                  : [];

                return (
                  <article
                    key={part.id}
                    onMouseEnter={() => setPreviewPart(part)}
                    onMouseLeave={() =>
                      setPreviewPart((prev) =>
                        prev?.id === part.id ? null : prev,
                      )
                    }
                    onFocus={() => setPreviewPart(part)}
                    className={`flex flex-col justify-between rounded-[2px] border bg-[#141210] p-4 transition-colors ${
                      isInstalled
                        ? "border-emerald-500/50"
                        : isOwned
                          ? "border-cyan-500/45"
                          : "border-cream/15 hover:border-amber/60"
                    }`}
                  >
                    <div>
                      <PartIllustration part={part} />
                      {/* Top badges */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap gap-1">
                          <span className="rounded-[2px] border border-cream/10 bg-[#0A0908] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-ink-muted-dark">
                            {VENDOR_LABELS[part.vendor]}
                          </span>
                          <span className="rounded-[2px] border border-cream/15 bg-[#1B1916] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-amber">
                            {part.slot.replace("-", " ")}
                          </span>
                          {part.visualTag && part.visualTag !== "stock" && (
                            <span
                              className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                                part.visualTag === "race"
                                  ? "bg-amber text-[#0D0C0A]"
                                  : "bg-cyan-400 text-[#0D0C0A]"
                              }`}
                            >
                              {part.visualTag}
                            </span>
                          )}
                        </div>
                        <span
                          className="shrink-0 text-base font-bold tabular-nums text-amber"
                          style={{
                            fontFamily:
                              "var(--font-orbitron), Orbitron, monospace",
                          }}
                        >
                          ${part.price}
                        </span>
                      </div>

                      <h4 className="mt-2 font-display text-xl font-bold uppercase leading-tight tracking-wide text-cream">
                        {part.name}
                      </h4>

                      {/* Replacing Context */}
                      {!isInstalled &&
                        isCompatible &&
                        currentSlotPart &&
                        part.slot !== "main-jet" && (
                          <p className="mt-0.5 font-mono text-[10px] text-ink-muted-dark">
                            Replacing:{" "}
                            <span className="text-cream/75">
                              {currentSlotPart.name}
                            </span>
                          </p>
                        )}

                      <p className="mt-1.5 text-xs leading-relaxed text-ink-muted-dark">
                        {part.description}
                      </p>

                      {/* Live Stat Delta Preview */}
                      {deltaEntries.length > 0 && (
                        <div
                          aria-label="Stat change if installed"
                          className="mt-2.5 flex flex-wrap gap-1.5"
                        >
                          {deltaEntries.map((d) => (
                            <span
                              key={d.label}
                              className={`rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tabular-nums ${
                                d.val > 0
                                  ? "border-emerald-500/50 bg-emerald-950/40 text-emerald-300"
                                  : "border-red-500/50 bg-red-950/40 text-red-300"
                              }`}
                            >
                              {d.val > 0 ? `+${d.val}` : d.val} {d.label}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Raw Spec Chips */}
                      {statChips.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {statChips.map((chip) => (
                            <span
                              key={chip}
                              className="rounded-[2px] border border-cream/10 bg-[#0A0908] px-1.5 py-0.5 font-mono text-[9px] uppercase text-cyan-300/90"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Compatibility + Rep */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-[10px]">
                        {isCompatible ? (
                          <span className="text-emerald-400">
                            • Fits {MAKE_SHORT[bike.make]}
                          </span>
                        ) : (
                          <span className="text-orange-400">
                            • Fits{" "}
                            {part.compatibleMakes === "all"
                              ? "All"
                              : part.compatibleMakes
                                  .map((m) => MAKE_SHORT[m])
                                  .join(", ")}
                          </span>
                        )}
                        {part.repRequired > 0 && (
                          <span
                            className={
                              repLocked ? "text-red-400" : "text-ink-muted-dark"
                            }
                          >
                            • Rep {part.repRequired}+
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions & Real Vendor Link */}
                    <div className="mt-4 space-y-2 border-t border-cream/10 pt-3">
                      {isInstalled ? (
                        <div className="space-y-2">
                          <div className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-[2px] border border-emerald-500/50 bg-emerald-950/40 py-1.5 font-mono text-[11px] font-bold uppercase text-emerald-300">
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>
                              Installed
                              {ownedInInventory > 0
                                ? ` (${ownedInInventory} Spare${ownedInInventory === 1 ? "" : "s"})`
                                : ""}
                            </span>
                          </div>

                          {isServiceable ? (
                            <div className="space-y-1.5">
                              {ownedInInventory > 0 && isCompatible && (
                                <button
                                  type="button"
                                  onClick={() => handleInstallPart(part.id)}
                                  className="min-h-[40px] w-full rounded-[2px] border border-cyan-400/70 bg-cyan-950/40 py-1.5 font-mono text-[11px] font-bold uppercase text-cyan-200 transition-colors hover:bg-cyan-400 hover:text-[#0D0C0A] sm:min-h-0"
                                >
                                  Install Fresh (Toolbox)
                                </button>
                              )}
                              {repLocked ? (
                                <div className="flex items-center justify-center gap-1.5 rounded-[2px] border border-cream/10 bg-[#0A0908] py-1.5 font-mono text-[10px] font-bold uppercase text-ink-muted-dark">
                                  <Lock
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  Requires {part.repRequired} Rep
                                </div>
                              ) : (
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    disabled={!canAfford}
                                    onClick={() => handleBuyPart(part.id)}
                                    className="min-h-[40px] flex-1 rounded-[2px] border border-amber bg-amber py-1.5 font-mono text-[11px] font-bold uppercase text-[#0D0C0A] transition-colors hover:bg-amber-bright disabled:cursor-not-allowed disabled:border-cream/10 disabled:bg-[#0A0908] disabled:text-ink-muted-dark/50 sm:min-h-0"
                                  >
                                    {canAfford
                                      ? `Buy Fresh ($${part.price})`
                                      : `Need $${part.price - save.cash}`}
                                  </button>
                                  {isCompatible && canAfford && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (handleBuyPart(part.id)) {
                                          handleInstallPart(part.id);
                                        }
                                      }}
                                      className="min-h-[40px] rounded-[2px] border border-cream/25 bg-[#0A0908] px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase text-cream hover:border-amber hover:text-amber sm:min-h-0"
                                    >
                                      Buy &amp; Fit
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            allowExtraCopy &&
                            !repLocked && (
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => handleBuyPart(part.id)}
                                className="min-h-[38px] w-full rounded-[2px] border border-cream/20 bg-[#0A0908] py-1.5 font-mono text-[11px] font-bold uppercase text-cream/90 hover:border-amber hover:text-amber disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0"
                              >
                                {canAfford
                                  ? `Buy Extra ($${part.price})`
                                  : `Need $${part.price - save.cash}`}
                              </button>
                            )
                          )}
                        </div>
                      ) : ownedInInventory > 0 ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-[2px] border border-cyan-500/50 bg-cyan-950/40 px-2 py-2 font-mono text-[10px] font-bold uppercase text-cyan-200">
                              Owned ({ownedInInventory})
                            </span>
                            <button
                              type="button"
                              disabled={!isCompatible}
                              onClick={() => handleInstallPart(part.id)}
                              className="min-h-[40px] flex-1 rounded-[2px] border border-amber bg-amber py-1.5 font-mono text-[11px] font-bold uppercase text-[#0D0C0A] transition-colors hover:bg-amber-bright disabled:cursor-not-allowed disabled:border-cream/10 disabled:bg-[#0A0908] disabled:text-ink-muted-dark/50 sm:min-h-0"
                            >
                              {isCompatible
                                ? isServiceable
                                  ? "Install Fresh"
                                  : "Install Now"
                                : "Wrong Make"}
                            </button>
                          </div>
                          {(isServiceable || allowExtraCopy) && !repLocked && (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => handleBuyPart(part.id)}
                              className="min-h-[38px] w-full rounded-[2px] border border-cream/20 bg-[#0A0908] py-1.5 font-mono text-[11px] font-bold uppercase text-cream/90 hover:border-amber hover:text-amber disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0"
                            >
                              {canAfford
                                ? isServiceable
                                  ? `Buy Spare ($${part.price})`
                                  : `Buy Extra ($${part.price})`
                                : `Need $${part.price - save.cash}`}
                            </button>
                          )}
                        </div>
                      ) : repLocked ? (
                        <div className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border border-cream/10 bg-[#0A0908] py-2 font-mono text-[11px] font-bold uppercase text-ink-muted-dark">
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          Requires {part.repRequired} Rep
                        </div>
                      ) : (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuyPart(part.id)}
                            className="min-h-[42px] flex-1 rounded-[2px] border border-amber bg-amber py-2 font-mono text-xs font-bold uppercase text-[#0D0C0A] transition-colors hover:bg-amber-bright disabled:cursor-not-allowed disabled:border-cream/10 disabled:bg-[#0A0908] disabled:text-ink-muted-dark/50 sm:min-h-0"
                          >
                            {canAfford
                              ? `Buy ($${part.price})`
                              : `Need $${part.price - save.cash}`}
                          </button>
                          {isCompatible && canAfford && (
                            <button
                              type="button"
                              onClick={() => {
                                if (handleBuyPart(part.id)) {
                                  handleInstallPart(part.id);
                                }
                              }}
                              className="min-h-[42px] rounded-[2px] border border-cream/25 bg-[#0A0908] px-3 py-2 font-mono text-[11px] font-bold uppercase text-cream hover:border-amber hover:text-amber sm:min-h-0"
                            >
                              Buy &amp; Fit
                            </button>
                          )}
                        </div>
                      )}

                      {part.realVendorUrl && (
                        <a
                          href={part.realVendorUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between rounded-[2px] border border-cream/10 bg-[#0A0908] px-2.5 py-1.5 font-mono text-[10px] text-ink-muted-dark transition-colors hover:border-amber/60 hover:text-amber"
                        >
                          <span>
                            {part.realVendorLabel ?? "Buy the real one →"}
                          </span>
                          <ExternalLink
                            className="h-3 w-3 shrink-0"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
