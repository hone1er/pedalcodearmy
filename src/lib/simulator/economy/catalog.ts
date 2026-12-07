// Parts, instruments & Craigslist finds for Ran When Parked.
// Prices & part names borrow from the real-world build recipes in
// src/data/build-recipes.ts — every part links to a real moped shop.

import type {
  CraigslistListing,
  InstrumentSpec,
  OwnedBike,
  PartSlot,
  PartSpec,
  SimBikeMake,
} from "../contract";

const TREATLAND = { url: "https://www.treatland.tv", label: "Treatland" };
const MOPEDS_1977 = { url: "https://www.1977mopeds.com", label: "1977 Mopeds" };
const MYRONS = { url: "https://www.myronsmopeds.com", label: "Myron's Mopeds" };

const BUY_LABEL = (vendor: string) => `Buy the real one → ${vendor}`;

const JET_SIZES = [56, 60, 64, 68, 72, 78, 84, 88, 92] as const;

function jetPart(size: number): PartSpec {
  return {
    id: `jet-${size}`,
    name: `Bing/Dellorto Main Jet #${size}`,
    slot: "main-jet",
    vendor: "bay-mopeds",
    price: 6,
    repRequired: 0,
    compatibleMakes: "all",
    description:
      size <= 60
        ? `Size ${size} main jet. Right around stock for a 12mm Bing on a stock pipe — go smaller only if the plug reads dark.`
        : size <= 68
          ? `Size ${size} main jet. Bolt-on territory: a pipe or a 15mm SHA wants this extra fuel.`
          : `Size ${size} main jet. Big-kit jetting — on a stock bike this will four-stroke and smoke like a chimney.`,
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    jetSize: size,
    visualTag: "stock",
  };
}

