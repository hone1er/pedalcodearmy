"use client";

import {
  CheckCircle2,
  ClipboardList,
  Flame,
  Gift,
  Lock,
  MapPin,
  Trophy,
  Wrench,
  XCircle,
} from "lucide-react";
import { playUiSfx, triggerHaptic } from "@/lib/simulator/audio/ui-sfx";
import { getDailyChallenge } from "@/lib/simulator/contracts/daily-challenge";
import {
  CUSTOMER_JOBS,
  type CustomerJobSpec,
  getCustomerJobById,
} from "@/lib/simulator/contracts/jobs";
import { getPartById } from "@/lib/simulator/economy/catalog";
import { useSimStore } from "@/lib/simulator/store/sim-store";
import { MopedPreviewSvg } from "../shared/bike-frame-svg";

const DIFF_STYLE: Record<
  CustomerJobSpec["difficulty"],
  { label: string; className: string }
> = {
  beginner: {
    label: "BEGINNER",
    className: "border-emerald-500/60 bg-emerald-950/50 text-emerald-300",
  },
  intermediate: {
    label: "INTERMEDIATE",
    className: "border-amber/60 bg-amber/15 text-amber",
  },
  pro: {
    label: "PRO WRENCH",
    className: "border-red-500/70 bg-red-950/60 text-red-300",
  },
};

