"use client";

import type { SimBikeMake } from "@/lib/simulator/contract";

export type VisualTier = "stock" | "performance" | "race";

export function BikeFrameGeometry({
  make,
  colorHex,
  accentHex,
}: {
  make: SimBikeMake;
  colorHex: string;
  accentHex: string;
}) {
  if (make === "honda-hobbit") {
    return (
      <g>
        {/* Curved painted rear fender & taillight */}
        <path
          d="M 102 312 Q 154 232 248 256"
          fill="none"
          stroke={colorHex}
          strokeWidth="12"
          strokeLinecap="round"
        />
        <rect x="92" y="258" width="20" height="18" rx="3" fill="#DC2626" stroke="#18181B" strokeWidth="2.5" />
        {/* Signature wrap-around chrome rear luggage rack */}
        <path
          d="M 106 226 L 234 226 M 126 226 L 106 272 L 194 276 L 222 226"
          fill="none"
          stroke="#E4E4E7"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Chunky shrouded Honda Hobbit rear shocks (cream/silver upper covers) */}
        <line x1="170" y1="326" x2="226" y2="232" stroke="#D4D4D8" strokeWidth="7" strokeLinecap="round" />
        <line x1="196" y1="282" x2="224" y2="235" stroke="#F4F4F5" strokeWidth="13" strokeLinecap="round" />
        <line x1="196" y1="282" x2="224" y2="235" stroke="#18181B" strokeWidth="2" />
        {/* Iconic long silver vented horizontal PA50 variator / belt-drive swingarm housing */}
        <path
          d="M 150 322 Q 150 304 176 304 L 364 314 Q 382 318 382 336 Q 382 354 360 356 L 176 360 Q 150 358 150 338 Z"
          fill="#A1A1AA"
          stroke="#18181B"
          strokeWidth="3.5"
        />
        {/* Variator cooling louvers & rear clutch housing */}
        {[236, 250, 264, 278, 292, 306].map((vx) => (
          <line key={vx} x1={vx} y1="324" x2={vx} y2="344" stroke="#3F3F46" strokeWidth="3" strokeLinecap="round" />
        ))}
        <circle cx="178" cy="333" r="18" fill="#71717A" stroke="#18181B" strokeWidth="2.5" />
        <circle cx="352" cy="335" r="14" fill="#52525B" stroke="#18181B" strokeWidth="2.5" />
        {/* Rear painted U-frame sweep up to seat/subframe */}
        <path
          d="M 224 226 L 266 226 L 306 286 Q 320 304 352 304 L 424 304 L 542 170 L 528 154 L 414 282 L 346 282 Q 326 282 316 266 L 274 222 L 224 222 Z"
          fill={colorHex}
          stroke="#18181B"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Signature WHITE / CREAM plastic Hobbit downtube leg-shield & flat footboard */}
        <path
          d="M 326 290 L 424 290 L 528 176 L 544 190 L 434 310 L 326 310 Z"
          fill="#FAFAF9"
          stroke="#18181B"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Subtle HONDA downtube stripe */}
        <path d="M 438 280 L 516 196" stroke="#18181B" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
        <rect x="336" y="295" width="84" height="6" rx="2" fill="#D4D4D8" />
        {/* Signature Hobbit sloped chunky black solo saddle */}
        <path
          d="M 198 186 Q 222 178 242 192 L 310 202 Q 318 208 310 226 L 200 226 Q 192 212 198 186 Z"
          fill="#18181B"
          stroke="#52525B"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Painted Hobbit front forks & front fender */}
        <line x1="542" y1="150" x2="624" y2="336" stroke="#E4E4E7" strokeWidth="9" strokeLinecap="round" />
        <line x1="544" y1="156" x2="588" y2="256" stroke={colorHex} strokeWidth="14" strokeLinecap="round" />
        {/* Front rectangular Honda horn/emblem plate on fork crown */}
        <rect x="546" y="168" width="18" height="30" rx="3" fill={colorHex} stroke="#18181B" strokeWidth="2.5" />
        <line x1="550" y1="180" x2="560" y2="180" stroke="#18181B" strokeWidth="2" />
        <line x1="550" y1="186" x2="560" y2="186" stroke="#18181B" strokeWidth="2" />
        {/* Front fender */}
        <path
          d="M 556 278 Q 624 238 686 286"
          fill="none"
          stroke={colorHex}
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Tall swept chrome cruiser handlebars */}
        <path
          d="M 542 150 L 520 84 L 474 88"
          fill="none"
          stroke="#E4E4E7"
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="458" y="81" width="28" height="13" rx="6" fill="#18181B" stroke="#71717A" strokeWidth="2" />
        {/* Iconic body-color hooded rectangular retro Hobbit headlight */}
        <path
          d="M 552 132 L 588 136 L 592 164 L 552 166 Z"
          fill={colorHex}
          stroke="#18181B"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="582" y="139" width="11" height="22" rx="2" fill="#FEF08A" stroke="#18181B" strokeWidth="2" />
        {/* Amber front turn indicator */}
        <circle cx="562" cy="176" r="6" fill="#F59E0B" stroke="#18181B" strokeWidth="2" />
      </g>
    );
  }

  if (make === "derbi-variant") {
    return (
      <g>
        {/* Rear curved body-color fender & boxy red taillight */}
        <path
          d="M 96 314 Q 146 232 238 248"
          fill="none"
          stroke={colorHex}
          strokeWidth="12"
          strokeLinecap="round"
        />
        <rect x="94" y="246" width="22" height="26" rx="3" fill="#DC2626" stroke="#18181B" strokeWidth="2.5" />
        {/* Rear swingarm */}
        <path d="M 164 336 L 348 334" stroke="#27272A" strokeWidth="12" strokeLinecap="round" />
        {/* Dual angled silver coil shocks */}
        <line x1="170" y1="324" x2="224" y2="238" stroke="#D4D4D8" strokeWidth="7" strokeLinecap="round" />
        <line x1="178" y1="312" x2="216" y2="250" stroke="#18181B" strokeWidth="9.5" strokeDasharray="4 4" />
        {/* Iconic Derbi Variant SL deep step-through monocoque + boxy trapezoidal rear tank body */}
        <path
          d="M 200 226 L 336 226 L 368 292 L 454 292 Q 480 292 496 266 L 542 156 L 560 166 L 512 280 Q 492 316 454 316 L 266 316 L 246 296 L 210 248 Z"
          fill={colorHex}
          stroke="#18181B"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Stamped parallel ribs along the steep diagonal downtube & lower rail */}
        <path
          d="M 358 302 L 456 302 Q 484 302 500 274 L 546 168"
          fill="none"
          stroke={accentHex}
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* Signature DERBI SL laurel crest badge on the boxy rear enclosure */}
        <circle cx="292" cy="264" r="14" fill="none" stroke={accentHex} strokeWidth="2.5" opacity="0.9" />
        <text
          x="292"
          y="268"
          textAnchor="middle"
          fill={accentHex}
          fontSize="11"
          fontWeight="900"
          fontFamily="sans-serif"
        >
          SL
        </text>
        {/* Lower rail DERBI bar stripe */}
        <rect x="292" y="298" width="56" height="8" rx="2" fill="#18181B" />
        {/* Long flat black Derbi Variant bench seat */}
        <path
          d="M 184 202 Q 198 192 222 198 L 344 202 Q 350 206 346 226 L 194 226 Q 180 220 184 202 Z"
          fill="#18181B"
          stroke="#52525B"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Front telescopic fork with signature BLACK FORK GAITERS */}
        <line x1="546" y1="150" x2="624" y2="336" stroke="#E4E4E7" strokeWidth="9" strokeLinecap="round" />
        <line x1="556" y1="176" x2="594" y2="266" stroke="#18181B" strokeWidth="16" strokeLinecap="round" />
        <line x1="558" y1="184" x2="592" y2="262" stroke="#3F3F46" strokeWidth="14" strokeDasharray="4 4" />
        <rect x="548" y="176" width="8" height="20" rx="2" fill="#F59E0B" stroke="#18181B" strokeWidth="1.5" />
        {/* Curved body-color front fender & silver stay */}
        <path
          d="M 556 278 Q 624 238 686 286"
          fill="none"
          stroke={colorHex}
          strokeWidth="10"
          strokeLinecap="round"
        />
        <line x1="572" y1="286" x2="624" y2="336" stroke="#D4D4D8" strokeWidth="3" />
        {/* Low-swept black handlebars */}
        <path
          d="M 544 150 L 520 116 L 466 122"
          fill="none"
          stroke="#27272A"
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="452" y="115" width="28" height="13" rx="6" fill="#18181B" stroke="#71717A" strokeWidth="2" />
        {/* Classic round chrome headlight */}
        <circle cx="574" cy="152" r="18" fill="#D4D4D8" stroke="#18181B" strokeWidth="3" />
        <path d="M 584 137 A 16 16 0 0 1 584 167 Z" fill="#FEF08A" />
      </g>
    );
  }

  if (make === "tomos-a35") {
    return (
      <g>
        {/* Rear curved fender & chrome rear rack */}
        <path
          d="M 102 308 Q 158 232 248 256"
          fill="none"
          stroke={colorHex}
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d="M 110 238 L 216 238 L 204 264 L 124 264"
          fill="none"
          stroke="#D4D4D8"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        <rect x="96" y="256" width="18" height="18" rx="3" fill="#DC2626" stroke="#18181B" strokeWidth="2" />
        {/* Boxy rear swingarm & angled silver coil shocks */}
        <path d="M 164 336 L 354 334" stroke="#A1A1AA" strokeWidth="12" strokeLinecap="round" />
        <line x1="170" y1="324" x2="246" y2="238" stroke="#E4E4E7" strokeWidth="7" strokeLinecap="round" />
        <line x1="180" y1="312" x2="236" y2="250" stroke="#18181B" strokeWidth="9" strokeDasharray="4 4" />
        {/* Angled seat-post tower */}
        <path
          d="M 264 232 L 294 232 L 330 292 L 298 292 Z"
          fill={colorHex}
          stroke="#18181B"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Iconic Tomos A35 straight box-section diagonal fuel-tank backbone */}
        <path
          d="M 382 288 L 530 156 L 552 178 L 414 312 L 218 308 L 212 282 L 382 286 Z"
          fill={colorHex}
          stroke="#18181B"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Horizontal A35 side-cover trim & chrome gas cap */}
        <rect x="234" y="290" width="146" height="8" rx="2" fill={accentHex} opacity="0.85" />
        <circle cx="516" cy="168" r="7" fill="#E4E4E7" stroke="#18181B" strokeWidth="2.5" />
        {/* Sculpted black Tomos moped saddle */}
        <path
          d="M 206 202 Q 258 190 318 204 L 310 234 L 210 232 Z"
          fill="#18181B"
          stroke="#52525B"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Front telescopic forks with accordion rubber gaiters */}
        <line x1="546" y1="150" x2="624" y2="336" stroke="#E4E4E7" strokeWidth="9.5" strokeLinecap="round" />
        <line x1="564" y1="194" x2="588" y2="250" stroke="#18181B" strokeWidth="15" strokeLinecap="round" />
        <line x1="566" y1="198" x2="586" y2="246" stroke="#52525B" strokeWidth="13" strokeDasharray="3 3" />
        {/* Body-color front fender & silver stay */}
        <path
          d="M 556 276 Q 624 236 686 284"
          fill="none"
          stroke={colorHex}
          strokeWidth="10"
          strokeLinecap="round"
        />
        <line x1="572" y1="286" x2="624" y2="336" stroke="#D4D4D8" strokeWidth="3" />
        {/* Handlebars */}
        <path
          d="M 544 150 L 524 98 L 484 100"
          fill="none"
          stroke="#27272A"
          strokeWidth="7.5"
          strokeLinecap="round"
        />
        <rect x="466" y="93" width="28" height="13" rx="6" fill="#18181B" stroke="#71717A" strokeWidth="2" />
        {/* Signature Tomos A35 aerodynamic curved front headlight fairing / cowl */}
        <path
          d="M 538 106 Q 584 120 594 176 L 556 184 L 542 152 Z"
          fill={colorHex}
          stroke="#18181B"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <polygon points="582,146 593,149 590,174 580,173" fill="#FEF08A" stroke="#18181B" strokeWidth="1.5" />
        <rect x="562" y="160" width="12" height="8" rx="2" fill="#F59E0B" stroke="#18181B" strokeWidth="1.5" />
      </g>
    );
  }

  // Authentic Puch Maxi
  return (
    <g>
      <path
        d="M 96 312 Q 148 228 248 250"
        fill="none"
        stroke={colorHex}
        strokeWidth="13"
        strokeLinecap="round"
      />
      <polygon points="94,252 118,248 116,272 90,268" fill="#18181B" stroke="#18181B" strokeWidth="2" />
      <rect x="92" y="253" width="8" height="14" rx="1" fill="#DC2626" />
      <path
        d="M 104 226 L 204 226 M 114 226 L 128 256 L 194 256 L 200 226"
        fill="none"
        stroke="#E4E4E7"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M 164 336 L 348 334" stroke={colorHex} strokeWidth="11" strokeLinecap="round" />
      <line x1="168" y1="326" x2="228" y2="238" stroke="#27272A" strokeWidth="7" strokeLinecap="round" />
      <line x1="176" y1="314" x2="220" y2="250" stroke="#18181B" strokeWidth="10" strokeDasharray="4 4" />
      <path
        d="M 218 232 L 294 232 L 320 288 L 404 288 L 534 156 L 552 186 L 424 318 L 284 318 L 214 252 Z"
        fill={colorHex}
        stroke="#18181B"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M 224 248 L 284 304 L 408 304"
        fill="none"
        stroke={accentHex}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M 432 268 L 516 188 L 525 198 L 441 278 Z" fill="#18181B" />
      <circle cx="514" cy="170" r="8" fill="#E4E4E7" stroke="#18181B" strokeWidth="2.5" />
      <path
        d="M 196 196 Q 214 188 232 198 L 326 202 Q 332 212 322 232 L 200 232 Q 190 218 196 196 Z"
        fill="#18181B"
        stroke="#52525B"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <line x1="546" y1="150" x2="624" y2="336" stroke="#E4E4E7" strokeWidth="9.5" strokeLinecap="round" />
      <line x1="548" y1="158" x2="588" y2="254" stroke={colorHex} strokeWidth="14" strokeLinecap="round" />
      <rect x="556" y="176" width="12" height="16" rx="2" fill="#F59E0B" stroke="#18181B" strokeWidth="1.5" />
      <path
        d="M 556 276 Q 624 236 686 286"
        fill="none"
        stroke="#18181B"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d="M 556 276 Q 624 236 686 286"
        fill="none"
        stroke="#3F3F46"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <line x1="572" y1="288" x2="624" y2="336" stroke="#D4D4D8" strokeWidth="3" />
      <path
        d="M 544 150 L 520 82 L 474 86"
        fill="none"
        stroke="#E4E4E7"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="458" y="79" width="28" height="13" rx="6" fill="#18181B" stroke="#71717A" strokeWidth="2" />
      <rect x="546" y="128" width="22" height="14" rx="4" fill="#18181B" stroke="#A1A1AA" strokeWidth="2" />
      <circle cx="574" cy="154" r="18" fill="#18181B" stroke="#E4E4E7" strokeWidth="3.5" />
      <path d="M 584 139 A 16 16 0 0 1 584 169 Z" fill="#FEF08A" />
    </g>
  );
}