export const PARTS_CATALOG: PartSpec[] = [
  // ── SPARK PLUGS ────────────────────────────────────────────────────────
  {
    id: "plug-ngk-b6hs",
    name: "NGK B6HS Spark Plug",
    slot: "spark-plug",
    vendor: "bay-mopeds",
    price: 5,
    repRequired: 0,
    compatibleMakes: "all",
    description:
      "The trusty stock heat range. Gap it to 0.6mm. A fresh plug is the cheapest fix in mopeding — always carry a spare.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    sparkBonus: 0,
    visualTag: "stock",
  },
  {
    id: "plug-ngk-b7hs",
    name: "NGK B7HS Spark Plug (Colder)",
    slot: "spark-plug",
    vendor: "east-bay-speed",
    price: 6,
    repRequired: 10,
    compatibleMakes: "all",
    description:
      "One step colder. Kitted bikes love it — it sheds heat from a hot-running 70cc top end. On a stock bike it fouls faster.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    sparkBonus: 0.05,
    coolingBonus: 0.04,
    visualTag: "performance",
  },
  {
    id: "plug-ngk-b8hs",
    name: "NGK B8HS Race Plug (Coldest)",
    slot: "spark-plug",
    vendor: "east-bay-speed",
    price: 8,
    repRequired: 35,
    compatibleMakes: "all",
    description:
      "Two steps colder for high-revving 70–74cc builds and tunnel blasts. Keeps detonation away under sustained WOT; fouls quickly on stock 50cc bikes.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    sparkBonus: 0.08,
    coolingBonus: 0.08,
    visualTag: "race",
  },

  // ── MAIN JETS ──────────────────────────────────────────────────────────
  ...JET_SIZES.map(jetPart),

  // ── CARBURETORS ────────────────────────────────────────────────────────
  {
    id: "carb-bing-12",
    name: "Bing 12mm (Stock)",
    slot: "carburetor",
    vendor: "bay-mopeds",
    price: 40,
    repRequired: 0,
    compatibleMakes: "all",
    description:
      "The stock 12mm Bing. Reliable, simple, and happy around a 60 main jet with a stock pipe.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    airflowMult: 1,
    fuelFlowRate: 1,
    visualTag: "stock",
  },
  {
    id: "carb-dellorto-15",
    name: "Dellorto SHA 15.15",
    slot: "carburetor",
    vendor: "golden-gate-parts",
    price: 55,
    repRequired: 10,
    compatibleMakes: "all",
    description:
      "The classic upgrade from stock. More airflow, more top end — and it needs a bigger main jet (think ~4 sizes) or it'll run lean and hot.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    airflowMult: 1.14,
    torqueMult: 1.1,
    maxRpmBonus: 600,
    fuelFlowRate: 1.18,
    visualTag: "performance",
  },
  {
    id: "carb-dellorto-19",
    name: "Dellorto PHBG 19mm Race Carb",
    slot: "carburetor",
    vendor: "east-bay-speed",
    price: 115,
    repRequired: 35,
    compatibleMakes: "all",
    description:
      "True tunable race carb with serious airflow for kitted top ends. Pairs with a big expansion pipe and wants ~8 jet sizes over stock.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    airflowMult: 1.24,
    torqueMult: 1.16,
    maxRpmBonus: 1000,
    fuelFlowRate: 1.32,
    visualTag: "race",
  },

  // ── EXHAUSTS ───────────────────────────────────────────────────────────
  {
    id: "pipe-stock-maxi",
    name: "Stock Exhaust",
    slot: "exhaust",
    vendor: "bay-mopeds",
    price: 60,
    repRequired: 0,
    compatibleMakes: "all",
    description:
      "Quiet, restrictive, and torquey down low. Tops out around 30 mph on flat ground.",
    realVendorUrl: MYRONS.url,
    realVendorLabel: BUY_LABEL(MYRONS.label),
    torqueMult: 1,
    powerbandRpm: 5200,
    maxRpmBonus: 0,
    visualTag: "stock",
  },
  {
    id: "pipe-biturbo",
    name: "Biturbo Exhaust",
    slot: "exhaust",
    vendor: "bay-mopeds",
    price: 85,
    repRequired: 5,
    compatibleMakes: "all",
    description:
      "Classic budget bolt-on pipe. Keeps low-end street manners while letting the motor breathe past 6,500 rpm. Jet up ~2 sizes.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    torqueMult: 1.04,
    powerbandRpm: 6600,
    maxRpmBonus: 700,
    visualTag: "performance",
  },
  {
    id: "pipe-tecno-boss",
    name: "Tecno Boss Expansion Pipe",
    slot: "exhaust",
    vendor: "golden-gate-parts",
    price: 120,
    repRequired: 10,
    compatibleMakes: "all",
    description:
      "A solid all-around expansion chamber. Wakes up the midrange and adds a real kick around 7,000 rpm. Jet up ~4 sizes.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    torqueMult: 1.06,
    powerbandRpm: 7400,
    maxRpmBonus: 1100,
    visualTag: "performance",
  },
  {
    id: "pipe-proma-circuit",
    name: "Proma Circuit Race Pipe",
    slot: "exhaust",
    vendor: "east-bay-speed",
    price: 165,
    repRequired: 40,
    compatibleMakes: "all",
    description:
      "Peaky race pipe. Soggy below 7k, then it hits the powerband like a slingshot. Loves a big kit and a 15mm+ carb. Jet up ~6 sizes.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    torqueMult: 0.97,
    powerbandRpm: 9000,
    maxRpmBonus: 2000,
    visualTag: "race",
  },
  {
    id: "pipe-mlm-sidebleed",
    name: "MLM People's Sidebleed Pipe",
    slot: "exhaust",
    vendor: "east-bay-speed",
    price: 210,
    repRequired: 55,
    compatibleMakes: "all",
    description:
      "Hand-welded East Bay legend. Screams on the pipe past 9,500 rpm with relentless top-end pull for Caldecott runs. Jet up ~8 sizes.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    torqueMult: 1.02,
    powerbandRpm: 9600,
    maxRpmBonus: 2500,
    visualTag: "race",
  },

  // ── CYLINDERS ──────────────────────────────────────────────────────────
  {
    id: "cyl-stock-50",
    name: "Stock 50cc Cylinder & Piston",
    slot: "cylinder",
    vendor: "bay-mopeds",
    price: 90,
    repRequired: 0,
    compatibleMakes: "all",
    description:
      "Fresh stock bore and piston. Restores compression on a tired, scored top end.",
    realVendorUrl: MOPEDS_1977.url,
    realVendorLabel: BUY_LABEL(MOPEDS_1977.label),
    torqueMult: 1,
    compressionBonus: 0,
    visualTag: "stock",
  },
  {
    id: "cyl-airsal-65",
    name: "Airsal 65cc Cylinder Kit",
    slot: "cylinder",
    vendor: "golden-gate-parts",
    price: 180,
    repRequired: 20,
    compatibleMakes: "all",
    description:
      "Cast-iron 65cc kit. Torquey, forgiving, and a big step up for hills. Bump your jet ~6 sizes and watch your plug.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    torqueMult: 1.28,
    maxRpmBonus: 500,
    compressionBonus: 0.06,
    coolingBonus: 0.03,
    visualTag: "performance",
  },
  {
    id: "cyl-polini-64",
    name: "Polini 64cc Reed Valve Kit",
    slot: "cylinder",
    vendor: "golden-gate-parts",
    price: 215,
    repRequired: 30,
    compatibleMakes: "all",
    description:
      "Crisp Italian reed-valve 64cc kit. Strong midrange torque for Berkeley Hills climbs with smooth rev-out. Jet up ~6 sizes.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    torqueMult: 1.35,
    maxRpmBonus: 750,
    compressionBonus: 0.08,
    coolingBonus: 0.07,
    visualTag: "performance",
  },
  {
    id: "cyl-treat-70",
    name: "Treats 70cc Race Kit",
    slot: "cylinder",
    vendor: "east-bay-speed",
    price: 240,
    repRequired: 50,
    compatibleMakes: "all",
    description:
      "Aluminum 70cc race kit. Huge power, revs high, runs hot. Lean it out and it will seize — jet rich and break it in gently.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    torqueMult: 1.42,
    maxRpmBonus: 900,
    compressionBonus: 0.1,
    coolingBonus: 0.1,
    visualTag: "race",
  },
  {
    id: "cyl-gilardoni-74",
    name: "Gilardoni 74cc Nikasil Kit",
    slot: "cylinder",
    vendor: "east-bay-speed",
    price: 295,
    repRequired: 60,
    compatibleMakes: "all",
    description:
      "Nikasil-plated 74cc monster with massive cooling fins. Unmatched torque and top-end pull — feed it a 19mm carb and a huge main jet (~10 sizes up).",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    torqueMult: 1.52,
    maxRpmBonus: 1200,
    compressionBonus: 0.12,
    coolingBonus: 0.14,
    visualTag: "race",
  },

  // ── AIR FILTERS ────────────────────────────────────────────────────────
  {
    id: "filter-stock-box",
    name: "Stock Air Box",
    slot: "air-filter",
    vendor: "bay-mopeds",
    price: 12,
    repRequired: 0,
    compatibleMakes: "all",
    description: "Stock silenced air box with a foam element. Quiet and slightly restrictive.",
    realVendorUrl: MYRONS.url,
    realVendorLabel: BUY_LABEL(MYRONS.label),
    airflowMult: 1,
    visualTag: "stock",
  },
  {
    id: "filter-mesh-pod",
    name: "Mesh Pod Filter",
    slot: "air-filter",
    vendor: "golden-gate-parts",
    price: 25,
    repRequired: 5,
    compatibleMakes: "all",
    description:
      "High-flow mesh pod. Louder intake honk, a little more top end, and it leans you out ~2 jet sizes.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    airflowMult: 1.05,
    torqueMult: 1.03,
    maxRpmBonus: 200,
    visualTag: "performance",
  },
  {
    id: "filter-velocity-stack",
    name: "CNC Velocity Stack",
    slot: "air-filter",
    vendor: "east-bay-speed",
    price: 42,
    repRequired: 25,
    compatibleMakes: "all",
    description:
      "Wide-open machined aluminum intake bell. Loud induction bark and maximum airflow at WOT — leans you out ~4 jet sizes.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    airflowMult: 1.1,
    torqueMult: 1.05,
    maxRpmBonus: 450,
    visualTag: "race",
  },

  // ── FUEL FILTERS ───────────────────────────────────────────────────────
  {
    id: "fuel-filter-inline",
    name: "Inline Fuel Filter (Fresh)",
    slot: "fuel-filter",
    vendor: "bay-mopeds",
    price: 4,
    repRequired: 0,
    compatibleMakes: "all",
    description:
      "Clear inline filter. Old tank rust and varnish clog these — if the float bowl drains on a hill, start here.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    fuelFlowRate: 1,
    visualTag: "stock",
  },
  {
    id: "fuel-filter-highflow",
    name: "High-Flow Glass Fuel Filter",
    slot: "fuel-filter",
    vendor: "golden-gate-parts",
    price: 16,
    repRequired: 10,
    compatibleMakes: "all",
    description:
      "Washable brass-mesh glass filter. Keeps big 15–19mm carbs from draining the float bowl on long WOT climbs.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    fuelFlowRate: 1.12,
    visualTag: "performance",
  },

  // ── IGNITIONS ──────────────────────────────────────────────────────────
  {
    id: "ign-points-stock",
    name: "Points & Condenser (Stock)",
    slot: "ignition",
    vendor: "bay-mopeds",
    price: 20,
    repRequired: 0,
    compatibleMakes: "all",
    description:
      "Fresh points and condenser. Gap to 0.35–0.40mm. Brings a tired, orange spark back to a fat blue one.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    sparkBonus: 0,
    visualTag: "stock",
  },
  {
    id: "ign-hpi-cdi",
    name: "HPI Race CDI",
    slot: "ignition",
    vendor: "east-bay-speed",
    price: 140,
    repRequired: 30,
    compatibleMakes: "all",
    description:
      "Electronic race CDI. No points to wear out, a hot consistent spark, and it won't float at high rpm.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    sparkBonus: 0.2,
    maxRpmBonus: 800,
    visualTag: "race",
  },

  // ── INTAKE GASKETS ─────────────────────────────────────────────────────
  {
    id: "gasket-intake-stock",
    name: "Intake Gasket (Stock Paper)",
    slot: "intake-gasket",
    vendor: "bay-mopeds",
    price: 3,
    repRequired: 0,
    compatibleMakes: "all",
    description: "Basic paper intake gasket. Fine when new; old ones shrink and suck air.",
    realVendorUrl: MOPEDS_1977.url,
    realVendorLabel: BUY_LABEL(MOPEDS_1977.label),
    visualTag: "stock",
  },
  {
    id: "gasket-intake-fresh",
    name: "Intake Gasket Kit (Fresh, w/ Sealant)",
    slot: "intake-gasket",
    vendor: "bay-mopeds",
    price: 6,
    repRequired: 0,
    compatibleMakes: "all",
    description:
      "Fresh intake gasket set plus a dab of sealant. Cures surging idle and that high, hunting rpm from an air leak.",
    realVendorUrl: MOPEDS_1977.url,
    realVendorLabel: BUY_LABEL(MOPEDS_1977.label),
    visualTag: "stock",
  },
  {
    id: "gasket-reed-block",
    name: "Ported Carbon Reed Block & Gasket",
    slot: "intake-gasket",
    vendor: "east-bay-speed",
    price: 65,
    repRequired: 25,
    compatibleMakes: "all",
    description:
      "CNC reed spacer with carbon petals and fresh seals. Cures intake air leaks while sharpening throttle response and airflow. Jet up ~2 sizes.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    airflowMult: 1.06,
    torqueMult: 1.05,
    visualTag: "race",
  },

  // ── CLUTCHES ───────────────────────────────────────────────────────────
  {
    id: "clutch-stock-2shoe",
    name: "Stock 2-Shoe Clutch",
    slot: "clutch",
    vendor: "bay-mopeds",
    price: 30,
    repRequired: 0,
    compatibleMakes: "all",
    description: "Fresh stock clutch shoes and springs. Fixes a glazed, slipping clutch.",
    realVendorUrl: MYRONS.url,
    realVendorLabel: BUY_LABEL(MYRONS.label),
    clutchGrip: 1,
    visualTag: "stock",
  },
  {
    id: "clutch-blue-springs",
    name: "2-Shoe Clutch (Blue Race Springs)",
    slot: "clutch",
    vendor: "golden-gate-parts",
    price: 52,
    repRequired: 15,
    compatibleMakes: "all",
    description:
      "Stiffer blue springs delay engagement until the motor is spinning harder. Snappier launches off stoplights without full race harshness.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    clutchGrip: 1.08,
    visualTag: "performance",
  },
  {
    id: "clutch-3shoe-race",
    name: "3-Shoe Race Clutch (Stiff Springs)",
    slot: "clutch",
    vendor: "east-bay-speed",
    price: 85,
    repRequired: 30,
    compatibleMakes: "all",
    description:
      "Three shoes and stiffer springs: engages higher in the rpm range, right where a kitted engine makes power. Hooks up hard.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    clutchGrip: 1.15,
    visualTag: "race",
  },

  // ── BELTS (variator bikes) ─────────────────────────────────────────────
  {
    id: "belt-stock-variator",
    name: "Variator Drive Belt (Stock)",
    slot: "belt",
    vendor: "bay-mopeds",
    price: 18,
    repRequired: 0,
    compatibleMakes: ["honda-hobbit", "derbi-variant"],
    description: "Stock variator belt. Cracked, glazed belts slip under load.",
    realVendorUrl: MYRONS.url,
    realVendorLabel: BUY_LABEL(MYRONS.label),
    clutchGrip: 1,
    visualTag: "stock",
  },
  {
    id: "belt-kevlar-variator",
    name: "Kevlar Variator Belt",
    slot: "belt",
    vendor: "golden-gate-parts",
    price: 35,
    repRequired: 10,
    compatibleMakes: ["honda-hobbit", "derbi-variant"],
    description: "Kevlar-reinforced belt. Holds up to a kitted engine without stretching.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    clutchGrip: 1.06,
    visualTag: "performance",
  },
  {
    id: "belt-malossi-multivar",
    name: "Malossi Multivar Variator & Belt Kit",
    slot: "belt",
    vendor: "east-bay-speed",
    price: 95,
    repRequired: 35,
    compatibleMakes: ["honda-hobbit", "derbi-variant"],
    description:
      "Tuned roller ramps plus reinforced Kevlar belt. Holds the motor dead-center in the pipe powerband all the way to top speed.",
    realVendorUrl: TREATLAND.url,
    realVendorLabel: BUY_LABEL(TREATLAND.label),
    clutchGrip: 1.16,
    maxRpmBonus: 400,
    visualTag: "race",
  },
];

