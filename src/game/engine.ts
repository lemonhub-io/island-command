import { sound } from '../audio';
import {
  CITADEL_NX,
  ENEMY_SPECS,
  INITIAL_SLOTS,
  ISLAND_BEACH_NX,
  MAINLAND_SPAWN_NX,
  SKILL_COOLDOWNS,
  TOWER_SPECS,
  WAVES,
  WORLD_WIDTH
} from '../config';
import type { DefenseSlot, Enemy, EnemyType, GameState, Projectile, TowerType } from '../types';

export function createInitialState(): GameState {
  const slots: DefenseSlot[] = INITIAL_SLOTS.map((s) => ({
    ...s,
    tower: null
  }));

  // Give player one starter coastal battery on North Beach so action starts lively
  const starter = slots.find((s) => s.id === 'beach-n');
  if (starter) {
    starter.tower = {
      type: 'battery',
      level: 1,
      angle: Math.PI,
      cooldown: 0,
      recoil: 0,
      muzzleFlash: 0,
      patrolPhase: 0,
      supplyTimer: 0
    };
  }

  return {
    phase: 'title',
    endless: false,
    time: 0,
    speed: 1,
    hp: 100,
    maxHp: 100,
    supply: 240,
    score: 0,
    kills: 0,
    waveIndex: 0,
    waveActive: false,
    waveRestTimer: 2.5,
    spawnQueue: [],
    slots,
    enemies: [],
    projectiles: [],
    jets: [],
    particles: [],
    texts: [],
    focusEnemyId: null,
    selectedSlotId: null,
    airstrikeAiming: false,
    airstrikeCd: 0,
    overdriveCd: 0,
    overdriveActive: 0,
    cameraX: WORLD_WIDTH - 1,
    shake: 0,
    nextId: 1
  };
}

export function startGame(state: GameState): void {
  const fresh = createInitialState();
  Object.assign(state, fresh);
  state.phase = 'playing';
  startWave(state, 0);
}

export function enterEndless(state: GameState): void {
  state.endless = true;
  state.phase = 'playing';
  startWave(state, state.waveIndex + 1);
}

export function startWave(state: GameState, idx: number): void {
  state.waveIndex = idx;
  state.waveActive = true;
  state.waveRestTimer = 0;
  state.spawnQueue = [];

  if (idx < WAVES.length) {
    const def = WAVES[idx];
    for (const entry of def.entries) {
      for (let i = 0; i < entry.count; i++) {
        state.spawnQueue.push({
          type: entry.type,
          timer: entry.delay + i * entry.interval
        });
      }
    }
  } else {
    // Endless scaling
    const scale = idx - WAVES.length + 1;
    const countBase = 6 + scale * 2;
    const types: EnemyType[] = ['landing', 'hovercraft', 'destroyer', 'bomber'];
    for (let i = 0; i < countBase; i++) {
      const type = types[i % types.length];
      state.spawnQueue.push({
        type,
        timer: 0.6 + i * Math.max(0.55, 1.35 - scale * 0.08)
      });
    }
    if (scale % 2 === 0) {
      state.spawnQueue.push({ type: 'dreadnought', timer: 2.5 });
    }
  }

  state.spawnQueue.sort((a, b) => a.timer - b.timer);
}

export function callNextWaveEarly(state: GameState): boolean {
  if (state.phase !== 'playing' || state.waveActive) return false;
  state.supply += 35;
  state.texts.push({
    nx: CITADEL_NX - 0.12,
    ny: 0.45,
    text: '+35 提前迎敌',
    color: '#fde047',
    life: 1.4,
    maxLife: 1.4
  });
  sound.playUi(660);
  startWave(state, state.waveIndex + 1);
  return true;
}

export function buildTower(state: GameState, slotId: string, type: TowerType): boolean {
  const slot = state.slots.find((s) => s.id === slotId);
  const spec = TOWER_SPECS[type];
  if (!slot || slot.tower || slot.kind !== spec.slotKind) return false;
  if (state.supply < spec.cost) return false;

  state.supply -= spec.cost;
  slot.tower = {
    type,
    level: 1,
    angle: Math.PI,
    cooldown: 0.2,
    recoil: 0,
    muzzleFlash: 0,
    patrolPhase: Math.random() * Math.PI * 2,
    supplyTimer: spec.fireRate
  };
  sound.playUi(580);
  spawnRing(state, slot.nx, slot.ny, '#38bdf8', 0.045);
  return true;
}

