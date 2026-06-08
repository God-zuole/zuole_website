import { Router, Request, Response } from 'express';
import pool from '../db';

const router = Router();

// 试玩：随机获取一张彩票数据（不暴露兑换码）
router.get('/demo', async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.query(
      'SELECT winning_numbers, grid_numbers, prizes FROM lottery_tickets WHERE is_redeemed = 0 ORDER BY RAND() LIMIT 1'
    );
    const tickets = rows as any[];
    if (tickets.length === 0) {
      return res.status(404).json({ error: '没有可用的彩票' });
    }
    const t = tickets[0];
    res.json({
      winning_numbers: typeof t.winning_numbers === 'string' ? JSON.parse(t.winning_numbers) : t.winning_numbers,
      grid_numbers: typeof t.grid_numbers === 'string' ? JSON.parse(t.grid_numbers) : t.grid_numbers,
      prizes: typeof t.prizes === 'string' ? JSON.parse(t.prizes) : t.prizes,
    });
  } catch (err) {
    console.error('获取试玩彩票失败:', err);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 随机获取一张未兑换的彩票
router.get('/random', async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, redemption_code, winning_numbers, grid_numbers, prizes, total_prize, is_redeemed, created_at FROM lottery_tickets WHERE is_redeemed = 0 ORDER BY RAND() LIMIT 1'
    );
    const tickets = rows as any[];
    if (tickets.length === 0) {
      return res.status(404).json({ error: '没有可用的彩票' });
    }
    const t = tickets[0];
    res.json({
      id: t.id,
      redemption_code: t.redemption_code,
      winning_numbers: typeof t.winning_numbers === 'string' ? JSON.parse(t.winning_numbers) : t.winning_numbers,
      grid_numbers: typeof t.grid_numbers === 'string' ? JSON.parse(t.grid_numbers) : t.grid_numbers,
      prizes: typeof t.prizes === 'string' ? JSON.parse(t.prizes) : t.prizes,
      total_prize: t.total_prize,
      is_redeemed: !!t.is_redeemed,
      created_at: t.created_at,
    });
  } catch (err) {
    console.error('获取彩票失败:', err);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 根据兑换码查询彩票
router.get('/:code', async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, redemption_code, winning_numbers, grid_numbers, prizes, total_prize, is_redeemed, created_at FROM lottery_tickets WHERE redemption_code = ?',
      [req.params.code.toUpperCase()]
    );
    const tickets = rows as any[];
    if (tickets.length === 0) {
      return res.status(404).json({ error: '兑换码不存在' });
    }
    const t = tickets[0];
    res.json({
      id: t.id,
      redemption_code: t.redemption_code,
      winning_numbers: typeof t.winning_numbers === 'string' ? JSON.parse(t.winning_numbers) : t.winning_numbers,
      grid_numbers: typeof t.grid_numbers === 'string' ? JSON.parse(t.grid_numbers) : t.grid_numbers,
      prizes: typeof t.prizes === 'string' ? JSON.parse(t.prizes) : t.prizes,
      total_prize: t.total_prize,
      is_redeemed: !!t.is_redeemed,
      created_at: t.created_at,
    });
  } catch (err) {
    console.error('查询彩票失败:', err);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 兑换彩票
router.post('/:code/redeem', async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, is_redeemed FROM lottery_tickets WHERE redemption_code = ?',
      [req.params.code.toUpperCase()]
    );
    const tickets = rows as any[];
    if (tickets.length === 0) {
      return res.status(404).json({ error: '兑换码不存在' });
    }
    if (tickets[0].is_redeemed) {
      return res.status(400).json({ error: '该彩票已兑换' });
    }
    await pool.query('UPDATE lottery_tickets SET is_redeemed = 1 WHERE id = ?', [tickets[0].id]);
    res.json({ success: true, message: '兑换成功' });
  } catch (err) {
    console.error('兑换彩票失败:', err);
    res.status(500).json({ error: '服务器错误' });
  }
});

export default router;
