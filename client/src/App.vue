<template>
  <div class="app">
    <NavBar />
    <main class="main-content">
      <router-view />
    </main>
    <footer class="footer">
      <p>&copy; {{ new Date().getFullYear() }} Zuole</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import NavBar from './components/NavBar.vue';
</script>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.main-content {
  flex: 1;
  max-width: 1100px;
  width: 100%;
  margin: 0 auto;
  padding: 2rem 1rem;
}
.footer {
  text-align: center;
  padding: 2rem;
  color: #8b949e;
  font-size: 0.875rem;
  border-top: 1px solid #30363d;
}

@media (max-width: 768px) {
  .main-content {
    padding: 1rem 0.75rem;
  }
}
</style>
