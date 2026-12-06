"use client";

import type { PartSpec, UpgradeId } from "@/lib/simulator/contract";

function getTierAccent(tag?: PartSpec["visualTag"]): string {
  if (tag === "race") return "#E09F1F";
  if (tag === "performance") return "#22D3EE";
  return "#A1A1AA";
}

function PartArtwork({ part }: { part: PartSpec }) {
  const accent = getTierAccent(part.visualTag);
  const isRace = part.visualTag === "race";
  const isPerf = part.visualTag === "performance";

  switch (part.slot) {
    case "spark-plug": {
      const bandColor =
        part.id === "plug-ngk-b8hs"
          ? "#E09F1F"
          : part.id === "plug-ngk-b7hs"
            ? "#22D3EE"
            : "#3B82F6";
      return (
        <g transform="translate(80, 48) rotate(-32) translate(-80, -48)">
          {/* Terminal nut */}
          <rect x="26" y="43" width="12" height="10" rx="2" fill="#D4D4D8" stroke="#18181B" strokeWidth="2" />
          {/* Ceramic insulator + ribs */}
          <rect x="38" y="38" width="44" height="20" rx="4" fill="#F4F4F5" stroke="#18181B" strokeWidth="2" />
          <line x1="48" y1="38" x2="48" y2="58" stroke="#D4D4D8" strokeWidth="2.5" />
          <line x1="56" y1="38" x2="56" y2="58" stroke="#D4D4D8" strokeWidth="2.5" />
          <rect x="64" y="39" width="9" height="18" fill={bandColor} />
          {/* Hex nut & steel shell */}
          <rect x="82" y="34" width="16" height="28" rx="2" fill="#A1A1AA" stroke="#18181B" strokeWidth="2" />
          <line x1="82" y1="42" x2="98" y2="42" stroke="#52525B" strokeWidth="2" />
          <line x1="82" y1="54" x2="98" y2="54" stroke="#52525B" strokeWidth="2" />
          {/* Threads */}
          <rect x="98" y="39" width="24" height="18" rx="1" fill="#71717A" stroke="#18181B" strokeWidth="2" />
          {[103, 108, 113, 118].map((x) => (
            <line key={x} x1={x} y1="39" x2={x} y2="57" stroke="#27272A" strokeWidth="1.5" />
          ))}
          {/* Ground & center electrode + spark glint */}
          <rect x="122" y="45" width="7" height="6" fill="#E4E4E7" />
          <path d="M 122 55 L 135 55 L 135 48 L 130 48" fill="none" stroke="#D4D4D8" strokeWidth="2.5" strokeLinecap="round" />
          {(isPerf || isRace) && (
            <circle cx="131" cy="48" r="3" fill={bandColor} opacity="0.9" />
          )}
        </g>
      );
    }

    case "main-jet": {
      const size = part.jetSize ?? 60;
      return (
        <g>
          {/* Brass slotted jet body */}
          <rect x="44" y="39" width="38" height="18" rx="2" fill="#CA8A04" stroke="#18181B" strokeWidth="2" />
          {[50, 56, 62, 68, 74].map((x) => (
            <line key={x} x1={x} y1="39" x2={x} y2="57" stroke="#854D0E" strokeWidth="1.5" />
          ))}
          {/* Brass collar & slotted head */}
          <rect x="82" y="30" width="16" height="36" rx="3" fill="#EAB308" stroke="#18181B" strokeWidth="2" />
          <circle cx="110" cy="48" r="16" fill="#FACC15" stroke="#18181B" strokeWidth="2.5" />
          <line x1="97" y1="48" x2="123" y2="48" stroke="#713F12" strokeWidth="3.5" />
          {/* Precision bore hole */}
          <circle cx="110" cy="48" r={Math.min(5.5, 2.2 + (size - 52) * 0.08)} fill="#09090B" />
          {/* Stamped jet size */}
          <text
            x="63"
            y="77"
            textAnchor="middle"
            fill="#FACC15"
            fontSize="13"
            fontWeight="900"
            fontFamily="monospace"
          >
            #{size}
          </text>
        </g>
      );
    }

    case "carburetor": {
      const is19 = part.id === "carb-dellorto-19";
      const is15 = part.id === "carb-dellorto-15";
      return (
        <g>
          {/* Slide tower & throttle cable cap */}
          <rect x="64" y="14" width="28" height="24" rx="4" fill={is19 ? "#52525B" : "#A1A1AA"} stroke="#18181B" strokeWidth="2" />
          <rect x="74" y="7" width="8" height="8" rx="1" fill="#E09F1F" stroke="#18181B" strokeWidth="1.5" />
          {/* Main venturi body */}
          <rect x="44" y="34" width="68" height="30" rx="5" fill="#D4D4D8" stroke="#18181B" strokeWidth="2.5" />
          {/* Intake bell / spigot */}
          <rect x="30" y="38" width="16" height="22" rx="3" fill={is19 ? "#E09F1F" : "#71717A"} stroke="#18181B" strokeWidth="2" />
          <rect x="110" y="39" width="18" height="20" rx="2" fill="#71717A" stroke="#18181B" strokeWidth="2" />
          {/* Float bowl */}
          <path
            d="M 54 64 L 104 64 L 98 84 Q 79 88 60 84 Z"
            fill={is15 || is19 ? "#27272A" : "#A1A1AA"}
            stroke="#18181B"
            strokeWidth="2.5"
          />
          {/* Fuel banjo & idle screw */}
          <circle cx="88" cy="49" r="6" fill={accent} stroke="#18181B" strokeWidth="2" />
          <circle cx="66" cy="49" r="4" fill="#FACC15" stroke="#18181B" strokeWidth="1.5" />
          {/* Bore label */}
          <text x="79" y="78" textAnchor="middle" fill={is19 ? "#E09F1F" : is15 ? "#22D3EE" : "#18181B"} fontSize="10" fontWeight="900" fontFamily="monospace">
            {is19 ? "19MM" : is15 ? "15.15" : "12MM"}
          </text>
        </g>
      );
    }

    case "exhaust": {
      if (isRace) {
        const isMlm = part.id === "pipe-mlm-sidebleed";
        return (
          <g>
            {/* Header flange */}
            <path
              d="M 134 26 Q 130 56 102 62 C 80 68, 66 56, 48 60 L 38 66 L 46 74 C 66 76, 86 84, 108 78 C 134 72, 144 48, 144 26 Z"
              fill="#71717A"
              stroke={isMlm ? "#E09F1F" : "#D4D4D8"}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Welded cone seams */}
            <line x1="116" y1="54" x2="122" y2="73" stroke="#18181B" strokeWidth="2" />
            <line x1="94" y1="62" x2="96" y2="80" stroke="#18181B" strokeWidth="2" />
            <line x1="72" y1="60" x2="70" y2="77" stroke="#18181B" strokeWidth="2" />
            {/* Anodized stinger silencer */}
            <rect
              x="16"
              y="58"
              width="32"
              height="14"
              rx="4"
              fill={isMlm ? "#E09F1F" : "#EF4444"}
              stroke="#18181B"
              strokeWidth="2"
            />
            <rect x="10" y="62" width="7" height="6" rx="1" fill="#27272A" />
          </g>
        );
      }
      if (isPerf) {
        return (
          <g>
            <path
              d="M 138 26 Q 132 58 98 60 L 42 54 L 38 72 L 98 76 Q 142 74 146 28 Z"
              fill="#D4D4D8"
              stroke="#18181B"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <rect x="18" y="53" width="28" height="19" rx="4" fill="#27272A" stroke="#22D3EE" strokeWidth="2" />
          </g>
        );
      }
      return (
        <g>
          <path
            d="M 136 28 Q 130 58 104 60 L 42 60 L 42 70 L 106 70 Q 140 68 144 30 Z"
            fill="#52525B"
            stroke="#18181B"
            strokeWidth="2.5"
          />
          <rect x="22" y="54" width="66" height="22" rx="9" fill="#D4D4D8" stroke="#18181B" strokeWidth="2.5" />
        </g>
      );
    }

    case "cylinder": {
      const finCount = isRace ? 7 : isPerf ? 6 : 5;
      const ccLabel =
        part.id === "cyl-gilardoni-74"
          ? "74CC"
          : part.id === "cyl-treat-70"
            ? "70CC"
            : part.id === "cyl-polini-64"
              ? "64CC"
              : part.id === "cyl-airsal-65"
                ? "65CC"
                : "50CC";
      return (
        <g>
          {/* Cylinder barrel & cooling fins */}
          <rect
            x="44"
            y="22"
            width="64"
            height="58"
            rx="5"
            fill={isRace ? "#27272A" : isPerf ? "#3F3F46" : "#71717A"}
            stroke={accent}
            strokeWidth="2.5"
          />
          {Array.from({ length: finCount }).map((_, idx) => {
            const y = 30 + idx * (44 / Math.max(1, finCount - 1));
            return (
              <line
                key={idx}
                x1={isRace ? 38 : 41}
                y1={y}
                x2={isRace ? 114 : 111}
                y2={y}
                stroke={isRace ? "#E4E4E7" : "#18181B"}
                strokeWidth="2.5"
              />
            );
          })}
          {/* Piston silhouette beside cylinder */}
          <rect x="118" y="42" width="22" height="32" rx="3" fill="#D4D4D8" stroke="#18181B" strokeWidth="2" />
          <line x1="118" y1="49" x2="140" y2="49" stroke="#18181B" strokeWidth="2" />
          <line x1="118" y1="54" x2="140" y2="54" stroke="#18181B" strokeWidth="2" />
          <circle cx="129" cy="64" r="4" fill="#27272A" />
          {/* Displacement badge */}
          <rect x="55" y="10" width="42" height="15" rx="2" fill="#09090B" stroke={accent} strokeWidth="1.5" />
          <text x="76" y="21" textAnchor="middle" fill={accent} fontSize="10" fontWeight="900" fontFamily="monospace">
            {ccLabel}
          </text>
        </g>
      );
    }

    case "air-filter": {
      if (part.id === "filter-velocity-stack") {
        return (
          <g>
            {/* CNC machined aluminum bell mouth */}
            <path
              d="M 46 20 Q 54 34 72 36 L 112 36 L 112 60 L 72 60 Q 54 62 46 76 Q 36 48 46 20 Z"
              fill="#D4D4D8"
              stroke="#E09F1F"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <ellipse cx="46" cy="48" rx="9" ry="26" fill="#18181B" stroke="#A1A1AA" strokeWidth="2" />
            <ellipse cx="48" cy="48" rx="5" ry="16" fill="#09090B" />
            <line x1="82" y1="36" x2="82" y2="60" stroke="#71717A" strokeWidth="2" />
            <line x1="98" y1="36" x2="98" y2="60" stroke="#71717A" strokeWidth="2" />
          </g>
        );
      }
      if (isPerf) {
        return (
          <g>
            {/* Red pleated mesh pod filter */}
            <polygon
              points="44,24 102,32 102,64 44,72"
              fill="#DC2626"
              stroke="#E09F1F"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {[56, 68, 80, 92].map((x) => (
              <line key={x} x1={x} y1="27" x2={x} y2="69" stroke="#7F1D1D" strokeWidth="2.5" />
            ))}
            <rect x="34" y="22" width="12" height="52" rx="3" fill="#E4E4E7" stroke="#18181B" strokeWidth="2" />
            <rect x="102" y="38" width="22" height="20" rx="2" fill="#27272A" stroke="#18181B" strokeWidth="2" />
          </g>
        );
      }
      return (
        <g>
          {/* Stock black silenced air box */}
          <rect x="42" y="24" width="66" height="48" rx="8" fill="#18181B" stroke="#71717A" strokeWidth="2.5" />
          <rect x="52" y="34" width="46" height="28" rx="4" fill="#27272A" stroke="#52525B" strokeWidth="1.5" />
          <rect x="108" y="38" width="18" height="20" rx="2" fill="#3F3F46" stroke="#18181B" strokeWidth="2" />
        </g>
      );
    }

    case "fuel-filter": {
      const isGlass = part.id === "fuel-filter-highflow";
      return (
        <g>
          {/* Fuel hose stubs */}
          <rect x="24" y="44" width="26" height="8" rx="2" fill="#FACC15" stroke="#18181B" strokeWidth="1.5" />
          <rect x="110" y="44" width="26" height="8" rx="2" fill="#FACC15" stroke="#18181B" strokeWidth="1.5" />
          {/* Filter housing */}
          <rect
            x="48"
            y="30"
            width="64"
            height="36"
            rx={isGlass ? 6 : 12}
            fill={isGlass ? "#38BDF8" : "#FEF08A"}
            fillOpacity="0.28"
            stroke={isGlass ? "#E4E4E7" : "#D4D4D8"}
            strokeWidth="2.5"
          />
          {isGlass && (
            <>
              <rect x="48" y="30" width="12" height="36" rx="3" fill="#D4D4D8" stroke="#18181B" strokeWidth="2" />
              <rect x="100" y="30" width="12" height="36" rx="3" fill="#D4D4D8" stroke="#18181B" strokeWidth="2" />
            </>
          )}
          {/* Internal mesh screen */}
          <rect x="66" y="35" width="28" height="26" rx="3" fill="#EA580C" fillOpacity="0.85" stroke="#18181B" strokeWidth="1.5" />
          <line x1="74" y1="35" x2="74" y2="61" stroke="#FACC15" strokeWidth="1.5" />
          <line x1="86" y1="35" x2="86" y2="61" stroke="#FACC15" strokeWidth="1.5" />
        </g>
      );
    }

    case "ignition": {
      if (isRace) {
        return (
          <g>
            {/* HPI Race CDI box + red HT lead */}
            <rect x="34" y="24" width="54" height="48" rx="5" fill="#18181B" stroke="#E09F1F" strokeWidth="2.5" />
            <text x="61" y="46" textAnchor="middle" fill="#E09F1F" fontSize="13" fontWeight="900" fontFamily="monospace">
              CDI
            </text>
            <text x="61" y="60" textAnchor="middle" fill="#A1A1AA" fontSize="9" fontWeight="700" fontFamily="monospace">
              HPI
            </text>
            {/* Inner rotor stator ring */}
            <circle cx="116" cy="48" r="20" fill="#27272A" stroke="#D4D4D8" strokeWidth="2.5" />
            <circle cx="116" cy="48" r="9" fill="#E09F1F" stroke="#18181B" strokeWidth="2" />
            <path d="M 88 38 Q 100 22 114 28" fill="none" stroke="#EF4444" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        );
      }
      return (
        <g>
          {/* Points & condenser stator plate */}
          <circle cx="78" cy="48" r="30" fill="#3F3F46" stroke="#A1A1AA" strokeWidth="2.5" />
          <circle cx="78" cy="48" r="10" fill="#18181B" stroke="#71717A" strokeWidth="2" />
          {/* Condenser can */}
          <rect x="88" y="26" width="12" height="22" rx="4" fill="#D4D4D8" stroke="#18181B" strokeWidth="2" />
          {/* Points arm */}
          <path d="M 56 56 L 70 68 L 92 64" fill="none" stroke="#E09F1F" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    }

    case "intake-gasket": {
      const isFresh = part.id === "gasket-intake-fresh";
      return (
        <g>
          {/* Diamond intake gasket flange */}
          <path
            d="M 42 48 Q 52 24 80 24 Q 108 24 118 48 Q 108 72 80 72 Q 52 72 42 48 Z"
            fill={isFresh ? "#0D9488" : "#A8A29E"}
            stroke="#18181B"
            strokeWidth="2.5"
          />
          {/* Center intake port + 2 bolt holes */}
          <circle cx="80" cy="48" r="14" fill="#0A0908" stroke="#18181B" strokeWidth="2" />
          <circle cx="54" cy="48" r="4.5" fill="#0A0908" stroke="#18181B" strokeWidth="1.5" />
          <circle cx="106" cy="48" r="4.5" fill="#0A0908" stroke="#18181B" strokeWidth="1.5" />
          {isFresh && (
            <circle cx="80" cy="48" r="18" fill="none" stroke="#22D3EE" strokeWidth="1.5" strokeDasharray="3 3" />
          )}
        </g>
      );
    }

    case "clutch": {
      const shoes = isRace ? 3 : 2;
      const springColor =
        part.id === "clutch-blue-springs"
          ? "#38BDF8"
          : isRace
            ? "#E09F1F"
            : "#D4D4D8";
      return (
        <g>
          <circle cx="80" cy="48" r="32" fill="#27272A" stroke="#71717A" strokeWidth="2.5" />
          {Array.from({ length: shoes }).map((_, i) => {
            const angle = (i * 360) / shoes;
            return (
              <g key={i} transform={`rotate(${angle} 80 48)`}>
                <path
                  d="M 62 24 A 26 26 0 0 1 98 24 L 92 34 A 16 16 0 0 0 68 34 Z"
                  fill="#A1A1AA"
                  stroke="#18181B"
                  strokeWidth="2"
                />
                <line x1="66" y1="34" x2="94" y2="34" stroke={springColor} strokeWidth="3.5" strokeDasharray="3 2" />
              </g>
            );
          })}
          <circle cx="80" cy="48" r="10" fill="#18181B" stroke={accent} strokeWidth="2.5" />
        </g>
      );
    }

    case "belt": {
      const isKevlar = part.id === "belt-kevlar-variator";
      return (
        <g>
          {/* Variator V-belt loop */}
          <rect
            x="26"
            y="24"
            width="108"
            height="48"
            rx="24"
            fill="none"
            stroke={isKevlar ? "#E09F1F" : "#3F3F46"}
            strokeWidth="12"
          />
          <rect
            x="26"
            y="24"
            width="108"
            height="48"
            rx="24"
            fill="none"
            stroke="#18181B"
            strokeWidth="5"
            strokeDasharray="6 4"
          />
          {/* Pulley hints */}
          <circle cx="52" cy="48" r="12" fill="#27272A" stroke="#71717A" strokeWidth="2" />
          <circle cx="108" cy="48" r="12" fill="#27272A" stroke="#71717A" strokeWidth="2" />
        </g>
      );
    }
  }
}

