"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Flag,
  Flame,
  Lock,
  OctagonAlert,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from "lucide-react";
import {
  PulseSynth,
  loadSimMutedPreference,
} from "@/lib/simulator/audio/pulse-synth";
import { playUiSfx, triggerHaptic } from "@/lib/simulator/audio/ui-sfx";
import { DragRenderer } from "@/lib/simulator/drag/drag-renderer";
import {
  DRAG_STRIP_LENGTH_M,
  type DragInput,
  type DragResultSummary,
  type DragState,
  NEUTRAL_DRAG_INPUT,
  SEIZE_CLUTCH_WINDOW_MS,
  buildDragAudioTelemetry,
  createDragState,
  finalizeDragRace,
  stepDragRace,
} from "@/lib/simulator/drag/drag-sim";
import { DRAG_RIVALS, type DragRivalSpec } from "@/lib/simulator/drag/rivals";
import { getPartById } from "@/lib/simulator/economy/catalog";
import { MPS_TO_MPH } from "@/lib/simulator/ride/ride-sim";
import { getActiveBike, useSimStore } from "@/lib/simulator/store/sim-store";
import { MopedPreviewSvg } from "../shared/bike-frame-svg";

const STEP_SEC = 1 / 60;

interface DragHud {
  phase: DragState["phase"];
  treeStage: DragState["treeStage"];
  playerX: number;
  rivalX: number;
  speedMph: number;
  rpm: number;
  maxRpm: number;
  chtC: number;
  hasTach: boolean;
  hasChtGauge: boolean;
  stamina: number;
  stagingRevZone: DragState["stagingRevZone"];
  clutchDumpLaunch: boolean;
  seizeActive: boolean;
  seizeClutchWindowMs: number;
  engineRunning: boolean;
  bannerText: string | null;
  bannerTone: DragState["bannerTone"];
}

function makeHud(s: DragState): DragHud {
  return {
    phase: s.phase,
    treeStage: s.treeStage,
    playerX: s.playerX,
    rivalX: s.rivalX,
    speedMph: s.playerSpeedMps * MPS_TO_MPH,
    rpm: s.playerEngine.rpm,
    maxRpm: s.playerProfile.maxRpm,
    chtC: s.playerEngine.chtC,
    hasTach: s.hasTach,
    hasChtGauge: s.hasChtGauge,
    stamina: s.playerStamina,
    stagingRevZone: s.stagingRevZone,
    clutchDumpLaunch: s.clutchDumpLaunch,
    seizeActive: s.playerEngine.seizeActive,
    seizeClutchWindowMs: s.playerEngine.seizeActive
      ? Math.max(0, s.playerEngine.seizeWindowMs)
      : 0,
    engineRunning: s.playerEngine.running,
    bannerText: s.bannerText,
    bannerTone: s.bannerTone,
  };
}