export function upgradeTower(state: GameState, slotId: string): boolean {
  const slot = state.slots.find((s) => s.id === slotId);
  if (!slot || !slot.tower || slot.tower.level >= 3) return false;
  const spec = TOWER_SPECS[slot.tower.type];
  const cost = spec.upgradeCosts[slot.tower.level - 1];
  if (state.supply < cost) return false;

  state.supply -= cost;
  slot.tower.level += 1;
  sound.playUi(740);
  spawnRing(state, slot.nx, slot.ny, '#fde047', 0.052);
  return true;
}

export function sellTower(state: GameState, slotId: string): boolean {
  const slot = state.slots.find((s) => s.id === slotId);
  if (!slot || !slot.tower) return false;
  const spec = TOWER_SPECS[slot.tower.type];
  let invested = spec.cost;
  if (slot.tower.level >= 2) invested += spec.upgradeCosts[0];
  if (slot.tower.level >= 3) invested += spec.upgradeCosts[1];
  const refund = Math.round(invested * 0.7);
  state.supply += refund;
  slot.tower = null;
  sound.playUi(410);
  state.texts.push({
    nx: slot.nx,
    ny: slot.ny - 0.02,
    text: `+${refund}`,
    color: '#fde047',
    life: 1.0,
    maxLife: 1.0
  });
  return true;
}

export function triggerOverdrive(state: GameState): boolean {
  if (state.phase !== 'playing' || state.overdriveCd > 0) return false;
  state.overdriveCd = SKILL_COOLDOWNS.overdrive;
  state.overdriveActive = 7;
  const heal = 18;
  state.hp = Math.min(state.maxHp, state.hp + heal);
  sound.playUi(820);
  spawnRing(state, CITADEL_NX, 0.53, '#fde047', 0.09);
  state.texts.push({
    nx: CITADEL_NX - 0.02,
    ny: 0.45,
    text: `防线修复 +${heal}`,
    color: '#86efac',
    life: 1.4,
    maxLife: 1.4
  });
  return true;
}

export function launchAirstrike(state: GameState, targetNx: number, targetNy: number): boolean {
  if (state.phase !== 'playing' || state.airstrikeCd > 0) return false;
  state.airstrikeCd = SKILL_COOLDOWNS.airstrike;
  state.airstrikeAiming = false;
  sound.playJet();

  const offsets = [-0.045, 0, 0.045];
  for (const dy of offsets) {
    state.jets.push({
      id: state.nextId++,
      nx: WORLD_WIDTH + 0.08,
      ny: Math.max(0.27, Math.min(0.86, targetNy + dy)),
      targetNx: Math.max(0.12, Math.min(ISLAND_BEACH_NX - 0.04, targetNx)),
      dropped: false,
      speed: 0.46
    });
  }
  return true;
}

export function stepGame(state: GameState, rawDt: number): void {
  if (state.phase !== 'playing') return;

  const dt = Math.min(0.05, rawDt) * state.speed;
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 24);
  state.airstrikeCd = Math.max(0, state.airstrikeCd - dt);
  state.overdriveCd = Math.max(0, state.overdriveCd - dt);
  state.overdriveActive = Math.max(0, state.overdriveActive - dt);

  updateSpawning(state, dt);
  updateTowers(state, dt);
  updateEnemies(state, dt);
  updateJets(state, dt);
  updateProjectiles(state, dt);
  updateParticles(state, dt);
  updateTexts(state, dt);

  // Check wave completion
  if (state.waveActive && state.spawnQueue.length === 0 && state.enemies.length === 0) {
    state.waveActive = false;
    if (!state.endless && state.waveIndex >= WAVES.length - 1) {
      state.phase = 'victory';
      return;
    }
    state.waveRestTimer = 7.5;
    state.supply += 45;
    state.texts.push({
      nx: state.cameraX + 0.5,
      ny: 0.32,
      text: '波次击退 +45',
      color: '#7dd3fc',
      life: 1.6,
      maxLife: 1.6
    });
  }

  if (!state.waveActive) {
    state.waveRestTimer -= dt;
    if (state.waveRestTimer <= 0) {
      startWave(state, state.waveIndex + 1);
    }
  }
}

function updateSpawning(state: GameState, dt: number): void {
  if (!state.waveActive || state.spawnQueue.length === 0) return;

  for (const item of state.spawnQueue) {
    item.timer -= dt;
  }

  while (state.spawnQueue.length > 0 && state.spawnQueue[0].timer <= 0) {
    const next = state.spawnQueue.shift()!;
    spawnEnemy(state, next.type);
  }
}

