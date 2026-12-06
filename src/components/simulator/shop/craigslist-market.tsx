"use client";

import { CheckCircle2, Lock, MapPin, Tag, Wrench } from "lucide-react";
import { playUiSfx, triggerHaptic } from "@/lib/simulator/audio/ui-sfx";
import type { SimBikeMake } from "@/lib/simulator/contract";
import {
  CRAIGSLIST_LISTINGS,
  getPartById,
} from "@/lib/simulator/economy/catalog";
import {
  LISTING_HARDWARE,
  useSimStore,
} from "@/lib/simulator/store/sim-store";
import { MopedPreviewSvg } from "../shared/bike-frame-svg";

const MAKE_SPECS: Record<
  SimBikeMake,
  { label: string; engine: string; drive: string }
> = {
  "puch-maxi": {
    label: "PUCH MAXI",
    engine: "E50 Single-Speed",
    drive: "Centrifugal Clutch",
  },
  "honda-hobbit": {
    label: "HONDA HOBBIT",
    engine: "PA50 49cc",
    drive: "Variated Belt",
  },
  "derbi-variant": {
    label: "DERBI VARIANT",
    engine: "Flat Reed 49cc",
    drive: "Variated Belt",
  },
  "tomos-a35": {
    label: "TOMOS A35",
    engine: "A35 2-Speed",
    drive: "2-Speed Auto",
  },
};

const BAY_NEIGHBORHOODS = [
  "oakland / temescal",
  "berkeley / ashby",
  "alameda / west end",
  "emeryville / san pablo",
  "oakland / fruitvale",
  "el cerrito / del norte",
];

