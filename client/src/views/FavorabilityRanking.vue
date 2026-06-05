<template>
  <div class="favorability">
    <!-- Tab switch -->
    <div class="tabs" v-if="!showCustom">
      <button :class="['tab', { active: tab === 'hot' }]" @click="tab = 'hot'">🔥 热门话题</button>
      <button :class="['tab', { active: tab === 'custom' }]" @click="startCustom">✏️ 用户自定义</button>
    </div>

    <!-- Hot topics list -->
    <div v-if="tab === 'hot'">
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
    <div v-if="showCustom">
      <div class="form-header">
        <h1 class="page-title">{{ editingTopicId ? '编辑话题' : (customForm.title || '自定义话题') }}</h1>
        <button class="btn-back" @click="showCustom = false; tab = 'hot'; editingTopicId = null; fromHotTopic = false; submitMsg = ''; submitError = ''">← 返回</button>
      </div>

      <!-- Settings -->
      <div class="settings-bar">
        <div class="setting-item">
          <label>每行数量</label>
          <select v-model.number="customForm.columns" class="select-sm">
            <option v-for="n in [5, 6, 7, 8, 9, 10]" :key="n" :value="n">{{ n }}</option>
          </select>
        </div>
        <div class="setting-item">
          <label>容器主题</label>
          <select v-model="customForm.theme" class="select-sm">
            <option v-for="(t, key) in containerThemes" :key="key" :value="key">
              {{ t.icon }} {{ t.name }}
            </option>
          </select>
        </div>
        <div class="setting-item">
          <label>分数</label>
          <select v-model="showScoreStr" class="select-sm">
            <option value="show">显示</option>
            <option value="hide">隐藏</option>
          </select>
        </div>
        <div class="setting-item">
          <label>容器色</label>
          <div class="color-picker">
            <button type="button" class="color-btn" :style="{ background: customForm.fill_color }" @click.stop="togglePicker('fill')"></button>
            <div class="color-dropdown" v-if="openPicker === 'fill'">
              <div v-for="c in presetColors" :key="c.hex" class="color-option" :class="{ active: customForm.fill_color === c.hex }" @click="customForm.fill_color = c.hex; applyThemeColor(c.hex); openPicker = null">
                <span class="color-dot-sm" :style="{ background: c.hex }"></span>{{ c.name }}
              </div>
            </div>
          </div>
        </div>
        <div class="setting-item">
          <label>背景色</label>
          <div class="color-picker">
            <button type="button" class="color-btn" :style="{ background: customForm.bg_color }" @click.stop="togglePicker('bg')"></button>
            <div class="color-dropdown" v-if="openPicker === 'bg'">
              <div v-for="c in bgColors" :key="c.hex" class="color-option" :class="{ active: customForm.bg_color === c.hex }" @click="customForm.bg_color = c.hex; openPicker = null">
                <span class="color-dot-sm" :style="{ background: c.hex }"></span>{{ c.name }}
              </div>
            </div>
          </div>
        </div>
        <div class="setting-item">
          <label>字体色</label>
          <div class="color-picker">
            <button type="button" class="color-btn" :style="{ background: customForm.font_color }" @click.stop="togglePicker('font')"></button>
            <div class="color-dropdown" v-if="openPicker === 'font'">
              <div v-for="c in textColors" :key="c.hex" class="color-option" :class="{ active: customForm.font_color === c.hex }" @click="customForm.font_color = c.hex; openPicker = null">
                <span class="color-dot-sm" :style="{ background: c.hex }"></span>{{ c.name }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Topic name -->
      <div class="topic-name-row">
        <label>话题名称</label>
        <input v-model="customForm.title" type="text" class="input-sm topic-name-input" placeholder="输入话题名称" :readonly="fromHotTopic" />
      </div>

      <!-- Add container -->
      <div class="add-bar">
        <input v-model="newContainerName" type="text" class="input-sm add-input" placeholder="输入名称回车添加，多个用 | 分隔"
          @keyup.enter="addContainer" />
        <button class="btn-add" @click="addContainer" :disabled="!newContainerName.trim()">+ 添加</button>
      </div>

      <!-- Scoring area -->
      <div ref="gameArea" class="scoring-area" v-if="customItems.length > 0" :style="{ background: customForm.bg_color }">
        <div class="scoring-title" :style="{ color: customForm.font_color }">{{ customForm.title || '自定义话题' }}</div>
        <div class="scoring-grid" :style="gridStyle(customForm.columns)">
          <div v-for="item in customItems" :key="item.id" class="item-card">
            <button class="btn-remove-item" @click="removeItem(item.id)" title="删除">✕</button>
            <div class="container-wrap" @mousedown.prevent="startDrag($event, item)"
              @touchstart.prevent="startDrag($event, item)">
              <svg :viewBox="customTheme.viewBox" class="container-svg">
                <path :d="customTheme.path" fill="none" stroke="#30363d" stroke-width="2" />
                <clipPath :id="'clip-' + item.id">
                  <path :d="customTheme.path" />
                </clipPath>
                <rect :x="customTheme.fillRect.x"
                  :y="getFillY(customTheme, item.score)"
                  :width="customTheme.fillRect.width"
                  :height="customTheme.fillRect.height"
                  :fill="getFillColor(item)" :clip-path="`url(#clip-${item.id})`" opacity="0.8" />
                <text v-if="showScore" :x="customTheme.textPos.x" :y="customTheme.textPos.y"
                  text-anchor="middle" :fill="customForm.font_color" font-size="18" font-weight="bold">
                  {{ item.score }}
                </text>
              </svg>
            </div>
            <div class="item-name" :style="{ color: customForm.font_color }">{{ item.name }}</div>
            <div class="rank-badge" v-if="customSorted && item.rank <= 3">#{{ item.rank }}</div>
          </div>
        </div>
      </div>

      <div v-else class="empty-area">输入容器名称并点击添加，即可开始评分</div>

      <!-- Actions -->
      <div class="actions" v-if="customItems.length > 0">
        <button class="btn-sort" @click="sortCustom">按分数排序</button>
        <button class="btn-share" @click="takeScreenshot">分享截图</button>
        <button v-if="!fromHotTopic" class="btn-submit" @click="submitCustom" :disabled="submitting">
          {{ submitting ? '保存中...' : '提交审核' }}
        </button>
      </div>

      <p v-if="submitMsg" class="submit-msg">{{ submitMsg }}</p>
      <p v-if="submitError" class="submit-error">{{ submitError }}</p>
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
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import html2canvas from 'html2canvas';
import { getHotTopics, getHotTopic, submitHotTopic, updateHotTopic, type HotTopicListItem } from '../api';
import { containerThemes, getTheme, getFillY, DEFAULT_THEME } from '../containerThemes';

const route = useRoute();

interface GameItem {
  id: number;
  name: string;
  fill_color: string | null;
  score: number;
  rank: number;
}

const presetColors = [
  { hex: '#F5F2ED', name: '云舞白' },
  { hex: '#B57EDC', name: '数字薰衣草' },
  { hex: '#FFB7B2', name: '蜜桃粉' },
  { hex: '#B0C4C4', name: '雾霭青' },
  { hex: '#FAEBBE', name: '奶油黄' },
  { hex: '#C27A5A', name: '陶土褐' },
  { hex: '#D28250', name: '焦糖橘' },
  { hex: '#808000', name: '橄榄绿' },
  { hex: '#78A064', name: '莳萝绿' },
  { hex: '#9CAF88', name: '鼠尾草绿' },
  { hex: '#EBE1D2', name: '燕麦白' },
  { hex: '#E24E42', name: '番茄红' },
  { hex: '#D2283C', name: '樱桃红' },
  { hex: '#FF006E', name: '电光粉红' },
  { hex: '#96C850', name: '芥末绿' },
  { hex: '#40E0D0', name: '绿松石蓝' },
  { hex: '#87CEEB', name: '天空蓝' },
  { hex: '#00968C', name: '变革蓝绿' },
  { hex: '#800020', name: '深勃艮第' },
  { hex: '#58a6ff', name: '链接蓝' },
];

const bgColors = [
  { hex: '#0d1117', name: '深空黑' },
  ...presetColors,
];

const textColors = [
  { hex: '#e6edf3', name: '默认白' },
  ...presetColors,
];

const tab = ref<'hot' | 'custom'>('hot');
const showCustom = ref(false);
const topics = ref<HotTopicListItem[]>([]);
const loadingTopics = ref(true);
const screenshotUrl = ref('');
const gameArea = ref<HTMLElement>();
const submitting = ref(false);
const submitMsg = ref('');
const submitError = ref('');

let nextId = 1;

const newContainerName = ref('');
const customItems = ref<GameItem[]>([]);
const customSorted = ref(false);

const editingTopicId = ref<number | null>(null);
const fromHotTopic = ref(false);
const showScore = ref(true);
const openPicker = ref<string | null>(null);

function togglePicker(name: string) {
  if (openPicker.value === name) {
    openPicker.value = null;
    document.removeEventListener('click', closePicker);
  } else {
    openPicker.value = name;
    setTimeout(() => document.addEventListener('click', closePicker), 0);
  }
}

function closePicker() {
  openPicker.value = null;
  document.removeEventListener('click', closePicker);
}

const customForm = reactive({
  title: '',
  columns: 5,
  fill_color: '#58a6ff',
  bg_color: '#0d1117',
  font_color: '#e6edf3',
  theme: DEFAULT_THEME,
});

const customTheme = computed(() => getTheme(customForm.theme));

const showScoreStr = computed({
  get: () => showScore.value ? 'show' : 'hide',
  set: (v: string) => { showScore.value = v === 'show'; },
});

function gridStyle(columns: number) {
  return {
    display: 'grid',
    'grid-template-columns': `repeat(${columns}, 1fr)`,
    gap: '1rem',
  };
}

// Drag to score
let draggingItem: GameItem | null = null;
let dragStartY = 0;
let dragStartScore = 0;

function startDrag(e: MouseEvent | TouchEvent, item: GameItem) {
  draggingItem = item;
  const y = 'touches' in e ? e.touches[0].clientY : e.clientY;
  dragStartY = y;
  dragStartScore = item.score;

  const onMove = (ev: MouseEvent | TouchEvent) => {
    if (!draggingItem) return;
    const currentY = 'touches' in ev ? ev.touches[0].clientY : ev.clientY;
    const delta = dragStartY - currentY; // up = positive
    const newScore = Math.max(0, Math.min(100, Math.round(dragStartScore + delta / 2)));
    draggingItem.score = newScore;
  };

  const onEnd = () => {
    draggingItem = null;
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onEnd);
    document.removeEventListener('touchmove', onMove);
    document.removeEventListener('touchend', onEnd);
  };

  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onEnd);
  document.addEventListener('touchmove', onMove, { passive: false });
  document.addEventListener('touchend', onEnd);
}

