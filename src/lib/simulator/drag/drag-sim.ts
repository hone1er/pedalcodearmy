// Real-physics 400m (1/4-mile) Head-to-Head Street Drag Race simulation.
// Both the player's garage moped and the rival's moped run through `stepEngine`.

import { mulberry32, type Rng } from "../core/rng";
import type { OwnedBike, RideTelemetrySnapshot, SimEvent } from "../contract";
import {
  type BikeProfile,
  type EngineState,
  SEIZE_CLUTCH_WINDOW_MS,
  attemptKickstart,
  buildBikeProfile,
  createEngineState,
  stepEngine,
} from "../engine/engine-sim";
import { MPS_TO_MPH } from "../ride/ride-sim";
import { type DragRivalSpec, buildRivalBike } from "./rivals";

export const DRAG_STRIP_LENGTH_M = 400; // Classic 1/4 mile
export const SIXTY_FOOT_M = 18.288;

export type DragPhase = "staging" | "racing" | "finished";
export type DragOutcome = "win" | "loss" | "foul" | "seized" | "stalled";

export interface DragInput {
  throttle: number; // 0..1
  tuck: boolean;
  clutch: boolean;
  pedalPulse: boolean;
  kickstartPulse: boolean;
}

export const NEUTRAL_DRAG_INPUT: DragInput = {
  throttle: 0,
  tuck: false,
  clutch: false,
  pedalPulse: false,
  kickstartPulse: false,
};

export interface DragResultSummary {
  rivalId: string;
  rivalName: string;
  rivalBikeNickname: string;
  outcome: DragOutcome;
  playerEtSec: number | null;
  rivalEtSec: number | null;
  reactionSec: number | null;
  sixtyFootSec: number | null;
  playerTrapMph: number;
  rivalTrapMph: number;
  marginMeters: number;
  wagerCash: number;
  cashDelta: number;
  repEarned: number;
  perfectLaunch: boolean;
  notes: string[];
}

export interface DragState {
  phase: DragPhase;
  outcome: DragOutcome | null;
  rival: DragRivalSpec;
  playerBike: OwnedBike;
  rivalBike: OwnedBike;
  playerProfile: BikeProfile;
  rivalProfile: BikeProfile;
  playerEngine: EngineState;
  rivalEngine: EngineState;
  rng: Rng;

  /** Christmas tree staging clock (0..2.4s: 0.6s amber 1, 1.2s amber 2, 1.8s amber 3, 2.4s GREEN) */
  treeClockSec: number;
  /** 0 = pre-stage, 1..3 = ambers, 4 = GREEN, -1 = RED FOUL */
  treeStage: -1 | 0 | 1 | 2 | 3 | 4;
  greenAtSec: number;
  raceClockSec: number;

  playerX: number;
  playerSpeedMps: number;
  playerTrapMph: number;
  playerLaunched: boolean;
  playerReactionSec: number | null;
  playerSixtyFootSec: number | null;
  playerFinishSec: number | null;
  perfectLaunch: boolean;
  clutchDumpLaunch: boolean;
  playerLaunchWheelieSec: number;
  cameraShakeSec: number;
  stagingRevZone: "low" | "sweet" | "hot";
  playerTuck: boolean;
  playerPedalPulseSec: number;
  playerStamina: number;

  rivalX: number;
  rivalSpeedMps: number;
  rivalTrapMph: number;
  rivalFinishSec: number | null;

  hasTach: boolean;
  hasChtGauge: boolean;
  bannerText: string | null;
  bannerTone: "gold" | "green" | "red" | "cyan";
  bannerTtlSec: number;
  notes: string[];
  finished: boolean;
}

const AIR_DENSITY = 1.22;
const GRAVITY = 9.81;
const GREEN_TIME_SEC = 2.4;

