// Canvas 2D Nighttime Oakland Waterfront 2-Lane Drag Strip Renderer.
// Renders both the player's and rival's real-physics 2-stroke mopeds side-by-side
// with an animated Christmas Tree, Port of Oakland cranes, floodlights, and exhaust smoke.

import type { SimBikeMake, SmokeTint } from "../contract";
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
          x: playerScreenX - 38,
          y: playerLaneY - 6,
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
          x: rivalScreenX - 34,
          y: rivalLaneY - 6,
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
        // Checkered finish strip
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

    // 3. Glowing Christmas Tree right at the start line!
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

    // 5. Rival Bike (Top Lane)
    const rivalScreenX = playerScreenX + (state.rivalX - state.playerX) * pxPerMeter;
    if (rivalScreenX > -120 && rivalScreenX < w + 120) {
      this.drawBike(
        ctx,
        rivalScreenX,
        rivalLaneY,
        0.92,
        state.rivalBike.make,
        state.rivalBike.colorHex,
        state.rivalBike.accentHex,
        state.rivalProfile.exhaustVisual,
        this.rivalWheel,
        state.rivalSpeedMps > 10.5,
        state.rival.name,
        "#38BDF8",
      );
    }

    // 6. Player Bike (Bottom Lane)
    this.drawBike(
      ctx,
      playerScreenX,
      playerLaneY,
      1.06,
      state.playerBike.make,
      state.playerBike.colorHex,
      state.playerBike.accentHex,
      state.playerProfile.exhaustVisual,
      this.playerWheel,
      state.playerTuck,
      "YOU",
      "#E09F1F",
    );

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
    // Mast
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

  private drawBike(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    make: SimBikeMake,
    colorHex: string,
    accentHex: string,
    exhaustVisual: "stock" | "performance" | "race",
    wheelAngle: number,
    tucking: boolean,
    tag: string,
    tagColor: string,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath();
    ctx.ellipse(0, 8, 40, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wheels
    for (const wx of [-24, 25]) {
      ctx.save();
      ctx.translate(wx, -6);
      ctx.fillStyle = "#111114";
      ctx.strokeStyle = "#09090B";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#E4E4E7";
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(wheelAngle);
      ctx.strokeStyle = "#52525B";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Exhaust
    ctx.fillStyle = exhaustVisual === "race" ? "#E09F1F" : exhaustVisual === "performance" ? "#D4D4D8" : "#52525B";
    ctx.strokeStyle = "#09090B";
    ctx.lineWidth = 2;
    ctx.fillRect(-38, -10, 42, 5);
    ctx.strokeRect(-38, -10, 42, 5);

    // Frame silhouette
    ctx.fillStyle = colorHex;
    ctx.strokeStyle = "#09090B";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (make === "honda-hobbit") {
      ctx.moveTo(-26, -22);
      ctx.lineTo(-8, -24);
      ctx.lineTo(-2, -14);
      ctx.lineTo(8, -14);
      ctx.lineTo(15, -30);
      ctx.lineTo(19, -25);
      ctx.lineTo(9, -10);
      ctx.lineTo(-10, -10);
    } else if (make === "derbi-variant") {
      ctx.moveTo(-26, -25);
      ctx.lineTo(-4, -25);
      ctx.lineTo(0, -15);
      ctx.lineTo(10, -15);
      ctx.lineTo(16, -31);
      ctx.lineTo(20, -27);
      ctx.lineTo(10, -10);
      ctx.lineTo(-16, -10);
    } else {
      ctx.moveTo(-24, -20);
      ctx.lineTo(-12, -26);
      ctx.lineTo(-4, -26);
      ctx.lineTo(0, -16);
      ctx.lineTo(7, -16);
      ctx.lineTo(15, -31);
      ctx.lineTo(19, -26);
      ctx.lineTo(7, -10);
      ctx.lineTo(-14, -10);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Accent stripe
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -14);
    ctx.lineTo(7, -14);
    ctx.stroke();

    // Fork + Headlight cone
    ctx.strokeStyle = "#E4E4E7";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(25, -6);
    ctx.lineTo(15, -34);
    ctx.stroke();

    ctx.fillStyle = "rgba(254, 240, 138, 0.16)";
    ctx.beginPath();
    ctx.moveTo(20, -29);
    ctx.lineTo(135, -48);
    ctx.lineTo(135, 2);
    ctx.closePath();
    ctx.fill();

    // Rider (crouches low in full aero tuck!)
    const leanY = tucking ? 9 : 0;
    const leanX = tucking ? 7 : 0;
    ctx.strokeStyle = "#09090B";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-14, -25);
    ctx.lineTo(-2 + leanX, -42 + leanY);
    ctx.stroke();
    ctx.strokeStyle = "#27272A";
    ctx.lineWidth = 5.5;
    ctx.stroke();

    // Helmet
    ctx.fillStyle = tag === "YOU" ? "#E09F1F" : tagColor;
    ctx.strokeStyle = "#09090B";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(2 + leanX, -49 + leanY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Floating rider tag
    ctx.fillStyle = "#09090B";
    ctx.fillRect(-26, -74, 52, 13);
    ctx.strokeStyle = tagColor;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-26, -74, 52, 13);
    ctx.fillStyle = tagColor;
    ctx.font = "bold 8px monospace";
    ctx.textAlign = "center";
    ctx.fillText(tag.slice(0, 10).toUpperCase(), 0, -64.5);

    ctx.restore();
  }
}
