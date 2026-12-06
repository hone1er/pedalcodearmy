"use client";

import { useState } from "react";
import {
  mopedBuilds,
  calculateTierTotal,
  type MopedBuild,
  type BuildTier,
} from "@/data/build-recipes";
import {
  ChevronRight,
  DollarSign,
  Gauge,
  Wrench,
  ExternalLink,
  Lightbulb,
  ShoppingCart,
  ArrowLeft,
  Zap,
} from "lucide-react";
import Link from "next/link";

function SpecBadge({
  children,
  variant = "ink",
}: {
  children: React.ReactNode;
  variant?: "ink" | "amber" | "rust" | "paper";
}) {
  const styles = {
    ink: "border-ink bg-ink text-cream",
    amber: "border-ink bg-amber text-ink",
    rust: "border-rust bg-rust text-cream",
    paper: "border-ink/30 bg-paper text-ink",
  };
  return (
    <span
      className={`inline-block rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] ${styles[variant]}`}
    >
      {children}
    </span>
  );
}

function MopedSelector({
  onSelect,
}: {
  onSelect: (build: MopedBuild) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {mopedBuilds.map((build) => (
        <button
          key={build.id}
          type="button"
          onClick={() => onSelect(build)}
          className="zine-card-interactive group flex flex-col justify-between p-5 text-left"
        >
          <div>
            <SpecBadge variant="ink">{build.make}</SpecBadge>
            <h3 className="mt-3 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              {build.displayName}
            </h3>
            <p className="mt-1 font-mono text-xs text-ink-muted">
              {build.tiers.length} build tiers available
            </p>
          </div>
          <div className="mt-5 flex items-center gap-1.5 border-t border-ink/15 pt-3 font-mono text-xs font-bold uppercase tracking-wider text-rust">
            <span>View Builds</span>
            <ChevronRight
              size={15}
              className="transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </div>
        </button>
      ))}
    </div>
  );
}

