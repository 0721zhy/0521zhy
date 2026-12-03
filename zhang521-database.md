<!--
 * 文件说明: 微博移动端项目数据库设计文档（SQLite，4 张表 + 3 个索引，内容与 backend/zhang521_db.js 与 zhang521.sql 一致）
 * 姓名: zhang521
 * 学号: zhang521
 * 时间: 2026-12
-->

# 微博移动端项目数据库文档

> 项目：微博移动端的模仿与制作（命名前缀 zhang521）
> 本文档依据 `backend/zhang521_db.js`（建库建表与种子数据写入）与 `backend/zhang521.sql`（一键重建脚本）的实际实现编写，表结构、字段、索引与测试数据均与代码一致。

## 一、数据库概述

| 项目 | 说明 |
| --- | --- |
| 数据库类型 | SQLite（单文件数据库，无需独立数据库服务） |
| 数据库文件 | `backend/zhang521_weibo.sqlite`（已被 `.gitignore` 排除，不进 Git 仓库） |
| 驱动方式 | Node.js 内置 `node:sqlite` 模块的 `DatabaseSync` 类（零第三方依赖，Node 22+ 可用） |
| 建库方式 | **启动自动建库**：`node app.js` 启动时 `zhang521_db.js` 自动创建数据库文件、4 张表与 3 个索引（`CREATE TABLE/INDEX IF NOT EXISTS`，已存在则跳过），并在用户表为空时自动写入测试数据（重复启动不会重复插入） |
| 一键重建 | 可执行 `backend/zhang521.sql`（含 `DROP TABLE IF EXISTS` + 建表 + 索引 + 全部测试数据 INSERT）在空 SQLite 库中一键重建 |
| 表清单 | `zhang521_user`（用户）、`zhang521_weibo`（微博）、`zhang521_comment`（评论）、`zhang521_token`（登录令牌） |

## 二、表结构设计

### 2.1 zhang521_user 用户表

| 字段名 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 用户唯一标识 |
| username | TEXT | UNIQUE NOT NULL | 登录用户名，注册时后端做唯一性校验（4~16 位字母数字下划线） |
| password | TEXT | NOT NULL | bcryptjs 加密后的密文（cost 10），禁止明文存储 |
| nickname | TEXT | — | 用户昵称（列表、详情展示用） |
| avatar | TEXT | — | 头像路径（本地 images 目录，如 `/images/avatar1.png`） |
| created_at | TEXT | — | 注册时间（`yyyy-MM-dd HH:mm:ss` 文本格式） |

### 2.2 zhang521_weibo 微博表

| 字段名 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 微博唯一标识 |
| user_id | INTEGER | NOT NULL，FOREIGN KEY → zhang521_user(id) | 作者用户 id |
| content | TEXT | NOT NULL | 微博正文 |
| image | TEXT | — | 配图路径，可为 NULL（纯文字微博） |
| topic | TEXT | — | 所属话题（如：数码科技、旅行日记、美食探店） |
| views | INTEGER | DEFAULT 0 | 浏览量（详情页每访问一次 +1） |
| created_at | TEXT | — | 发布时间（`yyyy-MM-dd HH:mm:ss` 文本格式） |

### 2.3 zhang521_comment 评论表

| 字段名 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 评论唯一标识 |
| weibo_id | INTEGER | NOT NULL，FOREIGN KEY → zhang521_weibo(id) | 所属微博 id |
| user_id | INTEGER | NOT NULL，FOREIGN KEY → zhang521_user(id) | 评论人用户 id |
| content | TEXT | NOT NULL | 评论内容 |
| created_at | TEXT | — | 评论时间（`yyyy-MM-dd HH:mm:ss` 文本格式） |

### 2.4 zhang521_token 登录令牌表

| 字段名 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| token | TEXT | PRIMARY KEY | 服务端随机生成的登录令牌（`crypto.randomBytes(32).toString('hex')`，64 位 hex 字符串） |
| user_id | INTEGER | — | 所属用户 id |
| expired_at | TEXT | — | 过期时间（签发时间 + 7 天），鉴权中间件据此判断 token 是否有效 |

> 说明：token 采用服务端存储方案（而非 JWT），登出或删除用户时直接删除对应 token 记录即可使令牌失效。

### 2.5 索引说明

