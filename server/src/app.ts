import express from 'express';
import cors from 'cors';
import path from 'path';
import postsRouter from './routes/posts';
import imagesRouter from './routes/images';
import commentsRouter from './routes/comments';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api/posts', postsRouter);
app.use('/api/images', imagesRouter);
app.use('/api/posts', commentsRouter);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

export default app;
