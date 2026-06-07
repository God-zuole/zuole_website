<template>
  <div class="scratch-card-page">
    <!-- 彩票类型选择 -->
    <div class="lottery-selector">
      <button
        v-for="type in lotteryTypes"
        :key="type.id"
        class="lottery-type-btn"
        :class="{ active: currentType === type.id }"
        @click="switchType(type.id)"
      >
        <span class="lottery-type-icon">{{ type.icon }}</span>
        <span class="lottery-type-name">{{ type.name }}</span>
      </button>
    </div>

    <div class="game-area">
      <!-- 超级弹珠 -->
      <div v-if="currentType === 'super-marble'" class="card-container">
        <div
          class="card-wrapper"
          @mousedown="onCardMouseDown"
          @mousemove="onCardMouseMove"
          @mouseup="onCardMouseUp"
          @mouseleave="onCardMouseUp"
          @touchstart.prevent="onCardTouchStart"
          @touchmove.prevent="onCardTouchMove"
          @touchend="onCardMouseUp"
        >
          <!-- 底层: 背景图 -->
          <img :src="superMarbleImg" class="card-bg" alt="超级弹珠" draggable="false" />

          <!-- 中奖号码: 2 颗弹珠 -->
          <div class="winning-symbols">
            <div
              v-for="(wb, wi) in gameData.winningBalls"
              :key="wi"
              class="winning-ball-cell"
            >
              <div class="winning-ball-content">
                <span class="winning-ball-number">{{ wb.number }}</span>
              </div>
            </div>
          </div>

          <!-- 弹珠网格 5列×4行 -->
          <div class="marble-grid-layer">
            <div class="marble-grid">
              <div
                v-for="(cell, i) in gameData.marbles"
                :key="i"
                ref="marbleCellRefs"
                class="marble-cell"
                :class="{ matched: cell.revealed && cell.isWin, 'clover-hit': cell.revealed && cell.isClover }"
              >
                <!-- 底层: 弹珠内容 -->
                <div class="marble-content" :style="{ background: cell.bgColor }">
                  <span v-if="cell.isClover" class="marble-symbol clover">🍀</span>
                  <template v-else>
                    <span class="marble-symbol">{{ cell.display }}</span>
                    <span class="marble-prize">¥{{ cell.prize }}</span>
                  </template>
                </div>
              </div>
            </div>
          </div>

          <!-- 统一刮刮涂层 -->
          <canvas ref="overlayCanvas" class="overlay-canvas" />
        </div>

        <!-- 进度条 -->
        <div class="progress-section">
          <div class="progress-item">
            <span class="progress-label">刮开进度</span>
            <div class="progress-bar">
              <div class="progress-fill" :style="{ width: scratchPercent + '%' }"></div>
            </div>
            <span class="progress-text">{{ Math.floor(scratchPercent) }}%</span>
          </div>
        </div>

        <!-- 奖金汇总 -->
        <div v-if="totalWin > 0 || gameData.revealed" class="prize-summary">
          <span class="prize-label">中奖金额</span>
          <span class="prize-amount" :class="{ jackpot: isJackpot }">
            {{ isJackpot ? '🍀 全盘中奖！' : '' }} ¥{{ totalWin.toLocaleString() }}
          </span>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="actions">
        <button @click="newCard" class="btn-primary">🔄 新的一张</button>
        <button
          v-if="!gameData.revealed"
          @click="revealAll"
          class="btn-secondary"
        >👁 全部刮开</button>
      </div>

      <!-- 中奖结果弹窗 -->
      <Transition name="fade">
        <div v-if="showResult" class="result-modal" @click.self="showResult = false">
          <div class="result-card">
            <h2>{{ resultTitle }}</h2>
            <div class="result-prize">¥{{ totalWin.toLocaleString() }}</div>
            <div class="result-detail">
              <p>中奖弹珠：<span class="num-highlight">{{ winCount }} 颗</span></p>
              <p v-if="isJackpot">四叶草 🍀 命中 → 全盘中奖！</p>
              <p>单颗奖金：<span class="num-highlight">{{ perBallPrizes.join(' / ') || '无' }} 元</span></p>
            </div>
            <button class="btn-primary" @click="showResult = false">确定</button>
          </div>
        </div>
      </Transition>

      <!-- 中奖记录 -->
      <div class="history">
        <h3>中奖记录</h3>
        <div v-if="history.length === 0" class="history-empty">还没有记录，快来试试吧！</div>
        <div v-else class="history-list">
          <div v-for="(item, i) in history" :key="i" class="history-item">
            <span class="history-icon">{{ item.won ? '🎉' : '😢' }}</span>
            <span class="history-name">
              超级弹珠
              <template v-if="item.jackpot"> · 全盘中奖</template>
              <template v-else-if="item.won"> · {{ item.balls }} 颗弹珠命中</template>
              <template v-else> · 未中奖</template>
            </span>
            <span class="history-prize">¥{{ item.prize.toLocaleString() }}</span>
            <span class="history-time">{{ item.time }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick, reactive, computed } from 'vue';
