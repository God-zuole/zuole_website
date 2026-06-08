/**
 * 彩票种子数据脚本
 * 生成 100 张彩票，总中奖金额 ≤ 1000 元
 *
 * 运行: npx tsx seed-lottery.ts
 */
import pool from './src/db';

const PRIZE_TIERS = [10, 20, 30, 50, 100, 200, 500, 1000, 5000, 300000];
// 实际中奖使用的档位 (≤1000元预算内)
const WIN_PRIZE_TIERS = [10, 20, 30, 50, 100, 200, 500, 1000];
const TICKET_COUNT = 100;
const MAX_TOTAL_WINNINGS = 1000;

// 生成 10 位随机兑换码 (大写字母+数字)
function genCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 10; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// 从 1-40 中随机选 n 个不重复数字
function pickNumbers(n: number): number[] {
  const pool_ = Array.from({ length: 40 }, (_, i) => i + 1);
  for (let i = pool_.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool_[i], pool_[j]] = [pool_[j], pool_[i]];
  }
  return pool_.slice(0, n);
}

// Fisher-Yates 洗牌
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface TicketData {
  redemption_code: string;
  winning_numbers: number[];
  grid_numbers: number[];
  prizes: number[];
  total_prize: number;
}

async function seed() {
  console.log('开始生成彩票种子数据...');

  // 1. 生成 100 张彩票的号码
  const tickets: TicketData[] = [];
  for (let i = 0; i < TICKET_COUNT; i++) {
    const winningNumbers = pickNumbers(2);
    const gridNumbers = pickNumbers(20);

    // 计算命中数
    const matchCount = gridNumbers.filter(n => winningNumbers.includes(n)).length;

    tickets.push({
      redemption_code: genCode(),
      winning_numbers: winningNumbers,
      grid_numbers: gridNumbers,
      prizes: new Array(20).fill(0), // 稍后分配
      total_prize: 0,
    });
  }

  // 2. 统计总命中弹珠数并收集所有命中弹珠
  interface MatchInfo { ticketIdx: number; marbleIdx: number; }
  const allMatches: MatchInfo[] = [];

  for (let ti = 0; ti < tickets.length; ti++) {
    const t = tickets[ti];
    for (let mi = 0; mi < 20; mi++) {
      if (t.winning_numbers.includes(t.grid_numbers[mi])) {
        allMatches.push({ ticketIdx: ti, marbleIdx: mi });
      }
    }
  }

  console.log(`总命中弹珠数: ${allMatches.length}`);

  // 3. 分配奖金: 总中奖金额 ≤ 1000 元
  // 按比例分配预算，每颗命中弹珠获得向下取整的档位金额
  let totalWinnings = 0;
  const matchCount = allMatches.length;
  const budgetPerMatch = matchCount > 0 ? MAX_TOTAL_WINNINGS / matchCount : 0;

  // 找到 ≤ budgetPerMatch 的最大档位
  let basePrize = WIN_PRIZE_TIERS[0];
  for (let i = WIN_PRIZE_TIERS.length - 1; i >= 0; i--) {
    if (WIN_PRIZE_TIERS[i] <= budgetPerMatch) {
      basePrize = WIN_PRIZE_TIERS[i];
      break;
    }
  }

  for (const match of allMatches) {
    tickets[match.ticketIdx].prizes[match.marbleIdx] = basePrize;
    tickets[match.ticketIdx].total_prize += basePrize;
    totalWinnings += basePrize;
  }

  // 剩余预算给随机弹珠升级到更高档位
  let extraBudget = MAX_TOTAL_WINNINGS - totalWinnings;
  const upgradeOrder = shuffle([...allMatches]);

  for (const match of upgradeOrder) {
    if (extraBudget <= 0) break;
    for (let i = WIN_PRIZE_TIERS.length - 1; i >= 1; i--) {
      const tier = WIN_PRIZE_TIERS[i];
      const diff = tier - basePrize;
      if (diff > 0 && diff <= extraBudget) {
        tickets[match.ticketIdx].prizes[match.marbleIdx] = tier;
        tickets[match.ticketIdx].total_prize += diff;
        totalWinnings += diff;
        extraBudget -= diff;
        break;
      }
    }
  }

  // 4. 未命中弹珠随机分配任意档位 (不影响 total_prize)
  for (const t of tickets) {
    for (let i = 0; i < 20; i++) {
      if (t.prizes[i] === 0) {
        t.prizes[i] = PRIZE_TIERS[Math.floor(Math.random() * PRIZE_TIERS.length)];
      }
    }
  }

  console.log(`总中奖金额: ${totalWinnings} 元`);

  // 4. 确保兑换码唯一
  const usedCodes = new Set<string>();
  for (const t of tickets) {
    while (usedCodes.has(t.redemption_code)) {
      t.redemption_code = genCode();
    }
    usedCodes.add(t.redemption_code);
  }

  // 5. 写入数据库
  // 先清空旧数据
  await pool.query('DELETE FROM lottery_tickets');
  await pool.query('ALTER TABLE lottery_tickets AUTO_INCREMENT = 1');

  const sql = `INSERT INTO lottery_tickets (redemption_code, winning_numbers, grid_numbers, prizes, total_prize) VALUES (?, ?, ?, ?, ?)`;

  for (const t of tickets) {
    await pool.query(sql, [
      t.redemption_code,
      JSON.stringify(t.winning_numbers),
      JSON.stringify(t.grid_numbers),
      JSON.stringify(t.prizes),
      t.total_prize,
    ]);
  }

  console.log(`✅ 成功插入 ${TICKET_COUNT} 条彩票数据`);
  console.log(`总中奖金额: ${totalWinnings} 元 (上限 ${MAX_TOTAL_WINNINGS} 元)`);

  // 验证
  const [rows] = await pool.query('SELECT COUNT(*) as cnt, SUM(total_prize) as total FROM lottery_tickets');
  const result = (rows as any[])[0];
  console.log(`数据库验证: ${result.cnt} 条记录, 总中奖 ${result.total} 元`);

  await pool.end();
}

seed().catch(err => {
  console.error('种子数据生成失败:', err);
  process.exit(1);
});
