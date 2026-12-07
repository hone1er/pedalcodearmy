"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, Bookmark, Flame, Gauge, Play, RotateCcw } from "lucide-react";
import type { PulseSynth } from "@/lib/simulator/audio/pulse-synth";
import { playUiSfx, triggerHaptic } from "@/lib/simulator/audio/ui-sfx";
import type { OwnedBike } from "@/lib/simulator/contract";
import {
  type DynoResult,
  buildDynoAudioSnapshot,
  runDynoSweep,
} from "@/lib/simulator/engine/dyno";

export interface DynoBenchProps {
  bike: OwnedBike;
  ensureSynth: () => PulseSynth;
  onStopStandTest?: () => void;
  onPullComplete?: (peakHp: number) => void;
}

const SWEEP_DURATION_MS = 2700;

function formatDelta(val: number, decimals = 2): string {
  const rounded = Number(val.toFixed(decimals));
  if (rounded === 0) return "0";
  return `${rounded > 0 ? "+" : ""}${rounded.toFixed(decimals)}`;
}

export function DynoBench({
  bike,
  ensureSynth,
  onStopStandTest,
  onPullComplete,
}: DynoBenchProps) {
  const [latestPull, setLatestPull] = useState<DynoResult | null>(null);
  const [baselinePull, setBaselinePull] = useState<DynoResult | null>(null);
  const [isPulling, setIsPulling] = useState(false);
  const [pullProgress, setPullProgress] = useState(1);
  const [liveRpm, setLiveRpm] = useState(0);
  const [liveHp, setLiveHp] = useState(0);
  const [blockMessage, setBlockMessage] = useState<string | null>(null);

  const rafRef = useRef<number | null>(null);
  const prevBikeIdRef = useRef<string>(bike.id);

  // Reset curves when switching bikes
  useEffect(() => {
    if (prevBikeIdRef.current !== bike.id) {
      prevBikeIdRef.current = bike.id;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setIsPulling(false);
      setLatestPull(null);
      setBaselinePull(null);
      setPullProgress(1);
      setBlockMessage(null);
    }
  }, [bike.id]);

  // Cleanup animation on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleRunPull = () => {
    if (isPulling) return;
    onStopStandTest?.();
    const result = runDynoSweep(bike);
    if (!result.canRun) {
      playUiSfx("error-buzz");
      setBlockMessage(result.blockReason ?? "Engine won't fire on the dyno.");
      return;
    }
    setBlockMessage(null);

    // Promote the previous pull to ghost baseline automatically if none pinned yet
    if (latestPull?.bikeId === bike.id && !baselinePull) {
      setBaselinePull(latestPull);
    }

    const synth = ensureSynth();
    playUiSfx("countdown-go");
    triggerHaptic("tap");

    setLatestPull(result);
    setIsPulling(true);
    setPullProgress(0);

    const startMs = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startMs;
      const t = Math.min(1, elapsed / SWEEP_DURATION_MS);
      // Ease slightly so the powerband sweep feels punchy and dramatic
      const eased = t < 0.85 ? Math.pow(t / 0.85, 0.92) : 1;
      setPullProgress(eased);

      const pts = result.points;
      const idx = Math.min(
        pts.length - 1,
        Math.max(0, Math.floor(eased * (pts.length - 1))),
      );
      const pt = pts[idx];
      if (pt) {
        setLiveRpm(pt.rpm);
        setLiveHp(pt.hp);
        // Wind down smoothly at the very end of the sweep
        const audioRpm =
          t > 0.88 ? Math.max(1800, pt.rpm * (1 - ((t - 0.88) / 0.12) * 0.65)) : pt.rpm;
        synth.update(buildDynoAudioSnapshot(bike, audioRpm, t));
      }

      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        synth.update(null);
        setIsPulling(false);
        setPullProgress(1);
        onPullComplete?.(result.peakHp);
        triggerHaptic("success");
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  // Chart geometry
  const chart = useMemo(() => {
    const W = 340;
    const H = 165;
    const padL = 32;
    const padR = 14;
    const padT = 16;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const activePts = latestPull?.points ?? [];
    const ghostPts = baselinePull?.points ?? [];
    const allPts = [...activePts, ...ghostPts];

    const minRpm = 2400;
    const maxRpm = Math.max(
      8000,
      latestPull?.maxRpm ?? 0,
      baselinePull?.maxRpm ?? 0,
    );
    const maxY = Math.max(
      3.5,
      ...allPts.map((p) => Math.max(p.hp, p.torqueNm)),
    ) * 1.15;

    const toX = (rpm: number) =>
      padL + ((rpm - minRpm) / Math.max(1, maxRpm - minRpm)) * plotW;
    const toY = (val: number) => padT + plotH - (val / Math.max(0.1, maxY)) * plotH;

    const visibleCount = Math.max(
      1,
      Math.round(activePts.length * Math.max(0.02, pullProgress)),
    );
    const drawnPts = activePts.slice(0, visibleCount);

    const hpLine = drawnPts
      .map((p) => `${toX(p.rpm).toFixed(1)},${toY(p.hp).toFixed(1)}`)
      .join(" ");
    const trqLine = drawnPts
      .map((p) => `${toX(p.rpm).toFixed(1)},${toY(p.torqueNm).toFixed(1)}`)
      .join(" ");
    const ghostHpLine = ghostPts
      .map((p) => `${toX(p.rpm).toFixed(1)},${toY(p.hp).toFixed(1)}`)
      .join(" ");

    const cursorPt = drawnPts[drawnPts.length - 1] ?? null;
    const bandX1 = latestPull ? toX(latestPull.powerbandStartRpm) : 0;
    const bandX2 = latestPull ? toX(latestPull.powerbandEndRpm) : 0;

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      minRpm,
      maxRpm,
      maxY,
      toX,
      toY,
      hpLine,
      trqLine,
      ghostHpLine,
      cursorPt,
      bandX1,
      bandX2,
    };
  }, [latestPull, baselinePull, pullProgress]);

  const hpDelta =
    latestPull && baselinePull && !isPulling
      ? latestPull.peakHp - baselinePull.peakHp
      : null;
  const speedDelta =
    latestPull && baselinePull && !isPulling
      ? latestPull.estTopSpeedMph - baselinePull.estTopSpeedMph
      : null;

  return (
    <div className="space-y-3">
      {/* Header + Action CTA */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-amber">
            <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
            East Bay Chassis Dyno
          </span>
          <p className="mt-0.5 text-[11px] text-ink-muted-dark">
            Strap {bike.nickname} to the drum to plot real WHP, torque, and pipe
            powerband.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunPull}
          disabled={isPulling}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] border px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors sm:min-h-0 ${
            isPulling
              ? "border-emerald-400 bg-emerald-400/20 text-emerald-300"
              : "border-amber bg-amber text-[#0D0C0A] hover:bg-amber-bright"
          }`}
        >
          {isPulling ? (
            <>
              <Flame className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
              Pulling… {Math.round(liveRpm)} RPM
            </>
          ) : (
            <>
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              Run Dyno Pull
            </>
          )}
        </button>
      </div>

      {blockMessage && (
        <div className="rounded-[2px] border border-red-500/70 bg-red-950/40 px-3 py-2 font-mono text-[11px] font-bold text-red-200">
          {blockMessage}
        </div>
      )}

      {/* SVG Dyno Chart */}
      <div className="rounded-[2px] border border-cream/15 bg-[#0A0908] p-2.5">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] font-bold uppercase">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-amber">
              <span className="h-1.5 w-3 rounded-[1px] bg-amber" />
              WHP
            </span>
            <span className="inline-flex items-center gap-1 text-cyan-300">
              <span className="h-1.5 w-3 rounded-[1px] bg-cyan-400" />
              Torque (N·m)
            </span>
            {baselinePull && (
              <span className="inline-flex items-center gap-1 text-cream/55">
                <span className="h-0.5 w-3 border-t border-dashed border-cream/60" />
                Baseline (#{baselinePull.mainJet})
              </span>
            )}
          </div>
          {isPulling && (
            <span
              className="tabular-nums text-emerald-300"
              style={{ fontFamily: "var(--font-orbitron), Orbitron, monospace" }}
            >
              {liveHp.toFixed(2)} HP
            </span>
          )}
        </div>

        <svg
          viewBox={`0 0 ${chart.W} ${chart.H}`}
          role="img"
          aria-label="Horsepower and torque dyno curve"
          className="h-44 w-full"
        >
          {/* Grid lines */}
          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const y = chart.padT + chart.plotH * (1 - frac);
            const val = (chart.maxY * frac).toFixed(1);
            return (
              <g key={frac}>
                <line
                  x1={chart.padL}
                  y1={y}
                  x2={chart.W - chart.padR}
                  y2={y}
                  stroke="#1F1C17"
                  strokeWidth="1"
                />
                <text
                  x={chart.padL - 4}
                  y={y + 3}
                  textAnchor="end"
                  fill="#71717A"
                  fontSize="8"
                  fontFamily="monospace"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* RPM X-axis ticks */}
          {[3000, 5000, 7000, 9000, 11000]
            .filter((r) => r <= chart.maxRpm + 200)
            .map((rpm) => {
              const x = chart.toX(rpm);
              return (
                <g key={rpm}>
                  <line
                    x1={x}
                    y1={chart.padT}
                    x2={x}
                    y2={chart.padT + chart.plotH}
                    stroke="#1F1C17"
                    strokeWidth="1"
                  />
                  <text
                    x={x}
                    y={chart.H - 8}
                    textAnchor="middle"
                    fill="#71717A"
                    fontSize="8"
                    fontFamily="monospace"
                  >
                    {rpm / 1000}k
                  </text>
                </g>
              );
            })}

          {/* Axes */}
          <line
            x1={chart.padL}
            y1={chart.padT + chart.plotH}
            x2={chart.W - chart.padR}
            y2={chart.padT + chart.plotH}
            stroke="#3F3A32"
            strokeWidth="1.5"
          />
          <line
            x1={chart.padL}
            y1={chart.padT}
            x2={chart.padL}
            y2={chart.padT + chart.plotH}
            stroke="#3F3A32"
            strokeWidth="1.5"
          />

          {/* Shaded Powerband Zone */}
          {latestPull && !isPulling && chart.bandX2 > chart.bandX1 && (
            <rect
              x={chart.bandX1}
              y={chart.padT}
              width={chart.bandX2 - chart.bandX1}
              height={chart.plotH}
              fill="#E09F1F"
              opacity="0.09"
            />
          )}

          {/* Baseline Ghost HP Curve */}
          {chart.ghostHpLine && (
            <polyline
              points={chart.ghostHpLine}
              fill="none"
              stroke="#F4EFE6"
              strokeOpacity="0.45"
              strokeWidth="1.75"
              strokeDasharray="4 3"
              strokeLinejoin="round"
            />
          )}

          {/* Active Torque Curve (Cyan) */}
          {chart.trqLine && (
            <polyline
              points={chart.trqLine}
              fill="none"
              stroke="#22D3EE"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Active Wheel HP Curve (Amber) */}
          {chart.hpLine && (
            <polyline
              points={chart.hpLine}
              fill="none"
              stroke="#E09F1F"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Live Sweeping Cursor */}
          {isPulling && chart.cursorPt && (
            <g>
              <line
                x1={chart.toX(chart.cursorPt.rpm)}
                y1={chart.padT}
                x2={chart.toX(chart.cursorPt.rpm)}
                y2={chart.padT + chart.plotH}
                stroke="#34D399"
                strokeWidth="1.25"
                strokeDasharray="2 2"
              />
              <circle
                cx={chart.toX(chart.cursorPt.rpm)}
                cy={chart.toY(chart.cursorPt.hp)}
                r="4"
                fill="#E09F1F"
                stroke="#0D0C0A"
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* Empty state prompt inside chart */}
          {!latestPull && (
            <text
              x={chart.W / 2 + 8}
              y={chart.H / 2 - 4}
              textAnchor="middle"
              fill="#71717A"
              fontSize="10"
              fontWeight="700"
              fontFamily="monospace"
            >
              HIT &ldquo;RUN DYNO PULL&rdquo; TO PLOT CURVE
            </text>
          )}
        </svg>
      </div>

      {/* Telemetry Summary Cards */}
      {latestPull && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[2px] border border-amber/35 bg-[#0A0908] px-2.5 py-2">
              <div className="flex items-center justify-between font-mono text-[9px] uppercase text-ink-muted-dark">
                <span>Peak Power</span>
                {hpDelta !== null && Math.abs(hpDelta) >= 0.01 && (
                  <span
                    className={`font-bold ${
                      hpDelta > 0 ? "text-emerald-400" : "text-red-400"
                    }`}
                  >
                    {formatDelta(hpDelta)} HP
                  </span>
                )}
              </div>
              <p
                className="mt-0.5 text-sm font-bold tabular-nums text-amber"
                style={{ fontFamily: "var(--font-orbitron), Orbitron, monospace" }}
              >
                {latestPull.peakHp.toFixed(2)} WHP
              </p>
              <span className="font-mono text-[9px] text-ink-muted-dark">
                @ {latestPull.peakHpRpm.toLocaleString()} RPM
              </span>
            </div>

            <div className="rounded-[2px] border border-cyan-500/35 bg-[#0A0908] px-2.5 py-2">
              <span className="block font-mono text-[9px] uppercase text-ink-muted-dark">
                Peak Torque
              </span>
              <p
                className="mt-0.5 text-sm font-bold tabular-nums text-cyan-300"
                style={{ fontFamily: "var(--font-orbitron), Orbitron, monospace" }}
              >
                {latestPull.peakTorqueNm.toFixed(2)} N·m
              </p>
              <span className="font-mono text-[9px] text-ink-muted-dark">
                @ {latestPull.peakTorqueRpm.toLocaleString()} RPM
              </span>
            </div>

            <div className="rounded-[2px] border border-cream/15 bg-[#0A0908] px-2.5 py-2">
              <div className="flex items-center justify-between font-mono text-[9px] uppercase text-ink-muted-dark">
                <span>Est. Top Speed</span>
                {speedDelta !== null && Math.abs(speedDelta) >= 0.1 && (
                  <span
                    className={`font-bold ${
                      speedDelta > 0 ? "text-emerald-400" : "text-red-400"
                    }`}
                  >
                    {formatDelta(speedDelta, 1)}
                  </span>
                )}
              </div>
              <p
                className="mt-0.5 text-sm font-bold tabular-nums text-cream"
                style={{ fontFamily: "var(--font-orbitron), Orbitron, monospace" }}
              >
                {latestPull.estTopSpeedMph.toFixed(1)} MPH
              </p>
              <span className="font-mono text-[9px] text-ink-muted-dark">
                Flat ground WOT
              </span>
            </div>

            <div className="rounded-[2px] border border-cream/15 bg-[#0A0908] px-2.5 py-2">
              <span className="block font-mono text-[9px] uppercase text-ink-muted-dark">
                Powerband
              </span>
              <p
                className="mt-0.5 text-xs font-bold tabular-nums text-cream"
                style={{ fontFamily: "var(--font-orbitron), Orbitron, monospace" }}
              >
                {(latestPull.powerbandStartRpm / 1000).toFixed(1)}k–
                {(latestPull.powerbandEndRpm / 1000).toFixed(1)}k
              </p>
              <span className="font-mono text-[9px] text-ink-muted-dark">
                Jet #{latestPull.mainJet}
              </span>
            </div>
          </div>

          {/* Dyno Room Observation */}
          <div className="flex items-start gap-2 rounded-[2px] border border-cream/10 bg-[#0A0908] px-3 py-2 text-xs text-cream/85">
            <Activity
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber"
              aria-hidden="true"
            />
            <span>{latestPull.dynoNote}</span>
          </div>

          {/* Pin / Clear Baseline Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                playUiSfx("tab-click");
                setBaselinePull(latestPull);
              }}
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-cream/20 bg-[#0A0908] px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-cream/85 transition-colors hover:border-amber hover:text-amber"
            >
              <Bookmark className="h-3 w-3" aria-hidden="true" />
              Pin as Baseline Ghost
            </button>

            {baselinePull && (
              <button
                type="button"
                onClick={() => {
                  playUiSfx("tab-click");
                  setBaselinePull(null);
                }}
                className="inline-flex items-center gap-1 rounded-[2px] border border-cream/15 bg-[#0A0908] px-2 py-1.5 font-mono text-[10px] font-bold uppercase text-ink-muted-dark hover:text-cream"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Clear Ghost
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