export function ContractsBoard() {
  const {
    save,
    acceptCustomerJob,
    deliverCustomerJob,
    abandonCustomerJob,
    claimDailyChallenge,
    selectBike,
    setPhase,
  } = useSimStore();

  const activeJob = save.activeJobId
    ? getCustomerJobById(save.activeJobId)
    : undefined;
  const completedSet = new Set(save.completedJobs ?? []);
  const daily = getDailyChallenge(save);
  const dailyClaimed = save.claimedDailyDate === daily.dateKey;

  return (
    <div className="space-y-5">
      {/* Header + Daily Street Challenge */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-[2px] border border-cream/15 bg-[#141210] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-amber/40 bg-amber/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber">
              <ClipboardList className="h-3 w-3" aria-hidden="true" />
              East Bay Wrench Contracts
            </span>
            <span className="rounded-[2px] border border-cream/15 bg-[#0A0908] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-cream/85">
              Completed: {completedSet.size}/{CUSTOMER_JOBS.length}
            </span>
          </div>
          <h2 className="mt-2 font-display text-4xl font-extrabold uppercase leading-none tracking-wide text-cream">
            Customer Repair Jobs
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted-dark sm:text-sm">
            Roll a local rider&apos;s broken moped onto your garage lift,
            diagnose it with your real tools &amp; dyno, fix every fault, and
            deliver it running clean for big cash &amp; rep payouts.
          </p>
        </div>

        {/* Daily East Bay Challenge Card */}
        <div className="flex flex-col justify-between rounded-[2px] border border-cyan-500/45 bg-[#101618] p-4 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-300">
                <Trophy className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
                Daily Street Challenge
              </span>
              <span className="font-mono text-[10px] font-bold uppercase text-amber">
                +${daily.rewardCash} · +{daily.rewardRep} REP
              </span>
            </div>
            <h3 className="mt-1.5 font-display text-2xl font-extrabold uppercase tracking-wide text-cream">
              {daily.title}
            </h3>
            <p className="mt-1 text-xs text-cream/80">{daily.description}</p>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-cream/10 pt-2.5">
            <span className="font-mono text-[11px] font-bold uppercase text-cyan-200 tabular-nums">
              {daily.progressText}
            </span>
            {dailyClaimed ? (
              <span className="inline-flex items-center gap-1 rounded-[2px] border border-emerald-500/60 bg-emerald-950/50 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Claimed Today
              </span>
            ) : daily.completed ? (
              <button
                type="button"
                onClick={() => {
                  if (claimDailyChallenge()) {
                    playUiSfx("buy-register");
                    triggerHaptic("success");
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-[2px] border border-amber bg-amber px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-[#0D0C0A] hover:bg-amber-bright"
              >
                <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                Claim Bonus
              </button>
            ) : (
              <span className="font-mono text-[10px] uppercase text-ink-muted-dark">
                In Progress
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Active Job Ticket Banner */}
      {activeJob && (
        <section
          aria-label="Active customer repair ticket"
          className="rounded-[2px] border-2 border-amber bg-[#191610] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                Currently On Your Lift
              </span>
              <h3 className="mt-1 font-display text-2xl font-extrabold uppercase text-cream">
                {activeJob.bikeNickname} — {activeJob.title}
              </h3>
              <p className="mt-0.5 text-xs text-cream/80">
                Customer: {activeJob.customerName} ({activeJob.neighborhood}) ·
                Payout: <strong className="text-amber">${activeJob.rewardCash}</strong>{" "}
                + <strong className="text-cyan-300">{activeJob.rewardRep} Rep</strong>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playUiSfx("tab-click");
                  selectBike(`job-bike-${activeJob.id}`);
                  setPhase("GARAGE");
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border border-cream/25 bg-[#0A0908] px-3 py-1.5 font-mono text-xs font-bold uppercase text-cream hover:border-amber hover:text-amber sm:min-h-0"
              >
                <Wrench className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
                Wrench in Bay
              </button>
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
                className="inline-flex min-h-[40px] items-center gap-1 rounded-[2px] border border-red-500/50 bg-red-950/40 px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase text-red-200 hover:bg-red-900/60 sm:min-h-0"
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Drop
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Jobs Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {CUSTOMER_JOBS.map((job) => {
          const isCompleted = completedSet.has(job.id);
          const isActive = save.activeJobId === job.id;
          const locked = save.rep < job.repRequired;
          const diff = DIFF_STYLE[job.difficulty];
          const hw = job.starterHardware ?? {};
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
              key={job.id}
              className={`flex flex-col justify-between rounded-[2px] border bg-[#141210] p-5 transition-colors ${
                isActive
                  ? "border-amber"
                  : isCompleted
                    ? "border-emerald-500/45"
                    : locked
                      ? "border-cream/10 opacity-75"
                      : "border-cream/15 hover:border-amber/60"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${diff.className}`}
                    >
                      {diff.label}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-muted-dark">
                      <MapPin className="h-3 w-3 text-amber" aria-hidden="true" />
                      {job.neighborhood}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-xs font-bold tabular-nums">
                    <span className="text-amber">+${job.rewardCash}</span>
                    <span className="text-cyan-300">+{job.rewardRep} REP</span>
                  </div>
                </div>

                {/* Bike Preview */}
                <div className="mt-3 overflow-hidden rounded-[2px] border border-cream/15 bg-[#0A0908]">
                  <MopedPreviewSvg
                    idPrefix={`job-${job.id}`}
                    make={job.make}
                    colorHex={job.colorHex}
                    accentHex={job.accentHex}
                    exhaustVisual={exhaustVisual}
                    cylinderVisual={cylinderVisual}
                    airFilterVisual={airFilterVisual}
                    label={`${job.bikeNickname} customer job preview`}
                    className="h-36 w-full"
                  />
                </div>

                <h3 className="mt-3 font-display text-2xl font-extrabold uppercase leading-tight tracking-wide text-cream">
                  {job.title}
                </h3>
                <p className="mt-0.5 font-mono text-[10px] uppercase text-amber">
                  {job.customerName} · {job.bikeNickname}
                </p>

                <blockquote className="mt-2.5 rounded-[2px] border border-cream/10 border-l-2 border-l-amber bg-[#0A0908] p-3 font-mono text-xs leading-relaxed text-cream/85">
                  &ldquo;{job.complaint}&rdquo;
                </blockquote>
              </div>

              <div className="mt-4 border-t border-cream/10 pt-3.5">
                {isActive ? (
                  <button
                    type="button"
                    onClick={() => {
                      playUiSfx("tab-click");
                      selectBike(`job-bike-${job.id}`);
                      setPhase("GARAGE");
                    }}
                    className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[2px] border border-amber bg-amber/15 py-2 font-mono text-xs font-bold uppercase text-amber hover:bg-amber hover:text-[#0D0C0A] sm:min-h-0"
                  >
                    <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                    On Lift — Open Garage
                  </button>
                ) : isCompleted ? (
                  <div className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border border-emerald-500/50 bg-emerald-950/40 py-2 font-mono text-xs font-bold uppercase text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Delivered &amp; Paid
                  </div>
                ) : locked ? (
                  <div className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border border-cream/10 bg-[#0A0908] py-2 font-mono text-[11px] font-bold uppercase text-ink-muted-dark">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Requires {job.repRequired} Street Rep ({save.rep}/{job.repRequired})
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={Boolean(activeJob)}
                    onClick={() => {
                      if (acceptCustomerJob(job.id)) {
                        playUiSfx("countdown-go");
                        triggerHaptic("success");
                        setPhase("GARAGE");
                      } else {
                        playUiSfx("error-buzz");
                      }
                    }}
                    className="min-h-[44px] w-full rounded-[2px] border-2 border-amber bg-amber py-2.5 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#0D0C0A] transition-colors hover:bg-amber-bright disabled:cursor-not-allowed disabled:border-cream/10 disabled:bg-[#0A0908] disabled:text-ink-muted-dark/50"
                  >
                    {activeJob
                      ? "Finish Current Job First"
                      : `Accept Job (+$${job.rewardCash} / +${job.rewardRep} Rep)`}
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
