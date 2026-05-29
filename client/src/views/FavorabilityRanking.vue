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

    <!-- Custom form -->
    <div v-if="showCustom && !selectedTopic" class="custom-form">
      <div class="form-header">
        <h1 class="page-title">自定义话题</h1>
        <button class="btn-back" @click="showCustom = false; tab = 'hot'">← 返回</button>
      </div>

      <div class="form-group">
        <label>话题标题</label>
        <input v-model="customForm.title" type="text" class="input" placeholder="如：我的最爱排名" />
      </div>

      <div class="form-group">
        <label>每行展示数量</label>
        <div class="columns-select">
          <button v-for="n in [3, 4, 5, 6]" :key="n"
            :class="['col-btn', { active: customForm.columns === n }]"
            @click="customForm.columns = n">{{ n }} 列</button>
        </div>
      </div>

      <div class="form-group">
        <label>默认填充颜色</label>
        <div class="color-row">
          <input v-model="customForm.fill_color" type="color" class="color-picker" />
          <span class="color-value">{{ customForm.fill_color }}</span>
        </div>
      </div>

      <div class="form-group">
        <label>容器列表（{{ customForm.items.length }} 个）</label>
        <div class="items-list">
          <div v-for="(item, index) in customForm.items" :key="index" class="item-row">
            <span class="item-index">#{{ index + 1 }}</span>
            <input v-model="item.name" type="text" class="input item-input" placeholder="容器名称" />
            <input v-model="item.fill_color" type="color" class="color-mini" :title="item.fill_color || '使用默认色'" />
            <button class="btn-remove" @click="customForm.items.splice(index, 1)">✕</button>
          </div>
        </div>
        <button class="btn-add" @click="customForm.items.push({ name: '', fill_color: '' })">+ 添加容器</button>
      </div>

      <p v-if="submitMsg" class="submit-msg">{{ submitMsg }}</p>
      <p v-if="submitError" class="submit-error">{{ submitError }}</p>

      <div class="form-actions">
        <button class="btn-submit" @click="submitCustom" :disabled="submitting">
          {{ submitting ? '提交中...' : '提交审核' }}
        </button>
        <button class="btn-preview" @click="previewCustom">预览</button>
      </div>
    </div>

    <!-- Game view -->
    <div v-if="selectedTopic">
      <div class="game-header">
        <div class="header-left">
          <button class="btn-back" @click="selectedTopic = null; showCustom = false">← 返回</button>
          <h1 class="page-title">{{ selectedTopic.title }}</h1>
        </div>
      </div>

      <div ref="gameArea" class="game-area">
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
          <a :href="screenshotUrl" :download="`${selectedTopic?.title || 'ranking'}.png`" class="btn-save">保存图片</a>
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
const submitting = ref(false);
const submitMsg = ref('');
const submitError = ref('');

let nextId = 1;

const customForm = reactive({
  title: '',
  columns: 5,
  fill_color: '#58a6ff',
  items: [{ name: '', fill_color: '' }] as { name: string; fill_color: string }[],
});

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
  // Blend with dark background based on score
  const r = parseInt(base.slice(1, 3), 16);
  const g = parseInt(base.slice(3, 5), 16);
  const b = parseInt(base.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN');
}

async function submitCustom() {
  const validItems = customForm.items.filter(i => i.name.trim());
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
      items: validItems,
    });
    submitMsg.value = res.message || '提交成功，等待审核';
    customForm.title = '';
    customForm.items = [{ name: '', fill_color: '' }];
  } catch (e: any) {
    submitError.value = e.response?.data?.error || '提交失败';
  } finally {
    submitting.value = false;
  }
}

function previewCustom() {
  const validItems = customForm.items.filter(i => i.name.trim());
  if (!customForm.title.trim() || validItems.length === 0) return;
  selectedTopic.value = {
    id: 0,
    title: customForm.title,
    columns: customForm.columns,
    theme: 'custom',
    fill_color: customForm.fill_color,
    status: 'preview',
    items: validItems,
    created_at: '',
  };
  items.value = validItems.map(item => ({
    id: nextId++,
    name: item.name,
    fill_color: item.fill_color || customForm.fill_color,
    score: 50,
    rank: 0,
  }));
  sorted.value = false;
}

async function takeScreenshot() {
  if (!gameArea.value) return;
  try {
    const canvas = await html2canvas(gameArea.value, { backgroundColor: '#0d1117', scale: 2 });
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

/* Custom form */
.custom-form {
  margin-top: 0.5rem;
}

.form-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
}

.form-group {
  margin-bottom: 1.25rem;
}

.form-group label {
  display: block;
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin-bottom: 0.5rem;
}

.input {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.6rem 0.75rem;
  color: var(--text-primary);
  font-size: 0.9rem;
  width: 100%;
}

.input:focus {
  outline: none;
  border-color: var(--accent);
}

.columns-select {
  display: flex;
  gap: 0.5rem;
}

.col-btn {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  border: 1px solid var(--border);
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.85rem;
  cursor: pointer;
}

.col-btn.active {
  background: var(--accent);
  color: white;
  border-color: var(--accent);
}

.color-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.color-picker {
  width: 40px;
  height: 32px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  background: transparent;
}

.color-value {
  font-family: var(--font-mono);
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.items-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.item-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.item-index {
  font-size: 0.8rem;
  color: var(--text-secondary);
  font-family: var(--font-mono);
  width: 2rem;
  text-align: center;
}

.item-input {
  flex: 1;
}

.color-mini {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  background: transparent;
  padding: 0;
}

.btn-remove {
  background: transparent;
  color: #f85149;
  border: 1px solid #f85149;
  width: 28px;
  height: 28px;
  border-radius: 4px;
  font-size: 0.8rem;
  cursor: pointer;
}

.btn-remove:hover {
  background: #f85149;
  color: white;
}

.btn-add {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border: 1px dashed var(--border);
  padding: 0.5rem;
  border-radius: 6px;
  font-size: 0.85rem;
  cursor: pointer;
  width: fit-content;
}

.btn-add:hover {
  border-color: var(--accent);
}

.submit-msg {
  color: var(--success);
  font-size: 0.9rem;
  margin-bottom: 1rem;
}

.submit-error {
  color: #f85149;
  font-size: 0.9rem;
  margin-bottom: 1rem;
}

.form-actions {
  display: flex;
  gap: 0.75rem;
}

.btn-submit,
.btn-preview {
  padding: 0.7rem 1.5rem;
  border-radius: 6px;
  font-size: 0.95rem;
  cursor: pointer;
  border: none;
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

.btn-preview {
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border);
}

.btn-preview:hover {
  border-color: var(--accent);
}

/* Game */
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
.btn-share {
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
  background: var(--success);
  color: white;
}

.btn-share:hover {
  background: var(--success-hover);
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
