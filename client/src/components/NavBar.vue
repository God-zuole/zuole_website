<template>
  <nav class="navbar">
    <div class="navbar-inner">
      <router-link to="/" class="logo">ZUOLE</router-link>
      <div class="nav-links">
        <router-link to="/">首页</router-link>
        <router-link to="/about">关于</router-link>
        <span v-if="pageTitle" class="page-title">{{ pageTitle }}</span>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const pageTitle = computed(() => (route.meta.title as string) || '');
</script>

<style scoped>
.navbar {
  border-bottom: 1px solid var(--border);
  background: var(--bg-secondary);
  position: sticky;
  top: 0;
  z-index: 100;
}

.navbar-inner {
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 1rem;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.logo {
  font-weight: 700;
  font-size: 1.1rem;
  color: var(--accent);
  letter-spacing: 0.05em;
}

.logo:hover {
  text-decoration: none;
  color: var(--accent-hover);
}

.nav-links {
  display: flex;
  gap: 1.5rem;
}

.nav-links a {
  color: var(--text-secondary);
  font-size: 0.9rem;
  transition: color 0.2s;
}

.nav-links a:hover,
.nav-links a.router-link-active {
  color: var(--text-primary);
  text-decoration: none;
}

.page-title {
  color: var(--text-secondary);
  font-size: 0.85rem;
  opacity: 0.7;
}

.page-title::before {
  content: '/';
  margin-right: 0.6rem;
  opacity: 0.4;
}
</style>
