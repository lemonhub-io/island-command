export type TowerType = 'battery' | 'sam' | 'corvette' | 'radar';
export type SlotKind = 'land' | 'sea';

export interface DefenseSlot {
  id: string;
  nx: number;
  ny: number;
  kind: SlotKind;
  label: string;
  tower: Tower | null;
}

export interface Tower {
  type: TowerType;
  level: number;
  angle: number;
  cooldown: number;
  recoil: number;
  muzzleFlash: number;
  // For corvette patrol bobbing/movement
  patrolPhase: number;
  supplyTimer: number;
}

export type EnemyType = 'landing' | 'hovercraft' | 'destroyer' | 'bomber' | 'dreadnought';

export interface Enemy {
  id: number;
  type: EnemyType;
  nx: number;
  ny: number;
  baseNy: number;
  vx: number;
  hp: number;
  maxHp: number;
  radius: number;
  isAir: boolean;
  angle: number;
  fireCooldown: number;
  hitFlash: number;
  wakeTimer: number;
  bobPhase: number;
  reward: number;
  damageToIsland: number;
}

export type ProjectileKind = 'shell' | 'missile' | 'autocannon' | 'enemyShell' | 'bomb' | 'airstrikeBomb';

export interface Projectile {
  id: number;
  kind: ProjectileKind;
  fromBlue: boolean;
  nx: number;
  ny: number;
  startNx: number;
  startNy: number;
  targetNx: number;
  targetNy: number;
  targetId: number | null;
  progress: number;
  speed: number;
  arcHeight: number;
  damage: number;
  splashRadius: number;
  trail: Array<{ nx: number; ny: number }>;
}

export interface JetSquadron {
  id: number;
  nx: number;
  ny: number;
  targetNx: number;
  dropped: boolean;
  speed: number;
}

export type ParticleKind = 'fire' | 'smoke' | 'spark' | 'splash' | 'ring' | 'wake' | 'leaf';

export interface Particle {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  size: number;
  endSize: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: ParticleKind;
}

export interface FloatingText {
  nx: number;
  ny: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface WaveEntry {
  type: EnemyType;
  count: number;
  interval: number;
  delay: number;
}

export interface WaveDef {
  wave: number;
  name: string;
  entries: WaveEntry[];
}

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export interface GameState {
  phase: GamePhase;
  endless: boolean;
  time: number;
  speed: 1 | 2;
  hp: number;
  maxHp: number;
  supply: number;
  score: number;
  kills: number;
  waveIndex: number;
  waveActive: boolean;
  waveRestTimer: number;
  spawnQueue: Array<{ type: EnemyType; timer: number }>;
  slots: DefenseSlot[];
  enemies: Enemy[];
  projectiles: Projectile[];
  jets: JetSquadron[];
  particles: Particle[];
  texts: FloatingText[];
  focusEnemyId: number | null;
  selectedSlotId: string | null;
  airstrikeAiming: boolean;
  airstrikeCd: number;
  overdriveCd: number;
  overdriveActive: number;
  cameraX: number;
  shake: number;
  nextId: number;
}