数据库文件中共建立 **3 个索引**（`zhang521_db.js` 与 `zhang521.sql` 中一致），均为加速高频查询而建：

| 索引名 | 所在表 | 索引字段 | 用途 |
| --- | --- | --- | --- |
| idx_zhang521_weibo_topic | zhang521_weibo | topic | 加速话题筛选查询（`/api/weibo/list?topic=xxx` 的 LIKE / 分组过滤） |
| idx_zhang521_weibo_user | zhang521_weibo | user_id | 加速按作者查询微博（个人中心"我的微博"、后台用户微博数统计） |
| idx_zhang521_comment_weibo | zhang521_comment | weibo_id | 加速按微博取评论列表（详情页评论、删除微博时级联删评论） |

### 2.6 关联关系

实体间均为一对多关系：

- **用户 : 微博 = 1 : N** —— 一个用户可发布多条微博，`zhang521_weibo.user_id` 外键关联 `zhang521_user.id`；
- **用户 : 评论 = 1 : N** —— 一个用户可发表多条评论，`zhang521_comment.user_id` 外键关联 `zhang521_user.id`；
- **微博 : 评论 = 1 : N** —— 一条微博下可有多条评论，`zhang521_comment.weibo_id` 外键关联 `zhang521_weibo.id`。

关联查询与级联约定（与代码实现一致）：

- 列表 / 详情 / 评论查询均使用 JOIN 关联用户表取昵称与头像（如 `zhang521Routes` 中的 `JOIN zhang521_user`）；
- 删除微博时先删该微博下全部评论，再删微博本身（`DELETE /api/admin/weibo/:id`）；
- 删除用户时按"其微博下的评论 → 其本人评论 → 其微博 → 其 token → 用户"的顺序级联删除（`DELETE /api/admin/user/:id`），保证外键一致性。

## 三、建表 SQL

完整重建脚本位于 `backend/zhang521.sql`，其中 **INSERT 测试数据语句（用户 13 条、微博 18 条、评论 24 条）全部写在 zhang521.sql 中**，此处仅贴建表与索引部分：

```sql
DROP TABLE IF EXISTS zhang521_comment;
DROP TABLE IF EXISTS zhang521_weibo;
DROP TABLE IF EXISTS zhang521_user;
DROP TABLE IF EXISTS zhang521_token;

CREATE TABLE zhang521_user (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,          -- bcrypt 密文
  nickname TEXT,
  avatar TEXT,
  created_at TEXT
);

CREATE TABLE zhang521_weibo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  image TEXT,
  topic TEXT,
  views INTEGER DEFAULT 0,
  created_at TEXT,
  FOREIGN KEY (user_id) REFERENCES zhang521_user(id)
);

CREATE TABLE zhang521_comment (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  weibo_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT,
  FOREIGN KEY (weibo_id) REFERENCES zhang521_weibo(id),
  FOREIGN KEY (user_id) REFERENCES zhang521_user(id)
);

CREATE TABLE zhang521_token (
  token TEXT PRIMARY KEY,
  user_id INTEGER,
  expired_at TEXT
);

-- 索引：加速话题筛选、按作者查询、按微博取评论
CREATE INDEX idx_zhang521_weibo_topic ON zhang521_weibo(topic);
CREATE INDEX idx_zhang521_weibo_user ON zhang521_weibo(user_id);
CREATE INDEX idx_zhang521_comment_weibo ON zhang521_comment(weibo_id);
```

## 四、测试数据说明

测试数据由 `zhang521_db.js` 在首次启动时自动写入（用户表为空时执行），总量为：**用户 13 条、微博 18 条、评论 24 条**。`zhang521.sql` 中为一次生成后的固定快照，二者字段与分布一致。

### 4.1 用户数据（13 条）

- 昵称贴近真实微博场景：数码老张、旅游笔记、美食侦探小王、影视杂谈、健身打卡人、考研日记、咖啡因依赖、摄影手记、深夜食堂常客、职场新人V、追剧少女、城野漫步，以及**管理员**；
- 用户名统一带 `zhang521_` 前缀（如 `zhang521_shuzhang`），第 13 条为管理员 `zhang521_admin`；
- 注册时间分布在 8~32 天前（管理员为 45 天前），保证列表排序自然。

