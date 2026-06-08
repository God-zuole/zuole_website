<template>
  <div class="wheel-spinner-page" @click="closeAll">
    <div class="game-layout">
      <!-- 转盘区域 -->
      <div class="wheel-area">
        <div class="wheel-container">
          <div class="pointer">▼</div>
          <canvas
            ref="wheelCanvas"
            :width="canvasSize"
            :height="canvasSize"
            class="wheel-canvas"
            :style="{ transform: `rotate(${rotation}deg)` }"
          />
          <div class="center-circle" @click="spin" :class="{ disabled: !canSpin }">
            <span v-if="!spinning">{{ canSpin ? 'GO' : '需2人' }}</span>
            <span v-else class="spinning-text">...</span>
          </div>
        </div>

        <Transition name="pop">
          <div v-if="winner" class="winner-banner">
            <span class="winner-icon">🎉</span>
            <span class="winner-label">中选者</span>
            <span class="winner-name" :style="{ color: winner.color }">{{ winner.name }}</span>
          </div>
        </Transition>
      </div>

      <!-- 设置按钮 -->
      <button class="btn-settings" @click.stop="settingsOpen = true">
        ⚙ 设置玩家
      </button>
    </div>

    <!-- 玩家设置弹窗 -->
    <Transition name="modal-fade">
      <div v-if="settingsOpen" class="modal-overlay" @click.self="settingsOpen = false">
        <div class="modal-box" @click.stop>
          <div class="modal-header">
            <h3 class="modal-title">玩家设置</h3>
            <button class="modal-close" @click="settingsOpen = false">✕</button>
          </div>

          <!-- 整体份额 -->
          <div class="shares-config">
            <div class="shares-row" @click.stop="openPicker('total')">
              <span class="config-label">总份额</span>
              <span class="share-badge">{{ totalShares }}<span class="badge-icon">✎</span></span>
            </div>
            <div class="shares-remain">
              剩余 <strong>{{ remainingShares }}</strong>
            </div>
          </div>

          <!-- 添加玩家表单 -->
          <div class="player-form">
            <div class="form-row">
              <div class="color-select-wrapper" @click.stop>
                <div
                  class="color-select-dot"
                  :style="{ background: newPlayerColor }"
                  @click="colorSelectOpen = !colorSelectOpen"
                />
                <div v-if="colorSelectOpen" class="color-select-dropdown">
                  <div
                    v-for="color in presetColors"
                    :key="color"
                    class="color-option"
                    :class="{ active: newPlayerColor === color }"
                    :style="{ background: color }"
                    @click="newPlayerColor = color; colorSelectOpen = false"
                  />
                </div>
              </div>
              <input
                v-model="newPlayerName"
                class="player-input"
                placeholder="输入玩家名称"
                maxlength="12"
                @keyup.enter="addPlayer"
              />
            </div>
            <button class="btn-add" @click="addPlayer" :disabled="!canAdd">
              ＋ 添加玩家 {{ players.length }}/10
            </button>
          </div>

          <!-- 玩家列表 -->
          <div class="player-list" v-if="players.length > 0">
            <div
              v-for="(player, index) in players"
              :key="index"
              class="player-item"
            >
              <div class="color-tag-wrapper">
                <span
                  class="player-color-tag"
                  :style="{ background: player.color }"
                  @click.stop="editingColorIndex = editingColorIndex === index ? -1 : index"
                />
                <div v-if="editingColorIndex === index" class="color-dropdown" @click.stop>
                  <div
                    v-for="c in presetColors"
                    :key="c"
                    class="color-option"
                    :class="{ active: player.color === c }"
                    :style="{ background: c }"
                    @click="changePlayerColor(index, c)"
                  />
                </div>
              </div>
              <span class="player-name-text">{{ player.name }}</span>
              <span
                class="share-badge share-badge-sm"
                @click.stop="openPicker('share', index)"
              >×{{ player.share }}<span class="badge-icon">✎</span></span>
              <button class="btn-remove" @click="removePlayer(index)">✕</button>
            </div>
          </div>
          <div v-else class="empty-hint">
            还没有玩家，添加至少 2 位开始游戏
          </div>
        </div>
      </div>
    </Transition>

    <!-- 浮动滚轮选择器 -->
    <Transition name="picker-fade">
      <div v-if="pickerOpen" class="picker-overlay" @click.self="closePicker">
        <div class="picker-popup" :style="pickerStyle" @click.stop>
          <div class="picker-popup-title">{{ pickerTitle }}</div>
          <div class="picker-body">
            <div class="picker-mask-top" />
            <div class="picker-mask-bottom" />
            <div
              class="picker-track"
              @mousedown.prevent="startPickerDrag"
              @touchstart.prevent="startPickerDragTouch"
              :style="{ transform: `translateY(${pickerOffset}px)` }"
            >
              <div
                v-for="n in pickerMax"
                :key="n"
                class="picker-item"
                :class="{ active: n === pickerValue }"
              >{{ n }}</div>
            </div>
            <div class="picker-highlight" />
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue';

