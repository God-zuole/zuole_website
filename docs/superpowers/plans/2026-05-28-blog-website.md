# Zuole Blog Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal blog website with Vue 3 frontend, Node.js + Express backend, MySQL database, supporting blog posts with images and anonymous comments.

**Architecture:** Monorepo with `client/` (Vue 3 + Vite) and `server/` (Express + TypeScript). Frontend communicates with backend via REST API. Nginx reverse proxy in production.

**Tech Stack:** Vue 3, Vite, TypeScript, Vue Router, Pinia, Express, mysql2, Multer, marked (Markdown rendering)

---

## File Structure

```
website/
├── package.json                    # Root workspace config
├── shared/
│   └── types.ts                    # Shared TypeScript interfaces
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── app.ts                  # Express app entry
│       ├── db.ts                   # MySQL connection pool
│       ├── routes/
│       │   ├── posts.ts            # Posts CRUD routes
│       │   ├── images.ts           # Image upload routes
│       │   └── comments.ts         # Comments routes
│       └── uploads/                # Uploaded images storage
├── client/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── index.html
│   └── src/
│       ├── main.ts                 # App entry
│       ├── App.vue                 # Root component with layout
│       ├── router/
│       │   └── index.ts            # Vue Router config
│       ├── api/
│       │   └── index.ts            # API request functions
│       ├── views/
│       │   ├── HomeView.vue        # Post list page
│       │   ├── PostView.vue        # Post detail page
│       │   └── AboutView.vue       # About page
│       ├── components/
│       │   ├── PostCard.vue        # Post list item
│       │   ├── CommentSection.vue  # Comments list + form
│       │   └── NavBar.vue          # Navigation bar
│       └── styles/
│           └── main.css            # Global dark theme styles
└── docs/
```

---

### Task 1: Monorepo Scaffolding

**Files:**
- Create: `package.json`
- Create: `shared/types.ts`
- Create: `.gitignore`

- [ ] **Step 1: Create root package.json**

```json
{
  "name": "zuole-website",
  "private": true,
  "workspaces": ["client", "server"],
  "scripts": {
    "dev:client": "npm run dev --workspace=client",
    "dev:server": "npm run dev --workspace=server",
    "dev": "npm run dev:server & npm run dev:client",
    "build:client": "npm run build --workspace=client",
    "build:server": "npm run build --workspace=server",
    "build": "npm run build:server && npm run build:client"
  }
}
```

- [ ] **Step 2: Create shared types**

```typescript
// shared/types.ts

export interface Post {
  id: number;
  title: string;
  content: string;
  summary: string | null;
  cover_image: string | null;
  created_at: string;
  updated_at: string;
}

export interface PostListItem {
  id: number;
  title: string;
  summary: string | null;
  cover_image: string | null;
  created_at: string;
}

export interface Image {
  id: number;
  post_id: number;
  url: string;
  filename: string;
  created_at: string;
}

export interface Comment {
  id: number;
  post_id: number;
  nickname: string;
  content: string;
  created_at: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}
```

- [ ] **Step 3: Create .gitignore**

```
node_modules/
dist/
.env
server/uploads/*
!server/uploads/.gitkeep
.superpowers/
```

- [ ] **Step 4: Commit**

```bash
git add package.json shared/types.ts .gitignore
git commit -m "chore: initialize monorepo with shared types"
```

---

### Task 2: Backend Setup — Express + Database

**Files:**
- Create: `server/package.json`
- Create: `server/tsconfig.json`
- Create: `server/src/db.ts`
- Create: `server/src/app.ts`

- [ ] **Step 1: Create server package.json**

```json
{
  "name": "zuole-server",
  "private": true,
  "scripts": {
    "dev": "tsx watch src/app.ts",
    "build": "tsc",
    "start": "node dist/app.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "mysql2": "^3.6.5",
    "multer": "^1.4.5-lts.1",
    "cors": "^2.8.5",
    "marked": "^11.1.1"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/multer": "^1.4.11",
    "@types/cors": "^2.8.17",
    "@types/node": "^20.10.0",
    "tsx": "^4.6.2",
    "typescript": "^5.3.2"
  }
}
```

