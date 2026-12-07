// East Bay Underground Drag Racing Rivals for Ran When Parked.
// Each rival rides a real OwnedBike build simulated through the exact same
// 2-stroke engine physics as the player.

import type { OwnedBike, SimBikeMake } from "../contract";
import { getIdealJetForBike, nearestCatalogJet } from "../economy/catalog";

export interface DragRivalSpec {
  id: string;
  tier: number;
  name: string;
  crew: string;
  neighborhood: string;
  bikeNickname: string;
  make: SimBikeMake;
  colorHex: string;
  accentHex: string;
  taunt: string;
  winQuote: string;
  loseQuote: string;
  repRequired: number;
  wagerCash: number;
  rewardRep: number;
  /** Rival's reaction time at the green light (seconds). */
  reactionSec: number;
  /** Rival's installed hardware (always tuned cleanly to ideal jet). */
  parts: Partial<OwnedBike["parts"]>;
}

export const DRAG_RIVALS: DragRivalSpec[] = [
  {
    id: "rival-temescal-tim",
    tier: 1,
    name: "Temescal Tim",
    crew: "Telegraph Coffee Club",
    neighborhood: "Temescal, Oakland",
    bikeNickname: "Tim's Bone-Stock Maxi",
    make: "puch-maxi",
    colorHex: "#F59E0B",
    accentHex: "#18181B",
    taunt: "Fresh stock 50cc and a clean Bing. Put $25 on the tree and let's see if your bike even makes it to the finish line.",
    winQuote: "Alright, alright — your wrenching paid off. Take the cash.",
    loseQuote: "Haha! Stock reliability beats a sloppy tune every time!",
    repRequired: 0,
    wagerCash: 25,
    rewardRep: 15,
    reactionSec: 0.38,
    parts: {},
  },
  {
    id: "rival-alameda-ari",
    tier: 2,
    name: "Alameda Ari",
    crew: "West End Variators",
    neighborhood: "Alameda Island",
    bikeNickname: "Ari's Biturbo Hobbit",
    make: "honda-hobbit",
    colorHex: "#EF4444",
    accentHex: "#FAFAF9",
    taunt: "Variated PA50 with a Biturbo pipe. I'll pull two bike lengths on you before you even clear 60 feet.",
    winQuote: "Damn, you walked my Hobbit on the top end! Respect.",
    loseQuote: "Variator launch baby! Go buy a pipe and come back.",
    repRequired: 10,
    wagerCash: 45,
    rewardRep: 25,
    reactionSec: 0.3,
    parts: {
      exhaust: "pipe-biturbo",
      "air-filter": "filter-mesh-pod",
      belt: "belt-kevlar-variator",
    },
  },
  {
    id: "rival-ashby-dante",
    tier: 3,
    name: "Ashby Dante",
    crew: "Southside Two-Strokes",
    neighborhood: "Berkeley / Ashby",
    bikeNickname: "Dante's 2-Speed Targa",
    make: "tomos-a35",
    colorHex: "#10B981",
    accentHex: "#18181B",
    taunt: "Tecno Boss, 15mm SHA, and that crisp Tomos 2nd-gear snap. Hope your jetting is dead-on.",
    winQuote: "Clean pull! That thing screams when it hits the pipe.",
    loseQuote: "Heard that 2nd-gear click as I passed you, didn't ya?",
    repRequired: 20,
    wagerCash: 70,
    rewardRep: 35,
    reactionSec: 0.24,
    parts: {
      carburetor: "carb-dellorto-15",
      exhaust: "pipe-tecno-boss",
      "air-filter": "filter-mesh-pod",
      clutch: "clutch-blue-springs",
    },
  },
  {
    id: "rival-lakeshore-val",
    tier: 4,
    name: "Lakeshore Val",
    crew: "Necklace of Lights",
    neighborhood: "Lake Merritt, Oakland",
    bikeNickname: "Val's 65cc Derbi SL",
    make: "derbi-variant",
    colorHex: "#2563EB",
    accentHex: "#E09F1F",
    taunt: "Airsal 65cc, 15mm Dellorto, and a Proma pipe. Don't blink or you'll just be breathing my premix.",
    winQuote: "Whoa — you actually out-trapped my 65cc Variant! Here's your pot.",
    loseQuote: "Need more displacement if you wanna hang by the lake.",
    repRequired: 35,
    wagerCash: 100,
    rewardRep: 50,
    reactionSec: 0.19,
    parts: {
      cylinder: "cyl-airsal-65",
      carburetor: "carb-dellorto-15",
      exhaust: "pipe-proma-circuit",
      "air-filter": "filter-mesh-pod",
      belt: "belt-kevlar-variator",
      ignition: "ign-hpi-cdi",
    },
  },
  {
    id: "rival-caldecott-kira",
    tier: 5,
    name: "Caldecott Kira",
    crew: "Midnight Tunnel Syndicate",
    neighborhood: "Rockridge, Oakland",
    bikeNickname: "Kira's 70cc Tunnel Rocket",
    make: "puch-maxi",
    colorHex: "#18181B",
    accentHex: "#EF4444",
    taunt: "Treats 70cc, 19mm PHBG, HPI CDI, and a 3-shoe race clutch. Line up if you're not scared to seize.",
    winQuote: "Unbelievable! You just took down the fastest Maxi in Rockridge.",
    loseQuote: "Too much pipe for ya. Hit the dyno and dial that carb in.",
    repRequired: 50,
    wagerCash: 140,
    rewardRep: 65,
    reactionSec: 0.14,
    parts: {
      "spark-plug": "plug-ngk-b7hs",
      cylinder: "cyl-treat-70",
      carburetor: "carb-dellorto-19",
      exhaust: "pipe-proma-circuit",
      "air-filter": "filter-velocity-stack",
      "fuel-filter": "fuel-filter-highflow",
      ignition: "ign-hpi-cdi",
      clutch: "clutch-3shoe-race",
    },
  },
  {
    id: "rival-oakland-boss",
    tier: 6,
    name: "Big Tone (510 King)",
    crew: "Port of Oakland Boss",
    neighborhood: "West Oakland",
    bikeNickname: "Tone's 74cc Gilardoni Beast",
    make: "derbi-variant",
    colorHex: "#991B1B",
    accentHex: "#E09F1F",
    taunt: "Gilardoni 74cc Nikasil, MLM Sidebleed, Malossi Multivar, 19mm PHBG. Beat me down the quarter-mile and the 510 crown is yours.",
    winQuote: "Bow down to the new 510 Drag King! That build is absolute filth.",
    loseQuote: "Still the King of the Port! Bring a 74cc monster next time.",
    repRequired: 65,
    wagerCash: 200,
    rewardRep: 100,
    reactionSec: 0.1,
    parts: {
      "spark-plug": "plug-ngk-b8hs",
      cylinder: "cyl-gilardoni-74",
      carburetor: "carb-dellorto-19",
      exhaust: "pipe-mlm-sidebleed",
      "air-filter": "filter-velocity-stack",
      "fuel-filter": "fuel-filter-highflow",
      "intake-gasket": "gasket-reed-block",
      ignition: "ign-hpi-cdi",
      clutch: "clutch-3shoe-race",
      belt: "belt-malossi-multivar",
    },
  },
];

