import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

const router = Router();

// In-memory token store (sufficient for single-admin personal blog)
const validTokens = new Set<string>();

// POST /api/admin/login
router.post('/login', (req: Request, res: Response) => {
  const { password } = req.body;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword) {
    res.status(500).json({ error: 'Admin password not configured' });
    return;
  }

  if (password !== adminPassword) {
    res.status(401).json({ error: 'Invalid password' });
    return;
  }

  const token = crypto.randomBytes(32).toString('hex');
  validTokens.add(token);

  res.json({ token });
});

// Auth middleware for protected routes
export function adminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader?.replace('Bearer ', '');

  if (!token || !validTokens.has(token)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  next();
}

export default router;
