<template>
  <router-link :to="`/post/${post.id}`" class="post-card">
    <div class="post-card-body">
      <h2 class="post-title">{{ post.title }}</h2>
      <p class="post-summary" v-if="post.summary">{{ post.summary }}</p>
      <span class="post-date">{{ formatDate(post.created_at) }}</span>
    </div>
    <img
      v-if="post.cover_image"
      :src="post.cover_image"
      :alt="post.title"
      class="post-cover"
    />
  </router-link>
</template>

<script setup lang="ts">
import type { PostListItem } from '../api';

defineProps<{ post: PostListItem }>();

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
</script>

<style scoped>
.post-card {
  display: flex;
  gap: 1.5rem;
  padding: 1.5rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  transition: border-color 0.2s, transform 0.2s;
  color: inherit;
  text-decoration: none;
}

.post-card:hover {
  border-color: var(--accent);
  transform: translateY(-2px);
  text-decoration: none;
}

.post-card-body {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.post-title {
  font-size: 1.25rem;
  margin-bottom: 0.5rem;
  color: var(--text-primary);
}

.post-summary {
  color: var(--text-secondary);
  font-size: 0.9rem;
  margin-bottom: 0.75rem;
  flex: 1;
}

.post-date {
  font-size: 0.8rem;
  color: var(--text-secondary);
  font-family: var(--font-mono);
}

.post-cover {
  width: 160px;
  height: 100px;
  object-fit: cover;
  border-radius: 6px;
  flex-shrink: 0;
}

@media (max-width: 600px) {
  .post-card {
    flex-direction: column-reverse;
    padding: 1rem;
    gap: 0.75rem;
  }
  .post-title {
    font-size: 1.1rem;
  }
  .post-cover {
    width: 100%;
    height: 160px;
  }
}
</style>