function spawnEnemy(state: GameState, type: EnemyType): void {
  const spec = ENEMY_SPECS[type];
  const waveScale = 1 + state.waveIndex * 0.12;
  const laneNy = 0.30 + Math.random() * 0.52;
  const maxHp = Math.round(spec.hp * waveScale);

  state.enemies.push({
    id: state.nextId++,
    type,
    nx: MAINLAND_SPAWN_NX,
    ny: laneNy,
    baseNy: laneNy,
    vx: spec.speed,
    hp: maxHp,
    maxHp,
    radius: spec.radius,
    isAir: spec.isAir,
    angle: 0,
    fireCooldown: 1.5 + Math.random() * 1.2,
    hitFlash: 0,
    wakeTimer: 0,
    bobPhase: Math.random() * Math.PI * 2,
    reward: spec.reward,
    damageToIsland: spec.damageToIsland
  });
}

function updateTowers(state: GameState, dt: number): void {
  const overdriveMult = state.overdriveActive > 0 ? 1.8 : 1;

  for (const slot of state.slots) {
    const tower = slot.tower;
    if (!tower) continue;

    tower.recoil = Math.max(0, tower.recoil - dt * 4.5);
    tower.muzzleFlash = Math.max(0, tower.muzzleFlash - dt * 7);
    tower.cooldown -= dt;

    if (tower.type === 'radar') {
      tower.supplyTimer -= dt;
      if (tower.supplyTimer <= 0) {
        tower.supplyTimer = TOWER_SPECS.radar.fireRate;
        const gain = 14 + (tower.level - 1) * 7;
        state.supply += gain;
        state.texts.push({
          nx: slot.nx,
          ny: slot.ny - 0.03,
          text: `+${gain}`,
          color: '#fde047',
          life: 1.0,
          maxLife: 1.0
        });
      }
      continue;
    }

    // Check radar buff from nearby radar stations
    let radarBuff = 1;
    for (const other of state.slots) {
      if (other.tower && other.tower.type === 'radar') {
        const dist = Math.hypot(other.nx - slot.nx, other.ny - slot.ny);
        if (dist <= TOWER_SPECS.radar.range) {
          radarBuff = Math.max(radarBuff, 1 + 0.2 + (other.tower.level - 1) * 0.1);
        }
      }
    }

    const spec = TOWER_SPECS[tower.type];
    const range = spec.range * (1 + (tower.level - 1) * 0.08);
    const target = pickTarget(state, slot.nx, slot.ny, range, spec.canHitAir, spec.canHitSea, tower.type === 'sam');

    if (target) {
      const desiredAngle = Math.atan2(target.ny - slot.ny, target.nx - slot.nx);
      tower.angle = desiredAngle;

      if (tower.cooldown <= 0) {
        const rate = spec.fireRate / (overdriveMult * radarBuff * (1 + (tower.level - 1) * 0.14));
        tower.cooldown = rate;
        tower.recoil = 1;
        tower.muzzleFlash = 1;

        const dmg = Math.round(spec.damage * (1 + (tower.level - 1) * 0.35));
        fireTowerProjectile(state, slot, tower.type, target, dmg, spec.splash);
      }
    }
  }
}

function pickTarget(
  state: GameState,
  sx: number,
  sy: number,
  range: number,
  canAir: boolean,
  canSea: boolean,
  preferAir: boolean
): Enemy | null {
  if (state.focusEnemyId !== null) {
    const focused = state.enemies.find((e) => e.id === state.focusEnemyId);
    if (focused) {
      const okType = (focused.isAir && canAir) || (!focused.isAir && canSea);
      if (okType && Math.hypot(focused.nx - sx, focused.ny - sy) <= range) {
        return focused;
      }
    }
  }

  let best: Enemy | null = null;
  let bestScore = -Infinity;

  for (const e of state.enemies) {
    if (e.isAir && !canAir) continue;
    if (!e.isAir && !canSea) continue;
    const dist = Math.hypot(e.nx - sx, e.ny - sy);
    if (dist > range) continue;

    let score = e.nx * 10; // closer to east beach = higher priority
    if (preferAir && e.isAir) score += 8;
    if (score > bestScore) {
      bestScore = score;
      best = e;
    }
  }
  return best;
}

