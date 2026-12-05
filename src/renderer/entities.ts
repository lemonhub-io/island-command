import { TOWER_SPECS } from '../config';
import type {
  DefenseSlot,
  Enemy,
  FloatingText,
  GameState,
  JetSquadron,
  Particle,
  Projectile,
  Tower
} from '../types';

export function drawTowers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  slots: DefenseSlot[],
  selectedSlotId: string | null,
  t: number,
  overdrive: boolean
): void {
  const unit = Math.min(w, h);

  // Draw range ring for selected tower first
  for (const slot of slots) {
    if (slot.id === selectedSlotId && slot.tower) {
      const spec = TOWER_SPECS[slot.tower.type];
      const r = spec.range * unit * (1 + (slot.tower.level - 1) * 0.08);
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(slot.nx * w, slot.ny * h, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  for (const slot of slots) {
    if (!slot.tower) continue;
    drawTower(ctx, slot.nx * w, slot.ny * h, unit * 0.028, slot.tower, t, overdrive);
  }
}

function drawTower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  tower: Tower,
  t: number,
  overdrive: boolean
): void {
  ctx.save();
  ctx.translate(x, y);

  if (tower.type === 'corvette') {
    const bob = Math.sin(t * 2.6 + tower.patrolPhase) * r * 0.14;
    ctx.translate(0, bob);

    // Water wake
    ctx.strokeStyle = 'rgba(224, 248, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.45, r * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Hull
    ctx.fillStyle = '#1e3a5f';
    ctx.beginPath();
    ctx.moveTo(-r * 1.25, 0);
    ctx.quadraticCurveTo(-r * 0.6, -r * 0.44, r * 0.9, -r * 0.34);
    ctx.lineTo(r * 1.15, 0);
    ctx.lineTo(r * 0.9, r * 0.34);
    ctx.quadraticCurveTo(-r * 0.6, r * 0.44, -r * 1.25, 0);
    ctx.closePath();
    ctx.fill();

    // Deck & Bridge
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.roundRect(-r * 0.2, -r * 0.22, r * 0.65, r * 0.44, 4);
    ctx.fill();

    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(r * 0.1, -r * 0.12, r * 0.2, r * 0.24);

    // Rotating deck gun
    ctx.save();
    ctx.translate(-r * 0.55, 0);
    ctx.rotate(tower.angle);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, -r * 0.08, r * 0.65 - tower.recoil * r * 0.2, r * 0.16);
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Land casemate shadow & base
    ctx.fillStyle = 'rgba(10, 20, 35, 0.28)';
    ctx.beginPath();
    ctx.arc(r * 0.12, r * 0.15, r * 0.95, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fill();

    if (tower.type === 'battery') {
      ctx.save();
      ctx.rotate(tower.angle);
      const rec = tower.recoil * r * 0.25;
      // Twin heavy barrels
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(r * 0.1 - rec, -r * 0.24, r * 1.05, r * 0.16);
      ctx.fillRect(r * 0.1 - rec, r * 0.08, r * 1.05, r * 0.16);

      if (tower.muzzleFlash > 0) {
        ctx.fillStyle = `rgba(253, 224, 71, ${tower.muzzleFlash})`;
        ctx.beginPath();
        ctx.arc(r * 1.25, 0, r * 0.38 * tower.muzzleFlash, 0, Math.PI * 2);
        ctx.fill();
      }

      // Turret dome
      ctx.fillStyle = overdrive ? '#f59e0b' : '#0284c7';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.54, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.arc(-r * 0.1, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (tower.type === 'sam') {
      ctx.save();
      ctx.rotate(tower.angle);
      ctx.fillStyle = '#0f766e';
      ctx.beginPath();
      ctx.roundRect(-r * 0.45, -r * 0.46, r * 0.9, r * 0.92, 5);
      ctx.fill();

      // 4 missile tubes
      ctx.fillStyle = '#67e8f9';
      const tubes = [
        [-r * 0.22, -r * 0.22],
        [r * 0.18, -r * 0.22],
        [-r * 0.22, r * 0.22],
        [r * 0.18, r * 0.22]
      ];
      for (const [tx, ty] of tubes) {
        ctx.beginPath();
        ctx.arc(tx, ty, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (tower.type === 'radar') {
      // Holographic pulse ring
      const sweep = (t * 0.9) % 1;
      ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - sweep) * 0.45})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.8 + sweep * 1.6), 0, Math.PI * 2);
      ctx.stroke();

      // Rotating dish
      ctx.save();
      ctx.rotate(t * 1.8);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.46, -0.9, 0.9);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(r * 0.2, 0, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Level pips
  for (let i = 0; i < tower.level; i++) {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc((i - (tower.level - 1) * 0.5) * r * 0.34, r * 1.05, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawEnemies(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  enemies: Enemy[],
  focusId: number | null,
  t: number
): void {
  const unit = Math.min(w, h);

  // Draw surface ships first, air units on top
  const seaEnemies = enemies.filter((e) => !e.isAir);
  const airEnemies = enemies.filter((e) => e.isAir);

  for (const e of seaEnemies) {
    drawEnemy(ctx, w, h, unit, e, e.id === focusId, t);
  }
  for (const e of airEnemies) {
    drawEnemy(ctx, w, h, unit, e, e.id === focusId, t);
  }
}

function drawEnemy(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  unit: number,
  e: Enemy,
  isFocused: boolean,
  t: number
): void {
  const x = e.nx * w;
  const y = e.ny * h;
  const r = e.radius * unit;
  const bob = e.isAir ? Math.sin(t * 4 + e.bobPhase) * r * 0.12 : Math.sin(t * 2.5 + e.bobPhase) * r * 0.08;

  ctx.save();

  // Air shadow on ocean below
  if (e.isAir) {
    ctx.fillStyle = 'rgba(8, 18, 32, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.5, y + r * 2.1, r * 1.1, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(x, y + bob);

  if (e.type === 'landing') {
    // V-wake
    ctx.strokeStyle = 'rgba(224, 247, 255, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-r * 1.5, -r * 0.45);
    ctx.lineTo(r * 0.8, 0);
    ctx.lineTo(-r * 1.5, r * 0.45);
    ctx.stroke();

    // Hull
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#991b1b';
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, -r * 0.44);
    ctx.lineTo(r * 0.9, -r * 0.34);
    ctx.lineTo(r * 1.1, 0);
    ctx.lineTo(r * 0.9, r * 0.34);
    ctx.lineTo(-r * 0.95, r * 0.44);
    ctx.closePath();
    ctx.fill();

    // Cargo bay & crimson stripe
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(-r * 0.6, -r * 0.24, r * 1.1, r * 0.48);
    ctx.fillStyle = '#f87171';
    ctx.fillRect(r * 0.55, -r * 0.22, r * 0.22, r * 0.44);
  } else if (e.type === 'hovercraft') {
    // Spray ring
    ctx.strokeStyle = 'rgba(224, 247, 255, 0.52)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.25, r * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Skirt
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#374151';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.05, r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();

    // Red deck
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(-r * 0.72, -r * 0.34, r * 1.44, r * 0.68, 5);
    ctx.fill();

    // Twin rear fans
    ctx.fillStyle = '#fca5a5';
    ctx.beginPath();
    ctx.arc(-r * 0.55, -r * 0.18, r * 0.14, 0, Math.PI * 2);
    ctx.arc(-r * 0.55, r * 0.18, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.type === 'destroyer') {
    // Warship wake
    ctx.strokeStyle = 'rgba(224, 247, 255, 0.38)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-r * 1.7, -r * 0.52);
    ctx.lineTo(r * 1.2, 0);
    ctx.lineTo(-r * 1.7, r * 0.52);
    ctx.stroke();

    // Steel Hull
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#475569';
    ctx.beginPath();
    ctx.moveTo(-r * 1.35, -r * 0.32);
    ctx.quadraticCurveTo(0, -r * 0.52, r * 1.4, 0);
    ctx.quadraticCurveTo(0, r * 0.52, -r * 1.35, r * 0.32);
    ctx.closePath();
    ctx.fill();

    // Red trim & superstructure
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.roundRect(-r * 0.55, -r * 0.25, r * 0.95, r * 0.5, 4);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(r * 0.62, 0, r * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(r * 0.62, -r * 0.05, r * 0.48, r * 0.1);
  } else if (e.type === 'bomber') {
    // Swept-wing jet bomber
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#991b1b';
    ctx.beginPath();
    ctx.moveTo(r * 1.25, 0);
    ctx.lineTo(-r * 0.35, -r * 1.3);
    ctx.lineTo(-r * 0.65, -r * 1.15);
    ctx.lineTo(-r * 0.25, -r * 0.22);
    ctx.lineTo(-r * 1.05, -r * 0.45);
    ctx.lineTo(-r * 0.85, 0);
    ctx.lineTo(-r * 1.05, r * 0.45);
    ctx.lineTo(-r * 0.25, r * 0.22);
    ctx.lineTo(-r * 0.65, r * 1.15);
    ctx.lineTo(-r * 0.35, r * 1.3);
    ctx.closePath();
    ctx.fill();

    // Cockpit glint
    ctx.fillStyle = '#fca5a5';
    ctx.beginPath();
    ctx.ellipse(r * 0.55, 0, r * 0.26, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.type === 'dreadnought') {
    // Massive boss warship
    ctx.strokeStyle = 'rgba(224, 247, 255, 0.46)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 1.85, -r * 0.62);
    ctx.lineTo(r * 1.5, 0);
    ctx.lineTo(-r * 1.85, r * 0.62);
    ctx.stroke();

    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#334155';
    ctx.beginPath();
    ctx.moveTo(-r * 1.5, -r * 0.42);
    ctx.quadraticCurveTo(0, -r * 0.64, r * 1.55, 0);
    ctx.quadraticCurveTo(0, r * 0.64, -r * 1.5, r * 0.42);
    ctx.closePath();
    ctx.fill();

    // Armored citadel
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.roundRect(-r * 0.75, -r * 0.34, r * 1.35, r * 0.68, 6);
    ctx.fill();

    // Triple turrets
    for (const tx of [-r * 0.85, r * 0.15, r * 0.82]) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(tx, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(tx, -r * 0.06, r * 0.42, r * 0.05);
      ctx.fillRect(tx, r * 0.02, r * 0.42, r * 0.05);
    }
  }

  // Focus target reticle
  if (isFocused) {
    ctx.save();
    ctx.rotate(t * 2.2);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    const rr = r * 1.45;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.arc(0, 0, rr, -0.35, 0.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Health bar (shown when damaged or boss)
  if (e.hp < e.maxHp || e.type === 'dreadnought') {
    const bw = Math.max(26, r * 1.7);
    const bh = e.type === 'dreadnought' ? 5 : 3.5;
    const bx = -bw * 0.5;
    const by = -r * 1.15;
    const pct = Math.max(0, e.hp / e.maxHp);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.beginPath();
    ctx.roundRect(bx - 1, by - 1, bw + 2, bh + 2, 3);
    ctx.fill();

    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw * pct, bh, 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawProjectiles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  projectiles: Projectile[]
): void {
  const unit = Math.min(w, h);

  for (const p of projectiles) {
    const x = p.nx * w;
    const y = p.ny * h;
    const arcOffset = Math.sin(p.progress * Math.PI) * p.arcHeight * unit;

    // Trail
    if (p.trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle =
        p.kind === 'missile'
          ? 'rgba(103, 232, 249, 0.45)'
          : p.fromBlue
            ? 'rgba(253, 224, 71, 0.42)'
            : 'rgba(248, 113, 113, 0.42)';
      ctx.lineWidth = p.kind === 'autocannon' ? 1.5 : 2.5;
      ctx.beginPath();
      for (let i = 0; i < p.trail.length; i++) {
        const tp = p.trail[i];
        const tProg = Math.max(0, p.progress - (p.trail.length - 1 - i) * 0.04);
        const tArc = Math.sin(tProg * Math.PI) * p.arcHeight * unit;
        if (i === 0) ctx.moveTo(tp.nx * w, tp.ny * h - tArc);
        else ctx.lineTo(tp.nx * w, tp.ny * h - tArc);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Shadow on water/ground for arcing shells
    if (p.arcHeight > 0.005) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warhead
    ctx.fillStyle =
      p.kind === 'missile'
        ? '#67e8f9'
        : p.kind === 'airstrikeBomb'
          ? '#fbbf24'
          : p.fromBlue
            ? '#fef08a'
            : '#fca5a5';
    ctx.beginPath();
    ctx.arc(x, y - arcOffset, p.kind === 'autocannon' ? 2.4 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawJets(ctx: CanvasRenderingContext2D, w: number, h: number, jets: JetSquadron[]): void {
  const unit = Math.min(w, h);
  const s = unit * 0.028;

  for (const j of jets) {
    const x = j.nx * w;
    const y = j.ny * h;

    ctx.save();
    // Jet shadow below
    ctx.fillStyle = 'rgba(8, 18, 32, 0.26)';
    ctx.beginPath();
    ctx.ellipse(x + s * 0.6, y + s * 2.5, s * 1.1, s * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Contrails
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.8, y - s * 0.9);
    ctx.lineTo(x + s * 3.8, y - s * 0.9);
    ctx.moveTo(x + s * 0.8, y + s * 0.9);
    ctx.lineTo(x + s * 3.8, y + s * 0.9);
    ctx.stroke();

    // Sleek Blue Delta-Wing Fighter (flying East -> West)
    ctx.translate(x, y);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(-s * 1.35, 0);
    ctx.lineTo(s * 0.55, -s * 1.05);
    ctx.lineTo(s * 0.85, -s * 0.85);
    ctx.lineTo(s * 0.45, -s * 0.22);
    ctx.lineTo(s * 1.05, 0);
    ctx.lineTo(s * 0.45, s * 0.22);
    ctx.lineTo(s * 0.85, s * 0.85);
    ctx.lineTo(s * 0.55, s * 1.05);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(-s * 0.45, 0, s * 0.28, s * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, w: number, h: number, particles: Particle[]): void {
  const unit = Math.min(w, h);
  for (const pt of particles) {
    const p = 1 - pt.life / pt.maxLife;
    const size = (pt.size + (pt.endSize - pt.size) * p) * unit;
    const alpha = pt.alpha * (1 - p);
    if (alpha <= 0.01) continue;

    const x = pt.nx * w;
    const y = pt.ny * h;

    ctx.save();
    ctx.globalAlpha = alpha;
    if (pt.kind === 'ring' || pt.kind === 'wake') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = pt.kind === 'ring' ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1, size), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1, size), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawFloatingTexts(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  texts: FloatingText[]
): void {
  ctx.save();
  ctx.font = '600 13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  for (const ft of texts) {
    const p = 1 - ft.life / ft.maxLife;
    ctx.globalAlpha = Math.max(0, 1 - p * p);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.nx * w, ft.ny * h - p * 22);
  }
  ctx.restore();
}

export function drawAirstrikeCursor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: GameState,
  mouseNx: number,
  mouseNy: number
): void {
  if (!state.airstrikeAiming) return;
  const x = mouseNx * w;
  const y = mouseNy * h;
  const r = Math.min(w, h) * 0.095;

  ctx.save();
  ctx.strokeStyle = '#38bdf8';
  ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