export function createDragState(
  playerBike: OwnedBike,
  rival: DragRivalSpec,
  opts: { hasTach: boolean; hasChtGauge: boolean; seed: number },
): DragState {
  const rng = mulberry32(opts.seed);
  const pBike = structuredClone(playerBike);
  const rBike = buildRivalBike(rival);
  const pProfile = buildBikeProfile(pBike);
  const rProfile = buildBikeProfile(rBike);
  const pEngine = createEngineState(pProfile);
  const rEngine = createEngineState(rProfile);

  // Warmed up at the staging line; try starting both bikes cleanly
  pEngine.chtC = 78;
  rEngine.chtC = 82;
  const dummyEvents: SimEvent[] = [];
  attemptKickstart(pEngine, pProfile, pBike.tuning, false, rng, dummyEvents, false);
  if (!pEngine.running && !pProfile.effects.killSwitchOn) {
    // Give one more staging kick so a slightly grumpy bike can still stage
    attemptKickstart(pEngine, pProfile, pBike.tuning, false, rng, dummyEvents, false);
  }
  rEngine.running = true;
  rEngine.rpm = rProfile.idleRpm + 400;

  return {
    phase: "staging",
    outcome: null,
    rival,
    playerBike: pBike,
    rivalBike: rBike,
    playerProfile: pProfile,
    rivalProfile: rProfile,
    playerEngine: pEngine,
    rivalEngine: rEngine,
    rng,

    treeClockSec: 0,
    treeStage: 0,
    greenAtSec: GREEN_TIME_SEC,
    raceClockSec: 0,

    playerX: 0,
    playerSpeedMps: 0,
    playerTrapMph: 0,
    playerLaunched: false,
    playerReactionSec: null,
    playerSixtyFootSec: null,
    playerFinishSec: null,
    perfectLaunch: false,
    clutchDumpLaunch: false,
    playerLaunchWheelieSec: 0,
    cameraShakeSec: 0,
    stagingRevZone: "low",
    playerTuck: false,
    playerPedalPulseSec: 0,
    playerStamina: 100,

    rivalX: 0,
    rivalSpeedMps: 0,
    rivalTrapMph: 0,
    rivalFinishSec: null,

    hasTach: opts.hasTach,
    hasChtGauge: opts.hasChtGauge,
    bannerText: "WAIT FOR GREEN — OR HOLD [Q] CLUTCH + [SPACE] TO REV",
    bannerTone: "gold",
    bannerTtlSec: 2.2,
    notes: [],
    finished: false,
  };
}

function setBanner(
  s: DragState,
  text: string,
  tone: DragState["bannerTone"],
  ttlSec = 1.6,
): void {
  s.bannerText = text;
  s.bannerTone = tone;
  s.bannerTtlSec = ttlSec;
}

