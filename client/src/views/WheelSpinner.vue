<template>
  <div class="wheel-spinner-page" @click="closeAll">
    <div class="game-layout">
      <!-- 转盘区域 -->
      <div class="wheel-area">
        <div class="wheel-title" @click="startEditTitle">
          <span v-if="!titleEditing" class="wheel-title-text">{{ wheelTitle }}</span>
          <input
            v-else
            ref="titleInputRef"
            class="wheel-title-input"
            v-model="wheelTitle"
            maxlength="20"
            @blur="titleEditing = false"
            @keyup.enter="titleEditing = false"
          />
        </div>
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
            <span v-if="!spinning">{{ canSpin ? 'GO' : '未就绪' }}</span>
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
        ⚙ 玩家编辑器
      </button>
    </div>

    <!-- 玩家设置弹窗 -->
    <Transition name="modal-fade">
      <div v-if="settingsOpen" class="modal-overlay" @click.self="settingsOpen = false">
        <div class="modal-box" @click.stop>
          <div class="modal-header">
            <span class="modal-title">玩家设置</span>
            <span class="modal-subtitle">{{ players.length }}/10 · 剩余 {{ remainingShares }}</span>
            <button class="modal-close" @click="settingsOpen = false">✕</button>
          </div>

          <!-- 总份额 & 分裂 -->
          <div class="stepper-row">
            <span class="stepper-label">总份额</span>
            <div class="stepper">
              <button class="stepper-btn" @mousedown.prevent="startRepeat(decTotalShares)" @mouseup="clearRepeat" @mouseleave="clearRepeat" @touchstart.prevent="startRepeat(decTotalShares)" @touchend="clearRepeat" :disabled="totalShares <= 2 || usedShares >= totalShares">−</button>
              <span class="stepper-value">{{ totalShares }}</span>
              <button class="stepper-btn" @mousedown.prevent="startRepeat(incTotalShares)" @mouseup="clearRepeat" @mouseleave="clearRepeat" @touchstart.prevent="startRepeat(incTotalShares)" @touchend="clearRepeat" :disabled="totalShares >= 50">+</button>
            </div>
            <label class="toggle-label">
              <span class="toggle-text">分裂</span>
              <span class="toggle-switch" :class="{ on: splitMode }" @click="splitMode = !splitMode">
                <span class="toggle-knob" />
              </span>
            </label>
          </div>

          <!-- 添加玩家 -->
          <div class="section-add" v-if="players.length < 10">
            <div class="section-label">添加玩家</div>
            <div class="add-player-row">
              <div class="color-tag-wrapper" @click.stop>
                <span
                  class="player-color-tag"
                  :style="{ background: newPlayerColor }"
                  @click="openColorDropdown"
                />
                <div v-if="colorSelectOpen" class="color-dropdown" :style="colorDropdownStyle" @click.stop>
                  <div
                    v-for="c in presetColors"
                    :key="c"
                    class="color-option"
                    :class="{ active: newPlayerColor === c }"
                    :style="{ background: c }"
                    @click="newPlayerColor = c; colorSelectOpen = false"
                  />
                </div>
              </div>
              <input
                v-model="newPlayerName"
                class="player-input"
                placeholder="输入名称"
                maxlength="12"
                @keyup.enter="addPlayer"
              />
              <button class="btn-add" @click="addPlayer" :disabled="!canAdd">+</button>
            </div>
          </div>

          <!-- 玩家列表 -->
          <div class="section-players" v-if="players.length > 0">
            <div class="section-label">当前玩家</div>
            <div class="player-list">
              <div
                v-for="(player, index) in players"
                :key="index"
                class="player-item"
              >
                <div class="color-tag-wrapper" @click.stop>
                  <span
                    class="player-color-tag"
                    :style="{ background: player.color }"
                    @click.stop="openPlayerColorDropdown($event, index)"
                  />
                  <div v-if="editingColorIndex === index" class="color-dropdown" :style="playerDropdownStyle" @click.stop>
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
                <input
                  class="player-name-input"
                  v-model="player.name"
                  maxlength="12"
                  @click.stop
                />
                <div class="stepper stepper-sm">
                  <button class="stepper-btn" @mousedown.prevent="startRepeat(() => decShare(index))" @mouseup="clearRepeat" @mouseleave="clearRepeat" @touchstart.prevent="startRepeat(() => decShare(index))" @touchend="clearRepeat" :disabled="player.share <= 1">−</button>
                  <span class="stepper-value">{{ player.share }}</span>
                  <button class="stepper-btn" @mousedown.prevent="startRepeat(() => incShare(index))" @mouseup="clearRepeat" @mouseleave="clearRepeat" @touchstart.prevent="startRepeat(() => incShare(index))" @touchend="clearRepeat" :disabled="remainingShares <= 0">+</button>
                </div>
                <button class="btn-remove" @click="removePlayer(index)">✕</button>
              </div>
            </div>
          </div>
          <div v-else class="empty-hint">
            添加至少 2 位玩家开始游戏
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