interface Player {
  name: string;
  color: string;
  share: number;
}

const ITEM_H = 32;

const presetColors = [
  '#e53935', '#ff9800', '#fdd835', '#43a047',
  '#1e88e5', '#8e24aa', '#ec407a', '#00acc1',
  '#6d4c41', '#546e7a', '#7e57c2', '#26a69a',
];

const players = ref<Player[]>([]);
const totalShares = ref(10);
const newPlayerName = ref('');
const newPlayerColor = ref(presetColors[0]);
const editingColorIndex = ref(-1);
const settingsOpen = ref(false);
const colorSelectOpen = ref(false);

const canvasSize = 380;
const wheelCanvas = ref<HTMLCanvasElement | null>(null);
const rotation = ref(0);
const spinning = ref(false);
const winner = ref<Player | null>(null);

const usedShares = computed(() => players.value.reduce((s, p) => s + p.share, 0));
const remainingShares = computed(() => totalShares.value - usedShares.value);

const canAdd = computed(() => {
  return newPlayerName.value.trim().length > 0 && remainingShares.value > 0 && players.value.length < 10;
});

const canSpin = computed(() => {
  return !spinning.value && players.value.length >= 2 && remainingShares.value === 0;
});

// ---- 浮动滚轮选择器 ----

const pickerOpen = ref(false);
const pickerType = ref<'total' | 'share'>('total');
const pickerIndex = ref(0);
const pickerMax = ref(100);
const pickerValue = ref(10);
const pickerTop = ref(0);
const pickerLeft = ref(0);

const pickerOffset = computed(() => -(pickerValue.value - 1) * ITEM_H);

const pickerTitle = computed(() =>
  pickerType.value === 'total' ? '总份额' : `${players.value[pickerIndex.value]?.name} 的份额`
);

const pickerStyle = computed(() => ({
  top: pickerTop.value + 'px',
  left: pickerLeft.value + 'px',
}));

function openPicker(type: 'total' | 'share', index = 0) {
  pickerType.value = type;
  pickerIndex.value = index;

  if (type === 'total') {
    pickerMax.value = 100;
    pickerValue.value = totalShares.value;
    // 定位到总份额那一行
    const el = document.querySelector('.shares-row');
    if (el) {
      const rect = el.getBoundingClientRect();
      pickerTop.value = rect.bottom + 8;
      pickerLeft.value = rect.left;
    }
  } else {
    pickerMax.value = players.value[index].share + remainingShares.value;
    pickerValue.value = players.value[index].share;
    // 定位到对应玩家的 share-badge
    const badges = document.querySelectorAll('.share-badge-sm');
    const el = badges[index] as HTMLElement;
    if (el) {
      const rect = el.getBoundingClientRect();
      pickerTop.value = rect.bottom + 6;
      pickerLeft.value = rect.left - 20;
    }
  }

  pickerOpen.value = true;
}

function closePicker() {
  pickerOpen.value = false;
}

let dragStartY = 0;
let dragStartOffset = 0;

function startPickerDrag(e: MouseEvent) {
  dragStartY = e.clientY;
  dragStartOffset = pickerOffset.value;
  document.addEventListener('mousemove', onPickerDrag);
  document.addEventListener('mouseup', stopPickerDrag);
}

function startPickerDragTouch(e: TouchEvent) {
  dragStartY = e.touches[0].clientY;
  dragStartOffset = pickerOffset.value;
  document.addEventListener('touchmove', onPickerDragTouch, { passive: false });
  document.addEventListener('touchend', stopPickerDrag);
}

function onPickerDrag(e: MouseEvent) {
  applyPickerDrag(e.clientY);
}

function onPickerDragTouch(e: TouchEvent) {
  e.preventDefault();
  applyPickerDrag(e.touches[0].clientY);
}

