<template>
  <div class="admin-dashboard">
    <div class="dashboard-header">
      <h1>管理后台</h1>
      <div class="header-actions">
        <router-link to="/admin/hot-topic" class="btn-hot-topic">+ 发布话题</router-link>
        <router-link to="/admin/posts/new" class="btn-new">+ 新建文章</router-link>
      </div>
    </div>

    <!-- Pending Topics Section -->
    <h2 class="section-title">待审核话题</h2>
    <div v-if="loadingPending" class="loading">加载中...</div>
    <div v-else-if="pendingTopics.length === 0" class="empty">暂无待审核话题</div>
    <div v-else class="post-list">
      <div v-for="topic in pendingTopics" :key="topic.id" class="post-item pending-item">
        <div class="post-info">
          <h3 class="post-title" @click="previewTopic(topic.id)" style="cursor:pointer; color:var(--accent)">
            {{ topic.title }}
          </h3>
          <span class="post-date">{{ topic.columns }} 列 · {{ formatDate(topic.created_at) }}</span>
        </div>
        <div class="post-actions">
          <button class="btn-preview" @click="previewTopic(topic.id)">预览</button>
          <button class="btn-approve" @click="handleReview(topic.id, 'approved')">通过</button>
          <button class="btn-reject" @click="handleReview(topic.id, 'rejected')">拒绝</button>
        </div>
      </div>
    </div>

    <!-- Hot Topics Section -->
    <h2 class="section-title" style="margin-top: 2rem;">热门话题</h2>
    <div v-if="loadingTopics" class="loading">加载中...</div>
    <div v-else-if="hotTopics.length === 0" class="empty">暂无话题</div>
    <div v-else class="post-list">
      <div v-for="topic in hotTopics" :key="topic.id" class="post-item">
        <div class="post-info">
          <h3 class="post-title">{{ topic.title }}</h3>
          <span class="post-date">{{ topic.columns }} 列 · {{ formatDate(topic.created_at) }}</span>
        </div>
        <div class="post-actions">
          <router-link :to="`/admin/hot-topic/${topic.id}/edit`" class="btn-edit">编辑</router-link>
          <button class="btn-delete" @click="handleDeleteTopic(topic.id)">删除</button>
        </div>
      </div>
    </div>

    <!-- Posts Section -->
    <h2 class="section-title" style="margin-top: 2rem;">文章管理</h2>
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="posts.length === 0" class="empty">暂无文章</div>
    <div v-else class="post-list">
      <div v-for="post in posts" :key="post.id" class="post-item">
        <div class="post-info">
          <h3 class="post-title">{{ post.title }}</h3>
          <span class="post-date">{{ formatDate(post.created_at) }}</span>
        </div>
        <div class="post-actions">
          <router-link :to="`/admin/posts/${post.id}/edit`" class="btn-edit">编辑</router-link>
          <button class="btn-delete" @click="handleDeletePost(post.id)">删除</button>
        </div>
      </div>
    </div>

    <div v-if="totalPages > 1" class="pagination">
      <button :disabled="page <= 1" @click="changePage(page - 1)">上一页</button>
      <span class="page-info">{{ page }} / {{ totalPages }}</span>
      <button :disabled="page >= totalPages" @click="changePage(page + 1)">下一页</button>
    </div>

    <!-- Preview Modal -->
    <div v-if="previewData" class="modal-overlay" @click.self="previewData = null">
      <div class="modal">
        <h3 class="modal-title">话题预览</h3>
        <div class="preview-scoring-area">
          <div class="preview-title">{{ previewData.title }}</div>
          <div class="preview-grid" :style="{ display: 'grid', 'grid-template-columns': `repeat(${previewData.columns}, 1fr)`, gap: '1rem' }">
            <div v-for="item in previewData.items" :key="item.name" class="preview-item">
              <div class="preview-container">
                <svg viewBox="0 0 80 120" class="preview-svg">
                  <path d="M15,20 L10,100 Q10,110 20,110 L60,110 Q70,110 70,100 L65,20 Z"
                    fill="none" stroke="#30363d" stroke-width="2" />
                  <rect x="10" y="20" width="60" height="90" rx="0"
                    :fill="item.fill_color || previewData.fill_color || '#58a6ff'" opacity="0.5" />
                  <text x="40" y="70" text-anchor="middle" fill="#e6edf3" font-size="14" font-weight="bold">
                    {{ item.name }}
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn-close" @click="previewData = null">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getPosts, deletePost, getHotTopics, getPendingHotTopics, getHotTopic, deleteHotTopic, reviewHotTopic, type PostListItem, type HotTopicListItem, type HotTopic } from '../api';

const posts = ref<PostListItem[]>([]);
const hotTopics = ref<HotTopicListItem[]>([]);
const pendingTopics = ref<HotTopicListItem[]>([]);
const previewData = ref<HotTopic | null>(null);
const page = ref(1);
const loading = ref(true);
const loadingTopics = ref(true);
const loadingPending = ref(true);
const totalPages = ref(0);

async function loadPosts() {
  loading.value = true;
  try {
    const res = await getPosts(page.value, 20);
    posts.value = res.data;
    totalPages.value = Math.ceil(res.total / 20);
  } finally {
    loading.value = false;
  }
}

