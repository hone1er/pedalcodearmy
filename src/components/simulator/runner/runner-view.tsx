"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Flame,
  Gauge,
  Heart,
  Magnet,
  OctagonAlert,
  Pause,
  Play,
  RotateCcw,
  Send,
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
import { triggerHaptic } from "@/lib/simulator/audio/ui-sfx";
import type { RunnerRunSummary, SimBikeMake } from "@/lib/simulator/contract";
import { computeBuildStats } from "@/lib/simulator/economy/build-stats";
import { getPartById } from "@/lib/simulator/economy/catalog";
import { RunnerRenderer } from "@/lib/simulator/runner/runner-renderer";
import {
  NEUTRAL_RUNNER_INPUT,
  SEIZE_CLUTCH_WINDOW_MS,
  type RunnerHudSnapshot,
  type RunnerInput,
  type RunnerState,
  buildRunnerAudioTelemetry,
  buildRunnerHudSnapshot,
  createRunnerState,
  finalizeRunnerRun,
  stepRunner,
} from "@/lib/simulator/runner/runner-sim";
import { getActiveBike, useSimStore } from "@/lib/simulator/store/sim-store";
import { MopedPreviewSvg } from "../shared/bike-frame-svg";
import { RunnerLeaderboard } from "./runner-leaderboard";

const MAKE_NAMES: Record<SimBikeMake, string> = {
  "puch-maxi": "Puch Maxi (E50)",
  "honda-hobbit": "Honda Hobbit (PA50)",
  "derbi-variant": "Derbi Variant SL",
  "tomos-a35": "Tomos A35",
};

const STEP_SEC = 1 / 60;

type CountdownStage = 3 | 2 | 1 | "GO" | null;

function endReasonMeta(reason: RunnerRunSummary["endReason"]): {
  title: string;
  subtitle: string;
  bannerClass: string;
} {
  switch (reason) {
    case "seized":
      return {
        title: "PISTON SEIZED IN TRAFFIC",
        subtitle:
          "Your top end cooked and locked the rear wheel. Pull the plug and check jetting/premix in the Garage.",
        bannerClass: "border-red-500 bg-red-600 text-white",
      };
    case "stalled":
      return {
        title: "STALLED OUT ON THE AVENUE",
        subtitle:
          "Your bike refused to keep running. Roll it back onto the workbench and diagnose the symptom.",
        bannerClass: "border-orange-500 bg-orange-500 text-[#0D0C0A]",
      };
    case "crashed":
      return {
        title: "OAKLAND WIPEOUT",
        subtitle:
          "Out of hearts — dust off your jacket, pocket your street cash, and send it again.",
        bannerClass: "border-amber bg-amber text-[#0D0C0A]",
      };
    default:
      return {
        title: "RUN ENDED",
        subtitle: "Pulled off the avenue with your earnings intact.",
        bannerClass: "border-cream/30 bg-[#1B1916] text-cream",
      };
  }
}

