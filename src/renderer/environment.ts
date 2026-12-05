import type { DefenseSlot, GameState } from '../types';

interface SkyTheme {
  top: string;
  mid: string;
  horizon: string;
  sunColor: string;
  sunGlow: string;
  cloudTop: string;
  cloudBottom: string;
  seaDeep: string;
  seaMid: string;
  seaShallow: string;
}

const THEMES: SkyTheme[] = [
  // Wave 1-2: Crisp Azure Morning
  {
    top: '#1e4e79',
    mid: '#3b82b8',
    horizon: '#a5d8eb',
    sunColor: '#fff5d6',
    sunGlow: 'rgba(255, 236, 179, 0.38)',
    cloudTop: 'rgba(255, 255, 255, 0.88)',
    cloudBottom: 'rgba(186, 214, 235, 0.55)',
    seaDeep: '#0c3559',
    seaMid: '#155e8a',
    seaShallow: '#289bb5'
  },
  // Wave 3-4: Golden Afternoon
  {
    top: '#24476e',
    mid: '#4d7aa1',
    horizon: '#f0c99d',
    sunColor: '#ffe4a3',
    sunGlow: 'rgba(255, 198, 122, 0.45)',
    cloudTop: 'rgba(255, 244, 224, 0.86)',
    cloudBottom: 'rgba(191, 165, 160, 0.52)',
    seaDeep: '#0d2f4f',
    seaMid: '#165378',
    seaShallow: '#2b8f9e'
  },
  // Wave 5-6+: Dramatic Crimson Dusk
  {
    top: '#17203d',
    mid: '#3e3d6b',
    horizon: '#d97b6c',
    sunColor: '#ffb57a',
    sunGlow: 'rgba(244, 114, 94, 0.48)',
    cloudTop: 'rgba(255, 206, 184, 0.82)',
    cloudBottom: 'rgba(92, 74, 112, 0.65)',
    seaDeep: '#091f38',
    seaMid: '#133d5c',
    seaShallow: '#236e80'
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

  // 1. Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
  skyGrad.addColorStop(0, theme.top);
  skyGrad.addColorStop(0.58, theme.mid);
  skyGrad.addColorStop(1, theme.horizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, horizonY + 12);

  // 2. Sun & Atmospheric Halo
  const sunX = w * 0.27;
  const sunY = horizonY * 0.62;
  const sunR = Math.min(w, h) * 0.048;

  const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.3, sunX, sunY, sunR * 5.2);
  halo.addColorStop(0, theme.sunGlow);
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 5.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.sunColor;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // 3. Drifting Volumetric Clouds
  drawClouds(ctx, w, horizonY, t, theme);

  // 4. Ocean Base (deep west -> turquoise reef east)
  const seaGrad = ctx.createLinearGradient(0, horizonY, w * 0.85, horizonY);
  seaGrad.addColorStop(0, theme.seaDeep);
  seaGrad.addColorStop(0.55, theme.seaMid);
  seaGrad.addColorStop(0.84, theme.seaShallow);
  seaGrad.addColorStop(1, '#33b3c4');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Subtle depth shading from horizon down
  const depthGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  depthGrad.addColorStop(0, 'rgba(255,255,255,0.12)');
  depthGrad.addColorStop(0.25, 'rgba(0,0,0,0)');
  depthGrad.addColorStop(1, 'rgba(4,16,32,0.34)');
  ctx.fillStyle = depthGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // 5. Sun Shimmer Column on Water
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const p = i / 16;
    const wy = horizonY + 8 + p * (h - horizonY - 24);
    const sway = Math.sin(t * 2.1 + i * 1.7) * (8 + p * 18);
    const barW = (18 + p * 46) * (0.7 + 0.3 * Math.sin(t * 3 + i));
    ctx.fillStyle = `rgba(255, 244, 210, ${0.22 * (1 - p * 0.72)})`;
    ctx.beginPath();
    ctx.roundRect(sunX + sway - barW * 0.5, wy, barW, 2 + p * 2.2, 2);
    ctx.fill();
  }
  ctx.restore();

  // 6. Animated Ocean Wave Crests
  drawOceanWaves(ctx, w, h, horizonY, t);

  // 7. Distant Western Mainland Silhouette (Red Staging Coast)
  drawWesternMainland(ctx, w, h, horizonY, t);

  // 8. Eastern Island (Blue Territory)
  drawEasternIsland(ctx, w, h, horizonY, t, state.overdriveActive > 0);
}