async function loadHotTopics() {
  loadingTopics.value = true;
  try {
    hotTopics.value = await getHotTopics();
  } finally {
    loadingTopics.value = false;
  }
}

async function loadPendingTopics() {
  loadingPending.value = true;
  try {
    pendingTopics.value = await getPendingHotTopics();
  } finally {
    loadingPending.value = false;
  }
}

async function previewTopic(id: number) {
  try {
    previewData.value = await getHotTopic(id);
  } catch {
    alert('加载失败');
  }
}

function changePage(p: number) {
  page.value = p;
  loadPosts();
}

async function handleDeletePost(id: number) {
  if (!confirm('确定删除这篇文章吗？')) return;
  try {
    await deletePost(id);
    await loadPosts();
  } catch {
    alert('删除失败');
  }
}

async function handleDeleteTopic(id: number) {
  if (!confirm('确定删除这个话题吗？')) return;
  try {
    await deleteHotTopic(id);
    await loadHotTopics();
  } catch {
    alert('删除失败');
  }
}

async function handleReview(id: number, status: 'approved' | 'rejected') {
  const msg = status === 'approved' ? '通过' : '拒绝';
  if (!confirm(`确定${msg}这个话题吗？`)) return;
  try {
    await reviewHotTopic(id, status);
    await loadPendingTopics();
    if (status === 'approved') await loadHotTopics();
    if (previewData.value?.id === id) previewData.value = null;
  } catch {
    alert('操作失败');
  }
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN');
}

onMounted(() => {
  loadPosts();
  loadHotTopics();
  loadPendingTopics();
});
</script>

<style scoped>
.dashboard-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.section-title {
  font-size: 1.1rem;
  margin-bottom: 1rem;
  color: var(--text-secondary);
}

.header-actions {
  display: flex;
  gap: 0.75rem;
}

.btn-hot-topic {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.9rem;
  text-decoration: none;
  border: 1px solid var(--border);
}

.btn-hot-topic:hover {
  border-color: var(--accent);
  text-decoration: none;
}

.btn-new {
  background: var(--success);
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.9rem;
  text-decoration: none;
}

.btn-new:hover {
  background: var(--success-hover);
  text-decoration: none;
}

.post-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.post-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1rem 1.25rem;
}

.pending-item {
  border-left: 3px solid #d29922;
}

.post-info {
  flex: 1;
}

.post-title {
  font-size: 1rem;
  margin-bottom: 0.25rem;
}

.post-date {
  font-size: 0.8rem;
  color: var(--text-secondary);
  font-family: var(--font-mono);
}

.post-actions {
  display: flex;
  gap: 0.5rem;
}

.btn-edit {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border: 1px solid var(--border);
  padding: 0.4rem 0.8rem;
  border-radius: 4px;
  font-size: 0.85rem;
  text-decoration: none;
}

.btn-edit:hover {
  border-color: var(--accent);
  text-decoration: none;
}

.btn-preview {
  background: var(--bg-tertiary);
  color: var(--accent);
  border: 1px solid var(--accent);
  padding: 0.4rem 0.8rem;
  border-radius: 4px;
  font-size: 0.85rem;
  cursor: pointer;
}

.btn-preview:hover {
  background: var(--accent);
  color: white;
}

.btn-approve {
  background: var(--success);
  color: white;
  border: none;
  padding: 0.4rem 0.8rem;
  border-radius: 4px;
  font-size: 0.85rem;
  cursor: pointer;
}

.btn-approve:hover {
  background: var(--success-hover);
}

.btn-reject {
  background: transparent;
  color: #f85149;
  border: 1px solid #f85149;
  padding: 0.4rem 0.8rem;
  border-radius: 4px;
  font-size: 0.85rem;
  cursor: pointer;
}

.btn-reject:hover {
  background: #f85149;
  color: white;
}

.btn-delete {
  background: transparent;
  color: #f85149;
  border: 1px solid #f85149;
  padding: 0.4rem 0.8rem;
  border-radius: 4px;
  font-size: 0.85rem;
  cursor: pointer;
}

.btn-delete:hover {
  background: #f85149;
  color: white;
}

.loading,
.empty {
  text-align: center;
  padding: 2rem;
  color: var(--text-secondary);
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  margin-top: 2rem;
}

.pagination button {
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border);
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.875rem;
}

.pagination button:hover:not(:disabled) {
  border-color: var(--accent);
}

.pagination button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.page-info {
  font-family: var(--font-mono);
  font-size: 0.875rem;
  color: var(--text-secondary);
}

/* Preview Modal */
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
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.modal-title {
  font-size: 1.1rem;
}

.preview-scoring-area {
  background: var(--bg-primary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1.5rem;
  min-width: 400px;
}

.preview-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--accent);
  text-align: center;
  margin-bottom: 1.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--border);
}

.preview-grid {
  width: 100%;
}

.preview-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.preview-container {
  width: 80px;
  height: 120px;
}

.preview-svg {
  width: 100%;
  height: 100%;
}

.modal-actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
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
</style>
