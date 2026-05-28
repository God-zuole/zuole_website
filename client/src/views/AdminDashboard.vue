<template>
  <div class="admin-dashboard">
    <div class="dashboard-header">
      <h1>管理后台</h1>
      <div class="header-actions">
        <router-link to="/admin/hot-topic" class="btn-hot-topic">热门话题管理</router-link>
        <router-link to="/admin/posts/new" class="btn-new">+ 新建文章</router-link>
      </div>
    </div>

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
          <button class="btn-delete" @click="handleDelete(post.id)">删除</button>
        </div>
      </div>
    </div>

    <div v-if="totalPages > 1" class="pagination">
      <button :disabled="page <= 1" @click="changePage(page - 1)">上一页</button>
      <span class="page-info">{{ page }} / {{ totalPages }}</span>
      <button :disabled="page >= totalPages" @click="changePage(page + 1)">下一页</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getPosts, deletePost, type PostListItem } from '../api';

const posts = ref<PostListItem[]>([]);
const page = ref(1);
const loading = ref(true);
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

function changePage(p: number) {
  page.value = p;
  loadPosts();
}

async function handleDelete(id: number) {
  if (!confirm('确定删除这篇文章吗？')) return;
  try {
    await deletePost(id);
    await loadPosts();
  } catch {
    alert('删除失败');
  }
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN');
}

onMounted(loadPosts);
</script>

<style scoped>
.dashboard-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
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
  padding: 3rem;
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
</style>