import superMarbleImg from '../../../pic/刮刮乐-超级弹珠.jpg';

// ============ 类型定义 ============
interface MarbleData {
  code: string;        // 弹珠代码: CLOVER / 数字
  number: number;      // 弹珠号码 (1-40)，CLOVER 时为 0
  display: string;     // 显示内容: 🍀 或数字
  prize: number;       // 该弹珠对应奖金
  isWin: boolean;      // 号码匹配中奖号码
  isClover: boolean;   // code === 'CLOVER' 全盘中奖
  revealed: boolean;   // 是否已刮开
  bgColor: string;     // 弹珠背景色
}

interface WinningBall {
  number: number;       // 中奖号码 (1-40)
  revealed: boolean;    // 是否已刮开
}

interface GameData {
  marbles: MarbleData[];
  winningBalls: WinningBall[];
  revealed: boolean;
}

interface HistoryItem {
  prize: number;
  balls: number;
  jackpot: boolean;
  won: boolean;
  time: string;
}

// ============ 彩票类型 ============
const lotteryTypes = [
  { id: 'super-marble', name: '超级弹珠', icon: '🔮' },
];

const currentType = ref('super-marble');

function switchType(id: string) {
  if (id === currentType.value) return;
  currentType.value = id;
  newCard();
}

// ============ 超级弹珠 ============

// 弹珠列颜色 (5列: 红/蓝/粉/绿/黄)
const columnColors = [
  'linear-gradient(135deg, #e53935, #c62828)',   // 红
  'linear-gradient(135deg, #1e88e5, #1565c0)',   // 蓝
  'linear-gradient(135deg, #ec407a, #d81b60)',   // 粉
  'linear-gradient(135deg, #43a047, #2e7d32)',   // 绿
  'linear-gradient(135deg, #fdd835, #f9a825)',   // 黄
];

// 奖金档位 (模拟后端配置)
const prizeTiers = [0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 5, 5, 10, 50, 100, 1000, 5000, 10000, 300000];

const gameData = reactive<GameData>({
  marbles: [],
  winningBalls: [],
  revealed: false,
});

const overlayCanvas = ref<HTMLCanvasElement | null>(null);
const marbleCellRefs = ref<HTMLElement[]>([]);
const winRects: { left: number; top: number; w: number; h: number }[] = [];
const marbleRects: { left: number; top: number; w: number; h: number }[] = [];
const scratchPercent = ref(0);
const isScratching = ref(false);
const showResult = ref(false);
const history = reactive<HistoryItem[]>([]);

// 中奖计算
const winCount = computed(() => gameData.marbles.filter((m) => m.revealed && m.isWin).length);
const totalWin = computed(() => {
  if (isJackpot.value) {
    return gameData.marbles.reduce((sum, m) => sum + m.prize, 0);
  }
  return gameData.marbles.filter((m) => m.revealed && m.isWin).reduce((sum, m) => sum + m.prize, 0);
});
const isJackpot = computed(() => gameData.marbles.some((m) => m.revealed && m.isClover));
const perBallPrizes = computed(() =>
  gameData.marbles.filter((m) => m.revealed && m.isWin).map((m) => m.prize)
);
const resultTitle = computed(() => {
  if (isJackpot.value) return '🎉 全盘中奖！！！';
  if (winCount.value > 0) return '🎊 恭喜中奖！';
  return '😢 未中奖';
});