function fireTowerProjectile(
  state: GameState,
  slot: DefenseSlot,
  type: TowerType,
  target: Enemy,
  damage: number,
  splash: number
): void {
  const kind: Projectile['kind'] =
    type === 'battery' ? 'shell' : type === 'sam' ? 'missile' : 'autocannon';
  const speed = kind === 'shell' ? 1.55 : kind === 'missile' ? 1.95 : 2.8;
  const arcHeight = kind === 'shell' ? 0.08 : kind === 'missile' ? 0.03 : 0.004;

  if (type === 'battery') sound.playCannon();
  else if (type === 'sam') sound.playMissile();
  else sound.playAutocannon();

  state.projectiles.push({
    id: state.nextId++,
    kind,
    fromBlue: true,
    nx: slot.nx,
    ny: slot.ny,
    startNx: slot.nx,
    startNy: slot.ny,
    targetNx: target.nx,
    targetNy: target.ny,
    targetId: target.id,
    progress: 0,
    speed,
    arcHeight,
    damage,
    splashRadius: splash,
    trail: [{ nx: slot.nx, ny: slot.ny }]
  });
}

function updateEnemies(state: GameState, dt: number): void {
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    e.hitFlash = Math.max(0, e.hitFlash - dt * 8);
    e.nx += e.vx * dt;

    if (!e.isAir) {
      e.ny = e.baseNy + Math.sin(state.time * 1.4 + e.bobPhase) * 0.006;
    }

    // Enemy ranged fire (destroyers, bombers, dreadnought)
    const spec = ENEMY_SPECS[e.type];
    if (spec.canShoot) {
      e.fireCooldown -= dt;
      if (e.fireCooldown <= 0 && ISLAND_BEACH_NX - e.nx <= spec.shootRange) {
        e.fireCooldown = spec.fireRate;
        const targetNy = 0.35 + Math.random() * 0.35;
        state.projectiles.push({
          id: state.nextId++,
          kind: e.isAir ? 'bomb' : 'enemyShell',
          fromBlue: false,
          nx: e.nx,
          ny: e.ny,
          startNx: e.nx,
          startNy: e.ny,
          targetNx: ISLAND_BEACH_NX + 0.07 + Math.random() * 0.14,
          targetNy,
          targetId: null,
          progress: 0,
          speed: e.isAir ? 2.1 : 1.25,
          arcHeight: e.isAir ? 0.01 : 0.075,
          damage: spec.shootDamage,
          splashRadius: 0.02,
          trail: [{ nx: e.nx, ny: e.ny }]
        });
      }
    }

    // Reached island beach / citadel
    const breachNx = e.isAir ? CITADEL_NX - 0.04 : ISLAND_BEACH_NX;
    if (e.nx >= breachNx) {
      state.hp = Math.max(0, state.hp - e.damageToIsland);
      state.shake = Math.min(12, state.shake + 6);
      sound.playExplosion(true);
      spawnExplosion(state, e.nx, e.ny, true);
      state.texts.push({
        nx: e.nx,
        ny: e.ny - 0.02,
        text: `-${e.damageToIsland}`,
        color: '#f87171',
        life: 1.2,
        maxLife: 1.2
      });
      if (state.focusEnemyId === e.id) state.focusEnemyId = null;
      state.enemies.splice(i, 1);

      if (state.hp <= 0) {
        state.phase = 'defeat';
        return;
      }
    }
  }
}

function updateJets(state: GameState, dt: number): void {
  for (let i = state.jets.length - 1; i >= 0; i--) {
    const j = state.jets[i];
    j.nx -= j.speed * dt;

    if (!j.dropped && j.nx <= j.targetNx + 0.04) {
      j.dropped = true;
      for (let b = 0; b < 2; b++) {
        const dropNx = j.targetNx - b * 0.035;
        state.projectiles.push({
          id: state.nextId++,
          kind: 'airstrikeBomb',
          fromBlue: true,
          nx: j.nx,
          ny: j.ny,
          startNx: j.nx,
          startNy: j.ny,
          targetNx: dropNx,
          targetNy: j.ny + (b - 0.5) * 0.02,
          targetId: null,
          progress: 0,
          speed: 3.1,
          arcHeight: 0.015,
          damage: 95,
          splashRadius: 0.075,
          trail: [{ nx: j.nx, ny: j.ny }]
        });
      }
    }

    if (j.nx < -0.1) {
      state.jets.splice(i, 1);
    }
  }
}

function updateProjectiles(state: GameState, dt: number): void {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    if (p.targetId !== null && (p.kind === 'missile' || p.kind === 'autocannon')) {
      const tEnemy = state.enemies.find((e) => e.id === p.targetId);
      if (tEnemy) {
        p.targetNx = tEnemy.nx;
        p.targetNy = tEnemy.ny;
      }
    }

    p.progress += p.speed * dt;
    const clamped = Math.min(1, p.progress);
    p.nx = p.startNx + (p.targetNx - p.startNx) * clamped;
    p.ny = p.startNy + (p.targetNy - p.startNy) * clamped;

    p.trail.push({ nx: p.nx, ny: p.ny });
    if (p.trail.length > 7) p.trail.shift();

    if (p.progress >= 1) {
      resolveProjectileImpact(state, p);
      state.projectiles.splice(i, 1);
    }
  }
}

