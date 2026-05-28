import { Router, Request, Response } from 'express';
import pool from '../db';

const router = Router();

// GET /api/posts/:id/comments
router.get('/:id/comments', async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM comments WHERE post_id = ? ORDER BY created_at DESC',
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

// POST /api/posts/:id/comments
router.post('/:id/comments', async (req: Request, res: Response) => {
  try {
    const { nickname, content } = req.body;
    if (!content || !content.trim()) {
      res.status(400).json({ error: 'Comment content is required' });
      return;
    }

    const [result] = await pool.query(
      'INSERT INTO comments (post_id, nickname, content) VALUES (?, ?, ?)',
      [req.params.id, nickname || 'Anonymous', content.trim()]
    );

    res.status(201).json({ id: (result as any).insertId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create comment' });
  }
});

export default router;