export function stepDragRace(
  s: DragState,
  input: DragInput,
  dt: number,
): { events: SimEvent[]; treeTick?: "amber" | "green" | "foul" } {
  const events: SimEvent[] = [];
  let treeTick: "amber" | "green" | "foul" | undefined;
  if (s.finished) return { events };

  if (s.bannerTtlSec > 0) {
    s.bannerTtlSec = Math.max(0, s.bannerTtlSec - dt);
    if (s.bannerTtlSec === 0) s.bannerText = null;
  }

  s.playerLaunchWheelieSec = Math.max(0, s.playerLaunchWheelieSec - dt);
  s.cameraShakeSec = Math.max(0, s.cameraShakeSec - dt);

  s.playerTuck = input.tuck;
  s.playerPedalPulseSec = Math.max(0, s.playerPedalPulseSec - dt);
  if (input.pedalPulse && s.phase === "racing" && s.playerStamina >= 12) {
    s.playerPedalPulseSec = 0.24;
    s.playerStamina = Math.max(0, s.playerStamina - 16);
    if (s.playerSpeedMps < 10) {
      s.playerLaunchWheelieSec = Math.max(s.playerLaunchWheelieSec, 0.16);
    }
  } else {
    s.playerStamina = Math.min(100, s.playerStamina + dt * 14);
  }

  // ── STAGING PHASE (Christmas Tree) ──
  if (s.phase === "staging") {
    s.treeClockSec += dt;
    const prevStage = s.treeStage;

    if (s.treeClockSec >= GREEN_TIME_SEC) {
      s.treeStage = 4;
      s.phase = "racing";
      treeTick = "green";
      setBanner(s, "GO! SEND IT!", "green", 1.1);
    } else if (s.treeClockSec >= 1.8) {
      s.treeStage = 3;
    } else if (s.treeClockSec >= 1.2) {
      s.treeStage = 2;
    } else if (s.treeClockSec >= 0.6) {
      s.treeStage = 1;
    }
    if (s.treeStage > prevStage && s.treeStage >= 1 && s.treeStage <= 3) {
      treeTick = "amber";
    }

    // Early warning on Amber 1 if throttling without clutch
    if (
      s.phase === "staging" &&
      s.treeStage === 1 &&
      input.throttle >= 0.9 &&
      !input.clutch &&
      s.playerEngine.running
    ) {
      setBanner(s, "HOLD [Q] CLUTCH TO REV — OR EASE GAS UNTIL GREEN!", "gold", 0.9);
    }

    // Rev on the brake/clutch while staged — launching full WOT before GREEN (without clutch) red-lights!
    if (
      s.phase === "staging" &&
      s.treeStage >= 2 &&
      input.throttle >= 0.9 &&
      !input.clutch &&
      s.playerEngine.running &&
      s.treeClockSec < GREEN_TIME_SEC - 0.08
    ) {
      s.treeStage = -1;
      s.phase = "finished";
      s.outcome = "foul";
      s.finished = true;
      s.cameraShakeSec = 0.35;
      treeTick = "foul";
      setBanner(s, "RED LIGHT FOUL! JUMPED THE TREE!", "red", 4);
      s.notes.push("Jumped the Christmas tree before green — instant red-light foul.");
      return { events, treeTick };
    }

    // Step both engines idling / staging revs on the line (clutch held lets player rev into sweet spot)
    stepEngine(
      s.playerEngine,
      s.playerProfile,
      s.playerBike.tuning,
      {
        throttle: input.clutch ? input.throttle * 0.92 : input.throttle * 0.55,
        choke: false,
        clutch: true,
        killSwitch: false,
        kickstart: input.kickstartPulse,
      },
      { speedMps: 0 },
      dt,
      s.rng,
      events,
    );
    const revFrac = s.playerEngine.rpm / Math.max(1, s.playerProfile.maxRpm);
    s.stagingRevZone = revFrac >= 0.78 ? "hot" : revFrac >= 0.48 ? "sweet" : "low";

    stepEngine(
      s.rivalEngine,
      s.rivalProfile,
      s.rivalBike.tuning,
      { throttle: 0.32, choke: false, clutch: true, killSwitch: false, kickstart: false },
      { speedMps: 0 },
      dt,
      s.rng,
      [],
    );
    return { events, treeTick };
  }

  // ── RACING PHASE ──
  s.raceClockSec += dt;

  // Detect player launch reaction time
  if (!s.playerLaunched && input.throttle > 0.35 && !input.clutch) {
    s.playerLaunched = true;
    s.playerReactionSec = Math.round(s.raceClockSec * 1000) / 1000;
    if (s.playerReactionSec <= 0.22 && s.playerEngine.running) {
      s.perfectLaunch = true;
      if (s.stagingRevZone === "sweet") {
        s.clutchDumpLaunch = true;
        s.playerSpeedMps = Math.max(s.playerSpeedMps, 5.4);
        s.playerLaunchWheelieSec = 0.65;
        s.cameraShakeSec = 0.25;
        setBanner(s, `CLUTCH-DUMP HOLESHOT! ${s.playerReactionSec.toFixed(2)}s!`, "gold", 1.7);
        s.notes.push(`Dumped the clutch in the powerband (${s.playerReactionSec.toFixed(2)}s R/T)!`);
      } else {
        s.playerSpeedMps = Math.max(s.playerSpeedMps, 4.6);
        s.playerLaunchWheelieSec = 0.42;
        s.cameraShakeSec = 0.16;
        setBanner(s, `HOLESHOT! ${s.playerReactionSec.toFixed(2)}s REACTION!`, "gold", 1.5);
        s.notes.push(`Nailed a ${s.playerReactionSec.toFixed(2)}s holeshot off the green light!`);
      }
    } else if (s.stagingRevZone === "sweet" && s.playerEngine.running) {
      s.clutchDumpLaunch = true;
      s.playerSpeedMps = Math.max(s.playerSpeedMps, 3.2);
      s.playerLaunchWheelieSec = 0.26;
      s.cameraShakeSec = 0.12;
      setBanner(s, "CLEAN CLUTCH DUMP!", "cyan", 1.2);
    }
  }

  // Step Player Engine
  stepEngine(
    s.playerEngine,
    s.playerProfile,
    s.playerBike.tuning,
    {
      throttle: input.throttle,
      choke: false,
      clutch: input.clutch,
      killSwitch: false,
      kickstart: input.kickstartPulse,
    },
    { speedMps: s.playerSpeedMps },
    dt,
    s.rng,
    events,
  );

  for (const ev of events) {
    if (ev.type === "seize-crash") {
      s.phase = "finished";
      s.outcome = "seized";
      s.finished = true;
      s.notes.push("Top end seized mid-strip! Check jetting and premix oil.");
      setBanner(s, "PISTON SEIZED!", "red", 4);
      return { events };
    }
    if (ev.type === "seize-saved") {
      s.notes.push("Pulled the clutch in time to save the piston!");
      setBanner(s, "CLUTCH SAVE!", "cyan", 1.5);
    }
  }

  // Player longitudinal motion
  const pm = s.playerProfile.massKg;
  const pCdA = s.playerProfile.cdA * (input.tuck ? 0.78 : 1.0);
  const pDrag = 0.5 * AIR_DENSITY * pCdA * s.playerSpeedMps * s.playerSpeedMps;
  const pRoll = s.playerSpeedMps > 0.05 ? s.playerProfile.crr * pm * GRAVITY : 0;
  const lpaForce = s.playerPedalPulseSec > 0 && s.playerSpeedMps < 11 ? 135 : 0;
  const pNet = s.playerEngine.driveForceN + lpaForce - pDrag - pRoll;
  s.playerSpeedMps = Math.max(0, s.playerSpeedMps + (pNet / pm) * dt);
  s.playerX += s.playerSpeedMps * dt;
  s.playerTrapMph = Math.max(s.playerTrapMph, s.playerSpeedMps * MPS_TO_MPH);

  if (s.playerSixtyFootSec === null && s.playerX >= SIXTY_FOOT_M) {
    s.playerSixtyFootSec = Math.round(s.raceClockSec * 100) / 100;
  }

  // Step Rival Engine (launches after rival.reactionSec, tucks above 24 mph)
  const rivalActive = s.raceClockSec >= s.rival.reactionSec;
  stepEngine(
    s.rivalEngine,
    s.rivalProfile,
    s.rivalBike.tuning,
    {
      throttle: rivalActive ? 0.98 : 0.3,
      choke: false,
      clutch: !rivalActive,
      killSwitch: false,
      kickstart: false,
    },
    { speedMps: s.rivalSpeedMps },
    dt,
    s.rng,
    [],
  );
  const rm = s.rivalProfile.massKg;
  const rTuck = s.rivalSpeedMps * MPS_TO_MPH >= 24;
  const rCdA = s.rivalProfile.cdA * (rTuck ? 0.8 : 1.0);
  const rDrag = 0.5 * AIR_DENSITY * rCdA * s.rivalSpeedMps * s.rivalSpeedMps;
  const rRoll = s.rivalSpeedMps > 0.05 ? s.rivalProfile.crr * rm * GRAVITY : 0;
  const rNet = (rivalActive ? s.rivalEngine.driveForceN : 0) - rDrag - rRoll;
  s.rivalSpeedMps = Math.max(0, s.rivalSpeedMps + (rNet / rm) * dt);
  s.rivalX += s.rivalSpeedMps * dt;
  s.rivalTrapMph = Math.max(s.rivalTrapMph, s.rivalSpeedMps * MPS_TO_MPH);

  // Check finish line crossings
  if (s.playerFinishSec === null && s.playerX >= DRAG_STRIP_LENGTH_M) {
    s.playerFinishSec = Math.round(s.raceClockSec * 100) / 100;
  }
  if (s.rivalFinishSec === null && s.rivalX >= DRAG_STRIP_LENGTH_M) {
    s.rivalFinishSec = Math.round(s.raceClockSec * 100) / 100;
  }

  // End race once winner crosses (or after brief timeout if player stalled at line)
  if (s.playerFinishSec !== null || s.rivalFinishSec !== null) {
    const playerWon =
      s.playerFinishSec !== null &&
      (s.rivalFinishSec === null || s.playerFinishSec <= s.rivalFinishSec);
    s.phase = "finished";
    s.outcome = playerWon ? "win" : "loss";
    s.finished = true;
    setBanner(
      s,
      playerWon ? `VICTORY! ${s.playerTrapMph.toFixed(1)} MPH TRAP!` : `${s.rival.name.toUpperCase()} TOOK IT!`,
      playerWon ? "green" : "red",
      4,
    );
  } else if (s.raceClockSec > 8 && !s.playerEngine.running && s.playerSpeedMps < 0.5) {
    s.phase = "finished";
    s.outcome = "stalled";
    s.finished = true;
    s.notes.push("Stalled out on the strip — diagnose the issue back in the Garage.");
  }

  return { events, treeTick };
}