export const ALL_PART_SLOTS: PartSlot[] = [
  "spark-plug",
  "main-jet",
  "carburetor",
  "exhaust",
  "cylinder",
  "air-filter",
  "fuel-filter",
  "ignition",
  "intake-gasket",
  "clutch",
  "belt",
];

/**
 * Slots where installing the same part ID again is a legit fresh replacement
 * (new points, a fresh stock top end) rather than a no-op.
 */
export const SERVICEABLE_SLOTS: PartSlot[] = [
  "spark-plug",
  "fuel-filter",
  "intake-gasket",
  "clutch",
  "belt",
  "ignition",
  "cylinder",
];

/** Slots whose old part gets tossed in the bin instead of returning to the toolbox. */
export const CONSUMABLE_SLOTS: PartSlot[] = [
  "spark-plug",
  "fuel-filter",
  "intake-gasket",
  "clutch",
  "belt",
];

export const INSTRUMENT_UPGRADES: InstrumentSpec[] = [
  {
    id: "gauge-tach",
    name: "Bar-Mount Tachometer",
    price: 45,
    repRequired: 0,
    description:
      "See your rpm. Find out exactly where the pipe kicks in, and spot a slipping clutch (rpm flares, speed doesn't).",
  },
  {
    id: "gauge-cht",
    name: "CHT Gauge (Spark Plug Washer Sensor)",
    price: 55,
    repRequired: 5,
    description:
      "Cylinder head temperature. Lean bikes run hot; above ~200°C you're flirting with detonation and seizing.",
  },
  {
    id: "tool-stethoscope",
    name: "Mechanic's Stethoscope",
    price: 75,
    repRequired: 10,
    description:
      "Unlocks Listen Mode. Hear piston slap, a ticking top end, or a pinging head before it turns into a seize.",
  },
];

