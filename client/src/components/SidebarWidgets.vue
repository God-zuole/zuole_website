<template>
  <div class="sidebar-widgets">
    <h3 class="widgets-title">小工具</h3>
    <div class="widget-list">
      <component
        v-for="widget in widgets"
        :key="widget.name"
        :is="widget.route ? 'router-link' : 'div'"
        :to="widget.route"
        class="widget-card"
        :class="{ disabled: !widget.ready }"
      >
        <div class="widget-icon">{{ widget.icon }}</div>
        <div class="widget-info">
          <span class="widget-name">{{ widget.name }}</span>
          <span class="widget-desc">{{ widget.desc }}</span>
        </div>
        <span v-if="!widget.ready" class="widget-badge">开发中</span>
      </component>
    </div>
  </div>
</template>

<script setup lang="ts">
const widgets = [
  { name: '好感度排名', desc: '给容器打分排名', icon: '🏆', ready: true, route: '/games/favorability' },
  { name: '刮刮乐', desc: '刮彩票碰运气', icon: '🎫', ready: true, route: '/games/scratch-card' },
  { name: '大转盘', desc: '随机选人转盘', icon: '🎡', ready: true, route: '/games/wheel-spinner' },
  { name: '贪吃蛇', desc: '经典小游戏', icon: '🐍', ready: false },
  { name: '计算器', desc: '在线计算器', icon: '🧮', ready: false },
  { name: 'Markdown 预览', desc: '实时预览编辑器', icon: '📝', ready: false },
  { name: 'JSON 格式化', desc: 'JSON 美化工具', icon: '🔧', ready: false },
];
</script>

<style scoped>
.sidebar-widgets {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1.25rem;
}

.widgets-title {
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin-bottom: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.widget-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.widget-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: 6px;
  background: var(--bg-tertiary);
  border: 1px solid transparent;
  transition: all 0.2s;
  cursor: pointer;
  text-decoration: none;
  color: inherit;
}

.widget-card:hover {
  border-color: var(--accent);
  text-decoration: none;
}

.widget-card.disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.widget-card.disabled:hover {
  border-color: transparent;
}

.widget-icon {
  font-size: 1.5rem;
  flex-shrink: 0;
}

.widget-info {
  flex: 1;
  min-width: 0;
}

.widget-name {
  display: block;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-primary);
}

.widget-desc {
  display: block;
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.widget-badge {
  font-size: 0.65rem;
  color: var(--accent);
  background: rgba(88, 166, 255, 0.1);
  padding: 0.15rem 0.5rem;
  border-radius: 10px;
  flex-shrink: 0;
}
</style>