export function finalizeDragRace(s: DragState): DragResultSummary {
  const outcome: DragOutcome = s.outcome ?? "loss";
  const won = outcome === "win";
  const cashDelta = won ? s.rival.wagerCash : -s.rival.wagerCash;
  const repEarned = won ? s.rival.rewardRep : 0;
  const notes = [...s.notes];
  if (s.playerEngine.misfirePattern === "alternate") {
    notes.push("Four-stroked down the strip — felt rich under full load.");
  } else if (s.playerEngine.leanTone > 0.5) {
    notes.push("Sounded razor-thin and ran hot at top speed.");
  } else if (s.playerEngine.clutchSlip > 0.25) {
    notes.push("Clutch slipped hard off the line.");
  }

  return {
    rivalId: s.rival.id,
    rivalName: s.rival.name,
    rivalBikeNickname: s.rival.bikeNickname,
    outcome,
    playerEtSec: s.playerFinishSec,
    rivalEtSec: s.rivalFinishSec,
    reactionSec: s.playerReactionSec,
    sixtyFootSec: s.playerSixtyFootSec,
    playerTrapMph: Math.round(s.playerTrapMph * 10) / 10,
    rivalTrapMph: Math.round(s.rivalTrapMph * 10) / 10,
    marginMeters: Math.round((s.playerX - s.rivalX) * 10) / 10,
    wagerCash: s.rival.wagerCash,
    cashDelta,
    repEarned,
    perfectLaunch: s.perfectLaunch,
    notes,
  };
}