export function RunnerView() {
  const {
    save,
    bikeVerdict,
    lastRunnerSummary,
    setPhase,
    setRunnerPlaying,
    completeRunnerRun,
    dismissRunnerSummary,
  } = useSimStore();

  const bike = getActiveBike(save);
  const buildStats = useMemo(() => computeBuildStats(bike), [bike]);

  const [mode, setMode] = useState<"lobby" | "playing">("lobby");
  const [countdownStage, setCountdownStage] = useState<CountdownStage>(null);
  const [newRecordBanner, setNewRecordBanner] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(() => loadSimMutedPreference());
  const [keyLegendVisible, setKeyLegendVisible] = useState(false);
  const [hud, setHud] = useState<RunnerHudSnapshot | null>(null);
  const [lbRefreshKey, setLbRefreshKey] = useState(0);
  const [padState, setPadState] = useState({
    brake: false,
    clutch: false,
    wheelie: false,
  });

  // Leaderboard submission state
  const [riderName, setRiderName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRank, setSubmittedRank] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<RunnerRenderer | null>(null);
  const synthRef = useRef<PulseSynth | null>(null);

  const runnerRef = useRef<RunnerState | null>(null);
  const inputRef = useRef<RunnerInput>({ ...NEUTRAL_RUNNER_INPUT });
  const pausedRef = useRef(false);
  const mutedRef = useRef(muted);
  const countdownActiveRef = useRef(false);
  const runStartBestRef = useRef(0);
  const announcedNewRecordRef = useRef(false);

  const touchGestureRef = useRef<{
    startX: number;
    startY: number;
    lastSwipeY: number;
    swiped: boolean;
    holdingWheelie: boolean;
    holdTimer: number | null;
  } | null>(null);
  const completeRunnerRunRef = useRef(completeRunnerRun);
  completeRunnerRunRef.current = completeRunnerRun;

  const clearCanvasTouchGesture = useCallback(() => {
    const g = touchGestureRef.current;
    if (!g) return;
    if (g.holdTimer !== null) {
      window.clearTimeout(g.holdTimer);
    }
    if (g.holdingWheelie) {
      inputRef.current.wheelieHeld = false;
      setPadState((s) => (s.wheelie ? { ...s, wheelie: false } : s));
    }
    touchGestureRef.current = null;
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
    synthRef.current?.setPaused(paused);
    if (paused) {
      clearCanvasTouchGesture();
      inputRef.current.brake = false;
      inputRef.current.clutch = false;
      inputRef.current.wheelieHeld = false;
      setPadState({ brake: false, clutch: false, wheelie: false });
    }
  }, [clearCanvasTouchGesture, paused]);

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

  // Finalize any active run and clean up audio if RunnerView unmounts mid-run
  useEffect(() => {
    return () => {
      const activeState = runnerRef.current;
      if (activeState) {
        runnerRef.current = null;
        completeRunnerRunRef.current(finalizeRunnerRun(activeState, "aborted"));
      }
      clearCanvasTouchGesture();
      stopAudio();
    };
  }, [clearCanvasTouchGesture, stopAudio]);

  // 3–2–1–SEND IT! Launch Countdown sequence when entering playing mode
  useEffect(() => {
    if (mode !== "playing") {
      countdownActiveRef.current = false;
      setCountdownStage(null);
      return;
    }

    countdownActiveRef.current = true;
    setCountdownStage(3);
    synthRef.current?.playUi("countdown-tick");
    triggerHaptic("tap");

    const t2 = window.setTimeout(() => {
      setCountdownStage(2);
      synthRef.current?.playUi("countdown-tick");
      triggerHaptic("tap");
    }, 550);

    const t1 = window.setTimeout(() => {
      setCountdownStage(1);
      synthRef.current?.playUi("countdown-tick");
      triggerHaptic("tap");
    }, 1100);

    const tGo = window.setTimeout(() => {
      countdownActiveRef.current = false;
      setCountdownStage("GO");
      synthRef.current?.playUi("countdown-go");
      triggerHaptic("success");
    }, 1650);

    const tClear = window.setTimeout(() => {
      setCountdownStage(null);
    }, 2150);

    return () => {
      window.clearTimeout(t2);
      window.clearTimeout(t1);
      window.clearTimeout(tGo);
      window.clearTimeout(tClear);
      countdownActiveRef.current = false;
    };
  }, [mode]);

  // Auto-fade the 3.5-second start-of-run key legend overlay (after countdown)
  useEffect(() => {
    if (mode !== "playing" || !keyLegendVisible) return;
    const timer = window.setTimeout(() => {
      setKeyLegendVisible(false);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [keyLegendVisible, mode]);

  // Auto-fade mid-run NEW RECORD banner after 2.8s
  useEffect(() => {
    if (!newRecordBanner) return;
    const timer = window.setTimeout(() => setNewRecordBanner(false), 2800);
    return () => window.clearTimeout(timer);
  }, [newRecordBanner]);

  const finishActiveRun = useCallback(
    (overrideReason?: RunnerRunSummary["endReason"]) => {
      const state = runnerRef.current;
      if (!state) return;
      runnerRef.current = null;
      countdownActiveRef.current = false;
      const result = finalizeRunnerRun(
        state,
        overrideReason ?? state.endReason ?? "aborted",
      );
      clearCanvasTouchGesture();
      setPadState({ brake: false, clutch: false, wheelie: false });
      stopAudio();
      setKeyLegendVisible(false);
      setNewRecordBanner(false);
      setCountdownStage(null);
      setPaused(false);
      setHud(null);
      setMode("lobby");
      setRunnerPlaying(false);
      setSubmittedRank(null);
      setSubmitError(null);
      completeRunnerRun(result);
    },
    [clearCanvasTouchGesture, completeRunnerRun, setRunnerPlaying, stopAudio],
  );

  const startRun = useCallback(() => {
    dismissRunnerSummary();
    setSubmittedRank(null);
    setSubmitError(null);
    setPaused(false);
    setShowLeaderboard(false);
    setNewRecordBanner(false);
    ensureAudio();

    const activeBike = getActiveBike(save);
    runStartBestRef.current = save.runnerBestDistanceM ?? 0;
    announcedNewRecordRef.current = false;

    const seed =
      ((save.seed ^
        Date.now() ^
        Math.imul(save.stats.totalRides + 7, 2654435761)) >>>
        0) ||
      1;
    const state = createRunnerState(activeBike, {
      hasTach: save.upgrades.includes("gauge-tach"),
      hasChtGauge: save.upgrades.includes("gauge-cht"),
      hasStethoscope: save.upgrades.includes("tool-stethoscope"),
      seed,
    });
    runnerRef.current = state;
    inputRef.current = { ...NEUTRAL_RUNNER_INPUT };
    setHud(buildRunnerHudSnapshot(state));
    setKeyLegendVisible(true);
    setRunnerPlaying(true);
    setMode("playing");
  }, [dismissRunnerSummary, ensureAudio, save, setRunnerPlaying]);

  // Instant Launch / Rematch keyboard shortcut in Lobby (Space/Enter to launch, R/Enter on summary)
  useEffect(() => {
    if (mode !== "lobby") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.tagName === "BUTTON" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (lastRunnerSummary) {
        if (e.key.toLowerCase() === "r" || e.key === "Enter") {
          e.preventDefault();
          startRun();
        }
      } else if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        startRun();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lastRunnerSummary, mode, startRun]);

  // Canvas & 60 Hz Game Loop while playing
  useEffect(() => {
    if (mode !== "playing") return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const renderer = new RunnerRenderer(canvas);
    rendererRef.current = renderer;

    const initialRect = stage.getBoundingClientRect();
    if (initialRect.width > 0 && initialRect.height > 0) {
      renderer.resize(initialRect.width, initialRect.height);
    }

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        renderer.resize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    ro.observe(stage);

    const onVisibility = () => {
      if (document.hidden) {
        setPaused(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    let rafId = 0;
    let lastTime = performance.now();
    let acc = 0;
    let lastHudMs = 0;

    const frame = (now: number) => {
      const state = runnerRef.current;
      if (!state) return;

      const dtMs = Math.min(80, Math.max(0, now - lastTime));
      lastTime = now;

      if (!pausedRef.current) {
        if (countdownActiveRef.current) {
          // Render static ready-on-the-line frame during 3-2-1 countdown
          acc = 0;
          renderer.render(state, 0);
          synthRef.current?.update(null);
        } else {
          acc += dtMs / 1000;
          let steps = 0;
          while (acc >= STEP_SEC && steps < 6) {
            acc -= STEP_SEC;
            steps++;
            const stepInput: RunnerInput = { ...inputRef.current };
            inputRef.current.laneDir = 0;
            inputRef.current.wheeliePulse = false;
            inputRef.current.kickstartPulse = false;

            const events = stepRunner(state, stepInput, STEP_SEC);

            for (const ev of events) {
              switch (ev.type) {
                case "sim":
                  synthRef.current?.playEvent(ev.event);
                  break;
                case "lane-shift":
                  synthRef.current?.playArcade("lane-shift");
                  break;
                case "wheelie":
                  synthRef.current?.playArcade("wheelie", { strong: ev.strong });
                  break;
                case "wheelie-clear":
                  synthRef.current?.playArcade("wheelie-clear");
                  renderer.spawnBurstAtPlayer(state, "#E09F1F", 10);
                  triggerHaptic("tap");
                  break;
                case "close-call":
                  synthRef.current?.playArcade("close-call");
                  break;
                case "pickup":
                  synthRef.current?.playArcade("pickup", {
                    comboStep: ev.comboStep,
                  });
                  renderer.spawnBurstAtPlayer(state, "#22D3EE", 8);
                  break;
                case "shop-arch":
                  synthRef.current?.playArcade("shop-arch", { shop: ev.shop });
                  renderer.spawnBurstAtPlayer(state, "#4ADE80", 14);
                  triggerHaptic("success");
                  break;
                case "hit":
                  synthRef.current?.playArcade("hit");
                  renderer.spawnBurstAtPlayer(state, "#EF4444", 14);
                  triggerHaptic("impact");
                  break;
                case "car-horn":
                  synthRef.current?.playArcade("car-horn");
                  break;
                case "dog-bark":
                  synthRef.current?.playArcade("dog-bark");
                  break;
                case "zone-change":
                  synthRef.current?.playArcade("zone-change");
                  break;
              }
            }

            if (state.finished) {
              finishActiveRun();
              return;
            }
          }
          if (steps >= 6) acc = 0;

          synthRef.current?.update(
            buildRunnerAudioTelemetry(
              state,
              inputRef.current.brake,
              inputRef.current.clutch,
            ),
          );

          renderer.render(state, dtMs / 1000);

          if (now - lastHudMs >= 66) {
            lastHudMs = now;
            const snap = buildRunnerHudSnapshot(state);
            setHud(snap);
            if (
              !announcedNewRecordRef.current &&
              runStartBestRef.current > 0 &&
              snap.distanceM > runStartBestRef.current
            ) {
              announcedNewRecordRef.current = true;
              setNewRecordBanner(true);
              synthRef.current?.playUi("new-record");
              triggerHaptic("success");
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      rendererRef.current = null;
    };
  }, [finishActiveRun, mode]);

  // Keyboard controls while playing
  useEffect(() => {
    if (mode !== "playing") return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA"))
        return;

      ensureAudio();

      if (e.code === "Escape") {
        e.preventDefault();
        setPaused((p) => !p);
        return;
      }
      if (e.code === "KeyM") {
        e.preventDefault();
        setMuted((m) => !m);
        return;
      }
      if (pausedRef.current || countdownActiveRef.current) return;

      if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        if (!e.repeat) inputRef.current.laneDir = -1;
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        if (!e.repeat) inputRef.current.laneDir = 1;
      } else if (
        e.code === "Space" ||
        e.code === "ArrowRight" ||
        e.code === "KeyD"
      ) {
        e.preventDefault();
        if (!e.repeat) inputRef.current.wheeliePulse = true;
        inputRef.current.wheelieHeld = true;
      } else if (e.code === "KeyQ") {
        e.preventDefault();
        inputRef.current.clutch = true;
      } else if (
        e.code === "KeyB" ||
        e.code === "ShiftLeft" ||
        e.code === "ShiftRight"
      ) {
        e.preventDefault();
        inputRef.current.brake = true;
      } else if (e.code === "KeyR") {
        e.preventDefault();
        if (!e.repeat) inputRef.current.kickstartPulse = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowRight" || e.code === "KeyD") {
        inputRef.current.wheelieHeld = false;
      }
      if (e.code === "KeyQ") inputRef.current.clutch = false;
      if (
        e.code === "KeyB" ||
        e.code === "ShiftLeft" ||
        e.code === "ShiftRight"
      ) {
        inputRef.current.brake = false;
      }
    };

    const onBlur = () => {
      inputRef.current.wheelieHeld = false;
      inputRef.current.clutch = false;
      inputRef.current.brake = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [ensureAudio, mode]);

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lastRunnerSummary || submitting || submittedRank !== null) return;
    const trimmed = riderName.trim();
    if (!trimmed) {
      setSubmitError("Enter a rider tag to post your score.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/game/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName: trimmed.slice(0, 30),
          mopedMake: lastRunnerSummary.bikeMake,
          score: lastRunnerSummary.score,
          distance: lastRunnerSummary.distanceM,
          partsCollected: lastRunnerSummary.partsCollected,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        rank?: number;
        error?: string;
      } | null;
      if (!res.ok) {
        throw new Error(data?.error ?? `Could not post score (${res.status}).`);
      }
      setSubmittedRank(data?.rank ?? 1);
      setLbRefreshKey((k) => k + 1);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to submit score.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ── PLAYING VIEW ────────────────────────────────────────────────────────
  if (mode === "playing" && hud) {
    const seizePct = Math.min(
      100,
      Math.max(0, (hud.seizeClutchWindowMs / SEIZE_CLUTCH_WINDOW_MS) * 100),
    );
    const pipeName = getPartById(bike.parts.exhaust)?.name ?? "Stock Pipe";
    const liveBestM = Math.max(runStartBestRef.current, hud.distanceM);
    const beatingBest =
      runStartBestRef.current > 0 && hud.distanceM > runStartBestRef.current;

    return (
      <div className="flex h-full w-full min-w-0 flex-col gap-1.5 select-none p-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] md:gap-2 md:p-0">
        {/* Mobile Compact Arcade HUD Strip */}
        <div className="flex shrink-0 items-center justify-between gap-1.5 rounded-[2px] border border-cream/15 bg-[#141210] px-2 py-1.5 md:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <div className="min-w-0">
              <div className="flex items-baseline gap-1">
                <span
                  className="text-base font-bold leading-none text-amber tabular-nums"
                  style={{
                    fontFamily: "var(--font-orbitron), Orbitron, monospace",
                  }}
                >
                  {hud.score.toLocaleString()}
                </span>
                <span
                  className={`font-mono text-[10px] font-bold uppercase ${
                    hud.comboMultiplier >= 3
                      ? "text-amber"
                      : hud.comboMultiplier === 2
                        ? "text-cyan-300"
                        : "text-ink-muted-dark"
                  }`}
                >
                  x{hud.comboMultiplier}
                </span>
              </div>
              <div className="mt-0.5 h-1.5 w-16 overflow-hidden rounded-[1px] bg-cream/15">
                <div
                  className="h-full bg-amber transition-all duration-75"
                  style={{ width: `${hud.comboPct}%` }}
                />
              </div>
            </div>

            <div
              className="flex items-center gap-0.5 border-l border-cream/15 pl-2"
              aria-label={`Health ${hud.health} of ${hud.maxHealth}`}
            >
              {Array.from({ length: hud.maxHealth }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`h-4 w-4 ${
                    idx < hud.health
                      ? "fill-red-500 text-red-500"
                      : "text-cream/15"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {hud.turboSec > 0 && (
              <span className="rounded-[2px] bg-amber px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#0D0C0A]">
                TURBO
              </span>
            )}
            {hud.magnetSec > 0 && hud.turboSec <= 0 && (
              <span className="rounded-[2px] bg-cyan-400 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#0D0C0A]">
                MAG
              </span>
            )}
            <div className="rounded-[2px] border border-cream/15 bg-[#0A0908] px-1.5 py-0.5 text-right">
              <span
                className="text-sm font-bold text-cream tabular-nums"
                style={{
                  fontFamily: "var(--font-orbitron), Orbitron, monospace",
                }}
              >
                {Math.round(hud.speedMph)}
              </span>
              <span className="ml-0.5 font-mono text-[9px] font-bold uppercase text-ink-muted-dark">
                MPH
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setMuted((m) => !m);
              }}
              aria-label={muted ? "Unmute audio" : "Mute audio"}
              className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-cream/15 bg-[#0A0908] text-cream"
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 text-red-400" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-amber" />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setPaused((p) => !p);
              }}
              aria-label={paused ? "Resume run" : "Pause run"}
              className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-cream/15 bg-[#0A0908] text-cream"
            >
              {paused ? (
                <Play className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Pause className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                finishActiveRun("aborted");
              }}
              className="flex h-8 items-center rounded-[2px] border border-cream/15 bg-[#1B1916] px-2 font-mono text-[10px] font-bold uppercase text-cream"
            >
              Quit
            </button>
          </div>
        </div>

        {/* Main Full-Height 3-Lane Canvas Stage + Diegetic Overlays */}
        <div
          ref={stageRef}
          onTouchStart={(e) => {
            ensureAudio();
            if (pausedRef.current || countdownActiveRef.current) return;
            const t = e.touches[0];
            if (!t) return;
            clearCanvasTouchGesture();
            const holdTimer = window.setTimeout(() => {
              const g = touchGestureRef.current;
              if (
                !g ||
                g.swiped ||
                pausedRef.current ||
                countdownActiveRef.current
              )
                return;
              g.holdingWheelie = true;
              inputRef.current.wheeliePulse = true;
              inputRef.current.wheelieHeld = true;
              setPadState((s) => ({ ...s, wheelie: true }));
            }, 140);
            touchGestureRef.current = {
              startX: t.clientX,
              startY: t.clientY,
              lastSwipeY: t.clientY,
              swiped: false,
              holdingWheelie: false,
              holdTimer,
            };
          }}
          onTouchMove={(e) => {
            const g = touchGestureRef.current;
            const t = e.touches[0];
            if (!g || !t || pausedRef.current || countdownActiveRef.current)
              return;
            const dy = t.clientY - g.lastSwipeY;
            if (Math.abs(dy) >= 22) {
              if (g.holdTimer !== null) {
                window.clearTimeout(g.holdTimer);
                g.holdTimer = null;
              }
              if (g.holdingWheelie) {
                g.holdingWheelie = false;
                inputRef.current.wheelieHeld = false;
                setPadState((s) => (s.wheelie ? { ...s, wheelie: false } : s));
              }
              inputRef.current.laneDir = dy < 0 ? -1 : 1;
              g.swiped = true;
              g.lastSwipeY = t.clientY;
            }
          }}
          onTouchEnd={(e) => {
            const g = touchGestureRef.current;
            const t = e.changedTouches[0];
            if (!g) return;
            const wasSwiped = g.swiped;
            const wasHolding = g.holdingWheelie;
            const startX = g.startX;
            const startY = g.startY;
            clearCanvasTouchGesture();
            if (
              pausedRef.current ||
              countdownActiveRef.current ||
              wasSwiped ||
              wasHolding ||
              !t
            )
              return;
            const dx = Math.abs(t.clientX - startX);
            const dy = Math.abs(t.clientY - startY);
            if (dx < 24 && dy < 24) {
              inputRef.current.wheeliePulse = true;
            }
          }}
          onTouchCancel={clearCanvasTouchGesture}
          className="relative min-h-0 w-full min-w-0 flex-1 touch-none overflow-hidden rounded-[2px] border border-cream/15 bg-[#0A0908]"
        >
          <canvas ref={canvasRef} className="block h-full w-full" />

          {/* Desktop Diegetic Top-Left Score / Combo / Hearts / Zone HUD */}
          <div className="pointer-events-none absolute top-3 left-3 z-20 hidden items-center gap-3 rounded-[2px] border border-cream/15 bg-[#0D0C0A]/80 px-3 py-2 backdrop-blur-sm md:flex">
            <div>
              <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-ink-muted-dark">
                Score
              </div>
              <div
                className="text-xl font-bold leading-none text-amber tabular-nums"
                style={{
                  fontFamily: "var(--font-orbitron), Orbitron, monospace",
                }}
              >
                {hud.score.toLocaleString()}
              </div>
            </div>

            <div
              className={`min-w-[84px] border-l border-cream/15 pl-3 ${
                hud.comboMultiplier >= 3
                  ? "drop-shadow-[0_0_8px_rgba(245,158,11,0.55)]"
                  : ""
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[9px] font-bold uppercase">
                <span
                  className={
                    hud.comboMultiplier >= 3
                      ? "text-amber"
                      : "text-ink-muted-dark"
                  }
                >
                  {hud.comboMultiplier >= 3 ? "ON FIRE" : "Combo"}
                </span>
                <span
                  className={
                    hud.comboMultiplier >= 3
                      ? "text-amber"
                      : hud.comboMultiplier === 2
                        ? "text-cyan-300"
                        : "text-ink-muted-dark"
                  }
                >
                  x{hud.comboMultiplier}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-[1px] bg-cream/15">
                <div
                  className={`h-full transition-all duration-75 ${
                    hud.comboMultiplier >= 3 ? "bg-orange-400" : "bg-amber"
                  }`}
                  style={{ width: `${hud.comboPct}%` }}
                />
              </div>
            </div>

            <div
              className="flex items-center gap-1 border-l border-cream/15 pl-3"
              aria-label={`Health ${hud.health} of ${hud.maxHealth}`}
            >
              {Array.from({ length: hud.maxHealth }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`h-4 w-4 ${
                    idx < hud.health
                      ? "fill-red-500 text-red-500"
                      : "text-cream/15"
                  }`}
                />
              ))}
            </div>

            <div className="border-l border-cream/15 pl-3">
              <div
                className="font-mono text-[10px] font-bold uppercase tracking-wider"
                style={{ color: hud.zoneAccentHex }}
              >
                {hud.zoneName}
              </div>
              <div className="font-mono text-[10px] text-ink-muted-dark tabular-nums">
                {hud.distanceM}m · {hud.partsCollected} parts
              </div>
            </div>

            {(Math.abs(hud.gradePct) >= 2 || hud.headwindActive) && (
              <div className="flex items-center gap-1 border-l border-cream/15 pl-2.5">
                {hud.gradePct >= 2 && (
                  <span className="rounded-[2px] bg-orange-500 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#0D0C0A] tabular-nums">
                    +{Math.round(hud.gradePct)}%
                  </span>
                )}
                {hud.gradePct <= -2 && (
                  <span className="rounded-[2px] bg-cyan-400 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#0D0C0A] tabular-nums">
                    {Math.round(hud.gradePct)}%
                  </span>
                )}
                {hud.headwindActive && (
                  <span className="rounded-[2px] bg-indigo-400 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#0D0C0A]">
                    WIND
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Desktop Diegetic Top-Right Best / Telemetry / Pause / Quit HUD */}
          <div className="absolute top-3 right-3 z-20 hidden items-center gap-1.5 md:flex">
            {hud.turboSec > 0 && (
              <span className="inline-flex items-center gap-1 rounded-[2px] bg-amber px-2 py-1 font-mono text-[10px] font-bold uppercase text-[#0D0C0A]">
                <Zap className="h-3 w-3" />
                TURBO {hud.turboSec.toFixed(1)}s
              </span>
            )}
            {hud.magnetSec > 0 && (
              <span className="inline-flex items-center gap-1 rounded-[2px] bg-cyan-400 px-2 py-1 font-mono text-[10px] font-bold uppercase text-[#0D0C0A]">
                <Magnet className="h-3 w-3" />
                MAG {hud.magnetSec.toFixed(1)}s
              </span>
            )}

            {/* Personal Best Tracker */}
            {liveBestM > 0 && (
              <div
                className={`rounded-[2px] border px-2.5 py-1.5 backdrop-blur-sm ${
                  beatingBest
                    ? "border-amber bg-amber/20 text-amber"
                    : "border-cream/15 bg-[#0D0C0A]/80 text-ink-muted-dark"
                }`}
              >
                <div className="font-mono text-[9px] font-bold uppercase">
                  {beatingBest ? "NEW BEST" : "BEST"}
                </div>
                <div
                  className="text-xs font-bold leading-none tabular-nums"
                  style={{
                    fontFamily: "var(--font-orbitron), Orbitron, monospace",
                  }}
                >
                  {liveBestM}m
                </div>
              </div>
            )}

            {/* Speed */}
            <div className="rounded-[2px] border border-cream/15 bg-[#0D0C0A]/85 px-2.5 py-1.5 text-right backdrop-blur-sm">
              <span
                className="text-base font-bold text-cream tabular-nums"
                style={{
                  fontFamily: "var(--font-orbitron), Orbitron, monospace",
                }}
              >
                {Math.round(hud.speedMph)}
              </span>
              <span className="ml-1 font-mono text-[9px] font-bold uppercase text-ink-muted-dark">
                MPH
              </span>
            </div>

            {/* Tach */}
            {hud.hasTach &&
              (() => {
                const rpmPct = Math.min(
                  100,
                  Math.max(0, (hud.rpm / Math.max(1000, hud.maxRpm)) * 100),
                );
                return (
                  <div
                    className={`min-w-[88px] rounded-[2px] border px-2 py-1 backdrop-blur-sm ${
                      hud.powerbandActive
                        ? "border-amber bg-amber/15 text-amber"
                        : "border-cream/15 bg-[#0D0C0A]/85 text-cyan-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 font-mono text-[10px] font-bold tabular-nums">
                      <span>{Math.round(hud.rpm)}</span>
                      <span className="text-[8px] opacity-75">RPM</span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-[1px] bg-cream/15">
                      <div
                        className={`h-full transition-all duration-75 ${
                          rpmPct > 88
                            ? "bg-red-500"
                            : hud.powerbandActive
                              ? "bg-amber"
                              : "bg-cyan-400"
                        }`}
                        style={{ width: `${rpmPct}%` }}
                      />
                    </div>
                  </div>
                );
              })()}

            {/* CHT */}
            {hud.hasChtGauge && (
              <div
                className={`rounded-[2px] border px-2 py-1.5 font-mono text-[11px] font-bold tabular-nums backdrop-blur-sm ${
                  hud.chtC > 195
                    ? "border-red-500 bg-red-950/90 text-red-200"
                    : "border-cream/15 bg-[#0D0C0A]/85 text-amber"
                }`}
              >
                {Math.round(hud.chtC)}°C
              </div>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setMuted((m) => !m);
              }}
              aria-label={muted ? "Unmute audio" : "Mute audio"}
              className="rounded-[2px] border border-cream/15 bg-[#0D0C0A]/85 p-1.5 text-cream backdrop-blur-sm hover:border-amber hover:text-amber"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-red-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-amber" />
              )}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setPaused((p) => !p);
              }}
              aria-label={paused ? "Resume run" : "Pause run"}
              className="rounded-[2px] border border-cream/15 bg-[#0D0C0A]/85 p-1.5 text-cream backdrop-blur-sm hover:border-amber hover:text-amber"
            >
              {paused ? (
                <Play className="h-4 w-4 text-emerald-400" />
              ) : (
                <Pause className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                finishActiveRun("aborted");
              }}
              className="rounded-[2px] border border-cream/20 bg-[#1B1916]/90 px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-cream backdrop-blur-sm hover:border-red-400 hover:text-red-300"
            >
              Quit
            </button>
          </div>

          {/* Subtle "ON THE PIPE" / Turbo screen-edge glow */}
          {(hud.powerbandActive || hud.turboSec > 0) && !hud.dying && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-200 ${
                hud.turboSec > 0
                  ? "shadow-[inset_0_0_36px_rgba(224,159,31,0.45)]"
                  : "shadow-[inset_0_0_28px_rgba(56,189,248,0.3)]"
              }`}
            />
          )}

          {/* 3-2-1-SEND IT! Launch Countdown Overlay */}
          {countdownStage !== null && !paused && (
            <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/35">
              <div
                className={`text-center tracking-wider drop-shadow-[4px_4px_0px_rgba(13,12,10,0.95)] ${
                  countdownStage === "GO"
                    ? "text-6xl text-emerald-400 sm:text-8xl"
                    : "text-7xl text-amber sm:text-9xl"
                }`}
                style={{ fontFamily: "var(--font-bangers), Bangers, cursive" }}
              >
                {countdownStage === "GO" ? "SEND IT!" : countdownStage}
              </div>
              {countdownStage !== "GO" && (
                <span className="mt-2 rounded-[2px] border border-cream/20 bg-[#0D0C0A]/85 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-cream">
                  Get Ready · {bike.nickname}
                </span>
              )}
            </div>
          )}

          {/* Mid-Run NEW RECORD! Banner */}
          {newRecordBanner && !paused && !hud.dying && (
            <div className="pointer-events-none absolute inset-x-0 top-16 z-30 flex justify-center px-4">
              <div className="inline-flex items-center gap-2 rounded-[2px] border-2 border-amber bg-[#0D0C0A]/90 px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-amber shadow-[0_8px_24px_rgba(0,0,0,0.8)]">
                <Trophy className="h-4 w-4 text-amber" />
                NEW PERSONAL BEST DISTANCE!
              </div>
            </div>
          )}

          {/* Start-of-Run Auto-Fading Key Legend Pill */}
          {keyLegendVisible &&
            countdownStage === null &&
            !paused &&
            !hud.seizeActive &&
            !hud.dying && (
              <div className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex justify-center px-2 md:bottom-3 md:px-3">
                <div className="rounded-[2px] border border-amber/70 bg-[#0D0C0A]/90 px-2.5 py-1 text-center font-mono text-[10px] font-bold uppercase tracking-wide text-amber md:hidden">
                  Swipe Up/Down or Pads · Hold Wheelie · Clutch If Hot
                </div>
                <div className="hidden rounded-[2px] border border-amber/70 bg-[#0D0C0A]/90 px-3 py-1.5 text-center font-mono text-[11px] font-bold uppercase tracking-wide text-amber md:block">
                  W/S Lanes · Space Hold/Tap Wheelie · Q Clutch · B Coast · R
                  Kick · Esc Pause
                </div>
              </div>
            )}

          {/* Floating Arcade & Diagnostic Popups */}
          <div className="pointer-events-none absolute inset-x-0 top-14 z-[25] flex flex-col items-center gap-1.5 px-4 md:top-16">
            {hud.popups.map((p) => {
              const toneClass =
                p.tone === "red"
                  ? "border-red-400 bg-red-600/95 text-white"
                  : p.tone === "orange"
                    ? "border-orange-400 bg-orange-500/95 text-[#0D0C0A]"
                    : p.tone === "cyan"
                      ? "border-cyan-300 bg-cyan-400/95 text-[#0D0C0A]"
                      : p.tone === "green"
                        ? "border-emerald-300 bg-emerald-400/95 text-[#0D0C0A]"
                        : "border-amber bg-amber/95 text-[#0D0C0A]";
              return (
                <div
                  key={p.id}
                  className={`max-w-[90%] rounded-[2px] border px-3 py-1 text-center shadow-[0_4px_14px_rgba(0,0,0,0.65)] ${toneClass}`}
                >
                  <div className="font-mono text-xs font-bold uppercase tracking-wider">
                    {p.text}
                  </div>
                  {p.subtext && (
                    <div className="text-[10px] font-semibold opacity-90">
                      {p.subtext}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* URGENT SEIZE CLUTCH-SAVE TOP-BAND ALERT + EDGE VIGNETTE */}
          {hud.seizeActive && !hud.dying && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 animate-pulse border-2 border-red-500 shadow-[inset_0_0_48px_rgba(239,68,68,0.8)]"
              />
              <div className="absolute inset-x-3 top-2 z-30 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border-2 border-red-400 bg-red-950/95 px-3 py-2 text-cream shadow-[0_8px_24px_rgba(0,0,0,0.85)]">
                <div className="min-w-[180px] flex-1">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-red-200">
                    <OctagonAlert className="h-4 w-4 shrink-0 animate-bounce text-amber" />
                    <span>ENGINE SEIZING! PULL CLUTCH [Q] NOW!</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-[1px] bg-black">
                    <div
                      className="h-full bg-amber"
                      style={{ width: `${seizePct}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // synthetic event
                    }
                    inputRef.current.clutch = true;
                  }}
                  onPointerUp={() => {
                    inputRef.current.clutch = false;
                  }}
                  onPointerCancel={() => {
                    inputRef.current.clutch = false;
                  }}
                  onLostPointerCapture={() => {
                    inputRef.current.clutch = false;
                  }}
                  className="touch-none rounded-[2px] border border-amber bg-amber px-3.5 py-1.5 font-mono text-xs font-bold uppercase text-[#0D0C0A] active:translate-y-0.5"
                >
                  PULL CLUTCH [Q]
                </button>
              </div>
            </>
          )}

          {/* STALLED PROMPT */}
          {hud.stalled && !hud.seizeActive && !hud.seizedHard && !hud.dying && (
            <div className="absolute inset-x-4 bottom-3 z-20 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-orange-400 bg-orange-950/95 px-3 py-2 text-orange-100 backdrop-blur-sm">
              <div className="font-mono text-xs font-bold uppercase">
                {hud.seizeCooldownHot
                  ? "CLUTCH SAVED — COASTING TO COOL DOWN…"
                  : "ENGINE STALLED — TAP [R] TO KICKSTART"}
              </div>
              <button
                type="button"
                onClick={() => {
                  ensureAudio();
                  inputRef.current.kickstartPulse = true;
                }}
                className="rounded-[2px] border border-amber bg-amber px-3 py-1 font-mono text-xs font-bold uppercase text-[#0D0C0A]"
              >
                KICK [R]
              </button>
            </div>
          )}

          {/* PAUSE OVERLAY */}
          {paused && (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-[#0D0C0A]/85 p-4 text-center backdrop-blur-sm">
              <div className="font-display text-5xl font-extrabold uppercase tracking-wider text-amber">
                PAUSED
              </div>
              <p className="font-mono text-xs uppercase text-ink-muted-dark">
                {bike.nickname} · {pipeName} · Main Jet #{bike.tuning.mainJet}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="rounded-[2px] border-2 border-amber bg-amber px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#0D0C0A] hover:bg-amber-bright"
                >
                  Resume Run
                </button>
                <button
                  type="button"
                  onClick={() => finishActiveRun("aborted")}
                  className="rounded-[2px] border border-cream/25 bg-[#141210] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-cream hover:border-red-400 hover:text-red-300"
                >
                  End Run &amp; Keep Cash
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Dark Tactile Dual-Thumb Arcade Gamepad */}
        <div className="grid shrink-0 grid-cols-12 gap-1.5 rounded-[2px] border border-cream/15 bg-[#141210] p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] text-cream md:hidden">
          <div className="col-span-5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                ensureAudio();
                if (!countdownActiveRef.current) inputRef.current.laneDir = -1;
              }}
              aria-label="Switch lane up"
              className="flex min-h-[62px] touch-none flex-col items-center justify-center rounded-[2px] border border-cream/20 bg-[#1B1916] px-2 py-2 font-mono text-xs font-bold uppercase active:translate-y-0.5 active:border-amber active:text-amber"
            >
              <ArrowUp className="h-5 w-5" />
              <span className="text-[10px]">UP</span>
            </button>
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                ensureAudio();
                if (!countdownActiveRef.current) inputRef.current.laneDir = 1;
              }}
              aria-label="Switch lane down"
              className="flex min-h-[62px] touch-none flex-col items-center justify-center rounded-[2px] border border-cream/20 bg-[#1B1916] px-2 py-2 font-mono text-xs font-bold uppercase active:translate-y-0.5 active:border-amber active:text-amber"
            >
              <ArrowDown className="h-5 w-5" />
              <span className="text-[10px]">DOWN</span>
            </button>
          </div>

          <div className="col-span-3 flex flex-col gap-1">
            {hud.stalled && !hud.seizeActive && !hud.seizedHard ? (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  ensureAudio();
                  inputRef.current.kickstartPulse = true;
                }}
                className="flex min-h-[30px] flex-1 animate-pulse touch-none items-center justify-center rounded-[2px] border border-orange-400 bg-orange-500 px-1 font-mono text-[10px] font-bold uppercase text-[#0D0C0A]"
              >
                KICK!
              </button>
            ) : (
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  ensureAudio();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // synthetic
                  }
                  inputRef.current.brake = true;
                  setPadState((s) => ({ ...s, brake: true }));
                }}
                onPointerUp={() => {
                  inputRef.current.brake = false;
                  setPadState((s) => ({ ...s, brake: false }));
                }}
                onPointerCancel={() => {
                  inputRef.current.brake = false;
                  setPadState((s) => ({ ...s, brake: false }));
                }}
                onLostPointerCapture={() => {
                  inputRef.current.brake = false;
                  setPadState((s) => ({ ...s, brake: false }));
                }}
                className={`flex min-h-[30px] flex-1 touch-none items-center justify-center rounded-[2px] border px-1 font-mono text-[10px] font-bold uppercase ${
                  padState.brake
                    ? "border-cream/50 bg-cream text-[#0D0C0A]"
                    : "border-cream/15 bg-[#0A0908] text-cream/85"
                }`}
              >
                COAST
              </button>
            )}
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                ensureAudio();
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // synthetic
                }
                inputRef.current.clutch = true;
                setPadState((s) => ({ ...s, clutch: true }));
              }}
              onPointerUp={() => {
                inputRef.current.clutch = false;
                setPadState((s) => ({ ...s, clutch: false }));
              }}
              onPointerCancel={() => {
                inputRef.current.clutch = false;
                setPadState((s) => ({ ...s, clutch: false }));
              }}
              onLostPointerCapture={() => {
                inputRef.current.clutch = false;
                setPadState((s) => ({ ...s, clutch: false }));
              }}
              className={`flex min-h-[30px] flex-1 touch-none items-center justify-center rounded-[2px] border px-1 font-mono text-[10px] font-bold uppercase ${
                padState.clutch
                  ? "border-orange-400 bg-orange-500 text-[#0D0C0A]"
                  : hud.seizeActive
                    ? "animate-pulse border-red-400 bg-red-600 text-white"
                    : "border-cyan-500/50 bg-cyan-950/60 text-cyan-200"
              }`}
            >
              {hud.seizeActive ? "CLUTCH!" : "CLUTCH"}
            </button>
          </div>

          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              ensureAudio();
              if (countdownActiveRef.current) return;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // synthetic
              }
              inputRef.current.wheeliePulse = true;
              inputRef.current.wheelieHeld = true;
              setPadState((s) => ({ ...s, wheelie: true }));
            }}
            onPointerUp={() => {
              inputRef.current.wheelieHeld = false;
              setPadState((s) => ({ ...s, wheelie: false }));
            }}
            onPointerCancel={() => {
              inputRef.current.wheelieHeld = false;
              setPadState((s) => ({ ...s, wheelie: false }));
            }}
            onLostPointerCapture={() => {
              inputRef.current.wheelieHeld = false;
              setPadState((s) => ({ ...s, wheelie: false }));
            }}
            className={`relative col-span-4 flex min-h-[62px] touch-none flex-col items-center justify-center overflow-hidden rounded-[2px] border-2 px-2 py-2 font-mono text-xs font-bold uppercase ${
              hud.isWheelieBalancing || padState.wheelie
                ? "border-emerald-400 bg-emerald-400 text-[#0D0C0A]"
                : "border-amber bg-amber text-[#0D0C0A]"
            }`}
          >
            {hud.isWheeling && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 bg-black/20 transition-all duration-75"
                style={{ width: `${Math.round(hud.wheelieBalancePct)}%` }}
              />
            )}
            <span className="relative z-10 leading-none">
              {hud.isWheelieBalancing ? "BALANCE +PTS" : "WHEELIE"}
            </span>
            <span className="relative z-10 mt-1 text-[9px] opacity-80">
              {hud.isWheeling ? "HOLDING" : "TAP / HOLD"}
            </span>
          </button>
        </div>

        {/* Desktop Slim Dark Arcade Control Deck */}
        <div className="hidden shrink-0 flex-wrap items-center justify-between gap-2 rounded-[2px] border border-cream/15 bg-[#141210] px-2.5 py-2 md:flex">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={() => {
                ensureAudio();
                if (!countdownActiveRef.current) inputRef.current.laneDir = -1;
              }}
              className="inline-flex touch-none items-center gap-1 rounded-[2px] border border-cream/20 bg-[#1B1916] px-3 py-2 font-mono text-xs font-bold uppercase text-cream hover:border-amber hover:text-amber active:translate-y-0.5"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              Up [W]
            </button>
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={() => {
                ensureAudio();
                if (!countdownActiveRef.current) inputRef.current.laneDir = 1;
              }}
              className="inline-flex touch-none items-center gap-1 rounded-[2px] border border-cream/20 bg-[#1B1916] px-3 py-2 font-mono text-xs font-bold uppercase text-cream hover:border-amber hover:text-amber active:translate-y-0.5"
            >
              <ArrowDown className="h-3.5 w-3.5" />
              Down [S]
            </button>
          </div>

          <div className="hidden font-mono text-[10px] uppercase tracking-wider text-ink-muted-dark lg:block">
            W/S Lanes · Space Wheelie · Q Clutch · B Coast · R Kick · Esc Pause
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                ensureAudio();
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // synthetic
                }
                inputRef.current.brake = true;
              }}
              onPointerUp={() => {
                inputRef.current.brake = false;
              }}
              onPointerCancel={() => {
                inputRef.current.brake = false;
              }}
              className="touch-none rounded-[2px] border border-cream/20 bg-[#1B1916] px-3 py-2 font-mono text-xs font-bold uppercase text-cream hover:border-cream/40 active:translate-y-0.5"
            >
              Coast [B]
            </button>
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                ensureAudio();
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // synthetic
                }
                inputRef.current.clutch = true;
              }}
              onPointerUp={() => {
                inputRef.current.clutch = false;
              }}
              onPointerCancel={() => {
                inputRef.current.clutch = false;
              }}
              className={`touch-none rounded-[2px] border px-3 py-2 font-mono text-xs font-bold uppercase active:translate-y-0.5 ${
                hud.seizeActive
                  ? "animate-pulse border-red-400 bg-red-600 text-white"
                  : "border-cyan-500/50 bg-cyan-950/50 text-cyan-200 hover:border-cyan-400"
              }`}
            >
              Clutch [Q]
            </button>
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                ensureAudio();
                if (countdownActiveRef.current) return;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // synthetic
                }
                inputRef.current.wheeliePulse = true;
                inputRef.current.wheelieHeld = true;
              }}
              onPointerUp={() => {
                inputRef.current.wheelieHeld = false;
              }}
              onPointerCancel={() => {
                inputRef.current.wheelieHeld = false;
              }}
              onLostPointerCapture={() => {
                inputRef.current.wheelieHeld = false;
              }}
              className={`relative overflow-hidden touch-none rounded-[2px] border-2 px-4 py-2 font-mono text-xs font-bold uppercase text-[#0D0C0A] active:translate-y-0.5 ${
                hud.isWheelieBalancing
                  ? "border-emerald-400 bg-emerald-400"
                  : "border-amber bg-amber hover:bg-amber-bright"
              }`}
            >
              {hud.isWheeling && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 bg-black/20 transition-all duration-75"
                  style={{ width: `${Math.round(hud.wheelieBalancePct)}%` }}
                />
              )}
              <span className="relative z-10">
                {hud.isWheelieBalancing ? "BALANCE +PTS [SPACE]" : "WHEELIE [SPACE]"}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── ARCADE LAUNCH BAY LOBBY + POST-RUN RESULTS + LEADERBOARD ────────────
  const exhaustPart = getPartById(bike.parts.exhaust);
  const carbPart = getPartById(bike.parts.carburetor);
  const cylPart = getPartById(bike.parts.cylinder);
  const bestDistanceM = save.runnerBestDistanceM ?? 0;

  const warnings: string[] = [];
  if (bike.tuning.killSwitchOn) {
    warnings.push(
      "Kill switch is OFF (KILLED) — your bike won't start on the line!",
    );
  }
  if (!bike.tuning.hasPremixOil) {
    warnings.push(
      "No 2-stroke premix oil in the tank — it'll run dry and seize fast!",
    );
  }
  if (
    bikeVerdict === "acting-up" &&
    !bike.tuning.killSwitchOn &&
    bike.tuning.hasPremixOil
  ) {
    warnings.push(
      "Last ride showed symptoms — expect sluggish speed, boggy wheelies, or stalling in traffic until you tune it in the Garage.",
    );
  }

  return (
    <div className="space-y-5">
      {/* Post-Run Summary & Instant Rematch Banner */}
      {lastRunnerSummary &&
        (() => {
          const meta = endReasonMeta(lastRunnerSummary.endReason);
          return (
            <section
              aria-label="Street Runner run summary"
              className="overflow-hidden rounded-[2px] border-2 border-amber bg-[#141210]"
            >
              <div className={`border-b px-5 py-3.5 ${meta.bannerClass}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide">
                      {meta.title}
                    </h2>
                    <p className="mt-1 text-xs font-semibold opacity-90 sm:text-sm">
                      {meta.subtitle}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-widest opacity-80">
                      Final Score
                    </div>
                    <div
                      className="text-3xl font-bold tabular-nums"
                      style={{
                        fontFamily: "var(--font-orbitron), Orbitron, monospace",
                      }}
                    >
                      {lastRunnerSummary.score.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-5">
                {(Boolean(lastRunnerSummary.cleanTuneBonus) ||
                  Boolean(lastRunnerSummary.isNewBestDistance)) && (
                  <div className="flex flex-wrap gap-2">
                    {lastRunnerSummary.cleanTuneBonus && (
                      <span className="rounded-[2px] border border-emerald-400/70 bg-emerald-950/60 px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-emerald-200">
                        CLEAN TUNE +25%
                      </span>
                    )}
                    {lastRunnerSummary.isNewBestDistance && (
                      <span className="rounded-[2px] border border-amber bg-amber/15 px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-amber">
                        NEW BEST DISTANCE!
                      </span>
                    )}
                  </div>
                )}

                {/* Key Stats Grid */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                  {(() => {
                    const engineTop =
                      lastRunnerSummary.engineTopSpeedMph ??
                      lastRunnerSummary.topSpeedMph;
                    const turboNote =
                      lastRunnerSummary.topSpeedMph > engineTop + 1
                        ? `(${lastRunnerSummary.topSpeedMph} mph w/ Turbo)`
                        : undefined;
                    return [
                      {
                        label: "Distance",
                        val: `${lastRunnerSummary.distanceM}m`,
                        accent: "text-cream",
                      },
                      {
                        label: "Top Speed",
                        val: `${engineTop} mph`,
                        sub: turboNote,
                        accent: "text-amber",
                      },
                      {
                        label: "Max Combo",
                        val: `x${lastRunnerSummary.maxCombo}`,
                        accent: "text-cyan-300",
                      },
                      {
                        label: "Wheelies",
                        val: String(lastRunnerSummary.wheelieClears),
                        accent: "text-orange-300",
                      },
                      {
                        label: "Cash",
                        val: `+$${lastRunnerSummary.cashEarned}`,
                        accent: "text-emerald-400",
                      },
                      {
                        label: "Rep",
                        val: `+${lastRunnerSummary.repEarned} REP`,
                        accent: "text-cyan-300",
                      },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-2.5"
                      >
                        <div className="font-mono text-[10px] font-bold uppercase text-ink-muted-dark">
                          {s.label}
                        </div>
                        <div
                          className={`mt-1 text-base font-bold tabular-nums ${s.accent}`}
                          style={{
                            fontFamily:
                              "var(--font-orbitron), Orbitron, monospace",
                          }}
                        >
                          {s.val}
                        </div>
                        {"sub" in s && s.sub && (
                          <div className="mt-0.5 font-mono text-[10px] text-ink-muted-dark">
                            {s.sub}
                          </div>
                        )}
                      </div>
                    ));
                  })()}
                </div>

                {/* Mechanical Observations */}
                {lastRunnerSummary.notes.length > 0 && (
                  <div className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-3">
                    <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber">
                      Street Telemetry Notes ({lastRunnerSummary.bikeNickname})
                    </div>
                    <ul className="space-y-1 text-xs text-cream/85">
                      {lastRunnerSummary.notes.map((n, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
                          <span>{n}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Submit to Global Leaderboard */}
                {lastRunnerSummary.score > 0 && (
                  <div className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-3">
                    {submittedRank !== null ? (
                      <div className="flex items-center justify-between gap-2 font-mono text-xs font-bold text-emerald-400">
                        <span className="inline-flex items-center gap-2">
                          <Trophy className="h-4 w-4 text-amber" />
                          Posted to East Bay Leaderboard — Ranked #
                          {submittedRank}!
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowLeaderboard(true)}
                          className="rounded-[2px] border border-emerald-400/60 px-2.5 py-1 text-[10px] uppercase text-emerald-200 hover:bg-emerald-950"
                        >
                          View Board
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => void handleSubmitScore(e)}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <label htmlFor="runner-lb-name" className="sr-only">
                          Rider name for global leaderboard
                        </label>
                        <input
                          id="runner-lb-name"
                          type="text"
                          maxLength={30}
                          value={riderName}
                          onChange={(e) => setRiderName(e.target.value)}
                          placeholder="Enter rider tag for global leaderboard…"
                          className="min-w-[200px] flex-1 rounded-[2px] border border-cream/20 bg-[#141210] px-3 py-2 font-mono text-xs text-cream placeholder:text-ink-muted-dark focus:border-amber focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={submitting}
                          className="inline-flex items-center gap-1.5 rounded-[2px] border border-amber bg-amber px-4 py-2 font-mono text-xs font-bold uppercase text-[#0D0C0A] hover:bg-amber-bright disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {submitting ? "Posting…" : "Post Score"}
                        </button>
                        {submitError && (
                          <p className="w-full font-mono text-xs text-red-400">
                            {submitError}
                          </p>
                        )}
                      </form>
                    )}
                  </div>
                )}

                {/* Post-Run CTAs */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={startRun}
                    className="inline-flex items-center gap-2 rounded-[2px] border-2 border-amber bg-amber px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#0D0C0A] hover:bg-amber-bright"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Send It Again [R]
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      dismissRunnerSummary();
                      setPhase("GARAGE");
                    }}
                    className="inline-flex items-center gap-2 rounded-[2px] border border-cream/20 bg-[#0A0908] px-4 py-2.5 font-mono text-xs font-bold uppercase text-cream hover:border-amber hover:text-amber"
                  >
                    <Wrench className="h-4 w-4 text-amber" />
                    Back to Garage
                  </button>
                </div>
              </div>
            </section>
          );
        })()}

      {/* Arcade Launch Bay */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-[2px] border border-cream/15 bg-[#141210] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-amber/40 bg-amber/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber">
                <Flame className="h-3 w-3" />
                Endless Arcade
              </span>
              {bestDistanceM > 0 && (
                <span className="inline-flex items-center gap-1 rounded-[2px] border border-cream/15 bg-[#0A0908] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-cream/85 tabular-nums">
                  <Trophy className="h-3 w-3 text-amber" />
                  Best: {bestDistanceM}m
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowLeaderboard((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-cream/20 bg-[#0A0908] px-3 py-1 font-mono text-[11px] font-bold uppercase text-cream/90 transition-colors hover:border-amber hover:text-amber"
            >
              <Trophy className="h-3.5 w-3.5 text-amber" />
              {showLeaderboard ? "Hide Leaderboard" : "Leaderboard"}
            </button>
          </div>

          <div>
            <h2 className="font-display text-4xl font-extrabold uppercase leading-none tracking-wide text-cream sm:text-5xl">
              Oakland Street Runner
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted-dark">
              Take your actual garage build into 3-lane Oakland traffic. Dodge
              cars, wheelie over potholes &amp; dogs, hit Treatland / 1977 /
              Myron&apos;s arches, and stack cash &amp; rep — powered by your
              bike&apos;s <strong className="text-cream">real 2-stroke tune</strong>.
            </p>
          </div>

          {/* Active Bike Launchpad Spec Card + Visual Preview + Build Telemetry */}
          <div className="space-y-3 rounded-[2px] border border-cream/15 bg-[#0A0908] p-3.5">
            <div className="overflow-hidden rounded-[2px] border border-cream/10 bg-[#0D0C0A]">
              <MopedPreviewSvg
                idPrefix="runner-lobby"
                make={bike.make}
                colorHex={bike.colorHex}
                accentHex={bike.accentHex}
                exhaustVisual={exhaustPart?.visualTag ?? "stock"}
                cylinderVisual={cylPart?.visualTag ?? "stock"}
                airFilterVisual={getPartById(bike.parts["air-filter"])?.visualTag ?? "stock"}
                label={`${bike.nickname} on Street Runner starting line`}
                className="h-32 w-full sm:h-36"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-4 w-4 rounded-[2px] border border-cream/60"
                  style={{ backgroundColor: bike.colorHex }}
                />
                <div>
                  <div className="font-mono text-xs font-bold uppercase text-cream">
                    {bike.nickname}
                  </div>
                  <div className="font-mono text-[10px] text-ink-muted-dark">
                    {MAKE_NAMES[bike.make]} · Main Jet #{bike.tuning.mainJet}
                  </div>
                </div>
              </div>
              <div className="text-right font-mono text-[10px] text-ink-muted-dark">
                <div className="text-cream/85">{cylPart?.name ?? "Stock 50cc"}</div>
                <div>
                  {exhaustPart?.name ?? "Stock Pipe"} ·{" "}
                  {carbPart?.name ?? "Bing 12mm"}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 border-t border-cream/10 pt-2.5">
              {(
                [
                  { label: "Speed", val: buildStats.speed, cls: "bg-amber" },
                  { label: "Torque", val: buildStats.torque, cls: "bg-cyan-400" },
                  {
                    label: "Cooling",
                    val: buildStats.cooling,
                    cls:
                      buildStats.cooling < 45 ? "bg-red-500" : "bg-emerald-400",
                  },
                  {
                    label: "Reliab.",
                    val: buildStats.reliability,
                    cls:
                      buildStats.reliability < 45 ? "bg-red-500" : "bg-cream",
                  },
                ] as const
              ).map((stat) => (
                <div key={stat.label}>
                  <div className="flex justify-between font-mono text-[9px] font-bold uppercase text-ink-muted-dark">
                    <span>{stat.label}</span>
                    <span className="text-cream/90 tabular-nums">
                      {stat.val}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-[1px] bg-cream/10">
                    <div
                      className={`h-full ${stat.cls}`}
                      style={{ width: `${stat.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Readiness / Tune Banner */}
          {warnings.length > 0 ? (
            <div className="space-y-1.5 rounded-[2px] border border-orange-500/70 bg-orange-950/35 p-3 text-xs text-orange-100">
              {warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          ) : bikeVerdict === "untested" ? (
            <div className="flex items-center gap-2 rounded-[2px] border border-cyan-500/40 bg-cyan-950/25 p-3 text-xs text-cyan-200">
              <Gauge className="h-4 w-4 shrink-0 text-cyan-400" />
              <span>
                Untested setup — launch onto the avenue to see how this build
                pulls under load.
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-[2px] border border-emerald-500/40 bg-emerald-950/25 p-3 text-xs text-emerald-200">
              <Gauge className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                Ran clean on last road test — full speed, crisp wheelies, and
                clean 2-stroke power ready for traffic.
              </span>
            </div>
          )}

          {/* Launch CTA */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={startRun}
              className="inline-flex flex-1 items-center justify-center gap-2.5 rounded-[2px] border-2 border-amber bg-amber px-6 py-3.5 font-mono text-sm font-bold uppercase tracking-[0.16em] text-[#0D0C0A] transition-colors hover:bg-amber-bright"
            >
              <Play className="h-4 w-4 fill-current" />
              Send It — Start Run [SPACE]
            </button>
            <button
              type="button"
              onClick={() => setPhase("GARAGE")}
              className="inline-flex items-center gap-2 rounded-[2px] border border-cream/20 bg-[#0A0908] px-4 py-3.5 font-mono text-xs font-bold uppercase text-cream hover:border-amber hover:text-amber"
            >
              <Wrench className="h-4 w-4 text-amber" />
              Tune
            </button>
          </div>
        </div>

        {/* How Tune Affects Runner Mode + Controls Card */}
        <div className="space-y-4 rounded-[2px] border border-cream/15 bg-[#141210] p-5 lg:col-span-5">
          <h3 className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-amber">
            Why Your Tune Matters
          </h3>
          <ul className="space-y-2.5 text-xs leading-relaxed text-ink-muted-dark">
            <li className="border-l-2 border-amber pl-3">
              <strong className="text-cream">Real 2-Stroke Physics:</strong>{" "}
              Untuned bikes four-stroke, lose top speed, bog on wheelies, slip
              clutches, or seize if too lean.
            </li>
            <li className="border-l-2 border-cyan-400 pl-3">
              <strong className="text-cream">Upgrades = Higher Scores:</strong>{" "}
              Pipes, 15mm carbs, and 70cc kits push faster speeds &amp; longer
              wheelies for bigger x4 combos.
            </li>
            <li className="border-l-2 border-emerald-400 pl-3">
              <strong className="text-cream">Shop Arches:</strong> Pass{" "}
              <span className="text-amber">Treatland</span> (Turbo),{" "}
              <span className="text-emerald-400">1977 Mopeds</span> (+1 HP &amp;
              CHT cool), and <span className="text-cyan-300">Myron&apos;s</span>{" "}
              (Part Magnet).
            </li>
          </ul>

          <div className="border-t border-cream/15 pt-3.5">
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted-dark">
              Controls (Keyboard + Touch Swipe)
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-2">
                <span className="font-bold text-amber">W / S · ↑ / ↓</span>
                <div className="mt-0.5 text-[10px] text-ink-muted-dark">
                  Switch 3 lanes
                </div>
              </div>
              <div className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-2">
                <span className="font-bold text-amber">SPACE / D / →</span>
                <div className="mt-0.5 text-[10px] text-ink-muted-dark">
                  Wheelie hazards
                </div>
              </div>
              <div className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-2">
                <span className="font-bold text-cyan-300">Q (CLUTCH)</span>
                <div className="mt-0.5 text-[10px] text-ink-muted-dark">
                  Save seizing top end
                </div>
              </div>
              <div className="rounded-[2px] border border-cream/10 bg-[#0A0908] p-2">
                <span className="font-bold text-orange-300">B / R</span>
                <div className="mt-0.5 text-[10px] text-ink-muted-dark">
                  Coast cool / Kick
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Global Leaderboard Drawer */}
      {showLeaderboard && (
        <RunnerLeaderboard initialMake="all" refreshKey={lbRefreshKey} />
      )}
    </div>
  );
}
