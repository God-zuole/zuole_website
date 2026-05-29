<template>
  <div class="favorability">
    <!-- Tab switch -->
    <div class="tabs" v-if="!selectedTopic && !showCustom">
      <button :class="['tab', { active: tab === 'hot' }]" @click="tab = 'hot'">🔥 热门话题</button>
      <button :class="['tab', { active: tab === 'custom' }]" @click="tab = 'custom'; showCustom = true">✏️ 用户自定义</button>
    </div>

    <!-- Hot topics list -->
    <div v-if="tab === 'hot' && !selectedTopic">
      <h1 class="page-title">热门话题</h1>
      <div v-if="loadingTopics" class="loading">加载中...</div>
      <div v-else-if="topics.length === 0" class="empty">暂无热门话题</div>
      <div v-else class="topic-grid">
        <div v-for="topic in topics" :key="topic.id" class="topic-card" @click="selectTopic(topic.id)">
          <h3 class="topic-title">{{ topic.title }}</h3>
          <div class="topic-meta">
            <span>{{ topic.columns }} 列</span>
            <span>{{ formatDate(topic.created_at) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Custom mode -->
    <div v-if="showCustom && !selectedTopic">
      <div class="form-header">
        <h1 class="page-title">自定义话题</h1>
        <button class="btn-back" @click="showCustom = false; tab = 'hot'">← 返回</button>
      </div>

      <!-- Settings bar -->
      <div class="settings-bar">
        <div class="setting-item">
          <label>标题</label>
          <input v-model="customForm.title" type="text" class="input-sm" placeholder="话题标题" />
        </div>
        <div class="setting-item">
          <label>每行</label>
          <select v-model.number="customForm.columns" class="select-sm">
            <option v-for="n in 10" :key="n" :value="n">{{ n }}</option>
          </select>
        </div>
        <div class="setting-item">
          <label>颜色</label>
          <input v-model="customForm.fill_color" type="color" class="color-picker-sm" />
        </div>
      </div>

      <!-- Add container -->
      <div class="add-bar">
        <input v-model="newContainerName" type="text" class="input-sm add-input" placeholder="输入容器名称，回车添加"
          @keyup.enter="addContainer" />
        <button class="btn-add" @click="addContainer" :disabled="!newContainerName.trim()">+ 添加</button>
      </div>

      <!-- Live game area -->
      <div ref="gameArea" class="game-area" v-if="customItems.length > 0">
        <div class="game-title-bar">
          <span class="game-logo">{{ customForm.title || '自定义话题' }}</span>
          <span class="item-count">{{ customItems.length }} 个容器</span>
        </div>

        <div class="items-grid" :style="{ 'grid-template-columns': `repeat(${customForm.columns}, 1fr)` }">
          <div v-for="item in customItems" :key="item.id" class="item-card">
            <button class="btn-remove-item" @click="removeItem(item.id)" title="删除">✕</button>
            <div class="container-wrap">
              <svg viewBox="0 0 80 120" class="container-svg">
                <path d="M15,20 L10,100 Q10,110 20,110 L60,110 Q70,110 70,100 L65,20 Z"
                  fill="none" stroke="#30363d" stroke-width="2" />
                <clipPath :id="'clip-' + item.id">
                  <path d="M15,20 L10,100 Q10,110 20,110 L60,110 Q70,110 70,100 L65,20 Z" />
                </clipPath>
                <rect x="5" :y="110 - item.score * 0.9" width="75" height="120"
                  :fill="getFillColor(item)" :clip-path="`url(#clip-${item.id})`" opacity="0.8" />
                <text x="40" y="70" text-anchor="middle" fill="#e6edf3" font-size="18" font-weight="bold">
                  {{ item.score }}
                </text>
              </svg>
            </div>
            <div class="item-name">{{ item.name }}</div>
            <div class="rank-badge" v-if="customSorted && item.rank <= 3">#{{ item.rank }}</div>
            <input type="range" min="0" max="100" v-model.number="item.score" class="slider" />
          </div>
        </div>
      </div>

      <div v-else class="empty-area">输入容器名称并点击添加，即可开始评分</div>

      <!-- Actions -->
      <div class="actions" v-if="customItems.length > 0">
        <button class="btn-sort" @click="sortCustom">按分数排序</button>
        <button class="btn-share" @click="takeScreenshot">分享截图</button>
        <button class="btn-submit" @click="submitCustom" :disabled="submitting">
          {{ submitting ? '提交中...' : '提交审核' }}
        </button>
      </div>

      <p v-if="submitMsg" class="submit-msg">{{ submitMsg }}</p>
      <p v-if="submitError" class="submit-error">{{ submitError }}</p>
    </div>

    <!-- Hot topic game view -->
    <div v-if="selectedTopic && !showCustom">
      <div class="game-header">
        <div class="header-left">
          <button class="btn-back" @click="selectedTopic = null">← 返回</button>
          <h1 class="page-title">{{ selectedTopic.title }}</h1>
        </div>
      </div>

      <div ref="gameAreaHot" class="game-area">
        <div class="game-title-bar">
          <span class="game-logo">{{ selectedTopic.title }}</span>
        </div>

        <div class="items-grid" :style="{ 'grid-template-columns': `repeat(${selectedTopic.columns}, 1fr)` }">
          <div v-for="item in items" :key="item.id" class="item-card">
            <div class="container-wrap">
              <svg viewBox="0 0 80 120" class="container-svg">
                <path d="M15,20 L10,100 Q10,110 20,110 L60,110 Q70,110 70,100 L65,20 Z"
                  fill="none" stroke="#30363d" stroke-width="2" />
                <clipPath :id="'clip-' + item.id">
                  <path d="M15,20 L10,100 Q10,110 20,110 L60,110 Q70,110 70,100 L65,20 Z" />
                </clipPath>
                <rect x="5" :y="110 - item.score * 0.9" width="75" height="120"
                  :fill="getFillColor(item)" :clip-path="`url(#clip-${item.id})`" opacity="0.8" />
                <text x="40" y="70" text-anchor="middle" fill="#e6edf3" font-size="18" font-weight="bold">
                  {{ item.score }}
                </text>
              </svg>
            </div>
            <div class="item-name">{{ item.name }}</div>
            <div class="rank-badge" v-if="sorted && item.rank <= 3">#{{ item.rank }}</div>
            <input type="range" min="0" max="100" v-model.number="item.score" class="slider" />
          </div>
        </div>
      </div>

      <div class="actions">
        <button class="btn-sort" @click="sortByScore">按分数排序</button>
        <button class="btn-share" @click="takeScreenshot">分享截图</button>
      </div>
    </div>

    <!-- Screenshot modal -->
    <div v-if="screenshotUrl" class="modal-overlay" @click.self="screenshotUrl = ''">
      <div class="modal">
        <h3 class="modal-title">截图预览</h3>
        <img :src="screenshotUrl" class="screenshot-preview" />
        <div class="modal-actions">
          <a :href="screenshotUrl" download="ranking.png" class="btn-save">保存图片</a>
          <button class="btn-close" @click="screenshotUrl = ''">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import html2canvas from 'html2canvas';
import { getHotTopics, getHotTopic, submitHotTopic, type HotTopicListItem, type HotTopic } from '../api';

interface GameItem {
  id: number;
  name: string;
  fill_color: string | null;
  score: number;
  rank: number;
}

const tab = ref<'hot' | 'custom'>('hot');
const showCustom = ref(false);
const topics = ref<HotTopicListItem[]>([]);
const selectedTopic = ref<HotTopic | null>(null);
const items = ref<GameItem[]>([]);
const loadingTopics = ref(true);
const sorted = ref(false);
const screenshotUrl = ref('');
const gameArea = ref<HTMLElement>();
const gameAreaHot = ref<HTMLElement>();
const submitting = ref(false);
const submitMsg = ref('');
const submitError = ref('');

let nextId = 1;

// Custom mode
const newContainerName = ref('');
const customItems = ref<GameItem[]>([]);
const customSorted = ref(false);

const customForm = reactive({
  title: '',
  columns: 5,
  fill_color: '#58a6ff',
});

function addContainer() {
  const name = newContainerName.value.trim();
  if (!name) return;
  customItems.value.push({
    id: nextId++,
    name,
    fill_color: customForm.fill_color,
    score: 50,
    rank: 0,
  });
  newContainerName.value = '';
}

function removeItem(id: number) {
  customItems.value = customItems.value.filter(i => i.id !== id);
}

function sortCustom() {
  customItems.value.sort((a, b) => b.score - a.score);
  customItems.value.forEach((item, i) => item.rank = i + 1);
  customSorted.value = true;
}

async function submitCustom() {
  const validItems = customItems.value.filter(i => i.name.trim());
  if (!customForm.title.trim() || validItems.length === 0) {
    submitError.value = '请填写标题并至少添加一个容器';
    return;
  }
  submitting.value = true;
  submitMsg.value = '';
  submitError.value = '';
  try {
    const res = await submitHotTopic({
      title: customForm.title,
      columns: customForm.columns,
      fill_color: customForm.fill_color,
      items: validItems.map(i => ({ name: i.name, fill_color: i.fill_color || undefined })),
    });
    submitMsg.value = res.message || '提交成功，等待审核';
  } catch (e: any) {
    submitError.value = e.response?.data?.error || '提交失败';
  } finally {
    submitting.value = false;
  }
}

// Hot topic mode
async function loadTopics() {
  loadingTopics.value = true;
  try {
    topics.value = await getHotTopics();
  } finally {
    loadingTopics.value = false;
  }
}

async function selectTopic(id: number) {
  try {
    const topic = await getHotTopic(id);
    selectedTopic.value = topic;
    items.value = (topic.items || []).map(item => ({
      id: nextId++,
      name: item.name,
      fill_color: item.fill_color || topic.fill_color,
      score: 50,
      rank: 0,
    }));
    sorted.value = false;
  } catch {
    alert('加载话题失败');
  }
}

function sortByScore() {
  items.value.sort((a, b) => b.score - a.score);
  items.value.forEach((item, i) => item.rank = i + 1);
  sorted.value = true;
}

function getFillColor(item: GameItem): string {
  const base = item.fill_color || '#58a6ff';
  const alpha = Math.max(0.3, item.score / 100);
  const r = parseInt(base.slice(1, 3), 16);
  const g = parseInt(base.slice(3, 5), 16);
  const b = parseInt(base.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN');
}

async function takeScreenshot() {
  const target = showCustom.value ? gameArea.value : gameAreaHot.value;
  if (!target) return;
  try {
    const canvas = await html2canvas(target, { backgroundColor: '#0d1117', scale: 2 });
    screenshotUrl.value = canvas.toDataURL('image/png');
  } catch {
    alert('截图失败');
  }
}

onMounted(loadTopics);
</script>

<style scoped>
.favorability {
  max-width: 900px;
  margin: 0 auto;
}

.page-title {
  font-size: 1.5rem;
  margin-bottom: 1rem;
}

/* Tabs */
.tabs {
  display: flex;
  gap: 0.25rem;
  margin-bottom: 1.5rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.3rem;
}

.tab {
  flex: 1;
  background: transparent;
  color: var(--text-secondary);
  border: none;
  padding: 0.75rem;
  border-radius: 6px;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.2s;
}

.tab.active {
  background: var(--accent);
  color: white;
}

/* Topic grid */
.topic-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1rem;
}

.topic-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1.25rem;
  cursor: pointer;
  transition: all 0.2s;
}

.topic-card:hover {
  border-color: var(--accent);
  transform: translateY(-2px);
}

.topic-title {
  font-size: 1.1rem;
  margin-bottom: 0.5rem;
}

.topic-meta {
  display: flex;
  gap: 1rem;
  font-size: 0.8rem;
  color: var(--text-secondary);
}

/* Custom mode */
.form-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.settings-bar {
  display: flex;
  gap: 1rem;
  align-items: flex-end;
  margin-bottom: 1rem;
  flex-wrap: wrap;
}

.setting-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.setting-item label {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.input-sm {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.5rem 0.75rem;
  color: var(--text-primary);
  font-size: 0.85rem;
}

.input-sm:focus {
  outline: none;
  border-color: var(--accent);
}

.select-sm {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.5rem;
  color: var(--text-primary);
  font-size: 0.85rem;
}

.color-picker-sm {
  width: 36px;
  height: 32px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  background: transparent;
}

.add-bar {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
}

.add-input {
  flex: 1;
}

.btn-add {
  background: var(--success);
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.85rem;
  cursor: pointer;
  white-space: nowrap;
}

.btn-add:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.empty-area {
  text-align: center;
  padding: 3rem;
  color: var(--text-secondary);
  background: var(--bg-secondary);
  border: 2px dashed var(--border);
  border-radius: 8px;
}

/* Game area */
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

.item-count {
  font-size: 0.8rem;
  color: var(--text-secondary);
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

.btn-remove-item {
  position: absolute;
  top: -6px;
  right: -2px;
  background: transparent;
  color: #f85149;
  border: none;
  font-size: 0.8rem;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s;
  z-index: 2;
}

.item-card:hover .btn-remove-item {
  opacity: 1;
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
  left: -2px;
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
  flex-wrap: wrap;
}

.btn-sort,
.btn-share,
.btn-submit {
  padding: 0.6rem 1.25rem;
  border-radius: 6px;
  font-size: 0.9rem;
  cursor: pointer;
  border: none;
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
  background: var(--accent);
  color: white;
}

.btn-share:hover {
  background: var(--accent-hover);
}

.btn-submit {
  background: var(--success);
  color: white;
}

.btn-submit:hover:not(:disabled) {
  background: var(--success-hover);
}

.btn-submit:disabled {
  opacity: 0.5;
}

.submit-msg {
  color: var(--success);
  font-size: 0.9rem;
  margin-top: 0.75rem;
}

.submit-error {
  color: #f85149;
  font-size: 0.9rem;
  margin-top: 0.75rem;
}

.btn-back {
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border);
  padding: 0.4rem 0.8rem;
  border-radius: 6px;
  font-size: 0.85rem;
  cursor: pointer;
}

.btn-back:hover {
  border-color: var(--accent);
}

.game-header {
  display: flex;
  align-items: center;
  margin-bottom: 1.5rem;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.loading,
.empty {
  text-align: center;
  padding: 3rem;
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