export const CRAIGSLIST_LISTINGS: CraigslistListing[] = [
  {
    id: "cl-honda-hobbit",
    make: "honda-hobbit",
    title: "1979 Honda Hobbit PA50 — runs, needs TLC",
    sellerBlurb:
      "Grandpa's old Hobbit. Idles kinda high and it bogs going up hills, probably just needs gas. No lowballers, I know what I have.",
    price: 180,
    repRequired: 0,
    colorHex: "#DC2626",
    accentHex: "#F5F5F4",
    starterFaults: ["air-leak", "clutch-slip"],
  },
  {
    id: "cl-derbi-variant",
    make: "derbi-variant",
    title: "Derbi Variant SL w/ Tecno pipe — FAST",
    sellerBlurb:
      "Put a Tecno pipe on it, super fast. Gets a little hot and cuts out sometimes at full throttle. Cash only, title in hand.",
    price: 260,
    repRequired: 15,
    colorHex: "#2563EB",
    accentHex: "#E5E7EB",
    starterFaults: ["weak-spark", "lean-jet"],
    starterJetOffset: -8,
  },
  {
    id: "cl-tomos-a35",
    make: "tomos-a35",
    title: "Tomos A35 Targa — sat in a garage 6 yrs",
    sellerBlurb:
      "Ran when parked! Sat in the garage since 2019. Kicks over, sputters, sometimes catches. Easy fix I'm sure.",
    price: 220,
    repRequired: 5,
    colorHex: "#16A34A",
    accentHex: "#FAFAF9",
    starterFaults: ["clogged-fuel", "fouled-plug"],
  },
  {
    id: "cl-puch-magnum",
    make: "puch-maxi",
    title: "1978 Puch Maxi Cafe — 65cc Airsal + Biturbo",
    sellerBlurb:
      "Kitted 65cc with a Biturbo pipe and pod filter. Pulls hard till it blubbers and smokes out the whole block. Too fast for my commute, my loss your gain.",
    price: 290,
    repRequired: 20,
    colorHex: "#18181B",
    accentHex: "#E09F1F",
    starterFaults: ["rich-jet", "fouled-plug"],
    starterJetOffset: 12,
  },
  {
    id: "cl-hobbit-pa50ii",
    make: "honda-hobbit",
    title: "1981 Honda Hobbit PA50II — yellow variated ripper",
    sellerBlurb:
      "PA50II with a 15mm SHA and Proma pipe bolted on. Screams down Telegraph when it feels like starting, then dies at red lights. Bring a truck.",
    price: 340,
    repRequired: 30,
    colorHex: "#EAB308",
    accentHex: "#18181B",
    starterFaults: ["air-leak", "lean-jet"],
    starterJetOffset: -8,
  },
  {
    id: "cl-tomos-sprint",
    make: "tomos-a35",
    title: "1994 Tomos A35 Sprint — Polini 64cc project",
    sellerBlurb:
      "Fresh Polini 64cc kit and HPI CDI, lost interest mid-build. Kicks over kinda soft and won't stay lit past half throttle. Serious buyers only.",
    price: 380,
    repRequired: 45,
    colorHex: "#991B1B",
    accentHex: "#F5F5F4",
    starterFaults: ["low-compression", "clogged-fuel"],
    starterJetOffset: -4,
  },
];

