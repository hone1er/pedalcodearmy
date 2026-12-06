"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { mopeds, uniqueMakes, uniqueOwners, type Moped } from "@/data/mopeds";
import { Instagram, X, Filter, Users, Bike, Wrench } from "lucide-react";

type FilterState = {
  make: string;
  owner: string;
  hasSetup: boolean;
};

function SpecBadge({
  children,
  variant = "ink",
}: {
  children: React.ReactNode;
  variant?: "amber" | "rust" | "ink" | "paper";
}) {
  const styles = {
    amber: "border-ink bg-amber text-ink",
    rust: "border-rust bg-rust text-cream",
    ink: "border-ink bg-ink text-cream",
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

function MopedCard({
  moped,
  onSelect,
}: {
  moped: Moped;
  onSelect: (moped: Moped) => void;
}) {
  return (
    <article className="zine-card-interactive group overflow-hidden">
      <button
        type="button"
        onClick={() => onSelect(moped)}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-putty text-left"
      >
        <Image
          src={moped.image}
          alt={moped.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {moped.setup && (
          <div className="absolute right-2.5 top-2.5">
            <SpecBadge variant="amber">Specs</SpecBadge>
          </div>
        )}
        {moped.country && (
          <div className="absolute left-2.5 top-2.5">
            <SpecBadge variant="ink">{moped.country}</SpecBadge>
          </div>
        )}
      </button>

      <div className="border-t border-ink/20 p-4">
        <button
          type="button"
          onClick={() => onSelect(moped)}
          className="block w-full truncate text-left font-display text-xl font-extrabold uppercase tracking-wide text-ink transition-colors hover:text-rust"
        >
          {moped.name}
        </button>
        <p className="font-mono text-xs text-ink-muted">
          {moped.make} {moped.model}
        </p>
        <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-2.5">
          <span className="text-xs font-medium text-ink-muted">
            {moped.owner}
          </span>
          {moped.ownerInstagram && (
            <Link
              href={`https://instagram.com/${moped.ownerInstagram}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${moped.owner} on Instagram`}
              className="text-ink-muted transition-colors hover:text-rust"
            >
              <Instagram size={15} />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

function MopedDetailModal({
  moped,
  isOpen,
  onClose,
}: {
  moped: Moped | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!moped) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-[3px] border-2 border-ink bg-cream p-0 text-ink">
        <div className="relative aspect-video w-full bg-ink">
          <Image
            src={moped.image}
            alt={moped.name}
            fill
            sizes="(max-width: 768px) 100vw, 672px"
            className="object-contain"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-cream/30 bg-ink/90 text-cream transition-colors hover:border-amber hover:text-amber"
          >
            <X size={18} />
          </button>
        </div>

        <div className="border-t-2 border-ink p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-3xl font-extrabold uppercase tracking-wide text-ink">
              {moped.name}
            </DialogTitle>
          </DialogHeader>

          <div className="mt-4 space-y-5">
            <div className="flex flex-wrap gap-2">
              <SpecBadge variant="ink">{moped.make}</SpecBadge>
              <SpecBadge variant="amber">{moped.model}</SpecBadge>
              {moped.country && (
                <SpecBadge variant="rust">{moped.country}</SpecBadge>
              )}
            </div>

            <div className="flex items-center gap-3 rounded-[2px] border border-ink/20 bg-paper p-3">
              {moped.ownerImage && (
                <div className="relative h-10 w-10 overflow-hidden rounded-[2px] border border-ink">
                  <Image
                    src={moped.ownerImage}
                    alt={moped.owner}
                    fill
                    sizes="40px"
                    className="object-cover"
                  />
                </div>
              )}
              <div>
                <p className="text-sm font-semibold text-ink">{moped.owner}</p>
                {moped.ownerInstagram && (
                  <Link
                    href={`https://instagram.com/${moped.ownerInstagram}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs text-rust hover:underline"
                  >
                    <Instagram size={13} />@{moped.ownerInstagram}
                  </Link>
                )}
              </div>
            </div>

            {moped.setup && (
              <div className="rounded-[2px] border-2 border-ink bg-paper p-4">
                <p className="spec-label mb-3 text-rust">Build Specs</p>
                <div className="spec-rule mb-3" aria-hidden="true" />
                <div className="grid gap-3 sm:grid-cols-2">
                  {moped.setup.kit && (
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                        Kit
                      </span>
                      <p className="text-sm font-semibold text-ink">
                        {moped.setup.kit}
                      </p>
                    </div>
                  )}
                  {moped.setup.carb && (
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                        Carb
                      </span>
                      <p className="text-sm font-semibold text-ink">
                        {moped.setup.carb}
                      </p>
                    </div>
                  )}
                  {moped.setup.pipe && (
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                        Pipe
                      </span>
                      <p className="text-sm font-semibold text-ink">
                        {moped.setup.pipe}
                      </p>
                    </div>
                  )}
                  {moped.setup.variator && (
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                        Variator
                      </span>
                      <p className="text-sm font-semibold text-ink">
                        {moped.setup.variator}
                      </p>
                    </div>
                  )}
                  {moped.setup.otherMods && (
                    <div className="sm:col-span-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                        Other Mods
                      </span>
                      <p className="text-sm font-semibold text-ink">
                        {moped.setup.otherMods}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function FilterSidebar({
  filters,
  onFilterChange,
  onReset,
  mopedCount,
}: {
  filters: FilterState;
  onFilterChange: (key: keyof FilterState, value: string | boolean) => void;
  onReset: () => void;
  mopedCount: number;
}) {
  const hasActiveFilters =
    filters.make !== "" || filters.owner !== "" || filters.hasSetup;

  return (
    <div className="rounded-[3px] border-2 border-ink bg-cream p-5">
      <div className="mb-4 flex items-center justify-between border-b border-ink/15 pb-3">
        <h2 className="flex items-center gap-2 font-display text-xl font-extrabold uppercase tracking-wide text-ink">
          <Filter size={16} />
          Filters
        </h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="font-mono text-[11px] font-bold uppercase tracking-wider text-rust underline underline-offset-4 hover:text-rust-dark"
          >
            Reset
          </button>
        )}
      </div>

      <div className="space-y-4">
        <div>
          <label
            htmlFor="fleet-make"
            className="spec-label mb-1.5 block text-ink-muted"
          >
            Make
          </label>
          <select
            id="fleet-make"
            value={filters.make}
            onChange={(e) => onFilterChange("make", e.target.value)}
            className="h-10 w-full rounded-[2px] border border-ink/30 bg-paper/60 px-2.5 text-sm font-medium text-ink focus:border-ink focus:outline-none"
          >
            <option value="">All Makes</option>
            {uniqueMakes.map((make) => (
              <option key={make} value={make}>
                {make}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="fleet-owner"
            className="spec-label mb-1.5 block text-ink-muted"
          >
            Owner
          </label>
          <select
            id="fleet-owner"
            value={filters.owner}
            onChange={(e) => onFilterChange("owner", e.target.value)}
            className="h-10 w-full rounded-[2px] border border-ink/30 bg-paper/60 px-2.5 text-sm font-medium text-ink focus:border-ink focus:outline-none"
          >
            <option value="">All Owners</option>
            {uniqueOwners.map((owner) => (
              <option key={owner} value={owner}>
                {owner}
              </option>
            ))}
          </select>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 pt-1">
          <input
            type="checkbox"
            checked={filters.hasSetup}
            onChange={(e) => onFilterChange("hasSetup", e.target.checked)}
            className="h-4 w-4 rounded-[2px] border-ink accent-ink"
          />
          <span className="text-sm font-medium text-ink">
            With Build Specs Only
          </span>
        </label>
      </div>

      <div className="spec-rule my-5" aria-hidden="true" />
      <p className="text-center font-mono text-xs text-ink-muted">
        Showing <strong className="text-ink">{mopedCount}</strong>{" "}
        {mopedCount === 1 ? "moped" : "mopeds"}
      </p>
    </div>
  );
}

function StatsBar() {
  const totalMopeds = mopeds.length;
  const totalOwners = uniqueOwners.length;
  const totalMakes = uniqueMakes.length;
  const withSpecs = mopeds.filter((m) => m.setup).length;

  return (
    <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
      {[
        { label: "Total Mopeds", value: totalMopeds, icon: Bike },
        { label: "Riders", value: totalOwners, icon: Users },
        { label: "Makes", value: totalMakes, icon: Filter },
        { label: "Documented Builds", value: withSpecs, icon: Wrench },
      ].map((stat) => (
        <div
          key={stat.label}
          className="rounded-[3px] border border-ink/20 bg-cream p-4"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
              {stat.label}
            </span>
            <stat.icon className="h-4 w-4 text-rust" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-ink">
            {stat.value}
          </p>
        </div>
      ))}
    </div>
  );
}

export default function FleetGallery() {
  const [filters, setFilters] = useState<FilterState>({
    make: "",
    owner: "",
    hasSetup: false,
  });
  const [selectedMoped, setSelectedMoped] = useState<Moped | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filteredMopeds = useMemo(() => {
    return mopeds.filter((moped) => {
      if (filters.make && moped.make !== filters.make) return false;
      if (filters.owner && moped.owner !== filters.owner) return false;
      if (filters.hasSetup && !moped.setup) return false;
      return true;
    });
  }, [filters]);

  const handleFilterChange = (
    key: keyof FilterState,
    value: string | boolean,
  ) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters({ make: "", owner: "", hasSetup: false });
  };

  const handleSelectMoped = (moped: Moped) => {
    setSelectedMoped(moped);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedMoped(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <StatsBar />

      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 lg:flex-shrink-0">
          <div className="lg:sticky lg:top-24">
            <FilterSidebar
              filters={filters}
              onFilterChange={handleFilterChange}
              onReset={handleResetFilters}
              mopedCount={filteredMopeds.length}
            />
          </div>
        </aside>

        {/* Gallery Grid */}
        <div className="flex-1">
          {filteredMopeds.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-[3px] border-2 border-ink bg-cream p-6">
              <div className="text-center">
                <p className="font-display text-2xl font-extrabold uppercase text-ink">
                  No mopeds found
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  Try adjusting your filters.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="btn-amber mt-4"
                >
                  Reset Filters
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMopeds.map((moped) => (
                <MopedCard
                  key={moped.id}
                  moped={moped}
                  onSelect={handleSelectMoped}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <MopedDetailModal
        moped={selectedMoped}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </div>
  );
}
