import { CITADEL_NX, WORLD_WIDTH } from '../config';
import type { DefenseSlot, GameState } from '../types';

interface SkyTheme {
  top: string;
  mid: string;
  horizon: string;
  haze: string;
  sunColor: string;
  sunGlow: string;
  cloudTop: string;
  cloudRim: string;
  cloudBottom: string;
  seaDeep: string;
  seaMid: string;
  seaShallow: string;
}

const THEMES: SkyTheme[] = [
  // Wave 1-2: Crisp Azure Morning
  {
    top: '#16426b',
    mid: '#347ab0',
    horizon: '#b8e3f2',
    haze: 'rgba(205, 238, 250, 0.35)',
    sunColor: '#fff7de',
    sunGlow: 'rgba(255, 238, 184, 0.44)',
    cloudTop: 'rgba(255, 255, 255, 0.92)',
    cloudRim: 'rgba(255, 250, 235, 0.96)',
    cloudBottom: 'rgba(170, 204, 230, 0.58)',
    seaDeep: '#0a2f52',
    seaMid: '#135985',
    seaShallow: '#2597b3'
  },
  // Wave 3-4: Golden Afternoon
  {
    top: '#1e3f66',
    mid: '#4a759c',
    horizon: '#f3cfa4',
    haze: 'rgba(248, 206, 158, 0.32)',
    sunColor: '#ffe7aa',
    sunGlow: 'rgba(255, 198, 120, 0.5)',
    cloudTop: 'rgba(255, 246, 228, 0.9)',
    cloudRim: 'rgba(255, 226, 178, 0.92)',
    cloudBottom: 'rgba(166, 146, 152, 0.56)',
    seaDeep: '#0a2947',
    seaMid: '#144d73',
    seaShallow: '#278b9c'
  },
  // Wave 5-6+: Dramatic Crimson Dusk
  {
    top: '#131b36',
    mid: '#393966',
    horizon: '#df7d6a',
    haze: 'rgba(225, 124, 108, 0.28)',
    sunColor: '#ffb478',
    sunGlow: 'rgba(244, 114, 94, 0.52)',
    cloudTop: 'rgba(255, 208, 186, 0.85)',
    cloudRim: 'rgba(255, 176, 140, 0.88)',
    cloudBottom: 'rgba(78, 62, 99, 0.68)',
    seaDeep: '#081a30',
    seaMid: '#113754',
    seaShallow: '#1f6478'
  }
];

function getTheme(waveIndex: number): SkyTheme {
  if (waveIndex <= 1) return THEMES[0];
  if (waveIndex <= 3) return THEMES[1];
  return THEMES[2];
}

export function drawEnvironment(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: GameState
): void {
  const theme = getTheme(state.waveIndex);
  const horizonY = h * 0.22;
  const t = state.time;

  const worldW = w * WORLD_WIDTH;

  // 1. Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 14);
  skyGrad.addColorStop(0, theme.top);
  skyGrad.addColorStop(0.55, theme.mid);
  skyGrad.addColorStop(1, theme.horizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, worldW, horizonY + 14);

  // High-altitude cirrus streaks
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const cx = (((0.12 + i * 0.24 + t * 0.0015) % (WORLD_WIDTH + 0.2)) - 0.1) * w;
    const cy = horizonY * (0.18 + (i % 2) * 0.12);
    ctx.beginPath();
    ctx.moveTo(cx - 50, cy);
    ctx.quadraticCurveTo(cx, cy - 6, cx + 65, cy + 2);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Sun & Multi-Ring Atmospheric Halo
  const sunX = w * 0.38;
  const sunY = horizonY * 0.62;
  const sunR = Math.min(w, h) * 0.046;

  const outerHalo = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 6.5);
  outerHalo.addColorStop(0, theme.sunGlow);
  outerHalo.addColorStop(0.45, theme.haze);
  outerHalo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = outerHalo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.sunColor;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // 3. Drifting Volumetric Clouds
  drawClouds(ctx, w, horizonY, t, theme);

  // 4. Ocean Base (deep pelagic west -> turquoise lagoon east)
  const seaGrad = ctx.createLinearGradient(0, horizonY, worldW * 0.9, horizonY);
  seaGrad.addColorStop(0, theme.seaDeep);
  seaGrad.addColorStop(0.45, theme.seaMid);
  seaGrad.addColorStop(0.84, theme.seaShallow);
  seaGrad.addColorStop(1, '#36bac9');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, horizonY, worldW, h - horizonY);

  // Horizon atmospheric mist band
  const mistGrad = ctx.createLinearGradient(0, horizonY - 4, 0, horizonY + 34);
  mistGrad.addColorStop(0, theme.haze);
  mistGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, horizonY - 4, worldW, 38);

  // Depth vignette
  const depthGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  depthGrad.addColorStop(0, 'rgba(255,255,255,0.08)');
  depthGrad.addColorStop(0.3, 'rgba(0,0,0,0)');
  depthGrad.addColorStop(1, 'rgba(4,14,28,0.38)');
  ctx.fillStyle = depthGrad;
  ctx.fillRect(0, horizonY, worldW, h - horizonY);

  // 5. Sun Shimmer & Water Glints
  drawWaterShimmer(ctx, w, h, horizonY, sunX, t);

  // 6. Animated Ocean Swells & Crests
  drawOceanWaves(ctx, w, h, horizonY, t);

  // 7. Distant Western Mainland Silhouette (Red Staging Coast)
  drawWesternMainland(ctx, w, h, horizonY, t);

  // 8. Mid-Strait Reefs, Channel Buoys & Forward Outpost Island
  drawStraitReefs(ctx, w, h, t);

  // 9. Eastern Island (Blue Territory)
  drawEasternIsland(ctx, w, h, horizonY, t, state.overdriveActive > 0);

  // 10. Soaring Sea Gulls
  drawSeagulls(ctx, w, h, horizonY, t);
}

