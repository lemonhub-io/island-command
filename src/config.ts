import type { EnemyType, SlotKind, TowerType, WaveDef } from './types';

export interface TowerSpec {
  type: TowerType;
  name: string;
  role: string;
  slotKind: SlotKind;
  cost: number;
  upgradeCosts: [number, number];
  range: number; // normalized screen units
  damage: number;
  fireRate: number; // seconds between shots
  splash: number;
  canHitAir: boolean;
  canHitSea: boolean;
  color: string;
}

export const TOWER_SPECS: Record<TowerType, TowerSpec> = {
  battery: {
    type: 'battery',
    name: '海岸重炮',
    role: '远程高爆轰击海面目标',
    slotKind: 'land',
    cost: 90,
    upgradeCosts: [110, 160],
    range: 0.44,
    damage: 46,
    fireRate: 1.55,
    splash: 0.045,
    canHitAir: false,
    canHitSea: true,
    color: '#38bdf8'
  },
  sam: {
    type: 'sam',
    name: '防空导弹阵',
    role: '优先拦截战机并兼顾近海',
    slotKind: 'land',
    cost: 80,
    upgradeCosts: [95, 140],
    range: 0.42,
    damage: 34,
    fireRate: 1.05,
    splash: 0.02,
    canHitAir: true,
    canHitSea: true,
    color: '#67e8f9'
  },
  radar: {
    type: 'radar',
    name: '海防雷达站',
    role: '持续产出补给并加速周围炮台',
    slotKind: 'land',
    cost: 100,
    upgradeCosts: [120, 175],
    range: 0.19,
    damage: 0,
    fireRate: 3.5,
    splash: 0,
    canHitAir: false,
    canHitSea: false,
    color: '#fbbf24'
  },
  corvette: {
    type: 'corvette',
    name: '近海护卫舰',
    role: '巡弋海峡速射拦截突击艇',
    slotKind: 'sea',
    cost: 110,
    upgradeCosts: [130, 185],
    range: 0.34,
    damage: 18,
    fireRate: 0.48,
    splash: 0.012,
    canHitAir: true,
    canHitSea: true,
    color: '#60a5fa'
  }
};

export interface EnemySpec {
  type: EnemyType;
  name: string;
  hp: number;
  speed: number; // normalized units per sec
  radius: number;
  isAir: boolean;
  reward: number;
  damageToIsland: number;
  canShoot: boolean;
  fireRate: number;
  shootRange: number;
  shootDamage: number;
}

export const ENEMY_SPECS: Record<EnemyType, EnemySpec> = {
  landing: {
    type: 'landing',
    name: '突击登陆艇',
    hp: 65,
    speed: 0.044,
    radius: 0.018,
    isAir: false,
    reward: 22,
    damageToIsland: 10,
    canShoot: false,
    fireRate: 99,
    shootRange: 0,
    shootDamage: 0
  },
  hovercraft: {
    type: 'hovercraft',
    name: '气垫突击艇',
    hp: 95,
    speed: 0.064,
    radius: 0.02,
    isAir: false,
    reward: 30,
    damageToIsland: 12,
    canShoot: false,
    fireRate: 99,
    shootRange: 0,
    shootDamage: 0
  },
  destroyer: {
    type: 'destroyer',
    name: '红军驱逐舰',
    hp: 260,
    speed: 0.024,
    radius: 0.028,
    isAir: false,
    reward: 58,
    damageToIsland: 22,
    canShoot: true,
    fireRate: 2.8,
    shootRange: 0.36,
    shootDamage: 4
  },
  bomber: {
    type: 'bomber',
    name: '重型轰炸机',
    hp: 115,
    speed: 0.072,
    radius: 0.022,
    isAir: true,
    reward: 38,
    damageToIsland: 14,
    canShoot: true,
    fireRate: 2.2,
    shootRange: 0.16,
    shootDamage: 5
  },
  dreadnought: {
    type: 'dreadnought',
    name: '无畏旗舰',
    hp: 1250,
    speed: 0.015,
    radius: 0.042,
    isAir: false,
    reward: 220,
    damageToIsland: 50,
    canShoot: true,
    fireRate: 1.9,
    shootRange: 0.45,
    shootDamage: 7
  }
};

