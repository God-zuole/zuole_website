<template>
  <div class="about">
    <div class="about-header">
      <div class="avatar">Z</div>
      <h1 class="name">Zuole</h1>
      <p class="bio">记录学习与生活的点滴</p>
      <div class="links">
        <a href="https://github.com/God-zuole" target="_blank" rel="noopener">GitHub</a>
      </div>
    </div>
    <h2 class="section-title">博文</h2>
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="posts.length === 0" class="empty">暂无文章</div>
    <div v-else class="post-list">
      <PostCard v-for="post in posts" :key="post.id" :post="post" />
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
import { getPosts, type PostListItem } from '../api';
import PostCard from '../components/PostCard.vue';

const posts = ref<PostListItem[]>([]);
const page = ref(1);
const total = ref(0);
const loading = ref(true);
const pageSize = 10;
const totalPages = ref(0);

async function loadPosts() {
  loading.value = true;
  try {
    const res = await getPosts(page.value, pageSize);
    posts.value = res.data;
    total.value = res.total;
    totalPages.value = Math.ceil(res.total / pageSize);
  } finally {
    loading.value = false;
  }
}

function changePage(p: number) {
  page.value = p;
  loadPosts();
}

onMounted(loadPosts);
</script>

<style scoped>
.about {
  max-width: 720px;
  margin: 0 auto;
}

.about-header {
  text-align: center;
  padding: 2rem 0 2.5rem;
}

.avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: var(--bg-secondary);
  border: 2px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
  font-weight: 700;
  color: var(--accent);
  margin: 0 auto 1rem;
}

.name {
  font-size: 1.5rem;
  margin-bottom: 0.25rem;
}

.bio {
  color: var(--text-secondary);
  font-size: 0.9rem;
  margin-bottom: 1rem;
}

.links {
  display: flex;
  gap: 1rem;
  justify-content: center;
}

.links a {
  color: var(--accent);
  font-size: 0.85rem;
  padding: 0.4rem 1rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  transition: border-color 0.2s;
}

.links a:hover {
  border-color: var(--accent);
  text-decoration: none;
}

.section-title {
  font-size: 1.25rem;
  margin-bottom: 1rem;
  color: var(--text-primary);
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--border);
}

.post-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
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
  margin-top: 1.5rem;
}

.pagination button {
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border);
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.875rem;
  transition: border-color 0.2s;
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

@media (max-width: 600px) {
  .about-header {
    padding: 1.5rem 0 2rem;
  }
  .avatar {
    width: 64px;
    height: 64px;
    font-size: 1.5rem;
  }
}
</style>
