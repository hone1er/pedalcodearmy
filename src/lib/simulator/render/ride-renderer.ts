"use client";

import type { RideTelemetrySnapshot, SmokeTint } from "../contract";
import {
  drawSharedMopedCanvas,
  getSharedExhaustTipOffset,
} from "./shared-bike-canvas";

interface SmokeParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  tint: SmokeTint;
  outlined: boolean;
}

type RideBiome =
  | "oakland-urban"
  | "lake-merritt"
  | "alameda-coast"
  | "san-pablo-night"
  | "hills-redwoods"
  | "orinda-suburbs";

interface ParallaxLayerSet {
  far: HTMLCanvasElement;
  mid: HTMLCanvasElement;
  near: HTMLCanvasElement;
}

interface SkyPalette {
  skyTop: string;
  skyBottom: string;
  sunColor: string;
  sunGlow: string;
  cloudFill: string;
  hillsFar: string;
  hillsMid: string;
  craneColor: string;
  bridgeColor: string;
  midBuilding: string;
  midWindow: string;
  lakeWater: string;
  nearBuildingA: string;
  nearBuildingB: string;
  nearBuildingC: string;
  foliageDark: string;
  foliageBright: string;
  roadTop: string;
  roadStripe: string;
  sidewalk: string;
  isNight: boolean;
}

const PALETTES: Record<RideTelemetrySnapshot["timeOfDay"], SkyPalette> = {
  morning: {
    skyTop: "#38BDF8",
    skyBottom: "#FEF08A",
    sunColor: "#FFD700",
    sunGlow: "rgba(255, 215, 0, 0.32)",
    cloudFill: "#FFFFFF",
    hillsFar: "#1E3A5F",
    hillsMid: "#14532D",
    craneColor: "#EA580C",
    bridgeColor: "#94A3B8",
    midBuilding: "#334155",
    midWindow: "#FDE047",
    lakeWater: "#0284C7",
    nearBuildingA: "#B45309",
    nearBuildingB: "#0F766E",
    nearBuildingC: "#7C2D12",
    foliageDark: "#14532D",
    foliageBright: "#16A34A",
    roadTop: "#27272A",
    roadStripe: "#FFD700",
    sidewalk: "#D4D4D8",
    isNight: false,
  },
  golden: {
    skyTop: "#F59E0B",
    skyBottom: "#FDE047",
    sunColor: "#FFFBEB",
    sunGlow: "rgba(255, 215, 0, 0.45)",
    cloudFill: "#FEF3C7",
    hillsFar: "#451A03",
    hillsMid: "#365314",
    craneColor: "#C2410C",
    bridgeColor: "#78350F",
    midBuilding: "#292524",
    midWindow: "#FACC15",
    lakeWater: "#0369A1",
    nearBuildingA: "#9A3412",
    nearBuildingB: "#713F12",
    nearBuildingC: "#854D0E",
    foliageDark: "#1A2E05",
    foliageBright: "#4D7C0F",
    roadTop: "#1C1917",
    roadStripe: "#FFD700",
    sidewalk: "#E7E5E4",
    isNight: false,
  },
  sunset: {
    skyTop: "#581C87",
    skyBottom: "#FB7185",
    sunColor: "#FDBA74",
    sunGlow: "rgba(251, 146, 60, 0.45)",
    cloudFill: "#FED7AA",
    hillsFar: "#1E1B4B",
    hillsMid: "#1E293B",
    craneColor: "#F97316",
    bridgeColor: "#4C1D95",
    midBuilding: "#18181B",
    midWindow: "#FDE047",
    lakeWater: "#7C3AED",
    nearBuildingA: "#4338CA",
    nearBuildingB: "#9D174D",
    nearBuildingC: "#7C2D12",
    foliageDark: "#0F291E",
    foliageBright: "#14532D",
    roadTop: "#18181B",
    roadStripe: "#FFD700",
    sidewalk: "#A1A1AA",
    isNight: false,
  },
  night: {
    skyTop: "#020617",
    skyBottom: "#1E1B4B",
    sunColor: "#F8FAFC",
    sunGlow: "rgba(226, 232, 240, 0.25)",
    cloudFill: "#334155",
    hillsFar: "#090D16",
    hillsMid: "#0B1914",
    craneColor: "#F97316",
    bridgeColor: "#334155",
    midBuilding: "#0F172A",
    midWindow: "#FFD700",
    lakeWater: "#0F172A",
    nearBuildingA: "#1E293B",
    nearBuildingB: "#312E81",
    nearBuildingC: "#3F3F46",
    foliageDark: "#052E16",
    foliageBright: "#064E3B",
    roadTop: "#09090B",
    roadStripe: "#FFD700",
    sidewalk: "#52525B",
    isNight: true,
  },
};

const MAX_PARTICLES = 250;
const TILE_WIDTH = 1600;
const LAYER_HEIGHT = 420;
const CALDECOTT_START_M = 800;
const CALDECOTT_END_M = 1800;

function resolveBiome(snapshot: RideTelemetrySnapshot): RideBiome {
  switch (snapshot.routeId) {
    case "lake-merritt-cruise":
      return "lake-merritt";
    case "alameda-shoreline":
      return "alameda-coast";
    case "san-pablo-taco":
      return "san-pablo-night";
    case "grizzly-peak-climb":
    case "skyline-ridge":
      return "hills-redwoods";
    case "midnight-tunnel":
      // Switch biome inside the opaque tunnel bore so emerging at 1800m reveals Orinda!
      return snapshot.distanceM >= 1300 ? "orinda-suburbs" : "oakland-urban";
    case "telegraph-coffee":
    default:
      return "oakland-urban";
  }
}

/**
 * Neo-Brutalist side-view East Bay Canvas 2D renderer for RAN WHEN PARKED.
 *
 * Pre-renders region-specific tileable parallax layers for each East Bay area
 * (Downtown Oakland, Lake Merritt, Alameda Island, San Pablo Night, Berkeley/
 * Skyline Redwoods, and Orinda Valley), renders a 100%-opaque Caldecott Tunnel
 * with smooth world-space entrance/exit portals, and delegates moped + rider
 * rendering to the shared single-source-of-truth canvas renderer.
 */
