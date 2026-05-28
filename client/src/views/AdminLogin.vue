<template>
  <div class="admin-login">
    <div class="login-card">
      <h1 class="login-title">Admin Login</h1>
      <form @submit.prevent="handleLogin">
        <input
          v-model="password"
          type="password"
          placeholder="输入管理密码"
          class="input"
          autofocus
        />
        <p v-if="error" class="error">{{ error }}</p>
        <button type="submit" class="btn" :disabled="loading">
          {{ loading ? '验证中...' : '登录' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { adminLogin } from '../api';

const router = useRouter();
const password = ref('');
const error = ref('');
const loading = ref(false);

async function handleLogin() {
  if (!password.value.trim()) return;
  loading.value = true;
  error.value = '';
  try {
    const { token } = await adminLogin(password.value);
    localStorage.setItem('admin_token', token);
    router.push('/admin/dashboard');
  } catch (e: any) {
    error.value = e.response?.data?.error || '登录失败';
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.admin-login {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
}

.login-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 2rem;
  width: 100%;
  max-width: 360px;
}

.login-title {
  font-size: 1.5rem;
  margin-bottom: 1.5rem;
  text-align: center;
}

.input {
  width: 100%;
  background: var(--bg-primary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.75rem;
  color: var(--text-primary);
  font-size: 0.9rem;
  margin-bottom: 1rem;
}

.input:focus {
  outline: none;
  border-color: var(--accent);
}

.error {
  color: #f85149;
  font-size: 0.85rem;
  margin-bottom: 1rem;
}

.btn {
  width: 100%;
  background: var(--success);
  color: white;
  border: none;
  padding: 0.75rem;
  border-radius: 6px;
  font-size: 0.9rem;
  cursor: pointer;
  transition: background 0.2s;
}

.btn:hover:not(:disabled) {
  background: var(--success-hover);
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
