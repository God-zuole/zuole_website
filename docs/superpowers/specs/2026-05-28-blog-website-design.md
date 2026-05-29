# Zuole Blog Website Design Spec

## Overview

A personal blog website with frontend-backend separation architecture. Supports blog posts with images, and anonymous comments. Deployed locally with Nginx reverse proxy, frontend exposed to public domain via NAT traversal.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vue 3 + Vite + TypeScript + Vue Router + Pinia |
| Backend | Node.js + Express + TypeScript |
| Database | MySQL (via mysql2) |
| Image Upload | Multer (local file storage) |
| Deployment | Local + Nginx reverse proxy + NAT traversal |

## Project Structure (Monorepo)

```
website/
├── client/                 # Vue 3 frontend
│   ├── src/
│   │   ├── views/          # Page components
│   │   ├── components/     # Reusable components
│   │   ├── router/         # Vue Router config
│   │   ├── stores/         # Pinia stores
│   │   ├── api/            # API request functions
│   │   ├── assets/         # Static assets
│   │   └── App.vue
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── routes/         # Express route handlers
│   │   ├── models/         # Database models/queries
│   │   ├── middleware/     # Express middleware
│   │   ├── utils/          # Utility functions
│   │   └── app.ts          # Express app entry
│   ├── uploads/            # Uploaded images
│   └── package.json
├── shared/                 # Shared TypeScript types
│   └── types.ts
├── package.json            # Root workspace config
└── docs/
```

## Pages

### 1. Home Page (`/`)

- Blog post list with pagination
- Each item shows: title, date, summary, cover image thumbnail
- Click to navigate to post detail

### 2. Post Detail Page (`/post/:id`)

- Full article content (Markdown rendered)
- Image gallery/display
- Anonymous comment section at bottom

### 3. About Page (`/about`)

- Personal introduction
- Avatar
- Social media links

## Data Model

### `posts` Table

| Column | Type | Description |
|--------|------|-------------|
| id | INT AUTO_INCREMENT PRIMARY KEY | Post ID |
| title | VARCHAR(255) NOT NULL | Post title |
| content | TEXT NOT NULL | Post content (Markdown) |
| summary | VARCHAR(500) | Summary for list display |
| cover_image | VARCHAR(500) | Cover image URL |
| created_at | DATETIME DEFAULT NOW | Creation time |
| updated_at | DATETIME DEFAULT NOW ON UPDATE | Last update time |

### `images` Table

| Column | Type | Description |
|--------|------|-------------|
| id | INT AUTO_INCREMENT PRIMARY KEY | Image ID |
| post_id | INT NOT NULL | Associated post (FK → posts.id) |
| url | VARCHAR(500) NOT NULL | Image URL |
| filename | VARCHAR(255) NOT NULL | Original filename |
| created_at | DATETIME DEFAULT NOW | Upload time |

### `comments` Table

| Column | Type | Description |
|--------|------|-------------|
| id | INT AUTO_INCREMENT PRIMARY KEY | Comment ID |
| post_id | INT NOT NULL | Associated post (FK → posts.id) |
| nickname | VARCHAR(50) DEFAULT 'Anonymous' | Commenter nickname (optional) |
| content | TEXT NOT NULL | Comment content |
| created_at | DATETIME DEFAULT NOW | Creation time |

## API Design

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/posts` | Post list (paginated, query: `page`, `pageSize`) |
| GET | `/api/posts/:id` | Post detail |
| POST | `/api/posts` | Create post (admin) |
| PUT | `/api/posts/:id` | Update post (admin) |
| DELETE | `/api/posts/:id` | Delete post (admin) |
| POST | `/api/images/upload` | Upload image (multipart/form-data) |
| GET | `/api/posts/:id/comments` | Get comments for a post |
| POST | `/api/posts/:id/comments` | Submit anonymous comment |

## Visual Design

- **Theme**: Dark tech style (GitHub Dark + Vercel aesthetic)
- **Background**: `#0d1117` (main), `#161b22` (cards/surfaces)
- **Primary accent**: `#58a6ff` (links, highlights)
- **Success/action**: `#238636` (buttons)
- **Text**: `#e6edf3` (primary), `#8b949e` (secondary)
- **Border**: `#30363d`
- **Font**: System monospace stack, clean and minimal
- **Layout**: Generous whitespace, focused reading experience

## Deployment Architecture

```
Public Domain (NAT traversal)
        │
        ▼
    Nginx (local)
    ├── /          → Vue 3 static files (port 3000)
    └── /api/*     → Express backend (port 4000)
```

- Frontend: Vue 3 built as static files, served by Nginx
- Backend: Express server on local port 4000
- Nginx: Reverse proxy, routes `/api/*` to backend, everything else to frontend
- NAT traversal: Exposes Nginx port to public domain