function TierSelector({
  build,
  onSelect,
  onBack,
}: {
  build: MopedBuild;
  onSelect: (tier: BuildTier) => void;
  onBack: () => void;
}) {
  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to moped list"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border-2 border-ink bg-cream text-ink transition-colors hover:bg-ink hover:text-cream"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <SpecBadge variant="ink">{build.make}</SpecBadge>
          <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-tight text-ink">
            {build.displayName}
          </h2>
        </div>
      </div>

      <p className="mb-6 text-sm text-ink-muted sm:text-base">
        Choose your performance tier. Each level builds on the previous—always
        start with a well-tuned stock setup.
      </p>

      <div className="grid gap-5">
        {build.tiers.map((tier, index) => {
          const bandStyle =
            index === 0
              ? "bg-ink text-cream"
              : index === 1
                ? "bg-amber text-ink"
                : "bg-rust text-cream";

          return (
            <button
              key={tier.id}
              type="button"
              onClick={() => onSelect(tier)}
              className="zine-card-interactive group overflow-hidden text-left"
            >
              <div className="flex flex-col md:flex-row">
                <div
                  className={`flex flex-col justify-center border-b border-ink/20 p-6 md:w-52 md:border-b-0 md:border-r ${bandStyle}`}
                >
                  <div className="flex items-center gap-2">
                    <Zap size={18} />
                    <span className="font-display text-2xl font-extrabold uppercase tracking-wide">
                      Tier {index + 1}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs font-bold uppercase tracking-wider opacity-85">
                    {tier.name}
                  </p>
                </div>

                <div className="flex-1 p-6">
                  <div className="flex flex-wrap gap-4 font-mono text-xs font-bold text-ink">
                    <span className="inline-flex items-center gap-1 rounded-[2px] border border-ink/20 bg-paper px-2 py-1">
                      <DollarSign size={13} className="text-rust" />
                      {tier.priceRange}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-[2px] border border-ink/20 bg-paper px-2 py-1">
                      <Gauge size={13} className="text-rust" />
                      {tier.estimatedSpeed}
                    </span>
                  </div>

                  <p className="mt-3 font-display text-2xl font-bold uppercase tracking-wide text-ink">
                    {tier.tagline}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    {tier.description.slice(0, 140)}
                    {tier.description.length > 140 ? "..." : ""}
                  </p>

                  <div className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-rust">
                    <span>See Parts List</span>
                    <ChevronRight
                      size={15}
                      className="transition-transform duration-150 group-hover:translate-x-0.5"
                    />
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PartsBreakdown({
  build,
  tier,
  onBack,
  onStartOver,
}: {
  build: MopedBuild;
  tier: BuildTier;
  onBack: () => void;
  onStartOver: () => void;
}) {
  const totals = calculateTierTotal(tier);
  const tierIndex = build.tiers.findIndex((t) => t.id === tier.id);

  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to tiers"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border-2 border-ink bg-cream text-ink transition-colors hover:bg-ink hover:text-cream"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <div className="flex flex-wrap gap-2">
            <SpecBadge variant="ink">{build.make}</SpecBadge>
            <SpecBadge
              variant={
                tierIndex === 0 ? "ink" : tierIndex === 1 ? "amber" : "rust"
              }
            >
              {tier.name}
            </SpecBadge>
          </div>
          <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-tight text-ink">
            {tier.tagline}
          </h2>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="mb-6 grid gap-4 rounded-[3px] border-2 border-ink bg-amber p-6 text-ink sm:grid-cols-3">
        <div className="text-center">
          <DollarSign size={20} className="mx-auto mb-1" />
          <p className="font-mono text-2xl font-bold">
            ${totals.min.toLocaleString()}
            {totals.min !== totals.max && ` – $${totals.max.toLocaleString()}`}
          </p>
          <p className="spec-label mt-1 text-ink/80">Estimated Cost</p>
        </div>
        <div className="text-center">
          <Gauge size={20} className="mx-auto mb-1" />
          <p className="font-mono text-2xl font-bold">{tier.estimatedSpeed}</p>
          <p className="spec-label mt-1 text-ink/80">Target Speed</p>
        </div>
        <div className="text-center">
          <Wrench size={20} className="mx-auto mb-1" />
          <p className="font-mono text-2xl font-bold">{tier.parts.length}</p>
          <p className="spec-label mt-1 text-ink/80">Parts</p>
        </div>
      </div>

      {/* Description */}
      <div className="zine-card mb-6 p-6">
        <p className="text-sm leading-relaxed text-ink sm:text-base">
          {tier.description}
        </p>
      </div>

      {/* Parts List */}
      <div className="mb-6 overflow-hidden rounded-[3px] border-2 border-ink bg-cream">
        <div className="flex items-center gap-2 border-b-2 border-ink bg-ink px-5 py-3.5 text-amber">
          <ShoppingCart size={18} />
          <h3 className="font-display text-xl font-extrabold uppercase tracking-wide">
            Parts List
          </h3>
        </div>
        <div className="divide-y divide-ink/15">
          {tier.parts.map((part, index) => (
            <div
              key={index}
              className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-paper/60 sm:flex-row sm:items-center"
            >
              <div className="flex-1">
                <p className="font-semibold text-ink">{part.name}</p>
                {part.notes && (
                  <p className="mt-0.5 text-xs text-ink-muted">{part.notes}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-bold text-ink">
                  {part.priceRange ?? `$${part.price}`}
                </span>
                {part.vendorUrl && (
                  <Link
                    href={part.vendorUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-[2px] border border-ink bg-amber px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-ink transition-colors hover:bg-amber-bright"
                  >
                    {part.vendor}
                    <ExternalLink size={11} />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tips */}
      {tier.tips && tier.tips.length > 0 && (
        <div className="mb-6 overflow-hidden rounded-[3px] border-2 border-ink bg-cream">
          <div className="flex items-center gap-2 border-b border-ink/20 bg-putty px-5 py-3.5 text-ink">
            <Lightbulb size={18} className="text-rust" />
            <h3 className="font-display text-xl font-extrabold uppercase tracking-wide">
              Pro Tips
            </h3>
          </div>
          <div className="p-6">
            <ul className="space-y-3">
              {tier.tips.map((tip, index) => (
                <li key={index} className="flex items-start gap-3 text-sm text-ink">
                  <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-[2px] bg-ink font-mono text-[10px] font-bold text-amber">
                    {index + 1}
                  </span>
                  <span className="leading-relaxed">{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Vendor Links */}
      <div className="zine-card mb-6 p-6">
        <h4 className="spec-label mb-3 text-ink-muted">Where to Buy</h4>
        <div className="flex flex-wrap gap-3">
          <Link
            href="https://www.treatland.tv"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-amber px-4 py-2"
          >
            Treatland
            <ExternalLink size={13} />
          </Link>
          <Link
            href="https://www.1977mopeds.com"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline px-4 py-2"
          >
            1977 Mopeds
            <ExternalLink size={13} />
          </Link>
          <Link
            href="https://www.mopedarmy.com"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline px-4 py-2"
          >
            Moped Army Forums
            <ExternalLink size={13} />
          </Link>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onBack} className="btn-outline">
          <ArrowLeft size={15} />
          View Other Tiers
        </button>
        <button type="button" onClick={onStartOver} className="btn-amber">
          Choose Different Moped
        </button>
      </div>
    </div>
  );
}

export default function BuildCalculator() {
  const [selectedBuild, setSelectedBuild] = useState<MopedBuild | null>(null);
  const [selectedTier, setSelectedTier] = useState<BuildTier | null>(null);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      {!selectedBuild ? (
        <>
          <div className="mb-8">
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-ink sm:text-4xl">
              Choose Your Moped
            </h2>
            <p className="mt-1 text-sm text-ink-muted sm:text-base">
              Select your moped model to see recommended build paths and parts
              lists for each performance tier.
            </p>
          </div>
          <MopedSelector
            onSelect={(build) => {
              setSelectedBuild(build);
              setSelectedTier(null);
            }}
          />
        </>
      ) : !selectedTier ? (
        <TierSelector
          build={selectedBuild}
          onSelect={(tier) => setSelectedTier(tier)}
          onBack={() => {
            setSelectedBuild(null);
            setSelectedTier(null);
          }}
        />
      ) : (
        <PartsBreakdown
          build={selectedBuild}
          tier={selectedTier}
          onBack={() => setSelectedTier(null)}
          onStartOver={() => {
            setSelectedBuild(null);
            setSelectedTier(null);
          }}
        />
      )}

      {/* Disclaimer */}
      <div className="mt-10 rounded-[3px] border border-ink/20 bg-cream p-4 text-center text-xs text-ink-muted">
        <p>
          <strong className="text-ink">Note:</strong> Prices are estimates and
          may vary. Always verify compatibility with your specific model year
          and configuration. Links are provided for convenience—we are not
          affiliated with these vendors.
        </p>
      </div>
    </div>
  );
}
