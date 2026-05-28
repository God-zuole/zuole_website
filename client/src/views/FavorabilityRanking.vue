<template>
  <div class="favorability">
    <div class="game-header">
      <h1 class="title">好感度排名</h1>
      <div class="mode-switch">
        <button :class="['mode-btn', { active: mode === 'hot' }]" @click="switchMode('hot')">热门</button>
        <button :class="['mode-btn', { active: mode === 'custom' }]" @click="switchMode('custom')">自定义</button>
      </div>
    </div>

    <!-- Custom mode: add items -->
    <div v-if="mode === 'custom'" class="custom-controls">
      <div class="add-row">
        <input v-model="newName" type="text" class="input" placeholder="输入容器名称" @keyup.enter="addItem" />
        <button class="btn-add" @click="addItem" :disabled="!newName.trim()">添加</button>
      </div>
      <p class="hint">已添加 {{ items.length }} 个容器</p>
    </div>

    <!-- Game area (screenshot target) -->
    <div ref="gameArea" class="game-area">
      <div class="game-title-bar">
        <span class="game-logo">好感度排名</span>
        <span class="game-mode-tag">{{ mode === 'hot' ? '热门模式' : '自定义模式' }}</span>
      </div>

      <div v-if="items.length === 0" class="empty">暂无容器</div>

      <div class="items-grid" :style="{ 'grid-template-columns': `repeat(${columns}, 1fr)` }">
        <div v-for="(item, index) in items" :key="item.id" class="item-card">
          <!-- Container SVG -->
          <div class="container-wrap">
            <svg viewBox="0 0 80 120" class="container-svg">
              <path d="M15,20 L10,100 Q10,110 20,110 L60,110 Q70,110 70,100 L65,20 Z"
                fill="none" stroke="#30363d" stroke-width="2" />
              <clipPath :id="'clip-' + item.id">
                <path d="M15,20 L10,100 Q10,110 20,110 L60,110 Q70,110 70,100 L65,20 Z" />
              </clipPath>
              <rect x="5" :y="110 - item.score * 0.9" width="75" height="120"
                :fill="getFillColor(item.score)" :clip-path="`url(#clip-${item.id})`" opacity="0.8" />
              <text x="40" y="70" text-anchor="middle" fill="#e6edf3" font-size="18" font-weight="bold">
                {{ item.score }}
              </text>
            </svg>
          </div>
          <div class="item-name">{{ item.name }}</div>
          <div class="rank-badge" v-if="sorted && index < 3">#{{ index + 1 }}</div>
          <input type="range" min="0" max="100" v-model.number="item.score" class="slider" />
        </div>
      </div>
    </div>

    <!-- Actions -->
    <div class="actions">
      <button class="btn-sort" @click="sortByScore">按分数排序</button>
      <button class="btn-share" @click="takeScreenshot">分享截图</button>
      <button v-if="mode === 'custom' && items.length > 0" class="btn-clear" @click="clearAll">清空</button>
    </div>

    <!-- Screenshot preview modal -->
    <div v-if="screenshotUrl" class="modal-overlay" @click.self="screenshotUrl = ''">
      <div class="modal">
        <h3 class="modal-title">截图预览</h3>
        <img :src="screenshotUrl" class="screenshot-preview" />
        <div class="modal-actions">
          <a :href="screenshotUrl" download="favorability-ranking.png" class="btn-save">保存图片</a>
          <button class="btn-close" @click="screenshotUrl = ''">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import html2canvas from 'html2canvas';

interface Item {
  id: number;
  name: string;
  score: number;
}

interface HotTopic {
  id: number;
  title: string;
  columns: number;
  theme: string;
  items: { name: string }[];
}

const mode = ref<'hot' | 'custom'>('hot');
const newName = ref('');
const screenshotUrl = ref('');
const gameArea = ref<HTMLElement>();
const sorted = ref(false);
const columns = ref(5);

let nextId = 1;

// Default hot items
const defaultHotItems = [
  { name: '杯子' }, { name: '试管' }, { name: '烧杯' }, { name: '量筒' }, { name: '锥形瓶' },
  { name: '滴管' }, { name: '酒精灯' }, { name: '漏斗' }, { name: '蒸发皿' }, { name: '坩埚' },
];

const items = ref<Item[]>([]);

function initItems(names: { name: string }[]) {
  items.value = names.map(n => ({ id: nextId++, name: n.name, score: 50 }));
  sorted.value = false;
}

// Load hot topic from localStorage
function loadHotTopic(): HotTopic | null {
  try {
    const data = localStorage.getItem('favorability_hot_topic');
    return data ? JSON.parse(data) : null;
  } catch { return null; }
}

function switchMode(m: 'hot' | 'custom') {
  mode.value = m;
  sorted.value = false;
  if (m === 'hot') {
    const topic = loadHotTopic();
    if (topic) {
      columns.value = topic.columns || 5;
      initItems(topic.items);
    } else {
      columns.value = 5;
      initItems(defaultHotItems);
    }
  } else {
    columns.value = 5;
    items.value = [];
  }
}

