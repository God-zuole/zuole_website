<template>
  <div class="sidebar-profile">
    <div class="avatar">Z</div>
    <div class="profile-main">
      <h2 class="name">Zuole</h2>
      <p class="bio">记录学习与生活的点滴</p>
    </div>
    <div class="stats">
      <div class="stat">
        <span class="stat-value">{{ postCount }}</span>
        <span class="stat-label">文章</span>
      </div>
    </div>
    <div class="social-links">
      <a href="https://github.com/God-zuole" target="_blank" rel="noopener" class="social-link" title="GitHub">
        GitHub
      </a>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ postCount: number }>();
</script>

<style scoped>
.sidebar-profile {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1.5rem;
  text-align: center;
}

.avatar {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: var(--bg-tertiary);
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
  font-size: 1.1rem;
  margin-bottom: 0.25rem;
}

.bio {
  color: var(--text-secondary);
  font-size: 0.85rem;
  margin-bottom: 1rem;
}

.stats {
  display: flex;
  justify-content: center;
  gap: 1.5rem;
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--border);
}

.stat {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--accent);
  font-family: var(--font-mono);
}

.stat-label {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.social-links {
  display: flex;
  justify-content: center;
  gap: 0.75rem;
}

.social-link {
  font-size: 0.8rem;
  color: var(--text-secondary);
  padding: 0.3rem 0.8rem;
  border: 1px solid var(--border);
  border-radius: 4px;
  transition: all 0.2s;
}

.social-link:hover {
  color: var(--accent);
  border-color: var(--accent);
  text-decoration: none;
}

@media (max-width: 768px) {
  .sidebar-profile {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
    text-align: left;
  }
  .avatar {
    width: 40px;
    height: 40px;
    font-size: 1.1rem;
    margin: 0;
    flex-shrink: 0;
  }
  .profile-main {
    flex: 1;
    min-width: 0;
  }
  .name {
    font-size: 1rem;
    margin-bottom: 0.1rem;
  }
  .bio {
    font-size: 0.75rem;
    margin-bottom: 0;
  }
  .stats {
    display: none;
  }
  .social-links {
    flex-shrink: 0;
  }
}
</style>