// 洗牌
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 生成一局数据
function generateGame(): { marbles: MarbleData[]; winningBalls: WinningBall[] } {
  // 生成两个不重复的中奖号码 (1-40)
  let n1 = Math.floor(Math.random() * 40) + 1;
  let n2 = Math.floor(Math.random() * 40) + 1;
  while (n2 === n1) n2 = Math.floor(Math.random() * 40) + 1;
  const winningNumbers = [n1, n2];

  // 四叶草出现概率: 1/300000
  const hasClover = Math.random() < 1 / 300000;

  // 生成 20 颗弹珠的号码池
  const allNums = Array.from({ length: 40 }, (_, i) => i + 1);
  const shuffledNums = shuffle(allNums);
  // 有四叶草时取 19 个数字，否则取 20 个
  const gridNumbers = hasClover ? shuffledNums.slice(0, 19) : shuffledNums.slice(0, 20);

  // 决定四叶草放在哪个位置 (仅在有四叶草时)
  const cloverIndex = hasClover ? Math.floor(Math.random() * 20) : -1;

  const prizes = shuffle(prizeTiers);
  const marbles: MarbleData[] = [];

  for (let i = 0; i < 20; i++) {
    const col = i % 5;

    if (i === cloverIndex) {
      // 四叶草弹珠
      marbles.push({
        code: 'CLOVER',
        number: 0,
        display: '🍀',
        prize: prizes[i],
        isWin: false,
        isClover: true,
        revealed: false,
        bgColor: columnColors[col],
      });
    } else {
      // 数字弹珠
      const numIdx = hasClover ? (i < cloverIndex ? i : i - 1) : i;
      const num = gridNumbers[numIdx];
      marbles.push({
        code: `B${num}`,
        number: num,
        display: String(num).padStart(2, '0'),
        prize: prizes[i],
        isWin: winningNumbers.includes(num),
        isClover: false,
        revealed: false,
        bgColor: columnColors[col],
      });
    }
  }

  const winningBalls: WinningBall[] = winningNumbers.map(n => ({
    number: n,
    revealed: false,
  }));

  return { marbles, winningBalls };
}

// 测量弹珠位置并初始化 overlay
function initOverlay() {
  nextTick(() => {
    const card = overlayCanvas.value?.parentElement;
    if (!card) return;
    const cardW = card.clientWidth;
    const cardH = card.clientHeight;
    const cardRect = card.getBoundingClientRect();

    // 中奖号码弹珠位置 (基于 CSS 百分比 + cqi 固定计算)
    // .winning-symbols: top:26.6%, left:50%, translateX(-50%)
    // .winning-ball-cell: 12cqi, gap: 6cqi (1cqi = cardW / 100)
    const cqi = cardW / 100;
    const ballSize = 12 * cqi;
    const ballGap = 6 * cqi;
    const containerW = ballSize * 2 + ballGap;
    const containerLeft = (cardW - containerW) / 2;
    const containerTop = cardH * 0.266;

    winRects.length = 0;
    winRects.push(
      { left: containerLeft, top: containerTop, w: ballSize, h: ballSize },
      { left: containerLeft + ballSize + ballGap, top: containerTop, w: ballSize, h: ballSize }
    );

    // 测量网格弹珠位置
    marbleRects.length = 0;
    marbleCellRefs.value.forEach(el => {
      const r = el.getBoundingClientRect();
      marbleRects.push({ left: r.left - cardRect.left, top: r.top - cardRect.top, w: r.width, h: r.height });
    });

    // 初始化 overlay canvas
    const canvas = overlayCanvas.value;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = cardW * dpr;
    canvas.height = cardH * dpr;
    canvas.style.width = cardW + 'px';
    canvas.style.height = cardH + 'px';

    drawOverlay();
  });
}

// 绘制所有涂层
function drawOverlay() {
  const canvas = overlayCanvas.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 中奖号码弹珠涂层 (金色)
  ctx.fillStyle = '#c8a84e';
  winRects.forEach(r => {
    ctx.beginPath();
    ctx.arc((r.left + r.w / 2) * dpr, (r.top + r.h / 2) * dpr, (r.w / 2) * dpr, 0, Math.PI * 2);
    ctx.fill();
  });

  // 网格弹珠涂层 (透明)
  ctx.fillStyle = 'transparent';
  marbleRects.forEach(r => {
    ctx.beginPath();
    ctx.arc((r.left + r.w / 2) * dpr, (r.top + r.h / 2) * dpr, (r.w / 2) * dpr, 0, Math.PI * 2);
    ctx.fill();
  });
}