- [ ] **Step 2: Create server tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3: Create database connection**

```typescript
// server/src/db.ts
import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'zuole_blog',
  waitForConnections: true,
  connectionLimit: 10,
});

export default pool;
```

- [ ] **Step 4: Create Express app entry**

```typescript
// server/src/app.ts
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
```

- [ ] **Step 5: Install dependencies**

Run: `cd /d/zuole/website && npm install`

- [ ] **Step 6: Commit**

```bash
git add server/
git commit -m "feat: set up Express server with database connection"
```

---

### Task 3: Database Schema

**Files:**
- Create: `server/schema.sql`

- [ ] **Step 1: Create SQL schema**

```sql
-- server/schema.sql
CREATE DATABASE IF NOT EXISTS zuole_blog DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE zuole_blog;

CREATE TABLE IF NOT EXISTS posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  summary VARCHAR(500) DEFAULT NULL,
  cover_image VARCHAR(500) DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  url VARCHAR(500) NOT NULL,
  filename VARCHAR(255) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  nickname VARCHAR(50) DEFAULT 'Anonymous',
  content TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);
```

- [ ] **Step 2: Run schema (requires MySQL running)**

Run: `mysql -u root -p < server/schema.sql`

- [ ] **Step 3: Commit**

```bash
git add server/schema.sql
git commit -m "feat: add database schema for posts, images, comments"
```

---

### Task 4: Posts API

**Files:**
- Create: `server/src/routes/posts.ts`

- [ ] **Step 1: Create posts router**

```typescript
// server/src/routes/posts.ts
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
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch posts' });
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
  } catch (err) {
    res.status(500).json({ error: 'Failed to create post' });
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
```

- [ ] **Step 2: Commit**

```bash
git add server/src/routes/posts.ts
git commit -m "feat: add posts CRUD API"
```

---

### Task 5: Image Upload API

**Files:**
- Create: `server/src/routes/images.ts`

- [ ] **Step 1: Create images router**

```typescript
// server/src/routes/images.ts
import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import pool from '../db';

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    cb(null, ext && mime);
  },
});

const router = Router();

// POST /api/images/upload
router.post('/upload', upload.single('image'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No image file provided' });
      return;
    }

    const post_id = req.body.post_id;
    const url = `/uploads/${req.file.filename}`;

    if (post_id) {
      await pool.query(
        'INSERT INTO images (post_id, url, filename) VALUES (?, ?, ?)',
        [post_id, url, req.file.originalname]
      );
    }

    res.json({ url, filename: req.file.originalname });
  } catch (err) {
    res.status(500).json({ error: 'Failed to upload image' });
  }
});

export default router;
```

- [ ] **Step 2: Commit**

```bash
git add server/src/routes/images.ts
git commit -m "feat: add image upload API with Multer"
```

---

### Task 6: Comments API

**Files:**
- Create: `server/src/routes/comments.ts`

- [ ] **Step 1: Create comments router**

```typescript
// server/src/routes/comments.ts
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
```

- [ ] **Step 2: Commit**

```bash
git add server/src/routes/comments.ts
git commit -m "feat: add anonymous comments API"
```

---

### Task 7: Frontend Setup — Vue 3 + Vite

**Files:**
- Create: `client/package.json`
- Create: `client/tsconfig.json`
- Create: `client/vite.config.ts`
- Create: `client/index.html`
- Create: `client/src/main.ts`
- Create: `client/src/App.vue`

- [ ] **Step 1: Create client package.json**

```json
{
  "name": "zuole-client",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "vue": "^3.4.0",
    "vue-router": "^4.2.5",
    "pinia": "^2.1.7",
    "axios": "^1.6.2",
    "marked": "^11.1.1"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^4.5.2",
    "typescript": "^5.3.2",
    "vite": "^5.0.4",
    "vue-tsc": "^1.8.25"
  }
}
```

