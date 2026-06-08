<template>
  <div class="home">
    <aside class="sidebar">
      <SidebarProfile :post-count="total" />
      <SidebarNav />
      <SidebarRecent :posts="recentPosts" />
    </aside>
    <main class="main-area">
      <h1 class="page-title">最新博文</h1>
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
    </main>
    <aside class="sidebar-right">
      <SidebarWidgets />
    </aside>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getPosts, type PostListItem } from '../api';
import PostCard from '../components/PostCard.vue';
import SidebarProfile from '../components/SidebarProfile.vue';
import SidebarNav from '../components/SidebarNav.vue';
import SidebarRecent from '../components/SidebarRecent.vue';
import SidebarWidgets from '../components/SidebarWidgets.vue';

const posts = ref<PostListItem[]>([]);
const recentPosts = ref<PostListItem[]>([]);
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
    if (page.value === 1) {
      recentPosts.value = res.data.slice(0, 5);
    }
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
.home {
  display: flex;
  gap: 1.5rem;
  align-items: flex-start;
}

.sidebar {
  width: 260px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  position: sticky;
  top: 72px;
}

.main-area {
  flex: 1;
  min-width: 0;
}

.sidebar-right {
  width: 220px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  position: sticky;
  top: 72px;
}

.page-title {
  font-size: 1.5rem;
  margin-bottom: 1.5rem;
  color: var(--text-primary);
}

.post-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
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

@media (max-width: 1024px) {
  .home {
    flex-wrap: wrap;
  }
  .sidebar-right {
    width: 100%;
    position: static;
  }
  .sidebar-right :deep(.widget-list) {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .sidebar-right :deep(.widget-card) {
    flex: 1;
    min-width: 140px;
  }
}

@media (max-width: 768px) {
  .home {
    flex-direction: column;
  }
  .sidebar {
    width: 100%;
    position: static;
    flex-direction: column;
    gap: 0.75rem;
  }
  /* 导航在手机上跟顶部栏重复，隐藏 */
  .sidebar :deep(.sidebar-nav) {
    display: none;
  }
  /* 最近文章跟博文列表重复，隐藏 */
  .sidebar :deep(.sidebar-recent) {
    display: none;
  }
  .sidebar-right {
    width: 100%;
    position: static;
  }
  .sidebar-right :deep(.widget-list) {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 0.5rem;
  }
}
</style>