// 计算单颗弹珠的刮开比例 (基于 overlay canvas 的指定区域)
function calcRectPercent(rect: { left: number; top: number; w: number; h: number }): number {
  const canvas = overlayCanvas.value;
  if (!canvas) return 0;
  const ctx = canvas.getContext('2d');
  if (!ctx) return 0;
  const dpr = window.devicePixelRatio || 1;

  const sx = Math.round(rect.left * dpr);
  const sy = Math.round(rect.top * dpr);
  const sw = Math.round(rect.w * dpr);
  const sh = Math.round(rect.h * dpr);
  if (sw <= 0 || sh <= 0) return 0;

  const data = ctx.getImageData(sx, sy, sw, sh).data;
  let transparent = 0;
  const total = data.length / 4;

  for (let j = 3; j < data.length; j += 4) {
    if (data[j] < 128) transparent++;
  }

  return total > 0 ? (transparent / total) * 100 : 0;
}

// 刮擦 overlay 指定坐标
function scratchOverlay(clientX: number, clientY: number) {
  const canvas = overlayCanvas.value;
  if (!canvas || gameData.revealed) return;

  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const cx = (clientX - rect.left) * dpr;
  const cy = (clientY - rect.top) * dpr;
  const brushRadius = 16 * dpr;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx, cy, brushRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

// 统一刮擦: 刮涂层 + 检测自动揭示
function scratchAtPoint(clientX: number, clientY: number) {
  const canvas = overlayCanvas.value;
  if (!canvas || gameData.revealed) return;

  const cardRect = canvas.parentElement!.getBoundingClientRect();
  const px = clientX - cardRect.left;
  const py = clientY - cardRect.top;

  // 刮涂层
  scratchOverlay(clientX, clientY);

  // 检测中奖号码弹珠
  for (let i = 0; i < winRects.length; i++) {
    const r = winRects[i];
    if (px >= r.left && px <= r.left + r.w && py >= r.top && py <= r.top + r.h) {
      const pct = calcRectPercent(r);
      if (pct > 80 && !gameData.winningBalls[i].revealed) {
        gameData.winningBalls[i].revealed = true;
      }
      return;
    }
  }

  // 检测网格弹珠
  for (let i = 0; i < marbleRects.length; i++) {
    const r = marbleRects[i];
    if (px >= r.left && px <= r.left + r.w && py >= r.top && py <= r.top + r.h) {
      const pct = calcRectPercent(r);
      if (pct > 80 && !gameData.marbles[i].revealed) {
        gameData.marbles[i].revealed = true;
      }
      // 更新总进度
      let revealed = 0;
      for (let j = 0; j < 20; j++) {
        if (gameData.marbles[j].revealed) revealed++;
      }
      scratchPercent.value = (revealed / 20) * 100;
      return;
    }
  }
}

// card-wrapper 级别事件
function onCardMouseDown(e: MouseEvent) {
  if (gameData.revealed) return;
  isScratching.value = true;
  scratchAtPoint(e.clientX, e.clientY);
}

function onCardMouseMove(e: MouseEvent) {
  if (!isScratching.value || gameData.revealed) return;
  scratchAtPoint(e.clientX, e.clientY);
}

function onCardMouseUp() {
  isScratching.value = false;
}

function onCardTouchStart(e: TouchEvent) {
  if (gameData.revealed) return;
  isScratching.value = true;
  const t = e.touches[0];
  scratchAtPoint(t.clientX, t.clientY);
}

function onCardTouchMove(e: TouchEvent) {
  if (!isScratching.value || gameData.revealed) return;
  const t = e.touches[0];
  scratchAtPoint(t.clientX, t.clientY);
}

// 全部刮开
function revealAll() {
  if (gameData.revealed) return;

  // 清除整个 overlay
  const canvas = overlayCanvas.value;
  if (canvas) {
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  // 标记所有为已揭示
  for (let i = 0; i < 2; i++) gameData.winningBalls[i].revealed = true;
  for (let i = 0; i < 20; i++) gameData.marbles[i].revealed = true;

  gameData.revealed = true;
  scratchPercent.value = 100;
  showResult.value = true;

  // 记录
  const won = winCount.value > 0 || isJackpot.value;
  const now = new Date();
  history.unshift({
    prize: totalWin.value,
    balls: winCount.value,
    jackpot: isJackpot.value,
    won,
    time: `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`,
  });
  if (history.length > 20) history.pop();
}

// 新的一张
function newCard() {
  showResult.value = false;
  const data = generateGame();
  gameData.marbles = data.marbles;
  gameData.winningBalls = data.winningBalls;
  gameData.revealed = false;
  scratchPercent.value = 0;
  initOverlay();
}

onMounted(() => {
  const data = generateGame();
  gameData.marbles = data.marbles;
  gameData.winningBalls = data.winningBalls;
  initOverlay();
});
</script>

<style scoped>
.scratch-card-page {
  max-width: 800px;
  margin: 0 auto;
  padding: 2rem 1rem;
}

/* 彩票类型选择 */
.lottery-selector {
  display: flex;
  justify-content: center;
  gap: 0.75rem;
  margin-bottom: 2rem;
  flex-wrap: wrap;
}

.lottery-type-btn {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1.2rem;
  border-radius: 20px;
  border: 2px solid var(--border);
  background: var(--bg-secondary);
  color: var(--text-primary);
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s;
}

.lottery-type-btn:hover {
  border-color: var(--accent);
}

.lottery-type-btn.active {
  border-color: var(--accent);
  background: rgba(88, 166, 255, 0.15);
  color: var(--accent);
}

.lottery-type-icon {
  font-size: 1.2rem;
}

.game-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
}

/* ============ 超级弹珠卡片 ============ */
.card-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.card-wrapper {
  position: relative;
  width: 340px;
  aspect-ratio: 2 / 3;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.5);
  background: #e91e8c;
  container-type: inline-size;
  cursor: crosshair;
  user-select: none;
  -webkit-user-select: none;
}