const presetColors = [
  '#e53935', '#ff9800', '#fdd835', '#43a047',
  '#1e88e5', '#8e24aa', '#ec407a', '#00acc1',
  '#6d4c41', '#546e7a', '#7e57c2', '#26a69a',
];

const players = ref<Player[]>([
  { name: '张三', color: presetColors[0], share: 1 },
  { name: '李四', color: presetColors[1], share: 1 },
]);
const totalShares = ref(2);
const newPlayerName = ref('');
const newPlayerColor = ref(presetColors[0]);
const editingColorIndex = ref(-1);
const settingsOpen = ref(false);
const colorSelectOpen = ref(false);
const splitMode = ref(false);
const wheelTitle = ref('超级大转盘');
const titleEditing = ref(false);
const titleInputRef = ref<HTMLInputElement | null>(null);

function startEditTitle() {
  titleEditing.value = true;
  nextTick(() => titleInputRef.value?.focus());
}
const colorDropdownStyle = ref<Record<string, string>>({});
const playerDropdownStyle = ref<Record<string, string>>({});

const canvasSize = 380;
const wheelCanvas = ref<HTMLCanvasElement | null>(null);
const rotation = ref(0);
const spinning = ref(false);
const winner = ref<Player | null>(null);

const usedShares = computed(() => players.value.reduce((s, p) => s + p.share, 0));
const remainingShares = computed(() => totalShares.value - usedShares.value);

const canAdd = computed(() => {
  return newPlayerName.value.trim().length > 0 && players.value.length < 10;
});

const canSpin = computed(() => {
  return !spinning.value && players.value.length >= 2 && remainingShares.value === 0;
});

// ---- Stepper 操作 ----

function incTotalShares() { if (totalShares.value < 50) totalShares.value++; }
function decTotalShares() { if (totalShares.value > 2 && usedShares.value < totalShares.value) totalShares.value--; }
function incShare(i: number) { if (remainingShares.value > 0) players.value[i].share++; }
function decShare(i: number) { if (players.value[i].share > 1) players.value[i].share--; }

// 长按连续触发
let repeatTimer: ReturnType<typeof setInterval> | null = null;
let repeatDelayTimer: ReturnType<typeof setTimeout> | null = null;

function startRepeat(fn: () => void) {
  fn();
  clearRepeat();
  repeatDelayTimer = setTimeout(() => {
    repeatTimer = setInterval(fn, 100);
  }, 400);
}

function clearRepeat() {
  if (repeatDelayTimer) { clearTimeout(repeatDelayTimer); repeatDelayTimer = null; }
  if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; }
}

function openColorDropdown(e: Event) {
  const el = e.currentTarget as HTMLElement;
  const rect = el.getBoundingClientRect();
  colorDropdownStyle.value = {
    position: 'fixed',
    top: rect.bottom + 6 + 'px',
    left: Math.max(8, rect.left - 20) + 'px',
    transform: 'none',
  };
  colorSelectOpen.value = !colorSelectOpen.value;
}

function openPlayerColorDropdown(e: Event, index: number) {
  if (editingColorIndex.value === index) {
    editingColorIndex.value = -1;
    return;
  }
  const el = e.currentTarget as HTMLElement;
  const rect = el.getBoundingClientRect();
  playerDropdownStyle.value = {
    position: 'fixed',
    top: rect.bottom + 6 + 'px',
    left: Math.max(8, rect.left - 20) + 'px',
    transform: 'none',
  };
  editingColorIndex.value = index;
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

  if (!splitMode.value) {
    // 正常模式：每个玩家一个完整扇形，无中间线条
    let currentAngle = -Math.PI / 2;
    for (let i = 0; i < players.value.length; i++) {
      const player = players.value[i];
      const sliceAngle = (2 * Math.PI * player.share) / total;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, currentAngle, currentAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = player.color;
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, currentAngle, currentAngle + sliceAngle);
      ctx.closePath();
      ctx.stroke();

      if (player.share >= total * 0.06) {
        drawPlayerLabel(ctx, cx, cy, radius, currentAngle, sliceAngle, player.name);
      }
      currentAngle += sliceAngle;
    }

    // 空位
    const used = usedShares.value;
    if (used < total) {
      const emptyAngle = (2 * Math.PI * (total - used)) / total;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, currentAngle, currentAngle + emptyAngle);
      ctx.closePath();
      ctx.fillStyle = '#2a2a2a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else {
    // 分裂模式：每个份额独立扇区
    const sliceOrder = getSliceOrder();
    let currentAngle = -Math.PI / 2;
    const sliceAngle = (2 * Math.PI) / total;

    // 第一遍：填充所有扇形（微小重叠消除缝隙）
    const eps = 0.005;
    for (let s = 0; s < sliceOrder.length; s++) {
      const idx = sliceOrder[s];
      const isLast = s === sliceOrder.length - 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, currentAngle - eps, currentAngle + sliceAngle + (isLast ? 0 : eps));
      ctx.closePath();
      ctx.fillStyle = idx === -1 ? '#2a2a2a' : players.value[idx].color;
      ctx.fill();
      currentAngle += sliceAngle;
    }

    // 第二遍：只在不同玩家之间画分隔线
    currentAngle = -Math.PI / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    for (let s = 0; s < sliceOrder.length; s++) {
      const cur = sliceOrder[s];
      const next = sliceOrder[(s + 1) % sliceOrder.length];
      if (cur !== next) {
        const angle = currentAngle + sliceAngle;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
        ctx.stroke();
      }
      currentAngle += sliceAngle;
    }

    // 合并连续同色段绘制文字
    let drawAngle = -Math.PI / 2;
    let segStart = 0;
    for (let s = 1; s <= sliceOrder.length; s++) {
      if (s === sliceOrder.length || sliceOrder[s] !== sliceOrder[segStart]) {
        const segLen = s - segStart;
        const idx = sliceOrder[segStart];
        if (idx !== -1 && segLen >= total * 0.06) {
          drawPlayerLabel(ctx, cx, cy, radius, drawAngle, sliceAngle * segLen, players.value[idx].name);
        }
        drawAngle += sliceAngle * segLen;
        segStart = s;
      }
    }
  }

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 4;
  ctx.stroke();
}

