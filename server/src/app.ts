import express from 'express';
import cors from 'cors';
import path from 'path';
import postsRouter from './routes/posts';
import imagesRouter from './routes/images';
import commentsRouter from './routes/comments';
import adminRouter, { adminAuth } from './routes/admin';
import hotTopicsRouter from './routes/hotTopics';
import lotteryRouter from './routes/lottery';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Public routes
app.use('/api/admin', adminRouter);
app.use('/api/posts', commentsRouter);

// Protected routes (write operations)
app.use('/api/posts', (req, res, next) => {
  if (req.method === 'GET') return next();
  adminAuth(req, res, next);
}, postsRouter);

app.use('/api/images', adminAuth, imagesRouter);

// Lottery tickets (public)
app.use('/api/lottery', lotteryRouter);

// Hot topics: GET and submit public, other writes protected
app.use('/api/hot-topics', (req, res, next) => {
  if (req.method === 'GET') return next();
  if (req.method === 'POST' && req.path === '/submit') return next();
  adminAuth(req, res, next);
}, hotTopicsRouter);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

export default app;