export function DragView() {
  const { save, recordDragResult, setPhase } = useSimStore();
  const bike = getActiveBike(save);
  const defeatedSet = new Set(save.defeatedRivals ?? []);

  const [activeRival, setActiveRival] = useState<DragRivalSpec | null>(null);
  const [hud, setHud] = useState<DragHud | null>(null);
  const [result, setResult] = useState<DragResultSummary | null>(null);
  const [muted, setMuted] = useState(() => loadSimMutedPreference());
  const [pad, setPad] = useState({ throttle: false, tuck: false, clutch: false });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const inputRef = useRef<DragInput>({ ...NEUTRAL_DRAG_INPUT });
  const synthRef = useRef<PulseSynth | null>(null);
  const mutedRef = useRef(muted);
  const recordRef = useRef(recordDragResult);
  recordRef.current = recordDragResult;

  useEffect(() => {
    mutedRef.current = muted;
    synthRef.current?.setMuted(muted);
  }, [muted]);

  const ensureAudio = useCallback(() => {
    synthRef.current ??= new PulseSynth(mutedRef.current);
    synthRef.current.setMuted(mutedRef.current);
    synthRef.current.unlock();
  }, []);

  const stopAudio = useCallback(() => {
    synthRef.current?.destroy();
    synthRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  const startRaceWithRival = useCallback(
    (rival: DragRivalSpec) => {
      ensureAudio();
      setResult(null);
      setPad({ throttle: false, tuck: false, clutch: false });
      inputRef.current = { ...NEUTRAL_DRAG_INPUT };

      const state = createDragState(bike, rival, {
        hasTach: save.upgrades.includes("gauge-tach"),
        hasChtGauge: save.upgrades.includes("gauge-cht"),
        seed: ((save.seed ^ Date.now()) >>> 0) || 1,
      });
      dragRef.current = state;
      setActiveRival(rival);
      setHud(makeHud(state));
      playUiSfx("tab-click");
      triggerHaptic("tap");
    },
    [bike, ensureAudio, save.seed, save.upgrades],
  );

  // 60 Hz Drag Race Loop
  useEffect(() => {
    if (!activeRival || result) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const renderer = new DragRenderer(canvas);
    const rect = stage.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      renderer.resize(rect.width, rect.height);
    }
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        renderer.resize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    ro.observe(stage);

    let rafId = 0;
    let lastTime = performance.now();
    let acc = 0;
    let lastHudMs = 0;

    const frame = (now: number) => {
      const state = dragRef.current;
      if (!state) return;
      const dtMs = Math.min(80, Math.max(0, now - lastTime));
      lastTime = now;

      acc += dtMs / 1000;
      let steps = 0;
      while (acc >= STEP_SEC && steps < 6) {
        acc -= STEP_SEC;
        steps++;
        const stepIn: DragInput = { ...inputRef.current };
        inputRef.current.pedalPulse = false;
        inputRef.current.kickstartPulse = false;

        const { events, treeTick } = stepDragRace(state, stepIn, STEP_SEC);
        for (const ev of events) {
          synthRef.current?.playEvent(ev);
        }
        if (treeTick === "amber") {
          synthRef.current?.playUi("countdown-tick");
          triggerHaptic("tap");
        } else if (treeTick === "green") {
          synthRef.current?.playUi("countdown-go");
          triggerHaptic("success");
        } else if (treeTick === "foul") {
          synthRef.current?.playUi("error-buzz");
          triggerHaptic("impact");
        }

        if (state.finished) {
          const summary = finalizeDragRace(state);
          synthRef.current?.update(null);
          if (summary.outcome === "win") {
            synthRef.current?.playUi("new-record");
            triggerHaptic("success");
          } else {
            synthRef.current?.playUi("error-buzz");
            triggerHaptic("impact");
          }
          recordRef.current({
            rivalId: summary.rivalId,
            rivalName: summary.rivalName,
            won: summary.outcome === "win",
            cashDelta: summary.cashDelta,
            repEarned: summary.repEarned,
            playerTrapMph: summary.playerTrapMph,
            playerEtSec: summary.playerEtSec,
            notes: summary.notes,
          });
          setHud(makeHud(state));
          setResult(summary);
          renderer.render(state, dtMs / 1000);
          return;
        }
      }
      if (steps >= 6) acc = 0;

      synthRef.current?.update(buildDragAudioTelemetry(state, inputRef.current));
      renderer.render(state, dtMs / 1000);

      if (now - lastHudMs >= 66) {
        lastHudMs = now;
        setHud(makeHud(state));
      }
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      synthRef.current?.update(null);
    };
  }, [activeRival, result]);

  // Keyboard controls while staged/racing
  useEffect(() => {
    if (!activeRival || result) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        ensureAudio();
        inputRef.current.throttle = 1;
        setPad((p) => (p.throttle ? p : { ...p, throttle: true }));
      } else if (e.code === "KeyT" || e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        inputRef.current.tuck = true;
        setPad((p) => (p.tuck ? p : { ...p, tuck: true }));
      } else if (e.code === "KeyQ") {
        e.preventDefault();
        inputRef.current.clutch = true;
        setPad((p) => (p.clutch ? p : { ...p, clutch: true }));
      } else if (e.code === "KeyP") {
        e.preventDefault();
        if (!e.repeat) inputRef.current.pedalPulse = true;
      } else if (e.code === "KeyR") {
        e.preventDefault();
        if (!e.repeat) inputRef.current.kickstartPulse = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        inputRef.current.throttle = 0;
        setPad((p) => (p.throttle ? { ...p, throttle: false } : p));
      } else if (e.code === "KeyT" || e.code === "ArrowDown" || e.code === "KeyS") {
        inputRef.current.tuck = false;
        setPad((p) => (p.tuck ? { ...p, tuck: false } : p));
      } else if (e.code === "KeyQ") {
        inputRef.current.clutch = false;
        setPad((p) => (p.clutch ? { ...p, clutch: false } : p));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [activeRival, ensureAudio, result]);

  // Instant keyboard rematch [R] or [Enter] on Time Slip
  useEffect(() => {
    if (!activeRival || !result) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if ((e.code === "KeyR" || e.code === "Enter") && save.cash >= activeRival.wagerCash) {
        e.preventDefault();
        startRaceWithRival(activeRival);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeRival, result, save.cash, startRaceWithRival]);

  // ── LIVE DRAG STRIP VIEW ────────────────────────────────────────────────
  if (activeRival && hud) {
    const gapM = hud.playerX - hud.rivalX;
    const progressPct = Math.min(100, (hud.playerX / DRAG_STRIP_LENGTH_M) * 100);
    const rivalProgressPct = Math.min(100, (hud.rivalX / DRAG_STRIP_LENGTH_M) * 100);
    const revPct = Math.min(100, Math.max(0, (hud.rpm / Math.max(1, hud.maxRpm)) * 100));
    const pedalUseful = hud.phase === "racing" && hud.speedMph < 24 && hud.stamina >= 12;
    const tuckUseful = hud.phase === "racing" && hud.speedMph >= 20 && !pad.tuck;
    const seizePct = Math.min(
      100,
      Math.max(0, (hud.seizeClutchWindowMs / SEIZE_CLUTCH_WINDOW_MS) * 100),
    );

    return (
      <div className="space-y-3 select-none">
        {/* Top Strip Telemetry Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-cream/15 bg-[#141210] px-3.5 py-2.5">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-amber/50 bg-amber/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-amber">
              <Flag className="h-3 w-3" aria-hidden="true" />
              1/4-MILE · ${activeRival.wagerCash} POT
            </span>
            <span className="font-mono text-xs font-bold uppercase text-cream">
              {bike.nickname} <span className="text-amber">VS</span> {activeRival.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`rounded-[2px] border px-2 py-1 font-mono text-xs font-bold tabular-nums ${
                gapM >= 0
                  ? "border-emerald-500/60 bg-emerald-950/50 text-emerald-300"
                  : "border-red-500/60 bg-red-950/50 text-red-300"
              }`}
            >
              {gapM >= 0 ? `+${gapM.toFixed(1)}m AHEAD` : `${gapM.toFixed(1)}m BEHIND`}
            </span>
            <span
              className="rounded-[2px] border border-cream/15 bg-[#0A0908] px-2.5 py-1 text-sm font-bold tabular-nums text-cream"
              style={{ fontFamily: "var(--font-orbitron), Orbitron, monospace" }}
            >
              {Math.round(hud.speedMph)} MPH
            </span>
            {hud.hasTach && (
              <span className="hidden rounded-[2px] border border-cyan-500/40 bg-[#0A0908] px-2 py-1 font-mono text-xs font-bold tabular-nums text-cyan-300 sm:inline">
                {Math.round(hud.rpm)} RPM
              </span>
            )}
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? "Unmute drag audio" : "Mute drag audio"}
              className="rounded-[2px] border border-cream/15 bg-[#0A0908] p-1.5 text-cream hover:border-amber"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-red-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-amber" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                stopAudio();
                dragRef.current = null;
                setActiveRival(null);
                setHud(null);
                setResult(null);
              }}
              className="rounded-[2px] border border-cream/20 bg-[#0A0908] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-cream hover:border-red-400 hover:text-red-300"
            >
              Exit Strip
            </button>
          </div>
        </div>

        {/* Canvas Stage */}
        <div
          ref={stageRef}
          className="relative aspect-[16/8] min-h-[240px] w-full overflow-hidden rounded-[2px] border border-cream/15 bg-[#0A0908]"
        >
          <canvas ref={canvasRef} className="block h-full w-full" />

          {/* Dual-Dot 1/4-Mile Mini-Map */}
          <div className="pointer-events-none absolute inset-x-3 top-2.5 z-20 flex items-center gap-2.5">
            <span className="font-mono text-[10px] font-bold uppercase text-cream/85 tabular-nums">
              {Math.round(hud.playerX)}m / {DRAG_STRIP_LENGTH_M}m
            </span>
            <div className="relative h-3 flex-1 rounded-[1px] border border-cream/15 bg-black/75">
              {/* 60ft & 1/8mi tick markers */}
              <div className="absolute inset-y-0 left-[4.6%] w-px bg-cream/25" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-cyan-400/35" />
              {/* Rival progress dot */}
              <div
                className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400 shadow-[0_0_6px_#22d3ee]"
                style={{ left: `${rivalProgressPct}%` }}
              />
              {/* Player progress bar + dot */}
              <div
                className="h-full bg-amber/30"
                style={{ width: `${progressPct}%` }}
              />
              <div
                className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#0D0C0A] bg-amber shadow-[0_0_8px_#f59e0b]"
                style={{ left: `${progressPct}%` }}
              />
            </div>
            <span className="hidden font-mono text-[9px] font-bold uppercase tracking-wider text-cream/65 sm:inline">
              <span className="text-amber">● YOU</span> · <span className="text-cyan-300">● RIVAL</span>
            </span>
          </div>

          {/* Diegetic Staging Tree Overlay during countdown */}
          {hud.phase === "staging" && !result && (
            <div className="pointer-events-none absolute right-3 top-9 z-20 w-44 rounded-[2px] border border-cream/20 bg-[#0A0908]/90 p-2.5 backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-cream/70">
                  TREE
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((idx) => (
                    <span
                      key={idx}
                      className={`h-3 w-3 rounded-full border border-black ${
                        hud.treeStage >= idx && hud.treeStage !== -1
                          ? "bg-amber shadow-[0_0_10px_#f59e0b]"
                          : "bg-zinc-800"
                      }`}
                    />
                  ))}
                  <span
                    className={`h-3.5 w-3.5 rounded-full border border-black ${
                      hud.treeStage === 4
                        ? "bg-emerald-400 shadow-[0_0_12px_#34d399]"
                        : "bg-zinc-800"
                    }`}
                  />
                </div>
              </div>
              <div className="mt-2">
                <div className="flex items-center justify-between font-mono text-[9px] font-bold uppercase">
                  <span className="text-cream/70">LAUNCH REV</span>
                  <span
                    className={
                      hud.stagingRevZone === "sweet"
                        ? "text-emerald-400"
                        : hud.stagingRevZone === "hot"
                          ? "text-red-400"
                          : "text-amber"
                    }
                  >
                    {hud.stagingRevZone === "sweet"
                      ? "SWEET SPOT"
                      : hud.stagingRevZone === "hot"
                        ? "TOO HOT"
                        : "HOLD [Q]+[SPC]"}
                  </span>
                </div>
                <div className="relative mt-1 h-2 w-full overflow-hidden rounded-[1px] bg-zinc-900">
                  {/* Sweet-spot band 48%..78% */}
                  <div className="absolute inset-y-0 left-[48%] w-[30%] bg-emerald-500/25" />
                  <div
                    className={`h-full transition-all duration-75 ${
                      hud.stagingRevZone === "sweet"
                        ? "bg-emerald-400"
                        : hud.stagingRevZone === "hot"
                          ? "bg-red-500"
                          : "bg-amber"
                    }`}
                    style={{ width: `${revPct}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Floating Race Banner */}
          {hud.bannerText && !result && (
            <div className="pointer-events-none absolute inset-x-0 top-10 z-20 flex justify-center px-4">
              <div
                className={`rounded-[2px] border-2 px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.14em] shadow-lg ${
                  hud.bannerTone === "green"
                    ? "border-emerald-400 bg-emerald-400 text-[#0D0C0A]"
                    : hud.bannerTone === "red"
                      ? "border-red-400 bg-red-600 text-white"
                      : hud.bannerTone === "cyan"
                        ? "border-cyan-300 bg-cyan-400 text-[#0D0C0A]"
                        : "border-amber bg-[#0D0C0A]/90 text-amber"
                }`}
              >
                {hud.bannerText}
              </div>
            </div>
          )}

          {/* Seize Clutch Save Urgent Alert */}
          {hud.seizeActive && !result && (
            <div className="absolute inset-x-4 bottom-3 z-30 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border-2 border-red-400 bg-red-950/95 px-3 py-2 text-cream">
              <div className="flex-1">
                <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-red-200">
                  <OctagonAlert className="h-4 w-4 animate-bounce text-amber" />
                  SEIZING MID-STRIP! PULL CLUTCH [Q]!
                </div>
                <div className="mt-1 h-2 w-full bg-black">
                  <div className="h-full bg-amber" style={{ width: `${seizePct}%` }} />
                </div>
              </div>
            </div>
          )}

          {/* Official Drag Strip Time Slip Overlay */}
          {result && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-[2px] border-2 border-amber bg-[#141210] p-5 text-cream">
                <div className="flex items-center justify-between border-b border-cream/15 pb-3">
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-amber">
                      Official 510 Time Slip
                    </span>
                    <h3
                      className={`font-display text-3xl font-extrabold uppercase leading-none ${
                        result.outcome === "win" ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {result.outcome === "win"
                        ? "VICTORY!"
                        : result.outcome === "foul"
                          ? "RED LIGHT FOUL"
                          : result.outcome === "seized"
                            ? "PISTON SEIZED"
                            : "DEFEATED"}
                    </h3>
                  </div>
                  <div className="text-right font-mono text-xs font-bold tabular-nums">
                    <div
                      className={
                        result.cashDelta >= 0 ? "text-emerald-400" : "text-red-400"
                      }
                    >
                      {result.cashDelta >= 0
                        ? `+$${result.cashDelta}`
                        : `-$${Math.abs(result.cashDelta)}`}
                    </div>
                    {result.repEarned > 0 && (
                      <div className="text-cyan-300">+{result.repEarned} REP</div>
                    )}
                  </div>
                </div>

                <p className="mt-2.5 rounded-[2px] border border-cream/10 bg-[#0A0908] px-3 py-2 font-mono text-[11px] text-cream/85">
                  {activeRival.name}: &ldquo;
                  {result.outcome === "win"
                    ? activeRival.winQuote
                    : activeRival.loseQuote}
                  &rdquo;
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs sm:grid-cols-4">
                  <div className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-2">
                    <span className="block text-[9px] uppercase text-ink-muted-dark">R/T</span>
                    <span className="font-bold text-amber">
                      {result.reactionSec !== null ? `${result.reactionSec.toFixed(2)}s` : "—"}
                    </span>
                  </div>
                  <div className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-2">
                    <span className="block text-[9px] uppercase text-ink-muted-dark">60 FT</span>
                    <span className="font-bold text-cream">
                      {result.sixtyFootSec !== null ? `${result.sixtyFootSec.toFixed(2)}s` : "—"}
                    </span>
                  </div>
                  <div className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-2">
                    <span className="block text-[9px] uppercase text-ink-muted-dark">YOUR ET</span>
                    <span className="font-bold text-cyan-300">
                      {result.playerEtSec !== null ? `${result.playerEtSec.toFixed(2)}s` : "DNF"}
                    </span>
                  </div>
                  <div className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-2">
                    <span className="block text-[9px] uppercase text-ink-muted-dark">YOUR TRAP</span>
                    <span className="font-bold text-emerald-400">
                      {result.playerTrapMph} MPH
                    </span>
                  </div>
                </div>

                {/* Head-to-Head Rival Comparison */}
                <div className="mt-2 flex items-center justify-between rounded-[2px] border border-cyan-500/25 bg-[#0A0908] px-3 py-1.5 font-mono text-[11px] tabular-nums">
                  <span className="text-ink-muted-dark">
                    {activeRival.name.toUpperCase()}:
                  </span>
                  <span className="text-cyan-300">
                    ET {result.rivalEtSec !== null ? `${result.rivalEtSec.toFixed(2)}s` : "—"} · TRAP {result.rivalTrapMph} MPH
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={save.cash < activeRival.wagerCash}
                    onClick={() => startRaceWithRival(activeRival)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[2px] border-2 border-amber bg-amber py-2 font-mono text-xs font-bold uppercase text-[#0D0C0A] hover:bg-amber-bright disabled:opacity-40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Rematch (${activeRival.wagerCash}) [R]
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopAudio();
                      dragRef.current = null;
                      setActiveRival(null);
                      setHud(null);
                      setResult(null);
                    }}
                    className="rounded-[2px] border border-cream/25 bg-[#0A0908] px-4 py-2 font-mono text-xs font-bold uppercase text-cream hover:border-amber hover:text-amber"
                  >
                    Rival Ladder
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Controls Deck (Touch + Keyboard) */}
        <div className="grid grid-cols-2 gap-2 rounded-[2px] border border-cream/15 bg-[#141210] p-2.5 sm:grid-cols-4">
          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              ensureAudio();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              inputRef.current.throttle = 1;
              setPad((p) => ({ ...p, throttle: true }));
            }}
            onPointerUp={() => {
              inputRef.current.throttle = 0;
              setPad((p) => ({ ...p, throttle: false }));
            }}
            onPointerCancel={() => {
              inputRef.current.throttle = 0;
              setPad((p) => ({ ...p, throttle: false }));
            }}
            className={`min-h-[48px] touch-none rounded-[2px] border-2 px-3 py-2 font-mono text-xs font-bold uppercase ${
              pad.throttle
                ? "border-emerald-400 bg-emerald-400 text-[#0D0C0A]"
                : "border-amber bg-amber text-[#0D0C0A]"
            }`}
          >
            HOLD WOT [SPACE]
          </button>

          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              ensureAudio();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              inputRef.current.tuck = true;
              setPad((p) => ({ ...p, tuck: true }));
            }}
            onPointerUp={() => {
              inputRef.current.tuck = false;
              setPad((p) => ({ ...p, tuck: false }));
            }}
            onPointerCancel={() => {
              inputRef.current.tuck = false;
              setPad((p) => ({ ...p, tuck: false }));
            }}
            className={`min-h-[48px] touch-none rounded-[2px] border px-3 py-2 font-mono text-xs font-bold uppercase transition-colors ${
              pad.tuck
                ? "border-cyan-400 bg-cyan-400 text-[#0D0C0A]"
                : tuckUseful
                  ? "border-cyan-400 bg-cyan-950/70 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.28)]"
                  : "border-cream/20 bg-[#0A0908] text-cream"
            }`}
          >
            <span>AERO TUCK [T]</span>
            {tuckUseful && (
              <span className="block text-[9px] text-cyan-300">TUCK NOW</span>
            )}
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              ensureAudio();
              inputRef.current.pedalPulse = true;
            }}
            className={`relative min-h-[48px] touch-none overflow-hidden rounded-[2px] border px-3 py-2 font-mono text-xs font-bold uppercase active:bg-amber/20 ${
              pedalUseful
                ? "border-amber bg-amber/15 text-amber shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                : "border-cream/20 bg-[#0A0908] text-amber/75"
            }`}
          >
            <div
              className="pointer-events-none absolute inset-y-0 left-0 bg-amber/15 transition-all duration-100"
              style={{ width: `${Math.round(hud.stamina)}%` }}
            />
            <span className="relative z-10">PEDAL LAUNCH [P]</span>
            {pedalUseful && (
              <span className="relative z-10 block text-[9px] text-cream/85">TAP OFF LINE</span>
            )}
          </button>

          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              ensureAudio();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              inputRef.current.clutch = true;
              setPad((p) => ({ ...p, clutch: true }));
            }}
            onPointerUp={() => {
              inputRef.current.clutch = false;
              setPad((p) => ({ ...p, clutch: false }));
            }}
            onPointerCancel={() => {
              inputRef.current.clutch = false;
              setPad((p) => ({ ...p, clutch: false }));
            }}
            className={`min-h-[48px] touch-none rounded-[2px] border px-3 py-2 font-mono text-xs font-bold uppercase ${
              hud.seizeActive
                ? "animate-pulse border-red-400 bg-red-600 text-white"
                : pad.clutch
                  ? "border-orange-400 bg-orange-500 text-[#0D0C0A]"
                  : hud.phase === "staging"
                    ? "border-emerald-400/70 bg-emerald-950/40 text-emerald-200"
                    : "border-cyan-500/50 bg-cyan-950/40 text-cyan-200"
            }`}
          >
            <span>CLUTCH [Q]</span>
            {hud.phase === "staging" && !pad.clutch && (
              <span className="block text-[9px] text-emerald-300">HOLD+GAS TO REV</span>
            )}
          </button>
        </div>
      </div>
    );
  }

  // ── RIVAL LADDER LOBBY ──────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-[2px] border border-cream/15 bg-[#141210] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-amber/40 bg-amber/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber">
              <Flame className="h-3 w-3" aria-hidden="true" />
              Port of Oakland · 1/4-Mile Strip
            </span>
            <h2 className="mt-2 font-display text-4xl font-extrabold uppercase leading-none tracking-wide text-cream">
              510 Underground Drag Strip
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-ink-muted-dark sm:text-sm">
              Line up <strong className="text-cream">{bike.nickname}</strong>{" "}
              side-by-side against 6 East Bay moped rivals. Drop the hammer right
              on GREEN (don&apos;t jump the tree!), pedal-launch off the line,
              tuck at top speed, and double your cash wager.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="rounded-[2px] border border-cream/15 bg-[#0A0908] px-3 py-2 text-center font-mono">
              <span className="block text-[9px] uppercase text-ink-muted-dark">
                Rivals Beaten
              </span>
              <span
                className="text-lg font-bold text-amber tabular-nums"
                style={{ fontFamily: "var(--font-orbitron), Orbitron, monospace" }}
              >
                {defeatedSet.size}/{DRAG_RIVALS.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPhase("GARAGE")}
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-cream/20 bg-[#0A0908] px-3 py-2.5 font-mono text-xs font-bold uppercase text-cream hover:border-amber hover:text-amber"
            >
              <Wrench className="h-3.5 w-3.5 text-amber" />
              Tune
            </button>
          </div>
        </div>
      </div>

      {/* 6-Tier Rival Ladder */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {DRAG_RIVALS.map((rival) => {
          const defeated = defeatedSet.has(rival.id);
          const repLocked = save.rep < rival.repRequired;
          const canAfford = save.cash >= rival.wagerCash;
          const exhaustVisual =
            (rival.parts.exhaust
              ? getPartById(rival.parts.exhaust)?.visualTag
              : undefined) ?? "stock";
          const cylinderVisual =
            (rival.parts.cylinder
              ? getPartById(rival.parts.cylinder)?.visualTag
              : undefined) ?? "stock";
          const airFilterVisual =
            (rival.parts["air-filter"]
              ? getPartById(rival.parts["air-filter"])?.visualTag
              : undefined) ?? "stock";

          return (
            <article
              key={rival.id}
              className={`flex flex-col justify-between rounded-[2px] border bg-[#141210] p-5 transition-colors ${
                defeated
                  ? "border-emerald-500/50"
                  : repLocked
                    ? "border-cream/10 opacity-75"
                    : "border-cream/15 hover:border-amber/60"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-[2px] border border-amber/60 bg-amber/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-amber">
                      TIER {rival.tier}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-ink-muted-dark">
                      {rival.crew}
                    </span>
                  </div>
                  {defeated ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Defeated
                    </span>
                  ) : (
                    <span className="font-mono text-xs font-bold text-amber tabular-nums">
                      Wager ${rival.wagerCash} · +{rival.rewardRep} REP
                    </span>
                  )}
                </div>

                <div className="mt-3 overflow-hidden rounded-[2px] border border-cream/15 bg-[#0A0908]">
                  <MopedPreviewSvg
                    idPrefix={`rival-${rival.id}`}
                    make={rival.make}
                    colorHex={rival.colorHex}
                    accentHex={rival.accentHex}
                    exhaustVisual={exhaustVisual}
                    cylinderVisual={cylinderVisual}
                    airFilterVisual={airFilterVisual}
                    label={`${rival.name} — ${rival.bikeNickname}`}
                    className="h-36 w-full"
                  />
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-2xl font-extrabold uppercase leading-tight tracking-wide text-cream">
                    {rival.name}
                  </h3>
                  <span className="font-mono text-[10px] uppercase text-cyan-300">
                    {rival.bikeNickname}
                  </span>
                </div>

                <blockquote className="mt-2 rounded-[2px] border border-cream/10 border-l-2 border-l-amber bg-[#0A0908] p-2.5 font-mono text-xs leading-relaxed text-cream/85">
                  &ldquo;{rival.taunt}&rdquo;
                </blockquote>
              </div>

              <div className="mt-4 border-t border-cream/10 pt-3.5">
                {repLocked ? (
                  <div className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border border-cream/10 bg-[#0A0908] py-2 font-mono text-[11px] font-bold uppercase text-ink-muted-dark">
                    <Lock className="h-3.5 w-3.5" />
                    Requires {rival.repRequired} Street Rep ({save.rep}/
                    {rival.repRequired})
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => startRaceWithRival(rival)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] border-2 border-amber bg-amber py-2.5 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#0D0C0A] transition-colors hover:bg-amber-bright disabled:cursor-not-allowed disabled:border-cream/10 disabled:bg-[#0A0908] disabled:text-ink-muted-dark/50"
                  >
                    {canAfford ? (
                      <>
                        {rival.tier === 6 ? (
                          <Trophy className="h-4 w-4" />
                        ) : (
                          <Zap className="h-4 w-4" />
                        )}
                        Stage &amp; Race (${rival.wagerCash} Wager)
                      </>
                    ) : (
                      `Need $${rival.wagerCash - save.cash} More to Wager`
                    )}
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
