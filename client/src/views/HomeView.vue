<template>
  <div class="home">
    <SidebarProfile :post-count="total" />
    <div class="home-grid">
      <div class="home-left">
        <SidebarNav />
        <SidebarRecent :posts="recentPosts" />
      </div>
      <div class="home-right">
        <SidebarWidgets />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getPosts, type PostListItem } from '../api';
import SidebarProfile from '../components/SidebarProfile.vue';
import SidebarNav from '../components/SidebarNav.vue';
import SidebarRecent from '../components/SidebarRecent.vue';
import SidebarWidgets from '../components/SidebarWidgets.vue';

const recentPosts = ref<PostListItem[]>([]);
const total = ref(0);

async function loadRecent() {
  try {
    const res = await getPosts(1, 5);
    recentPosts.value = res.data;
    total.value = res.total;
  } catch {
    // ignore
  }
}

onMounted(loadRecent);
</script>

<style scoped>
.home {
  max-width: 860px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.home-grid {
  display: flex;
  gap: 1rem;
}

.home-left {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.home-right {
  flex: 1;
  min-width: 0;
}

@media (max-width: 600px) {
  .home-grid {
    flex-direction: column;
  }
}
</style>