function applyPickerDrag(clientY: number) {
  const delta = clientY - dragStartY;
  const newOffset = dragStartOffset + delta;
  const minOffset = -(pickerMax.value - 1) * ITEM_H;
  const clamped = Math.max(minOffset, Math.min(0, newOffset));
  pickerValue.value = Math.round(-clamped / ITEM_H) + 1;

  if (pickerType.value === 'total') {
    totalShares.value = Math.max(2, Math.min(100, pickerValue.value));
  } else {
    players.value[pickerIndex.value].share = Math.max(1, Math.min(pickerMax.value, pickerValue.value));
  }
  nextTick(drawWheel);
}

function stopPickerDrag() {
  document.removeEventListener('mousemove', onPickerDrag);
  document.removeEventListener('mouseup', stopPickerDrag);
  document.removeEventListener('touchmove', onPickerDragTouch);
  document.removeEventListener('touchend', stopPickerDrag);
}

// ---- 转盘绘制 ----

function drawWheel() {
  const canvas = wheelCanvas.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const cx = canvasSize / 2;
  const cy = canvasSize / 2;
  const radius = canvasSize / 2 - 4;

  ctx.clearRect(0, 0, canvasSize, canvasSize);

  if (players.value.length === 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#2a2a2a';
    ctx.fill();
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#888';
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('等待添加玩家', cx, cy);
    return;
  }

  const total = totalShares.value;
  let currentAngle = -Math.PI / 2;

  for (let i = 0; i < players.value.length; i++) {
    const player = players.value[i];
    const sliceAngle = (2 * Math.PI * player.share) / total;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sliceAngle;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = player.color;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (player.share >= total * 0.06) {
      const midAngle = startAngle + sliceAngle / 2;
      const textRadius = radius * 0.62;
      const tx = cx + Math.cos(midAngle) * textRadius;
      const ty = cy + Math.sin(midAngle) * textRadius;

      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(midAngle + Math.PI / 2);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 3;

      const name = player.name;
      if (name.length > 5) ctx.font = 'bold 12px sans-serif';
      ctx.fillText(name, 0, 0);
      ctx.restore();
    }

    currentAngle = endAngle;
  }

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 4;
  ctx.stroke();
}

// ---- 玩家操作 ----

function addPlayer() {
  if (!canAdd.value) return;

  const name = newPlayerName.value.trim();

  const usedColors = new Set(players.value.map(p => p.color));
  let color = newPlayerColor.value;
  if (usedColors.has(color)) {
    const available = presetColors.find(c => !usedColors.has(c));
    if (available) color = available;
  }

  const share = Math.min(1, remainingShares.value);
  players.value.push({ name, color, share });
  newPlayerName.value = '';

  const nextColor = presetColors.find(c => !players.value.some(p => p.color === c));
  if (nextColor) newPlayerColor.value = nextColor;

  nextTick(drawWheel);
}

function removePlayer(index: number) {
  players.value.splice(index, 1);
  editingColorIndex.value = -1;
  nextTick(drawWheel);
}

function changePlayerColor(index: number, color: string) {
  players.value[index].color = color;
  editingColorIndex.value = -1;
  nextTick(drawWheel);
}

function closeAll() {
  editingColorIndex.value = -1;
  colorSelectOpen.value = false;
  closePicker();
}

// ---- 转盘动画 ----

function spin() {
  if (!canSpin.value) return;

  spinning.value = true;
  winner.value = null;

  const total = totalShares.value;

  const rand = Math.random() * total;
  let cumulative = 0;
  let winnerIndex = 0;
  for (let i = 0; i < players.value.length; i++) {
    cumulative += players.value[i].share;
    if (rand < cumulative) {
      winnerIndex = i;
      break;
    }
  }

  let angleBefore = 0;
  for (let i = 0; i < winnerIndex; i++) {
    angleBefore += players.value[i].share;
  }
  const winnerCenter = (angleBefore + players.value[winnerIndex].share / 2) / total * 360;
  const targetBase = 360 - winnerCenter;

  const maxJitter = (players.value[winnerIndex].share / total) * 360 * 0.35;
  const jitter = (Math.random() - 0.5) * 2 * maxJitter;

  const extraTurns = (5 + Math.floor(Math.random() * 4)) * 360;
  const finalAngle = rotation.value + extraTurns + ((targetBase + jitter - (rotation.value % 360)) + 360) % 360;

  const startAngle = rotation.value;
  const totalDelta = finalAngle - startAngle;
  const duration = 3000;
  const startTime = performance.now();

  function easeOutCubic(t: number) {
    return 1 - Math.pow(1 - t, 3);
  }

  function animate(now: number) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeOutCubic(progress);

    rotation.value = startAngle + totalDelta * eased;

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      rotation.value = finalAngle;
      spinning.value = false;
      winner.value = players.value[winnerIndex];
    }
  }

  requestAnimationFrame(animate);
}