- [ ] **Step 2: Create vite config**

```typescript
// client/vite.config.ts
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 3000,
    proxy: {
      '/api': 'http://localhost:4000',
      '/uploads': 'http://localhost:4000',
    },
  },
});
```

- [ ] **Step 3: Create tsconfig**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "preserve",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "paths": {
      "@shared/*": ["../shared/*"]
    }
  },
  "include": ["src/**/*.ts", "src/**/*.vue"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

- [ ] **Step 4: Create index.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Zuole Blog</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [ ] **Step 5: Create main.ts**

```typescript
// client/src/main.ts
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import './styles/main.css';

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.mount('#app');
```

- [ ] **Step 6: Create App.vue with layout**

```vue
<!-- client/src/App.vue -->
<template>
  <div class="app">
    <NavBar />
    <main class="main-content">
      <router-view />
    </main>
    <footer class="footer">
      <p>&copy; {{ new Date().getFullYear() }} Zuole</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import NavBar from './components/NavBar.vue';
</script>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.main-content {
  flex: 1;
  max-width: 800px;
  width: 100%;
  margin: 0 auto;
  padding: 2rem 1rem;
}
.footer {
  text-align: center;
  padding: 2rem;
  color: #8b949e;
  font-size: 0.875rem;
  border-top: 1px solid #30363d;
}
</style>
```

- [ ] **Step 7: Install dependencies**

Run: `cd /d/zuole/website && npm install`

- [ ] **Step 8: Commit**

```bash
git add client/
git commit -m "feat: set up Vue 3 frontend with Vite"
```

---

### Task 8: Frontend Router + API Layer

**Files:**
- Create: `client/src/router/index.ts`
- Create: `client/src/api/index.ts`

- [ ] **Step 1: Create router**

```typescript
// client/src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
    },
    {
      path: '/post/:id',
      name: 'post',
      component: () => import('../views/PostView.vue'),
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('../views/AboutView.vue'),
    },
  ],
});

export default router;
```

- [ ] **Step 2: Create API layer**

```typescript
// client/src/api/index.ts
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

export interface Post {
  id: number;
  title: string;
  content: string;
  summary: string | null;
  cover_image: string | null;
  created_at: string;
  updated_at: string;
}

export interface PostListItem {
  id: number;
  title: string;
  summary: string | null;
  cover_image: string | null;
  created_at: string;
}

export interface Comment {
  id: number;
  post_id: number;
  nickname: string;
  content: string;
  created_at: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export async function getPosts(page = 1, pageSize = 10): Promise<PaginatedResponse<PostListItem>> {
  const { data } = await api.get('/posts', { params: { page, pageSize } });
  return data;
}

export async function getPost(id: number): Promise<Post> {
  const { data } = await api.get(`/posts/${id}`);
  return data;
}

export async function getComments(postId: number): Promise<Comment[]> {
  const { data } = await api.get(`/posts/${postId}/comments`);
  return data;
}

export async function createComment(postId: number, nickname: string, content: string): Promise<{ id: number }> {
  const { data } = await api.post(`/posts/${postId}/comments`, { nickname, content });
  return data;
}
```

- [ ] **Step 3: Commit**

```bash
git add client/src/router/index.ts client/src/api/index.ts
git commit -m "feat: add Vue Router and API layer"
```

---

### Task 9: Global Styles — Dark Theme

**Files:**
- Create: `client/src/styles/main.css`

- [ ] **Step 1: Create global styles**

```css
/* client/src/styles/main.css */
*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

:root {
  --bg-primary: #0d1117;
  --bg-secondary: #161b22;
  --bg-tertiary: #1c2128;
  --text-primary: #e6edf3;
  --text-secondary: #8b949e;
  --accent: #58a6ff;
  --accent-hover: #79c0ff;
  --success: #238636;
  --success-hover: #2ea043;
  --border: #30363d;
  --font-mono: 'SF Mono', 'Fira Code', 'Fira Mono', 'Roboto Mono', monospace;
  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
}

html {
  font-size: 16px;
  scroll-behavior: smooth;
}

body {
  font-family: var(--font-sans);
  background-color: var(--bg-primary);
  color: var(--text-primary);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

a {
  color: var(--accent);
  text-decoration: none;
  transition: color 0.2s;
}

a:hover {
  color: var(--accent-hover);
  text-decoration: underline;
}

h1, h2, h3, h4, h5, h6 {
  line-height: 1.3;
  font-weight: 600;
}

img {
  max-width: 100%;
  height: auto;
}

code {
  font-family: var(--font-mono);
  background: var(--bg-secondary);
  padding: 0.15em 0.4em;
  border-radius: 4px;
  font-size: 0.9em;
}

pre {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1rem;
  overflow-x: auto;
}

pre code {
  background: none;
  padding: 0;
}

button {
  cursor: pointer;
  font-family: inherit;
}

input, textarea {
  font-family: inherit;
}
```

- [ ] **Step 2: Commit**

```bash
git add client/src/styles/main.css
git commit -m "feat: add dark theme global styles"
```

---

### Task 10: NavBar Component

**Files:**
- Create: `client/src/components/NavBar.vue`

- [ ] **Step 1: Create NavBar**

```vue
<!-- client/src/components/NavBar.vue -->
<template>
  <nav class="navbar">
    <div class="navbar-inner">
      <router-link to="/" class="logo">ZUOLE</router-link>
      <div class="nav-links">
        <router-link to="/">首页</router-link>
        <router-link to="/about">关于</router-link>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.navbar {
  border-bottom: 1px solid var(--border);
  background: var(--bg-secondary);
  position: sticky;
  top: 0;
  z-index: 100;
}

.navbar-inner {
  max-width: 800px;
  margin: 0 auto;
  padding: 0 1rem;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.logo {
  font-weight: 700;
  font-size: 1.1rem;
  color: var(--accent);
  letter-spacing: 0.05em;
}

.logo:hover {
  text-decoration: none;
  color: var(--accent-hover);
}

.nav-links {
  display: flex;
  gap: 1.5rem;
}

.nav-links a {
  color: var(--text-secondary);
  font-size: 0.9rem;
  transition: color 0.2s;
}

.nav-links a:hover,
.nav-links a.router-link-active {
  color: var(--text-primary);
  text-decoration: none;
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add client/src/components/NavBar.vue
git commit -m "feat: add NavBar component"
```

---

### Task 11: PostCard Component

**Files:**
- Create: `client/src/components/PostCard.vue`

- [ ] **Step 1: Create PostCard**

```vue
<!-- client/src/components/PostCard.vue -->
<template>
  <router-link :to="`/post/${post.id}`" class="post-card">
    <div class="post-card-body">
      <h2 class="post-title">{{ post.title }}</h2>
      <p class="post-summary" v-if="post.summary">{{ post.summary }}</p>
      <span class="post-date">{{ formatDate(post.created_at) }}</span>
    </div>
    <img
      v-if="post.cover_image"
      :src="post.cover_image"
      :alt="post.title"
      class="post-cover"
    />
  </router-link>
</template>

<script setup lang="ts">
import type { PostListItem } from '../api';

defineProps<{ post: PostListItem }>();

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
</script>

<style scoped>
.post-card {
  display: flex;
  gap: 1.5rem;
  padding: 1.5rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  transition: border-color 0.2s, transform 0.2s;
  color: inherit;
  text-decoration: none;
}

.post-card:hover {
  border-color: var(--accent);
  transform: translateY(-2px);
  text-decoration: none;
}

.post-card-body {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.post-title {
  font-size: 1.25rem;
  margin-bottom: 0.5rem;
  color: var(--text-primary);
}

.post-summary {
  color: var(--text-secondary);
  font-size: 0.9rem;
  margin-bottom: 0.75rem;
  flex: 1;
}

.post-date {
  font-size: 0.8rem;
  color: var(--text-secondary);
  font-family: var(--font-mono);
}

.post-cover {
  width: 160px;
  height: 100px;
  object-fit: cover;
  border-radius: 6px;
  flex-shrink: 0;
}

@media (max-width: 600px) {
  .post-card {
    flex-direction: column-reverse;
  }
  .post-cover {
    width: 100%;
    height: 180px;
  }
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add client/src/components/PostCard.vue
git commit -m "feat: add PostCard component"
```

---

### Task 12: Home Page

**Files:**
- Create: `client/src/views/HomeView.vue`

- [ ] **Step 1: Create HomeView**

```vue
<!-- client/src/views/HomeView.vue -->
<template>
  <div class="home">
    <h1 class="page-title">最新博文</h1>
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="posts.length === 0" class="empty">暂无文章</div>
    <div v-else class="post-list">
      <PostCard v-for="post in posts" :key="post.id" :post="post" />
    </div>
    <div v-if="totalPages > 1" class="pagination">
      <button :disabled="page <= 1" @click="changePage(page - 1)">上一页</button>
      <span class="page-info">{{ page }} / {{ totalPages }}</span>
      <button :disabled="page >= totalPages" @click="changePage(page + 1)">下一页</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getPosts, type PostListItem } from '../api';
import PostCard from '../components/PostCard.vue';

const posts = ref<PostListItem[]>([]);
const page = ref(1);
const total = ref(0);
const loading = ref(true);
const pageSize = 10;

const totalPages = ref(0);

async function loadPosts() {
  loading.value = true;
  try {
    const res = await getPosts(page.value, pageSize);
    posts.value = res.data;
    total.value = res.total;
    totalPages.value = Math.ceil(res.total / pageSize);
  } finally {
    loading.value = false;
  }
}

function changePage(p: number) {
  page.value = p;
  loadPosts();
}

onMounted(loadPosts);
</script>

<style scoped>
.page-title {
  font-size: 1.5rem;
  margin-bottom: 1.5rem;
  color: var(--text-primary);
}

.post-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.loading,
.empty {
  text-align: center;
  padding: 3rem;
  color: var(--text-secondary);
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  margin-top: 2rem;
}

.pagination button {
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border);
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.875rem;
  transition: border-color 0.2s;
}

.pagination button:hover:not(:disabled) {
  border-color: var(--accent);
}

.pagination button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.page-info {
  font-family: var(--font-mono);
  font-size: 0.875rem;
  color: var(--text-secondary);
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add client/src/views/HomeView.vue
git commit -m "feat: add Home page with post list and pagination"
```

---

### Task 13: CommentSection Component

**Files:**
- Create: `client/src/components/CommentSection.vue`

- [ ] **Step 1: Create CommentSection**

```vue
<!-- client/src/components/CommentSection.vue -->
<template>
  <section class="comments">
    <h3 class="comments-title">💬 留言区</h3>

    <form class="comment-form" @submit.prevent="submitComment">
      <input
        v-model="nickname"
        type="text"
        placeholder="昵称（选填）"
        class="input"
        maxlength="50"
      />
      <textarea
        v-model="content"
        placeholder="说点什么..."
        class="input textarea"
        rows="3"
        required
      ></textarea>
      <button type="submit" class="btn-submit" :disabled="submitting || !content.trim()">
        {{ submitting ? '提交中...' : '提交留言' }}
      </button>
    </form>

    <div v-if="loading" class="loading">加载留言中...</div>
    <div v-else-if="comments.length === 0" class="empty">暂无留言，来说点什么吧</div>
    <div v-else class="comment-list">
      <div v-for="comment in comments" :key="comment.id" class="comment-item">
        <div class="comment-header">
          <span class="comment-nickname">{{ comment.nickname }}</span>
          <span class="comment-time">{{ formatTime(comment.created_at) }}</span>
        </div>
        <p class="comment-content">{{ comment.content }}</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getComments, createComment, type Comment } from '../api';

const props = defineProps<{ postId: number }>();

const comments = ref<Comment[]>([]);
const nickname = ref('');
const content = ref('');
const loading = ref(true);
const submitting = ref(false);

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  return date.toLocaleDateString('zh-CN');
}

async function loadComments() {
  loading.value = true;
  try {
    comments.value = await getComments(props.postId);
  } finally {
    loading.value = false;
  }
}

async function submitComment() {
  if (!content.value.trim()) return;
  submitting.value = true;
  try {
    await createComment(props.postId, nickname.value || 'Anonymous', content.value);
    content.value = '';
    await loadComments();
  } finally {
    submitting.value = false;
  }
}

onMounted(loadComments);
</script>

<style scoped>
.comments {
  margin-top: 3rem;
  padding-top: 2rem;
  border-top: 1px solid var(--border);
}

.comments-title {
  font-size: 1.25rem;
  margin-bottom: 1.5rem;
}

.comment-form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 2rem;
}

.input {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0.75rem;
  color: var(--text-primary);
  font-size: 0.9rem;
  transition: border-color 0.2s;
}

.input:focus {
  outline: none;
  border-color: var(--accent);
}

.textarea {
  resize: vertical;
  min-height: 80px;
}

.btn-submit {
  align-self: flex-end;
  background: var(--success);
  color: white;
  border: none;
  padding: 0.6rem 1.5rem;
  border-radius: 6px;
  font-size: 0.9rem;
  transition: background 0.2s;
}

.btn-submit:hover:not(:disabled) {
  background: var(--success-hover);
}

.btn-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.comment-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.comment-item {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1rem;
  border-left: 3px solid var(--accent);
}

.comment-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.5rem;
}

.comment-nickname {
  font-size: 0.875rem;
  color: var(--accent);
  font-weight: 500;
}

.comment-time {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.comment-content {
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--text-primary);
}

.loading,
.empty {
  text-align: center;
  padding: 1.5rem;
  color: var(--text-secondary);
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add client/src/components/CommentSection.vue
git commit -m "feat: add CommentSection component with anonymous comments"
```

---

### Task 14: Post Detail Page

**Files:**
- Create: `client/src/views/PostView.vue`

- [ ] **Step 1: Create PostView**

```vue
<!-- client/src/views/PostView.vue -->
<template>
  <div class="post-view">
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="!post" class="empty">文章不存在</div>
    <article v-else>
      <header class="post-header">
        <h1 class="post-title">{{ post.title }}</h1>
        <span class="post-date">{{ formatDate(post.created_at) }}</span>
      </header>
      <div class="post-content" v-html="renderedContent"></div>
      <CommentSection :post-id="post.id" />
    </article>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { marked } from 'marked';
import { getPost, type Post } from '../api';
import CommentSection from '../components/CommentSection.vue';

const route = useRoute();
const post = ref<Post | null>(null);
const loading = ref(true);

const renderedContent = computed(() => {
  if (!post.value) return '';
  return marked(post.value.content) as string;
});

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

onMounted(async () => {
  try {
    const id = Number(route.params.id);
    post.value = await getPost(id);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.post-header {
  margin-bottom: 2rem;
}

.post-title {
  font-size: 2rem;
  margin-bottom: 0.5rem;
}

.post-date {
  font-size: 0.875rem;
  color: var(--text-secondary);
  font-family: var(--font-mono);
}

.post-content {
  line-height: 1.8;
  font-size: 1rem;
}

.post-content :deep(h1),
.post-content :deep(h2),
.post-content :deep(h3) {
  margin-top: 2rem;
  margin-bottom: 1rem;
}

.post-content :deep(p) {
  margin-bottom: 1rem;
}

.post-content :deep(img) {
  border-radius: 8px;
  border: 1px solid var(--border);
  margin: 1rem 0;
}

.post-content :deep(blockquote) {
  border-left: 3px solid var(--accent);
  padding-left: 1rem;
  color: var(--text-secondary);
  margin: 1rem 0;
}

.post-content :deep(ul),
.post-content :deep(ol) {
  padding-left: 1.5rem;
  margin-bottom: 1rem;
}

.loading,
.empty {
  text-align: center;
  padding: 3rem;
  color: var(--text-secondary);
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add client/src/views/PostView.vue
git commit -m "feat: add Post detail page with Markdown rendering"
```

---

### Task 15: About Page

**Files:**
- Create: `client/src/views/AboutView.vue`

- [ ] **Step 1: Create AboutView**

```vue
<!-- client/src/views/AboutView.vue -->
<template>
  <div class="about">
    <div class="avatar-container">
      <div class="avatar">Z</div>
    </div>
    <h1 class="name">Zuole</h1>
    <p class="bio">个人简介</p>
    <div class="links">
      <a href="https://github.com/God-zuole" target="_blank" rel="noopener">GitHub</a>
    </div>
  </div>
</template>

<style scoped>
.about {
  text-align: center;
  padding: 3rem 0;
}

.avatar-container {
  margin-bottom: 1.5rem;
}

.avatar {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  background: var(--bg-secondary);
  border: 2px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2.5rem;
  font-weight: 700;
  color: var(--accent);
  margin: 0 auto;
}

.name {
  font-size: 1.75rem;
  margin-bottom: 0.5rem;
}

.bio {
  color: var(--text-secondary);
  margin-bottom: 1.5rem;
  max-width: 480px;
  margin-left: auto;
  margin-right: auto;
}

.links {
  display: flex;
  gap: 1.5rem;
  justify-content: center;
}

.links a {
  color: var(--accent);
  font-size: 0.9rem;
  padding: 0.5rem 1rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  transition: border-color 0.2s;
}

.links a:hover {
  border-color: var(--accent);
  text-decoration: none;
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add client/src/views/AboutView.vue
git commit -m "feat: add About page"
```

---

### Task 16: Vite Build Config + Nginx Config

**Files:**
- Create: `nginx.conf`

- [ ] **Step 1: Create nginx.conf**

```nginx
# nginx.conf
server {
    listen 80;
    server_name your-domain.com;

    # Frontend static files
    location / {
        root /path/to/website/client/dist;
        try_files $uri $uri/ /index.html;
    }

    # API proxy
    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # Uploaded images
    location /uploads/ {
        proxy_pass http://127.0.0.1:4000;
    }
}
```

- [ ] **Step 2: Commit**

```bash
git add nginx.conf
git commit -m "feat: add Nginx reverse proxy config"
```

---

### Task 17: Verify — Run Full Stack

- [ ] **Step 1: Ensure MySQL is running and schema is applied**

Run: `mysql -u root -p -e "USE zuole_blog; SHOW TABLES;"`

Expected:
```
+-----------------------+
| Tables_in_zuole_blog  |
+-----------------------+
| comments              |
| images                |
| posts                 |
+-----------------------+
```

- [ ] **Step 2: Start backend server**

Run: `cd /d/zuole/website && npm run dev:server`

Expected: `Server running on http://localhost:4000`

- [ ] **Step 3: Start frontend dev server**

Run: `cd /d/zuole/website && npm run dev:client`

Expected: Vite dev server running on http://localhost:3000

- [ ] **Step 4: Test API with curl**

Run:
```bash
# Create a test post
curl -X POST http://localhost:4000/api/posts \
  -H "Content-Type: application/json" \
  -d '{"title":"Hello World","content":"# First Post\n\nThis is my first blog post!","summary":"My first post"}'

# Fetch posts
curl http://localhost:4000/api/posts
```

- [ ] **Step 5: Open browser and verify**

Open http://localhost:3000 in browser. Verify:
- Home page shows the test post
- Clicking the post navigates to detail page
- Markdown renders correctly
- Can submit anonymous comment
- Comment appears after submission

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "chore: initial blog website complete"
```
