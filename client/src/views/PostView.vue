<template>
  <div class="post-view">
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="!post" class="empty">文章不存在</div>
    <article v-else>
      <header class="post-header">
        <h1 class="post-title">{{ post.title }}</h1>
        <span class="post-date">{{ formatDate(post.created_at) }}</span>
      </header>
      <div class="post-content" v-html="renderedContent"></div>
      <CommentSection :post-id="post.id" />
    </article>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { marked } from 'marked';
import { getPost, type Post } from '../api';
import CommentSection from '../components/CommentSection.vue';

const route = useRoute();
const post = ref<Post | null>(null);
const loading = ref(true);

const renderedContent = computed(() => {
  if (!post.value) return '';
  return marked(post.value.content) as string;
});

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

onMounted(async () => {
  try {
    const id = Number(route.params.id);
    post.value = await getPost(id);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.post-header {
  margin-bottom: 2rem;
}

.post-title {
  font-size: 2rem;
  margin-bottom: 0.5rem;
}

.post-date {
  font-size: 0.875rem;
  color: var(--text-secondary);
  font-family: var(--font-mono);
}

.post-content {
  line-height: 1.8;
  font-size: 1rem;
}

.post-content :deep(h1),
.post-content :deep(h2),
.post-content :deep(h3) {
  margin-top: 2rem;
  margin-bottom: 1rem;
}

.post-content :deep(p) {
  margin-bottom: 1rem;
}

.post-content :deep(img) {
  border-radius: 8px;
  border: 1px solid var(--border);
  margin: 1rem 0;
}

.post-content :deep(blockquote) {
  border-left: 3px solid var(--accent);
  padding-left: 1rem;
  color: var(--text-secondary);
  margin: 1rem 0;
}

.post-content :deep(ul),
.post-content :deep(ol) {
  padding-left: 1.5rem;
  margin-bottom: 1rem;
}

.loading,
.empty {
  text-align: center;
  padding: 3rem;
  color: var(--text-secondary);
}
</style>