function drawClouds(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  t: number,
  theme: SkyTheme
): void {
  const clouds = [
    { base: 0.14, y: 0.36, scale: 1.0, speed: 0.0042 },
    { base: 0.43, y: 0.24, scale: 1.28, speed: 0.003 },
    { base: 0.78, y: 0.43, scale: 0.88, speed: 0.005 },
    { base: 1.12, y: 0.27, scale: 1.12, speed: 0.0036 },
    { base: 1.46, y: 0.38, scale: 0.94, speed: 0.0045 }
  ];

  for (const c of clouds) {
    const x = (((c.base + t * c.speed) % (WORLD_WIDTH + 0.26)) - 0.13) * w;
    const y = horizonY * c.y;
    const s = Math.min(w, horizonY * 4.5) * 0.042 * c.scale;

    ctx.save();
    ctx.translate(x, y);

    // Cool underside shadow
    ctx.fillStyle = theme.cloudBottom;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.26, s * 2.05, s * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm rim puffs
    ctx.fillStyle = theme.cloudRim;
    const puffs = [
      [-1.18, 0.08, 0.72],
      [-0.48, -0.2, 0.98],
      [0.34, -0.15, 0.9],
      [1.08, 0.1, 0.68]
    ];
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(px * s, py * s, pr * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp bright crown
    ctx.fillStyle = theme.cloudTop;
    ctx.beginPath();
    ctx.arc(-0.42 * s, -0.24 * s, 0.76 * s, 0, Math.PI * 2);
    ctx.arc(0.32 * s, -0.2 * s, 0.7 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawWaterShimmer(
  ctx: CanvasRenderingContext2D,
  _w: number,
  h: number,
  horizonY: number,
  sunX: number,
  t: number
): void {
  ctx.save();
  for (let i = 0; i < 20; i++) {
    const p = i / 20;
    const wy = horizonY + 6 + p * (h - horizonY - 20);
    const sway = Math.sin(t * 2.1 + i * 1.65) * (8 + p * 22);
    const barW = (14 + p * 48) * (0.7 + 0.3 * Math.sin(t * 3.1 + i));
    const alpha = 0.24 * (1 - p * 0.74);
    ctx.fillStyle = `rgba(255, 245, 214, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(sunX + sway - barW * 0.5, wy, barW, 1.8 + p * 2.2, 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawOceanWaves(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  t: number
): void {
  ctx.save();
  ctx.lineCap = 'round';
  const rows = 16;
  for (let r = 0; r < rows; r++) {
    const p = (r + 0.4) / rows;
    const y = horizonY + p * (h - horizonY);
    const cols = 13;
    for (let c = 0; c < cols; c++) {
      const seed = r * 11.3 + c * 6.7;
      const x = ((c + 0.5) / cols) * w * 1.32 + Math.sin(t * 0.85 + seed) * 24;
      const len = (16 + p * 36) * (0.8 + 0.2 * Math.sin(t * 1.4 + seed));
      const alpha = 0.06 + 0.1 * Math.sin(t * 1.9 + seed);
      if (alpha <= 0.02) continue;

      ctx.strokeStyle = `rgba(214, 246, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.1 + p * 1.5;
      ctx.beginPath();
      ctx.moveTo(x - len * 0.5, y);
      ctx.quadraticCurveTo(x, y - 2.6 - Math.sin(t * 2.1 + seed) * 1.6, x + len * 0.5, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWesternMainland(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  t: number
): void {
  ctx.save();

  // Far hazy mountain range
  ctx.fillStyle = '#2d3147';
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 4);
  ctx.lineTo(0, horizonY - h * 0.085);
  ctx.lineTo(w * 0.048, horizonY - h * 0.11);
  ctx.lineTo(w * 0.105, horizonY - h * 0.062);
  ctx.lineTo(w * 0.165, horizonY - h * 0.082);
  ctx.lineTo(w * 0.24, horizonY + 4);
  ctx.closePath();
  ctx.fill();

  // Mid dark ridge
  ctx.fillStyle = '#212233';
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 4);
  ctx.lineTo(0, horizonY - h * 0.055);
  ctx.lineTo(w * 0.06, horizonY - h * 0.072);
  ctx.lineTo(w * 0.125, horizonY - h * 0.032);
  ctx.lineTo(w * 0.18, horizonY + 4);
  ctx.closePath();
  ctx.fill();

  // Near Red Staging Peninsula
  const shoreGrad = ctx.createLinearGradient(0, horizonY, w * 0.11, h);
  shoreGrad.addColorStop(0, '#3b2b39');
  shoreGrad.addColorStop(1, '#1e1926');
  ctx.fillStyle = shoreGrad;

  ctx.beginPath();
  ctx.moveTo(0, horizonY - 6);
  ctx.lineTo(w * 0.078, horizonY + 4);
  ctx.quadraticCurveTo(w * 0.098, h * 0.42, w * 0.064, h * 0.62);
  ctx.quadraticCurveTo(w * 0.09, h * 0.82, w * 0.058, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Industrial fuel silos
  ctx.fillStyle = '#4c3b4a';
  for (const sy of [0.46, 0.51, 0.68]) {
    ctx.beginPath();
    ctx.ellipse(w * 0.025, h * sy, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#644a5c';
    ctx.beginPath();
    ctx.ellipse(w * 0.024, h * sy - 1.5, 6, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c3b4a';
  }

  // Concrete piers & beacons
  const piers = [0.35, 0.56, 0.77];
  for (const py of piers) {
    ctx.fillStyle = '#4a3946';
    ctx.fillRect(w * 0.044, h * py - 5, w * 0.045, 10);
    ctx.fillStyle = '#312530';
    ctx.fillRect(w * 0.044, h * py + 3, w * 0.045, 2.5);

    const pulse = 0.4 + 0.6 * Math.sin(t * 4 + py * 10);
    ctx.fillStyle = `rgba(248, 113, 113, ${pulse})`;
    ctx.beginPath();
    ctx.arc(w * 0.088, h * py, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Truss crane & dock smoke
  ctx.strokeStyle = '#634656';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.032, h * 0.43);
  ctx.lineTo(w * 0.032, h * 0.33);
  ctx.lineTo(w * 0.068, h * 0.295);
  ctx.moveTo(w * 0.032, h * 0.36);
  ctx.lineTo(w * 0.056, h * 0.308);
  ctx.stroke();

  // Rising smoke puffs from mainland stack
  for (let i = 0; i < 4; i++) {
    const p = (t * 0.22 + i * 0.25) % 1;
    const sx = w * 0.022 + p * 28;
    const sy = h * 0.37 - p * 36;
    ctx.fillStyle = `rgba(148, 130, 148, ${(1 - p) * 0.28})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 4 + p * 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Blinking red beacon
  const beaconAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.5));
  ctx.fillStyle = `rgba(239, 68, 68, ${beaconAlpha})`;
  ctx.beginPath();
  ctx.arc(w * 0.068, h * 0.295, 3.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawStraitReefs(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  ctx.save();

  // Mid-strait submerged sandbars
  ctx.fillStyle = 'rgba(72, 202, 212, 0.16)';
  ctx.beginPath();
  ctx.ellipse(w * 0.52, h * 0.37, w * 0.048, h * 0.065, 0.25, 0, Math.PI * 2);
  ctx.ellipse(w * 0.69, h * 0.78, w * 0.055, h * 0.072, -0.18, 0, Math.PI * 2);
  ctx.fill();

  // Channel navigation buoys
  const buoys = [
    [0.44, 0.45],
    [0.64, 0.57],
    [0.82, 0.34]
  ];
  for (const [bx, by] of buoys) {
    const bob = Math.sin(t * 2.4 + bx * 10) * 2.5;
    const x = w * bx;
    const y = h * by + bob;
    ctx.fillStyle = 'rgba(224, 248, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.fillRect(x - 2.5, y - 5, 5, 7);
    const blink = 0.4 + 0.6 * Math.sin(t * 3.5 + bx * 7);
    ctx.fillStyle = `rgba(253, 224, 71, ${blink})`;
    ctx.beginPath();
    ctx.arc(x, y - 6, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Forward Reef Outpost Island (nx = 0.96, ny = 0.48)
  const ox = w * 0.96;
  const oy = h * 0.48;
  const unit = Math.min(w, h);
  const surf = Math.sin(t * 2.3) * 2.5;

  // Turquoise reef halo
  ctx.fillStyle = 'rgba(84, 224, 218, 0.28)';
  ctx.beginPath();
  ctx.ellipse(ox, oy, unit * 0.095, unit * 0.075, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Animated surf ring
  ctx.strokeStyle = 'rgba(236, 253, 255, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(ox, oy, unit * 0.072 + surf, unit * 0.056 + surf * 0.7, -0.2, 0, Math.PI * 2);
  ctx.stroke();

  // Sand & rocky islet
  ctx.fillStyle = '#e5ca93';
  ctx.beginPath();
  ctx.ellipse(ox, oy, unit * 0.062, unit * 0.048, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5c6670';
  ctx.beginPath();
  ctx.ellipse(ox + unit * 0.004, oy, unit * 0.046, unit * 0.036, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#338f57';
  ctx.beginPath();
  ctx.ellipse(ox + unit * 0.006, oy - unit * 0.002, unit * 0.034, unit * 0.026, -0.2, 0, Math.PI * 2);
  ctx.fill();

  drawPalmTree(ctx, ox - unit * 0.03, oy - unit * 0.015, unit * 0.015, t + 2.4);

  ctx.restore();
}

function drawEasternIsland(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  t: number,
  overdrive: boolean
): void {
  ctx.save();
  const worldW = w * WORLD_WIDTH;

  // Underwater coral / reef shadows
  ctx.fillStyle = 'rgba(19, 108, 128, 0.28)';
  ctx.beginPath();
  ctx.ellipse(w * 1.22, h * 0.46, w * 0.05, h * 0.14, -0.15, 0, Math.PI * 2);
  ctx.ellipse(w * 1.24, h * 0.72, w * 0.055, h * 0.16, 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Shallow turquoise lagoon glow
  ctx.fillStyle = 'rgba(84, 224, 218, 0.24)';
  ctx.beginPath();
  ctx.ellipse(w * 1.25, h * 0.53, w * 0.072, h * 0.31, -0.06, 0, Math.PI * 2);
  ctx.fill();

  // Dual-layer animated surf foam
  const surf1 = Math.sin(t * 2.1) * 5;
  const surf2 = Math.sin(t * 2.1 - 1.2) * 4;
  ctx.strokeStyle = 'rgba(236, 253, 255, 0.48)';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(w * 1.34, horizonY + 10);
  ctx.bezierCurveTo(w * 1.25 + surf1, h * 0.35, w * 1.24 - surf1, h * 0.64, w * 1.3 + surf1, h * 0.96);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 1.33, horizonY + 14);
  ctx.bezierCurveTo(w * 1.235 + surf2, h * 0.36, w * 1.225 - surf2, h * 0.64, w * 1.285 + surf2, h * 0.96);
  ctx.stroke();

  // 1. Wet & Golden Sandy Beach
  const sandGrad = ctx.createLinearGradient(w * 1.26, 0, worldW, 0);
  sandGrad.addColorStop(0, '#edd6a6');
  sandGrad.addColorStop(0.42, '#d8b67b');
  sandGrad.addColorStop(1, '#b59058');
  ctx.fillStyle = sandGrad;
  ctx.beginPath();
  ctx.moveTo(w * 1.35, horizonY + 6);
  ctx.bezierCurveTo(w * 1.27, h * 0.36, w * 1.26, h * 0.64, w * 1.31, h);
  ctx.lineTo(worldW, h);
  ctx.lineTo(worldW, horizonY + 6);
  ctx.closePath();
  ctx.fill();

  // Coastal rock outcrops on beach
  const rocks = [
    [1.29, 0.32, 8],
    [1.28, 0.56, 10],
    [1.3, 0.85, 11]
  ];
  for (const [rx, ry, rr] of rocks) {
    ctx.fillStyle = '#5c6670';
    ctx.beginPath();
    ctx.ellipse(w * rx, h * ry, rr * 1.2, rr * 0.85, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#808b96';
    ctx.beginPath();
    ctx.ellipse(w * rx - 2, h * ry - 2, rr * 0.7, rr * 0.45, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Sculpted Cliff Escarpment (with West sunlit edge)
  ctx.fillStyle = '#5e6873';
  ctx.beginPath();
  ctx.moveTo(w * 1.38, horizonY + 18);
  ctx.bezierCurveTo(w * 1.31, h * 0.38, w * 1.3, h * 0.62, w * 1.35, h * 0.94);
  ctx.lineTo(worldW, h * 0.96);
  ctx.lineTo(worldW, horizonY + 18);
  ctx.closePath();
  ctx.fill();

  // Cliff highlight strata
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 1.375, horizonY + 24);
  ctx.bezierCurveTo(w * 1.318, h * 0.39, w * 1.31, h * 0.62, w * 1.358, h * 0.92);
  ctx.stroke();

  // 3. Lush Emerald Highland Plateau
  const grassGrad = ctx.createLinearGradient(w * 1.33, horizonY, worldW, h);
  grassGrad.addColorStop(0, '#4aae6c');
  grassGrad.addColorStop(0.55, '#2d824f');
  grassGrad.addColorStop(1, '#1b5737');
  ctx.fillStyle = grassGrad;
  ctx.beginPath();
  ctx.moveTo(w * 1.39, horizonY + 24);
  ctx.bezierCurveTo(w * 1.325, h * 0.39, w * 1.32, h * 0.62, w * 1.37, h * 0.91);
  ctx.lineTo(worldW, h * 0.93);
  ctx.lineTo(worldW, horizonY + 24);
  ctx.closePath();
  ctx.fill();

  // Highland elevation contour
  ctx.fillStyle = 'rgba(134, 239, 172, 0.14)';
  ctx.beginPath();
  ctx.ellipse(w * 1.47, h * 0.53, w * 0.08, h * 0.21, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // 4. Tactical Concrete Roads linking Citadel to Defense Slots
  ctx.save();
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.55)';
  ctx.lineWidth = Math.max(4, Math.min(w, h) * 0.008);
  ctx.lineCap = 'round';
  const roadTargets = [
    [1.38, 0.29],
    [1.31, 0.42],
    [1.36, 0.55],
    [1.32, 0.68],
    [1.41, 0.77],
    [1.46, 0.39]
  ];
  for (const [tx, ty] of roadTargets) {
    ctx.beginPath();
    ctx.moveTo(w * CITADEL_NX, h * 0.53);
    ctx.lineTo(w * tx, h * ty);
    ctx.stroke();
  }
  ctx.restore();

  // Helipad beside Citadel
  drawHelipad(ctx, w * 1.44, h * 0.54, Math.min(w, h) * 0.025);

  // Coastal Lighthouse on North Cape
  drawLighthouse(ctx, w * 1.42, h * 0.24, Math.min(w, h) * 0.032, t);

  // 5. Lush Swaying Palm Trees
  const palms = [
    { nx: 1.34, ny: 0.33, s: 0.92 },
    { nx: 1.45, ny: 0.28, s: 1.08 },
    { nx: 1.49, ny: 0.43, s: 0.96 },
    { nx: 1.44, ny: 0.64, s: 1.02 },
    { nx: 1.36, ny: 0.79, s: 0.88 },
    { nx: 1.54, ny: 0.72, s: 1.12 },
    { nx: 1.53, ny: 0.36, s: 0.95 }
  ];
  for (const p of palms) {
    drawPalmTree(ctx, w * p.nx, h * p.ny, Math.min(w, h) * 0.022 * p.s, t + p.nx * 7);
  }

  // 6. Blue Command Citadel (East HQ)
  drawCommandCitadel(ctx, w * CITADEL_NX, h * 0.53, Math.min(w, h) * 0.046, t, overdrive);

  ctx.restore();
}

function drawHelipad(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  // H letter
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.28, -r * 0.35);
  ctx.lineTo(-r * 0.28, r * 0.35);
  ctx.moveTo(r * 0.28, -r * 0.35);
  ctx.lineTo(r * 0.28, r * 0.35);
  ctx.moveTo(-r * 0.28, 0);
  ctx.lineTo(r * 0.28, 0);
  ctx.stroke();
  ctx.restore();
}

function drawLighthouse(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number): void {
  ctx.save();
  ctx.translate(x, y);

  // Rotating light beam
  ctx.save();
  ctx.translate(0, -s * 0.9);
  ctx.rotate(t * 0.9);
  const beamGrad = ctx.createLinearGradient(0, 0, -s * 4.5, 0);
  beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.35)');
  beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-s * 4.5, -s * 0.8);
  ctx.lineTo(-s * 4.5, s * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Tower base
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(-s * 0.26, 0);
  ctx.lineTo(-s * 0.16, -s * 0.95);
  ctx.lineTo(s * 0.16, -s * 0.95);
  ctx.lineTo(s * 0.26, 0);
  ctx.closePath();
  ctx.fill();

  // Blue stripe
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(-s * 0.2, -s * 0.56, s * 0.4, s * 0.24);

  // Lantern room
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(0, -s * 0.96, s * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPalmTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  phase: number
): void {
  const sway = Math.sin(phase * 1.8) * size * 0.18;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.beginPath();
  ctx.ellipse(x + size * 0.36, y + size * 0.16, size * 0.58, size * 0.24, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Curved trunk
  ctx.strokeStyle = '#7c5836';
  ctx.lineWidth = Math.max(2, size * 0.19);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway * 0.45, y - size * 0.65, x + sway, y - size * 1.18);
  ctx.stroke();

  // Fronds (two layers for depth)
  const topX = x + sway;
  const topY = y - size * 1.18;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.sin(phase * 2) * 0.08;
    ctx.save();
    ctx.translate(topX, topY);
    ctx.rotate(a);
    ctx.fillStyle = i % 2 === 0 ? '#238249' : '#32a85f';
    ctx.beginPath();
    ctx.ellipse(size * 0.44, 0, size * 0.48, size * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Coconuts cluster
  ctx.fillStyle = '#5c3d22';
  ctx.beginPath();
  ctx.arc(topX - size * 0.08, topY + size * 0.08, size * 0.08, 0, Math.PI * 2);
  ctx.arc(topX + size * 0.08, topY + size * 0.08, size * 0.08, 0, Math.PI * 2);
  ctx.fill();
}

function drawCommandCitadel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  t: number,
  overdrive: boolean
): void {
  ctx.save();
  ctx.translate(x, y);

  // Citadel drop shadow
  ctx.fillStyle = 'rgba(10, 20, 35, 0.34)';
  ctx.beginPath();
  ctx.ellipse(r * 0.16, r * 0.22, r * 1.18, r * 0.88, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer octagonal bastion
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r * 0.84;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Inner armored ring
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
  ctx.fill();

  // Glowing Core Beacon
  const pulse = 0.65 + 0.35 * Math.sin(t * 3.5);
  const glowColor = overdrive ? `rgba(251, 191, 36, ${pulse})` : `rgba(56, 189, 248, ${pulse})`;
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.95);
  halo.addColorStop(0, glowColor);
  halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = overdrive ? '#fde047' : '#7dd3fc';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
  ctx.fill();

  // Waving Blue Force Flag
  const wave = Math.sin(t * 5) * r * 0.08;
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(r * 0.4, -r * 0.2);
  ctx.lineTo(r * 0.4, -r * 0.95);
  ctx.stroke();

  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.moveTo(r * 0.4, -r * 0.95);
  ctx.quadraticCurveTo(r * 0.72, -r * 0.98 + wave, r * 0.96, -r * 0.84 - wave);
  ctx.lineTo(r * 0.4, -r * 0.68);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawSeagulls(ctx: CanvasRenderingContext2D, w: number, _h: number, horizonY: number, t: number): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const gx = (((0.42 + i * 0.16 + t * 0.012) % (WORLD_WIDTH + 0.1)) - 0.05) * w;
    const gy = horizonY * (0.45 + (i % 2) * 0.16) + Math.sin(t * 2 + i) * 6;
    const flap = Math.sin(t * 7.5 + i * 1.9) * 3.5;
    ctx.beginPath();
    ctx.moveTo(gx - 7, gy - flap);
    ctx.quadraticCurveTo(gx - 3, gy - 4, gx, gy);
    ctx.quadraticCurveTo(gx + 3, gy - 4, gx + 7, gy - flap);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSlots(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  slots: DefenseSlot[],
  selectedSlotId: string | null,
  t: number
): void {
  const baseR = Math.min(w, h) * 0.028;

  for (const slot of slots) {
    const x = slot.nx * w;
    const y = slot.ny * h;
    const isSelected = slot.id === selectedSlotId;

    if (!slot.tower) {
      ctx.save();
      ctx.translate(x, y);

      const pulse = 0.72 + 0.28 * Math.sin(t * 3 + slot.nx * 10);
      ctx.fillStyle = slot.kind === 'sea' ? 'rgba(15, 55, 92, 0.56)' : 'rgba(15, 35, 56, 0.48)';
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.84, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isSelected
        ? '#f8fafc'
        : slot.kind === 'sea'
          ? `rgba(103, 232, 249, ${0.55 * pulse})`
          : `rgba(56, 189, 248, ${0.55 * pulse})`;
      ctx.lineWidth = isSelected ? 2.5 : 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.84, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(224, 242, 254, 0.88)';
      ctx.lineWidth = 2;
      const p = baseR * 0.3;
      ctx.beginPath();
      ctx.moveTo(-p, 0);
      ctx.lineTo(p, 0);
      ctx.moveTo(0, -p);
      ctx.lineTo(0, p);
      ctx.stroke();

      ctx.restore();
    } else if (isSelected) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, baseR * 1.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

export function getMinimapRect(w: number, h: number): { x: number; y: number; mw: number; mh: number } {
  const isMobile = w <= 768;
  const mw = isMobile ? Math.min(180, w * 0.48) : 200;
  const mh = isMobile ? 42 : 48;
  const x = (w - mw) * 0.5;
  const y = isMobile ? h - mh - 74 : h - mh - 16;
  return { x, y, mw, mh };
}

export function drawMinimap(ctx: CanvasRenderingContext2D, w: number, h: number, state: GameState): void {
  if (state.phase === 'title') return;
  const { x, y, mw, mh } = getMinimapRect(w, h);

  ctx.save();

  // Translucent slate-glass background
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, mw, mh, 10);
  ctx.fill();

  // West Red Mainland strip
  ctx.fillStyle = 'rgba(127, 29, 29, 0.65)';
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 3, mw * 0.08, mh - 6, 4);
  ctx.fill();

  // Forward reef dot
  ctx.fillStyle = 'rgba(74, 222, 128, 0.45)';
  ctx.beginPath();
  ctx.arc(x + (0.96 / WORLD_WIDTH) * mw, y + mh * 0.48, 3, 0, Math.PI * 2);
  ctx.fill();

  // East Blue Island strip
  ctx.fillStyle = 'rgba(34, 197, 94, 0.45)';
  ctx.beginPath();
  ctx.roundRect(x + (1.28 / WORLD_WIDTH) * mw, y + 3, (0.32 / WORLD_WIDTH) * mw - 3, mh - 6, 4);
  ctx.fill();

  // Defense towers (blue dots)
  for (const s of state.slots) {
    if (!s.tower) continue;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(x + (s.nx / WORLD_WIDTH) * mw, y + s.ny * mh, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Enemies (red dots)
  for (const e of state.enemies) {
    ctx.fillStyle = e.type === 'dreadnought' ? '#fde047' : '#f87171';
    ctx.beginPath();
    ctx.arc(x + (e.nx / WORLD_WIDTH) * mw, y + e.ny * mh, e.type === 'dreadnought' ? 3 : 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Camera viewport indicator
  const vx = x + (state.cameraX / WORLD_WIDTH) * mw;
  const vw = (1 / WORLD_WIDTH) * mw;
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(vx, y + 2, vw, mh - 4, 6);
  ctx.stroke();

  ctx.restore();
}
