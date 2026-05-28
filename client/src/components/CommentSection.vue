<template>
  <section class="comments">
    <h3 class="comments-title">💬 留言区</h3>

    <form class="comment-form" @submit.prevent="submitComment">
      <input
        v-model="nickname"
        type="text"
        placeholder="昵称（选填）"
        class="input"
        maxlength="50"
      />
      <textarea
        v-model="content"
        placeholder="说点什么..."
        class="input textarea"
        rows="3"
        required
      ></textarea>
      <button type="submit" class="btn-submit" :disabled="submitting || !content.trim()">
        {{ submitting ? '提交中...' : '提交留言' }}
      </button>
    </form>

    <div v-if="loading" class="loading">加载留言中...</div>
    <div v-else-if="comments.length === 0" class="empty">暂无留言，来说点什么吧</div>
    <div v-else class="comment-list">
      <div v-for="comment in comments" :key="comment.id" class="comment-item">
        <div class="comment-header">
          <span class="comment-nickname">{{ comment.nickname }}</span>
          <span class="comment-time">{{ formatTime(comment.created_at) }}</span>
        </div>
        <p class="comment-content">{{ comment.content }}</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getComments, createComment, type Comment } from '../api';

const props = defineProps<{ postId: number }>();

const comments = ref<Comment[]>([]);
const nickname = ref('');
const content = ref('');
const loading = ref(true);
const submitting = ref(false);

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  return date.toLocaleDateString('zh-CN');
}

async function loadComments() {
  loading.value = true;
  try {
    comments.value = await getComments(props.postId);
  } finally {
    loading.value = false;
  }
}

async function submitComment() {
  if (!content.value.trim()) return;
  submitting.value = true;
  try {
    await createComment(props.postId, nickname.value || 'Anonymous', content.value);
    content.value = '';
    await loadComments();
  } finally {
    submitting.value = false;
  }
}

onMounted(loadComments);
</script>

<style scoped>
.comments {
  margin-top: 3rem;
  padding-top: 2rem;
  border-top: 1px solid var(--border);
}

.comments-title {
  font-size: 1.25rem;
  margin-bottom: 1.5rem;
}

.comment-form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 2rem;
}

.input {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.75rem;
  color: var(--text-primary);
  font-size: 0.9rem;
  transition: border-color 0.2s;
}

.input:focus {
  outline: none;
  border-color: var(--accent);
}

.textarea {
  resize: vertical;
  min-height: 80px;
}

.btn-submit {
  align-self: flex-end;
  background: var(--success);
  color: white;
  border: none;
  padding: 0.6rem 1.5rem;
  border-radius: 6px;
  font-size: 0.9rem;
  transition: background 0.2s;
}

.btn-submit:hover:not(:disabled) {
  background: var(--success-hover);
}

.btn-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.comment-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.comment-item {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1rem;
  border-left: 3px solid var(--accent);
}

.comment-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.5rem;
}

.comment-nickname {
  font-size: 0.875rem;
  color: var(--accent);
  font-weight: 500;
}

.comment-time {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.comment-content {
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--text-primary);
}

.loading,
.empty {
  text-align: center;
  padding: 1.5rem;
  color: var(--text-secondary);
}
</style>
