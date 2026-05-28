<template>
  <div class="about">
    <div class="avatar-container">
      <div class="avatar">Z</div>
    </div>
    <h1 class="name">Zuole</h1>
    <p class="bio">个人简介</p>
    <div class="links">
      <a href="https://github.com/God-zuole" target="_blank" rel="noopener">GitHub</a>
    </div>
  </div>
</template>

<style scoped>
.about {
  text-align: center;
  padding: 3rem 0;
}

.avatar-container {
  margin-bottom: 1.5rem;
}

.avatar {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  background: var(--bg-secondary);
  border: 2px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2.5rem;
  font-weight: 700;
  color: var(--accent);
  margin: 0 auto;
}

.name {
  font-size: 1.75rem;
  margin-bottom: 0.5rem;
}

.bio {
  color: var(--text-secondary);
  margin-bottom: 1.5rem;
  max-width: 480px;
  margin-left: auto;
  margin-right: auto;
}

.links {
  display: flex;
  gap: 1.5rem;
  justify-content: center;
}

.links a {
  color: var(--accent);
  font-size: 0.9rem;
  padding: 0.5rem 1rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  transition: border-color 0.2s;
}

.links a:hover {
  border-color: var(--accent);
  text-decoration: none;
}
</style>