// ---- 辅助函数 ----

/** 获取转盘上每个份额位置对应的玩家索引，-1 表示空位 */
function getSliceOrder(): number[] {
  const n = players.value.length;
  const total = totalShares.value;
  const used = usedShares.value;

  if (!splitMode.value || n === 0) {
    // 正常模式：按顺序排列，剩余为空位
    const order: number[] = [];
    for (let i = 0; i < n; i++) {
      for (let s = 0; s < players.value[i].share; s++) {
        order.push(i);
      }
    }
    while (order.length < total) order.push(-1);
    return order;
  }

  // 分裂模式：round-robin 交替排列，空位均匀插入
  const order: number[] = [];
  const remaining = players.value.map(p => p.share);
  let emptyLeft = total - used;

  for (let t = 0; t < total; t++) {
    // 还有空位时，按比例插入
    if (emptyLeft > 0) {
      const slotsLeft = total - t;
      if (Math.random() < emptyLeft / slotsLeft) {
        order.push(-1);
        emptyLeft--;
        continue;
      }
    }
    // 选剩余份额最多的玩家
    let best = -1;
    let bestRemain = -1;
    for (let i = 0; i < n; i++) {
      if (remaining[i] > bestRemain) {
        bestRemain = remaining[i];
        best = i;
      }
    }
    if (best === -1) {
      order.push(-1);
    } else {
      order.push(best);
      remaining[best]--;
    }
  }

  return order;
}

/** 在扇区上绘制玩家名称 */
function drawPlayerLabel(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, startAngle: number, sliceAngle: number, name: string) {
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

  if (name.length > 5) ctx.font = 'bold 12px sans-serif';
  ctx.fillText(name, 0, 0);
  ctx.restore();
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

  // 剩余份额不足时自动 +1
  if (remainingShares.value <= 0) {
    totalShares.value++;
  }

  players.value.push({ name, color, share: 1 });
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
}

// ---- 转盘动画 ----

function spin() {
  if (!canSpin.value) return;

  spinning.value = true;
  winner.value = null;

  const total = totalShares.value;
  const sliceOrder = getSliceOrder();

  // 随机选一个非空的份额位置
  const filled = sliceOrder.map((idx, pos) => ({ idx, pos })).filter(s => s.idx !== -1);
  const pick = filled[Math.floor(Math.random() * filled.length)];
  const winnerIndex = pick.idx;
  const sliceAngle = 360 / total;

  // 计算该份额的中心角度
  const sliceCenter = (pick.pos + 0.5) * sliceAngle;
  const targetBase = 360 - sliceCenter;

  const maxJitter = sliceAngle * 0.35;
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

watch(splitMode, () => {
  nextTick(drawWheel);
});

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
  align-items: flex-end;
  justify-content: center;
  z-index: 100;
}

.modal-box {
  width: 400px;
  max-width: 100%;
  max-height: 85vh;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 16px 16px 0 0;
  padding: 1.25rem;
  overflow-y: auto;
  animation: sheet-up 0.25s ease-out;
}

@keyframes sheet-up {
  from { transform: translateY(100%); }
  to   { transform: translateY(0); }
}

.modal-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.modal-title {
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
}