// ---- 监听 ----

watch(players, () => {
  nextTick(drawWheel);
}, { deep: true });

watch(totalShares, (newVal, oldVal) => {
  if (newVal < oldVal) {
    let used = 0;
    for (let i = 0; i < players.value.length; i++) {
      if (used + players.value[i].share > newVal) {
        players.value[i].share = Math.max(1, newVal - used);
      }
      used += players.value[i].share;
    }
    while (usedShares.value > newVal && players.value.length > 0) {
      players.value.pop();
    }
  }
  nextTick(drawWheel);
});

onMounted(() => {
  drawWheel();
});
</script>

<style scoped>
.wheel-spinner-page {
  max-width: 900px;
  margin: 0 auto;
  padding: 2rem 1rem;
}

.game-layout {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  align-items: center;
}

/* 设置按钮 */
.btn-settings {
  padding: 0.55rem 1.5rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-settings:hover {
  border-color: var(--accent);
  color: var(--accent);
}

/* 弹窗 */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 1rem;
}

.modal-box {
  width: 360px;
  max-width: 100%;
  max-height: 80vh;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 1.25rem;
  overflow-y: auto;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.modal-title {
  font-size: 1rem;
  color: var(--text-primary);
}

.modal-close {
  background: none;
  border: none;
  color: var(--text-secondary);
  font-size: 1.1rem;
  cursor: pointer;
  padding: 0.2rem 0.4rem;
  border-radius: 4px;
  transition: all 0.15s;
}

.modal-close:hover {
  color: var(--text-primary);
  background: var(--bg-tertiary);
}

.modal-fade-enter-active { transition: opacity 0.2s; }
.modal-fade-leave-active { transition: opacity 0.15s; }
.modal-fade-enter-from, .modal-fade-leave-to { opacity: 0; }

/* 份额配置 */
.shares-config {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--border);
}

.shares-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  padding: 0.2rem 0;
}

.config-label {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.shares-remain {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.shares-remain strong {
  color: var(--accent);
  font-family: var(--font-mono);
}

/* 份额徽章 */
.share-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0.15rem 0.55rem;
  border-radius: 6px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
  font-size: 0.9rem;
  font-weight: 600;
  font-family: var(--font-mono);
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.15s;
  user-select: none;
}

.share-badge:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.share-badge-sm {
  font-size: 0.8rem;
  padding: 0.1rem 0.4rem;
}

.badge-icon {
  font-size: 0.65rem;
  opacity: 0.4;
  transition: opacity 0.15s;
}

.share-badge:hover .badge-icon {
  opacity: 0.8;
}

/* 添加表单 */
.player-form {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  margin-bottom: 1rem;
}

.form-row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.color-select-wrapper {
  position: relative;
  flex-shrink: 0;
}

.color-select-dot {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  cursor: pointer;
  border: 2px solid var(--border);
  transition: all 0.15s;
}

.color-select-dot:hover {
  border-color: var(--accent);
  transform: scale(1.1);
}

.color-select-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  padding: 6px;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  z-index: 20;
}

.player-input {
  flex: 1;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-tertiary);
  color: var(--text-primary);
  font-size: 0.9rem;
  outline: none;
  box-sizing: border-box;
}

.player-input:focus {
  border-color: var(--accent);
}

.btn-add {
  width: 100%;
  padding: 0.5rem;
  border: 1px dashed var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--accent);
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-add:hover:not(:disabled) {
  background: rgba(88, 166, 255, 0.1);
  border-color: var(--accent);
}

.btn-add:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* 玩家列表 */
.player-list {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  max-height: 300px;
  overflow-y: auto;
}

.player-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.6rem;
  background: var(--bg-tertiary);
  border-radius: 6px;
}

.color-tag-wrapper {
  position: relative;
  flex-shrink: 0;
}

.player-color-tag {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  display: block;
  cursor: pointer;
  transition: transform 0.15s;
}