function resolveProjectileImpact(state: GameState, p: Projectile): void {
  if (!p.fromBlue) {
    state.hp = Math.max(0, state.hp - p.damage);
    state.shake = Math.min(8, state.shake + 3);
    spawnExplosion(state, p.targetNx, p.targetNy, false);
    if (state.hp <= 0) state.phase = 'defeat';
    return;
  }

  let hitAny = false;
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if (p.kind === 'shell' && e.isAir) continue;
    const dist = Math.hypot(e.nx - p.targetNx, e.ny - p.targetNy);
    const hitDist = Math.max(p.splashRadius, e.radius * 1.15);
    if (dist <= hitDist) {
      hitAny = true;
      const falloff = dist <= e.radius ? 1 : 0.72;
      e.hp -= Math.round(p.damage * falloff);
      e.hitFlash = 1;

      if (e.hp <= 0) {
        killEnemy(state, i);
      }
    }
  }

  if (hitAny || p.kind === 'airstrikeBomb') {
    spawnExplosion(state, p.targetNx, p.targetNy, p.kind === 'airstrikeBomb');
    if (p.kind === 'airstrikeBomb') sound.playExplosion(true);
  } else {
    spawnSplash(state, p.targetNx, p.targetNy);
    sound.playSplash();
  }
}

function killEnemy(state: GameState, index: number): void {
  const e = state.enemies[index];
  state.supply += e.reward;
  state.score += e.reward * 10;
  state.kills += 1;

  const isBoss = e.type === 'dreadnought';
  if (isBoss) state.shake = Math.min(14, state.shake + 9);

  sound.playExplosion(isBoss || e.type === 'destroyer');
  spawnExplosion(state, e.nx, e.ny, isBoss || e.type === 'destroyer');

  state.texts.push({
    nx: e.nx,
    ny: e.ny - 0.02,
    text: `+${e.reward}`,
    color: '#fde047',
    life: 1.0,
    maxLife: 1.0
  });

  if (state.focusEnemyId === e.id) state.focusEnemyId = null;
  state.enemies.splice(index, 1);
}

function spawnExplosion(state: GameState, nx: number, ny: number, heavy: boolean): void {
  const count = heavy ? 16 : 9;
  spawnRing(state, nx, ny, heavy ? '#fb923c' : '#fde047', heavy ? 0.065 : 0.036);

  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = (0.02 + Math.random() * 0.06) * (heavy ? 1.5 : 1);
    const isSmoke = i % 3 === 0;
    state.particles.push({
      nx,
      ny,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - (isSmoke ? 0.015 : 0),
      size: isSmoke ? 0.008 : 0.005,
      endSize: isSmoke ? 0.024 : 0.001,
      alpha: isSmoke ? 0.55 : 0.95,
      life: isSmoke ? 0.7 : 0.36,
      maxLife: isSmoke ? 0.7 : 0.36,
      color: isSmoke ? '#475569' : i % 2 === 0 ? '#fbbf24' : '#f97316',
      kind: isSmoke ? 'smoke' : 'fire'
    });
  }
}

function spawnSplash(state: GameState, nx: number, ny: number): void {
  spawnRing(state, nx, ny, 'rgba(224, 247, 255, 0.8)', 0.028);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
    const spd = 0.02 + Math.random() * 0.04;
    state.particles.push({
      nx,
      ny,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: 0.004,
      endSize: 0.001,
      alpha: 0.85,
      life: 0.34,
      maxLife: 0.34,
      color: '#e0f2fe',
      kind: 'splash'
    });
  }
}

function spawnRing(state: GameState, nx: number, ny: number, color: string, endSize: number): void {
  state.particles.push({
    nx,
    ny,
    vx: 0,
    vy: 0,
    size: 0.005,
    endSize,
    alpha: 0.85,
    life: 0.38,
    maxLife: 0.38,
    color,
    kind: 'ring'
  });
}

function updateParticles(state: GameState, dt: number): void {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    pt.nx += pt.vx * dt;
    pt.ny += pt.vy * dt;
  }
}

function updateTexts(state: GameState, dt: number): void {
  for (let i = state.texts.length - 1; i >= 0; i--) {
    const ft = state.texts[i];
    ft.life -= dt;
    if (ft.life <= 0) {
      state.texts.splice(i, 1);
    }
  }
}
