import { sound } from './audio';
import { SKILL_COOLDOWNS, TOWER_SPECS, WAVES, WORLD_WIDTH } from './config';
import {
  buildTower,
  callNextWaveEarly,
  createInitialState,
  enterEndless,
  launchAirstrike,
  sellTower,
  startGame,
  stepGame,
  triggerOverdrive,
  upgradeTower
} from './game/engine';
import {
  drawAirstrikeCursor,
  drawEnemies,
  drawFloatingTexts,
  drawJets,
  drawParticles,
  drawProjectiles,
  drawTowers
} from './renderer/entities';
import { drawEnvironment, drawMinimap, drawSlots, getMinimapRect } from './renderer/environment';
import type { DefenseSlot, TowerType } from './types';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

const valHp = document.getElementById('val-hp')!;
const valSupply = document.getElementById('val-supply')!;
const valWave = document.getElementById('val-wave')!;
const btnNextWave = document.getElementById('btn-next-wave') as HTMLButtonElement;
const btnSpeed = document.getElementById('btn-speed') as HTMLButtonElement;
const btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

const btnAirstrike = document.getElementById('skill-airstrike') as HTMLButtonElement;
const subAirstrike = document.getElementById('sub-airstrike')!;
const progAirstrike = document.getElementById('prog-airstrike')!;

const btnOverdrive = document.getElementById('skill-overdrive') as HTMLButtonElement;
const subOverdrive = document.getElementById('sub-overdrive')!;
const progOverdrive = document.getElementById('prog-overdrive')!;

const popover = document.getElementById('build-popover')!;
const overlay = document.getElementById('overlay-screen')!;
const overlayTitle = document.getElementById('overlay-title')!;
const overlayDesc = document.getElementById('overlay-desc')!;
const overlayStats = document.getElementById('overlay-stats')!;
const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
const btnEndless = document.getElementById('btn-endless') as HTMLButtonElement;

const state = createInitialState();

let viewW = window.innerWidth;
let viewH = window.innerHeight;
let mouseNx = 0.5;
let mouseNy = 0.5;
let lastPointerType = 'mouse';
let lastTime = performance.now();