.modal-subtitle {
  font-size: 0.75rem;
  color: var(--text-secondary);
  font-family: var(--font-mono);
}

.modal-close {
  margin-left: auto;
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

/* Stepper */
.stepper-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 0;
  margin-bottom: 0.75rem;
  border-bottom: 1px solid var(--border);
}

.stepper-label {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.toggle-label {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-left: auto;
  cursor: pointer;
}

.toggle-text {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.toggle-switch {
  width: 36px;
  height: 20px;
  border-radius: 10px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
  position: relative;
  transition: all 0.2s;
  cursor: pointer;
}

.toggle-switch.on {
  background: var(--accent);
  border-color: var(--accent);
}

.toggle-knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #fff;
  transition: transform 0.2s;
}

.toggle-switch.on .toggle-knob {
  transform: translateX(16px);
}

.stepper {
  display: flex;
  align-items: center;
  gap: 0;
  border: 1px solid var(--border);
  border-radius: 6px;
  overflow: hidden;
}

.stepper-btn {
  width: 32px;
  height: 28px;
  border: none;
  background: var(--bg-tertiary);
  color: var(--text-primary);
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.15s;
  display: flex;
  align-items: center;
  justify-content: center;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}

.stepper-btn:hover:not(:disabled) {
  background: var(--accent);
  color: #fff;
}

.stepper-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.stepper-value {
  min-width: 36px;
  text-align: center;
  font-size: 0.85rem;
  font-weight: 600;
  font-family: var(--font-mono);
  color: var(--text-primary);
  background: var(--bg-secondary);
  border-left: 1px solid var(--border);
  border-right: 1px solid var(--border);
  line-height: 28px;
}

.stepper-sm {
  flex-shrink: 0;
}

.stepper-sm .stepper-btn {
  width: 26px;
  height: 24px;
  font-size: 0.9rem;
}

.stepper-sm .stepper-value {
  min-width: 28px;
  font-size: 0.8rem;
  line-height: 24px;
}

/* 玩家列表 */
.player-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: 0.75rem;
}

.player-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.45rem 0.5rem;
  background: var(--bg-tertiary);
  border-radius: 6px;
}

.player-item:first-child { border-radius: 6px 6px 4px 4px; }
.player-item:last-child { border-radius: 4px 4px 6px 6px; }

.color-tag-wrapper {
  position: relative;
  flex-shrink: 0;
}

.player-color-tag {
  width: 16px;
  height: 16px;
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

.player-name-input {
  flex: 1;
  min-width: 0;
  font-size: 0.85rem;
  color: var(--text-primary);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 4px;
  padding: 0.15rem 0.3rem;
  outline: none;
  transition: all 0.15s;
}

.player-name-input:focus {
  border-color: var(--accent);
  background: var(--bg-secondary);
}

.btn-remove {
  background: none;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 0.8rem;
  padding: 0.15rem 0.3rem;
  border-radius: 4px;
  transition: all 0.15s;
  flex-shrink: 0;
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

/* 分区 */
.section-add,
.section-players {
  margin-top: 0.75rem;
}

.section-label {
  font-size: 0.7rem;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 0.5rem;
}

/* 添加玩家行 */
.add-player-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.player-input {
  flex: 1;
  padding: 0.4rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-tertiary);
  color: var(--text-primary);
  font-size: 0.85rem;
  outline: none;
  box-sizing: border-box;
}

.player-input:focus {
  border-color: var(--accent);
}

.btn-add {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--accent);
  font-size: 1.1rem;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-add:hover:not(:disabled) {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.btn-add:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

/* 转盘区域 */
.wheel-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
}

.wheel-title {
  cursor: pointer;
  padding: 0.2rem 0;
}

.wheel-title-text {
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  color: var(--accent);
  text-shadow: 0 0 12px rgba(88, 166, 255, 0.3);
  font-family: var(--font-mono);
  text-transform: uppercase;
}

.wheel-title-input {
  background: transparent;
  border: none;
  border-bottom: 2px solid var(--accent);
  text-align: center;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--accent);
  outline: none;
  padding: 0.2rem 0;
  width: 10ch;
  letter-spacing: 0.2em;
  font-family: var(--font-mono);
  text-shadow: 0 0 12px rgba(88, 166, 255, 0.3);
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

/* 桌面端弹窗居中 */
@media (min-width: 701px) {
  .modal-overlay {
    align-items: center;
  }

  .modal-box {
    border-radius: 16px;
    animation: modal-pop 0.2s ease-out;
  }

  @keyframes modal-pop {
    from { opacity: 0; transform: scale(0.95); }
    to   { opacity: 1; transform: scale(1); }
  }
}

@media (max-width: 700px) {
  .wheel-container {
    width: 320px;
    height: 320px;
  }

  .wheel-canvas {
    width: 320px;
    height: 320px;
  }
}
</style>
