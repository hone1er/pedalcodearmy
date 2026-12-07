import type { OwnedBike, PartSpec } from "../contract";
import { getPartById } from "./catalog";

export interface BuildStats {
  speed: number;
  torque: number;
  cooling: number;
  reliability: number;
}

export interface BuildStatDelta {
  speed: number;
  torque: number;
  cooling: number;
  reliability: number;
}

function clampStat(val: number): number {
  return Math.max(10, Math.min(100, Math.round(val)));
}

/**
 * Computes normalized 0–100 build telemetry scores strictly from installed
 * hardware specs and visible setup (never exposes hidden `bike.faults`).
 */
export function computeBuildStats(bike: OwnedBike): BuildStats {
  const installedIds = Object.values(bike.parts).filter(
    (id): id is string => Boolean(id),
  );

  let torqueMult = 1;
  let airflowMult = 1;
  let maxRpmBonus = 0;
  let powerbandBonus = 0;
  let coolingBonus = 0;
  let sparkBonus = 0;
  let compressionBonus = 0;
  let clutchGrip = 1;
  let fuelFlowRate = 1;
  let racePartCount = 0;
  let perfPartCount = 0;

  for (const id of installedIds) {
    const part = getPartById(id);
    if (!part) continue;
    if (typeof part.torqueMult === "number") torqueMult *= part.torqueMult;
    if (typeof part.airflowMult === "number") airflowMult *= part.airflowMult;
    if (typeof part.maxRpmBonus === "number") maxRpmBonus += part.maxRpmBonus;
    if (typeof part.powerbandRpm === "number" && part.powerbandRpm > 5200) {
      powerbandBonus += (part.powerbandRpm - 5200) / 380;
    }
    if (typeof part.coolingBonus === "number") coolingBonus += part.coolingBonus;
    if (typeof part.sparkBonus === "number") sparkBonus += part.sparkBonus;
    if (typeof part.compressionBonus === "number") {
      compressionBonus += part.compressionBonus;
    }
    if (typeof part.clutchGrip === "number" && part.clutchGrip > clutchGrip) {
      clutchGrip = part.clutchGrip;
    }
    if (
      typeof part.fuelFlowRate === "number" &&
      part.fuelFlowRate > fuelFlowRate
    ) {
      fuelFlowRate = part.fuelFlowRate;
    }
    if (part.visualTag === "race") racePartCount += 1;
    else if (part.visualTag === "performance") perfPartCount += 1;
  }

  // Speed: driven by maxRpmBonus, powerbandRpm, airflow, and torque
  const rawSpeed =
    42 +
    (maxRpmBonus / 4500) * 34 +
    powerbandBonus * 1.1 +
    (airflowMult - 1) * 45 +
    (torqueMult - 1) * 24;

  // Torque: driven by torqueMult, compressionBonus, clutchGrip, fuelFlowRate
  const rawTorque =
    44 +
    (torqueMult - 1) * 68 +
    compressionBonus * 70 +
    (clutchGrip - 1) * 55 +
    (fuelFlowRate - 1) * 18;

  // Cooling: baseline air-cooled headroom + coolingBonus parts, offset slightly by high-strung race builds
  const rawCooling =
    66 +
    coolingBonus * 170 -
    racePartCount * 3.5 +
    (bike.tuning.hasPremixOil ? 4 : -28);

  // Reliability: baseline mechanical margin + spark/gasket/clutch quality
  const hasFreshGasket = bike.parts["intake-gasket"] === "gasket-intake-fresh";
  const rawReliability =
    68 +
    sparkBonus * 75 +
    (hasFreshGasket ? 6 : 0) +
    (clutchGrip - 1) * 30 +
    perfPartCount * 1.5 -
    racePartCount * 2 +
    (bike.tuning.hasPremixOil ? 4 : -30);

  return {
    speed: clampStat(rawSpeed),
    torque: clampStat(rawTorque),
    cooling: clampStat(rawCooling),
    reliability: clampStat(rawReliability),
  };
}

/**
 * Computes the stat delta if `candidate` were installed on `bike` in its slot.
 */
export function computePartDelta(
  bike: OwnedBike,
  candidate: PartSpec,
): BuildStatDelta {
  const current = computeBuildStats(bike);
  const simulated: OwnedBike = {
    ...bike,
    parts: {
      ...bike.parts,
      [candidate.slot]: candidate.id,
    },
  };
  const next = computeBuildStats(simulated);
  return {
    speed: next.speed - current.speed,
    torque: next.torque - current.torque,
    cooling: next.cooling - current.cooling,
    reliability: next.reliability - current.reliability,
  };
}
