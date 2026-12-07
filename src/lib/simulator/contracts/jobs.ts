// East Bay Customer Repair Contracts for Ran When Parked.
// Players accept broken customer bikes onto their garage lift, diagnose them
// using real tools/stand-test/dyno, wrench them back to health, and deliver
// them for Cash + Street Rep.

import type { FaultId, OwnedBike, SimBikeMake } from "../contract";
import { getIdealJetForBike, nearestCatalogJet } from "../economy/catalog";
import { predictPlugColor } from "../engine/engine-sim";
import { activeFaultIds, forceFault, reconcileFaults } from "../faults/catalog";

export interface CustomerJobSpec {
  id: string;
  customerName: string;
  neighborhood: string;
  title: string;
  make: SimBikeMake;
  bikeNickname: string;
  colorHex: string;
  accentHex: string;
  complaint: string;
  difficulty: "beginner" | "intermediate" | "pro";
  repRequired: number;
  rewardCash: number;
  rewardRep: number;
  starterHardware?: Partial<OwnedBike["parts"]>;
  starterFaults: FaultId[];
  starterJetOffset?: number;
  starterNoPremix?: boolean;
  starterKillSwitchOn?: boolean;
}

export const CUSTOMER_JOBS: CustomerJobSpec[] = [
  {
    id: "job-temescal-barista",
    customerName: "Maya (Temescal Coffee)",
    neighborhood: "Temescal, Oakland",
    title: "Won't Idle & Smokes Out Telegraph",
    make: "puch-maxi",
    bikeNickname: "Maya's Red Maxi",
    colorHex: "#DC2626",
    accentHex: "#F5F5F4",
    complaint:
      "My Maxi used to get me to my 6am shift no problem. Now it hunts at red lights, blows thick blue smoke, and dies whenever I let off the gas.",
    difficulty: "beginner",
    repRequired: 0,
    rewardCash: 90,
    rewardRep: 20,
    starterFaults: ["air-leak", "rich-jet"],
    starterJetOffset: 12,
  },
  {
    id: "job-ashby-student",
    customerName: "Devon (UC Berkeley)",
    neighborhood: "Southside, Berkeley",
    title: "Dead on Arrival After Rainstorm",
    make: "honda-hobbit",
    bikeNickname: "Devon's Blue Hobbit",
    colorHex: "#2563EB",
    accentHex: "#FAFAF9",
    complaint:
      "Parked it outside Soda Hall overnight. Kicks over smooth but won't even cough or pop. Really need it running before finals.",
    difficulty: "beginner",
    repRequired: 0,
    rewardCash: 105,
    rewardRep: 25,
    starterFaults: ["fouled-plug", "weak-spark"],
  },
  {
    id: "job-alameda-bridge",
    customerName: "Rico (Alameda West End)",
    neighborhood: "Alameda Island",
    title: "Starves Out Halfway Over Park St Bridge",
    make: "tomos-a35",
    bikeNickname: "Rico's Teal Tomos",
    colorHex: "#0D9488",
    accentHex: "#FAFAF9",
    complaint:
      "Starts up fine in my driveway, then 30 seconds into full throttle on the bridge it surges, sputters, and dies. Wait two minutes and it fires right back up!",
    difficulty: "intermediate",
    repRequired: 10,
    rewardCash: 130,
    rewardRep: 30,
    starterHardware: { exhaust: "pipe-biturbo" },
    starterFaults: ["clogged-fuel", "fouled-plug"],
  },
  {
    id: "job-lakeshore-derbi",
    customerName: "Sasha (Grand Lake)",
    neighborhood: "Lake Merritt, Oakland",
    title: "Screams to the Moon But Crawls Up Hills",
    make: "derbi-variant",
    bikeNickname: "Sasha's Cream Variant",
    colorHex: "#E7E5E4",
    accentHex: "#EA580C",
    complaint:
      "Engine howls like a chainsaw when I twist the throttle, barely picks up speed, and smells hot. I think the last guy messed with the carb too.",
    difficulty: "intermediate",
    repRequired: 20,
    rewardCash: 165,
    rewardRep: 40,
    starterHardware: { exhaust: "pipe-tecno-boss", carburetor: "carb-dellorto-15" },
    starterFaults: ["clutch-slip", "lean-jet"],
    starterJetOffset: -8,
  },
  {
    id: "job-grizzly-kitted",
    customerName: "Toby (North Berkeley)",
    neighborhood: "Berkeley Hills",
    title: "Kitted 65cc Pinging & Running Scorching Hot",
    make: "puch-maxi",
    bikeNickname: "Toby's Stealth 65cc",
    colorHex: "#18181B",
    accentHex: "#E09F1F",
    complaint:
      "Bolted on an Airsal 65cc, 15mm SHA, and Tecno pipe myself. It rips for two blocks then makes a metallic ping-ping noise on Grizzly Peak. Don't let me seize it!",
    difficulty: "pro",
    repRequired: 35,
    rewardCash: 210,
    rewardRep: 55,
    starterHardware: {
      cylinder: "cyl-airsal-65",
      carburetor: "carb-dellorto-15",
      exhaust: "pipe-tecno-boss",
      "air-filter": "filter-mesh-pod",
    },
    starterFaults: ["lean-jet", "air-leak"],
    starterJetOffset: -12,
  },
  {
    id: "job-caldecott-race",
    customerName: "Kira (Rockridge Crew)",
    neighborhood: "Rockridge, Oakland",
    title: "Midnight Tunnel Race Build Lost All Grunt",
    make: "tomos-a35",
    bikeNickname: "Kira's Race A35",
    colorHex: "#991B1B",
    accentHex: "#E09F1F",
    complaint:
      "My Polini 64cc + Proma build used to pull 48 mph through the tunnel. After a hot run last week the kickstarter feels mushy, it breaks up past 7k, and it's way off tune.",
    difficulty: "pro",
    repRequired: 50,
    rewardCash: 260,
    rewardRep: 70,
    starterHardware: {
      cylinder: "cyl-polini-64",
      carburetor: "carb-dellorto-15",
      exhaust: "pipe-proma-circuit",
    },
    starterFaults: ["low-compression", "weak-spark", "rich-jet"],
    starterJetOffset: 10,
  },
];

