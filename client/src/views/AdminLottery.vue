<template>
  <div class="admin-lottery">
    <div class="page-header">
      <h1>彩票管理</h1>
      <router-link to="/admin/dashboard" class="btn-back">← 返回后台</router-link>
    </div>

    <!-- 操作区 -->
    <div class="action-bar">
      <div class="search-group">
        <input
          v-model="searchCode"
          type="text"
          placeholder="输入兑换码查询"
          class="search-input"
          maxlength="10"
          @keyup.enter="handleSearch"
        />
        <button class="btn-search" @click="handleSearch" :disabled="searching">查询</button>
      </div>
      <button class="btn-random" @click="handleGetRandom" :disabled="loadingRandom">
        {{ loadingRandom ? '获取中...' : '获取一个未兑换码' }}
      </button>
    </div>

    <!-- 查询结果 -->
    <div v-if="error" class="error-msg">{{ error }}</div>

    <div v-if="ticket" class="ticket-card">
      <div class="ticket-header">
        <div class="ticket-code-group">
          <span class="ticket-code">{{ ticket.redemption_code }}</span>
          <button class="btn-copy" @click="handleCopy" :title="copied ? '已复制' : '复制兑换码'">
            {{ copied ? '✅' : '📋' }}
          </button>
        </div>
        <span class="ticket-status" :class="{ redeemed: ticket.is_redeemed }">
          {{ ticket.is_redeemed ? '已兑换' : '未兑换' }}
        </span>
      </div>

      <div class="ticket-info">
        <div class="info-row">
          <span class="info-label">中奖号码</span>
          <span class="info-value winning-numbers">
            <span v-for="n in ticket.winning_numbers" :key="n" class="win-num">{{ n }}</span>
          </span>
        </div>
        <div class="info-row">
          <span class="info-label">中奖金额</span>
          <span class="info-value prize">¥{{ ticket.total_prize.toLocaleString() }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">弹珠号码</span>
          <span class="info-value grid-numbers">
            <span
              v-for="(n, i) in ticket.grid_numbers"
              :key="i"
              class="grid-num"
              :class="{ hit: ticket.winning_numbers.includes(n) }"
            >{{ n }}</span>
          </span>
        </div>
        <div class="info-row">
          <span class="info-label">弹珠奖金</span>
          <span class="info-value grid-prizes">
            <span
              v-for="(p, i) in ticket.prizes"
              :key="i"
              class="grid-prize"
              :class="{ hit: ticket.winning_numbers.includes(ticket.grid_numbers[i]) }"
            >¥{{ p }}</span>
          </span>
        </div>
      </div>

      <div v-if="!ticket.is_redeemed" class="ticket-actions">
        <button class="btn-redeem" @click="handleRedeem" :disabled="redeeming">
          {{ redeeming ? '核销中...' : '核销兑换' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { getRandomLotteryTicket, getLotteryByCode, redeemLottery, type LotteryTicket } from '../api';

const searchCode = ref('');
const ticket = ref<LotteryTicket | null>(null);
const error = ref('');
const searching = ref(false);
const loadingRandom = ref(false);
const redeeming = ref(false);
const copied = ref(false);

async function handleCopy() {
  if (!ticket.value) return;
  try {
    await navigator.clipboard.writeText(ticket.value.redemption_code);
    copied.value = true;
    setTimeout(() => { copied.value = false; }, 1500);
  } catch {
    // fallback
    const input = document.createElement('input');
    input.value = ticket.value.redemption_code;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
    copied.value = true;
    setTimeout(() => { copied.value = false; }, 1500);
  }
}

async function handleSearch() {
  const code = searchCode.value.trim().toUpperCase();
  if (!code) {
    error.value = '请输入兑换码';
    return;
  }
  error.value = '';
  ticket.value = null;
  searching.value = true;
  try {
    ticket.value = await getLotteryByCode(code);
  } catch (err: any) {
    error.value = err.response?.data?.error || '查询失败';
  } finally {
    searching.value = false;
  }
}

async function handleGetRandom() {
  error.value = '';
  ticket.value = null;
  loadingRandom.value = true;
  try {
    ticket.value = await getRandomLotteryTicket();
    searchCode.value = ticket.value.redemption_code;
  } catch (err: any) {
    error.value = err.response?.data?.error || '获取失败';
  } finally {
    loadingRandom.value = false;
  }
}

async function handleRedeem() {
  if (!ticket.value) return;
  if (!confirm(`确定核销兑换码 ${ticket.value.redemption_code} 吗？`)) return;
  error.value = '';
  redeeming.value = true;
  try {
    await redeemLottery(ticket.value.redemption_code);
    ticket.value.is_redeemed = true;
  } catch (err: any) {
    error.value = err.response?.data?.error || '核销失败';
  } finally {
    redeeming.value = false;
  }
}
</script>

<style scoped>
.admin-lottery {
  max-width: 700px;
  margin: 0 auto;
  padding: 2rem 1rem;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 2rem;
}

.page-header h1 {
  font-size: 1.4rem;
}

.btn-back {
  color: var(--text-secondary);
  text-decoration: none;
  font-size: 0.9rem;
}

.btn-back:hover {
  color: var(--accent);
}

/* 操作区 */
.action-bar {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.search-group {
  display: flex;
  gap: 0.5rem;
  flex: 1;
  min-width: 200px;
}

.search-input {
  flex: 1;
  padding: 0.5rem 0.75rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 0.9rem;
  font-family: var(--font-mono);
  text-transform: uppercase;
}

.search-input:focus {
  outline: none;
  border-color: var(--accent);
}

.btn-search {
  background: var(--accent);
  color: #fff;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.9rem;
  cursor: pointer;
}

.btn-search:hover:not(:disabled) {
  opacity: 0.9;
}

.btn-random {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border: 1px solid var(--border);
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.9rem;
  cursor: pointer;
  white-space: nowrap;
}

.btn-random:hover:not(:disabled) {
  border-color: var(--accent);
}

.btn-search:disabled,
.btn-random:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 错误 */
.error-msg {
  background: rgba(248, 81, 73, 0.1);
  border: 1px solid #f85149;
  color: #f85149;
  padding: 0.75rem 1rem;
  border-radius: 6px;
  margin-bottom: 1.5rem;
  font-size: 0.9rem;
}

/* 彩票卡片 */
.ticket-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 1.5rem;
}

.ticket-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--border);
}

.ticket-code {
  font-size: 1.3rem;
  font-weight: 700;
  font-family: var(--font-mono);
  letter-spacing: 0.1em;
  color: var(--accent);
}

.ticket-code-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.btn-copy {
  background: none;
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.25rem 0.5rem;
  cursor: pointer;
  font-size: 1rem;
  line-height: 1;
  transition: border-color 0.2s;
}

.btn-copy:hover {
  border-color: var(--accent);
}

.ticket-status {
  font-size: 0.85rem;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  background: rgba(35, 134, 54, 0.15);
  color: #3fb950;
  font-weight: 600;
}

.ticket-status.redeemed {
  background: rgba(248, 81, 73, 0.15);
  color: #f85149;
}

/* 信息行 */
.ticket-info {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.info-row {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
}

.info-label {
  min-width: 70px;
  font-size: 0.85rem;
  color: var(--text-secondary);
  padding-top: 0.2rem;
}

.info-value {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.winning-numbers .win-num {
  background: linear-gradient(135deg, #ffd700, #ff8c00);
  color: #000;
  font-weight: 700;
  font-family: var(--font-mono);
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
}

.prize {
  font-size: 1.4rem;
  font-weight: 700;
  color: #ffd700;
  font-family: var(--font-mono);
}

.grid-numbers .grid-num {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  font-family: var(--font-mono);
  font-size: 0.8rem;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--border);
}

.grid-numbers .grid-num.hit {
  background: rgba(255, 215, 0, 0.15);
  color: #ffd700;
  border-color: #ffd700;
  font-weight: 600;
}

.grid-prizes .grid-prize {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--text-secondary);
  background: var(--bg-tertiary);
  padding: 0.2rem 0.4rem;
  border-radius: 4px;
}

.grid-prizes .grid-prize.hit {
  color: #ffd700;
  background: rgba(255, 215, 0, 0.1);
  font-weight: 600;
}

/* 核销按钮 */
.ticket-actions {
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border);
}

.btn-redeem {
  background: var(--success);
  color: #fff;
  border: none;
  padding: 0.6rem 1.5rem;
  border-radius: 6px;
  font-size: 0.95rem;
  cursor: pointer;
  font-weight: 600;
}

.btn-redeem:hover:not(:disabled) {
  opacity: 0.9;
}

.btn-redeem:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 移动端 */
@media (max-width: 500px) {
  .action-bar {
    flex-direction: column;
  }

  .info-row {
    flex-direction: column;
    gap: 0.3rem;
  }

  .info-label {
    min-width: auto;
  }
}
</style>