export function buildDragAudioTelemetry(
  s: DragState,
  input: DragInput,
): RideTelemetrySnapshot {
  const eng = s.playerEngine;
  const p = s.playerProfile;
  return {
    active: !s.finished,
    routeId: "midnight-tunnel",
    routeName: "510 Underground Drag Strip",
    timeOfDay: "night",
    bikeMake: s.playerBike.make,
    bikeColorHex: s.playerBike.colorHex,
    bikeAccentHex: s.playerBike.accentHex,
    exhaustVisual: p.exhaustVisual,
    cylinderVisual: p.cylinderVisual,
    distanceM: s.playerX,
    routeLengthM: DRAG_STRIP_LENGTH_M,
    speedMph: s.playerSpeedMps * MPS_TO_MPH,
    gradePct: 0,
    landmark: "Port of Oakland Strip",
    atStoplight: s.phase === "staging",
    stoplightRedSec: 0,
    throttle: s.phase === "finished" ? 0 : input.throttle,
    brake: false,
    tuck: input.tuck,
    choke: false,
    clutchPulled: s.phase === "staging" || input.clutch,
    pedaling: s.playerPedalPulseSec > 0,
    stamina: s.playerStamina,
    engineRunning: eng.running,
    rpm: eng.rpm,
    maxRpm: p.maxRpm,
    hasTach: s.hasTach,
    hasChtGauge: s.hasChtGauge,
    hasStethoscope: false,
    listenMode: false,
    chtC: eng.chtC,
    powerbandActive: eng.powerbandActive,
    fuelBowlPct: eng.fuelBowlPct,
    smoke: { density: eng.smokeDensity, tint: eng.smokeTint },
    misfirePattern: eng.misfirePattern,
    misfireRate: eng.misfireRate,
    leanTone: eng.leanTone,
    detonationPulse: eng.detonationPulse,
    clutchSlip: eng.clutchSlip,
    pistonKnock: eng.pistonKnock,
    compressionFeel: eng.compressionFeel,
    stalled: eng.stalled,
    stallReason: eng.stallReason,
    seizeWarning: eng.seizeWarning,
    seizeActive: eng.seizeActive,
    seizeClutchWindowMs: eng.seizeActive ? Math.max(0, eng.seizeWindowMs) : 0,
    seizedHard: eng.seizedHard,
    currentGear: eng.currentGear,
    gearShiftPulse: eng.gearShiftPulse,
    pedalingHome: false,
    pedalHomeRemainingM: 0,
    coffeeTempPct: null,
    coffeeSpillPct: null,
    elapsedSec: s.raceClockSec,
    captions: [],
  };
}

export { SEIZE_CLUTCH_WINDOW_MS };
