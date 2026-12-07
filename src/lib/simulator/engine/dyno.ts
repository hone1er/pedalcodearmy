// Real physics-driven chassis dyno sweep for Ran When Parked.
// Uses the exact same engine torque curve, mixture efficiency, spark, and
// compression model as the road sim — never reads or exposes hidden fault IDs.

import type { OwnedBike, RideTelemetrySnapshot } from "../contract";
import {
  FORCE_PER_NM,
  RPM_PER_MPS,
  buildBikeProfile,
  combustionEfficiency,
  effectiveSpark,
  steadyWotMixture,
  torqueShape,
} from "./engine-sim";

export interface DynoPoint {
  rpm: number;
  hp: number;
  torqueNm: number;
  bandFrac: number;
}

export interface DynoResult {
  bikeId: string;
  bikeNickname: string;
  mainJet: number;
  maxRpm: number;
  points: DynoPoint[];
  peakHp: number;
  peakHpRpm: number;
  peakTorqueNm: number;
  peakTorqueRpm: number;
  estTopSpeedMph: number;
  powerbandStartRpm: number;
  powerbandEndRpm: number;
  /** Honest observable dyno-room note (no fault IDs). */
  dynoNote: string;
  canRun: boolean;
  blockReason?: string;
}

const AIR_DENSITY = 1.225;
const GRAVITY = 9.81;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Compute a deterministic full-throttle dyno sweep from 2,400 RPM to `maxRpm`
 * using the bike's current installed hardware, jetting, and physical condition.
 */
export function runDynoSweep(bike: OwnedBike): DynoResult {
  const profile = buildBikeProfile(bike);
  const e = profile.effects;
  const spark = effectiveSpark(profile);

  if (bike.tuning.killSwitchOn || spark <= 0.01) {
    return {
      bikeId: bike.id,
      bikeNickname: bike.nickname,
      mainJet: bike.tuning.mainJet,
      maxRpm: profile.maxRpm,
      points: [],
      peakHp: 0,
      peakHpRpm: 0,
      peakTorqueNm: 0,
      peakTorqueRpm: 0,
      estTopSpeedMph: 0,
      powerbandStartRpm: profile.powerbandRpm - 800,
      powerbandEndRpm: profile.powerbandRpm + 800,
      dynoNote: "No ignition spark on the drum — check kill switch and ignition.",
      canRun: false,
      blockReason: bike.tuning.killSwitchOn
        ? "Kill switch is OFF — flip it to RUN before strapping onto the dyno."
        : "No spark detected — it won't fire on the dyno drum.",
    };
  }

  const mix = steadyWotMixture(bike, profile);
  const eff = combustionEfficiency(mix);
  const compression = clamp(e.compression + profile.compressionBonus, 0.4, 1.15);
  const grip = e.clutchGrip * profile.clutchGrip;
  const capacityNm = profile.peakTorqueNm * 1.25 * grip;

  const startRpm = 2400;
  const endRpm = Math.max(6000, Math.round(profile.maxRpm));
  const steps = 42;
  const points: DynoPoint[] = [];

  let peakHp = 0;
  let peakHpRpm = startRpm;
  let peakTorqueNm = 0;
  let peakTorqueRpm = startRpm;

  // Observable misfire attenuation across the sweep
  const foulMiss = e.plugFoul > 0.5 ? clamp(e.plugFoul * 0.45, 0, 0.55) : e.plugFoul * 0.08;
  const richMiss = mix > 1.14 ? clamp((mix - 1.1) * 1.15, 0, 0.45) : 0;
  const leanMiss = mix < 0.74 ? clamp((0.74 - mix) * 2.1, 0, 0.45) : 0;

  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const rpm = Math.round(startRpm + frac * (endRpm - startRpm));
    const rpmFrac = rpm / profile.maxRpm;
    const { shape, bandFrac } = torqueShape(profile, rpm);

    const highRpmMiss = spark < 0.95 ? clamp((rpmFrac - 0.5) * (1.05 - spark) * 2.2, 0, 0.65) : 0;
    const missRate = clamp(Math.max(highRpmMiss, foulMiss, richMiss, leanMiss), 0, 0.85);
    const missPenalty = richMiss >= Math.max(highRpmMiss, foulMiss, leanMiss) ? 0.6 : 0.82;

    let torqueNm = profile.peakTorqueNm * shape * eff * (1 - missRate * missPenalty) * compression;
    // Clutch slip caps transmitted rear-wheel torque on the drum
    if (torqueNm > capacityNm) {
      torqueNm = capacityNm * (0.94 + 0.06 * (capacityNm / Math.max(0.1, torqueNm)));
    }
    torqueNm = Math.max(0.05, Math.round(torqueNm * 100) / 100);

    // Metric mechanical horsepower: HP = (Torque_Nm * RPM) / 7127
    const hp = Math.max(0.05, Math.round(((torqueNm * rpm) / 7127) * 100) / 100);

    points.push({ rpm, hp, torqueNm, bandFrac });
    if (hp > peakHp) {
      peakHp = hp;
      peakHpRpm = rpm;
    }
    if (torqueNm > peakTorqueNm) {
      peakTorqueNm = torqueNm;
      peakTorqueRpm = rpm;
    }
  }

  // Estimate flat-ground top speed where wheel drive force balances aero + rolling drag
  let estTopMps = 4;
  const topRatio =
    profile.drivetrain === "cvt"
      ? 0.9
      : profile.drivetrain === "two-speed"
        ? 0.94
        : 1.0;
  for (let mps = 5; mps <= 30; mps += 0.25) {
    const rpm = mps * RPM_PER_MPS * topRatio;
    if (rpm > endRpm * 1.02) break;
    // Interpolate nearest dyno point
    const idx = clamp(
      Math.round(((rpm - startRpm) / Math.max(1, endRpm - startRpm)) * steps),
      0,
      steps,
    );
    const pt = points[idx]!;
    const driveN = pt.torqueNm * FORCE_PER_NM * topRatio;
    const dragN = 0.5 * AIR_DENSITY * profile.cdA * mps * mps + profile.crr * profile.massKg * GRAVITY;
    if (driveN >= dragN) {
      estTopMps = mps;
    }
  }
  const estTopSpeedMph = Math.round(estTopMps * 2.23694 * 10) / 10;

  // Observable powerband window (where bandFrac >= 0.5 or HP >= 85% peak)
  const bandPts = points.filter((p) => p.hp >= peakHp * 0.86);
  const powerbandStartRpm = bandPts[0]?.rpm ?? Math.max(startRpm, profile.powerbandRpm - 700);
  const powerbandEndRpm =
    bandPts[bandPts.length - 1]?.rpm ?? Math.min(endRpm, profile.powerbandRpm + 700);

  // Honest mechanic's dyno-room observation based strictly on observable curve behavior
  let dynoNote = `Clean pull to ${endRpm.toLocaleString()} rpm — hits stride around ${peakHpRpm.toLocaleString()} rpm.`;
  if (richMiss > 0.12) {
    dynoNote = "Heavy four-stroking and flat top end on the drum — looks rich under full load.";
  } else if (mix < 0.88) {
    dynoNote = "Thin, sharp rasp near peak rpm — running on the hot/lean edge at WOT.";
  } else if (spark < 0.85) {
    dynoNote = "Curve breaks up sharply in the upper rev range — high-rpm ignition breakup.";
  } else if (grip < 0.85) {
    dynoNote = "Drum torque plateaued early while revs flared — driveline/clutch looks like it's slipping.";
  } else if (compression < 0.82) {
    dynoNote = "Soft torque across the entire sweep — feels low on grunt down low.";
  } else if (peakHp >= 4.5) {
    dynoNote = `Screamer! ${peakHp.toFixed(2)} whp at ${peakHpRpm.toLocaleString()} rpm — hold on tight through the Caldecott.`;
  }

  return {
    bikeId: bike.id,
    bikeNickname: bike.nickname,
    mainJet: bike.tuning.mainJet,
    maxRpm: endRpm,
    points,
    peakHp,
    peakHpRpm,
    peakTorqueNm,
    peakTorqueRpm,
    estTopSpeedMph,
    powerbandStartRpm,
    powerbandEndRpm,
    dynoNote,
    canRun: true,
  };
}