function resizeCanvas(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewW = window.visualViewport ? window.visualViewport.width : window.innerWidth;
  viewH = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  canvas.width = Math.floor(viewW * dpr);
  canvas.height = Math.floor(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);
window.visualViewport?.addEventListener('resize', resizeCanvas);

function hidePopover(): void {
  state.selectedSlotId = null;
  popover.classList.add('hidden');
}

function openSlotPopover(slot: DefenseSlot): void {
  state.selectedSlotId = slot.id;
  popover.innerHTML = '';

  const title = document.createElement('div');
  title.className = 'popover-title';
  title.textContent = slot.label;
  popover.appendChild(title);

  if (!slot.tower) {
    const candidates = (Object.keys(TOWER_SPECS) as TowerType[]).filter(
      (k) => TOWER_SPECS[k].slotKind === slot.kind
    );
    for (const type of candidates) {
      const spec = TOWER_SPECS[type];
      const btn = document.createElement('button');
      btn.className = 'popover-item';
      btn.disabled = state.supply < spec.cost;
      btn.innerHTML = `
        <div class="popover-item-row">
          <span>${spec.name}</span>
          <span class="popover-cost">${spec.cost}</span>
        </div>
        <div class="popover-desc">${spec.role}</div>
      `;
      btn.onclick = () => {
        if (buildTower(state, slot.id, type)) {
          hidePopover();
        }
      };
      popover.appendChild(btn);
    }
  } else {
    const tower = slot.tower;
    const spec = TOWER_SPECS[tower.type];

    if (tower.level < 3) {
      const upCost = spec.upgradeCosts[tower.level - 1];
      const upBtn = document.createElement('button');
      upBtn.className = 'popover-item';
      upBtn.disabled = state.supply < upCost;
      upBtn.innerHTML = `
        <div class="popover-item-row">
          <span>升级 ${spec.name} LV${tower.level + 1}</span>
          <span class="popover-cost">${upCost}</span>
        </div>
        <div class="popover-desc">提升火力 射程与装填速度</div>
      `;
      upBtn.onclick = () => {
        if (upgradeTower(state, slot.id)) {
          hidePopover();
        }
      };
      popover.appendChild(upBtn);
    } else {
      const maxInfo = document.createElement('div');
      maxInfo.className = 'popover-desc';
      maxInfo.style.padding = '4px';
      maxInfo.textContent = `${spec.name} 已达最高等级`;
      popover.appendChild(maxInfo);
    }

    const sellBtn = document.createElement('button');
    sellBtn.className = 'popover-item popover-danger';
    sellBtn.innerHTML = `
      <div class="popover-item-row">
        <span>拆除回收</span>
        <span class="popover-cost">返还 70%</span>
      </div>
    `;
    sellBtn.onclick = () => {
      if (sellTower(state, slot.id)) {
        hidePopover();
      }
    };
    popover.appendChild(sellBtn);
  }

  popover.classList.remove('hidden');

  const px = (slot.nx - state.cameraX) * viewW;
  const py = slot.ny * viewH;
  const rect = popover.getBoundingClientRect();
  const left = Math.max(12, Math.min(viewW - rect.width - 12, px - rect.width - 28));
  const top = Math.max(64, Math.min(viewH - rect.height - 72, py - rect.height * 0.5));
  popover.style.left = `${left}px`;
  popover.style.top = `${top}px`;
}

function clampCamera(cx: number): number {
  return Math.max(0, Math.min(WORLD_WIDTH - 1, cx));
}

let dragMode: 'none' | 'pan' | 'minimap' = 'none';
let dragStartX = 0;
let dragStartY = 0;
let dragStartCam = 0;
let dragMoved = false;
const keysHeld = new Set<string>();

function jumpMinimap(clientX: number): void {
  const mm = getMinimapRect(viewW, viewH);
  const ratio = Math.max(0, Math.min(1, (clientX - mm.x) / mm.mw));
  state.cameraX = clampCamera(ratio * WORLD_WIDTH - 0.5);
}

canvas.addEventListener('pointerdown', (ev) => {
  sound.unlock();
  lastPointerType = ev.pointerType;
  mouseNx = ev.clientX / viewW + state.cameraX;
  mouseNy = ev.clientY / viewH;

  if (state.phase !== 'playing') return;

  const mm = getMinimapRect(viewW, viewH);
  if (ev.clientX >= mm.x && ev.clientX <= mm.x + mm.mw && ev.clientY >= mm.y && ev.clientY <= mm.y + mm.mh) {
    dragMode = 'minimap';
    jumpMinimap(ev.clientX);
    return;
  }

  dragMode = 'pan';
  dragStartX = ev.clientX;
  dragStartY = ev.clientY;
  dragStartCam = state.cameraX;
  dragMoved = false;
});

canvas.addEventListener('pointermove', (ev) => {
  lastPointerType = ev.pointerType;
  mouseNx = ev.clientX / viewW + state.cameraX;
  mouseNy = ev.clientY / viewH;

  if (dragMode === 'minimap') {
    jumpMinimap(ev.clientX);
    return;
  }

  if (dragMode === 'pan') {
    const dx = ev.clientX - dragStartX;
    const dy = ev.clientY - dragStartY;
    if (Math.hypot(dx, dy) > 8) {
      dragMoved = true;
      hidePopover();
    }
    if (dragMoved) {
      state.cameraX = clampCamera(dragStartCam - dx / viewW);
    }
  }
});

window.addEventListener('pointerup', (ev) => {
  if (dragMode === 'none') return;
  const wasPanClick = dragMode === 'pan' && !dragMoved;
  dragMode = 'none';

  if (!wasPanClick || state.phase !== 'playing') return;

  const nx = ev.clientX / viewW + state.cameraX;
  const ny = ev.clientY / viewH;
  const isTouch = ev.pointerType === 'touch' || viewW < 768;

  if (state.airstrikeAiming) {
    launchAirstrike(state, nx, ny);
    return;
  }

  // 1. Check defense slots first
  const hitSlotR = isTouch ? 0.062 : 0.036;
  for (const slot of state.slots) {
    const dist = Math.hypot((slot.nx - nx) * (viewW / Math.min(viewW, viewH)), (slot.ny - ny) * (viewH / Math.min(viewW, viewH)));
    if (dist <= hitSlotR) {
      sound.playUi(500);
      openSlotPopover(slot);
      return;
    }
  }

  hidePopover();

  // 2. Check enemy click for Focus Fire
  let clickedEnemyId: number | null = null;
  let bestDist = isTouch ? 0.072 : 0.045;
  for (const e of state.enemies) {
    const dist = Math.hypot((e.nx - nx) * (viewW / Math.min(viewW, viewH)), (e.ny - ny) * (viewH / Math.min(viewW, viewH)));
    if (dist < Math.max(bestDist, e.radius * 1.4)) {
      bestDist = dist;
      clickedEnemyId = e.id;
    }
  }
  state.focusEnemyId = clickedEnemyId;
  if (clickedEnemyId !== null) {
    sound.playUi(620);
  }
});

btnStart.addEventListener('click', () => {
  sound.unlock();
  sound.playUi(640);
  hidePopover();
  startGame(state);
  overlay.classList.add('hidden');
});

btnEndless.addEventListener('click', () => {
  sound.unlock();
  sound.playUi(700);
  enterEndless(state);
  overlay.classList.add('hidden');
});

btnNextWave.addEventListener('click', () => {
  sound.unlock();
  callNextWaveEarly(state);
});

btnSpeed.addEventListener('click', () => {
  sound.unlock();
  state.speed = state.speed === 1 ? 2 : 1;
  btnSpeed.textContent = `${state.speed}X 速度`;
  sound.playUi(520);
});

btnPause.addEventListener('click', () => {
  sound.unlock();
  if (state.phase === 'playing') {
    state.phase = 'paused';
    btnPause.textContent = '继续';
  } else if (state.phase === 'paused') {
    state.phase = 'playing';
    btnPause.textContent = '暂停';
  }
});

btnMute.addEventListener('click', () => {
  sound.muted = !sound.muted;
  btnMute.textContent = sound.muted ? '音效关' : '音效开';
});

btnAirstrike.addEventListener('click', () => {
  sound.unlock();
  if (state.phase !== 'playing' || state.airstrikeCd > 0) return;
  state.airstrikeAiming = !state.airstrikeAiming;
  hidePopover();
  sound.playUi(580);
});

btnOverdrive.addEventListener('click', () => {
  sound.unlock();
  triggerOverdrive(state);
});

window.addEventListener('keydown', (ev) => {
  keysHeld.add(ev.key);
  if (state.phase !== 'playing' && state.phase !== 'paused') return;
  if (ev.code === 'Space') {
    ev.preventDefault();
    btnPause.click();
  } else if (ev.key === 'q' || ev.key === 'Q') {
    btnAirstrike.click();
  } else if (ev.key === 'e' || ev.key === 'E') {
    btnOverdrive.click();
  } else if (ev.key === 'f' || ev.key === 'F') {
    btnSpeed.click();
  } else if (ev.key === 'Escape') {
    state.airstrikeAiming = false;
    hidePopover();
  }
});

window.addEventListener('keyup', (ev) => {
  keysHeld.delete(ev.key);
});

function syncHud(): void {
  valHp.textContent = `${Math.max(0, Math.round(state.hp))}`;
  valSupply.textContent = `${Math.floor(state.supply)}`;

  const waveTotal = state.endless ? '无尽' : `${WAVES.length}`;
  valWave.textContent = `${state.waveIndex + 1} / ${waveTotal}`;

  btnNextWave.style.display = !state.waveActive && state.phase === 'playing' ? 'inline-flex' : 'none';

  // Skills
  btnAirstrike.disabled = state.airstrikeCd > 0;
  btnAirstrike.classList.toggle('armed', state.airstrikeAiming);
  if (state.airstrikeCd > 0) {
    subAirstrike.textContent = `${Math.ceil(state.airstrikeCd)}S`;
    progAirstrike.style.width = `${(1 - state.airstrikeCd / SKILL_COOLDOWNS.airstrike) * 100}%`;
  } else {
    subAirstrike.textContent = state.airstrikeAiming ? '点击海域' : '就绪';
    progAirstrike.style.width = '100%';
  }

  btnOverdrive.disabled = state.overdriveCd > 0;
  if (state.overdriveActive > 0) {
    subOverdrive.textContent = `超载 ${Math.ceil(state.overdriveActive)}S`;
    progOverdrive.style.width = `${(state.overdriveActive / 7) * 100}%`;
  } else if (state.overdriveCd > 0) {
    subOverdrive.textContent = `${Math.ceil(state.overdriveCd)}S`;
    progOverdrive.style.width = `${(1 - state.overdriveCd / SKILL_COOLDOWNS.overdrive) * 100}%`;
  } else {
    subOverdrive.textContent = '就绪';
    progOverdrive.style.width = '100%';
  }

  // End screens
  if (state.phase === 'victory' || state.phase === 'defeat') {
    overlay.classList.remove('hidden');
    overlayStats.classList.remove('hidden');
    overlayStats.textContent = `击沉敌军 ${state.kills}   防守波次 ${state.waveIndex + 1}   总战绩 ${state.score}`;

    if (state.phase === 'victory') {
      overlayTitle.textContent = '海岛防线固若金汤';
      overlayDesc.textContent = '西岸红军无畏舰队已被击溃 蓝军守住了整片海峡';
      btnStart.textContent = '重新部署';
      btnEndless.classList.remove('hidden');
    } else {
      overlayTitle.textContent = '海岛防线失守';
      overlayDesc.textContent = '红军突破了东岸滩头 重新调整炮台与防空阵位再战';
      btnStart.textContent = '重整防线';
      btnEndless.classList.add('hidden');
    }
  }
}

function render(): void {
  ctx.save();
  if (state.shake > 0.2) {
    const sx = (Math.random() - 0.5) * state.shake;
    const sy = (Math.random() - 0.5) * state.shake;
    ctx.translate(sx, sy);
  }

  ctx.save();
  ctx.translate(-state.cameraX * viewW, 0);

  drawEnvironment(ctx, viewW, viewH, state);
  drawSlots(ctx, viewW, viewH, state.slots, state.selectedSlotId, state.time);
  drawTowers(ctx, viewW, viewH, state.slots, state.selectedSlotId, state.time, state.overdriveActive > 0);
  drawEnemies(ctx, viewW, viewH, state.enemies, state.focusEnemyId, state.time);
  drawProjectiles(ctx, viewW, viewH, state.projectiles);
  drawJets(ctx, viewW, viewH, state.jets);
  drawParticles(ctx, viewW, viewH, state.particles);
  drawFloatingTexts(ctx, viewW, viewH, state.texts);
  if (lastPointerType !== 'touch') {
    drawAirstrikeCursor(ctx, viewW, viewH, state, mouseNx, mouseNy);
  }

  ctx.restore();

  drawMinimap(ctx, viewW, viewH, state);
  ctx.restore();
}

function loop(now: number): void {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  if (keysHeld.has('ArrowLeft') || keysHeld.has('a') || keysHeld.has('A')) {
    state.cameraX = clampCamera(state.cameraX - dt * 0.65);
  }
  if (keysHeld.has('ArrowRight') || keysHeld.has('d') || keysHeld.has('D')) {
    state.cameraX = clampCamera(state.cameraX + dt * 0.65);
  }

  if (state.phase === 'title') {
    state.time += Math.min(0.05, dt);
  } else {
    stepGame(state, dt);
  }

  render();
  syncHud();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
