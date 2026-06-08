import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
    },
    {
      path: '/post/:id',
      name: 'post',
      component: () => import('../views/PostView.vue'),
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('../views/AboutView.vue'),
    },
    {
      path: '/games/favorability',
      name: 'favorability',
      component: () => import('../views/FavorabilityRanking.vue'),
      meta: { title: '好感度排序' },
    },
    {
      path: '/games/scratch-card',
      name: 'scratch-card',
      component: () => import('../views/ScratchCard.vue'),
      meta: { title: '超级弹珠' },
    },
    {
      path: '/games/wheel-spinner',
      name: 'wheel-spinner',
      component: () => import('../views/WheelSpinner.vue'),
      meta: { title: '转盘抽奖' },
    },
    {
      path: '/admin',
      name: 'admin-login',
      component: () => import('../views/AdminLogin.vue'),
    },
    {
      path: '/admin/dashboard',
      name: 'admin-dashboard',
      component: () => import('../views/AdminDashboard.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/admin/posts/new',
      name: 'admin-post-new',
      component: () => import('../views/AdminPostEdit.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/admin/posts/:id/edit',
      name: 'admin-post-edit',
      component: () => import('../views/AdminPostEdit.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/admin/hot-topic',
      name: 'admin-hot-topic-new',
      component: () => import('../views/AdminHotTopic.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/admin/hot-topic/:id/edit',
      name: 'admin-hot-topic-edit',
      component: () => import('../views/AdminHotTopic.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/admin/lottery',
      name: 'admin-lottery',
      component: () => import('../views/AdminLottery.vue'),
      meta: { requiresAuth: true },
    },
  ],
});

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !localStorage.getItem('admin_token')) {
    return { name: 'admin-login' };
  }
});

export default router;
