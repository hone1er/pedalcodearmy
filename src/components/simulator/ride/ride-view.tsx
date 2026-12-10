"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  PointerEvent as ReactPointerEvent,
  TouchEvent as ReactTouchEvent,
} from "react";
import {
  ArrowUpDown,
  Coffee,
  Ear,
  Flame,
  Fuel,
  Gauge,
  Lock,
  MapPin,
  OctagonAlert,
  RotateCcw,
  Truck,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from "lucide-react";
import { CaptionLayer } from "@/components/simulator/hud/caption-layer";
import {
  PulseSynth,
  loadSimMutedPreference,
} from "@/lib/simulator/audio/pulse-synth";
import { triggerHaptic } from "@/lib/simulator/audio/ui-sfx";
import type {
  RideInput,
  RideTelemetrySnapshot,
  SimEvent,
} from "@/lib/simulator/contract";
import { SEIZE_CLUTCH_WINDOW_MS } from "@/lib/simulator/engine/engine-sim";
import { RideRenderer } from "@/lib/simulator/render/ride-renderer";
import { TOW_COST } from "@/lib/simulator/ride/ride-sim";
import { simStore, useSimStore } from "@/lib/simulator/store/sim-store";

interface HeldControls {
  throttleHeld: boolean;
  throttleLocked: boolean;
  brake: boolean;
  tuck: boolean;
  clutch: boolean;
  killSwitch: boolean;
  choke: boolean;
}

function isEditableOrDialogTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  if (target.closest('[role="dialog"]')) return true;
  return false;
}

function formatMiles(meters: number): string {
  return (meters / 1609.34).toFixed(2);
}

function describeStallReason(
  reason: RideTelemetrySnapshot["stallReason"],
  seizedHard: boolean,
): string {
  if (seizedHard) {
    return "PISTON SEIZED SOLID — ENGINE LOCKED ON THE CURB.";
  }
  switch (reason) {
    case "fuel":
      return "STARVED FOR FUEL — CHECK PETCOCK/FLOW OR CHOKE TO TEST.";
    case "spark":
      return "LOST SPARK — PLUG FOULED OR IGNITION DROPPED OUT.";
    case "idle":
      return "DIED AT IDLE — NEEDS THROTTLE BLIP OR IDLE SCREW TWEAK.";
    case "plug-chop":
      return "PLUG CHOP COMPLETE — COASTED CLEANLY TO THE CURB!";
    case "kill-switch":
      return "KILL SWITCH CUT — Kick [R] to fire back up, or hold [K] at WOT for a true plug chop.";
    default:
      return "ENGINE STALLED — KICKSTART IT OR HEAD BACK TO THE GARAGE.";
  }
}