export class RideRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private width = 960;
  private height = 460;
  private dpr = 1;

  private layerCache = new Map<string, ParallaxLayerSet>();

  private particles: SmokeParticle[] = [];
  private particleCursor = 0;
  private smokeAccum = 0;
  private smokeStepCount = 0;
  private wheelAngle = 0;
  private rearWheelAngle = 0;
  private pedalAngle = 0;
  private smoothGrade = 0;
  private shakeAmp = 0;
  private elapsedRenderSec = 0;
  private lastSeizeActive = false;

  private prevThrottle = 0;
  private backfireTimerSec = 0;
  private detonationFlashSec = 0;
  private prevLanePos = 0;
  private smoothSwerveTilt = 0;

  private fontBangers = 'Impact, "Arial Black", sans-serif';
  private fontRusso = '"Arial Black", sans-serif';
  private fontsResolved = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.resolveFonts();

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 4,
        maxRadius: 18,
        life: 0,
        maxLife: 1,
        tint: "clear",
        outlined: false,
      });
    }
    this.resize();
  }

  private getPxPerMeter(): number {
    return Math.max(11.5, Math.min(22, this.width / 30));
  }

  private getBikeScale(): number {
    return this.width < 520 ? Math.max(0.78, this.width / 540) : 1;
  }

  private getTrackMetrics(
    h: number,
    roadY: number,
  ): {
    track0Y: number;
    track1Y: number;
    dividerY: number;
    yellowStripeY: number;
  } {
    const asphaltH = Math.max(48, h - roadY);
    const track0Y = Math.round(Math.min(18, Math.max(10, asphaltH * 0.14)));
    const track1Y = Math.round(Math.min(54, Math.max(32, asphaltH * 0.44)));
    const dividerY = Math.round((track0Y + track1Y) * 0.5);
    const yellowStripeY = Math.round(
      track1Y + Math.max(14, (track1Y - track0Y) * 0.62),
    );
    return { track0Y, track1Y, dividerY, yellowStripeY };
  }

  resize(width?: number, height?: number): void {
    if (typeof window === "undefined") return;
    const rect =
      width !== undefined && height !== undefined
        ? { width, height }
        : this.canvas.getBoundingClientRect();
    const w = Math.max(
      280,
      Math.floor(rect.width || this.canvas.clientWidth || 960),
    );
    const h = Math.max(
      160,
      Math.floor(rect.height || this.canvas.clientHeight || 460),
    );
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = w;
    this.height = h;
    this.dpr = dpr;

    if (
      this.canvas.width !== Math.floor(w * dpr) ||
      this.canvas.height !== Math.floor(h * dpr)
    ) {
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
    }
  }

  triggerShake(intensity: number): void {
    this.shakeAmp = Math.min(18, Math.max(this.shakeAmp, intensity));
  }

  render(snapshot: RideTelemetrySnapshot, dtSec: number): void {
    const ctx = this.ctx;
    if (!ctx) return;

    if (!this.fontsResolved) {
      this.resolveFonts();
    }

    const dt = Math.min(0.05, Math.max(0.001, dtSec));
    this.elapsedRenderSec += dt;

    // Detonation cylinder flash & stinger backfire pop timers
    if (snapshot.detonationPulse) {
      this.detonationFlashSec = 0.14;
    } else {
      this.detonationFlashSec = Math.max(0, this.detonationFlashSec - dt);
    }

    const throttleChop =
      this.prevThrottle > 0.6 &&
      snapshot.throttle < 0.15 &&
      snapshot.rpm > 3500 &&
      snapshot.engineRunning &&
      !snapshot.stalled;
    const highMisfirePop =
      snapshot.engineRunning &&
      !snapshot.stalled &&
      snapshot.misfirePattern !== "none" &&
      snapshot.misfireRate > 0.35 &&
      snapshot.rpm > 2400 &&
      Math.random() < dt * 3.5;
    if (throttleChop || highMisfirePop) {
      this.backfireTimerSec = 0.085;
    } else {
      this.backfireTimerSec = Math.max(0, this.backfireTimerSec - dt);
    }
    this.prevThrottle = snapshot.throttle;

    const biome = resolveBiome(snapshot);
    const targetLayerDpr = Math.min(this.dpr, 2);
    const layers = this.getOrBuildParallaxLayers(
      biome,
      snapshot.timeOfDay,
      targetLayerDpr,
    );

    // Trigger camera shake on seizure onset
    if (snapshot.seizeActive && !this.lastSeizeActive) {
      this.triggerShake(11);
    }
    this.lastSeizeActive = snapshot.seizeActive;

    // Smooth grade transition & motion accumulation
    this.smoothGrade +=
      (snapshot.gradePct - this.smoothGrade) * Math.min(1, dt * 6);
    const metersPerSec = snapshot.speedMph * 0.44704;
    const wheelDelta = (metersPerSec * dt) / 0.24;
    this.wheelAngle += wheelDelta;
    if (!(snapshot.seizedHard && !snapshot.pedalingHome)) {
      this.rearWheelAngle += wheelDelta;
    }
    if (snapshot.pedaling) {
      this.pedalAngle += dt * 11;
    }
    this.shakeAmp *= Math.pow(0.04, dt);
    if (this.shakeAmp < 0.15) this.shakeAmp = 0;

    const palette = PALETTES[snapshot.timeOfDay];
    const w = this.width;
    const h = this.height;
    const roadY = Math.round(h * 0.67);
    const bikeX = Math.round(w * (w < 560 ? 0.22 : w < 640 ? 0.28 : 0.32));
    const bikeScale = this.getBikeScale();
    const lanePos = Math.max(0, Math.min(1, snapshot.lanePos ?? 0));
    const tracks = this.getTrackMetrics(h, roadY);
    const bikeLaneY =
      tracks.track0Y + lanePos * (tracks.track1Y - tracks.track0Y);
    const laneVel = (lanePos - this.prevLanePos) / dt;
    this.prevLanePos = lanePos;
    this.smoothSwerveTilt +=
      (Math.max(-1, Math.min(1, laneVel * 0.14)) - this.smoothSwerveTilt) *
      Math.min(1, dt * 14);
    const perspectiveScale = 1 + lanePos * 0.05;
    const effectiveScale = bikeScale * perspectiveScale;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Camera shake offset
    const shakeX =
      this.shakeAmp > 0 ? (Math.random() * 2 - 1) * this.shakeAmp : 0;
    const shakeY =
      this.shakeAmp > 0 ? (Math.random() * 2 - 1) * this.shakeAmp : 0;

    // 1. Sky + Sun/Moon + Clouds/Stars
    this.drawSky(ctx, w, h, palette, snapshot.distanceM);

    // 2. Region-Specific Parallax Layers (Oakland, Lake Merritt, Alameda, San Pablo, Hills, Orinda)
    const layerScale = Math.max(0.75, Math.min(1.15, h / 460));
    const drawLayerH = LAYER_HEIGHT * layerScale;
    const layerTop = roadY - drawLayerH + 14 * layerScale;

    if (layers) {
      this.drawTiledLayer(
        ctx,
        layers.far,
        snapshot.distanceM * 1.6 - shakeX * 0.25,
        layerTop + shakeY * 0.25,
        drawLayerH,
      );
      this.drawTiledLayer(
        ctx,
        layers.mid,
        snapshot.distanceM * 4.4 - shakeX * 0.5,
        layerTop + 10 * layerScale + shakeY * 0.5,
        drawLayerH,
      );
      const nearLayerTop = layerTop + 16 * layerScale + shakeY * 0.75;
      this.drawTiledLayer(
        ctx,
        layers.near,
        snapshot.distanceM * 9.8 - shakeX * 0.75,
        nearLayerTop,
        drawLayerH,
      );

      // Opaque ground skirt below nearLayer so steep +12% climbs never expose sky
      const skirtTop = nearLayerTop + drawLayerH - 2;
      if (skirtTop < h + 40) {
        ctx.fillStyle = palette.roadTop;
        ctx.fillRect(-24, skirtTop, w + 48, h + 40 - skirtTop);
      }
    }

    // 2B. Seamless World-Space Caldecott Tunnel (100% opaque — zero buildings bleed through!)
    if (snapshot.routeId === "midnight-tunnel") {
      this.drawCaldecottTunnelWorld(
        ctx,
        w,
        h,
        roadY,
        bikeX + shakeX,
        snapshot.distanceM,
      );
    }

    // 3. Dynamic Road Grade World (tilted around moped ground contact)
    const gradeRad = -Math.max(-10, Math.min(15, this.smoothGrade)) * 0.011;

    const engineVib =
      snapshot.engineRunning && !snapshot.stalled
        ? Math.sin(this.elapsedRenderSec * 58) *
          (0.6 + snapshot.pistonKnock * 1.5)
        : 0;
    const bounce =
      snapshot.speedMph > 2
        ? Math.sin(this.elapsedRenderSec * 18) *
          Math.min(1.6, snapshot.speedMph * 0.04)
        : 0;

    const exhaustTip = getSharedExhaustTipOffset(snapshot.exhaustVisual);
    const localTipX = exhaustTip.x * effectiveScale;
    const localTipY = (exhaustTip.y + bounce) * effectiveScale + bikeLaneY;
    const cosG = Math.cos(gradeRad);
    const sinG = Math.sin(gradeRad);
    const worldTipX = bikeX + shakeX + localTipX * cosG - localTipY * sinG;
    const worldTipY = roadY + shakeY + localTipX * sinG + localTipY * cosG;

    ctx.save();
    ctx.translate(bikeX + shakeX, roadY + shakeY);
    ctx.rotate(gradeRad);

    this.drawRoadAndHazards(
      ctx,
      w,
      h,
      bikeX,
      palette,
      snapshot,
      tracks,
      lanePos,
    );

    // Skid marks behind rear tire if seizing/locked while moving (not pedaling home)
    if (
      (snapshot.seizeActive || snapshot.seizedHard) &&
      !snapshot.pedalingHome &&
      snapshot.speedMph > 1
    ) {
      ctx.fillStyle = "rgba(9, 9, 11, 0.75)";
      ctx.fillRect(-260, bikeLaneY - 2, 232, 6);
    }

    ctx.restore();

    // 4. Exhaust smoke particles in world/screen-aligned coordinates
    this.updateAndDrawSmoke(
      ctx,
      dt,
      worldTipX,
      worldTipY,
      snapshot,
      metersPerSec,
      gradeRad,
    );

    // 5. Shared Side-View Moped, Rider & Heat Shimmer in road-tilted space
    ctx.save();
    ctx.translate(bikeX + shakeX, roadY + shakeY);
    ctx.rotate(gradeRad);
    ctx.translate(0, bikeLaneY);
    if (Math.abs(this.smoothSwerveTilt) > 0.002) {
      ctx.rotate(this.smoothSwerveTilt * 0.05);
    }

    drawSharedMopedCanvas(ctx, {
      make: snapshot.bikeMake,
      colorHex: snapshot.bikeColorHex,
      accentHex: snapshot.bikeAccentHex,
      cylinderVisual: snapshot.cylinderVisual,
      exhaustVisual: snapshot.exhaustVisual,
      airFilterVisual: snapshot.airFilterVisual ?? "stock",
      wheelAngle: this.wheelAngle,
      rearWheelAngle: this.rearWheelAngle,
      pedalAngle: this.pedalAngle,
      isNight: palette.isNight,
      scale: effectiveScale,
      bounce,
      engineVib,
      chtC: snapshot.chtC,
      showHeatShimmer: true,
      elapsedSec: this.elapsedRenderSec,
      detonationFlashSec: this.detonationFlashSec,
      backfireTimerSec: this.backfireTimerSec,
      tuck: snapshot.tuck,
      pedaling: snapshot.pedaling,
      choke: snapshot.choke,
      clutchPulled: snapshot.clutchPulled,
      killSwitchActive: snapshot.stallReason === "kill-switch",
    });

    ctx.restore();

    // 5B. Foreground Caldecott Tunnel ceiling arch lip so rider feels enclosed
    if (snapshot.routeId === "midnight-tunnel") {
      this.drawCaldecottForegroundCanopy(
        ctx,
        w,
        h,
        bikeX + shakeX,
        snapshot.distanceM,
      );
    }

    // 6. Speed lines above 25 MPH
    if (snapshot.speedMph > 25) {
      this.drawSpeedLines(
        ctx,
        w,
        h,
        snapshot.speedMph,
        snapshot.powerbandActive,
      );
    }

    // Subtle seizure vignette
    if (snapshot.seizeActive) {
      ctx.fillStyle = "rgba(220, 38, 38, 0.14)";
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  destroy(): void {
    this.layerCache.clear();
    this.ctx = null;
  }

  private resolveFonts(): void {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const rootStyle = getComputedStyle(document.documentElement);
    const canvasStyle = getComputedStyle(this.canvas);
    const bangers =
      canvasStyle.getPropertyValue("--font-bangers").trim() ||
      rootStyle.getPropertyValue("--font-bangers").trim();
    const russo =
      canvasStyle.getPropertyValue("--font-russo-one").trim() ||
      rootStyle.getPropertyValue("--font-russo-one").trim();

    if (bangers) {
      this.fontBangers = `${bangers}, Impact, "Arial Black", sans-serif`;
    }
    if (russo) {
      this.fontRusso = `${russo}, "Arial Black", sans-serif`;
    }
    this.fontsResolved = Boolean(bangers || russo);
  }

  /**
   * World-space Caldecott Tunnel:
   * - Entrance portal smoothly approaches from the right at 800m.
   * - Interior is 100% opaque from y=-40 to y=h+80 so ZERO buildings/sky ever show through.
   * - Exit portal smoothly opens back out into Orinda's rolling hills at 1800m.
   */
  private drawCaldecottTunnelWorld(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    roadY: number,
    bikeX: number,
    distanceM: number,
  ): void {
    const pxPerMeter = this.getPxPerMeter();
    const enterX = bikeX + (CALDECOTT_START_M - distanceM) * pxPerMeter;
    const exitX = bikeX + (CALDECOTT_END_M - distanceM) * pxPerMeter;

    // Completely off-screen? Skip.
    if (enterX > w + 180 || exitX < -180) return;

    const ceilingBottom = Math.max(46, Math.round(h * 0.21));
    const wallBottom = roadY + 48; // extends well below roadY so zero gap ever opens!
    const tileTop = roadY - 58;

    const tunnelLeft = Math.max(-40, enterX);
    const tunnelRight = Math.min(w + 40, exitX);

    // 1. 100% OPAQUE TUNNEL INTERIOR clipped strictly to [tunnelLeft, tunnelRight]
    if (tunnelRight > tunnelLeft) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(tunnelLeft, -40, tunnelRight - tunnelLeft, h + 120);
      ctx.clip();

      // Solid opaque dark concrete backing (blocks 100% of background buildings/sky!)
      const wallGrad = ctx.createLinearGradient(0, ceilingBottom, 0, wallBottom);
      wallGrad.addColorStop(0, "#09090B");
      wallGrad.addColorStop(0.35, "#18181B");
      wallGrad.addColorStop(1, "#27272A");
      ctx.fillStyle = wallGrad;
      ctx.fillRect(tunnelLeft, -40, tunnelRight - tunnelLeft, h + 120);

      // Scrolling concrete structural wall ribs
      const ribSpacing = 120;
      const ribOffset = (distanceM * pxPerMeter) % ribSpacing;
      ctx.fillStyle = "#202024";
      ctx.strokeStyle = "#09090B";
      ctx.lineWidth = 2;
      for (let x = -ribOffset - ribSpacing; x < w + ribSpacing; x += ribSpacing) {
        if (x + 14 < tunnelLeft || x > tunnelRight) continue;
        ctx.fillRect(x, ceilingBottom, 14, wallBottom - ceilingBottom);
        ctx.strokeRect(x, ceilingBottom, 14, wallBottom - ceilingBottom);
      }

      // Lower glazed tile wainscot band (extends down below sidewalk & road deck)
      ctx.fillStyle = "#333338";
      ctx.fillRect(tunnelLeft, tileTop, tunnelRight - tunnelLeft, wallBottom - tileTop);
      ctx.strokeStyle = "#09090B";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(tunnelLeft, tileTop);
      ctx.lineTo(tunnelRight, tileTop);
      ctx.stroke();

      // Reflective yellow safety stripe along tunnel wainscot
      ctx.fillStyle = "#F59E0B";
      ctx.fillRect(tunnelLeft, tileTop + 6, tunnelRight - tunnelLeft, 4);

      // Vaulted dark ceiling canopy
      ctx.fillStyle = "#09090B";
      ctx.fillRect(tunnelLeft, -40, tunnelRight - tunnelLeft, ceilingBottom + 40);
      ctx.fillStyle = "#18181B";
      ctx.fillRect(tunnelLeft, ceilingBottom - 10, tunnelRight - tunnelLeft, 10);
      ctx.strokeStyle = "#F59E0B";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tunnelLeft, ceilingBottom);
      ctx.lineTo(tunnelRight, ceilingBottom);
      ctx.stroke();

      // Overhead warm sodium lights + light cones
      const lampSpacing = 175;
      const lampOffset = (distanceM * pxPerMeter) % lampSpacing;
      for (let i = -1; i * lampSpacing < w + lampSpacing; i++) {
        const lx = i * lampSpacing - lampOffset;
        if (lx + 90 < tunnelLeft || lx - 90 > tunnelRight) continue;
        const strobe =
          0.78 +
          0.22 * Math.sin(this.elapsedRenderSec * 12 + (lx + distanceM) * 0.04);

        const cone = ctx.createLinearGradient(lx, ceilingBottom, lx, roadY);
        cone.addColorStop(0, `rgba(251, 146, 60, ${0.34 * strobe})`);
        cone.addColorStop(0.55, `rgba(245, 158, 11, ${0.12 * strobe})`);
        cone.addColorStop(1, "rgba(245, 158, 11, 0)");
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(lx - 18, ceilingBottom);
        ctx.lineTo(lx + 18, ceilingBottom);
        ctx.lineTo(lx + 74, roadY);
        ctx.lineTo(lx - 74, roadY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#27272A";
        ctx.strokeStyle = "#09090B";
        ctx.lineWidth = 2;
        ctx.fillRect(lx - 18, ceilingBottom - 11, 36, 10);
        ctx.strokeRect(lx - 18, ceilingBottom - 11, 36, 10);

        ctx.fillStyle = `rgba(253, 186, 116, ${0.84 + 0.16 * strobe})`;
        ctx.fillRect(lx - 13, ceilingBottom - 5, 26, 5);
      }

      ctx.restore();
    }

    // 2. ART-DECO ENTRANCE PORTAL & HILLSIDE SLOPE at enterX (800m)
    if (enterX > -140 && enterX < w + 180) {
      ctx.save();
      // Steep Oakland Hills rocky mountainside rising into the tunnel bore
      ctx.fillStyle = "#0B1310";
      ctx.strokeStyle = "#09090B";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(enterX - 140, roadY + 20);
      ctx.quadraticCurveTo(enterX - 55, ceilingBottom + 40, enterX - 8, -20);
      ctx.lineTo(enterX + 42, -20);
      ctx.lineTo(enterX + 42, ceilingBottom);
      ctx.lineTo(enterX, ceilingBottom);
      ctx.lineTo(enterX, roadY + 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Concrete Art-Deco Portal Pylon
      ctx.fillStyle = "#52525B";
      ctx.fillRect(enterX - 22, 0, 26, roadY + 24);
      ctx.strokeRect(enterX - 22, 0, 26, roadY + 24);

      // Stepped concrete header lintel
      ctx.fillStyle = "#71717A";
      ctx.fillRect(enterX - 30, ceilingBottom - 26, 44, 28);
      ctx.strokeRect(enterX - 30, ceilingBottom - 26, 44, 28);

      // Iconic Caldecott Tunnel plaque & green lane indicator
      ctx.fillStyle = "#09090B";
      ctx.fillRect(enterX - 82, ceilingBottom - 44, 104, 22);
      ctx.strokeStyle = "#F59E0B";
      ctx.lineWidth = 2;
      ctx.strokeRect(enterX - 82, ceilingBottom - 44, 104, 22);
      ctx.fillStyle = "#FFD700";
      ctx.font = `900 10px ${this.fontRusso}`;
      ctx.textAlign = "center";
      ctx.fillText("CALDECOTT BORE", enterX - 30, ceilingBottom - 29);

      // Green open-bore arrow light
      ctx.fillStyle = "#22C55E";
      ctx.beginPath();
      ctx.arc(enterX - 9, ceilingBottom - 12, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. ORINDA EXIT PORTAL & HILLSIDE SLOPE at exitX (1800m)
    if (exitX > -140 && exitX < w + 180) {
      ctx.save();
      // Subtle moonlit valley glow spilling into the last 60px of the bore
      const glow = ctx.createLinearGradient(exitX - 90, 0, exitX + 24, 0);
      glow.addColorStop(0, "rgba(148, 163, 184, 0)");
      glow.addColorStop(1, "rgba(226, 232, 240, 0.22)");
      ctx.fillStyle = glow;
      ctx.fillRect(exitX - 90, ceilingBottom, 114, roadY - ceilingBottom);

      // Concrete Exit Portal Pylon
      ctx.fillStyle = "#52525B";
      ctx.strokeStyle = "#09090B";
      ctx.lineWidth = 3;
      ctx.fillRect(exitX - 4, 0, 24, roadY + 24);
      ctx.strokeRect(exitX - 4, 0, 24, roadY + 24);

      // Green Hwy 24 Orinda Exit sign mounted on exit portal
      ctx.fillStyle = "#065F46";
      ctx.strokeStyle = "#E4E4E7";
      ctx.lineWidth = 2;
      ctx.fillRect(exitX - 18, ceilingBottom - 44, 102, 24);
      ctx.strokeRect(exitX - 18, ceilingBottom - 44, 102, 24);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 10px ${this.fontRusso}`;
      ctx.textAlign = "center";
      ctx.fillText("ORINDA • HWY 24", exitX + 33, ceilingBottom - 28);
      ctx.restore();
    }
  }

  /**
   * Subtle foreground top-edge ceiling lip drawn over the scene while inside the bore
   * so the entrance/exit transition feels physically enveloping.
   */
  private drawCaldecottForegroundCanopy(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    bikeX: number,
    distanceM: number,
  ): void {
    const pxPerMeter = this.getPxPerMeter();
    const enterX = bikeX + (CALDECOTT_START_M - distanceM) * pxPerMeter;
    const exitX = bikeX + (CALDECOTT_END_M - distanceM) * pxPerMeter;
    const left = Math.max(0, enterX);
    const right = Math.min(w, exitX);
    if (right <= left) return;

    const lipH = Math.max(12, Math.round(h * 0.045));
    ctx.save();
    ctx.fillStyle = "rgba(9, 9, 11, 0.85)";
    ctx.fillRect(left, 0, right - left, lipH);
    ctx.restore();
  }

  private drawSky(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    palette: SkyPalette,
    distanceM: number,
  ): void {
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.76);
    grad.addColorStop(0, palette.skyTop);
    grad.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Sun or Moon
    const orbX = w * 0.78;
    const orbY = h * 0.19;
    ctx.fillStyle = palette.sunGlow;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 54, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.sunColor;
    ctx.strokeStyle = "#09090B";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (palette.isNight) {
      ctx.fillStyle = "#FEF08A";
      for (let i = 0; i < 24; i++) {
        const sx = (i * 197 + 41) % w;
        const sy = (i * 89 + 23) % (h * 0.42);
        const twinkle = 1.5 + Math.sin(this.elapsedRenderSec * 2.5 + i) * 0.8;
        ctx.fillRect(sx, sy, twinkle * 2, twinkle * 2);
      }
    } else {
      const drift = (distanceM * 0.4 + this.elapsedRenderSec * 6) % (w + 260);
      for (let i = 0; i < 3; i++) {
        const cx = ((w + 200 - drift + i * (w * 0.38)) % (w + 260)) - 130;
        const cy = h * (0.14 + (i % 2) * 0.09);
        ctx.fillStyle = palette.cloudFill;
        ctx.strokeStyle = "#09090B";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(cx, cy, 108, 28, 14);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + 34, cy, 18, Math.PI, 0);
        ctx.arc(cx + 68, cy - 2, 22, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  private getOrBuildParallaxLayers(
    biome: RideBiome,
    timeOfDay: RideTelemetrySnapshot["timeOfDay"],
    dpr: number,
  ): ParallaxLayerSet | null {
    if (typeof document === "undefined") return null;
    const layerDpr = Math.min(dpr, 2);
    const key = `${biome}|${timeOfDay}|${layerDpr}`;
    const existing = this.layerCache.get(key);
    if (existing) return existing;

    const built = this.buildBiomeLayers(biome, timeOfDay, layerDpr);
    if (this.layerCache.size > 10) {
      this.layerCache.clear();
    }
    this.layerCache.set(key, built);
    return built;
  }

  private createOffscreen(layerDpr: number): {
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D | null;
  } {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(TILE_WIDTH * layerDpr);
    canvas.height = Math.round(LAYER_HEIGHT * layerDpr);
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.scale(layerDpr, layerDpr);
    return { canvas, ctx };
  }

  private buildBiomeLayers(
    biome: RideBiome,
    timeOfDay: RideTelemetrySnapshot["timeOfDay"],
    layerDpr: number,
  ): ParallaxLayerSet {
    const p = PALETTES[timeOfDay];
    const far = this.createOffscreen(layerDpr);
    const mid = this.createOffscreen(layerDpr);
    const near = this.createOffscreen(layerDpr);

    if (far.ctx && mid.ctx && near.ctx) {
      switch (biome) {
        case "hills-redwoods":
          this.paintHillsRedwoods(far.ctx, mid.ctx, near.ctx, p);
          break;
        case "orinda-suburbs":
          this.paintOrindaSuburbs(far.ctx, mid.ctx, near.ctx, p);
          break;
        case "lake-merritt":
          this.paintLakeMerritt(far.ctx, mid.ctx, near.ctx, p);
          break;
        case "alameda-coast":
          this.paintAlamedaCoast(far.ctx, mid.ctx, near.ctx, p);
          break;
        case "san-pablo-night":
          this.paintSanPabloNight(far.ctx, mid.ctx, near.ctx, p);
          break;
        case "oakland-urban":
        default:
          this.paintOaklandUrban(far.ctx, mid.ctx, near.ctx, p);
          break;
      }
    }

    return { far: far.canvas, mid: mid.canvas, near: near.canvas };
  }

  private paintHillRidge(
    ctx: CanvasRenderingContext2D,
    baseH: number,
    ampA: number,
    ampB: number,
    fill: string,
    phase = 0,
  ): void {
    const ridgeY = (x: number) =>
      LAYER_HEIGHT -
      baseH -
      Math.sin((x / TILE_WIDTH) * Math.PI * 2 + phase) * ampA -
      Math.cos((x / TILE_WIDTH) * Math.PI * 4 + phase) * ampB;

    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, LAYER_HEIGHT);
    for (let x = 0; x <= TILE_WIDTH; x += 40) {
      ctx.lineTo(x, ridgeY(x));
    }
    ctx.lineTo(TILE_WIDTH, LAYER_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#09090B";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, ridgeY(0));
    for (let x = 40; x <= TILE_WIDTH; x += 40) {
      ctx.lineTo(x, ridgeY(x));
    }
    ctx.stroke();
  }

  private paintRedwoodTree(
    ctx: CanvasRenderingContext2D,
    x: number,
    height: number,
    width: number,
    fill: string,
  ): void {
    const topY = LAYER_HEIGHT - height;
    ctx.fillStyle = "#451A03";
    ctx.strokeStyle = "#09090B";
    ctx.lineWidth = 2.5;
    ctx.fillRect(x - 6, LAYER_HEIGHT - height * 0.35, 12, height * 0.35);
    ctx.strokeRect(x - 6, LAYER_HEIGHT - height * 0.35, 12, height * 0.35);

    ctx.fillStyle = fill;
    for (let tier = 0; tier < 4; tier++) {
      const tTop = topY + tier * (height * 0.18);
      const tBot = Math.min(LAYER_HEIGHT - 16, topY + (tier + 1.45) * (height * 0.22));
      const halfW = width * (0.35 + tier * 0.22);
      ctx.beginPath();
      ctx.moveTo(x, tTop);
      ctx.lineTo(x - halfW, tBot);
      ctx.lineTo(x + halfW, tBot);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  private paintOakTree(
    ctx: CanvasRenderingContext2D,
    x: number,
    height: number,
    crownR: number,
    fill: string,
  ): void {
    ctx.fillStyle = "#451A03";
    ctx.strokeStyle = "#09090B";
    ctx.lineWidth = 2.5;
    ctx.fillRect(x - 6, LAYER_HEIGHT - height * 0.55, 12, height * 0.55);
    ctx.strokeRect(x - 6, LAYER_HEIGHT - height * 0.55, 12, height * 0.55);

    const cy = LAYER_HEIGHT - height * 0.65;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x - crownR * 0.55, cy + 8, crownR * 0.68, 0, Math.PI * 2);
    ctx.arc(x + crownR * 0.55, cy + 6, crownR * 0.64, 0, Math.PI * 2);
    ctx.arc(x, cy - 8, crownR * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  private paintPalmTree(
    ctx: CanvasRenderingContext2D,
    px: number,
    isNight: boolean,
  ): void {
    ctx.strokeStyle = "#09090B";
    ctx.fillStyle = "#78350F";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px - 7, LAYER_HEIGHT);
    ctx.quadraticCurveTo(px - 2, LAYER_HEIGHT - 95, px + 5, LAYER_HEIGHT - 175);
    ctx.lineTo(px + 13, LAYER_HEIGHT - 175);
    ctx.quadraticCurveTo(px + 8, LAYER_HEIGHT - 95, px + 7, LAYER_HEIGHT);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isNight ? "#065F46" : "#16A34A";
    const frondAngles = [-2.5, -1.8, -1.1, -0.4, 0.3, 0.9];
    for (const ang of frondAngles) {
      ctx.save();
      ctx.translate(px + 9, LAYER_HEIGHT - 176);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(24, 0, 26, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  /** BIOME 1: Downtown Oakland (Telegraph Coffee Run & Midnight Tunnel approach) */
  private paintOaklandUrban(
    fctx: CanvasRenderingContext2D,
    mctx: CanvasRenderingContext2D,
    nctx: CanvasRenderingContext2D,
    p: SkyPalette,
  ): void {
    this.paintHillRidge(fctx, 165, 48, 26, p.hillsFar);

    // Radio mast on Grizzly Peak
    fctx.strokeStyle = "#09090B";
    fctx.lineWidth = 3;
    fctx.beginPath();
    fctx.moveTo(395, 195);
    fctx.lineTo(395, 145);
    fctx.stroke();
    fctx.fillStyle = "#EF4444";
    fctx.beginPath();
    fctx.arc(395, 143, 4, 0, Math.PI * 2);
    fctx.fill();

    // Bay Bridge towers & suspension cables
    for (const tx of [640, 860]) {
      fctx.fillStyle = p.bridgeColor;
      fctx.strokeStyle = "#09090B";
      fctx.lineWidth = 2.5;
      fctx.fillRect(tx - 6, 175, 12, 165);
      fctx.strokeRect(tx - 6, 175, 12, 165);
      fctx.fillRect(tx - 12, 205, 24, 6);
      fctx.fillRect(tx - 12, 245, 24, 6);
    }
    fctx.strokeStyle = p.bridgeColor;
    fctx.lineWidth = 2.5;
    fctx.beginPath();
    fctx.moveTo(520, 290);
    fctx.quadraticCurveTo(580, 275, 640, 180);
    fctx.quadraticCurveTo(750, 265, 860, 180);
    fctx.quadraticCurveTo(920, 275, 980, 290);
    fctx.stroke();

    // Port of Oakland Container Cranes
    for (const cx of [110, 220, 1140, 1270]) {
      fctx.strokeStyle = "#09090B";
      fctx.fillStyle = p.craneColor;
      fctx.lineWidth = 2.5;
      fctx.fillRect(cx - 42, 212, 108, 9);
      fctx.strokeRect(cx - 42, 212, 108, 9);
      fctx.fillRect(cx - 12, 212, 8, 125);
      fctx.strokeRect(cx - 12, 212, 8, 125);
      fctx.fillRect(cx + 18, 212, 8, 125);
      fctx.strokeRect(cx + 18, 212, 8, 125);
      fctx.beginPath();
      fctx.moveTo(cx - 10, 212);
      fctx.lineTo(cx + 6, 178);
      fctx.lineTo(cx + 22, 212);
      fctx.stroke();
    }

    // MID: Downtown Oakland blocks + Tribune Tower + FOX Theater
    const blocks = [
      { x: 40, w: 90, h: 150 },
      { x: 145, w: 72, h: 195 },
      { x: 470, w: 110, h: 140 },
      { x: 720, w: 115, h: 165 },
      { x: 960, w: 96, h: 175 },
      { x: 1380, w: 120, h: 155 },
    ];
    for (const b of blocks) {
      mctx.fillStyle = p.midBuilding;
      mctx.strokeStyle = "#09090B";
      mctx.lineWidth = 3;
      mctx.fillRect(b.x, LAYER_HEIGHT - b.h, b.w, b.h);
      mctx.strokeRect(b.x, LAYER_HEIGHT - b.h, b.w, b.h);
      mctx.fillStyle = p.midWindow;
      for (let wy = LAYER_HEIGHT - b.h + 18; wy < LAYER_HEIGHT - 45; wy += 22) {
        for (let wx = b.x + 14; wx < b.x + b.w - 18; wx += 22) {
          if ((wx + wy) % 3 !== 0 || p.isNight) {
            mctx.fillRect(wx, wy, 10, 12);
          }
        }
      }
    }

    // Oakland Tribune Tower
    const tx = 270;
    mctx.fillStyle = "#9A3412";
    mctx.strokeStyle = "#09090B";
    mctx.lineWidth = 3;
    mctx.fillRect(tx, LAYER_HEIGHT - 220, 74, 220);
    mctx.strokeRect(tx, LAYER_HEIGHT - 220, 74, 220);
    mctx.fillStyle = "#10B981";
    mctx.fillRect(tx + 14, LAYER_HEIGHT - 268, 46, 48);
    mctx.strokeRect(tx + 14, LAYER_HEIGHT - 268, 46, 48);
    mctx.beginPath();
    mctx.moveTo(tx + 18, LAYER_HEIGHT - 268);
    mctx.lineTo(tx + 37, LAYER_HEIGHT - 322);
    mctx.lineTo(tx + 56, LAYER_HEIGHT - 268);
    mctx.closePath();
    mctx.fill();
    mctx.stroke();
    mctx.fillStyle = "#FEF08A";
    mctx.beginPath();
    mctx.arc(tx + 37, LAYER_HEIGHT - 244, 10, 0, Math.PI * 2);
    mctx.fill();
    mctx.stroke();

    // FOX Theater Marquee
    const fx = 1100;
    mctx.fillStyle = "#7C2D12";
    mctx.strokeStyle = "#09090B";
    mctx.lineWidth = 3;
    mctx.fillRect(fx, LAYER_HEIGHT - 190, 180, 190);
    mctx.strokeRect(fx, LAYER_HEIGHT - 190, 180, 190);
    mctx.fillStyle = "#DC2626";
    mctx.fillRect(fx + 68, LAYER_HEIGHT - 275, 44, 95);
    mctx.strokeRect(fx + 68, LAYER_HEIGHT - 275, 44, 95);
    mctx.fillStyle = "#FFD700";
    mctx.fillRect(fx + 14, LAYER_HEIGHT - 125, 152, 34);
    mctx.strokeRect(fx + 14, LAYER_HEIGHT - 125, 152, 34);
    mctx.fillStyle = "#09090B";
    mctx.font = `900 22px ${this.fontBangers}`;
    mctx.textAlign = "center";
    mctx.fillText("FOX", fx + 90, LAYER_HEIGHT - 218);
    mctx.font = `900 14px ${this.fontRusso}`;
    mctx.fillText("OAKLAND", fx + 90, LAYER_HEIGHT - 103);

    // NEAR: Telegraph storefronts + palms + utility poles
    const shops = [
      { x: 60, w: 170, h: 118, color: p.nearBuildingA, awning: "#FFD700", label: "CAFÉ" },
      { x: 350, w: 190, h: 132, color: p.nearBuildingB, awning: "#EF4444", label: "TACOS" },
      { x: 740, w: 185, h: 124, color: p.nearBuildingC, awning: "#FFD700", label: "MOPEDS" },
      { x: 1120, w: 175, h: 128, color: p.nearBuildingA, awning: "#22D3EE", label: "PARTS" },
    ];
    for (const s of shops) {
      nctx.fillStyle = s.color;
      nctx.strokeStyle = "#09090B";
      nctx.lineWidth = 3;
      nctx.fillRect(s.x, LAYER_HEIGHT - s.h, s.w, s.h);
      nctx.strokeRect(s.x, LAYER_HEIGHT - s.h, s.w, s.h);
      nctx.fillStyle = s.awning;
      nctx.fillRect(s.x - 4, LAYER_HEIGHT - 74, s.w + 8, 20);
      nctx.strokeRect(s.x - 4, LAYER_HEIGHT - 74, s.w + 8, 20);
      nctx.fillStyle = p.isNight ? "#FEF08A" : "#BAE6FD";
      nctx.fillRect(s.x + 18, LAYER_HEIGHT - 50, s.w - 36, 44);
      nctx.strokeRect(s.x + 18, LAYER_HEIGHT - 50, s.w - 36, 44);
      nctx.fillStyle = "#09090B";
      nctx.font = `900 12px ${this.fontRusso}`;
      nctx.textAlign = "center";
      nctx.fillText(s.label, s.x + s.w / 2, LAYER_HEIGHT - 60);
    }

    for (const px of [285, 640, 1020, 1440]) {
      this.paintPalmTree(nctx, px, p.isNight);
    }
    this.paintUtilityPoles(nctx, [20, 560, 960, 1340], p.isNight);
  }

  /** BIOME 2: Lake Merritt (wide water, Pergola, Grand Lake Theatre, Necklace of Lights) */
  private paintLakeMerritt(
    fctx: CanvasRenderingContext2D,
    mctx: CanvasRenderingContext2D,
    nctx: CanvasRenderingContext2D,
    p: SkyPalette,
  ): void {
    this.paintHillRidge(fctx, 155, 40, 18, p.hillsFar, 0.8);

    // Distant lakeside skyline silhouettes
    for (const b of [
      { x: 180, w: 68, h: 145 },
      { x: 265, w: 54, h: 175 },
      { x: 860, w: 72, h: 150 },
      { x: 1320, w: 80, h: 160 },
    ]) {
      fctx.fillStyle = p.midBuilding;
      fctx.strokeStyle = "#09090B";
      fctx.lineWidth = 2.5;
      fctx.fillRect(b.x, LAYER_HEIGHT - 70 - b.h, b.w, b.h);
      fctx.strokeRect(b.x, LAYER_HEIGHT - 70 - b.h, b.w, b.h);
    }

    // MID: Continuous shimmering Lake Merritt water + Pergola + Grand Lake Theatre + Necklace of Lights
    mctx.fillStyle = p.lakeWater;
    mctx.fillRect(0, LAYER_HEIGHT - 88, TILE_WIDTH, 88);
    mctx.strokeStyle = "#09090B";
    mctx.lineWidth = 3;
    mctx.beginPath();
    mctx.moveTo(0, LAYER_HEIGHT - 88);
    mctx.lineTo(TILE_WIDTH, LAYER_HEIGHT - 88);
    mctx.stroke();

    // Water shimmer lines
    mctx.fillStyle = "rgba(253, 224, 71, 0.32)";
    for (let wx = 30; wx < TILE_WIDTH; wx += 95) {
      mctx.fillRect(wx, LAYER_HEIGHT - 68, 42, 3);
      mctx.fillRect(wx + 24, LAYER_HEIGHT - 44, 30, 2.5);
    }

    // Lake Merritt Pergola Colonnade (x ~ 220..520)
    mctx.fillStyle = "#F5F5F4";
    mctx.strokeStyle = "#09090B";
    mctx.lineWidth = 2.5;
    mctx.fillRect(210, LAYER_HEIGHT - 166, 310, 14);
    mctx.strokeRect(210, LAYER_HEIGHT - 166, 310, 14);
    for (let cx = 225; cx <= 505; cx += 40) {
      mctx.fillRect(cx, LAYER_HEIGHT - 152, 10, 64);
      mctx.strokeRect(cx, LAYER_HEIGHT - 152, 10, 64);
    }

    // Grand Lake Theatre Marquee (x ~ 1040)
    const gx = 1040;
    mctx.fillStyle = "#7C2D12";
    mctx.fillRect(gx, LAYER_HEIGHT - 185, 165, 97);
    mctx.strokeRect(gx, LAYER_HEIGHT - 185, 165, 97);
    mctx.fillStyle = "#DC2626";
    mctx.fillRect(gx + 55, LAYER_HEIGHT - 245, 55, 65);
    mctx.strokeRect(gx + 55, LAYER_HEIGHT - 245, 55, 65);
    mctx.fillStyle = "#FFD700";
    mctx.font = `900 13px ${this.fontRusso}`;
    mctx.textAlign = "center";
    mctx.fillText("GRAND", gx + 82, LAYER_HEIGHT - 216);
    mctx.fillText("LAKE", gx + 82, LAYER_HEIGHT - 196);

    // Iconic Necklace of Lights draped across the entire shoreline!
    for (let lx = 0; lx < TILE_WIDTH; lx += 80) {
      mctx.strokeStyle = "#09090B";
      mctx.lineWidth = 2.5;
      mctx.beginPath();
      mctx.moveTo(lx, LAYER_HEIGHT - 88);
      mctx.lineTo(lx, LAYER_HEIGHT - 122);
      mctx.stroke();

      mctx.strokeStyle = "#18181B";
      mctx.lineWidth = 1.8;
      mctx.beginPath();
      mctx.moveTo(lx, LAYER_HEIGHT - 118);
      mctx.quadraticCurveTo(lx + 40, LAYER_HEIGHT - 102, lx + 80, LAYER_HEIGHT - 118);
      mctx.stroke();

      for (const frac of [0, 0.33, 0.66]) {
        const bx = lx + frac * 80;
        const by =
          LAYER_HEIGHT - 118 + Math.sin(frac * Math.PI) * 10;
        mctx.fillStyle = "rgba(255, 215, 0, 0.35)";
        mctx.beginPath();
        mctx.arc(bx, by, 7, 0, Math.PI * 2);
        mctx.fill();
        mctx.fillStyle = "#FEF08A";
        mctx.beginPath();
        mctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        mctx.fill();
      }
    }

    // NEAR: Lakeside park trees, wrought-iron benches, low railing & palms
    nctx.fillStyle = "#18181B";
    nctx.fillRect(0, LAYER_HEIGHT - 26, TILE_WIDTH, 6);
    for (let rx = 0; rx < TILE_WIDTH; rx += 32) {
      nctx.fillRect(rx, LAYER_HEIGHT - 26, 4, 26);
    }
    for (const ox of [120, 480, 840, 1280]) {
      this.paintOakTree(nctx, ox, 150, 44, p.foliageBright);
    }
    for (const px of [310, 680, 1080, 1480]) {
      this.paintPalmTree(nctx, px, p.isNight);
    }
  }

  /** BIOME 3: Alameda Island (SF Bay water, USS Hornet, Naval Air Station Hangars, Beach Palms & Cottages) */
  private paintAlamedaCoast(
    fctx: CanvasRenderingContext2D,
    mctx: CanvasRenderingContext2D,
    nctx: CanvasRenderingContext2D,
    p: SkyPalette,
  ): void {
    // FAR: Distant SF skyline silhouette + Bay Bridge span across the bay
    this.paintHillRidge(fctx, 90, 18, 10, p.hillsFar, 1.4);
    for (const b of [
      { x: 260, w: 32, h: 92 },
      { x: 300, w: 40, h: 120 },
      { x: 348, w: 28, h: 86 },
      { x: 1120, w: 36, h: 108 },
      { x: 1165, w: 46, h: 132 },
    ]) {
      fctx.fillStyle = p.hillsFar;
      fctx.fillRect(b.x, LAYER_HEIGHT - 85 - b.h, b.w, b.h);
    }
    // Distant Transamerica Pyramid
    fctx.fillStyle = p.hillsFar;
    fctx.beginPath();
    fctx.moveTo(392, LAYER_HEIGHT - 85);
    fctx.lineTo(412, LAYER_HEIGHT - 235);
    fctx.lineTo(432, LAYER_HEIGHT - 85);
    fctx.closePath();
    fctx.fill();

    // MID: Wide SF Bay water + USS Hornet Carrier ("12") + Alameda Naval Hangars + Sailboats
    mctx.fillStyle = p.lakeWater;
    mctx.fillRect(0, LAYER_HEIGHT - 82, TILE_WIDTH, 82);
    mctx.strokeStyle = "#09090B";
    mctx.lineWidth = 3;
    mctx.beginPath();
    mctx.moveTo(0, LAYER_HEIGHT - 82);
    mctx.lineTo(TILE_WIDTH, LAYER_HEIGHT - 82);
    mctx.stroke();

    // USS Hornet Aircraft Carrier (x ~ 220)
    const cx = 220;
    mctx.fillStyle = "#334155";
    mctx.strokeStyle = "#09090B";
    mctx.lineWidth = 2.5;
    mctx.beginPath();
    mctx.moveTo(cx, LAYER_HEIGHT - 78);
    mctx.lineTo(cx + 22, LAYER_HEIGHT - 114);
    mctx.lineTo(cx + 310, LAYER_HEIGHT - 114);
    mctx.lineTo(cx + 332, LAYER_HEIGHT - 78);
    mctx.closePath();
    mctx.fill();
    mctx.stroke();
    mctx.fillStyle = "#475569";
    mctx.fillRect(cx + 160, LAYER_HEIGHT - 166, 52, 52);
    mctx.strokeRect(cx + 160, LAYER_HEIGHT - 166, 52, 52);
    mctx.fillStyle = "#FACC15";
    mctx.font = `900 16px ${this.fontRusso}`;
    mctx.textAlign = "center";
    mctx.fillText("12", cx + 186, LAYER_HEIGHT - 134);

    // Naval Air Station Alameda curved Quonset Hangars
    for (const hx of [820, 1080]) {
      mctx.fillStyle = "#64748B";
      mctx.strokeStyle = "#09090B";
      mctx.lineWidth = 3;
      mctx.beginPath();
      mctx.moveTo(hx, LAYER_HEIGHT - 78);
      mctx.lineTo(hx, LAYER_HEIGHT - 122);
      mctx.quadraticCurveTo(hx + 85, LAYER_HEIGHT - 168, hx + 170, LAYER_HEIGHT - 122);
      mctx.lineTo(hx + 170, LAYER_HEIGHT - 78);
      mctx.closePath();
      mctx.fill();
      mctx.stroke();
    }

    // Sailboats on the bay
    for (const sx of [640, 1380, 1460]) {
      mctx.fillStyle = "#F8FAFC";
      mctx.strokeStyle = "#09090B";
      mctx.lineWidth = 2;
      mctx.beginPath();
      mctx.moveTo(sx, LAYER_HEIGHT - 84);
      mctx.lineTo(sx, LAYER_HEIGHT - 128);
      mctx.lineTo(sx + 26, LAYER_HEIGHT - 84);
      mctx.closePath();
      mctx.fill();
      mctx.stroke();
    }

    // NEAR: Alameda pastel island bungalows + shoreline railings + beach palms
    const cottages = [
      { x: 110, w: 120, h: 92, color: "#FCA5A5", roof: "#7C2D12" },
      { x: 540, w: 130, h: 98, color: "#93C5FD", roof: "#1E3A5F" },
      { x: 1020, w: 125, h: 94, color: "#FDE68A", roof: "#78350F" },
    ];
    for (const c of cottages) {
      nctx.fillStyle = c.color;
      nctx.strokeStyle = "#09090B";
      nctx.lineWidth = 3;
      nctx.fillRect(c.x, LAYER_HEIGHT - c.h, c.w, c.h);
      nctx.strokeRect(c.x, LAYER_HEIGHT - c.h, c.w, c.h);
      // Pitched gable roof
      nctx.fillStyle = c.roof;
      nctx.beginPath();
      nctx.moveTo(c.x - 10, LAYER_HEIGHT - c.h);
      nctx.lineTo(c.x + c.w * 0.5, LAYER_HEIGHT - c.h - 36);
      nctx.lineTo(c.x + c.w + 10, LAYER_HEIGHT - c.h);
      nctx.closePath();
      nctx.fill();
      nctx.stroke();
      // Porch window
      nctx.fillStyle = "#FEF08A";
      nctx.fillRect(c.x + 24, LAYER_HEIGHT - 56, 32, 28);
      nctx.strokeRect(c.x + 24, LAYER_HEIGHT - 56, 32, 28);
    }

    for (const px of [40, 340, 780, 1260, 1460]) {
      this.paintPalmTree(nctx, px, p.isNight);
    }
  }

  /** BIOME 4: San Pablo Ave Late-Night Taco Run (Emeryville lofts, neon taquerias, taco truck, motels) */
  private paintSanPabloNight(
    fctx: CanvasRenderingContext2D,
    mctx: CanvasRenderingContext2D,
    nctx: CanvasRenderingContext2D,
    p: SkyPalette,
  ): void {
    this.paintHillRidge(fctx, 130, 32, 14, p.hillsFar, 2.1);

    // MID: Low-rise Emeryville brick warehouses & neon highway motels
    for (const b of [
      { x: 60, w: 220, h: 110 },
      { x: 420, w: 190, h: 125 },
      { x: 820, w: 240, h: 105 },
      { x: 1220, w: 210, h: 120 },
    ]) {
      mctx.fillStyle = p.midBuilding;
      mctx.strokeStyle = "#09090B";
      mctx.lineWidth = 3;
      mctx.fillRect(b.x, LAYER_HEIGHT - b.h, b.w, b.h);
      mctx.strokeRect(b.x, LAYER_HEIGHT - b.h, b.w, b.h);
      mctx.fillStyle = "#F59E0B";
      for (let wx = b.x + 18; wx < b.x + b.w - 22; wx += 32) {
        mctx.fillRect(wx, LAYER_HEIGHT - b.h + 22, 16, 14);
      }
    }

    // Tall neon MOTEL sign
    mctx.fillStyle = "#18181B";
    mctx.strokeStyle = "#EC4899";
    mctx.lineWidth = 3;
    mctx.fillRect(670, LAYER_HEIGHT - 225, 64, 90);
    mctx.strokeRect(670, LAYER_HEIGHT - 225, 64, 90);
    mctx.fillStyle = "#EC4899";
    mctx.font = `900 13px ${this.fontRusso}`;
    mctx.textAlign = "center";
    mctx.fillText("MOTEL", 702, LAYER_HEIGHT - 175);

    // NEAR: Late-night taqueria strip, neon signs & glowing El Cerrito Taco Truck!
    const spots = [
      { x: 80, w: 185, h: 108, neon: "#F97316", label: "TAQUERIA" },
      { x: 460, w: 175, h: 115, neon: "#22D3EE", label: "OPEN 24H" },
      { x: 1180, w: 190, h: 112, neon: "#4ADE80", label: "AUTO PARTS" },
    ];
    for (const s of spots) {
      nctx.fillStyle = "#1E293B";
      nctx.strokeStyle = "#09090B";
      nctx.lineWidth = 3;
      nctx.fillRect(s.x, LAYER_HEIGHT - s.h, s.w, s.h);
      nctx.strokeRect(s.x, LAYER_HEIGHT - s.h, s.w, s.h);

      nctx.fillStyle = "#09090B";
      nctx.strokeStyle = s.neon;
      nctx.lineWidth = 2.5;
      nctx.fillRect(s.x + 14, LAYER_HEIGHT - s.h + 14, s.w - 28, 24);
      nctx.strokeRect(s.x + 14, LAYER_HEIGHT - s.h + 14, s.w - 28, 24);
      nctx.fillStyle = s.neon;
      nctx.font = `900 12px ${this.fontRusso}`;
      nctx.textAlign = "center";
      nctx.fillText(s.label, s.x + s.w / 2, LAYER_HEIGHT - s.h + 30);

      nctx.fillStyle = "#FEF08A";
      nctx.fillRect(s.x + 20, LAYER_HEIGHT - 46, s.w - 40, 38);
      nctx.strokeStyle = "#09090B";
      nctx.strokeRect(s.x + 20, LAYER_HEIGHT - 46, s.w - 40, 38);
    }

    // Glowing Taco Truck (x ~ 820)
    const tx = 820;
    nctx.fillStyle = "#F8FAFC";
    nctx.strokeStyle = "#09090B";
    nctx.lineWidth = 3;
    nctx.fillRect(tx, LAYER_HEIGHT - 78, 160, 62);
    nctx.strokeRect(tx, LAYER_HEIGHT - 78, 160, 62);
    nctx.fillStyle = "#EF4444";
    nctx.fillRect(tx, LAYER_HEIGHT - 42, 160, 14);
    nctx.fillStyle = "#FEF08A";
    nctx.fillRect(tx + 24, LAYER_HEIGHT - 68, 86, 26);
    nctx.strokeRect(tx + 24, LAYER_HEIGHT - 68, 86, 26);
    nctx.fillStyle = "#09090B";
    nctx.font = `900 12px ${this.fontBangers}`;
    nctx.textAlign = "center";
    nctx.fillText("510 TACOS", tx + 67, LAYER_HEIGHT - 51);

    this.paintUtilityPoles(nctx, [20, 380, 740, 1100, 1460], true);
  }

  /** BIOME 5: Grizzly Peak & Skyline Blvd (ZERO city buildings — pure redwoods, ridges, observatory & guardrails!) */
  private paintHillsRedwoods(
    fctx: CanvasRenderingContext2D,
    mctx: CanvasRenderingContext2D,
    nctx: CanvasRenderingContext2D,
    p: SkyPalette,
  ): void {
    // FAR: Dramatic high coastal ridges + soft fog wisps
    this.paintHillRidge(fctx, 215, 58, 28, p.hillsFar, 0.3);
    fctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    for (let fx = 60; fx < TILE_WIDTH; fx += 340) {
      fctx.beginPath();
      fctx.ellipse(fx, LAYER_HEIGHT - 140, 140, 22, 0, 0, Math.PI * 2);
      fctx.fill();
    }

    // MID: Wooded secondary ridge + towering redwood groves + Grizzly radio tower & Chabot dome
    this.paintHillRidge(mctx, 130, 36, 18, p.hillsMid, 1.8);

    // Grizzly / Vollmer Peak Radio Tower (x ~ 420)
    mctx.strokeStyle = "#09090B";
    mctx.lineWidth = 3.5;
    mctx.beginPath();
    mctx.moveTo(404, LAYER_HEIGHT - 145);
    mctx.lineTo(420, LAYER_HEIGHT - 275);
    mctx.lineTo(436, LAYER_HEIGHT - 145);
    mctx.moveTo(409, LAYER_HEIGHT - 185);
    mctx.lineTo(431, LAYER_HEIGHT - 185);
    mctx.moveTo(414, LAYER_HEIGHT - 225);
    mctx.lineTo(426, LAYER_HEIGHT - 225);
    mctx.stroke();
    mctx.fillStyle = "#EF4444";
    mctx.beginPath();
    mctx.arc(420, LAYER_HEIGHT - 278, 5, 0, Math.PI * 2);
    mctx.fill();

    // Chabot Space & Science Center Observatory Dome (x ~ 1160)
    mctx.fillStyle = "#E4E4E7";
    mctx.strokeStyle = "#09090B";
    mctx.lineWidth = 3;
    mctx.beginPath();
    mctx.arc(1160, LAYER_HEIGHT - 142, 42, Math.PI, 0);
    mctx.closePath();
    mctx.fill();
    mctx.stroke();
    mctx.fillStyle = "#A1A1AA";
    mctx.fillRect(1112, LAYER_HEIGHT - 142, 96, 36);
    mctx.strokeRect(1112, LAYER_HEIGHT - 142, 96, 36);

    // Mid-distance redwood clusters
    const midTrees = [
      { x: 90, h: 205, w: 36 },
      { x: 145, h: 245, w: 42 },
      { x: 210, h: 190, w: 34 },
      { x: 560, h: 230, w: 40 },
      { x: 630, h: 265, w: 46 },
      { x: 705, h: 210, w: 38 },
      { x: 930, h: 240, w: 44 },
      { x: 995, h: 195, w: 36 },
      { x: 1360, h: 255, w: 44 },
      { x: 1440, h: 215, w: 38 },
    ];
    for (const t of midTrees) {
      this.paintRedwoodTree(mctx, t.x, t.h, t.w, p.foliageDark);
    }

    // NEAR: Foreground redwoods, rocky hillside outcrops, and wooden mountain guardrails
    const nearTrees = [
      { x: 60, h: 270, w: 50 },
      { x: 340, h: 295, w: 54 },
      { x: 780, h: 265, w: 48 },
      { x: 1080, h: 290, w: 52 },
      { x: 1490, h: 275, w: 50 },
    ];
    for (const t of nearTrees) {
      this.paintRedwoodTree(nctx, t.x, t.h, t.w, p.foliageBright);
    }

    // Wooden scenic overlook guardrail running along the ridge
    nctx.fillStyle = "#92400E";
    nctx.strokeStyle = "#09090B";
    nctx.lineWidth = 2.5;
    nctx.fillRect(0, LAYER_HEIGHT - 34, TILE_WIDTH, 10);
    nctx.strokeRect(0, LAYER_HEIGHT - 34, TILE_WIDTH, 10);
    for (let gx = 20; gx < TILE_WIDTH; gx += 80) {
      nctx.fillStyle = "#78350F";
      nctx.fillRect(gx, LAYER_HEIGHT - 40, 10, 40);
      nctx.strokeRect(gx, LAYER_HEIGHT - 40, 10, 40);
    }
  }

  /** BIOME 6: Orinda / Lamorinda Suburbs (Midnight Tunnel exit — rolling oak hills, pines, quiet homes, ZERO Oakland buildings!) */
  private paintOrindaSuburbs(
    fctx: CanvasRenderingContext2D,
    mctx: CanvasRenderingContext2D,
    nctx: CanvasRenderingContext2D,
    p: SkyPalette,
  ): void {
    // FAR: Soft rolling Briones & Las Trampas hills
    this.paintHillRidge(fctx, 185, 44, 20, p.hillsFar, 2.6);

    // MID: Rolling valley oak hills + distant Orinda Theatre art-deco spire + hillside ranch homes with warm glowing windows
    this.paintHillRidge(mctx, 110, 26, 12, p.hillsMid, 0.7);

    // Warm hillside home lights tucked into the Lamorinda hills
    const homes = [
      { x: 210, y: LAYER_HEIGHT - 125, w: 56, h: 28 },
      { x: 580, y: LAYER_HEIGHT - 135, w: 62, h: 30 },
      { x: 1020, y: LAYER_HEIGHT - 118, w: 58, h: 28 },
      { x: 1380, y: LAYER_HEIGHT - 128, w: 64, h: 30 },
    ];
    for (const h of homes) {
      mctx.fillStyle = "#1C1917";
      mctx.strokeStyle = "#09090B";
      mctx.lineWidth = 2;
      mctx.fillRect(h.x, h.y, h.w, h.h);
      mctx.strokeRect(h.x, h.y, h.w, h.h);
      // Low ranch roofline
      mctx.beginPath();
      mctx.moveTo(h.x - 8, h.y);
      mctx.lineTo(h.x + h.w / 2, h.y - 16);
      mctx.lineTo(h.x + h.w + 8, h.y);
      mctx.closePath();
      mctx.fill();
      mctx.stroke();
      // Warm glowing windows
      mctx.fillStyle = "#FDE047";
      mctx.fillRect(h.x + 10, h.y + 8, 12, 10);
      mctx.fillRect(h.x + 32, h.y + 8, 14, 10);
    }

    // Subtle Orinda Theatre vintage vertical tower glow in distance (x ~ 820)
    mctx.fillStyle = "#1E293B";
    mctx.strokeStyle = "#09090B";
    mctx.lineWidth = 2.5;
    mctx.fillRect(795, LAYER_HEIGHT - 165, 52, 75);
    mctx.strokeRect(795, LAYER_HEIGHT - 165, 52, 75);
    mctx.fillStyle = "#38BDF8";
    mctx.fillRect(816, LAYER_HEIGHT - 205, 10, 44);
    mctx.strokeRect(816, LAYER_HEIGHT - 205, 10, 44);

    // Mid-distance valley pines & oaks
    for (const tx of [90, 380, 690, 920, 1220, 1510]) {
      this.paintRedwoodTree(mctx, tx, 175, 34, p.foliageDark);
    }

    // NEAR: Lush California live oaks, creekside wooden rail fence & warm suburban lampposts
    for (const ox of [140, 490, 880, 1270]) {
      this.paintOakTree(nctx, ox, 185, 54, p.foliageBright);
    }
    for (const px of [310, 1090, 1490]) {
      this.paintRedwoodTree(nctx, px, 225, 42, p.foliageDark);
    }

    // Split-rail wooden valley fence
    nctx.fillStyle = "#57534E";
    nctx.strokeStyle = "#09090B";
    nctx.lineWidth = 2;
    nctx.fillRect(0, LAYER_HEIGHT - 28, TILE_WIDTH, 5);
    nctx.fillRect(0, LAYER_HEIGHT - 14, TILE_WIDTH, 5);
    for (let fx = 25; fx < TILE_WIDTH; fx += 90) {
      nctx.fillRect(fx, LAYER_HEIGHT - 36, 7, 36);
      nctx.strokeRect(fx, LAYER_HEIGHT - 36, 7, 36);
    }

    // Quiet suburban acorn streetlamps
    for (const lx of [220, 700, 1180]) {
      nctx.fillStyle = "#27272A";
      nctx.fillRect(lx, LAYER_HEIGHT - 140, 6, 140);
      nctx.fillStyle = "#FEF08A";
      nctx.beginPath();
      nctx.arc(lx + 3, LAYER_HEIGHT - 145, 7, 0, Math.PI * 2);
      nctx.fill();
      const cone = nctx.createRadialGradient(
        lx + 3,
        LAYER_HEIGHT - 145,
        4,
        lx + 3,
        LAYER_HEIGHT - 110,
        75,
      );
      cone.addColorStop(0, "rgba(254, 240, 138, 0.25)");
      cone.addColorStop(1, "rgba(254, 240, 138, 0)");
      nctx.fillStyle = cone;
      nctx.beginPath();
      nctx.arc(lx + 3, LAYER_HEIGHT - 125, 75, 0, Math.PI * 2);
      nctx.fill();
    }
  }

  private paintUtilityPoles(
    nctx: CanvasRenderingContext2D,
    poleXs: number[],
    isNight: boolean,
  ): void {
    for (const ux of poleXs) {
      nctx.fillStyle = "#451A03";
      nctx.strokeStyle = "#09090B";
      nctx.lineWidth = 2.5;
      nctx.fillRect(ux, LAYER_HEIGHT - 210, 9, 210);
      nctx.strokeRect(ux, LAYER_HEIGHT - 210, 9, 210);
      nctx.fillRect(ux - 14, LAYER_HEIGHT - 196, 36, 6);
      nctx.strokeRect(ux - 14, LAYER_HEIGHT - 196, 36, 6);

      nctx.fillStyle = "#FFD700";
      nctx.beginPath();
      nctx.arc(ux + 20, LAYER_HEIGHT - 190, 5, 0, Math.PI * 2);
      nctx.fill();
      if (isNight) {
        const wrapOffsets = [0];
        if (ux - 32 < 0) wrapOffsets.push(TILE_WIDTH);
        if (ux + 72 > TILE_WIDTH) wrapOffsets.push(-TILE_WIDTH);
        for (const dx of wrapOffsets) {
          const wx = ux + dx;
          const cone = nctx.createLinearGradient(
            wx + 20,
            LAYER_HEIGHT - 190,
            wx + 20,
            LAYER_HEIGHT,
          );
          cone.addColorStop(0, "rgba(255, 215, 0, 0.24)");
          cone.addColorStop(1, "rgba(255, 215, 0, 0)");
          nctx.fillStyle = cone;
          nctx.beginPath();
          nctx.moveTo(wx + 14, LAYER_HEIGHT - 186);
          nctx.lineTo(wx + 26, LAYER_HEIGHT - 186);
          nctx.lineTo(wx + 72, LAYER_HEIGHT);
          nctx.lineTo(wx - 32, LAYER_HEIGHT);
          nctx.closePath();
          nctx.fill();
        }
      }
    }

    // Power wires spanning across tile
    nctx.strokeStyle = "rgba(9, 9, 11, 0.65)";
    nctx.lineWidth = 1.5;
    nctx.beginPath();
    nctx.moveTo(0, LAYER_HEIGHT - 193);
    for (let i = 0; i < poleXs.length; i++) {
      const curr = poleXs[i]!;
      const next = i + 1 < poleXs.length ? poleXs[i + 1]! : TILE_WIDTH;
      nctx.quadraticCurveTo(
        (curr + next) * 0.5,
        LAYER_HEIGHT - 172,
        next + 5,
        LAYER_HEIGHT - 193,
      );
    }
    nctx.stroke();
  }

  private drawTiledLayer(
    ctx: CanvasRenderingContext2D,
    layer: HTMLCanvasElement | null,
    scrollPx: number,
    top: number,
    drawHeight: number,
  ): void {
    if (!layer) return;
    const drawWidth = (TILE_WIDTH * drawHeight) / LAYER_HEIGHT;
    const offset = ((scrollPx % drawWidth) + drawWidth) % drawWidth;
    for (let x = -offset; x < this.width; x += drawWidth) {
      ctx.drawImage(layer, x, top, drawWidth, drawHeight);
    }
  }

  private drawRoadAndHazards(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    bikeX: number,
    palette: SkyPalette,
    snapshot: RideTelemetrySnapshot,
    tracks: {
      track0Y: number;
      track1Y: number;
      dividerY: number;
      yellowStripeY: number;
    },
    lanePos: number,
  ): void {
    const left = -bikeX - 180;
    const right = w - bikeX + 240;
    const roadSpan = right - left;

    // Sidewalk strip above road
    ctx.fillStyle = palette.sidewalk;
    ctx.fillRect(left, -24, roadSpan, 24);
    ctx.strokeStyle = "#09090B";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(left, -24);
    ctx.lineTo(right, -24);
    ctx.moveTo(left, 0);
    ctx.lineTo(right, 0);
    ctx.stroke();

    // Asphalt deck (deep enough so steep +12% climbs never expose sky)
    ctx.fillStyle = palette.roadTop;
    ctx.fillRect(left, 0, roadSpan, h + Math.ceil(w * 0.25));

    // Subtle 2-track swerve lane divider
    const pxPerMeter = this.getPxPerMeter();
    const laneDividerScroll = (snapshot.distanceM * pxPerMeter) % 110;
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    for (let x = left - laneDividerScroll; x < right; x += 110) {
      ctx.fillRect(x, tracks.dividerY - 1, 44, 2.5);
    }

    // Scrolling dashed yellow road centerline markings
    const roadScroll = (snapshot.distanceM * pxPerMeter) % 140;
    ctx.fillStyle = palette.roadStripe;
    for (let x = left - roadScroll; x < right; x += 140) {
      ctx.fillRect(x, tracks.yellowStripeY, 68, 7);
    }

    // Distance mile-markers every 250m
    const markerSpacingM = 250;
    const firstMarkerM =
      Math.floor((snapshot.distanceM - 25) / markerSpacingM) * markerSpacingM;
    for (let m = firstMarkerM; m <= snapshot.distanceM + 60; m += markerSpacingM) {
      if (m <= 0) continue;
      const mx = (m - snapshot.distanceM) * pxPerMeter;
      if (mx < left || mx > right) continue;
      ctx.fillStyle = "#18181B";
      ctx.fillRect(mx - 2, -62, 5, 40);
      ctx.fillStyle = "#FFD700";
      ctx.strokeStyle = "#09090B";
      ctx.lineWidth = 2.5;
      ctx.fillRect(mx - 24, -84, 48, 22);
      ctx.strokeRect(mx - 24, -84, 48, 22);
      ctx.fillStyle = "#09090B";
      ctx.font = `900 11px ${this.fontRusso}`;
      ctx.textAlign = "center";
      const miles = (m / 1609.34).toFixed(1);
      ctx.fillText(`${miles}MI`, mx, -69);
    }

    // Roadside comic landmark signs
    this.drawLandmarkSignage(ctx, left, right, pxPerMeter, snapshot);

    // Real potholes on 2-track asphalt
    if (snapshot.upcomingPotholes !== undefined) {
      for (const hole of snapshot.upcomingPotholes) {
        const px = (hole.positionM - snapshot.distanceM) * pxPerMeter;
        if (px < left || px > right) continue;
        const py = hole.lane === 0 ? tracks.track0Y : tracks.track1Y;
        const distAheadM = hole.positionM - snapshot.distanceM;
        const inMyTrack =
          !hole.hit &&
          !hole.dodged &&
          distAheadM > -0.5 &&
          Math.abs(lanePos - hole.lane) < 0.5;
        const urgentDanger = inMyTrack && distAheadM >= 0 && distAheadM <= 30;
        this.drawRealPothole(ctx, px, py, {
          inMyTrack,
          urgentDanger,
          dodged: hole.dodged,
          lane: hole.lane,
        });
      }
    } else if (snapshot.upcomingPotholesM !== undefined) {
      for (const pm of snapshot.upcomingPotholesM) {
        const px = (pm - snapshot.distanceM) * pxPerMeter;
        if (px < left || px > right) continue;
        const distAheadM = pm - snapshot.distanceM;
        const inMyTrack = distAheadM > -0.5 && lanePos < 0.5;
        const urgentDanger = inMyTrack && distAheadM >= 0 && distAheadM <= 30;
        this.drawRealPothole(ctx, px, tracks.track0Y, {
          inMyTrack,
          urgentDanger,
          dodged: false,
          lane: 0,
        });
      }
    } else {
      const patchSpacing = 260;
      const patchOffset = (snapshot.distanceM * pxPerMeter) % patchSpacing;
      ctx.fillStyle = "#09090B";
      for (let x = left - patchOffset; x < right; x += patchSpacing) {
        ctx.beginPath();
        ctx.ellipse(x + 80, tracks.track0Y, 16, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // World-placed Overhead Stoplight Gantry
    if (snapshot.nextStoplightM != null) {
      const gantryX =
        (snapshot.nextStoplightM - snapshot.distanceM) * pxPerMeter;
      if (gantryX >= -bikeX - 60 && gantryX <= w - bikeX + 80) {
        const isRed = snapshot.nextStoplightState
          ? snapshot.nextStoplightState === "red" || snapshot.stoplightRedSec > 0
          : snapshot.stoplightRedSec > 0;
        this.drawStoplightGantry(ctx, gantryX, isRed);
      }
    } else if (snapshot.atStoplight || snapshot.stoplightRedSec > 0) {
      const gantryX = snapshot.atStoplight ? 130 : 210;
      this.drawStoplightGantry(ctx, gantryX, snapshot.stoplightRedSec > 0);
    }
  }

  private drawRealPothole(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    opts: {
      inMyTrack: boolean;
      urgentDanger: boolean;
      dodged: boolean;
      lane: 0 | 1;
    },
  ): void {
    ctx.save();

    if (opts.urgentDanger) {
      const pulse = 0.55 + 0.45 * Math.sin(this.elapsedRenderSec * 14);
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(px, py, 25, 10, 0, 0, Math.PI * 2);
      ctx.stroke();

      const arrowDir = opts.lane === 0 ? 1 : -1;
      const bob = Math.sin(this.elapsedRenderSec * 12) * 2.5 * arrowDir;
      const ax = px - 28;
      const ay = py + bob;
      ctx.fillStyle = "#FFD700";
      ctx.strokeStyle = "#09090B";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay + arrowDir * 8);
      ctx.lineTo(ax - 7, ay - arrowDir * 4);
      ctx.lineTo(ax + 7, ay - arrowDir * 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (opts.dodged) {
      ctx.strokeStyle = "rgba(52, 211, 153, 0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py, 20, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (opts.inMyTrack) {
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(px, py, 20, 7, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(px - 22, py - 1);
      ctx.lineTo(px - 28, py - 4);
      ctx.moveTo(px + 21, py + 1);
      ctx.lineTo(px + 27, py + 4);
      ctx.moveTo(px - 8, py - 7);
      ctx.lineTo(px - 12, py - 11);
      ctx.stroke();
    } else {
      ctx.strokeStyle = "#52525B";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py, 19, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = "#09090B";
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px, py, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#18181B";
    ctx.beginPath();
    ctx.ellipse(px + 2, py + 0.5, 10, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawStoplightGantry(
    ctx: CanvasRenderingContext2D,
    gantryX: number,
    isRed: boolean,
  ): void {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(gantryX - 18, 2, 10, 88);

    ctx.fillStyle = "#52525B";
    ctx.strokeStyle = "#09090B";
    ctx.lineWidth = 3;
    ctx.fillRect(gantryX, -178, 12, 156);
    ctx.strokeRect(gantryX, -178, 12, 156);
    ctx.fillRect(gantryX - 96, -172, 108, 10);
    ctx.strokeRect(gantryX - 96, -172, 108, 10);

    const sx = gantryX - 88;
    const sy = -166;
    ctx.fillStyle = "#18181B";
    ctx.fillRect(sx, sy, 26, 62);
    ctx.strokeRect(sx, sy, 26, 62);

    ctx.fillStyle = isRed ? "#EF4444" : "#450A0A";
    ctx.beginPath();
    ctx.arc(sx + 13, sy + 14, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#422006";
    ctx.beginPath();
    ctx.arc(sx + 13, sy + 31, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isRed ? "#052E16" : "#22C55E";
    ctx.beginPath();
    ctx.arc(sx + 13, sy + 48, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawLandmarkSignage(
    ctx: CanvasRenderingContext2D,
    left: number,
    right: number,
    pxPerMeter: number,
    snapshot: RideTelemetrySnapshot,
  ): void {
    const lm = snapshot.landmark?.toLowerCase() ?? "";
    if (!lm) return;

    if (lm.includes("fox")) {
      const worldM = Math.floor(snapshot.distanceM / 180) * 180 + 24;
      const sx = (worldM - snapshot.distanceM) * pxPerMeter;
      if (sx >= left - 40 && sx <= right + 40) {
        ctx.save();
        ctx.fillStyle = "#18181B";
        ctx.strokeStyle = "#09090B";
        ctx.lineWidth = 3;
        ctx.fillRect(sx - 5, -135, 10, 113);
        ctx.strokeRect(sx - 5, -135, 10, 113);

        ctx.fillStyle = "#DC2626";
        ctx.fillRect(sx - 44, -176, 88, 44);
        ctx.strokeRect(sx - 44, -176, 88, 44);

        ctx.fillStyle = "#FFD700";
        ctx.fillRect(sx - 38, -142, 76, 18);
        ctx.strokeRect(sx - 38, -142, 76, 18);

        ctx.fillStyle = "#FFD700";
        ctx.font = `900 20px ${this.fontBangers}`;
        ctx.textAlign = "center";
        ctx.fillText("FOX", sx, -150);
        ctx.fillStyle = "#09090B";
        ctx.font = `900 10px ${this.fontRusso}`;
        ctx.fillText("THEATER", sx, -129);
        ctx.restore();
      }
    } else if (lm.includes("grizzly peak")) {
      const worldM = Math.floor((snapshot.distanceM + 20) / 140) * 140 + 26;
      const sx = (worldM - snapshot.distanceM) * pxPerMeter;
      if (sx >= left - 40 && sx <= right + 40) {
        ctx.save();
        ctx.fillStyle = "#451A03";
        ctx.strokeStyle = "#09090B";
        ctx.lineWidth = 3;
        ctx.fillRect(sx - 36, -98, 7, 76);
        ctx.strokeRect(sx - 36, -98, 7, 76);
        ctx.fillRect(sx + 29, -98, 7, 76);
        ctx.strokeRect(sx + 29, -98, 7, 76);

        ctx.fillStyle = "#78350F";
        ctx.fillRect(sx - 56, -132, 112, 46);
        ctx.strokeRect(sx - 56, -132, 112, 46);

        ctx.fillStyle = "#FFD700";
        ctx.fillRect(sx - 50, -126, 100, 34);
        ctx.strokeRect(sx - 50, -126, 100, 34);

        ctx.fillStyle = "#09090B";
        ctx.font = `900 14px ${this.fontBangers}`;
        ctx.textAlign = "center";
        ctx.fillText("GRIZZLY PEAK", sx, -110);
        ctx.font = `900 9px ${this.fontRusso}`;
        ctx.fillText("OVERLOOK • 1754 FT", sx, -97);
        ctx.restore();
      }
    }
  }

  private updateAndDrawSmoke(
    ctx: CanvasRenderingContext2D,
    dt: number,
    tipX: number,
    tipY: number,
    snap: RideTelemetrySnapshot,
    metersPerSec: number,
    gradeRad: number,
  ): void {
    const density = snap.smoke.density;
    if (snap.engineRunning && !snap.stalled && density > 0.04) {
      const rpmPuffHz = Math.max(8, Math.min(44, (snap.rpm / 60) * 0.45));
      const emitRate = rpmPuffHz * (0.45 + density * 0.95);
      this.smokeAccum += emitRate * dt;
      while (this.smokeAccum >= 1) {
        this.smokeAccum -= 1;
        this.smokeStepCount += 1;
        if (this.shouldEmitSmokePuff(snap, this.smokeStepCount)) {
          this.spawnSmokeParticle(
            tipX,
            tipY,
            snap.smoke.tint,
            density,
            metersPerSec,
            gradeRad,
          );
        }
      }
    }

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i]!;
      if (!p.active) continue;

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }

      const progress = p.life / p.maxLife;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 14 * dt;
      p.vx *= Math.pow(0.45, dt);
      p.radius = p.radius + (p.maxRadius - p.radius) * Math.min(1, dt * 4);

      const alpha = (1 - progress) * (p.tint === "clear" ? 0.14 : 0.72);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);

      if (p.tint === "thick-blue-grey") {
        ctx.fillStyle = "#94A3B8";
      } else if (p.tint === "light-blue") {
        ctx.fillStyle = "#93C5FD";
      } else if (p.tint === "white-steam") {
        ctx.fillStyle = "#F8FAFC";
      } else {
        ctx.fillStyle = "#E2E8F0";
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();

      if (p.outlined && p.radius > 7) {
        ctx.strokeStyle = "#09090B";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private shouldEmitSmokePuff(
    snap: RideTelemetrySnapshot,
    step: number,
  ): boolean {
    switch (snap.misfirePattern) {
      case "alternate":
        return step % 4 === 0 || step % 4 === 1;
      case "random": {
        const skipChance = Math.min(0.75, Math.max(0.28, snap.misfireRate));
        return Math.random() > skipChance;
      }
      case "high-rpm": {
        if (snap.rpm < 4500) return true;
        const dropChance = Math.min(0.72, Math.max(0.3, snap.misfireRate));
        return Math.random() > dropChance;
      }
      case "dead":
        return Math.random() < 0.12;
      case "none":
      default:
        return true;
    }
  }

  private spawnSmokeParticle(
    x: number,
    y: number,
    tint: SmokeTint,
    density: number,
    metersPerSec: number,
    gradeRad: number,
  ): void {
    const p = this.particles[this.particleCursor]!;
    this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;

    const ejectSpeed = 65 + Math.random() * 25;
    const cosG = Math.cos(gradeRad);
    const sinG = Math.sin(gradeRad);

    p.active = true;
    p.x = x - Math.random() * 4;
    p.y = y + (Math.random() * 2 - 1) * 3;
    p.vx = -ejectSpeed * cosG - (metersPerSec * 14 + Math.random() * 20);
    p.vy = -ejectSpeed * sinG - 12 + (Math.random() * 2 - 1) * 14;
    p.radius = 3.5 + density * 3;
    p.maxRadius =
      tint === "thick-blue-grey"
        ? 16 + density * 14
        : tint === "white-steam"
          ? 14 + density * 10
          : 9 + density * 7;
    p.life = 0;
    p.maxLife = tint === "thick-blue-grey" ? 1.15 : 0.75;
    p.tint = tint;
    p.outlined = tint === "thick-blue-grey" && density > 0.45;
  }

  private drawSpeedLines(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    speedMph: number,
    powerbandActive: boolean,
  ): void {
    const intensity = Math.min(1, (speedMph - 25) / 25);
    const count = Math.floor(4 + intensity * 8);

    ctx.save();
    ctx.strokeStyle = powerbandActive
      ? "rgba(255, 215, 0, 0.52)"
      : "rgba(255, 255, 255, 0.38)";
    ctx.lineWidth = powerbandActive ? 2.5 : 1.8;

    for (let i = 0; i < count; i++) {
      const phase = (this.elapsedRenderSec * (1.8 + i * 0.13) + i * 0.37) % 1;
      const lx = w * (1 - phase);
      const ly = h * (0.14 + ((i * 73) % 72) / 100);
      const len = 38 + intensity * 74;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx - len, ly);
      ctx.stroke();
    }
    ctx.restore();
  }
}
