<template>
  <div class="admin-post-edit">
    <div class="edit-header">
      <h1>{{ isEditing ? '编辑文章' : '新建文章' }}</h1>
      <router-link to="/admin/dashboard" class="btn-back">返回列表</router-link>
    </div>

    <form @submit.prevent="handleSubmit" class="edit-form">
      <div class="form-group">
        <label>标题</label>
        <input v-model="form.title" type="text" class="input" required placeholder="文章标题" />
      </div>

      <div class="form-group">
        <label>摘要</label>
        <input v-model="form.summary" type="text" class="input" placeholder="文章摘要（选填，显示在列表页）" />
      </div>

      <div class="form-group">
        <label>封面图片</label>
        <div class="cover-row">
          <input v-model="form.cover_image" type="text" class="input" placeholder="图片URL" />
          <label class="btn-upload">
            上传
            <input type="file" accept="image/*" hidden @change="handleCoverUpload" />
          </label>
        </div>
        <img v-if="form.cover_image" :src="form.cover_image" class="cover-preview" />
      </div>

      <div class="form-group">
        <label>正文内容（Markdown）</label>
        <textarea v-model="form.content" class="input textarea" rows="20" required placeholder="支持 Markdown 格式"></textarea>
      </div>

      <div class="form-group">
        <label>插入图片</label>
        <label class="btn-upload">
          选择图片上传
          <input type="file" accept="image/*" hidden @change="handleImageInsert" />
        </label>
        <p v-if="uploading" class="upload-status">上传中...</p>
      </div>

      <p v-if="error" class="error">{{ error }}</p>

      <div class="form-actions">
        <button type="submit" class="btn-save" :disabled="saving">
          {{ saving ? '保存中...' : '保存' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getPost, createPost, updatePost, uploadImage } from '../api';

const route = useRoute();
const router = useRouter();

const isEditing = computed(() => !!route.params.id);

const form = ref({
  title: '',
  content: '',
  summary: '',
  cover_image: '',
});

const saving = ref(false);
const uploading = ref(false);
const error = ref('');

onMounted(async () => {
  if (route.params.id) {
    try {
      const post = await getPost(Number(route.params.id));
      form.value = {
        title: post.title,
        content: post.content,
        summary: post.summary || '',
        cover_image: post.cover_image || '',
      };
    } catch {
      error.value = '文章不存在';
    }
  }
});

async function handleSubmit() {
  if (!form.value.title.trim() || !form.value.content.trim()) return;
  saving.value = true;
  error.value = '';
  try {
    if (isEditing.value) {
      await updatePost(Number(route.params.id), form.value);
    } else {
      await createPost(form.value);
    }
    router.push('/admin/dashboard');
  } catch (e: any) {
    error.value = e.response?.data?.error || '保存失败';
  } finally {
    saving.value = false;
  }
}

async function handleCoverUpload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  uploading.value = true;
  try {
    const { url } = await uploadImage(file);
    form.value.cover_image = url;
  } catch {
    alert('上传失败');
  } finally {
    uploading.value = false;
  }
}

async function handleImageInsert(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  uploading.value = true;
  try {
    const { url } = await uploadImage(file);
    const markdown = `![${file.name}](${url})`;
    const textarea = document.querySelector('.textarea') as HTMLTextAreaElement;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      form.value.content =
        form.value.content.substring(0, start) +
        markdown +
        form.value.content.substring(end);
    } else {
      form.value.content += '\n' + markdown + '\n';
    }
  } catch {
    alert('上传失败');
  } finally {
    uploading.value = false;
  }
}
</script>

<style scoped>
.edit-header {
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

.edit-form {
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
  padding: 0.75rem;
  color: var(--text-primary);
  font-size: 0.9rem;
}

.input:focus {
  outline: none;
  border-color: var(--accent);
}

.textarea {
  font-family: var(--font-mono);
  resize: vertical;
  min-height: 400px;
  line-height: 1.6;
}

.cover-row {
  display: flex;
  gap: 0.5rem;
}

.cover-row .input {
  flex: 1;
}

.cover-preview {
  max-width: 300px;
  border-radius: 6px;
  border: 1px solid var(--border);
  margin-top: 0.5rem;
}

.btn-upload {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border: 1px solid var(--border);
  padding: 0.6rem 1rem;
  border-radius: 6px;
  font-size: 0.85rem;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.2s;
}

.btn-upload:hover {
  border-color: var(--accent);
}

.upload-status {
  font-size: 0.85rem;
  color: var(--accent);
}

.error {
  color: #f85149;
  font-size: 0.85rem;
}

.form-actions {
  margin-top: 0.5rem;
}

.btn-save {
  background: var(--success);
  color: white;
  border: none;
  padding: 0.75rem 2rem;
  border-radius: 6px;
  font-size: 0.95rem;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-save:hover:not(:disabled) {
  background: var(--success-hover);
}

.btn-save:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
