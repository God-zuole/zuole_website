import { Router, Request, Response } from 'express';
import pool from '../db';

const router = Router();

// GET /api/hot-topics — list all topics
router.get('/', async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.query('SELECT * FROM hot_topics ORDER BY created_at DESC');
    res.json(rows);
  } catch (err: any) {
    console.error('Fetch hot topics error:', err.message);
    res.status(500).json({ error: 'Failed to fetch hot topics' });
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

// POST /api/hot-topics — create topic with items
router.post('/', async (req: Request, res: Response) => {
  try {
    const { title, columns, theme, items } = req.body;
    if (!title || !items || items.length === 0) {
      res.status(400).json({ error: 'Title and items are required' });
      return;
    }
    const [result] = await pool.query(
      'INSERT INTO hot_topics (title, columns, theme) VALUES (?, ?, ?)',
      [title, columns || 5, theme || 'custom']
    );
    const topicId = (result as any).insertId;

    const values = items.map((item: any, index: number) => [topicId, item.name, index]);
    await pool.query(
      'INSERT INTO hot_topic_items (topic_id, name, sort_order) VALUES ?',
      [values]
    );

    res.status(201).json({ id: topicId });
  } catch (err: any) {
    console.error('Create hot topic error:', err.message);
    res.status(500).json({ error: 'Failed to create hot topic' });
  }
});

// PUT /api/hot-topics/:id — update topic with items
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { title, columns, theme, items } = req.body;
    const [result] = await pool.query(
      'UPDATE hot_topics SET title = ?, columns = ?, theme = ? WHERE id = ?',
      [title, columns || 5, theme || 'custom', req.params.id]
    );
    if ((result as any).affectedRows === 0) {
      res.status(404).json({ error: 'Topic not found' });
      return;
    }

    // Replace items
    await pool.query('DELETE FROM hot_topic_items WHERE topic_id = ?', [req.params.id]);
    if (items && items.length > 0) {
      const values = items.map((item: any, index: number) => [req.params.id, item.name, index]);
      await pool.query(
        'INSERT INTO hot_topic_items (topic_id, name, sort_order) VALUES ?',
        [values]
      );
    }

    res.json({ success: true });
  } catch (err: any) {
    console.error('Update hot topic error:', err.message);
    res.status(500).json({ error: 'Failed to update hot topic' });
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
