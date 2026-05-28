# Zuole Blog

个人博客网站，支持博文发布、图片展示和匿名留言。

## 技术栈

- **前端**：Vue 3 + Vite + TypeScript + Vue Router + Pinia
- **后端**：Node.js + Express + TypeScript
- **数据库**：MySQL
- **图片存储**：本地文件系统（Multer）

## 项目结构

```
website/
├── client/          # Vue 3 前端
├── server/          # Express 后端
├── shared/          # 共享 TypeScript 类型
├── nginx.conf       # Nginx 反向代理配置
└── package.json     # Monorepo workspace
```

## 本地部署

### 1. 环境要求

- Node.js >= 18
- MySQL >= 5.7
- npm >= 9

### 2. 克隆项目

```bash
git clone https://github.com/God-zuole/zuole_website.git
cd zuole_website
```

### 3. 安装依赖

```bash
npm install
```

### 4. 初始化数据库

确保 MySQL 服务已启动，然后执行建表脚本：

```bash
mysql -u root -p < server/schema.sql
```

如果 MySQL 有密码，会提示输入密码。这会自动创建 `zuole_blog` 数据库和 `posts`、`images`、`comments` 三张表。

### 5. 配置数据库连接（可选）

默认连接配置：
- Host: `localhost`
- Port: `3306`
- User: `root`
- Password: （空）
- Database: `zuole_blog`

如需修改，设置环境变量：

```bash
export DB_HOST=localhost
export DB_PORT=3306
export DB_USER=root
export DB_PASSWORD=your_password
export DB_NAME=zuole_blog
```

### 6. 启动后端

```bash
npm run dev:server
```

后端运行在 http://localhost:4000

### 7. 启动前端

新开一个终端：

```bash
npm run dev:client
```

前端运行在 http://localhost:3000，API 请求会自动代理到后端。

### 8. 访问

打开浏览器访问 http://localhost:3000

## 生产部署

### 构建前端

```bash
npm run build:client
```

构建产物在 `client/dist/` 目录。

### 配置 Nginx

编辑 `nginx.conf`，修改 `server_name` 和 `root` 路径：

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        root /path/to/website/client/dist;
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:4000;
    }
}
```

启动后端和 Nginx 后，通过内网穿透将 Nginx 端口暴露到公网域名即可。

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/posts` | 博文列表（分页：`page`, `pageSize`） |
| GET | `/api/posts/:id` | 博文详情 |
| POST | `/api/posts` | 创建博文 |
| PUT | `/api/posts/:id` | 更新博文 |
| DELETE | `/api/posts/:id` | 删除博文 |
| POST | `/api/images/upload` | 上传图片 |
| GET | `/api/posts/:id/comments` | 获取留言 |
| POST | `/api/posts/:id/comments` | 提交匿名留言 |