.card-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}

/* 中奖号码: 2 颗可刮擦弹珠 */
.winning-symbols {
  position: absolute;
  top: 26.6%;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 6cqi;
  z-index: 3;
}

.winning-ball-cell {
  position: relative;
  width: 12cqi;
  height: 12cqi;
}

.winning-ball-content {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: linear-gradient(135deg, #ffd700, #ff8c00);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow:
    inset 0 -3px 6px rgba(0, 0, 0, 0.25),
    inset 0 3px 6px rgba(255, 255, 255, 0.4),
    0 0 12px rgba(255, 215, 0, 0.6),
    0 2px 4px rgba(0, 0, 0, 0.3);
  position: relative;
  overflow: hidden;
}

.winning-ball-content::after {
  content: '';
  position: absolute;
  top: 12%;
  left: 20%;
  width: 30%;
  height: 22%;
  background: rgba(255, 255, 255, 0.45);
  border-radius: 50%;
  transform: rotate(-20deg);
}

.winning-ball-number {
  font-size: 6cqi;
  font-weight: 800;
  color: #fff;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
  position: relative;
  z-index: 1;
}


/* 弹珠网格 */
.marble-grid-layer {
  position: absolute;
  top: 40%;
  left: 12.5%;
  width: 65%;
  height: 40%;
  z-index: 3;
}

.marble-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  grid-template-rows: repeat(4, 1fr);
  column-gap: 3cqi;
  row-gap: 2cqi;
  width: 115%;
  height: 90%;
}