.player-color-tag:hover {
  transform: scale(1.3);
}

.color-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%);
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  padding: 6px;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  z-index: 20;
}

.color-option {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  cursor: pointer;
  border: 2px solid transparent;
  transition: all 0.15s;
}

.color-option:hover {
  transform: scale(1.2);
}

.color-option.active {
  border-color: #fff;
  box-shadow: 0 0 0 2px var(--accent);
}

.player-name-text {
  flex: 1;
  font-size: 0.85rem;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.btn-remove {
  background: none;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 0.85rem;
  padding: 0.15rem 0.3rem;
  border-radius: 4px;
  transition: all 0.15s;
}

.btn-remove:hover {
  color: #e53935;
  background: rgba(229, 57, 53, 0.1);
}

.empty-hint {
  font-size: 0.8rem;
  color: var(--text-secondary);
  text-align: center;
  padding: 1rem 0;
}

/* ---- 浮动滚轮 ---- */
.picker-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
}

.picker-popup {
  position: fixed;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 10px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  padding: 0.5rem 0.75rem 0.6rem;
  z-index: 51;
  min-width: 80px;
}

.picker-popup-title {
  font-size: 0.7rem;
  color: var(--text-secondary);
  text-align: center;
  margin-bottom: 0.35rem;
}

.picker-body {
  position: relative;
  height: 96px;
  overflow: hidden;
  border-radius: 6px;
  background: var(--bg-tertiary);
  cursor: ns-resize;
  user-select: none;
  touch-action: none;
}

.picker-track {
  position: absolute;
  left: 0;
  right: 0;
  top: 32px;
  transition: transform 0.06s ease-out;
}

.picker-item {
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  font-family: var(--font-mono);
  color: var(--text-secondary);
  opacity: 0.3;
}

.picker-item.active {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--accent);
  opacity: 1;
}

.picker-highlight {
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: 32px;
  transform: translateY(-50%);
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  pointer-events: none;
}

.picker-mask-top {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 32px;
  background: linear-gradient(to bottom, var(--bg-tertiary), transparent);
  pointer-events: none;
  z-index: 2;
}

.picker-mask-bottom {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 32px;
  background: linear-gradient(to top, var(--bg-tertiary), transparent);
  pointer-events: none;
  z-index: 2;
}

.picker-fade-enter-active { transition: opacity 0.15s; }
.picker-fade-leave-active { transition: opacity 0.1s; }
.picker-fade-enter-from, .picker-fade-leave-to { opacity: 0; }

/* 转盘区域 */
.wheel-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
}

.wheel-container {
  position: relative;
  width: 380px;
  height: 380px;
}

.pointer {
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 2.2rem;
  color: #ffd700;
  z-index: 10;
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));
  line-height: 1;
}

.wheel-canvas {
  display: block;
  border-radius: 50%;
  box-shadow:
    0 0 0 4px rgba(255, 255, 255, 0.08),
    0 8px 32px rgba(0, 0, 0, 0.4);
  transition: none;
}

.center-circle {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: var(--bg-secondary);
  border: 3px solid rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--text-primary);
  z-index: 5;
  transition: all 0.2s;
  user-select: none;
}

.center-circle:hover:not(.disabled) {
  border-color: #ffd700;
  color: #ffd700;
  box-shadow: 0 0 16px rgba(255, 215, 0, 0.3);
}

.center-circle.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.spinning-text {
  animation: pulse-text 0.8s ease-in-out infinite;
}

@keyframes pulse-text {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 1; }
}

.winner-banner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 2rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 12px;
  animation: pop-in 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

@keyframes pop-in {
  from { opacity: 0; transform: scale(0.8) translateY(10px); }
  to   { opacity: 1; transform: scale(1) translateY(0); }
}

.winner-icon { font-size: 1.5rem; }
.winner-label { font-size: 0.85rem; color: var(--text-secondary); }
.winner-name { font-size: 1.4rem; font-weight: 700; }

.pop-enter-active { transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
.pop-leave-active { transition: all 0.2s ease-in; }
.pop-enter-from { opacity: 0; transform: scale(0.8) translateY(10px); }
.pop-leave-to { opacity: 0; transform: scale(0.9); }

@media (max-width: 700px) {
  .wheel-container {
    width: 320px;
    height: 320px;
  }

  .wheel-canvas {
    width: 320px;
    height: 320px;
  }

  .modal-box {
    width: 100%;
  }
}
</style>