function applyThemeColor(hex: string) {
  customForm.fill_color = hex;
  customItems.value.forEach(item => item.fill_color = hex);
}

function addContainer() {
  const names = newContainerName.value.split('|').map(s => s.trim()).filter(Boolean);
  if (names.length === 0) return;
  for (const name of names) {
    customItems.value.push({
      id: nextId++,
      name,
      fill_color: customForm.fill_color,
      score: 0,
      rank: 0,
    });
  }
  newContainerName.value = '';
}

function removeItem(id: number) {
  customItems.value = customItems.value.filter(i => i.id !== id);
}

function startCustom() {
  tab.value = 'custom';
  showCustom.value = true;
  editingTopicId.value = null;
  fromHotTopic.value = false;
  customForm.title = '';
  customForm.columns = 5;
  customForm.fill_color = '#58a6ff';
  customForm.bg_color = '#0d1117';
  customForm.font_color = '#e6edf3';
  customForm.theme = DEFAULT_THEME;
  customItems.value = [];
  customSorted.value = false;
  submitMsg.value = '';
  submitError.value = '';
}

function sortCustom() {
  customItems.value.sort((a, b) => b.score - a.score);
  customItems.value.forEach((item, i) => item.rank = i + 1);
  customSorted.value = true;
}

async function loadTopicForEdit(id: number) {
  try {
    const topic = await getHotTopic(id);
    editingTopicId.value = id;
    fromHotTopic.value = false;
    customForm.title = topic.title;
    customForm.columns = topic.columns;
    customForm.fill_color = topic.fill_color || '#58a6ff';
    customForm.theme = topic.theme || DEFAULT_THEME;
    customItems.value = (topic.items || []).map(item => ({
      id: nextId++,
      name: item.name,
      fill_color: item.fill_color || topic.fill_color,
      score: 0,
      rank: 0,
    }));
    showCustom.value = true;
    tab.value = 'custom';
  } catch {
    alert('加载话题失败');
  }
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
    const payload = {
      title: customForm.title,
      columns: customForm.columns,
      theme: customForm.theme,
      fill_color: customForm.fill_color,
      items: validItems.map(i => ({ name: i.name, fill_color: i.fill_color || undefined })),
    };
    if (editingTopicId.value) {
      await updateHotTopic(editingTopicId.value, payload);
      submitMsg.value = '更新成功';
    } else {
      const res = await submitHotTopic(payload);
      submitMsg.value = res.message || '提交成功，等待审核';
    }
  } catch (e: any) {
    submitError.value = e.response?.data?.error || '提交失败';
  } finally {
    submitting.value = false;
  }
}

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
    editingTopicId.value = null;
    fromHotTopic.value = true;
    customForm.title = topic.title;
    customForm.columns = topic.columns;
    customForm.fill_color = topic.fill_color || '#58a6ff';
    customForm.theme = topic.theme || DEFAULT_THEME;
    customItems.value = (topic.items || []).map(item => ({
      id: nextId++,
      name: item.name,
      fill_color: item.fill_color || topic.fill_color,
      score: 0,
      rank: 0,
    }));
    customSorted.value = false;
    showCustom.value = true;
    tab.value = 'custom';
  } catch {
    alert('加载话题失败');
  }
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
  if (!gameArea.value) return;
  try {
    const canvas = await html2canvas(gameArea.value!, { backgroundColor: customForm.bg_color, scale: 2 });
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const size = Math.round(canvas.width / 35);
      ctx.font = `italic ${size}px Georgia, serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 4;
      ctx.fillText('Powered By 888cq.online', canvas.width - size, canvas.height - size * 0.7);
    }
    screenshotUrl.value = canvas.toDataURL('image/png');
  } catch {
    alert('截图失败');
  }
}

onMounted(() => {
  loadTopics();
  const editId = route.query.edit;
  if (editId) {
    loadTopicForEdit(Number(editId));
  }
});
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

.topic-title { font-size: 1.1rem; margin-bottom: 0.5rem; }
.topic-meta { display: flex; gap: 1rem; font-size: 0.8rem; color: var(--text-secondary); }

/* Custom form */
.form-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.topic-name-row {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-bottom: 0.75rem;
}

.topic-name-row label {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.topic-name-input {
  width: 100%;
}

.settings-bar {
  display: flex;
  gap: 0.75rem 1rem;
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

.input-sm:focus { outline: none; border-color: var(--accent); }
.input-sm:read-only { opacity: 0.6; cursor: not-allowed; }

.select-sm {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.5rem;
  color: var(--text-primary);
  font-size: 0.85rem;
}

.color-picker {
  position: relative;
}

.color-btn {
  width: 32px;
  height: 28px;
  border-radius: 6px;
  border: 1px solid var(--border);
  cursor: pointer;
  transition: border-color 0.2s;
}

.color-btn:hover {
  border-color: var(--accent);
}

.color-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 4px;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.35rem 0;
  z-index: 100;
  min-width: 140px;
  max-height: 240px;
  overflow-y: auto;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.color-option {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.75rem;
  font-size: 0.8rem;
  color: var(--text-primary);
  cursor: pointer;
  transition: background 0.15s;
}

.color-option:hover {
  background: var(--bg-tertiary);
}

.color-option.active {
  background: var(--accent);
  color: white;
}

.color-dot-sm {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  flex-shrink: 0;
}

/* Add bar */
.add-bar {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
}

.add-input { flex: 1; }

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

.btn-add:disabled { opacity: 0.4; cursor: not-allowed; }

.empty-area {
  text-align: center;
  padding: 3rem;
  color: var(--text-secondary);
  background: var(--bg-secondary);
  border: 2px dashed var(--border);
  border-radius: 8px;
}

/* Scoring area — fixed width, auto-resize */
.scoring-area {
  width: 100%;
  max-width: 900px;
  margin: 0 auto 1rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1.5rem;
  overflow: hidden;
}

.scoring-title {
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--accent);
  text-align: center;
  margin-bottom: 1.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--border);
}

.scoring-grid {
  width: 100%;
}

.item-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  position: relative;
  min-width: 0;
  container-type: inline-size;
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

.item-card:hover .btn-remove-item { opacity: 1; }

.container-wrap {
  width: 100%;
  max-width: 80px;
  aspect-ratio: 2/3;
  cursor: ns-resize;
  user-select: none;
  -webkit-user-select: none;
}

.container-svg {
  width: 100%;
  height: 100%;
}

.item-name {
  font-size: clamp(8px, 12cqi, 13px);
  color: var(--text-primary);
  text-align: center;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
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

/* Actions */
.actions {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  justify-content: center;
}

.btn-sort, .btn-share, .btn-submit {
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

.btn-sort:hover { border-color: var(--accent); }

.btn-share { background: var(--accent); color: white; }
.btn-share:hover { background: var(--accent-hover); }

.btn-submit { background: var(--success); color: white; }
.btn-submit:hover:not(:disabled) { background: var(--success-hover); }
.btn-submit:disabled { opacity: 0.5; }

.submit-msg { color: var(--success); font-size: 0.9rem; margin-top: 0.75rem; text-align: center; }
.submit-error { color: #f85149; font-size: 0.9rem; margin-top: 0.75rem; text-align: center; }

.btn-back {
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border);
  padding: 0.4rem 0.8rem;
  border-radius: 6px;
  font-size: 0.85rem;
  cursor: pointer;
}

.btn-back:hover { border-color: var(--accent); }

.loading, .empty {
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

.modal-title { font-size: 1.1rem; }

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

.btn-save:hover { background: var(--success-hover); text-decoration: none; }

.btn-close {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border: 1px solid var(--border);
  padding: 0.5rem 1.25rem;
  border-radius: 6px;
  font-size: 0.9rem;
  cursor: pointer;
}

/* Mobile */
@media (max-width: 600px) {
  .scoring-area {
    padding: 0.75rem;
  }

  .settings-bar {
    gap: 0.5rem;
    align-items: flex-start;
  }

  .setting-item {
    align-items: flex-start;
  }

  .setting-item label {
    font-size: 0.7rem;
  }

  .container-wrap {
    max-width: 56px;
  }

  .input-sm,
  .select-sm {
    font-size: 16px;
    padding: 0.4rem 0.5rem;
    height: 34px;
    box-sizing: border-box;
  }

  .color-btn {
    width: 28px;
    height: 30px;
  }

  .color-dropdown {
    min-width: 120px;
  }
}
</style>