.marble-cell {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.marble-content {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
  box-shadow:
    inset 0 -3px 6px rgba(0, 0, 0, 0.25),
    inset 0 3px 6px rgba(255, 255, 255, 0.3),
    0 2px 4px rgba(0, 0, 0, 0.3);
  position: relative;
  overflow: hidden;
  transition: box-shadow 0.3s;
}

/* 高光 */
.marble-content::after {
  content: '';
  position: absolute;
  top: 12%;
  left: 20%;
  width: 30%;
  height: 22%;
  background: rgba(255, 255, 255, 0.35);
  border-radius: 50%;
  transform: rotate(-20deg);
}

.marble-symbol {
  position: relative;
  z-index: 1;
  font-size: 3.5cqi;
  font-weight: 700;
  color: #fff;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
  line-height: 1;
}

.marble-prize {
  position: relative;
  z-index: 1;
  font-size: 2cqi;
  font-weight: 600;
  color: #ffd700;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
  line-height: 1;
  margin-top: 0.5cqi;
}

.marble-symbol.clover {
  font-size: 5cqi;
  filter: drop-shadow(0 0 6px rgba(76, 175, 80, 0.8));
  transform: rotate(45deg);
}

/* 命中发光 */
.marble-cell.matched .marble-content {
  box-shadow:
    inset 0 -3px 6px rgba(0, 0, 0, 0.25),
    inset 0 3px 6px rgba(255, 255, 255, 0.3),
    0 0 14px 5px rgba(255, 215, 0, 0.8),
    0 2px 4px rgba(0, 0, 0, 0.3);
}

.marble-cell.clover-hit .marble-content {
  box-shadow:
    inset 0 -3px 6px rgba(0, 0, 0, 0.25),
    inset 0 3px 6px rgba(255, 255, 255, 0.3),
    0 0 18px 6px rgba(76, 175, 80, 0.8),
    0 2px 4px rgba(0, 0, 0, 0.3);
  animation: pulse-clover 0.8s ease-in-out infinite alternate;
}

@keyframes pulse-clover {
  from { box-shadow: inset 0 -3px 6px rgba(0,0,0,0.25), inset 0 3px 6px rgba(255,255,255,0.3), 0 0 14px 4px rgba(76,175,80,0.6), 0 2px 4px rgba(0,0,0,0.3); }
  to   { box-shadow: inset 0 -3px 6px rgba(0,0,0,0.25), inset 0 3px 6px rgba(255,255,255,0.3), 0 0 24px 8px rgba(76,175,80,0.9), 0 2px 4px rgba(0,0,0,0.3); }
}

/* 统一刮刮涂层 */
.overlay-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 10;
  pointer-events: none;
}

/* 进度条 */
.progress-section {
  width: 100%;
  max-width: 340px;
}

.progress-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.progress-label {
  font-size: 0.75rem;
  color: var(--text-secondary);
  min-width: 60px;
}

.progress-bar {
  flex: 1;
  height: 5px;
  background: var(--bg-tertiary);
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 3px;
  transition: width 0.1s;
}

.progress-text {
  font-size: 0.7rem;
  color: var(--text-secondary);
  min-width: 32px;
  text-align: right;
}

/* 奖金汇总 */
.prize-summary {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.6rem 1.5rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
}

.prize-label {
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.prize-amount {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-primary);
}

.prize-amount.jackpot {
  color: #ffd700;
  text-shadow: 0 0 10px rgba(255, 215, 0, 0.4);
}

/* 操作按钮 */
.actions {
  display: flex;
  gap: 1rem;
}

.btn-primary {
  background: var(--accent);
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 0.6rem 1.5rem;
  font-size: 0.9rem;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-primary:hover {
  background: var(--accent-hover);
}

.btn-secondary {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.6rem 1.5rem;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-secondary:hover {
  border-color: var(--accent);
  color: var(--accent);
}

/* 中奖结果弹窗 */
.result-modal {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.result-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 2rem;
  text-align: center;
  max-width: 360px;
  width: 90%;
}

.result-card h2 {
  font-size: 1.4rem;
  margin-bottom: 0.75rem;
}

.result-prize {
  font-size: 2rem;
  font-weight: 700;
  color: #ffd700;
  margin-bottom: 1rem;
}

.result-detail p {
  font-size: 0.85rem;
  color: var(--text-secondary);
  margin-bottom: 0.3rem;
}

.num-highlight {
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-weight: 600;
}

/* 中奖记录 */
.history {
  width: 100%;
  max-width: 400px;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1.25rem;
}

.history h3 {
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin-bottom: 0.75rem;
}

.history-empty {
  color: var(--text-secondary);
  font-size: 0.85rem;
  text-align: center;
  padding: 1rem 0;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-height: 200px;
  overflow-y: auto;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.6rem;
  background: var(--bg-tertiary);
  border-radius: 6px;
  font-size: 0.85rem;
}

.history-icon {
  font-size: 1.2rem;
}

.history-name {
  flex: 1;
  color: var(--text-primary);
}

.history-prize {
  font-weight: 600;
  color: #ffd700;
  font-family: var(--font-mono);
  min-width: 50px;
  text-align: right;
}

.history-time {
  font-size: 0.75rem;
  color: var(--text-secondary);
  font-family: var(--font-mono);
}

/* 弹窗动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 移动端 */
@media (max-width: 500px) {
  .scratch-card-page {
    padding: 1rem 0.5rem;
  }

  .card-wrapper {
    width: 300px;
  }
}
</style>