function addItem() {
  if (!newName.value.trim()) return;
  items.value.push({ id: nextId++, name: newName.value.trim(), score: 50 });
  newName.value = '';
}

function sortByScore() {
  items.value.sort((a, b) => b.score - a.score);
  sorted.value = true;
}

function clearAll() {
  items.value = [];
  sorted.value = false;
}

function getFillColor(score: number): string {
  if (score <= 30) return '#484f58';
  if (score <= 50) return '#1f6feb';
  if (score <= 70) return '#58a6ff';
  if (score <= 90) return '#3fb950';
  return '#2ea043';
}

async function takeScreenshot() {
  if (!gameArea.value) return;
  try {
    const canvas = await html2canvas(gameArea.value, {
      backgroundColor: '#0d1117',
      scale: 2,
    });
    screenshotUrl.value = canvas.toDataURL('image/png');
  } catch {
    alert('截图失败');
  }
}

onMounted(() => {
  const topic = loadHotTopic();
  if (topic) {
    columns.value = topic.columns || 5;
    initItems(topic.items);
  } else {
    columns.value = 5;
    initItems(defaultHotItems);
  }
});
</script>

<style scoped>
.favorability {
  max-width: 900px;
  margin: 0 auto;
}

.game-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.title {
  font-size: 1.5rem;
}

.mode-switch {
  display: flex;
  gap: 0.25rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.2rem;
}

.mode-btn {
  background: transparent;
  color: var(--text-secondary);
  border: none;
  padding: 0.4rem 1rem;
  border-radius: 4px;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.2s;
}

.mode-btn.active {
  background: var(--accent);
  color: white;
}

.custom-controls {
  margin-bottom: 1.5rem;
}

.add-row {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.input {
  flex: 1;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.6rem 0.75rem;
  color: var(--text-primary);
  font-size: 0.9rem;
}

.input:focus {
  outline: none;
  border-color: var(--accent);
}

.btn-add {
  background: var(--success);
  color: white;
  border: none;
  padding: 0.6rem 1rem;
  border-radius: 6px;
  font-size: 0.85rem;
  cursor: pointer;
}

.btn-add:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.hint {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.game-area {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1.5rem;
  margin-bottom: 1rem;
}

.game-title-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--border);
}

.game-logo {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--accent);
}

.game-mode-tag {
  font-size: 0.75rem;
  color: var(--text-secondary);
  background: var(--bg-tertiary);
  padding: 0.2rem 0.6rem;
  border-radius: 10px;
}

.items-grid {
  display: grid;
  gap: 1rem;
}

.item-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  position: relative;
}

.container-wrap {
  width: 80px;
  height: 120px;
}

.container-svg {
  width: 100%;
  height: 100%;
}

.item-name {
  font-size: 0.8rem;
  color: var(--text-primary);
  text-align: center;
  font-weight: 500;
}

.rank-badge {
  position: absolute;
  top: -4px;
  right: 4px;
  background: var(--accent);
  color: white;
  font-size: 0.65rem;
  font-weight: 700;
  padding: 0.1rem 0.35rem;
  border-radius: 8px;
}

.slider {
  width: 100%;
  height: 4px;
  -webkit-appearance: none;
  appearance: none;
  background: var(--bg-tertiary);
  border-radius: 2px;
  outline: none;
}

.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 14px;
  height: 14px;
  background: var(--accent);
  border-radius: 50%;
  cursor: pointer;
}

.actions {
  display: flex;
  gap: 0.75rem;
}

.btn-sort,
.btn-share,
.btn-clear {
  padding: 0.6rem 1.25rem;
  border-radius: 6px;
  font-size: 0.9rem;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
}

.btn-sort {
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border);
}

.btn-sort:hover {
  border-color: var(--accent);
}

.btn-share {
  background: var(--success);
  color: white;
}

.btn-share:hover {
  background: var(--success-hover);
}

.btn-clear {
  background: transparent;
  color: #f85149;
  border: 1px solid #f85149;
}

.btn-clear:hover {
  background: #f85149;
  color: white;
}

.empty {
  text-align: center;
  padding: 2rem;
  color: var(--text-secondary);
}

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 1.5rem;
  max-width: 90vw;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.modal-title {
  font-size: 1.1rem;
}

.screenshot-preview {
  max-width: 100%;
  max-height: 60vh;
  border-radius: 8px;
  border: 1px solid var(--border);
}

.modal-actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
}

.btn-save {
  background: var(--success);
  color: white;
  padding: 0.5rem 1.25rem;
  border-radius: 6px;
  font-size: 0.9rem;
  text-decoration: none;
}

.btn-save:hover {
  background: var(--success-hover);
  text-decoration: none;
}

.btn-close {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border: 1px solid var(--border);
  padding: 0.5rem 1.25rem;
  border-radius: 6px;
  font-size: 0.9rem;
  cursor: pointer;
}

@media (max-width: 768px) {
  .items-grid {
    grid-template-columns: repeat(3, 1fr) !important;
  }
}

@media (max-width: 480px) {
  .items-grid {
    grid-template-columns: repeat(2, 1fr) !important;
  }
}
</style>