export function PartIllustration({ part }: { part: PartSpec }) {
  const accent = getTierAccent(part.visualTag);
  return (
    <div className="relative mb-3 overflow-hidden rounded-[2px] border border-cream/10 bg-[#0A0908]">
      <svg
        viewBox="0 0 160 96"
        role="img"
        aria-label={`${part.name} diagram`}
        className="h-24 w-full"
      >
        <defs>
          <radialGradient id={`glow-${part.id}`} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0A0908" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="160" height="96" fill="#0A0908" />
        <rect width="160" height="96" fill={`url(#glow-${part.id})`} />
        {/* Subtle technical corner ticks */}
        <path d="M 6 14 L 6 6 L 14 6 M 146 6 L 154 6 L 154 14 M 6 82 L 6 90 L 14 90 M 146 90 L 154 90 L 154 82" fill="none" stroke="#2D2923" strokeWidth="1.5" />
        <PartArtwork part={part} />
      </svg>
    </div>
  );
}

export function InstrumentIllustration({
  id,
  name,
}: {
  id: UpgradeId;
  name: string;
}) {
  return (
    <div className="relative mb-3 overflow-hidden rounded-[2px] border border-cream/10 bg-[#0A0908]">
      <svg
        viewBox="0 0 160 90"
        role="img"
        aria-label={`${name} diagram`}
        className="h-20 w-full"
      >
        <rect width="160" height="90" fill="#0A0908" />
        <path d="M 6 14 L 6 6 L 14 6 M 146 6 L 154 6 L 154 14 M 6 76 L 6 84 L 14 84 M 146 84 L 154 84 L 154 76" fill="none" stroke="#2D2923" strokeWidth="1.5" />
        {id === "gauge-tach" && (
          <g>
            <circle cx="80" cy="48" r="30" fill="#18181B" stroke="#E09F1F" strokeWidth="3" />
            <path d="M 58 60 A 24 24 0 1 1 102 60" fill="none" stroke="#52525B" strokeWidth="4" />
            <path d="M 96 32 A 24 24 0 0 1 102 60" fill="none" stroke="#EF4444" strokeWidth="4" />
            <line x1="80" y1="48" x2="98" y2="33" stroke="#E09F1F" strokeWidth="3" strokeLinecap="round" />
            <circle cx="80" cy="48" r="4" fill="#E4E4E7" />
            <text x="80" y="68" textAnchor="middle" fill="#A1A1AA" fontSize="8" fontWeight="900" fontFamily="monospace">
              RPM x1000
            </text>
          </g>
        )}
        {id === "gauge-cht" && (
          <g>
            <rect x="34" y="20" width="66" height="46" rx="5" fill="#18181B" stroke="#22D3EE" strokeWidth="2.5" />
            <rect x="42" y="28" width="50" height="24" rx="2" fill="#083344" />
            <text x="67" y="45" textAnchor="middle" fill="#22D3EE" fontSize="14" fontWeight="900" fontFamily="monospace">
              172°C
            </text>
            <path d="M 100 44 Q 116 44 120 56" fill="none" stroke="#F59E0B" strokeWidth="2.5" />
            <circle cx="126" cy="60" r="11" fill="none" stroke="#E09F1F" strokeWidth="4" />
          </g>
        )}
        {id === "tool-stethoscope" && (
          <g>
            {/* Ear tubes */}
            <path d="M 42 20 Q 34 52 58 60 Q 82 52 74 20" fill="none" stroke="#D4D4D8" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="42" cy="18" r="4.5" fill="#27272A" stroke="#E09F1F" strokeWidth="1.5" />
            <circle cx="74" cy="18" r="4.5" fill="#27272A" stroke="#E09F1F" strokeWidth="1.5" />
            {/* Sound diaphragm & probe rod */}
            <path d="M 58 60 Q 72 74 96 60" fill="none" stroke="#18181B" strokeWidth="5" strokeLinecap="round" />
            <path d="M 58 60 Q 72 74 96 60" fill="none" stroke="#71717A" strokeWidth="2" strokeLinecap="round" />
            <circle cx="102" cy="56" r="9" fill="#3F3F46" stroke="#22D3EE" strokeWidth="2" />
            <line x1="110" y1="51" x2="140" y2="32" stroke="#E4E4E7" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
}
