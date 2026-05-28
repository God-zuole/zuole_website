<template>
  <div class="favorability">
    <!-- Topic selector -->
    <div class="topic-selector" v-if="!selectedTopic">
      <h1 class="title">选择话题</h1>
      <div v-if="loadingTopics" class="loading">加载中...</div>
      <div v-else-if="topics.length === 0" class="empty">暂无话题，请先在后台发布</div>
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

    <!-- Game view -->
    <div v-else>
      <div class="game-header">
        <div class="header-left">
          <button class="btn-back" @click="selectedTopic = null">← 返回</button>
          <h1 class="title">{{ selectedTopic.title }}</h1>
        </div>
      </div>

      <!-- Game area (screenshot target) -->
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
                  :fill="getFillColor(item.score)" :clip-path="`url(#clip-${item.id})`" opacity="0.8" />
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

      <!-- Actions -->
      <div class="actions">
        <button class="btn-sort" @click="sortByScore">按分数排序</button>
        <button class="btn-share" @click="takeScreenshot">分享截图</button>
      </div>
    </div>

    <!-- Screenshot preview modal -->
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
import { ref, onMounted } from 'vue';
import html2canvas from 'html2canvas';
import { getHotTopics, getHotTopic, type HotTopicListItem, type HotTopic } from '../api';

interface GameItem {
  id: number;
  name: string;
  score: number;
  rank: number;
}

const topics = ref<HotTopicListItem[]>([]);
const selectedTopic = ref<HotTopic | null>(null);
const items = ref<GameItem[]>([]);
const loadingTopics = ref(true);
const sorted = ref(false);
const screenshotUrl = ref('');
const gameArea = ref<HTMLElement>();

let nextId = 1;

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

function getFillColor(score: number): string {
  if (score <= 30) return '#484f58';
  if (score <= 50) return '#1f6feb';
  if (score <= 70) return '#58a6ff';
  if (score <= 90) return '#3fb950';
  return '#2ea043';
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN');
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

onMounted(loadTopics);
</script>

<style scoped>
.favorability {
  max-width: 900px;
  margin: 0 auto;
}

.title {
  font-size: 1.5rem;
}

/* Topic selector */
.topic-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1rem;
  margin-top: 1rem;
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

/* Game view */
.game-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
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
