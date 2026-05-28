<template>
  <div class="sidebar-recent">
    <h3 class="recent-title">最近文章</h3>
    <div v-if="posts.length === 0" class="empty">暂无文章</div>
    <div v-else class="recent-list">
      <router-link
        v-for="post in posts"
        :key="post.id"
        :to="`/post/${post.id}`"
        class="recent-item"
      >
        <span class="recent-title-text">{{ post.title }}</span>
        <span class="recent-date">{{ formatDate(post.created_at) }}</span>
      </router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PostListItem } from '../api';

defineProps<{ posts: PostListItem[] }>();

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric',
  });
}
</script>

<style scoped>
.sidebar-recent {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1.25rem;
}

.recent-title {
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin-bottom: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.recent-item {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 0.5rem 0.75rem;
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 0.85rem;
  transition: background 0.2s;
  text-decoration: none;
  gap: 0.5rem;
}

.recent-item:hover {
  background: var(--bg-tertiary);
  text-decoration: none;
}

.recent-title-text {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recent-date {
  font-size: 0.75rem;
  color: var(--text-secondary);
  font-family: var(--font-mono);
  flex-shrink: 0;
}

.empty {
  color: var(--text-secondary);
  font-size: 0.85rem;
  padding: 0.5rem 0;
}
</style>
