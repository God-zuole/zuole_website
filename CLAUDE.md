# Zuole Blog — 项目参考

- 每次有代码变更都得进行commit, 但是无需push
- 这个项目主要做移动端的网页, 移动端需要做到易用, 电脑端正常显示即可

## 项目概览

个人博客网站，包含博客文章、匿名评论、图片上传、热点话题排序游戏等功能。单管理员模式，无多用户系统。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vue 3 (`<script setup>`) + Vite 5 + TypeScript + Vue Router 4 + Pinia + Axios |
| 后端 | Node.js + Express 4 + TypeScript (`tsx watch` 开发, `tsc` 编译) |
| 数据库 | MySQL >= 5.7, `mysql2/promise` 连接池 (10 连接) |
| 部署 | Nginx 反向代理, 端口 80 → 前端静态文件 + 后端 4000 |

## 项目结构

```
website/
├── client/          # Vue 3 SPA 前端
│   ├── src/
│   │   ├── views/       # 页面组件
│   │   ├── components/  # 通用组件
│   │   ├── router/      # Vue Router 路由定义
│   │   ├── api/         # Axios 封装
│   │   └── assets/      # 静态资源
│   └── vite.config.ts   # 端口 3000, 代理 /api 和 /uploads 到 localhost:4000
├── server/          # Express 后端
│   ├── src/
│   │   ├── app.ts       # 入口, 路由挂载, 中间件配置
│   │   ├── db.ts        # MySQL 连接池 (dotenv 从上级目录加载 .env)
│   │   └── routes/      # 路由处理: posts.ts, comments.ts, images.ts, admin.ts, hotTopics.ts
│   ├── schema.sql       # 建表 DDL
│   ├── migrate.sql      # 增量迁移
│   └── uploads/         # Multer 上传目录
├── shared/
│   └── types.ts         # 共享 TypeScript 类型 (Post, Comment, Image, PaginatedResponse 等)
├── .env                 # 环境变量 (不提交 git)
└── nginx.conf           # 生产环境 Nginx 配置
```

## npm 脚本 (根目录)

```bash
npm run dev          # 同时启动前端(3000)和后端(4000)
npm run dev:client   # 仅前端
npm run dev:server   # 仅后端
npm run build        # 构建前后端
```

## 数据库

数据库名: `zuole_blog`, 字符集 `utf8mb4`

### 表结构

- **posts** — 博客文章 (id, title, content[Markdown], summary, cover_image, created_at, updated_at)
- **images** — 上传图片, FK→posts (id, post_id, url, filename, created_at)
- **comments** — 匿名评论, FK→posts (id, post_id, nickname, content, created_at)
- **hot_topics** — 热点话题/排序游戏主题 (id, title, columns, theme, fill_color, status, created_at, updated_at)
- **hot_topic_items** — 话题下的选项, FK→hot_topics (id, topic_id, name, fill_color, sort_order)

`hot_topics.status` 枚举: `pending` | `approved` | `rejected`

### 初始化

```bash
mysql -u root -p < server/schema.sql
```

## 环境变量 (.env)

| 变量 | 用途 |
|---|---|
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | MySQL 连接 |
| `PORT` | Express 端口 (默认 4000) |
| `ADMIN_PASSWORD` | 管理员登录密码 |

`.env` 位于项目根目录, server 通过 `path.join(process.cwd(), '..', '.env')` 加载。

## 认证机制

- **单管理员模式**, 密码存于 `ADMIN_PASSWORD` 环境变量
- 登录 `POST /api/admin/login` → 返回随机 32 字节 hex token
- Token 存储在**内存 Set** 中, 服务器重启即失效
- 客户端存 `localStorage.admin_token`, Axios 拦截器自动附加 `Authorization: Bearer <token>`
- 401 时自动清除 token 并跳转 `/admin` 登录页
- 前端路由守卫: `router.beforeEach` 检查 `meta.requiresAuth`

## API 路由

### 公开接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/posts` | 文章列表 (分页: page, pageSize) |
| GET | `/api/posts/:id` | 文章详情 |
| GET | `/api/posts/:id/comments` | 文章评论 |
| POST | `/api/posts/:id/comments` | 提交匿名评论 |
| POST | `/api/admin/login` | 管理员登录 |
| GET | `/api/hot-topics` | 已审核话题列表 |
| GET | `/api/hot-topics/:id` | 话题详情 (含 items) |
| POST | `/api/hot-topics/submit` | 用户提交话题 (进入 pending, 有去重检查) |

### 需认证接口 (Bearer token)

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/posts` | 创建文章 |
| PUT | `/api/posts/:id` | 更新文章 |
| DELETE | `/api/posts/:id` | 删除文章 |
| POST | `/api/images/upload` | 上传图片 (multipart, 5MB 限制) |
| GET | `/api/hot-topics/pending` | 待审核话题列表 |
| POST | `/api/hot-topics` | 管理员创建话题 (自动 approved) |
| PUT | `/api/hot-topics/:id` | 更新话题 |
| PUT | `/api/hot-topics/:id/review` | 审核话题 (approve/reject) |
| DELETE | `/api/hot-topics/:id` | 删除话题 |

### 静态文件

- `/uploads/*` → `server/uploads/` 目录

## 关键设计决策

1. **Monorepo**: npm workspaces, `client` 和 `server` 各有独立 `package.json`
2. **单管理员**: 无用户注册系统, 一个密码管所有管理操作
3. **Markdown 博客**: 文章内容为 Markdown, 前端用 `marked` 渲染
4. **匿名评论**: 无需登录, 仅需昵称 (默认 Anonymous)
5. **热点话题排序游戏**: 用户可创建话题、拖拽打分、截图分享; 话题需管理员审核
6. **内存 Token**: 无持久化 session/JWT, 重启需重新登录 (单管理员场景可接受)
7. **数据库初始化**: 需手动执行 `schema.sql`, 无自动迁移机制; 增量变更通过 `migrate.sql` 手动执行

## 开发注意事项

- 后端 `db.ts` 从 `process.cwd()` 上一级找 `.env`, 所以需从项目根目录启动或确保 server 能找到它
- 前端开发端口 3000, 后端 4000, Vite 自动代理 `/api` 和 `/uploads`
- `restart-server.bat` 用于 Windows 下重启开发服务器
- `color.md` 包含 2026 年 20 种流行色, 用于排序游戏的颜色预设
