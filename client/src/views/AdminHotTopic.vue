<template>
  <div class="admin-hot-topic">
    <div class="header">
      <h1>热门话题管理</h1>
      <router-link to="/admin/dashboard" class="btn-back">返回后台</router-link>
    </div>

    <div class="form-section">
      <div class="form-group">
        <label>话题标题</label>
        <input v-model="topic.title" type="text" class="input" placeholder="如：实验室器材好感度" />
      </div>

      <div class="form-group">
        <label>每行展示数量</label>
        <div class="columns-select">
          <button
            v-for="n in [3, 4, 5, 6]"
            :key="n"
            :class="['col-btn', { active: topic.columns === n }]"
            @click="topic.columns = n"
          >{{ n }} 列</button>
        </div>
      </div>

      <div class="form-group">
        <label>容器主题</label>
        <div class="theme-list">
          <button
            v-for="t in themes"
            :key="t.id"
            :class="['theme-btn', { active: topic.theme === t.id }]"
            @click="applyTheme(t)"
          >{{ t.icon }} {{ t.name }}</button>
        </div>
      </div>
    </div>

    <div class="items-section">
      <div class="items-header">
        <h3>容器列表（{{ topic.items.length }} 个）</h3>
        <button class="btn-add" @click="addItem">+ 添加容器</button>
      </div>

      <div class="items-list">
        <div v-for="(item, index) in topic.items" :key="index" class="item-row">
          <span class="item-index">#{{ index + 1 }}</span>
          <input v-model="item.name" type="text" class="input item-input" placeholder="容器名称" />
          <button class="btn-delete" @click="removeItem(index)" title="删除">✕</button>
        </div>
      </div>

      <div v-if="topic.items.length === 0" class="empty">暂无容器，点击上方添加</div>
    </div>

    <div class="actions">
      <button class="btn-save" @click="save">保存发布</button>
      <button class="btn-reset" @click="reset">恢复默认</button>
    </div>

    <p v-if="saved" class="saved-msg">已保存！进入好感度排名页面查看效果。</p>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';

interface TopicItem {
  name: string;
}

interface HotTopic {
  title: string;
  columns: number;
  theme: string;
  items: TopicItem[];
}

const themes = [
  { id: 'lab', name: '实验室器材', icon: '🧪', items: ['杯子', '试管', '烧杯', '量筒', '锥形瓶', '滴管', '酒精灯', '漏斗', '蒸发皿', '坩埚'] },
  { id: 'food', name: '美食', icon: '🍔', items: ['汉堡', '披萨', '寿司', '拉面', '炸鸡', '牛排', '蛋糕', '冰淇淋', '奶茶', '火锅'] },
  { id: 'animal', name: '动物', icon: '🐱', items: ['猫', '狗', '兔子', '仓鼠', '鹦鹉', '金鱼', '乌龟', '柯基', '布偶猫', '柴犬'] },
  { id: 'fruit', name: '水果', icon: '🍎', items: ['苹果', '香蕉', '葡萄', '草莓', '西瓜', '芒果', '桃子', '樱桃', '菠萝', '猕猴桃'] },
  { id: 'custom', name: '自定义', icon: '✏️', items: [] },
];

const defaultTopic: HotTopic = {
  title: '实验室器材好感度',
  columns: 5,
  theme: 'lab',
  items: themes[0].items.map(name => ({ name })),
};

const topic = reactive<HotTopic>({ ...defaultTopic, items: defaultTopic.items.map(i => ({ ...i })) });
const saved = ref(false);

function applyTheme(t: typeof themes[number]) {
  topic.theme = t.id;
  if (t.id !== 'custom' && t.items.length > 0) {
    topic.items = t.items.map(name => ({ name }));
  }
}

function addItem() {
  topic.items.push({ name: '' });
}

function removeItem(index: number) {
  topic.items.splice(index, 1);
}

function save() {
  const data: HotTopic = {
    title: topic.title,
    columns: topic.columns,
    theme: topic.theme,
    items: topic.items.filter(i => i.name.trim()),
  };
  localStorage.setItem('favorability_hot_topic', JSON.stringify(data));
  saved.value = true;
  setTimeout(() => (saved.value = false), 3000);
}

function reset() {
  topic.title = defaultTopic.title;
  topic.columns = defaultTopic.columns;
  topic.theme = defaultTopic.theme;
  topic.items = defaultTopic.items.map(i => ({ ...i }));
}

onMounted(() => {
  try {
    const data = localStorage.getItem('favorability_hot_topic');
    if (data) {
      const parsed: HotTopic = JSON.parse(data);
      topic.title = parsed.title || defaultTopic.title;
      topic.columns = parsed.columns || 5;
      topic.theme = parsed.theme || 'lab';
      topic.items = parsed.items || defaultTopic.items;
    }
  } catch {}
});
</script>

<style scoped>
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.btn-back {
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.btn-back:hover {
  color: var(--accent);
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  margin-bottom: 2rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-group label {
  font-size: 0.9rem;
  color: var(--text-secondary);
}

.input {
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

.columns-select,
.theme-list {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.col-btn,
.theme-btn {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  border: 1px solid var(--border);
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.2s;
}

.col-btn.active,
.theme-btn.active {
  background: var(--accent);
  color: white;
  border-color: var(--accent);
}

.items-section {
  margin-bottom: 2rem;
}

.items-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.items-header h3 {
  font-size: 1rem;
}

.btn-add {
  background: var(--success);
  color: white;
  border: none;
  padding: 0.4rem 0.8rem;
  border-radius: 6px;
  font-size: 0.85rem;
  cursor: pointer;
}

.items-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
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

.btn-delete {
  background: transparent;
  color: #f85149;
  border: 1px solid #f85149;
  width: 28px;
  height: 28px;
  border-radius: 4px;
  font-size: 0.8rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-delete:hover {
  background: #f85149;
  color: white;
}

.empty {
  text-align: center;
  padding: 2rem;
  color: var(--text-secondary);
}

.actions {
  display: flex;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.btn-save,
.btn-reset {
  padding: 0.6rem 1.5rem;
  border-radius: 6px;
  font-size: 0.9rem;
  cursor: pointer;
  border: none;
}

.btn-save {
  background: var(--success);
  color: white;
}

.btn-save:hover {
  background: var(--success-hover);
}

.btn-reset {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  border: 1px solid var(--border);
}

.btn-reset:hover {
  border-color: var(--accent);
}

.saved-msg {
  color: var(--success);
  font-size: 0.9rem;
}
</style>
