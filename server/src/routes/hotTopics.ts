import { Router, Request, Response } from 'express';
import pool from '../db';

const router = Router();

// GET /api/hot-topics — approved topics only
router.get('/', async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM hot_topics WHERE status = 'approved' ORDER BY created_at DESC"
    );
    res.json(rows);
  } catch (err: any) {
    console.error('Fetch hot topics error:', err.message);
    res.status(500).json({ error: 'Failed to fetch hot topics' });
  }
});

// GET /api/hot-topics/pending — pending topics (admin)
router.get('/pending', async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM hot_topics WHERE status = 'pending' ORDER BY created_at DESC"
    );
    res.json(rows);
  } catch (err: any) {
    console.error('Fetch pending topics error:', err.message);
    res.status(500).json({ error: 'Failed to fetch pending topics' });
  }
});

// GET /api/hot-topics/:id — single topic with items
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const [topics] = await pool.query('SELECT * FROM hot_topics WHERE id = ?', [req.params.id]);
    const topicList = topics as any[];
    if (topicList.length === 0) {
      res.status(404).json({ error: 'Topic not found' });
      return;
    }
    const [items] = await pool.query(
      'SELECT * FROM hot_topic_items WHERE topic_id = ? ORDER BY sort_order',
      [req.params.id]
    );
    res.json({ ...topicList[0], items });
  } catch (err: any) {
    console.error('Fetch hot topic error:', err.message);
    res.status(500).json({ error: 'Failed to fetch hot topic' });
  }
});

// POST /api/hot-topics — admin create topic
router.post('/', async (req: Request, res: Response) => {
  try {
    const { title, columns, theme, fill_color, items } = req.body;
    if (!title || !items || items.length === 0) {
      res.status(400).json({ error: 'Title and items are required' });
      return;
    }
    const [result] = await pool.query(
      'INSERT INTO hot_topics (title, columns, theme, fill_color, status) VALUES (?, ?, ?, ?, ?)',
      [title, columns || 5, theme || 'beaker', fill_color || '#58a6ff', 'approved']
    );
    const topicId = (result as any).insertId;

    const values = items.map((item: any, index: number) => [
      topicId, item.name, item.fill_color || null, index,
    ]);
    await pool.query(
      'INSERT INTO hot_topic_items (topic_id, name, fill_color, sort_order) VALUES ?',
      [values]
    );

    res.status(201).json({ id: topicId });
  } catch (err: any) {
    console.error('Create hot topic error:', err.message);
    res.status(500).json({ error: 'Failed to create hot topic' });
  }
});

// POST /api/hot-topics/submit — user submit topic (no auth)
router.post('/submit', async (req: Request, res: Response) => {
  try {
    const { title, columns, theme, fill_color, items } = req.body;
    if (!title || !items || items.length === 0) {
      res.status(400).json({ error: 'Title and items are required' });
      return;
    }

    // Check duplicate: same title + same item names (pending or approved)
    const itemNames = items.map((i: any) => i.name.trim()).sort().join('|');
    const [existing] = await pool.query(
      "SELECT id FROM hot_topics WHERE title = ? AND status IN ('pending', 'approved')",
      [title]
    );
    for (const topic of existing as any[]) {
      const [existingItems] = await pool.query(
        'SELECT name FROM hot_topic_items WHERE topic_id = ? ORDER BY sort_order',
        [topic.id]
      );
      const existingNames = (existingItems as any[]).map(i => i.name.trim()).sort().join('|');
      if (existingNames === itemNames) {
        res.status(409).json({ error: '该话题已存在，请勿重复提交' });
        return;
      }
    }

    const [result] = await pool.query(
      'INSERT INTO hot_topics (title, columns, theme, fill_color, status) VALUES (?, ?, ?, ?, ?)',
      [title, columns || 5, theme || 'beaker', fill_color || '#58a6ff', 'pending']
    );
    const topicId = (result as any).insertId;

    const values = items.map((item: any, index: number) => [
      topicId, item.name, item.fill_color || null, index,
    ]);
    await pool.query(
      'INSERT INTO hot_topic_items (topic_id, name, fill_color, sort_order) VALUES ?',
      [values]
    );

    res.status(201).json({ id: topicId, message: '提交成功，等待审核' });
  } catch (err: any) {
    console.error('Submit topic error:', err.message);
    res.status(500).json({ error: 'Failed to submit topic' });
  }
});

// PUT /api/hot-topics/:id — admin update topic
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { title, columns, theme, fill_color, items } = req.body;
    const [result] = await pool.query(
      'UPDATE hot_topics SET title = ?, columns = ?, theme = ?, fill_color = ? WHERE id = ?',
      [title, columns || 5, theme || 'beaker', fill_color || '#58a6ff', req.params.id]
    );
    if ((result as any).affectedRows === 0) {
      res.status(404).json({ error: 'Topic not found' });
      return;
    }

    await pool.query('DELETE FROM hot_topic_items WHERE topic_id = ?', [req.params.id]);
    if (items && items.length > 0) {
      const values = items.map((item: any, index: number) => [
        req.params.id, item.name, item.fill_color || null, index,
      ]);
      await pool.query(
        'INSERT INTO hot_topic_items (topic_id, name, fill_color, sort_order) VALUES ?',
        [values]
      );
    }

    res.json({ success: true });
  } catch (err: any) {
    console.error('Update hot topic error:', err.message);
    res.status(500).json({ error: 'Failed to update hot topic' });
  }
});

// PUT /api/hot-topics/:id/review — admin review topic
router.put('/:id/review', async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      res.status(400).json({ error: 'Status must be approved or rejected' });
      return;
    }
    const [result] = await pool.query(
      'UPDATE hot_topics SET status = ? WHERE id = ?',
      [status, req.params.id]
    );
    if ((result as any).affectedRows === 0) {
      res.status(404).json({ error: 'Topic not found' });
      return;
    }
    res.json({ success: true });
  } catch (err: any) {
    console.error('Review topic error:', err.message);
    res.status(500).json({ error: 'Failed to review topic' });
  }
});

// DELETE /api/hot-topics/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const [result] = await pool.query('DELETE FROM hot_topics WHERE id = ?', [req.params.id]);
    if ((result as any).affectedRows === 0) {
      res.status(404).json({ error: 'Topic not found' });
      return;
    }
    res.json({ success: true });
  } catch (err: any) {
    console.error('Delete hot topic error:', err.message);
    res.status(500).json({ error: 'Failed to delete hot topic' });
  }
});

export default router;