function drawClouds(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  t: number,
  theme: SkyTheme
): void {
  const clouds = [
    { base: 0.14, y: 0.36, scale: 1.0, speed: 0.0045 },
    { base: 0.44, y: 0.24, scale: 1.25, speed: 0.0032 },
    { base: 0.72, y: 0.42, scale: 0.88, speed: 0.0052 },
    { base: 0.91, y: 0.28, scale: 1.05, speed: 0.0038 }
  ];

  for (const c of clouds) {
    const x = (((c.base + t * c.speed) % 1.24) - 0.12) * w;
    const y = horizonY * c.y;
    const s = Math.min(w, horizonY * 4.5) * 0.042 * c.scale;

    ctx.save();
    ctx.translate(x, y);

    // Soft underside shadow
    ctx.fillStyle = theme.cloudBottom;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.24, s * 1.9, s * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fluffy cloud puffs
    ctx.fillStyle = theme.cloudTop;
    const puffs = [
      [-1.1, 0.08, 0.72],
      [-0.45, -0.18, 0.95],
      [0.32, -0.14, 0.88],
      [1.05, 0.1, 0.68]
    ];
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(px * s, py * s, pr * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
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
  const rows = 14;
  for (let r = 0; r < rows; r++) {
    const p = (r + 0.5) / rows;
    const y = horizonY + p * (h - horizonY);
    const cols = 7;
    for (let c = 0; c < cols; c++) {
      const seed = r * 13.7 + c * 5.3;
      const x = ((c + 0.5) / cols) * w * 0.76 + Math.sin(t * 0.9 + seed) * 22;
      const len = (18 + p * 34) * (0.8 + 0.2 * Math.sin(t * 1.5 + seed));
      const alpha = 0.08 + 0.1 * Math.sin(t * 1.8 + seed);
      if (alpha <= 0.02) continue;

      ctx.strokeStyle = `rgba(210, 244, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.2 + p * 1.4;
      ctx.beginPath();
      ctx.moveTo(x - len * 0.5, y);
      ctx.quadraticCurveTo(x, y - 2.5 - Math.sin(t * 2 + seed) * 1.5, x + len * 0.5, y);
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

  // Far mountain ridge
  ctx.fillStyle = '#25263a';
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 4);
  ctx.lineTo(0, horizonY - h * 0.075);
  ctx.lineTo(w * 0.05, horizonY - h * 0.095);
  ctx.lineTo(w * 0.11, horizonY - h * 0.05);
  ctx.lineTo(w * 0.16, horizonY - h * 0.068);
  ctx.lineTo(w * 0.22, horizonY + 4);
  ctx.closePath();
  ctx.fill();

  // Near Red Staging Peninsula (left edge)
  const shoreGrad = ctx.createLinearGradient(0, horizonY, w * 0.1, h);
  shoreGrad.addColorStop(0, '#3a2b37');
  shoreGrad.addColorStop(1, '#221c29');
  ctx.fillStyle = shoreGrad;

  ctx.beginPath();
  ctx.moveTo(0, horizonY - 8);
  ctx.lineTo(w * 0.078, horizonY + 4);
  ctx.quadraticCurveTo(w * 0.095, h * 0.42, w * 0.062, h * 0.62);
  ctx.quadraticCurveTo(w * 0.088, h * 0.82, w * 0.055, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Concrete sea-wall & staging piers
  ctx.fillStyle = '#473642';
  const piers = [0.36, 0.56, 0.76];
  for (const py of piers) {
    ctx.fillRect(w * 0.045, h * py - 5, w * 0.042, 10);
    // Red warning light at pier tip
    const pulse = 0.45 + 0.55 * Math.sin(t * 4 + py * 10);
    ctx.fillStyle = `rgba(248, 113, 113, ${pulse})`;
    ctx.beginPath();
    ctx.arc(w * 0.086, h * py, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#473642';
  }

  // Crane & Radar Silhouette
  ctx.strokeStyle = '#573c4a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.032, h * 0.44);
  ctx.lineTo(w * 0.032, h * 0.34);
  ctx.lineTo(w * 0.065, h * 0.31);
  ctx.stroke();

  // Blinking red beacon on mainland tower
  const beaconAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.5));
  ctx.fillStyle = `rgba(239, 68, 68, ${beaconAlpha})`;
  ctx.beginPath();
  ctx.arc(w * 0.065, h * 0.31, 3.5, 0, Math.PI * 2);
  ctx.fill();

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

  // Animated turquoise surf / foam around beach
  const surfOffset = Math.sin(t * 2.2) * 5;
  ctx.strokeStyle = 'rgba(232, 252, 255, 0.42)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(w * 0.77, horizonY + 10);
  ctx.bezierCurveTo(
    w * 0.68 + surfOffset,
    h * 0.35,
    w * 0.67 - surfOffset,
    h * 0.64,
    w * 0.73 + surfOffset,
    h * 0.96
  );
  ctx.stroke();

  // Underwater sandbar / reef glow
  ctx.fillStyle = 'rgba(78, 214, 210, 0.22)';
  ctx.beginPath();
  ctx.ellipse(w * 0.67, h * 0.52, w * 0.065, h * 0.28, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // 1. Golden Sandy Beach Layer
  const sandGrad = ctx.createLinearGradient(w * 0.69, 0, w, 0);
  sandGrad.addColorStop(0, '#e9cf9c');
  sandGrad.addColorStop(0.45, '#d6b479');
  sandGrad.addColorStop(1, '#b8945c');
  ctx.fillStyle = sandGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.78, horizonY + 6);
  ctx.bezierCurveTo(w * 0.70, h * 0.36, w * 0.69, h * 0.64, w * 0.74, h);
  ctx.lineTo(w, h);
  ctx.lineTo(w, horizonY + 6);
  ctx.closePath();
  ctx.fill();

  // 2. Rocky Escarpment / Cliff Layer
  ctx.fillStyle = '#6c757d';
  ctx.beginPath();
  ctx.moveTo(w * 0.81, horizonY + 18);
  ctx.bezierCurveTo(w * 0.74, h * 0.38, w * 0.73, h * 0.62, w * 0.78, h * 0.94);
  ctx.lineTo(w, h * 0.96);
  ctx.lineTo(w, horizonY + 18);
  ctx.closePath();
  ctx.fill();

  // 3. Lush Emerald Highland Plateau
  const grassGrad = ctx.createLinearGradient(w * 0.76, horizonY, w, h);
  grassGrad.addColorStop(0, '#45a365');
  grassGrad.addColorStop(0.55, '#2e804e');
  grassGrad.addColorStop(1, '#1e5c3b');
  ctx.fillStyle = grassGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.82, horizonY + 24);
  ctx.bezierCurveTo(w * 0.755, h * 0.39, w * 0.75, h * 0.62, w * 0.80, h * 0.91);
  ctx.lineTo(w, h * 0.93);
  ctx.lineTo(w, horizonY + 24);
  ctx.closePath();
  ctx.fill();

  // Highland contour highlight
  ctx.fillStyle = 'rgba(134, 239, 172, 0.14)';
  ctx.beginPath();
  ctx.ellipse(w * 0.89, h * 0.53, w * 0.08, h * 0.21, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // 4. Swaying Palm Trees for Tropical Craftsmanship
  const palms = [
    { nx: 0.77, ny: 0.34, s: 0.9 },
    { nx: 0.86, ny: 0.27, s: 1.05 },
    { nx: 0.88, ny: 0.44, s: 0.95 },
    { nx: 0.86, ny: 0.64, s: 1.0 },
    { nx: 0.79, ny: 0.78, s: 0.85 },
    { nx: 0.93, ny: 0.72, s: 1.1 }
  ];
  for (const p of palms) {
    drawPalmTree(ctx, w * p.nx, h * p.ny, Math.min(w, h) * 0.022 * p.s, t + p.nx * 7);
  }

  // 5. Blue Command Citadel (East HQ)
  drawCommandCitadel(ctx, w * 0.915, h * 0.53, Math.min(w, h) * 0.044, t, overdrive);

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
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.beginPath();
  ctx.ellipse(x + size * 0.35, y + size * 0.15, size * 0.55, size * 0.22, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Curved trunk
  ctx.strokeStyle = '#7c5836';
  ctx.lineWidth = Math.max(2, size * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway * 0.4, y - size * 0.65, x + sway, y - size * 1.15);
  ctx.stroke();

  // Fronds
  const topX = x + sway;
  const topY = y - size * 1.15;
  ctx.fillStyle = '#2d9354';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.sin(phase * 2) * 0.08;
    ctx.save();
    ctx.translate(topX, topY);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(size * 0.42, 0, size * 0.46, size * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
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

  // Citadel shadow
  ctx.fillStyle = 'rgba(10, 20, 35, 0.32)';
  ctx.beginPath();
  ctx.ellipse(r * 0.15, r * 0.2, r * 1.15, r * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();

  // Octagonal concrete bastion
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r * 0.82;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Inner command deck
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
  ctx.fill();

  // Glowing Blue Core Beacon
  const pulse = 0.65 + 0.35 * Math.sin(t * 3.5);
  const glowColor = overdrive ? `rgba(251, 191, 36, ${pulse})` : `rgba(56, 189, 248, ${pulse})`;
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.9);
  halo.addColorStop(0, glowColor);
  halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = overdrive ? '#fde047' : '#7dd3fc';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
  ctx.fill();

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

      // Subtle tactical pad
      const pulse = 0.72 + 0.28 * Math.sin(t * 3 + slot.nx * 10);
      ctx.fillStyle = slot.kind === 'sea' ? 'rgba(15, 55, 92, 0.52)' : 'rgba(15, 35, 56, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.82, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isSelected
        ? '#f8fafc'
        : slot.kind === 'sea'
          ? `rgba(103, 232, 249, ${0.5 * pulse})`
          : `rgba(56, 189, 248, ${0.5 * pulse})`;
      ctx.lineWidth = isSelected ? 2.5 : 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Plus icon
      ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(224, 242, 254, 0.85)';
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
      // Selected ring
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, baseR * 1.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
