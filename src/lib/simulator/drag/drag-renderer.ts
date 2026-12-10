// Canvas 2D Nighttime Oakland Waterfront 2-Lane Drag Strip Renderer.
// Renders both the player's and rival's real-physics 2-stroke mopeds side-by-side
// using the single-source-of-truth Tuning Rides moped canvas renderer, with an
// animated Christmas Tree, Port of Oakland cranes, floodlights, and exhaust smoke.

import type { SmokeTint } from "../contract";
import { drawSharedMopedCanvas } from "../render/shared-bike-canvas";
import { DRAG_STRIP_LENGTH_M, type DragState, SIXTY_FOOT_M } from "./drag-sim";

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  age: number;
  maxAge: number;
  tint: SmokeTint;
}

export class DragRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 960;
  private height = 420;
  private dpr = 1;
  private playerWheel = 0;
  private rivalWheel = 0;
  private smoke: SmokePuff[] = [];
  private smokeTimer = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not initialize 2D context for Drag Strip");
    this.ctx = ctx;
    this.resize(canvas.clientWidth || 960, canvas.clientHeight || 420);
  }

  resize(width: number, height: number): void {
    const w = Math.max(280, Math.floor(width));
    const h = Math.max(160, Math.floor(height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === this.width && h === this.height && dpr === this.dpr) return;
    this.width = w;
    this.height = h;
    this.dpr = dpr;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
  }

  render(state: DragState, dt: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const horizonY = Math.round(h * 0.44);
    const roadH = h - horizonY;
    const rivalLaneY = horizonY + roadH * 0.34;
    const playerLaneY = horizonY + roadH * 0.72;
    const pxPerMeter = Math.max(8, Math.min(18, w / 46));
    const playerScreenX = Math.round(w * 0.28);

    this.playerWheel += state.playerSpeedMps * dt * 2.5;
    this.rivalWheel += state.rivalSpeedMps * dt * 2.5;

    // Spawn 2-stroke exhaust puffs for both bikes
    this.smokeTimer += dt * 18;
    while (this.smokeTimer >= 1) {
      this.smokeTimer -= 1;
      if (state.playerEngine.running && state.playerEngine.smokeDensity > 0.04) {
        this.smoke.push({
          x: playerScreenX - 44,
          y: playerLaneY - 10,
          vx: -70 - state.playerSpeedMps * 8,
          vy: -12 - Math.random() * 14,
          r: 5 + state.playerEngine.smokeDensity * 7,
          alpha: Math.min(0.82, 0.25 + state.playerEngine.smokeDensity * 0.6),
          age: 0,
          maxAge: 0.55,
          tint: state.playerEngine.smokeTint,
        });
      }
      const rivalScreenX = playerScreenX + (state.rivalX - state.playerX) * pxPerMeter;
      if (
        state.rivalEngine.running &&
        rivalScreenX > -60 &&
        rivalScreenX < w + 60
      ) {
        this.smoke.push({
          x: rivalScreenX - 38,
          y: rivalLaneY - 8,
          vx: -65 - state.rivalSpeedMps * 8,
          vy: -10 - Math.random() * 12,
          r: 4.5,
          alpha: 0.42,
          age: 0,
          maxAge: 0.48,
          tint: "light-blue",
        });
      }
    }
    for (const p of this.smoke) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += dt * 15;
    }
    this.smoke = this.smoke.filter((p) => p.age < p.maxAge);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Subtle camera shake on holeshot launch or red-light foul
    if (state.cameraShakeSec > 0) {
      const mag = Math.min(6, state.cameraShakeSec * 22);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // 1. Midnight Port of Oakland Sky
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, "#020617");
    sky.addColorStop(0.6, "#0F172A");
    sky.addColorStop(1, "#1E293B");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizonY + 4);

    // Stars
    ctx.fillStyle = "#FEF08A";
    for (let i = 0; i < 26; i++) {
      const sx = (((i * 131 + 17 - state.playerX * 0.4) % w) + w) % w;
      const sy = 10 + ((i * 47) % Math.max(20, horizonY - 45));
      ctx.fillRect(sx, sy, i % 3 === 0 ? 2 : 1.5, i % 3 === 0 ? 2 : 1.5);
    }

    // Port of Oakland Orange Gantry Cranes & Stadium Floodlights
    const craneTile = 440;
    const craneScroll = (state.playerX * 4.2) % craneTile;
    for (let base = -craneScroll; base < w + craneTile; base += craneTile) {
      const cx = base + 120;
      ctx.strokeStyle = "#EA580C";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 16, horizonY);
      ctx.lineTo(cx - 8, horizonY - 82);
      ctx.lineTo(cx + 8, horizonY - 82);
      ctx.lineTo(cx + 16, horizonY);
      ctx.moveTo(cx - 38, horizonY - 58);
      ctx.lineTo(cx + 60, horizonY - 58);
      ctx.moveTo(cx, horizonY - 82);
      ctx.lineTo(cx + 55, horizonY - 58);
      ctx.stroke();

      // Floodlight tower + warm beam
      const fx = base + 310;
      ctx.fillStyle = "#334155";
      ctx.fillRect(fx - 3, horizonY - 92, 6, 92);
      ctx.fillStyle = "#FEF08A";
      ctx.fillRect(fx - 14, horizonY - 96, 28, 7);
      const beam = ctx.createRadialGradient(fx, horizonY - 90, 4, fx, horizonY - 20, 120);
      beam.addColorStop(0, "rgba(254, 240, 138, 0.26)");
      beam.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = beam;
      ctx.fillRect(fx - 120, horizonY - 95, 240, 120);
    }

    // Concrete jersey barrier along horizon
    ctx.fillStyle = "#52525B";
    ctx.fillRect(0, horizonY - 8, w, 12);
    ctx.fillStyle = "#09090B";
    ctx.fillRect(0, horizonY + 4, w, 3);

    // 2. 2-Lane Drag Strip Asphalt
    ctx.fillStyle = "#18181B";
    ctx.fillRect(0, horizonY + 7, w, roadH);

    // VHT sticky rubber launch tracks
    ctx.fillStyle = "#111114";
    ctx.fillRect(0, rivalLaneY - 12, w, 24);
    ctx.fillRect(0, playerLaneY - 12, w, 24);

    // Center divider line
    const dashStep = 70;
    const dashOff = (state.playerX * pxPerMeter) % dashStep;
    ctx.fillStyle = "#E09F1F";
    const midY = horizonY + roadH * 0.52;
    for (let x = -dashOff - dashStep; x < w + dashStep; x += dashStep) {
      ctx.fillRect(x, midY, 34, 3);
    }

    // Track markers: START, 60FT, 200M, FINISH
    const markers = [
      { m: 0, label: "START", color: "#E09F1F" },
      { m: SIXTY_FOOT_M, label: "60 FT", color: "#94A3B8" },
      { m: 200, label: "1/8 MI", color: "#38BDF8" },
      { m: DRAG_STRIP_LENGTH_M, label: "FINISH 1/4 MI", color: "#34D399" },
    ];
    for (const mk of markers) {
      const mx = playerScreenX + (mk.m - state.playerX) * pxPerMeter;
      if (mx < -80 || mx > w + 80) continue;
      if (mk.m === DRAG_STRIP_LENGTH_M) {
        for (let row = 0; row < 12; row++) {
          for (let col = 0; col < 2; col++) {
            ctx.fillStyle = (row + col) % 2 === 0 ? "#F4EFE6" : "#09090B";
            ctx.fillRect(
              mx + col * 10,
              horizonY + 8 + row * (roadH / 12),
              10,
              roadH / 12 + 1,
            );
          }
        }
      } else {
        ctx.fillStyle = mk.color;
        ctx.fillRect(mx - 2, horizonY + 8, 4, roadH - 8);
      }
      ctx.fillStyle = "#09090B";
      ctx.fillRect(mx - 34, horizonY - 26, 68, 17);
      ctx.strokeStyle = mk.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(mx - 34, horizonY - 26, 68, 17);
      ctx.fillStyle = mk.color;
      ctx.font = "bold 9px monospace";
      ctx.textAlign = "center";
      ctx.fillText(mk.label, mx, horizonY - 14);
    }

    // 3. Glowing Christmas Tree right at the start line
    const treeX = playerScreenX + (3 - state.playerX) * pxPerMeter;
    if (treeX > -60 && treeX < w + 80) {
      this.drawChristmasTree(ctx, treeX, horizonY + 4, state.treeStage);
    }

    // 4. Exhaust smoke behind bikes
    for (const p of this.smoke) {
      const frac = 1 - p.age / p.maxAge;
      const rgb =
        p.tint === "thick-blue-grey"
          ? "148, 163, 184"
          : p.tint === "white-steam"
            ? "241, 245, 249"
            : "186, 230, 253";
      ctx.fillStyle = `rgba(${rgb}, ${p.alpha * frac})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Rival Bike (Top Lane) — shared Tuning Rides renderer scaled for depth
    const rivalScreenX = playerScreenX + (state.rivalX - state.playerX) * pxPerMeter;
    if (rivalScreenX > -120 && rivalScreenX < w + 120) {
      ctx.save();
      ctx.translate(rivalScreenX, rivalLaneY + 8);
      drawSharedMopedCanvas(ctx, {
        make: state.rivalBike.make,
        colorHex: state.rivalBike.colorHex,
        accentHex: state.rivalBike.accentHex,
        cylinderVisual: state.rivalProfile.cylinderVisual,
        exhaustVisual: state.rivalProfile.exhaustVisual,
        airFilterVisual: state.rivalProfile.airFilterVisual,
        wheelAngle: this.rivalWheel,
        isNight: true,
        scale: 0.78,
        chtC: state.rivalEngine.chtC,
        tuck: state.rivalSpeedMps > 10.5,
        helmetColorHex: "#38BDF8",
        tag: state.rival.name,
        tagColor: "#38BDF8",
      });
      ctx.restore();
    }

    // 6. Player Bike (Bottom Lane) — shared Tuning Rides renderer with launch wheelie lift
    ctx.save();
    ctx.translate(playerScreenX, playerLaneY + 8);
    if (state.playerLaunchWheelieSec > 0) {
      const lift = Math.min(1, state.playerLaunchWheelieSec / 0.35);
      ctx.translate(-14, 0);
      ctx.rotate(-0.26 * lift);
      ctx.translate(14, 0);
    }
    drawSharedMopedCanvas(ctx, {
      make: state.playerBike.make,
      colorHex: state.playerBike.colorHex,
      accentHex: state.playerBike.accentHex,
      cylinderVisual: state.playerProfile.cylinderVisual,
      exhaustVisual: state.playerProfile.exhaustVisual,
      airFilterVisual: state.playerProfile.airFilterVisual,
      wheelAngle: this.playerWheel,
      isNight: true,
      scale: 0.9,
      chtC: state.playerEngine.chtC,
      showHeatShimmer: true,
      elapsedSec: state.raceClockSec,
      tuck: state.playerTuck,
      tag: "YOU",
      tagColor: "#E09F1F",
    });
    ctx.restore();

    // 7. Powerband speed lines
    if (state.playerEngine.powerbandActive && state.playerSpeedMps > 10) {
      ctx.strokeStyle = "rgba(224, 159, 31, 0.28)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const ly = horizonY + 18 + ((i * 39) % Math.max(40, roadH - 36));
        const lx = w - (((state.raceClockSec * 980 + i * 173) % (w + 180)) - 60);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 65, ly);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawChristmasTree(
    ctx: CanvasRenderingContext2D,
    x: number,
    baseY: number,
    stage: DragState["treeStage"],
  ): void {
    ctx.save();
    ctx.fillStyle = "#27272A";
    ctx.strokeStyle = "#09090B";
    ctx.lineWidth = 2;
    ctx.fillRect(x - 10, baseY - 104, 20, 104);
    ctx.strokeRect(x - 10, baseY - 104, 20, 104);

    const bulbs = [
      { y: baseY - 88, on: stage >= 1 && stage !== -1, color: "#F59E0B" },
      { y: baseY - 70, on: stage >= 2 && stage !== -1, color: "#F59E0B" },
      { y: baseY - 52, on: stage >= 3 && stage !== -1, color: "#F59E0B" },
      { y: baseY - 34, on: stage === 4, color: "#22C55E" },
      { y: baseY - 16, on: stage === -1, color: "#EF4444" },
    ];

    for (const b of bulbs) {
      if (b.on) {
        ctx.fillStyle = b.color;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(x, b.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = b.on ? b.color : "#18181B";
      ctx.strokeStyle = "#09090B";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, b.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