| 演示账号 | 密码（明文） | 角色 | 说明 |
| --- | --- | --- | --- |
| zhang521_lvyou 等普通用户 | `Passw0rd521` | 普通用户 | 12 个普通用户密码相同，便于课堂演示 |
| zhang521_admin | `Admin@521` | 管理员 | 后台 `admin-login.html` 登录入口使用 |

> 数据库中存储的均为 **bcrypt 密文**（cost 10，形如 `$2b$10$...`），文档与代码中不出现明文以外的可逆信息；上述明文密码仅用于登录演示。

### 4.2 微博数据（18 条，六大话题分布）

微博均匀覆盖六大话题，每话题 3 条，正文为真实口语化中文微博文案，部分带本地 SVG 配图，views 为 89~876 的随机分布：

| 话题 | 条数 | 内容方向 |
| --- | --- | --- |
| 数码科技 | 3 | 折叠屏上手、换固态硬盘、无线耳机 |
| 旅行日记 | 3 | 滨海路骑行、初冬银杏、夜爬泰山 |
| 美食探店 | 3 | 手冲咖啡店、深夜炸串、川菜水煮鱼 |
| 影视娱乐 | 3 | 科幻片二刷、追剧、老片重映 |
| 健身打卡 | 3 | 深蹲进阶、晨跑五公里、下班撸铁 |
| 校园生活 | 3 | 考研占座、错题重抄、毕业答辩 |

**发布时间分布**：种子按"距今天数"动态生成（0.15 ~ 6.8 天前），确保**近 7 天每天都有新增微博**，仪表盘折线图有真实数据。按 `zhang521.sql` 快照的按天分布如下：

| 日期 | 新增微博数 | 对应微博 id |
| --- | --- | --- |
| 2026-12-03（当天） | 2 | 1、2 |
| 2026-12-02 | 3 | 3、4、5 |
| 2026-12-01 | 2 | 6、7 |
| 2026-11-30 | 2 | 8、9 |
| 2026-11-29 | 3 | 10、11、12 |
| 2026-11-28 | 2 | 13、14 |
| 2026-11-27 | 3 | 15、16、17 |

（id 18 发布于 2026-11-26，作为更早的历史数据存在，不进入"近 7 天"统计窗口。）

### 4.3 评论数据（24 条）

- 分布在 15 条微博下（评论数 1~3 条不等），内容贴合原微博语境（如"求测评！续航到底怎么样？"、"豆单小黑板这个细节好评"、"毕业快乐，前程似锦"）；
- 评论人来自 13 个用户中的多位，形成真实的互动关系；
- 评论时间 = 所属微博发布时间 + 2~8 小时偏移，保证评论时间晚于微博发布时间。

### 4.4 zhang521_token 表

为空表，运行时由登录接口动态写入（每次登录插入一条 64 位 hex token，7 天过期）。演示时先调用 `/api/user/login` 获取 token 即可。

## 五、数据库重建步骤

需要重置数据或迁移环境时，按以下 3 步重建：

**第 1 步：删除现有数据库文件**

关闭正在运行的后端进程（`Ctrl+C`），删除 `backend/zhang521_weibo.sqlite`。

**第 2 步：重建库（两种方式二选一）**

- 方式 A（推荐，自动建库 + 自动写种子数据）：在 `backend` 目录执行：

  ```bash
  node app.js
  ```

  启动日志输出 `zhang521 测试数据初始化完成: 用户 13 / 微博 18 / 评论 24` 即为成功（若输出"数据库已初始化…跳过"说明旧文件未删干净）。

- 方式 B（SQL 脚本一键重建）：使用 DB Browser for SQLite / Navicat 等工具打开（或新建）`backend/zhang521_weibo.sqlite`，**执行 `backend/zhang521.sql` 全脚本**（含 DROP / CREATE / INSERT），完成后启动 `node app.js`。

**第 3 步：验证**

- 打开 `http://localhost:3000/api/weibo/list?page=1&size=10`，应返回 `"total": 18`；
- 管理员登录后请求 `http://localhost:3000/api/admin/stat`，应返回 `"user_total": 13, "weibo_total": 18, "comment_total": 24`，且 `last7days` 数组与 4.2 节分布一致；
- 用演示账号 `zhang521_admin / Admin@521` 登录 `admin-login.html`，进入后台仪表盘核对图表数据。