/**
 * Build a live telemetry snapshot for PulseSynth during an animated garage dyno pull.
 */
export function buildDynoAudioSnapshot(
  bike: OwnedBike,
  rpm: number,
  progress: number,
): RideTelemetrySnapshot {
  const profile = buildBikeProfile(bike);
  const mix = steadyWotMixture(bike, profile);
  const spark = effectiveSpark(profile);
  const rpmFrac = rpm / Math.max(1, profile.maxRpm);
  const richMiss = mix > 1.14 ? clamp((mix - 1.1) * 1.2, 0, 0.5) : 0;
  const highMiss = spark < 0.95 ? clamp((rpmFrac - 0.5) * (1.05 - spark) * 2.2, 0, 0.7) : 0;
  const misfireRate = Math.max(richMiss, highMiss);
  const misfirePattern =
    highMiss > 0.08
      ? "high-rpm"
      : richMiss > 0.08
        ? "alternate"
        : "none";

  return {
    active: true,
    routeId: "telegraph-coffee",
    routeName: "Chassis Dyno Pull",
    timeOfDay: "golden",
    bikeMake: bike.make,
    bikeColorHex: bike.colorHex,
    bikeAccentHex: bike.accentHex,
    exhaustVisual: profile.exhaustVisual,
    cylinderVisual: profile.cylinderVisual,
    airFilterVisual: profile.airFilterVisual,
    distanceM: 0,
    routeLengthM: 0,
    speedMph: Math.round(progress * 45),
    gradePct: 0,
    landmark: null,
    atStoplight: false,
    stoplightRedSec: 0,
    throttle: progress < 0.92 ? 1 : Math.max(0, (1 - progress) * 10),
    brake: false,
    tuck: false,
    choke: false,
    clutchPulled: false,
    pedaling: false,
    stamina: 100,
    engineRunning: true,
    rpm,
    maxRpm: profile.maxRpm,
    hasTach: true,
    hasChtGauge: true,
    hasStethoscope: false,
    listenMode: false,
    chtC: 95 + progress * 75,
    powerbandActive: Math.abs(rpm - profile.powerbandRpm) < profile.powerbandWidth * 0.65,
    fuelBowlPct: 100,
    smoke: {
      density: clamp(0.15 + Math.max(0, mix - 1) * 1.1, 0, 1),
      tint: mix > 1.14 ? "thick-blue-grey" : "light-blue",
    },
    misfirePattern,
    misfireRate,
    leanTone: clamp((0.97 - mix) / 0.17, 0, 1),
    detonationPulse: false,
    clutchSlip: 0,
    pistonKnock: 0,
    compressionFeel: profile.effects.compression < 0.8 ? "weak" : "strong",
    stalled: false,
    stallReason: "none",
    seizeWarning: false,
    seizeActive: false,
    seizeClutchWindowMs: 0,
    seizedHard: false,
    pedalingHome: false,
    pedalHomeRemainingM: 0,
    coffeeTempPct: null,
    coffeeSpillPct: null,
    elapsedSec: progress * 2.8,
    captions: [],
  };
}
