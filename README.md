# 微博网页版的模仿与制作

《高级网页设计 I》课程三级项目 · 命名前缀 `zhang_`

> 姓名：【张海玉】 | 学号：【24001010521】 | 时间：2026.11.30 | 大模型：{Glm.5.3.flash}

## 一、项目简介

以网页端（PC 桌面浏览器）形式模仿微博网页版的核心功能：

- **信息流**：首页微博列表、分类 Tab 与滚动加载
- **话题**：话题筛选与分页列表
- **搜索**：关键词搜索与搜索历史（localStorage 持久化）
- **详情与评论**：URL 传参详情页、评论列表与浏览量
- **登录注册**：正则校验、bcrypt 密码加密、token 鉴权
- **个人中心**：个人资料、我的微博 / 我的收藏、资料修改
- **AI 文案生成**：后端中转调用大模型生成微博文案，一键复制
- **后台管理**：管理员登录、微博 / 用户 / 评论增删改查、ECharts 数据仪表盘

## 二、技术架构

| 层次 | 技术选型 |
| --- | --- |
| 前端 | HTML5 + CSS3 + 原生 JavaScript（ES6+），位于 `frontend/` |
| 后端 | Node.js + Express，RESTful + MVC 分层，位于 `backend/`，端口 **521** |
| 数据库 | MySQL 8.0（库名 `zhang_weibo_mobile_db`），`mysql2` 连接池 |
| 本地资源 | ECharts、animate.css、iconfont（全部本地文件，无 CDN） |
| 安全 | bcryptjs 密码加密 + 服务端 token 鉴权 |

- 前后端分离：后端以 `express.static` 托管 `frontend/`，接口统一 `/api/` 前缀，响应格式 `{ code, msg, data }`。
- 数据库凭据存放于 `backend/.env`（`DB_USER`、`DB_PASSWORD`、`DB_HOST`、`DB_NAME`），不入仓库。

## 三、本地运行步骤

1. 确认本机 MySQL 已启动，并核对 `backend/.env` 中的数据库连接配置。

2. 进入后端目录并安装依赖：

   ```bash
   cd backend
   npm install
   ```

3. 初始化数据库（新建库、建表并写入测试数据）：

   ```bash
   mysql -uroot -p < sql/zhang_init.sql
   ```

   也可直接使用 `backend/zhang_database.md` 中记录的 SQL 重建。

4. 启动后端服务（监听 521 端口）：

   ```bash
   node app.js
   ```

5. 浏览器访问：

   - 前台首页：<http://localhost:521/index.html>
   - 后台入口：<http://localhost:521/admin-login.html>

6. 演示账号：

   - 普通用户：`zhang_szhang` / `Passw0rd521`
   - 管理员：`zhang_admin` / `123456`

7. AI 文案生成需在 `backend/.env` 中配置 `ZHANG_AI_KEY`（密钥仅存后端，前端不可见）。

## 四、开发文档清单

| 文档 | 说明 |
| --- | --- |
| `agents.md` | 项目开发规范（命名、目录、代码风格、记录文件约定） |
| `521-zhy-prompt.md` | AI 提示词记录（时间 / 提示词全文 / 大模型） |
| `backend/zhang_interface.md` | 接口文档（路径 / 方法 / 请求参数 / 响应示例 / 修改时间） |
| `backend/zhang_database.md` | 数据库文档（可独立重建的建表与测试数据 SQL） |
| `backend/sql/zhang_init.sql` | 一键初始化脚本 |
| `微博移动端项目开发规划.md`（上级目录） | 依据 20 项评分标准的项目开发规划 |

## 五、项目结构

```
weibo_project/
├── agents.md / README.md / 521-zhy-prompt.md / .gitignore
├── frontend/
│   ├── index.html / list.html / detail.html / login.html / register.html
│   ├── profile.html / search.html / ai_create.html / about.html
│   ├── hot.html / video.html / message.html
│   ├── admin-login.html / admin-dashboard.html / admin-weibo.html
│   ├── admin-user.html / admin-comment.html
│   ├── css/ (zhang_main.css, lib/)
│   ├── js/ (zhang_*.js, lib/)
│   ├── fonts/ (iconfont.*, remixicon.*)
│   ├── videos/ (本地示例视频)
│   └── images/ (real/ 真实照片, media/ 视频页照片与封面)
└── backend/
    ├── app.js
    ├── config/ models/ controllers/ routes/ middlewares/
    ├── sql/zhang_init.sql
    ├── zhang_interface.md / zhang_database.md
    └── .env（不入库）
```

## 六、Git 仓库地址

- GitHub：https://github.com/0721zhy/0521zhy
- Gitee：https://gitee.com/zhang2261957216/qimodabian