const PARTS_BY_ID = new Map(PARTS_CATALOG.map((p) => [p.id, p] as const));

export function getPartById(id: string): PartSpec | undefined {
  return PARTS_BY_ID.get(id);
}

export function getInstrumentById(id: string): InstrumentSpec | undefined {
  return INSTRUMENT_UPGRADES.find((u) => u.id === id);
}

export function getListingById(id: string): CraigslistListing | undefined {
  return CRAIGSLIST_LISTINGS.find((l) => l.id === id);
}

export function isPartCompatible(part: PartSpec, make: SimBikeMake): boolean {
  return part.compatibleMakes === "all" || part.compatibleMakes.includes(make);
}

/** Catalog jet sizes, ascending. */
export const CATALOG_JET_SIZES: number[] = [...JET_SIZES];

/** How many jet sizes each upgrade asks for on top of the stock 60. */
const IDEAL_JET_DELTA: Record<string, number> = {
  "carb-dellorto-15": 4,
  "carb-dellorto-19": 8,
  "pipe-biturbo": 2,
  "pipe-tecno-boss": 4,
  "pipe-proma-circuit": 6,
  "pipe-mlm-sidebleed": 8,
  "cyl-airsal-65": 6,
  "cyl-polini-64": 6,
  "cyl-treat-70": 8,
  "cyl-gilardoni-74": 10,
  "filter-mesh-pod": 2,
  "filter-velocity-stack": 4,
  "gasket-reed-block": 2,
};

const MAKE_BASE_JET: Record<SimBikeMake, number> = {
  "puch-maxi": 60,
  "honda-hobbit": 60,
  "derbi-variant": 60,
  "tomos-a35": 60,
};

/**
 * Realistic target main jet for the bike's current hardware.
 * Stock 12mm Bing = 60 → +pipe = 64 → +15mm SHA = 68 → +70cc kit = 76.
 */
export function getIdealJetForBike(bike: OwnedBike): number {
  let ideal = MAKE_BASE_JET[bike.make] ?? 60;
  const slots: (keyof typeof bike.parts)[] = [
    "carburetor",
    "exhaust",
    "cylinder",
    "air-filter",
  ];
  for (const slot of slots) {
    const id = bike.parts[slot];
    if (id) ideal += IDEAL_JET_DELTA[id] ?? 0;
  }
  return ideal;
}

/** Nearest catalog jet size to a requested size. */
export function nearestCatalogJet(size: number): number {
  let best = CATALOG_JET_SIZES[0] ?? 60;
  for (const s of CATALOG_JET_SIZES) {
    if (Math.abs(s - size) < Math.abs(best - size)) best = s;
  }
  return best;
}
