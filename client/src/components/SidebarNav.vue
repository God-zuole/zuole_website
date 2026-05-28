<template>
  <div class="sidebar-nav">
    <h3 class="nav-title">导航</h3>
    <div class="nav-list">
      <router-link to="/" class="nav-item">
        <span class="nav-icon">首页</span>
      </router-link>
      <router-link to="/about" class="nav-item">
        <span class="nav-icon">关于</span>
      </router-link>
      <router-link to="/admin" class="nav-item">
        <span class="nav-icon">管理</span>
      </router-link>
    </div>
  </div>
</template>

<style scoped>
.sidebar-nav {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1.25rem;
}

.nav-title {
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin-bottom: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.nav-list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.nav-item {
  display: block;
  padding: 0.5rem 0.75rem;
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 0.9rem;
  transition: background 0.2s;
  text-decoration: none;
}

.nav-item:hover {
  background: var(--bg-tertiary);
  text-decoration: none;
}

.nav-item.router-link-exact-active {
  background: var(--bg-tertiary);
  color: var(--accent);
}
</style>