export function RideView() {
  const {
    save,
    ride,
    setRideInput,
    swerveRide,
    toggleListenMode,
    triggerPedalPulse,
    triggerKickstart,
    startPedalingHome,
    callTowTruck,
    abortRideToGarage,
  } = useSimStore();

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasTouchRef = useRef<{
    startX: number;
    startY: number;
    swiped: boolean;
  } | null>(null);
  const rendererRef = useRef<RideRenderer | null>(null);
  const synthRef = useRef<PulseSynth | null>(null);

  const rideRef = useRef<RideTelemetrySnapshot | null>(ride);
  rideRef.current = ride;

  const heldRef = useRef<HeldControls>({
    throttleHeld: false,
    throttleLocked: false,
    brake: false,
    tuck: false,
    clutch: false,
    killSwitch: false,
    choke: Boolean(ride?.choke),
  });
  const syncedRideKeyRef = useRef<string | null>(
    ride?.active ? ride.routeId : null,
  );
  const throttleValRef = useRef(0);
  const lastSentRef = useRef<Omit<RideInput, "pedalPulse" | "kickstartPulse">>({
    throttle: 0,
    brake: false,
    tuck: false,
    choke: false,
    clutch: false,
    killSwitch: false,
  });

  const [isMuted, setIsMuted] = useState(() => loadSimMutedPreference());
  const [swerveHintVisible, setSwerveHintVisible] = useState(false);
  const [touchState, setTouchState] = useState({
    throttle: false,
    throttleLocked: false,
    brake: false,
    tuck: false,
    clutch: false,
    killSwitch: false,
  });

  const unlockAudio = useCallback(() => {
    synthRef.current?.unlock();
  }, []);

  const syncControlInput = useCallback(
    (force = false) => {
      const held = heldRef.current;
      const throttle = Math.round(throttleValRef.current * 100) / 100;
      const prev = lastSentRef.current;
      const boundaryHit =
        (throttle === 0 && prev.throttle !== 0) ||
        (throttle === 1 && prev.throttle !== 1);

      if (
        force ||
        boundaryHit ||
        Math.abs(prev.throttle - throttle) >= 0.02 ||
        prev.brake !== held.brake ||
        prev.tuck !== held.tuck ||
        prev.choke !== held.choke ||
        prev.clutch !== held.clutch ||
        prev.killSwitch !== held.killSwitch
      ) {
        lastSentRef.current = {
          throttle,
          brake: held.brake,
          tuck: held.tuck,
          choke: held.choke,
          clutch: held.clutch,
          killSwitch: held.killSwitch,
        };
        setRideInput(lastSentRef.current);
      }
    },
    [setRideInput],
  );

  // Sync local choke mirror & start-of-ride swerve hint only when a new ride starts
  useEffect(() => {
    const nextKey = ride?.active ? ride.routeId : null;
    if (nextKey && syncedRideKeyRef.current !== nextKey) {
      heldRef.current.choke = ride?.choke ?? false;
      setSwerveHintVisible(true);
    }
    if (!nextKey) {
      setSwerveHintVisible(false);
    }
    syncedRideKeyRef.current = nextKey;
  }, [ride?.active, ride?.routeId, ride?.choke]);

  useEffect(() => {
    if (!swerveHintVisible) return;
    const timer = window.setTimeout(() => setSwerveHintVisible(false), 3500);
    return () => window.clearTimeout(timer);
  }, [swerveHintVisible]);

  const handleToggleMute = useCallback(() => {
    unlockAudio();
    if (synthRef.current) {
      setIsMuted(synthRef.current.toggleMute());
    } else {
      setIsMuted((prev) => !prev);
    }
  }, [unlockAudio]);

  const handleToggleChoke = useCallback(() => {
    unlockAudio();
    heldRef.current.choke = !heldRef.current.choke;
    syncControlInput(true);
  }, [syncControlInput, unlockAudio]);

  const handleKickstart = useCallback(() => {
    unlockAudio();
    triggerKickstart();
  }, [triggerKickstart, unlockAudio]);

  const handlePedalPulse = useCallback(() => {
    unlockAudio();
    triggerPedalPulse();
  }, [triggerPedalPulse, unlockAudio]);

  const handleStartPedalingHome = useCallback(() => {
    unlockAudio();
    startPedalingHome();
  }, [startPedalingHome, unlockAudio]);

  const handleToggleListen = useCallback(() => {
    unlockAudio();
    if (rideRef.current?.hasStethoscope) {
      toggleListenMode();
    }
  }, [toggleListenMode, unlockAudio]);

  const handleToggleThrottleLock = useCallback(() => {
    unlockAudio();
    const next = !heldRef.current.throttleLocked;
    heldRef.current.throttleLocked = next;
    setTouchState((s) => ({ ...s, throttleLocked: next }));
  }, [unlockAudio]);

  const handleToggleTuck = useCallback(() => {
    unlockAudio();
    const next = !heldRef.current.tuck;
    heldRef.current.tuck = next;
    setTouchState((s) => ({ ...s, tuck: next }));
    syncControlInput(true);
  }, [syncControlInput, unlockAudio]);

  const handleSwerve = useCallback(
    (target?: 0 | 1) => {
      unlockAudio();
      swerveRide(target);
    },
    [swerveRide, unlockAudio],
  );

  // Initialize Canvas 2D Renderer, PulseSynth, ResizeObserver, event subscription & 60fps loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas) return;

    const renderer = new RideRenderer(canvas);
    const synth = new PulseSynth(loadSimMutedPreference());
    rendererRef.current = renderer;
    synthRef.current = synth;

    const handleResize = () => {
      if (stage) {
        const rect = stage.getBoundingClientRect();
        renderer.resize(rect.width, rect.height);
      } else {
        renderer.resize();
      }
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && stage) {
      resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) {
          renderer.resize(entry.contentRect.width, entry.contentRect.height);
        } else {
          handleResize();
        }
      });
      resizeObserver.observe(stage);
    }
    window.addEventListener("resize", handleResize);
    handleResize();

    const unsubscribeEvents = simStore.subscribeEvents((ev: SimEvent) => {
      synth.playEvent(ev);
      if (ev.type === "pothole-bump") {
        renderer.triggerShake(7.5);
        triggerHaptic("impact");
      } else if (ev.type === "seize-start") {
        renderer.triggerShake(11);
        triggerHaptic("warning");
      } else if (ev.type === "seize-crash") {
        renderer.triggerShake(16);
        triggerHaptic("warning");
      } else if (ev.type === "lane-swerve" || ev.type === "kickstart") {
        triggerHaptic("tap");
      }
    });

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const throttleActive =
        heldRef.current.throttleHeld || heldRef.current.throttleLocked;
      const targetThrottle = throttleActive ? 1 : 0;
      const rate = throttleActive ? 4.2 : 5.2;
      if (throttleValRef.current < targetThrottle) {
        throttleValRef.current = Math.min(
          1,
          throttleValRef.current + dt * rate,
        );
      } else if (throttleValRef.current > targetThrottle) {
        throttleValRef.current = Math.max(
          0,
          throttleValRef.current - dt * rate,
        );
      }
      syncControlInput(false);

      const latest = simStore.getLatestRideSnapshot() ?? rideRef.current;
      if (latest) {
        renderer.render(latest, dt);
        synth.update(latest);
      } else {
        synth.update(null);
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", handleResize);
      unsubscribeEvents();
      renderer.destroy();
      synth.destroy();
      rendererRef.current = null;
      synthRef.current = null;
    };
  }, [syncControlInput]);

  // Pause synth on background tab or inactive ride
  useEffect(() => {
    const syncAudioPause = () => {
      synthRef.current?.setPaused(document.hidden || !rideRef.current?.active);
    };
    syncAudioPause();
    document.addEventListener("visibilitychange", syncAudioPause);
    return () => {
      document.removeEventListener("visibilitychange", syncAudioPause);
    };
  }, [ride?.active]);

  const resetHeldControls = useCallback(
    (updateReactState = true) => {
      const hadHeld =
        heldRef.current.throttleHeld ||
        heldRef.current.throttleLocked ||
        heldRef.current.brake ||
        heldRef.current.tuck ||
        heldRef.current.clutch ||
        heldRef.current.killSwitch ||
        throttleValRef.current !== 0;

      heldRef.current.throttleHeld = false;
      heldRef.current.throttleLocked = false;
      heldRef.current.brake = false;
      heldRef.current.tuck = false;
      heldRef.current.clutch = false;
      heldRef.current.killSwitch = false;
      throttleValRef.current = 0;

      if (updateReactState && hadHeld) {
        setTouchState({
          throttle: false,
          throttleLocked: false,
          brake: false,
          tuck: false,
          clutch: false,
          killSwitch: false,
        });
      }
      if (hadHeld) {
        syncControlInput(true);
      }
    },
    [syncControlInput],
  );

  useEffect(() => {
    if (!ride?.active) {
      resetHeldControls(true);
    }
  }, [ride?.active, resetHeldControls]);

  // Keyboard controls
  useEffect(() => {
    const hasOpenModal = () =>
      Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (hasOpenModal() || !rideRef.current?.active) {
        resetHeldControls(true);
        return;
      }
      if (isEditableOrDialogTarget(e.target)) return;

      unlockAudio();
      const key = e.key.toLowerCase();

      if (key === "w" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!heldRef.current.throttleHeld) {
          heldRef.current.throttleHeld = true;
          setTouchState((s) => ({ ...s, throttle: true }));
        }
      } else if (key === "s" || e.key === "ArrowDown") {
        e.preventDefault();
        if (!heldRef.current.brake || heldRef.current.throttleLocked) {
          heldRef.current.brake = true;
          heldRef.current.throttleLocked = false;
          setTouchState((s) => ({ ...s, brake: true, throttleLocked: false }));
          syncControlInput(true);
        }
      } else if (e.code === "Space") {
        e.preventDefault();
        if (!heldRef.current.tuck) {
          heldRef.current.tuck = true;
          setTouchState((s) => ({ ...s, tuck: true }));
          syncControlInput(true);
        }
      } else if (key === "q") {
        e.preventDefault();
        if (!heldRef.current.clutch) {
          heldRef.current.clutch = true;
          setTouchState((s) => ({ ...s, clutch: true }));
          syncControlInput(true);
        }
      } else if (key === "k") {
        e.preventDefault();
        if (!heldRef.current.killSwitch) {
          heldRef.current.killSwitch = true;
          setTouchState((s) => ({ ...s, killSwitch: true }));
          syncControlInput(true);
        }
      } else if (key === "c" && !e.repeat) {
        e.preventDefault();
        handleToggleChoke();
      } else if (key === "p") {
        e.preventDefault();
        if (!e.repeat) {
          handlePedalPulse();
        }
      } else if (key === "r" && !e.repeat) {
        e.preventDefault();
        handleKickstart();
      } else if (key === "l" && !e.repeat) {
        e.preventDefault();
        handleToggleListen();
      } else if (key === "e" && !e.repeat) {
        e.preventDefault();
        handleToggleThrottleLock();
      } else if (key === "m" && !e.repeat) {
        e.preventDefault();
        handleToggleMute();
      } else if (
        (key === "a" ||
          key === "d" ||
          e.key === "ArrowLeft" ||
          e.key === "ArrowRight") &&
        !e.repeat
      ) {
        e.preventDefault();
        handleSwerve();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (isEditableOrDialogTarget(e.target)) return;
      const key = e.key.toLowerCase();
      if (key === "w" || e.key === "ArrowUp") {
        if (heldRef.current.throttleHeld) {
          heldRef.current.throttleHeld = false;
          setTouchState((s) => ({ ...s, throttle: false }));
        }
      } else if (key === "s" || e.key === "ArrowDown") {
        if (heldRef.current.brake) {
          heldRef.current.brake = false;
          setTouchState((s) => ({ ...s, brake: false }));
          syncControlInput(true);
        }
      } else if (e.code === "Space") {
        if (heldRef.current.tuck) {
          heldRef.current.tuck = false;
          setTouchState((s) => ({ ...s, tuck: false }));
          syncControlInput(true);
        }
      } else if (key === "q") {
        if (heldRef.current.clutch) {
          heldRef.current.clutch = false;
          setTouchState((s) => ({ ...s, clutch: false }));
          syncControlInput(true);
        }
      } else if (key === "k") {
        if (heldRef.current.killSwitch) {
          heldRef.current.killSwitch = false;
          setTouchState((s) => ({ ...s, killSwitch: false }));
          syncControlInput(true);
        }
      }
    };

    const onBlur = () => resetHeldControls(true);

    let modalObserver: MutationObserver | null = null;
    if (typeof MutationObserver !== "undefined" && document.body) {
      modalObserver = new MutationObserver(() => {
        if (hasOpenModal()) {
          resetHeldControls(true);
        }
      });
      modalObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["role", "aria-modal"],
      });
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      modalObserver?.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      resetHeldControls(false);
    };
  }, [
    handleKickstart,
    handlePedalPulse,
    handleSwerve,
    handleToggleChoke,
    handleToggleListen,
    handleToggleMute,
    handleToggleThrottleLock,
    resetHeldControls,
    syncControlInput,
    unlockAudio,
  ]);

  const setHoldButton = (
    control: "throttle" | "brake" | "tuck" | "clutch" | "killSwitch",
    pressed: boolean,
  ) => {
    unlockAudio();
    if (control === "throttle") {
      heldRef.current.throttleHeld = pressed;
      if (!pressed && heldRef.current.throttleLocked) {
        heldRef.current.throttleLocked = false;
        setTouchState((s) => ({
          ...s,
          throttle: false,
          throttleLocked: false,
        }));
        return;
      }
    } else if (control === "brake") {
      heldRef.current.brake = pressed;
      if (pressed && heldRef.current.throttleLocked) {
        heldRef.current.throttleLocked = false;
        setTouchState((s) => ({ ...s, brake: true, throttleLocked: false }));
        syncControlInput(true);
        return;
      }
      syncControlInput(true);
    } else if (control === "killSwitch") {
      heldRef.current.killSwitch = pressed;
      if (!pressed && heldRef.current.throttleLocked) {
        heldRef.current.throttleLocked = false;
        setTouchState((s) => ({
          ...s,
          killSwitch: false,
          throttleLocked: false,
        }));
        syncControlInput(true);
        return;
      }
      syncControlInput(true);
    } else {
      heldRef.current[control] = pressed;
      syncControlInput(true);
    }
    setTouchState((s) => ({ ...s, [control]: pressed }));
  };

  const handleHoldPointerDown = (
    control: "throttle" | "brake" | "tuck" | "clutch" | "killSwitch",
    e: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore synthetic pointerId */
    }
    setHoldButton(control, true);
  };

  const handleHoldPointerRelease = (
    control: "throttle" | "brake" | "tuck" | "clutch" | "killSwitch",
    e: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    if (
      e.type === "pointerleave" &&
      typeof e.currentTarget.hasPointerCapture === "function"
    ) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) return;
      } catch {
        /* ignore */
      }
    }
    setHoldButton(control, false);
  };

  const handleCanvasTouchStart = (e: ReactTouchEvent<HTMLCanvasElement>) => {
    unlockAudio();
    const t = e.touches[0];
    if (!t) return;
    canvasTouchRef.current = {
      startX: t.clientX,
      startY: t.clientY,
      swiped: false,
    };
  };

  const handleCanvasTouchMove = (e: ReactTouchEvent<HTMLCanvasElement>) => {
    const g = canvasTouchRef.current;
    const t = e.touches[0];
    if (!g || !t || g.swiped) return;
    const dy = t.clientY - g.startY;
    if (Math.abs(dy) >= 20) {
      g.swiped = true;
      handleSwerve(dy < 0 ? 0 : 1);
    }
  };

  const handleCanvasTouchEnd = (e: ReactTouchEvent<HTMLCanvasElement>) => {
    const g = canvasTouchRef.current;
    const t = e.changedTouches[0];
    canvasTouchRef.current = null;
    if (!g || g.swiped || !t) return;
    const dx = Math.abs(t.clientX - g.startX);
    const dy = Math.abs(t.clientY - g.startY);
    if (dx < 22 && dy < 22) {
      handleSwerve();
    }
  };

  const handleCanvasTouchCancel = () => {
    canvasTouchRef.current = null;
  };

  if (!ride) {
    return (
      <div className="flex h-full min-h-[380px] items-center justify-center rounded-[2px] border border-cream/15 bg-[#141210] p-6 text-amber">
        <p className="font-mono text-sm font-bold uppercase tracking-widest">
          Rolling moped onto the street...
        </p>
      </div>
    );
  }

  const progressPct = Math.min(
    100,
    Math.max(0, (ride.distanceM / Math.max(1, ride.routeLengthM)) * 100),
  );
  const rpmPct = Math.min(
    100,
    Math.max(0, (ride.rpm / Math.max(1000, ride.maxRpm)) * 100),
  );
  const chtPct = Math.min(100, Math.max(0, ((ride.chtC - 40) / 200) * 100));
  const showRoadsideBar = (ride.stalled || ride.seizedHard) && !ride.pedalingHome;
  const canAffordTow = save.cash >= TOW_COST;
  const seizeUrgent = ride.seizeActive && ride.seizeClutchWindowMs > 0;
  const seizePct = Math.min(
    100,
    Math.max(0, (ride.seizeClutchWindowMs / SEIZE_CLUTCH_WINDOW_MS) * 100),
  );
  const activeLane = ride.lane ?? 0;
  const activeLanePos = ride.lanePos ?? activeLane;
  const currentLaneLabel = activeLane === 0 ? "TOP" : "LOW";
  const potholeThreat = Boolean(
    ride.upcomingPotholes?.some((h) => {
      if (h.hit || h.dodged) return false;
      const dist = h.positionM - ride.distanceM;
      return dist >= 0 && dist <= 35 && Math.abs(activeLanePos - h.lane) < 0.5;
    }),
  );
  const dodgedCount = ride.potholesDodged ?? 0;
  const coachTip: { text: string; tone: "amber" | "cyan" | "emerald" } | null = (() => {
    if (seizeUrgent || ride.pedalingHome || swerveHintVisible) return null;
    if (potholeThreat) {
      return { text: "POTHOLE AHEAD — SWERVE [A/D]!", tone: "amber" };
    }
    if (ride.stalled && !ride.seizedHard && ride.chtC < 55 && !ride.choke) {
      return { text: "COLD ENGINE — TRY CHOKE [C] + KICK [R]", tone: "amber" };
    }
    if (ride.stoplightRedSec > 0 && ride.speedMph < 4) {
      return { text: "RED LIGHT — LISTEN TO IDLE QUALITY", tone: "emerald" };
    }
    if (ride.gradePct >= 6 && ride.speedMph < 22 && ride.stamina >= 15 && ride.engineRunning) {
      return { text: "STEEP CLIMB — TAP PEDAL [P] TO ASSIST", tone: "cyan" };
    }
    if (ride.speedMph >= 26 && !ride.tuck && ride.gradePct <= 3 && ride.engineRunning) {
      return { text: "HOLD [SPACE] TO AERO TUCK FOR +MPH", tone: "cyan" };
    }
    return null;
  })();

  return (
    <div
      onPointerDown={unlockAudio}
      className="flex h-full w-full min-w-0 flex-col gap-1.5 select-none p-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] md:gap-2 md:p-0"
    >
      {/* Mobile Compact Top Telemetry Strip */}
      <div className="flex shrink-0 items-center justify-between gap-1.5 rounded-[2px] border border-cream/15 bg-[#141210] px-2 py-1.5 text-cream md:hidden">
        <div className="flex items-center gap-1.5">
          <div className="flex items-baseline gap-0.5 rounded-[2px] border border-cream/15 bg-[#0A0908] px-2 py-0.5">
            <span
              className={`text-lg font-bold leading-none tabular-nums ${
                ride.powerbandActive ? "text-amber" : "text-cream"
              }`}
              style={{ fontFamily: "var(--font-orbitron), Orbitron, monospace" }}
            >
              {Math.round(ride.speedMph)}
            </span>
            <span className="font-mono text-[9px] font-bold uppercase text-ink-muted-dark">
              MPH
            </span>
          </div>
          <span
            className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tabular-nums ${
              ride.gradePct >= 6
                ? "bg-amber text-[#0D0C0A]"
                : ride.gradePct <= -3
                  ? "bg-cyan-400 text-[#0D0C0A]"
                  : "bg-[#1B1916] text-cream/80"
            }`}
          >
            {ride.gradePct > 0 ? `+${ride.gradePct}` : ride.gradePct}%
          </span>
          {ride.hasChtGauge && (
            <span
              className={`rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                ride.chtC >= 205
                  ? "border-red-500/80 bg-red-950/70 text-red-200"
                  : ride.chtC >= 175
                    ? "border-amber/70 bg-amber/15 text-amber"
                    : "border-cream/15 bg-[#0A0908] text-emerald-300"
              }`}
            >
              {Math.round(ride.chtC)}°C
            </span>
          )}
          {ride.hasTach && !ride.hasChtGauge && (
            <span className="rounded-[2px] border border-cream/15 bg-[#0A0908] px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-300 tabular-nums">
              {(ride.rpm / 1000).toFixed(1)}k
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-0.5 px-1">
          <div className="flex items-center justify-between gap-1 font-mono text-[9px] font-bold uppercase">
            <span className="truncate text-amber">{ride.routeName}</span>
            <span className="shrink-0 text-cream/75 tabular-nums">
              {Math.round(progressPct)}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-[1px] bg-cream/15">
            <div
              className="h-full bg-amber transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleToggleMute();
            }}
            aria-label={isMuted ? "Unmute audio" : "Mute audio"}
            className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-cream/15 bg-[#0A0908] text-cream"
          >
            {isMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-red-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-amber" />
            )}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              abortRideToGarage();
            }}
            aria-label="Back to Garage"
            className="flex h-8 items-center gap-1 rounded-[2px] border border-cream/20 bg-[#1B1916] px-2 font-mono text-[10px] font-bold uppercase text-cream"
          >
            <Wrench className="h-3.5 w-3.5 text-amber" />
            <span>Exit</span>
          </button>
        </div>
      </div>

      {/* Main Full-Height Canvas Stage + Diegetic Corner HUD Overlays */}
      <div
        ref={stageRef}
        className="relative min-h-0 w-full min-w-0 flex-1 overflow-hidden rounded-[2px] border border-cream/15 bg-[#0A0908]"
      >
        <canvas
          ref={canvasRef}
          onTouchStart={handleCanvasTouchStart}
          onTouchMove={handleCanvasTouchMove}
          onTouchEnd={handleCanvasTouchEnd}
          onTouchCancel={handleCanvasTouchCancel}
          className="block h-full w-full touch-none"
        />

        {/* Desktop Diegetic Top-Left Route HUD */}
        <div className="pointer-events-none absolute top-3 left-3 z-20 hidden max-w-sm flex-col gap-1.5 md:flex">
          <div className="rounded-[2px] border border-cream/15 bg-[#0D0C0A]/80 px-3 py-2 backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <span className="rounded-[2px] bg-amber px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0D0C0A]">
                {ride.routeName}
              </span>
              <span
                className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tabular-nums ${
                  ride.gradePct >= 6
                    ? "bg-orange-500 text-[#0D0C0A]"
                    : ride.gradePct <= -3
                      ? "bg-cyan-400 text-[#0D0C0A]"
                      : "bg-cream/10 text-cream/85"
                }`}
              >
                {ride.gradePct > 0 ? `+${ride.gradePct}` : ride.gradePct}%
              </span>
              {ride.landmark && (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-cyan-300">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{ride.landmark}</span>
                </span>
              )}
              {dodgedCount > 0 && (
                <span className="rounded-[2px] border border-emerald-400/50 bg-emerald-950/60 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-300 tabular-nums">
                  SWERVES: {dodgedCount}
                </span>
              )}
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-[1px] bg-cream/15">
                <div
                  className="h-full bg-amber transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="whitespace-nowrap font-mono text-[10px] font-bold tabular-nums text-cream/85">
                {formatMiles(ride.distanceM)} / {formatMiles(ride.routeLengthM)} mi
              </span>
            </div>
          </div>

          {/* Desktop Stoplight Overlay */}
          {(ride.atStoplight || ride.stoplightRedSec > 0) && (
            <div className="inline-flex w-fit items-center gap-2 rounded-[2px] border border-cream/20 bg-[#0D0C0A]/90 px-3 py-1.5 backdrop-blur-sm">
              <span
                className={`h-3 w-3 shrink-0 rounded-full ${
                  ride.stoplightRedSec > 0
                    ? "animate-pulse bg-red-500"
                    : "bg-emerald-400"
                }`}
              />
              <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-cream">
                {ride.stoplightRedSec > 0
                  ? `RED LIGHT — EASE OFF (${ride.stoplightRedSec.toFixed(1)}s)`
                  : "GREEN LIGHT — SEND IT"}
              </span>
            </div>
          )}
        </div>

        {/* Mobile Stoplight Indicator */}
        {(ride.atStoplight || ride.stoplightRedSec > 0) && (
          <div className="pointer-events-none absolute top-2 left-2 z-20 flex max-w-[68%] items-center gap-1.5 rounded-[2px] border border-cream/20 bg-[#0D0C0A]/90 px-2 py-1 backdrop-blur-sm md:hidden">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                ride.stoplightRedSec > 0
                  ? "animate-pulse bg-red-500"
                  : "bg-emerald-400"
              }`}
            />
            <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-cream">
              {ride.stoplightRedSec > 0
                ? `RED (${ride.stoplightRedSec.toFixed(1)}s)`
                : "GREEN — GO!"}
            </span>
          </div>
        )}

        {/* Desktop Diegetic Top-Right Instrument Cluster + Quick Actions */}
        <div className="absolute top-3 right-3 z-20 hidden flex-col items-end gap-1.5 md:flex">
          <div className="flex items-stretch gap-1.5">
            {/* Speedometer Pill */}
            <div className="flex flex-col justify-center rounded-[2px] border border-cream/15 bg-[#0D0C0A]/85 px-3 py-1.5 backdrop-blur-sm">
              <div className="flex items-baseline gap-1">
                <span
                  className={`text-2xl font-bold leading-none tabular-nums ${
                    ride.powerbandActive ? "text-amber" : "text-cream"
                  }`}
                  style={{
                    fontFamily: "var(--font-orbitron), Orbitron, monospace",
                  }}
                >
                  {Math.round(ride.speedMph)}
                </span>
                <span className="font-mono text-[10px] font-bold uppercase text-ink-muted-dark">
                  MPH
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase">
                <span className="text-ink-muted-dark">
                  {ride.tuck ? "TUCKED" : "UPRIGHT"}
                </span>
                {ride.powerbandActive && (
                  <span className="rounded-[1px] bg-amber px-1 text-[#0D0C0A]">
                    PIPE
                  </span>
                )}
              </div>
            </div>

            {/* Tachometer Pill */}
            <div className="flex min-w-[104px] flex-col justify-center rounded-[2px] border border-cream/15 bg-[#0D0C0A]/85 px-2.5 py-1.5 backdrop-blur-sm">
              <div className="flex items-center justify-between font-mono text-[9px] font-bold uppercase text-ink-muted-dark">
                <span>TACH</span>
                <Gauge className="h-3 w-3 text-amber" />
              </div>
              {ride.hasTach ? (
                <>
                  <div
                    className="text-xs font-bold tabular-nums text-cyan-300"
                    style={{
                      fontFamily: "var(--font-orbitron), Orbitron, monospace",
                    }}
                  >
                    {Math.round(ride.rpm)} RPM
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-[1px] bg-cream/15">
                    <div
                      className={`h-full transition-all duration-75 ${
                        rpmPct > 85
                          ? "bg-red-500"
                          : ride.powerbandActive
                            ? "bg-amber"
                            : "bg-cyan-400"
                      }`}
                      style={{ width: `${rpmPct}%` }}
                    />
                  </div>
                </>
              ) : (
                <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] text-ink-muted-dark">
                  <Lock className="h-3 w-3" /> Shop
                </div>
              )}
            </div>

            {/* CHT Pill */}
            <div className="flex min-w-[92px] flex-col justify-center rounded-[2px] border border-cream/15 bg-[#0D0C0A]/85 px-2.5 py-1.5 backdrop-blur-sm">
              <div className="flex items-center justify-between font-mono text-[9px] font-bold uppercase text-ink-muted-dark">
                <span>CHT</span>
                <Flame className="h-3 w-3 text-orange-400" />
              </div>
              {ride.hasChtGauge ? (
                <>
                  <div
                    className={`text-xs font-bold tabular-nums ${
                      ride.chtC >= 205
                        ? "text-red-400"
                        : ride.chtC >= 175
                          ? "text-amber"
                          : "text-emerald-400"
                    }`}
                    style={{
                      fontFamily: "var(--font-orbitron), Orbitron, monospace",
                    }}
                  >
                    {Math.round(ride.chtC)}°C
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-[1px] bg-cream/15">
                    <div
                      className={`h-full transition-all duration-150 ${
                        ride.chtC >= 205
                          ? "bg-red-500"
                          : ride.chtC >= 175
                            ? "bg-amber"
                            : "bg-emerald-400"
                      }`}
                      style={{ width: `${chtPct}%` }}
                    />
                  </div>
                </>
              ) : (
                <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] text-ink-muted-dark">
                  <Lock className="h-3 w-3" /> Shop
                </div>
              )}
            </div>

            {/* Quick Action Icons */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleToggleListen();
                  }}
                  disabled={!ride.hasStethoscope}
                  title={
                    ride.hasStethoscope
                      ? "Toggle Stethoscope Listen Mode [L]"
                      : "Buy Mechanic's Stethoscope in Parts Shop"
                  }
                  className={`inline-flex h-7 items-center gap-1 rounded-[2px] border px-2 font-mono text-[10px] font-bold uppercase backdrop-blur-sm transition-colors ${
                    !ride.hasStethoscope
                      ? "cursor-not-allowed border-cream/10 bg-[#0D0C0A]/70 text-ink-muted-dark/50"
                      : ride.listenMode
                        ? "border-cyan-400 bg-cyan-400 text-[#0D0C0A]"
                        : "border-cream/15 bg-[#0D0C0A]/85 text-cream hover:border-amber hover:text-amber"
                  }`}
                >
                  <Ear className="h-3 w-3" />
                  <span>[L]</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleToggleMute();
                  }}
                  title="Mute / Unmute Synth [M]"
                  className="inline-flex h-7 items-center gap-1 rounded-[2px] border border-cream/15 bg-[#0D0C0A]/85 px-2 font-mono text-[10px] font-bold text-cream backdrop-blur-sm hover:border-amber hover:text-amber"
                >
                  {isMuted ? (
                    <VolumeX className="h-3.5 w-3.5 text-red-400" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-amber" />
                  )}
                </button>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  abortRideToGarage();
                }}
                className="inline-flex h-7 items-center justify-center gap-1 rounded-[2px] border border-cream/20 bg-[#1B1916]/90 px-2 font-mono text-[10px] font-bold uppercase text-cream backdrop-blur-sm hover:border-amber hover:text-amber"
              >
                <Wrench className="h-3 w-3 text-amber" />
                <span>Garage</span>
              </button>
            </div>
          </div>

          {/* Desktop Coffee Cup / Heat Warning Badges */}
          {ride.coffeeTempPct !== null && (
            <div className="pointer-events-none flex items-center gap-2 rounded-[2px] border border-amber/50 bg-[#1A130A]/90 px-2.5 py-1 text-cream backdrop-blur-sm">
              <Coffee className="h-3.5 w-3.5 text-amber" />
              <span className="font-mono text-[10px] font-bold uppercase text-amber">
                {Math.round(ride.coffeeTempPct)}% Hot
              </span>
              <span className="font-mono text-[10px] font-bold uppercase text-orange-300">
                Spill {Math.round(ride.coffeeSpillPct ?? 0)}%
              </span>
            </div>
          )}

          {ride.seizeWarning && !seizeUrgent && (
            <div className="pointer-events-none inline-flex items-center gap-1.5 rounded-[2px] border border-orange-400 bg-orange-500/95 px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#0D0C0A]">
              <Flame className="h-3.5 w-3.5 shrink-0" />
              HOT — PULL CLUTCH OR EASE GAS
            </div>
          )}
        </div>

        {/* Mobile Coffee Cup & Heat Badges */}
        {ride.coffeeTempPct !== null && (
          <div className="pointer-events-none absolute top-2 right-2 z-20 flex items-center gap-1.5 rounded-[2px] border border-amber/50 bg-[#1A130A]/90 px-2 py-1 text-cream backdrop-blur-sm md:hidden">
            <Coffee className="h-3.5 w-3.5 text-amber" />
            <div className="font-mono text-[10px] font-bold uppercase leading-tight">
              <div className="text-amber">{Math.round(ride.coffeeTempPct)}%</div>
              <div className="text-orange-300">
                Spill {Math.round(ride.coffeeSpillPct ?? 0)}%
              </div>
            </div>
          </div>
        )}

        {ride.seizeWarning && !seizeUrgent && (
          <div className="pointer-events-none absolute top-11 right-2 z-20 max-w-[calc(100%-1rem)] rounded-[2px] border border-orange-400 bg-orange-500 px-2 py-1 font-mono text-[10px] font-bold uppercase text-[#0D0C0A] md:hidden">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 shrink-0" />
              HOT — PULL CLUTCH!
            </span>
          </div>
        )}

        {/* Desktop Diegetic Bottom-Left Stamina & Bowl Overlay */}
        {!ride.pedalingHome && !showRoadsideBar && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden items-center gap-2 rounded-[2px] border border-cream/15 bg-[#0D0C0A]/80 px-2.5 py-1.5 backdrop-blur-sm md:flex">
            <div className="w-24">
              <div className="flex justify-between font-mono text-[9px] font-bold uppercase text-ink-muted-dark">
                <span>Stamina</span>
                <span className="text-emerald-300 tabular-nums">
                  {Math.round(ride.stamina)}%
                </span>
              </div>
              <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-[1px] bg-cream/15">
                <div
                  className="h-full bg-emerald-400"
                  style={{
                    width: `${Math.min(100, Math.max(0, ride.stamina))}%`,
                  }}
                />
              </div>
            </div>
            {ride.hasStethoscope && (
              <div className="w-24 border-l border-cream/15 pl-2">
                <div className="flex justify-between font-mono text-[9px] font-bold uppercase text-ink-muted-dark">
                  <span className="inline-flex items-center gap-1">
                    <Fuel className="h-2.5 w-2.5 text-cyan-400" />
                    Bowl
                  </span>
                  <span className="text-cyan-300 tabular-nums">
                    {Math.round(ride.fuelBowlPct)}%
                  </span>
                </div>
                <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-[1px] bg-cream/15">
                  <div
                    className={`h-full ${
                      ride.fuelBowlPct < 25 ? "bg-red-500" : "bg-cyan-400"
                    }`}
                    style={{
                      width: `${Math.min(100, Math.max(0, ride.fuelBowlPct))}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Live Contextual Rider-Coach Pill */}
        {coachTip && (
          <div className="pointer-events-none absolute inset-x-0 top-2.5 z-20 flex justify-center px-3 md:top-3">
            <div
              className={`rounded-[2px] border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] shadow-md backdrop-blur-sm md:text-[11px] ${
                coachTip.tone === "amber"
                  ? "animate-pulse border-amber bg-[#0D0C0A]/90 text-amber"
                  : coachTip.tone === "emerald"
                    ? "border-emerald-400/70 bg-[#0D0C0A]/85 text-emerald-300"
                    : "border-cyan-400/70 bg-[#0D0C0A]/85 text-cyan-200"
              }`}
            >
              {coachTip.text}
            </div>
          </div>
        )}

        {/* Comic-book Sound & Symptom Captions */}
        <CaptionLayer captions={ride.captions} />

        {/* Start-of-Ride 3.5s Swerve Control Hint */}
        {swerveHintVisible &&
          !seizeUrgent &&
          !ride.pedalingHome &&
          !showRoadsideBar && (
            <div className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex justify-center px-2 md:bottom-3 md:px-3">
              <div className="rounded-[2px] border border-amber/70 bg-[#0D0C0A]/90 px-2.5 py-1 text-center font-mono text-[10px] font-bold uppercase tracking-wide text-amber backdrop-blur-sm md:hidden">
                SWERVE PAD OR TAP/SWIPE ROAD TO DODGE POTHOLES
              </div>
              <div className="hidden rounded-[2px] border border-amber/70 bg-[#0D0C0A]/90 px-3 py-1.5 text-center font-mono text-[11px] font-bold uppercase tracking-wide text-amber backdrop-blur-sm md:block">
                A/D OR ←/→ SWERVE POTHOLES · W GAS · S BRAKE · Q CLUTCH · HOLD K
                @ WOT = PLUG CHOP
              </div>
            </div>
          )}

        {/* URGENT SEIZE CLUTCH-SAVE ALERT */}
        {seizeUrgent && (
          <div className="absolute inset-x-2 top-1/2 z-30 -translate-y-1/2 rounded-[2px] border-2 border-red-400 bg-red-950/95 p-3 text-center text-cream shadow-[0_12px_36px_rgba(0,0,0,0.85)] sm:inset-x-auto sm:left-1/2 sm:w-full sm:max-w-lg sm:-translate-x-1/2 md:p-4">
            <div className="flex items-center justify-center gap-2 font-display text-xl font-extrabold uppercase tracking-wider text-red-200 sm:text-2xl">
              <OctagonAlert className="h-5 w-5 animate-bounce text-amber sm:h-6 sm:w-6" />
              <span>ENGINE SEIZING — PULL CLUTCH NOW!</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-[1px] bg-black">
              <div
                className="h-full bg-amber"
                style={{ width: `${seizePct}%` }}
              />
            </div>
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => handleHoldPointerDown("clutch", e)}
              onPointerUp={(e) => handleHoldPointerRelease("clutch", e)}
              onPointerLeave={(e) => handleHoldPointerRelease("clutch", e)}
              onPointerCancel={(e) => handleHoldPointerRelease("clutch", e)}
              onLostPointerCapture={() => setHoldButton("clutch", false)}
              className="mt-3 min-h-[48px] w-full touch-none rounded-[2px] border-2 border-amber bg-amber px-4 py-2 font-mono text-sm font-bold uppercase tracking-wider text-[#0D0C0A] active:translate-y-0.5"
            >
              HOLD CLUTCH [Q] — SAVE THE TOP END
            </button>
          </div>
        )}

        {/* Pedaling Home Active Banner */}
        {ride.pedalingHome && (
          <div className="absolute inset-x-2 bottom-2 z-20 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-amber bg-[#1A150B]/95 px-3 py-2 text-cream backdrop-blur-sm md:inset-x-3 md:bottom-3">
            <div>
              <div className="font-mono text-xs font-bold uppercase text-amber md:text-sm">
                PEDALING HOME — TAP PEDAL [P] IN RHYTHM
              </div>
              <div className="font-mono text-[11px] text-cream/80">
                {Math.max(0, Math.round(ride.pedalHomeRemainingM))}m left ·
                Stamina {Math.round(ride.stamina)}%
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                handlePedalPulse();
              }}
              className="min-h-[40px] rounded-[2px] border border-amber bg-amber px-4 py-1.5 font-mono text-xs font-bold uppercase text-[#0D0C0A] active:scale-95"
            >
              PEDAL!
            </button>
          </div>
        )}

        {/* Roadside / Stalled Action Bar */}
        {showRoadsideBar && (
          <div className="absolute inset-x-2 bottom-2 z-20 rounded-[2px] border border-amber/70 bg-[#141210]/95 p-3 text-cream backdrop-blur-sm md:inset-x-3 md:bottom-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wide text-amber sm:text-xs">
                {describeStallReason(ride.stallReason, ride.seizedHard)}
              </p>
              <span className="font-mono text-[11px] text-ink-muted-dark">
                Cash: ${save.cash}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 md:gap-2">
              {!ride.seizedHard && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleKickstart();
                  }}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border border-amber bg-amber px-2.5 py-2 font-mono text-xs font-bold uppercase text-[#0D0C0A] hover:bg-amber-bright"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span>Kick [R]</span>
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleStartPedalingHome();
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border border-cyan-400/70 bg-cyan-950/60 px-2.5 py-2 font-mono text-xs font-bold uppercase text-cyan-200 hover:bg-cyan-400 hover:text-[#0D0C0A]"
              >
                <Zap className="h-3.5 w-3.5 shrink-0" />
                <span>Pedal Home</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  callTowTruck();
                }}
                disabled={!canAffordTow}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border px-2.5 py-2 font-mono text-xs font-bold uppercase ${
                  canAffordTow
                    ? "border-orange-400/70 bg-orange-950/60 text-orange-200 hover:bg-orange-400 hover:text-[#0D0C0A]"
                    : "cursor-not-allowed border-cream/10 bg-[#0A0908] text-ink-muted-dark/50"
                }`}
              >
                <Truck className="h-3.5 w-3.5 shrink-0" />
                <span>Tow (${TOW_COST})</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  abortRideToGarage();
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border border-cream/25 bg-[#1B1916] px-2.5 py-2 font-mono text-xs font-bold uppercase text-cream hover:border-amber hover:text-amber"
              >
                <Wrench className="h-3.5 w-3.5 shrink-0" />
                <span>Garage</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Secondary Utility Strip */}
      <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto rounded-[2px] bg-[#141210] px-1 py-1 md:hidden">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            handleToggleThrottleLock();
          }}
          aria-pressed={touchState.throttleLocked}
          className={`min-h-[36px] shrink-0 touch-none rounded-[2px] border px-2.5 font-mono text-[10px] font-bold uppercase ${
            touchState.throttleLocked
              ? "border-amber bg-amber text-[#0D0C0A]"
              : "border-cream/15 bg-[#0A0908] text-cream/85"
          }`}
        >
          {touchState.throttleLocked ? "WOT: ON" : "WOT Lock"}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            handleToggleTuck();
          }}
          aria-pressed={touchState.tuck || ride.tuck}
          className={`min-h-[36px] shrink-0 touch-none rounded-[2px] border px-2.5 font-mono text-[10px] font-bold uppercase ${
            touchState.tuck || ride.tuck
              ? "border-emerald-400 bg-emerald-400 text-[#0D0C0A]"
              : "border-cream/15 bg-[#0A0908] text-cream/85"
          }`}
        >
          Tuck {touchState.tuck || ride.tuck ? "ON" : "OFF"}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            handleToggleChoke();
          }}
          aria-pressed={ride.choke}
          className={`min-h-[36px] shrink-0 touch-none rounded-[2px] border px-2.5 font-mono text-[10px] font-bold uppercase ${
            ride.choke
              ? "border-cyan-400 bg-cyan-400 text-[#0D0C0A]"
              : "border-cream/15 bg-[#0A0908] text-cream/85"
          }`}
        >
          Choke {ride.choke ? "ON" : "OFF"}
        </button>

        <button
          type="button"
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => handleHoldPointerDown("killSwitch", e)}
          onPointerUp={(e) => handleHoldPointerRelease("killSwitch", e)}
          onPointerLeave={(e) => handleHoldPointerRelease("killSwitch", e)}
          onPointerCancel={(e) => handleHoldPointerRelease("killSwitch", e)}
          onLostPointerCapture={() => setHoldButton("killSwitch", false)}
          className={`min-h-[36px] shrink-0 touch-none rounded-[2px] border px-2.5 font-mono text-[10px] font-bold uppercase ${
            touchState.killSwitch
              ? "border-red-400 bg-red-600 text-white"
              : "border-cream/15 bg-[#0A0908] text-cream/85"
          }`}
        >
          Plug Chop
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            handleKickstart();
          }}
          disabled={ride.seizedHard}
          className={`min-h-[36px] shrink-0 touch-none rounded-[2px] border px-2.5 font-mono text-[10px] font-bold uppercase ${
            ride.seizedHard
              ? "border-cream/10 bg-[#0A0908] text-ink-muted-dark/40"
              : ride.stalled
                ? "animate-pulse border-amber bg-amber text-[#0D0C0A]"
                : "border-cream/15 bg-[#0A0908] text-amber"
          }`}
        >
          Kick
        </button>

        {ride.hasStethoscope && (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleToggleListen();
            }}
            aria-pressed={ride.listenMode}
            className={`inline-flex min-h-[36px] shrink-0 touch-none items-center gap-1 rounded-[2px] border px-2.5 font-mono text-[10px] font-bold uppercase ${
              ride.listenMode
                ? "border-cyan-400 bg-cyan-400 text-[#0D0C0A]"
                : "border-cream/15 bg-[#0A0908] text-cream/85"
            }`}
          >
            <Ear className="h-3 w-3" />
            Listen
          </button>
        )}
      </div>

      {/* Mobile Dark Tactile Dual-Thumb Gamepad */}
      <div className="flex shrink-0 items-stretch gap-1.5 rounded-[2px] border border-cream/15 bg-[#141210] p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] md:hidden">
        <button
          type="button"
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => handleHoldPointerDown("brake", e)}
          onPointerUp={(e) => handleHoldPointerRelease("brake", e)}
          onPointerLeave={(e) => handleHoldPointerRelease("brake", e)}
          onPointerCancel={(e) => handleHoldPointerRelease("brake", e)}
          onLostPointerCapture={() => setHoldButton("brake", false)}
          className={`flex min-h-[60px] flex-[1.05] touch-none flex-col items-center justify-center rounded-[2px] border px-1.5 py-2 font-mono text-[11px] font-bold uppercase ${
            touchState.brake || ride.brake
              ? "border-red-400 bg-red-600 text-white"
              : "border-cream/20 bg-[#1B1916] text-cream"
          }`}
        >
          <span>BRAKE</span>
        </button>

        <button
          type="button"
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            handleSwerve();
          }}
          aria-label={`Swerve lane (currently ${currentLaneLabel})`}
          className={`flex min-h-[60px] flex-[1.2] touch-none flex-col items-center justify-center rounded-[2px] border px-1.5 py-2 font-mono text-[11px] font-bold uppercase active:translate-y-0.5 ${
            potholeThreat
              ? "animate-pulse border-amber bg-amber text-[#0D0C0A]"
              : "border-cyan-500/60 bg-cyan-950/60 text-cyan-200"
          }`}
        >
          <span className="inline-flex items-center gap-1 leading-none">
            <ArrowUpDown className="h-3.5 w-3.5 shrink-0" />
            <span>SWERVE</span>
          </span>
          <span className="mt-1 rounded-[1px] bg-black/70 px-1.5 py-0.5 text-[9px] font-bold leading-none text-amber">
            {currentLaneLabel}
          </span>
        </button>

        <button
          type="button"
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => handleHoldPointerDown("clutch", e)}
          onPointerUp={(e) => handleHoldPointerRelease("clutch", e)}
          onPointerLeave={(e) => handleHoldPointerRelease("clutch", e)}
          onPointerCancel={(e) => handleHoldPointerRelease("clutch", e)}
          onLostPointerCapture={() => setHoldButton("clutch", false)}
          className={`flex min-h-[60px] flex-1 touch-none flex-col items-center justify-center rounded-[2px] border px-1.5 py-2 font-mono text-[11px] font-bold uppercase ${
            touchState.clutch || ride.clutchPulled
              ? "border-orange-400 bg-orange-500 text-[#0D0C0A]"
              : seizeUrgent || ride.seizeWarning
                ? "animate-pulse border-red-400 bg-red-600 text-white"
                : "border-cream/20 bg-[#1B1916] text-cream"
          }`}
        >
          <span>CLUTCH</span>
          {(seizeUrgent || ride.seizeWarning) && (
            <span className="text-[9px] leading-none">SAVE!</span>
          )}
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            handlePedalPulse();
          }}
          className={`flex min-h-[60px] flex-[0.95] touch-none flex-col items-center justify-center rounded-[2px] border px-1 py-2 font-mono text-[11px] font-bold uppercase active:translate-y-0.5 ${
            ride.pedalingHome || ride.gradePct >= 6
              ? "border-cyan-400 bg-cyan-400 text-[#0D0C0A]"
              : "border-cream/20 bg-[#1B1916] text-cyan-300"
          }`}
        >
          <span>PEDAL</span>
          <span className="text-[9px] opacity-80 tabular-nums">
            {Math.round(ride.stamina)}%
          </span>
        </button>

        <button
          type="button"
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => handleHoldPointerDown("throttle", e)}
          onPointerUp={(e) => handleHoldPointerRelease("throttle", e)}
          onPointerLeave={(e) => handleHoldPointerRelease("throttle", e)}
          onPointerCancel={(e) => handleHoldPointerRelease("throttle", e)}
          onLostPointerCapture={() => setHoldButton("throttle", false)}
          className={`relative flex min-h-[60px] flex-[1.45] touch-none flex-col items-center justify-center overflow-hidden rounded-[2px] border-2 px-1.5 py-2 font-mono text-xs font-bold uppercase ${
            touchState.throttle || touchState.throttleLocked || ride.throttle > 0.1
              ? "border-emerald-400 bg-emerald-500 text-[#0D0C0A]"
              : "border-amber bg-amber text-[#0D0C0A]"
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 bg-black/15 transition-all duration-75"
            style={{ width: `${Math.round(ride.throttle * 100)}%` }}
          />
          <span className="relative z-10 leading-none">
            {touchState.throttleLocked ? "WOT LOCK" : "GAS"}
          </span>
          <span className="relative z-10 mt-0.5 text-[10px] opacity-90 tabular-nums">
            {Math.round(ride.throttle * 100)}%
          </span>
        </button>
      </div>

      {/* Desktop Slim Dark Tactile Control Bar */}
      <div className="hidden shrink-0 flex-wrap items-center justify-between gap-2 rounded-[2px] border border-cream/15 bg-[#141210] px-2.5 py-2 md:flex">
        {/* Left: Brake, Swerve, Clutch, Kick */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => handleHoldPointerDown("brake", e)}
            onPointerUp={(e) => handleHoldPointerRelease("brake", e)}
            onPointerLeave={(e) => handleHoldPointerRelease("brake", e)}
            onPointerCancel={(e) => handleHoldPointerRelease("brake", e)}
            onLostPointerCapture={() => setHoldButton("brake", false)}
            className={`touch-none rounded-[2px] border px-3 py-2 font-mono text-xs font-bold uppercase transition-colors ${
              touchState.brake || ride.brake
                ? "border-red-400 bg-red-600 text-white"
                : "border-cream/20 bg-[#1B1916] text-cream hover:border-cream/40"
            }`}
          >
            Brake [S]
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleSwerve();
            }}
            aria-label={`Swerve lane [A/D] (currently ${currentLaneLabel})`}
            className={`inline-flex touch-none items-center gap-1.5 rounded-[2px] border px-3 py-2 font-mono text-xs font-bold uppercase transition-colors ${
              potholeThreat
                ? "animate-pulse border-amber bg-amber text-[#0D0C0A]"
                : "border-cyan-500/50 bg-cyan-950/50 text-cyan-200 hover:border-cyan-400"
            }`}
          >
            <ArrowUpDown className="h-3.5 w-3.5 shrink-0" />
            <span>Swerve [A/D]</span>
            <span className="rounded-[1px] bg-black/60 px-1 py-0.5 text-[10px] text-amber">
              {currentLaneLabel}
            </span>
          </button>

          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => handleHoldPointerDown("clutch", e)}
            onPointerUp={(e) => handleHoldPointerRelease("clutch", e)}
            onPointerLeave={(e) => handleHoldPointerRelease("clutch", e)}
            onPointerCancel={(e) => handleHoldPointerRelease("clutch", e)}
            onLostPointerCapture={() => setHoldButton("clutch", false)}
            className={`touch-none rounded-[2px] border px-3 py-2 font-mono text-xs font-bold uppercase transition-colors ${
              touchState.clutch || ride.clutchPulled
                ? "border-orange-400 bg-orange-500 text-[#0D0C0A]"
                : seizeUrgent
                  ? "animate-pulse border-red-400 bg-red-600 text-white"
                  : "border-cream/20 bg-[#1B1916] text-cream hover:border-cream/40"
            }`}
          >
            Clutch [Q]
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleKickstart();
            }}
            disabled={ride.seizedHard}
            className={`touch-none rounded-[2px] border px-3 py-2 font-mono text-xs font-bold uppercase transition-colors ${
              ride.seizedHard
                ? "cursor-not-allowed border-cream/10 bg-[#0A0908] text-ink-muted-dark/40"
                : "border-amber/40 bg-[#0A0908] text-amber hover:border-amber"
            }`}
          >
            Kick [R]
          </button>
        </div>

        {/* Center: Carb / Ignition Switches */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleToggleChoke();
            }}
            className={`rounded-[2px] border px-2.5 py-2 font-mono text-[11px] font-bold uppercase transition-colors ${
              ride.choke
                ? "border-cyan-400 bg-cyan-400 text-[#0D0C0A]"
                : "border-cream/15 bg-[#0A0908] text-cream/80 hover:border-cyan-400/60"
            }`}
          >
            Choke [C]: {ride.choke ? "ON" : "OFF"}
          </button>

          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => handleHoldPointerDown("killSwitch", e)}
            onPointerUp={(e) => handleHoldPointerRelease("killSwitch", e)}
            onPointerLeave={(e) => handleHoldPointerRelease("killSwitch", e)}
            onPointerCancel={(e) => handleHoldPointerRelease("killSwitch", e)}
            onLostPointerCapture={() => setHoldButton("killSwitch", false)}
            className={`touch-none rounded-[2px] border px-2.5 py-2 font-mono text-[11px] font-bold uppercase transition-colors ${
              touchState.killSwitch
                ? "border-red-400 bg-red-600 text-white"
                : "border-cream/15 bg-[#0A0908] text-cream/80 hover:border-red-400/60"
            }`}
          >
            Plug Chop [K]
          </button>
        </div>

        {/* Right: Pedal, Tuck, Throttle */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handlePedalPulse();
            }}
            className="touch-none rounded-[2px] border border-cyan-500/50 bg-cyan-950/50 px-3 py-2 font-mono text-xs font-bold uppercase text-cyan-200 hover:border-cyan-400 active:translate-y-0.5"
          >
            Pedal [P]
          </button>

          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => handleHoldPointerDown("tuck", e)}
            onPointerUp={(e) => handleHoldPointerRelease("tuck", e)}
            onPointerLeave={(e) => handleHoldPointerRelease("tuck", e)}
            onPointerCancel={(e) => handleHoldPointerRelease("tuck", e)}
            onLostPointerCapture={() => setHoldButton("tuck", false)}
            className={`touch-none rounded-[2px] border px-3 py-2 font-mono text-xs font-bold uppercase transition-colors ${
              touchState.tuck || ride.tuck
                ? "border-emerald-400 bg-emerald-400 text-[#0D0C0A]"
                : "border-cream/20 bg-[#1B1916] text-cream hover:border-cream/40"
            }`}
          >
            Tuck [Space]
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleToggleThrottleLock();
            }}
            aria-pressed={touchState.throttleLocked}
            title="Toggle WOT Cruise Lock [E]"
            className={`rounded-[2px] border px-2.5 py-2 font-mono text-[11px] font-bold uppercase transition-colors ${
              touchState.throttleLocked
                ? "border-amber bg-amber text-[#0D0C0A]"
                : "border-cream/20 bg-[#0A0908] text-cream/85 hover:border-amber hover:text-amber"
            }`}
          >
            {touchState.throttleLocked ? "WOT: ON [E]" : "WOT Lock [E]"}
          </button>

          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => handleHoldPointerDown("throttle", e)}
            onPointerUp={(e) => handleHoldPointerRelease("throttle", e)}
            onPointerLeave={(e) => handleHoldPointerRelease("throttle", e)}
            onPointerCancel={(e) => handleHoldPointerRelease("throttle", e)}
            onLostPointerCapture={() => setHoldButton("throttle", false)}
            className={`min-w-[132px] touch-none rounded-[2px] border-2 px-4 py-2 font-mono text-xs font-bold uppercase transition-colors ${
              touchState.throttle || touchState.throttleLocked || ride.throttle > 0.1
                ? "border-emerald-400 bg-emerald-500 text-[#0D0C0A]"
                : "border-amber bg-amber text-[#0D0C0A] hover:bg-amber-bright"
            }`}
          >
            {touchState.throttleLocked ? "WOT LOCK" : "Gas [W]"} {Math.round(ride.throttle * 100)}%
          </button>
        </div>
      </div>
    </div>
  );
}