export function getCustomerJobById(id: string): CustomerJobSpec | undefined {
  return CUSTOMER_JOBS.find((j) => j.id === id);
}

export function isCustomerBikeId(bikeId: string): boolean {
  return bikeId.startsWith("job-bike-");
}

function isVariator(make: SimBikeMake): boolean {
  return make === "honda-hobbit" || make === "derbi-variant";
}

export function createCustomerBikeFromJob(job: CustomerJobSpec): OwnedBike {
  const bike: OwnedBike = {
    id: `job-bike-${job.id}`,
    make: job.make,
    nickname: `[JOB] ${job.bikeNickname}`,
    colorHex: job.colorHex,
    accentHex: job.accentHex,
    odometerM: 3200 + job.rewardCash * 21,
    parts: {
      "spark-plug": "plug-ngk-b6hs",
      "main-jet": "jet-60",
      carburetor: "carb-bing-12",
      exhaust: "pipe-stock-maxi",
      cylinder: "cyl-stock-50",
      "air-filter": "filter-stock-box",
      "fuel-filter": "fuel-filter-inline",
      ignition: "ign-points-stock",
      "intake-gasket": "gasket-intake-stock",
      clutch: "clutch-stock-2shoe",
      ...(isVariator(job.make) ? { belt: "belt-stock-variator" } : {}),
      ...(job.starterHardware ?? {}),
    },
    tuning: {
      mainJet: 60,
      needleClip: 3,
      idleScrew: 1.5,
      hasPremixOil: !job.starterNoPremix,
      killSwitchOn: Boolean(job.starterKillSwitchOn),
    },
    faults: [],
    wear: {
      plugFouling: 20,
      pistonScore: 8,
      clutchWear: 22,
      fuelFilterClog: 18,
      gasketWear: 22,
      airFilterDirt: 30,
    },
    lastPlugColor: "tan-ideal",
    verdict: "acting-up",
    wrongSwapsStreak: 0,
  };

  const ideal = getIdealJetForBike(bike);
  let jet = nearestCatalogJet(ideal + (job.starterJetOffset ?? 0));
  if (job.starterFaults.includes("lean-jet") && job.starterJetOffset === undefined) {
    jet = nearestCatalogJet(ideal - 8);
  }
  if (job.starterFaults.includes("rich-jet") && job.starterJetOffset === undefined) {
    jet = nearestCatalogJet(ideal + 12);
  }
  bike.tuning.mainJet = jet;
  bike.parts["main-jet"] = `jet-${jet}`;

  for (const id of job.starterFaults) {
    if (id === "rich-jet" || id === "lean-jet") continue;
    forceFault(bike, id, 0.85, 0);
  }
  reconcileFaults(bike, 0);
  bike.lastPlugColor = predictPlugColor(bike);
  return bike;
}

/**
 * Customer test-ride feedback on delivery.
 * NEVER exposes raw FaultIds — gives authentic East Bay rider symptoms if anything still acts up!
 */
export function evaluateCustomerDelivery(bike: OwnedBike): {
  passed: boolean;
  feedback: string;
} {
  const clone = structuredClone(bike);
  reconcileFaults(clone, Date.now());
  const remaining = activeFaultIds(clone);

  if (remaining.length === 0) {
    return {
      passed: true,
      feedback: "Took it around the block — idles like butter and pulls clean! Here's your cash.",
    };
  }

  // Honest observable symptom feedback based on the first remaining issue
  const symptomByFault: Record<FaultId, string> = {
    "rich-jet": "Still blubbering and blowing thick blue smoke at full throttle — feels way too rich.",
    "lean-jet": "Sounds razor-thin and gets scorching hot when I open it up — feels too lean.",
    "air-leak": "Idle still races and hunts up and down at stop signs like it's sucking extra air.",
    "fouled-plug": "Still stuttering and missing randomly off the line — pull the plug and check it.",
    "weak-spark": "Breaks up and cuts out whenever the revs climb high.",
    "no-spark": "Kicked it ten times and didn't get a single pop — check spark or the kill switch.",
    "clogged-fuel": "Still surges and dies after 20 seconds of full gas like it's starving for fuel.",
    "low-compression": "Kickstarter still feels soft and it has no grunt off the line.",
    "clutch-slip": "Engine revs to the moon but the bike barely pulls forward.",
    "no-premix": "Whoa — zero smoke and smells bone dry! Did you put 2-stroke premix oil in the tank?",
  };

  const first = remaining[0]!;
  return {
    passed: false,
    feedback: symptomByFault[first],
  };
}