export const WORLD_WIDTH = 1.6;
export const ISLAND_BEACH_NX = 1.285;
export const CITADEL_NX = 1.495;
export const MAINLAND_SPAWN_NX = 0.085;

export const INITIAL_SLOTS: Array<{ id: string; nx: number; ny: number; kind: SlotKind; label: string }> = [
  // Forward Reef Outpost
  { id: 'outpost-reef', nx: 0.96, ny: 0.48, kind: 'land', label: '前哨礁堡' },
  { id: 'sea-mid', nx: 0.88, ny: 0.68, kind: 'sea', label: '外海锚地' },
  // Near-shore Reef Channels
  { id: 'sea-n', nx: 1.16, ny: 0.35, kind: 'sea', label: '北礁锚地' },
  { id: 'sea-s', nx: 1.18, ny: 0.65, kind: 'sea', label: '南礁锚地' },
  // Eastern Main Island
  { id: 'cliff-n', nx: 1.38, ny: 0.29, kind: 'land', label: '北崖炮位' },
  { id: 'beach-n', nx: 1.31, ny: 0.42, kind: 'land', label: '北滩阵地' },
  { id: 'citadel-w', nx: 1.36, ny: 0.55, kind: 'land', label: '中枢高地' },
  { id: 'beach-s', nx: 1.32, ny: 0.68, kind: 'land', label: '南滩阵地' },
  { id: 'cliff-s', nx: 1.41, ny: 0.77, kind: 'land', label: '南崖炮位' },
  { id: 'ridge-e', nx: 1.46, ny: 0.39, kind: 'land', label: '东岭阵地' }
];

export const WAVES: WaveDef[] = [
  {
    wave: 1,
    name: '试探登陆',
    entries: [
      { type: 'landing', count: 5, interval: 1.9, delay: 0.6 },
      { type: 'landing', count: 4, interval: 1.5, delay: 11 }
    ]
  },
  {
    wave: 2,
    name: '海峡突袭',
    entries: [
      { type: 'landing', count: 6, interval: 1.5, delay: 0.5 },
      { type: 'hovercraft', count: 4, interval: 2.0, delay: 6 },
      { type: 'bomber', count: 2, interval: 3.5, delay: 10 }
    ]
  },
  {
    wave: 3,
    name: '舰炮压境',
    entries: [
      { type: 'destroyer', count: 2, interval: 4.5, delay: 0.8 },
      { type: 'landing', count: 7, interval: 1.4, delay: 3 },
      { type: 'bomber', count: 3, interval: 2.8, delay: 9 }
    ]
  },
  {
    wave: 4,
    name: '海空协同',
    entries: [
      { type: 'hovercraft', count: 6, interval: 1.3, delay: 0.5 },
      { type: 'destroyer', count: 3, interval: 3.8, delay: 3 },
      { type: 'bomber', count: 4, interval: 2.3, delay: 6 }
    ]
  },
  {
    wave: 5,
    name: '钢铁洪流',
    entries: [
      { type: 'destroyer', count: 4, interval: 3.2, delay: 0.5 },
      { type: 'hovercraft', count: 7, interval: 1.2, delay: 2.5 },
      { type: 'landing', count: 8, interval: 1.1, delay: 5 },
      { type: 'bomber', count: 5, interval: 2.0, delay: 8 }
    ]
  },
  {
    wave: 6,
    name: '无畏决战',
    entries: [
      { type: 'dreadnought', count: 1, interval: 1, delay: 1.0 },
      { type: 'destroyer', count: 3, interval: 3.8, delay: 3.0 },
      { type: 'hovercraft', count: 6, interval: 1.5, delay: 6.0 },
      { type: 'bomber', count: 5, interval: 2.2, delay: 9.0 }
    ]
  }
];

export const SKILL_COOLDOWNS = {
  airstrike: 16,
  overdrive: 20
};
