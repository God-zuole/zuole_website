import { Router, Request, Response } from 'express';
import pool from '../db';

const router = Router();

// GET /api/posts — paginated list
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize) || 10));
    const offset = (page - 1) * pageSize;

    const [countResult] = await pool.query('SELECT COUNT(*) as total FROM posts');
    const total = (countResult as any)[0].total;

    const [rows] = await pool.query(
      'SELECT id, title, summary, cover_image, created_at FROM posts ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [pageSize, offset]
    );

    res.json({ data: rows, total, page, pageSize });
  } catch (err: any) {
    console.error('Fetch posts error:', err.message);
    res.status(500).json({ error: 'Failed to fetch posts', detail: err.message });
  }
});

// GET /api/posts/:id — single post
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.query('SELECT * FROM posts WHERE id = ?', [req.params.id]);
    const posts = rows as any[];
    if (posts.length === 0) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    res.json(posts[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch post' });
  }
});

// POST /api/posts — create post
router.post('/', async (req: Request, res: Response) => {
  try {
    const { title, content, summary, cover_image } = req.body;
    if (!title || !content) {
      res.status(400).json({ error: 'Title and content are required' });
      return;
    }
    const [result] = await pool.query(
      'INSERT INTO posts (title, content, summary, cover_image) VALUES (?, ?, ?, ?)',
      [title, content, summary || null, cover_image || null]
    );
    res.status(201).json({ id: (result as any).insertId });
  } catch (err: any) {
    console.error('Create post error:', err.message);
    res.status(500).json({ error: 'Failed to create post', detail: err.message });
  }
});

// PUT /api/posts/:id — update post
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { title, content, summary, cover_image } = req.body;
    const [result] = await pool.query(
      'UPDATE posts SET title = ?, content = ?, summary = ?, cover_image = ? WHERE id = ?',
      [title, content, summary || null, cover_image || null, req.params.id]
    );
    if ((result as any).affectedRows === 0) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update post' });
  }
});

// DELETE /api/posts/:id — delete post
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const [result] = await pool.query('DELETE FROM posts WHERE id = ?', [req.params.id]);
    if ((result as any).affectedRows === 0) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete post' });
  }
});

export default router;