export function getDragRivalById(id: string): DragRivalSpec | undefined {
  return DRAG_RIVALS.find((r) => r.id === id);
}

function isVariator(make: SimBikeMake): boolean {
  return make === "honda-hobbit" || make === "derbi-variant";
}

/** Instantiate a clean, tuned OwnedBike for a rival so both bikes run identical physics. */
export function buildRivalBike(rival: DragRivalSpec): OwnedBike {
  const bike: OwnedBike = {
    id: `rival-bike-${rival.id}`,
    make: rival.make,
    nickname: rival.bikeNickname,
    colorHex: rival.colorHex,
    accentHex: rival.accentHex,
    odometerM: 2500,
    parts: {
      "spark-plug": "plug-ngk-b6hs",
      "main-jet": "jet-60",
      carburetor: "carb-bing-12",
      exhaust: "pipe-stock-maxi",
      cylinder: "cyl-stock-50",
      "air-filter": "filter-stock-box",
      "fuel-filter": "fuel-filter-inline",
      ignition: "ign-points-stock",
      "intake-gasket": "gasket-intake-fresh",
      clutch: "clutch-stock-2shoe",
      ...(isVariator(rival.make) ? { belt: "belt-stock-variator" } : {}),
      ...rival.parts,
    },
    tuning: {
      mainJet: 60,
      needleClip: 3,
      idleScrew: 1.5,
      hasPremixOil: true,
      killSwitchOn: false,
    },
    faults: [],
    wear: {
      plugFouling: 0,
      pistonScore: 0,
      clutchWear: 0,
      fuelFilterClog: 0,
      gasketWear: 0,
      airFilterDirt: 0,
    },
    lastPlugColor: "tan-ideal",
    verdict: "ran-clean",
    wrongSwapsStreak: 0,
  };
  const ideal = nearestCatalogJet(getIdealJetForBike(bike));
  bike.tuning.mainJet = ideal;
  bike.parts["main-jet"] = `jet-${ideal}`;
  return bike;
}
