"use client";

import type { SimBikeMake } from "../contract";

export type VisualTier = "stock" | "performance" | "race";

export interface SharedBikeRenderOptions {
  make: SimBikeMake;
  colorHex: string;
  accentHex: string;
  cylinderVisual: VisualTier;
  exhaustVisual: VisualTier;
  airFilterVisual?: VisualTier;
  wheelAngle: number;
  rearWheelAngle?: number;
  pedalAngle?: number;
  isNight?: boolean;
  /** Uniform scale multiplier (1.0 = Tuning Rides canonical size). */
  scale?: number;
  /** Vertical suspension bounce offset (in canonical bike units). */
  bounce?: number;
  /** Engine vibration offset (in canonical bike units). */
  engineVib?: number;
  /** Cylinder head temp (°C) for hot glow & heat shimmer. */
  chtC?: number;
  /** Show heat shimmer off cylinder when chtC > 180. */
  showHeatShimmer?: boolean;
  /** Elapsed time (s) for heat shimmer & animation. */
  elapsedSec?: number;
  /** Detonation flash remaining (0..0.14s). */
  detonationFlashSec?: number;
  /** Exhaust backfire pop remaining (0..0.085s). */
  backfireTimerSec?: number;
  /** Draw ground contact shadow beneath tires. */
  drawShadow?: boolean;
  /** Scale multiplier for ground shadow width (e.g. shrinks during wheelie). */
  shadowScaleX?: number;
  /** Rider posture & controls. */
  tuck?: boolean;
  pedaling?: boolean;
  choke?: boolean;
  clutchPulled?: boolean;
  killSwitchActive?: boolean;
  /** Hide the rider (e.g. during Street Runner crash tumble). */
  hideRider?: boolean;
  /** Override helmet color (defaults to PCA Gold #FFD700). */
  helmetColorHex?: string;
  /** Optional floating label pill above helmet (used on Drag Strip). */
  tag?: string;
  tagColor?: string;
}

export interface SharedRiderOptions {
  bikeMake: SimBikeMake;
  pedalAngle?: number;
  tuck?: boolean;
  pedaling?: boolean;
  choke?: boolean;
  clutchPulled?: boolean;
  killSwitchActive?: boolean;
  tumbling?: boolean;
  helmetColorHex?: string;
  tag?: string;
  tagColor?: string;
}

/**
 * Canonical exhaust stinger tip offset in Tuning Rides local coordinates
 * (origin = ground contact centered between wheels, +x = right, -y = up).
 */
export function getSharedExhaustTipOffset(
  exhaustVisual: VisualTier,
): { x: number; y: number } {
  if (exhaustVisual === "stock") {
    return { x: -46, y: -15 };
  }
  return { x: -56, y: -24.5 };
}

/**
 * Single source of truth for Canvas 2D moped + rider rendering across
 * Tuning Rides, Street Runner, and 510 Underground Drag Strip.
 * Matches the Garage Workbench visual details (make-accurate frames,
 * Tomos A35 5-spoke mag wheels, air filter visual, cylinder & pipe tiers).
 */