export function CraigslistMarket() {
  const { save, buyCraigslistBike, selectBike, setPhase } = useSimStore();

  return (
    <div className="space-y-5">
      {/* Gritty Bay Area Craigslist Console Masthead */}
      <div className="rounded-[2px] border border-cream/15 bg-[#141210] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream/10 pb-3">
          <p className="font-mono text-[11px] font-bold text-purple-300/90">
            sfbay.craigslist.org &gt; east bay &gt; motorcycles/scooters &gt; by
            owner
          </p>
          <div className="flex items-center gap-2">
            <span className="rounded-[2px] border border-cream/15 bg-[#0A0908] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-cream/85">
              Fleet: {save.bikes.length}/{CRAIGSLIST_LISTINGS.length + 1} Bikes
            </span>
            <span className="rounded-[2px] border border-amber/40 bg-amber/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-amber">
              CASH ONLY
            </span>
          </div>
        </div>

        <div className="mt-4">
          <h2 className="font-display text-4xl font-extrabold uppercase leading-none tracking-wide text-cream">
            East Bay Classifieds
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-muted-dark">
            PUCH / HOBBIT / DERBI / TOMOS — &ldquo;Ran when parked, probably
            just needs a carb clean. I know what I have.&rdquo; Every find
            brings its own mechanical mysteries to diagnose back in your bay.
          </p>
        </div>
      </div>

      {/* Listings Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {CRAIGSLIST_LISTINGS.map((listing, idx) => {
          const ownedBike = save.bikes.find(
            (b) => b.id === listing.id || b.id === `bike-${listing.id}`,
          );
          const repLocked = save.rep < listing.repRequired;
          const repPct =
            listing.repRequired > 0
              ? Math.min(100, Math.round((save.rep / listing.repRequired) * 100))
              : 100;
          const canAfford = save.cash >= listing.price;
          const location =
            BAY_NEIGHBORHOODS[idx % BAY_NEIGHBORHOODS.length] ?? "east bay";
          const spec = MAKE_SPECS[listing.make];
          const hw = LISTING_HARDWARE[listing.id] ?? {};
          const exhaustVisual =
            (hw.exhaust ? getPartById(hw.exhaust)?.visualTag : undefined) ??
            "stock";
          const cylinderVisual =
            (hw.cylinder ? getPartById(hw.cylinder)?.visualTag : undefined) ??
            "stock";
          const airFilterVisual =
            (hw["air-filter"]
              ? getPartById(hw["air-filter"])?.visualTag
              : undefined) ?? "stock";

          return (
            <article
              key={listing.id}
              className={`flex flex-col justify-between rounded-[2px] border bg-[#141210] p-5 transition-colors ${
                ownedBike
                  ? "border-emerald-500/50"
                  : "border-cream/15 hover:border-amber/60"
              }`}
            >
              <div>
                {/* Classifieds meta row */}
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-ink-muted-dark">
                  <span className="inline-flex items-center gap-1">
                    <MapPin
                      className="h-3.5 w-3.5 text-amber"
                      aria-hidden="true"
                    />
                    ({location})
                  </span>
                  <span className="rounded-[2px] border border-cream/15 bg-[#0A0908] px-2 py-0.5 text-[10px] font-bold uppercase text-cream/85">
                    {spec.label}
                  </span>
                </div>

                {/* Bike Visual Preview */}
                <div className="relative mt-3 overflow-hidden rounded-[2px] border border-cream/15 bg-[#0A0908]">
                  <MopedPreviewSvg
                    idPrefix={`cl-${listing.id}`}
                    make={listing.make}
                    colorHex={listing.colorHex}
                    accentHex={listing.accentHex}
                    exhaustVisual={exhaustVisual}
                    cylinderVisual={cylinderVisual}
                    airFilterVisual={airFilterVisual}
                    label={`${listing.title} side profile preview`}
                    className="h-40 w-full sm:h-44"
                  />
                  <div className="pointer-events-none absolute bottom-2 left-2 flex flex-wrap gap-1">
                    {cylinderVisual !== "stock" && (
                      <span className="rounded-[2px] border border-amber/60 bg-[#0A0908]/90 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-amber">
                        Kitted Top End
                      </span>
                    )}
                    {exhaustVisual !== "stock" && (
                      <span className="rounded-[2px] border border-cyan-400/60 bg-[#0A0908]/90 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-cyan-300">
                        Aftermarket Pipe
                      </span>
                    )}
                  </div>
                </div>

                {/* Title + Price + Paint Swatch */}
                <div className="mt-3 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      aria-hidden="true"
                      className="mt-0.5 flex h-11 w-11 shrink-0 flex-col overflow-hidden rounded-[2px] border border-cream/40"
                    >
                      <span
                        className="h-2/3 w-full"
                        style={{ backgroundColor: listing.colorHex }}
                      />
                      <span
                        className="h-1/3 w-full"
                        style={{ backgroundColor: listing.accentHex }}
                      />
                    </div>
                    <div>
                      <h3 className="font-display text-2xl font-bold leading-tight text-cream">
                        {listing.title}
                      </h3>
                      <p className="mt-0.5 font-mono text-[10px] uppercase text-ink-muted-dark">
                        {spec.engine} · {spec.drive} · Bill of Sale
                      </p>
                    </div>
                  </div>

                  <span
                    className="shrink-0 rounded-[2px] border border-amber/60 bg-[#0A0908] px-2.5 py-1 text-lg font-bold tabular-nums text-amber"
                    style={{
                      fontFamily: "var(--font-orbitron), Orbitron, monospace",
                    }}
                  >
                    ${listing.price}
                  </span>
                </div>

                {/* Seller Blurb */}
                <blockquote className="mt-3.5 rounded-[2px] border border-cream/10 border-l-2 border-l-amber bg-[#0A0908] p-3 font-mono text-xs leading-relaxed text-cream/85">
                  &ldquo;{listing.sellerBlurb}&rdquo;
                </blockquote>

                {/* Honest Mystery Tag & Rep Gate Bar (never spoils starterFaults) */}
                <div className="mt-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase">
                    <span className="inline-flex items-center gap-1.5 font-bold text-amber">
                      <Tag className="h-3 w-3" aria-hidden="true" />
                      Bring tools &amp; a pickup
                    </span>
                    {listing.repRequired > 0 && (
                      <span
                        className={
                          repLocked
                            ? "font-bold text-red-400"
                            : "text-emerald-400"
                        }
                      >
                        Rep Gate: {save.rep}/{listing.repRequired}
                      </span>
                    )}
                  </div>
                  {repLocked && (
                    <div className="h-1.5 w-full overflow-hidden rounded-[1px] bg-cream/10">
                      <div
                        className="h-full bg-amber/70"
                        style={{ width: `${repPct}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Action CTA */}
              <div className="mt-5 border-t border-cream/10 pt-4">
                {ownedBike ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      In Your Garage
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playUiSfx("bike-switch");
                        triggerHaptic("tap");
                        selectBike(ownedBike.id);
                        setPhase("GARAGE");
                      }}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[2px] border border-emerald-500/60 bg-emerald-950/50 px-3.5 py-2 font-mono text-xs font-bold uppercase text-emerald-200 transition-colors hover:bg-emerald-400 hover:text-[#0D0C0A] sm:min-h-0"
                    >
                      <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                      Wrench on Bike
                    </button>
                  </div>
                ) : repLocked ? (
                  <div className="flex min-h-[42px] items-center justify-center gap-2 rounded-[2px] border border-cream/10 bg-[#0A0908] py-2.5 font-mono text-[11px] font-bold uppercase text-ink-muted-dark">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Seller Requires {listing.repRequired}+ Street Rep
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => {
                      if (buyCraigslistBike(listing.id)) {
                        playUiSfx("buy-register");
                        triggerHaptic("success");
                      } else {
                        playUiSfx("error-buzz");
                      }
                    }}
                    className="min-h-[44px] w-full rounded-[2px] border-2 border-amber bg-amber py-2.5 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#0D0C0A] transition-colors hover:bg-amber-bright disabled:cursor-not-allowed disabled:border-cream/10 disabled:bg-[#0A0908] disabled:text-ink-muted-dark/50"
                  >
                    {canAfford
                      ? `Meet Seller & Buy ($${listing.price})`
                      : `Need $${listing.price - save.cash} More Cash`}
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