export interface MopedPreviewSvgProps {
  idPrefix: string;
  make: SimBikeMake;
  colorHex: string;
  accentHex: string;
  exhaustVisual?: VisualTier;
  cylinderVisual?: VisualTier;
  airFilterVisual?: VisualTier;
  label: string;
  className?: string;
}

/**
 * Compact side-view moped preview used on Craigslist classifieds and fleet cards.
 * Uses the exact same authentic frame geometry and visual upgrade tiers as the Garage Workbench.
 */
export function MopedPreviewSvg({
  idPrefix,
  make,
  colorHex,
  accentHex,
  exhaustVisual = "stock",
  cylinderVisual = "stock",
  airFilterVisual = "stock",
  label,
  className = "h-40 w-full",
}: MopedPreviewSvgProps) {
  const gridId = `${idPrefix}-grid`;
  const glowId = `${idPrefix}-glow`;
  const chromeId = `${idPrefix}-chrome`;
  const raceId = `${idPrefix}-race`;

  return (
    <svg
      viewBox="50 58 680 375"
      role="img"
      aria-label={label}
      className={className}
    >
      <defs>
        <pattern id={gridId} width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#26221B" strokeWidth="1" />
        </pattern>
        <radialGradient id={glowId} cx="50%" cy="62%" r="50%">
          <stop offset="0%" stopColor={colorHex} stopOpacity="0.22" />
          <stop offset="65%" stopColor="#E09F1F" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={chromeId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F4F4F5" />
          <stop offset="45%" stopColor="#A1A1AA" />
          <stop offset="100%" stopColor="#3F3F46" />
        </linearGradient>
        <linearGradient id={raceId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#52525B" />
          <stop offset="35%" stopColor="#D4D4D8" />
          <stop offset="65%" stopColor="#71717A" />
          <stop offset="100%" stopColor="#27272A" />
        </linearGradient>
      </defs>

      {/* Dark showroom bay + subtle blueprint grid */}
      <rect x="50" y="58" width="680" height="375" fill="#0B0A09" />
      <rect x="50" y="58" width="680" height="352" fill={`url(#${gridId})`} />
      <ellipse cx="390" cy="310" rx="280" ry="155" fill={`url(#${glowId})`} />

      {/* Ground line & shadow */}
      <ellipse cx="392" cy="408" rx="265" ry="11" fill="#000000" opacity="0.65" />
      <line x1="72" y1="410" x2="708" y2="410" stroke="#3F3A32" strokeWidth="2" />

      {/* Center kickstand */}
      <path
        d="M 358 352 L 336 408 M 368 352 L 382 408"
        stroke="#71717A"
        strokeWidth="5.5"
        strokeLinecap="round"
      />

      {/* Wheels */}
      {[
        { cx: 164, cy: 336, isRear: true },
        { cx: 624, cy: 336, isRear: false },
      ].map(({ cx, cy, isRear }) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r="72" fill="#111114" stroke="#27272A" strokeWidth="4" />
          <circle cx={cx} cy={cy} r="54" fill="none" stroke="#E4E4E7" strokeWidth="6" />
          {make === "tomos-a35"
            ? [0, 72, 144, 216, 288].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <line
                    key={deg}
                    x1={cx}
                    y1={cy}
                    x2={cx + Math.cos(rad) * 51}
                    y2={cy + Math.sin(rad) * 51}
                    stroke="#D4D4D8"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                );
              })
            : [0, 30, 60, 90, 120, 150].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const dx = Math.cos(rad) * 52;
                const dy = Math.sin(rad) * 52;
                return (
                  <line
                    key={deg}
                    x1={cx - dx}
                    y1={cy - dy}
                    x2={cx + dx}
                    y2={cy + dy}
                    stroke="#71717A"
                    strokeWidth="2"
                  />
                );
              })}
          {isRear && (
            <circle
              cx={cx}
              cy={cy}
              r="24"
              fill="#27272A"
              stroke="#A1A1AA"
              strokeWidth="3"
              strokeDasharray="4 3"
            />
          )}
          <circle cx={cx} cy={cy} r="13" fill="#18181B" stroke="#E09F1F" strokeWidth="3" />
        </g>
      ))}

      {/* Drive chain */}
      <line x1="164" y1="316" x2="348" y2="328" stroke="#A1A1AA" strokeWidth="3" strokeDasharray="5 3" />
      <line x1="164" y1="354" x2="348" y2="348" stroke="#71717A" strokeWidth="3" strokeDasharray="5 3" />

      {/* Exhaust */}
      {exhaustVisual === "race" ? (
        <g>
          <path
            d="M 456 326 C 446 376, 396 396, 338 386 C 282 376, 250 364, 212 368 L 194 378 L 210 388 C 254 388, 294 404, 348 408 C 414 410, 464 382, 472 330 Z"
            fill={`url(#${raceId})`}
            stroke="#E09F1F"
            strokeWidth="3"
          />
          <line x1="398" y1="376" x2="404" y2="399" stroke="#18181B" strokeWidth="2.5" />
          <line x1="348" y1="386" x2="350" y2="408" stroke="#18181B" strokeWidth="2.5" />
          <rect x="118" y="364" width="82" height="20" rx="6" fill="#E09F1F" stroke="#18181B" strokeWidth="3" />
        </g>
      ) : exhaustVisual === "performance" ? (
        <g>
          <path
            d="M 456 326 Q 438 384 364 384 L 222 374 L 160 368 L 160 388 L 224 394 L 368 400 Q 454 398 470 330 Z"
            fill={`url(#${chromeId})`}
            stroke="#18181B"
            strokeWidth="3"
          />
          <rect x="136" y="366" width="52" height="22" rx="5" fill="#27272A" stroke="#E09F1F" strokeWidth="2.5" />
        </g>
      ) : (
        <g>
          <path
            d="M 458 326 Q 446 376 390 378 L 184 378 L 184 394 L 392 394 Q 460 392 470 330 Z"
            fill="#3F3F46"
            stroke="#18181B"
            strokeWidth="3"
          />
          <rect x="166" y="374" width="126" height="24" rx="10" fill={`url(#${chromeId})`} stroke="#18181B" strokeWidth="3" />
        </g>
      )}

      {/* Make-specific frame */}
      <BikeFrameGeometry make={make} colorHex={colorHex} accentHex={accentHex} />

      {/* Engine case */}
      <g>
        <rect x="332" y="302" width="104" height="56" rx="14" fill="#52525B" stroke="#18181B" strokeWidth="3.5" />
        <circle cx="356" cy="332" r="22" fill="#3F3F46" stroke="#D4D4D8" strokeWidth="2.5" />
        <circle cx="356" cy="332" r="8" fill="#18181B" />
        <circle cx="408" cy="332" r="20" fill="#27272A" stroke="#A1A1AA" strokeWidth="2.5" />
        <circle cx="408" cy="332" r="6" fill="#E09F1F" />
        <line x1="356" y1="332" x2="326" y2="372" stroke="#E4E4E7" strokeWidth="6" strokeLinecap="round" />
        <rect x="308" y="368" width="28" height="10" rx="3" fill="#18181B" stroke="#A1A1AA" strokeWidth="2" />
      </g>

      {/* Cylinder */}
      {cylinderVisual === "race" ? (
        <g>
          <rect x="426" y="264" width="68" height="62" rx="6" fill="#27272A" stroke="#E09F1F" strokeWidth="3" />
          {[273, 282, 291, 300, 309, 318].map((y) => (
            <line key={y} x1="422" y1={y} x2="498" y2={y} stroke="#E4E4E7" strokeWidth="3" />
          ))}
          <polygon points="488,266 510,276 510,316 488,324" fill="#52525B" stroke="#E09F1F" strokeWidth="2.5" />
        </g>
      ) : cylinderVisual === "performance" ? (
        <g>
          <rect x="426" y="272" width="60" height="52" rx="5" fill="#3F3F46" stroke="#E4E4E7" strokeWidth="2.5" />
          {[281, 290, 299, 308, 317].map((y) => (
            <line key={y} x1="424" y1={y} x2="488" y2={y} stroke="#D4D4D8" strokeWidth="2.5" />
          ))}
          <rect x="484" y="276" width="16" height="44" rx="3" fill="#71717A" stroke="#18181B" strokeWidth="2" />
        </g>
      ) : (
        <g>
          <rect x="426" y="280" width="52" height="42" rx="4" fill="#71717A" stroke="#18181B" strokeWidth="2.5" />
          {[288, 297, 306, 315].map((y) => (
            <line key={y} x1="426" y1={y} x2="478" y2={y} stroke="#18181B" strokeWidth="2.5" />
          ))}
          <rect x="476" y="283" width="14" height="36" rx="3" fill="#A1A1AA" stroke="#18181B" strokeWidth="2" />
        </g>
      )}

      {/* Plug, carb & air filter */}
      <g>
        <line x1="490" y1="286" x2="508" y2="268" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
        <path d="M 504 272 L 516 258 Q 524 238 494 224" fill="none" stroke="#EF4444" strokeWidth="5" strokeLinecap="round" />
        <rect x="362" y="274" width="34" height="36" rx="4" fill="#D4D4D8" stroke="#18181B" strokeWidth="2.5" />
        {airFilterVisual === "performance" || airFilterVisual === "race" ? (
          <g>
            <polygon points="362,280 326,272 322,304 362,300" fill="#DC2626" stroke="#E09F1F" strokeWidth="2.5" />
            <rect x="318" y="272" width="7" height="32" rx="2" fill="#E4E4E7" />
          </g>
        ) : (
          <rect x="324" y="272" width="38" height="32" rx="5" fill="#18181B" stroke="#52525B" strokeWidth="2.5" />
        )}
      </g>
    </svg>
  );
}
