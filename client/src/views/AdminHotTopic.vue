<template>
  <div class="admin-hot-topic">
    <div class="header">
      <h1>{{ isEditing ? '编辑话题' : '发布话题' }}</h1>
      <router-link to="/admin/dashboard" class="btn-back">返回后台</router-link>
    </div>

    <form @submit.prevent="handleSubmit" class="form">
      <div class="form-group">
        <label>话题标题</label>
        <input v-model="form.title" type="text" class="input" placeholder="如：实验室器材好感度" required />
      </div>

      <div class="form-group">
        <label>每行展示数量</label>
        <div class="columns-select">
          <button type="button" v-for="n in [3, 4, 5, 6]" :key="n"
            :class="['col-btn', { active: form.columns === n }]"
            @click="form.columns = n"
          >{{ n }} 列</button>
        </div>
      </div>

      <div class="form-group">
        <label>容器主题</label>
        <select v-model="form.theme" class="input">
          <option v-for="(t, key) in containerThemes" :key="key" :value="key">
            {{ t.icon }} {{ t.name }}
          </option>
        </select>
      </div>

      <div class="form-group">
        <label>快速填充模板</label>
        <div class="theme-list">
          <button type="button" v-for="t in templates" :key="t.id"
            class="theme-btn"
            @click="applyTemplate(t)"
          >{{ t.icon }} {{ t.name }}</button>
        </div>
      </div>

      <div class="form-group">
        <label>容器列表（{{ form.items.length }} 个）</label>
        <div class="items-list">
          <div v-for="(item, index) in form.items" :key="index" class="item-row">
            <span class="item-index">#{{ index + 1 }}</span>
            <input v-model="item.name" type="text" class="input item-input" placeholder="容器名称" />
            <button type="button" class="btn-delete" @click="removeItem(index)">✕</button>
          </div>
        </div>
        <button type="button" class="btn-add" @click="addItem">+ 添加容器</button>
      </div>

      <p v-if="error" class="error">{{ error }}</p>

      <div class="actions">
        <button type="submit" class="btn-save" :disabled="saving">
          {{ saving ? '保存中...' : '发布话题' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getHotTopic, createHotTopic, updateHotTopic } from '../api';
import { containerThemes, DEFAULT_THEME } from '../containerThemes';

const route = useRoute();
const router = useRouter();

const isEditing = computed(() => !!route.params.id);

const form = reactive({
  title: '',
  columns: 5,
  theme: DEFAULT_THEME,
  items: [{ name: '' }] as { name: string }[],
});

const saving = ref(false);
const error = ref('');

const templates = [
  { id: 'lab', name: '实验室器材', icon: '🧪', items: ['杯子', '试管', '烧杯', '量筒', '锥形瓶', '滴管', '酒精灯', '漏斗', '蒸发皿', '坩埚'] },
  { id: 'food', name: '美食', icon: '🍔', items: ['汉堡', '披萨', '寿司', '拉面', '炸鸡', '牛排', '蛋糕', '冰淇淋', '奶茶', '火锅'] },
  { id: 'animal', name: '动物', icon: '🐱', items: ['猫', '狗', '兔子', '仓鼠', '鹦鹉', '金鱼', '乌龟', '柯基', '布偶猫', '柴犬'] },
  { id: 'fruit', name: '水果', icon: '🍎', items: ['苹果', '香蕉', '葡萄', '草莓', '西瓜', '芒果', '桃子', '樱桃', '菠萝', '猕猴桃'] },
];

function applyTemplate(t: typeof templates[number]) {
  form.items = t.items.map(name => ({ name }));
}

function addItem() {
  form.items.push({ name: '' });
}

function removeItem(index: number) {
  form.items.splice(index, 1);
}

onMounted(async () => {
  if (route.params.id) {
    try {
      const topic = await getHotTopic(Number(route.params.id));
      form.title = topic.title;
      form.columns = topic.columns;
      form.theme = topic.theme || DEFAULT_THEME;
      form.items = topic.items.map(i => ({ name: i.name }));
    } catch {
      error.value = '话题不存在';
    }
  }
});

async function handleSubmit() {
  const validItems = form.items.filter(i => i.name.trim());
  if (!form.title.trim() || validItems.length === 0) {
    error.value = '请填写标题并至少添加一个容器';
    return;
  }
  saving.value = true;
  error.value = '';
  try {
    if (isEditing.value) {
      await updateHotTopic(Number(route.params.id), {
        title: form.title,
        columns: form.columns,
        theme: form.theme,
        items: validItems,
      });
    } else {
      await createHotTopic({
        title: form.title,
        columns: form.columns,
        theme: form.theme,
        items: validItems,
      });
    }
    router.push('/admin/dashboard');
  } catch (e: any) {
    error.value = e.response?.data?.error || '保存失败';
  } finally {
    saving.value = false;
  }
}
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

.form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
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

.col-btn {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  border: 1px solid var(--border);
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.2s;
}

.col-btn.active {
  background: var(--accent);
  color: white;
  border-color: var(--accent);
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

.error {
  color: #f85149;
  font-size: 0.85rem;
}

.actions {
  margin-top: 0.5rem;
}

.btn-save {
  background: var(--success);
  color: white;
  border: none;
  padding: 0.7rem 2rem;
  border-radius: 6px;
  font-size: 0.95rem;
  cursor: pointer;
}

.btn-save:hover:not(:disabled) {
  background: var(--success-hover);
}

.btn-save:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