export function drawSharedMopedCanvas(
  ctx: CanvasRenderingContext2D,
  opts: SharedBikeRenderOptions,
): void {
  const scale = opts.scale ?? 1;
  const bounce = opts.bounce ?? 0;
  const engineVib = opts.engineVib ?? 0;
  const chtC = opts.chtC ?? 90;
  const isNight = opts.isNight ?? false;
  const rearAngle = opts.rearWheelAngle ?? opts.wheelAngle;

  const rearX = -32;
  const frontX = 34;
  const wheelY = -17;
  const wheelR = 17;

  ctx.save();
  if (scale !== 1) {
    ctx.scale(scale, scale);
  }

  // Ground shadow
  if (opts.drawShadow !== false) {
    const sx = opts.shadowScaleX ?? 1;
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 2, 54 * sx, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wheels (Tomos A35 uses cast 5-spoke alloy mags; others use wire spokes)
  const isMagWheel = opts.make === "tomos-a35";
  drawWheel(ctx, rearX, wheelY, wheelR, rearAngle, isMagWheel);
  drawWheel(ctx, frontX, wheelY, wheelR, opts.wheelAngle, isMagWheel);

  ctx.save();
  ctx.translate(0, bounce);

  // Frame/Swingarm draws BEFORE Air Filter & Cylinder, which draw BEFORE Exhaust
  drawFrameByMake(ctx, opts.make, opts.colorHex, opts.accentHex, isNight);

  // Air Filter (matches Garage Workbench stock airbox / red mesh pod / CNC velocity stack)
  drawAirFilter(ctx, opts.airFilterVisual ?? "stock", engineVib);

  // Cylinder head & block
  drawCylinder(
    ctx,
    opts.cylinderVisual,
    chtC,
    engineVib,
    opts.detonationFlashSec ?? 0,
  );

  // Exhaust pipe sits naturally outside frame & cylinder
  drawExhaust(ctx, opts.exhaustVisual, engineVib, opts.backfireTimerSec ?? 0);

  // Animated pedals & rider
  if (!opts.hideRider) {
    drawSharedRiderFigure(ctx, {
      bikeMake: opts.make,
      pedalAngle: opts.pedalAngle,
      tuck: opts.tuck,
      pedaling: opts.pedaling,
      choke: opts.choke,
      clutchPulled: opts.clutchPulled,
      killSwitchActive: opts.killSwitchActive,
      helmetColorHex: opts.helmetColorHex,
      tag: opts.tag,
      tagColor: opts.tagColor,
    });
  }

  // Optional high-contrast heat shimmer off cylinder head when CHT > 180C
  if (opts.showHeatShimmer && chtC > 180) {
    drawHeatShimmer(ctx, chtC, opts.elapsedSec ?? 0);
  }

  ctx.restore();
  ctx.restore();
}

function drawWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  angle: number,
  isMagWheel: boolean,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Tire
  ctx.fillStyle = "#18181B";
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rim
  ctx.fillStyle = isMagWheel ? "#27272A" : "#E4E4E7";
  ctx.beginPath();
  ctx.arc(0, 0, r - 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Spinning spokes (cast alloy 5-spoke mags on Tomos A35 vs wire spokes on others)
  ctx.rotate(angle);
  if (isMagWheel) {
    ctx.strokeStyle = "#D4D4D8";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r - 5.5), Math.sin(a) * (r - 5.5));
      ctx.stroke();
    }
    // Outer alloy rim lip
    ctx.strokeStyle = "#D4D4D8";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r - 5, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#52525B";
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
      ctx.stroke();
    }
  }

  // Center hub
  ctx.fillStyle = "#FFD700";
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawAirFilter(
  ctx: CanvasRenderingContext2D,
  visual: VisualTier,
  vib: number,
): void {
  ctx.save();
  ctx.translate(0, vib * 0.6);
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 2;

  if (visual === "stock") {
    // Black OEM plastic airbox behind carb
    ctx.fillStyle = "#18181B";
    ctx.beginPath();
    ctx.roundRect(-8, -32, 11, 9, 2);
    ctx.fill();
    ctx.stroke();
  } else if (visual === "performance") {
    // High-flow red pleated mesh pod filter with gold trim collar
    ctx.fillStyle = "#DC2626";
    ctx.beginPath();
    ctx.moveTo(4, -29);
    ctx.lineTo(-9, -32);
    ctx.lineTo(-10, -23);
    ctx.lineTo(4, -25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pleat lines
    ctx.strokeStyle = "#7F1D1D";
    ctx.lineWidth = 1.2;
    for (const px of [-6, -3, 0]) {
      ctx.beginPath();
      ctx.moveTo(px, -31);
      ctx.lineTo(px, -24);
      ctx.stroke();
    }

    // Gold end-cap
    ctx.fillStyle = "#FFD700";
    ctx.strokeStyle = "#09090B";
    ctx.lineWidth = 1.5;
    ctx.fillRect(-11, -32, 3, 9);
    ctx.strokeRect(-11, -32, 3, 9);
  } else {
    // CNC aluminum velocity stack bell
    ctx.fillStyle = "#E4E4E7";
    ctx.beginPath();
    ctx.moveTo(4, -29);
    ctx.lineTo(-6, -31);
    ctx.lineTo(-10, -34);
    ctx.lineTo(-10, -21);
    ctx.lineTo(-6, -24);
    ctx.lineTo(4, -25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark intake throat
    ctx.fillStyle = "#09090B";
    ctx.beginPath();
    ctx.ellipse(-9.5, -27.5, 2, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawExhaust(
  ctx: CanvasRenderingContext2D,
  visual: VisualTier,
  vib: number,
  backfireTimerSec: number,
): void {
  ctx.save();
  ctx.translate(0, vib * 0.5);
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 2.5;

  if (visual === "stock") {
    // Classic straight cigar muffler
    ctx.fillStyle = "#3F3F46";
    ctx.beginPath();
    ctx.moveTo(6, -18);
    ctx.lineTo(-46, -18);
    ctx.lineTo(-46, -12);
    ctx.lineTo(8, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Expansion chamber (chrome/silver for performance, stealth black + gold for race)
    ctx.fillStyle = visual === "race" ? "#27272A" : "#D4D4D8";
    ctx.beginPath();
    ctx.moveTo(8, -20);
    ctx.lineTo(-4, -14);
    ctx.lineTo(-26, -11);
    ctx.lineTo(-40, -17);
    ctx.lineTo(-42, -23);
    ctx.lineTo(-24, -21);
    ctx.lineTo(-4, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stinger silencer
    ctx.fillStyle = visual === "race" ? "#FFD700" : "#52525B";
    ctx.fillRect(-56, -28, 16, 7);
    ctx.strokeRect(-56, -28, 16, 7);
  }

  // Brief orange/blue flame pop at exhaust stinger tip on throttle-chop / misfire
  if (backfireTimerSec > 0) {
    const progress = backfireTimerSec / 0.085;
    const tip = getSharedExhaustTipOffset(visual);
    const flameLen = 10 + progress * 11;

    ctx.save();
    ctx.globalAlpha = Math.min(1, progress * 1.25);
    ctx.fillStyle = "#F97316";
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y - 4);
    ctx.lineTo(tip.x - flameLen, tip.y);
    ctx.lineTo(tip.x, tip.y + 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#38BDF8";
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y - 2);
    ctx.lineTo(tip.x - flameLen * 0.55, tip.y);
    ctx.lineTo(tip.x, tip.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawCylinder(
  ctx: CanvasRenderingContext2D,
  visual: VisualTier,
  chtC: number,
  vib: number,
  detonationFlashSec: number,
): void {
  const isBigKit = visual !== "stock";
  const cylW = isBigKit ? 18 : 13;
  const cylH = isBigKit ? 16 : 12;
  const cx = 6;
  const cy = -28 + vib;

  ctx.save();
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 2.5;

  // Hot cylinder glow when approaching/in seizure range
  if (chtC > 195) {
    ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
    ctx.beginPath();
    ctx.arc(cx + cylW / 2, cy + cylH / 2, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle =
    chtC > 210
      ? "#EA580C"
      : visual === "race"
        ? "#FFD700"
        : isBigKit
          ? "#E4E4E7"
          : "#71717A";
  ctx.fillRect(cx, cy, cylW, cylH);
  ctx.strokeRect(cx, cy, cylW, cylH);

  // Cooling fins
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 1.5;
  const finCount = isBigKit ? 4 : 3;
  for (let i = 1; i <= finCount; i++) {
    const fy = cy + (cylH / (finCount + 1)) * i;
    ctx.beginPath();
    ctx.moveTo(cx + 1, fy);
    ctx.lineTo(cx + cylW - 1, fy);
    ctx.stroke();
  }

  // Sharp white-gold detonation flash ring at cylinder head (~140ms)
  if (detonationFlashSec > 0) {
    const remain = Math.min(1, detonationFlashSec / 0.14);
    const expand = 1 - remain;
    const headX = cx + cylW * 0.55;
    const headY = cy + 3;
    const radius = 9 + expand * 12;

    ctx.save();
    ctx.globalAlpha = remain;
    ctx.strokeStyle = "#FFD700";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(headX, headY, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(headX, headY, radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawFrameByMake(
  ctx: CanvasRenderingContext2D,
  make: SimBikeMake,
  colorHex: string,
  accentHex: string,
  isNight: boolean,
): void {
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 3;

  // Rear swingarm + shock
  ctx.fillStyle = "#27272A";
  ctx.beginPath();
  ctx.moveTo(-32, -18);
  ctx.lineTo(-4, -22);
  ctx.lineTo(-4, -17);
  ctx.lineTo(-32, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rear shock absorber
  ctx.strokeStyle = "#E4E4E7";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-30, -20);
  ctx.lineTo(-21, -39);
  ctx.stroke();
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 3;

  // Front forks (black rubber gaiters on Derbi SL & Tomos A35; body-color uppers on Maxi & Hobbit)
  ctx.fillStyle = "#D4D4D8";
  ctx.beginPath();
  ctx.moveTo(32, -17);
  ctx.lineTo(18, -55);
  ctx.lineTo(23, -56);
  ctx.lineTo(36, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle =
    make === "derbi-variant" || make === "tomos-a35" ? "#18181B" : colorHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(21, -52);
  ctx.lineTo(28, -32);
  ctx.stroke();

  // Front fender (contrast black on Puch Maxi; body color on others)
  ctx.strokeStyle = make === "puch-maxi" ? "#18181B" : colorHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(34, -17, 20, Math.PI * 1.15, Math.PI * 1.82);
  ctx.stroke();

  // Handlebars (lower swept on Derbi SL, higher swept on Maxi & Hobbit)
  ctx.strokeStyle = make === "derbi-variant" ? "#27272A" : "#09090B";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (make === "derbi-variant") {
    ctx.moveTo(20, -55);
    ctx.lineTo(15, -60);
    ctx.lineTo(6, -59);
  } else {
    ctx.moveTo(20, -55);
    ctx.lineTo(16, -66);
    ctx.lineTo(7, -65);
  }
  ctx.stroke();

  // Make-specific silhouette matching Garage Workbench & Stable reference photos
  ctx.fillStyle = colorHex;
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 3;

  if (make === "puch-maxi") {
    ctx.beginPath();
    ctx.moveTo(-36, -34);
    ctx.lineTo(-22, -44);
    ctx.lineTo(-10, -44);
    ctx.lineTo(-4, -31);
    ctx.lineTo(6, -31);
    ctx.lineTo(19, -51);
    ctx.lineTo(24, -45);
    ctx.lineTo(9, -24);
    ctx.lineTo(-14, -24);
    ctx.lineTo(-34, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Chrome lower trim rail & black PUCH tank badge
    ctx.strokeStyle = "#F4F4F5";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-24, -40);
    ctx.lineTo(-12, -28);
    ctx.lineTo(7, -28);
    ctx.stroke();

    ctx.strokeStyle = "#18181B";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(9, -36);
    ctx.lineTo(19, -46);
    ctx.stroke();

    // Chrome rear rack behind saddle
    ctx.strokeStyle = "#E4E4E7";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-38, -42);
    ctx.lineTo(-24, -42);
    ctx.stroke();
  } else if (make === "honda-hobbit") {
    // Long silver vented PA50 variator swingarm cover
    ctx.fillStyle = "#A1A1AA";
    ctx.beginPath();
    ctx.roundRect(-34, -24, 34, 11, 5);
    ctx.fill();
    ctx.stroke();

    // Painted rear U-frame & rack spine
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.moveTo(-37, -38);
    ctx.lineTo(-14, -42);
    ctx.lineTo(-6, -28);
    ctx.lineTo(8, -28);
    ctx.lineTo(19, -48);
    ctx.lineTo(23, -44);
    ctx.lineTo(11, -23);
    ctx.lineTo(-12, -23);
    ctx.lineTo(-35, -31);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Signature WHITE/CREAM front downtube shield + flat footboard
    ctx.fillStyle = "#FAFAF9";
    ctx.beginPath();
    ctx.moveTo(-5, -28);
    ctx.lineTo(8, -28);
    ctx.lineTo(19, -47);
    ctx.lineTo(23, -44);
    ctx.lineTo(10, -24);
    ctx.lineTo(-5, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wrap-around chrome rear rack
    ctx.strokeStyle = "#E4E4E7";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-38, -43);
    ctx.lineTo(-22, -43);
    ctx.stroke();
  } else if (make === "derbi-variant") {
    ctx.beginPath();
    ctx.moveTo(-34, -43);
    ctx.lineTo(-8, -43);
    ctx.lineTo(-1, -29);
    ctx.lineTo(11, -29);
    ctx.lineTo(20, -51);
    ctx.lineTo(25, -48);
    ctx.lineTo(14, -23);
    ctx.lineTo(-20, -23);
    ctx.lineTo(-34, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lower step-through rail accent stripe
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, -26);
    ctx.lineTo(11, -26);
    ctx.lineTo(20, -47);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-34, -30);
    ctx.lineTo(-14, -42);
    ctx.lineTo(-8, -42);
    ctx.lineTo(-2, -30);
    ctx.lineTo(6, -30);
    ctx.lineTo(19, -51);
    ctx.lineTo(24, -46);
    ctx.lineTo(9, -24);
    ctx.lineTo(-34, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Horizontal A35 side skirt accent stripe
    ctx.fillStyle = accentHex;
    ctx.fillRect(-30, -28, 30, 3);
  }

  // Saddle
  ctx.fillStyle = "#18181B";
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 2.5;
  if (make === "derbi-variant") {
    ctx.beginPath();
    ctx.roundRect(-34, -50, 29, 7, 2);
    ctx.fill();
    ctx.stroke();
  } else if (make === "honda-hobbit") {
    ctx.beginPath();
    ctx.moveTo(-26, -53);
    ctx.lineTo(-6, -48);
    ctx.lineTo(-7, -42);
    ctx.lineTo(-26, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.roundRect(-27, -50, 22, 8, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Headlight + Tomos A35 front aero fairing + beam
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 2.5;
  if (make === "tomos-a35") {
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.moveTo(18, -62);
    ctx.quadraticCurveTo(28, -58, 30, -45);
    ctx.lineTo(21, -44);
    ctx.lineTo(18, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (make === "honda-hobbit") {
    ctx.fillStyle = colorHex;
    ctx.fillRect(21, -56, 10, 9);
    ctx.strokeRect(21, -56, 10, 9);
  } else if (make === "derbi-variant") {
    ctx.fillStyle = "#D4D4D8";
    ctx.beginPath();
    ctx.arc(25, -52, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = "#18181B";
    ctx.beginPath();
    ctx.arc(25, -51, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Headlight lens + night beam cone
  ctx.fillStyle = "#FEF08A";
  ctx.fillRect(29, -54, 3, 6);
  if (isNight) {
    const beam = ctx.createLinearGradient(32, -51, 210, -25);
    beam.addColorStop(0, "rgba(254, 240, 138, 0.48)");
    beam.addColorStop(1, "rgba(254, 240, 138, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(32, -54);
    ctx.lineTo(220, -78);
    ctx.lineTo(220, -4);
    ctx.lineTo(32, -48);
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * Shared rider + pedal figure (also callable standalone for Street Runner crash tumble).
 */
export function drawSharedRiderFigure(
  ctx: CanvasRenderingContext2D,
  opts: SharedRiderOptions,
): void {
  const tuckAmt = opts.tuck ? 1 : 0;
  const isPedaling = Boolean(opts.pedaling);
  const tumbling = Boolean(opts.tumbling);
  const pedalAngle = opts.pedalAngle ?? 0;

  // Crank & pedal (skip when rider is detached/tumbling)
  const crankX = -3;
  const crankY = -19;
  const pedX = tumbling ? -8 : crankX + Math.cos(pedalAngle) * 8;
  const pedY = tumbling ? -16 : crankY + Math.sin(pedalAngle) * 8;

  if (!tumbling) {
    ctx.strokeStyle = "#09090B";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(crankX, crankY);
    ctx.lineTo(pedX, pedY);
    ctx.stroke();
  }

  // Torso lean angle (upright vs aero tuck)
  const hipX = -15;
  const hipY = -49;
  const shoulderX = hipX + 6 + tuckAmt * 14;
  const shoulderY = hipY - 22 + tuckAmt * 11;
  const headX = shoulderX + 3 + tuckAmt * 7;
  const headY = shoulderY - 12 + tuckAmt * 3;

  // Leg (hip -> knee -> pedal)
  const kneeX = tumbling ? -2 : (hipX + pedX) * 0.5 + 9;
  const kneeY = tumbling ? -28 : (hipY + pedY) * 0.5 - (isPedaling ? 5 : 2);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(hipX, hipY + 2);
  ctx.lineTo(kneeX, kneeY);
  ctx.lineTo(pedX, pedY);
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();

  // Jacket torso & arm
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(shoulderX, shoulderY);
  ctx.stroke();

  ctx.strokeStyle = "#18181B";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(shoulderX, shoulderY);
  ctx.stroke();

  const isDerbi = opts.bikeMake === "derbi-variant";
  const baseGripX = 10;
  const baseGripY = isDerbi ? -59 : -64;
  const killActive = Boolean(opts.killSwitchActive);
  const handX = tumbling
    ? shoulderX + 16
    : opts.choke
      ? 5
      : killActive
        ? baseGripX + 4
        : opts.clutchPulled
          ? baseGripX - 2
          : baseGripX;
  const handY = tumbling
    ? shoulderY - 14
    : opts.choke
      ? -36
      : killActive
        ? baseGripY - 2
        : opts.clutchPulled
          ? baseGripY + 1.5
          : baseGripY;

  if (!tumbling) {
    // Clutch lever on handlebar
    ctx.strokeStyle = opts.clutchPulled ? "#22D3EE" : "#D4D4D8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(baseGripX - 2, baseGripY + 2);
    ctx.lineTo(
      baseGripX - (opts.clutchPulled ? 6 : 10),
      baseGripY + (opts.clutchPulled ? 3 : 6),
    );
    ctx.stroke();

    if (killActive) {
      ctx.fillStyle = "#EF4444";
      ctx.beginPath();
      ctx.arc(baseGripX + 4, baseGripY - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Arm
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY + 2);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  ctx.strokeStyle = "#27272A";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Gloved hand
  ctx.fillStyle = opts.clutchPulled ? "#22D3EE" : "#09090B";
  ctx.beginPath();
  ctx.arc(handX, handY, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Helmet (PCA Gold #FFD700 by default with crisp black racing stripe + dark visor)
  ctx.fillStyle = opts.helmetColorHex ?? "#FFD700";
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(headX, headY, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crisp black racing stripe over helmet crown
  ctx.save();
  ctx.strokeStyle = "#09090B";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(headX, headY, 7.5, Math.PI * 1.05, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();

  // Visor
  ctx.fillStyle = "#09090B";
  ctx.beginPath();
  ctx.roundRect(headX + 2, headY - 4, 9, 6, 2);
  ctx.fill();

  // Optional floating rider tag (used in 510 Underground Drag Strip)
  if (opts.tag) {
    const tagColor = opts.tagColor ?? "#E09F1F";
    ctx.save();
    ctx.fillStyle = "#09090B";
    ctx.fillRect(headX - 30, headY - 29, 60, 14);
    ctx.strokeStyle = tagColor;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(headX - 30, headY - 29, 60, 14);
    ctx.fillStyle = tagColor;
    ctx.font = "bold 8.5px monospace";
    ctx.textAlign = "center";
    ctx.fillText(opts.tag.slice(0, 10).toUpperCase(), headX, headY - 19);
    ctx.restore();
  }
}

function drawHeatShimmer(
  ctx: CanvasRenderingContext2D,
  chtC: number,
  elapsedSec: number,
): void {
  const intensity = Math.min(1, (chtC - 180) / 55);
  const waveCount = 4;

  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < waveCount; i++) {
    const baseX = 7 + i * 5;
    const baseY = -32;
    ctx.beginPath();
    for (let step = 0; step <= 5; step++) {
      const py = baseY - step * 6;
      const px =
        baseX +
        Math.sin(elapsedSec * 14 + i * 1.4 + step * 1.1) *
          (2.2 + intensity * 2.2);
      if (step === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = `rgba(9, 9, 11, ${0.42 + intensity * 0.25})`;
    ctx.lineWidth = 4.5;
    ctx.stroke();

    ctx.strokeStyle =
      chtC > 215
        ? `rgba(239, 68, 68, ${0.72 + intensity * 0.28})`
        : `rgba(249, 115, 22, ${0.65 + intensity * 0.3})`;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  ctx.restore();
}
