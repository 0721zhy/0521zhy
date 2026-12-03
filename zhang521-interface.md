<!--
 * 文件说明: 微博移动端项目前后端接口文档（13 个主接口 + 4 个扩展接口，内容与 backend 路由代码逐一对应）
 * 姓名: zhang521
 * 学号: zhang521
 * 时间: 2026-12
-->

# 微博移动端项目接口文档

> 项目：微博移动端的模仿与制作（命名前缀 zhang521）
> 本文档依据 `backend/zhang521_routes_weibo.js`、`zhang521_routes_user.js`、`zhang521_routes_admin.js`、`zhang521_routes_ai.js`、`zhang521_auth.js` 的实际实现编写，字段名、参数名、响应结构与错误码均与代码一致。

## 一、概述

### 1.1 BASE_URL

| 环境 | BASE_URL | 说明 |
| --- | --- | --- |
| 本地开发 | `http://localhost:3000` | 后端 Express 服务监听 3000 端口（`node app.js` 启动），同时静态托管项目根目录，前端页面可直接以相对路径 `/api/...` 访问 |
| Live Server 联调 | `http://localhost:3000` | 前端经 VSCode Live Server（5500 端口）打开时，`zhang521_common.js` 中的 `zhang521ApiBase()` 自动切换为跨域访问 3000 端口，后端已开启 CORS |

### 1.2 统一响应格式

所有接口统一返回 JSON 对象 `{code, message, data}`：

```json
{ "code": 0, "message": "success", "data": { } }
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| code | number | `0` 表示成功；非 0 为业务错误码（见 1.3）；鉴权失败固定为 `401` |
| message | string | 提示信息，成功时为 `success` 或操作结果（如"注册成功"），失败时为具体原因 |
| data | object / array / null | 业务数据，失败时为 `null` |

### 1.3 业务错误码表

以下错误码均已在代码中逐个核实（grep `code:` 确认）：

| 错误码 | 含义 | HTTP 状态 | 触发场景（对应代码位置） |
| --- | --- | --- | --- |
| 0 | 成功 | 200 | 所有正常响应 |
| 1001 | 用户名已存在 | 200 | 注册时 username 唯一性冲突（zhang521_routes_user.js register） |
| 1002 | 登录失败 / 请求过频 | 200 | 登录用户名或密码错误；AI 生成超过每用户每分钟 5 次频控 |
| 1003 | 参数缺失或格式不合法 | 200 | 各接口必填参数为空、用户名/密码格式校验不通过、更新字段为空、作者用户不存在等 |
| 1004 | 数据不存在 | 200 | 微博 / 用户 / 评论 id 不存在（detail、admin 编辑与删除接口） |
| 401 | 未登录或登录已失效 | **401** | token 缺失、token 不存在或已过期（zhang521_auth.js 中间件统一返回） |
| 404 | 接口不存在 | **404** | 请求路径未匹配任何路由（app.js 统一兜底） |

### 1.4 鉴权方式

- 登录成功后，服务端通过 `crypto.randomBytes(32).toString('hex')` 生成 **64 位随机 hex token**，写入 `zhang521_token` 表，有效期 **7 天**（`expired_at`）；
- 需要 token 的接口统一在请求头携带：

```
Authorization: Bearer <token>
```

- 鉴权中间件（`zhang521_auth.js`）校验 token 存在且未过期，通过后将当前用户 id 挂载到 `req.zhang521UserId`；校验失败统一返回 HTTP 401 与固定 JSON 结构。
- 前端约定：收到 401 → 清除 `localStorage` 中的 `zhang521_token` → 跳转登录页（前台 `login.html`，后台 `admin-login.html`）。

**统一 401 响应示例**（适用于所有需 token 接口）：

```json
{ "code": 401, "message": "未登录或登录已失效", "data": null }
```

## 二、接口一览表

| 序号 | 功能 | 方法 | 路径 | 需 token |
| --- | --- | --- | --- | --- |
| 1 | 微博分页列表（话题 / 作者双筛选） | GET | /api/weibo/list | 否 |
| 2 | 微博详情（含评论列表） | GET | /api/weibo/detail | 否 |
| 3 | 微博搜索 | GET | /api/weibo/search | 否 |
| 4 | 用户注册 | POST | /api/user/register | 否 |
| 5 | 用户登录 | POST | /api/user/login | 否 |
| 6 | 个人信息（含微博数） | GET | /api/user/profile | 是 |
| 7 | 后台发布微博 | POST | /api/admin/weibo/add | 是 |
| 8 | 后台编辑微博 | PUT | /api/admin/weibo/:id | 是 |
| 9 | 后台删除微博（级联删评论） | DELETE | /api/admin/weibo/:id | 是 |
| 10 | 后台用户列表（含微博数，不含密码） | GET | /api/admin/user/list | 是 |
| 11 | 后台评论列表（关联微博与评论人） | GET | /api/admin/comment/list | 是 |
| 12 | 后台统计数据（近 7 天新增） | GET | /api/admin/stat | 是 |
| 13 | AI 文案生成（后端中转大模型） | POST | /api/ai/generate | 是 |
| 扩展 1 | 后台编辑用户（昵称 / 头像） | PUT | /api/admin/user/:id | 是 |
| 扩展 2 | 后台删除用户（级联删除） | DELETE | /api/admin/user/:id | 是 |
| 扩展 3 | 后台编辑评论 | PUT | /api/admin/comment/:id | 是 |
| 扩展 4 | 后台删除评论 | DELETE | /api/admin/comment/:id | 是 |

## 三、前台微博接口（无需 token）

### 3.1 GET /api/weibo/list —— 微博分页列表

- **功能说明**：分页返回微博列表，按 `created_at` 倒序；支持 `topic` 话题模糊筛选与 `user_id` 按作者过滤（两条件可同时生效，AND 组合）；每条记录 JOIN 用户表携带作者昵称与头像。
- **是否需要 token**：否

**请求参数**（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | number | 否 | 页码，默认 1（小于 1 按 1 处理） |
| size | number | 否 | 每页条数，默认 10 |
| topic | string | 否 | 话题名，模糊匹配（LIKE %topic%），不传返回全部 |
| user_id | number | 否 | 作者用户 id，传入后仅返回该用户的微博（个人中心"我的微博"使用） |

**成功响应示例**（`GET /api/weibo/list?page=1&size=10`，测试库共 18 条）：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "total": 18,
    "page": 1,
    "size": 10,
    "list": [
      {
        "id": 1,
        "user_id": 1,
        "nickname": "数码老张",
        "avatar": "/images/avatar1.png",
        "content": "今天上手了新款折叠屏，手感比想象中轻不少，铰链质感也进步明显，外屏亮度直接拉满，续航晚上再测。#数码科技#",
        "image": "/images/weibo_1.svg",
        "topic": "数码科技",
        "views": 328,
        "created_at": "2026-12-03 12:08:33"
      },
      {
        "id": 2,
        "user_id": 1,
        "nickname": "数码老张",
        "avatar": "/images/avatar1.png",
        "content": "给老笔记本换了块固态硬盘，开机从四十秒干到八秒，这钱花得太值了，早换早享受。#数码科技#",
        "image": null,
        "topic": "数码科技",
        "views": 156,
        "created_at": "2026-12-03 03:44:33"
      }
    ]
  }
}
```

**失败响应示例**：本接口参数均有默认值，正常传参下无业务失败场景；数据库为空时返回 `{ "code": 0, "message": "success", "data": { "total": 0, "page": 1, "size": 10, "list": [] } }`。

### 3.2 GET /api/weibo/detail?id=1 —— 微博详情（含评论）

- **功能说明**：返回单条微博详情（含作者昵称头像），同时该微博浏览量 `views` 自增 1（每访问一次累加一次，响应中为累加后的值）；并返回该微博的评论列表（按评论时间正序，评论项带评论人昵称头像）与评论总数。
- **是否需要 token**：否

**请求参数**（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | number | 是 | 微博 id |

**成功响应示例**（`GET /api/weibo/detail?id=1`，种子数据该微博原始浏览量 328）：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "weibo": {
      "id": 1,
      "user_id": 1,
      "nickname": "数码老张",
      "avatar": "/images/avatar1.png",
      "content": "今天上手了新款折叠屏，手感比想象中轻不少，铰链质感也进步明显，外屏亮度直接拉满，续航晚上再测。#数码科技#",
      "image": "/images/weibo_1.svg",
      "topic": "数码科技",
      "views": 329,
      "created_at": "2026-12-03 12:08:33"
    },
    "comment_count": 3,
    "comments": [
      {
        "id": 1,
        "nickname": "旅游笔记",
        "avatar": "/images/avatar2.png",
        "content": "求测评！续航到底怎么样？",
        "created_at": "2026-12-03 14:08:33"
      },
      {
        "id": 2,
        "nickname": "咖啡因依赖",
        "avatar": "/images/avatar7.png",
        "content": "外屏亮度这点对户外党太重要了",
        "created_at": "2026-12-03 15:08:33"
      },
      {
        "id": 3,
        "nickname": "追剧少女",
        "avatar": "/images/avatar11.png",
        "content": "蹲一个详细开箱",
        "created_at": "2026-12-03 17:08:33"
      }
    ]
  }
}
```

**失败响应示例**：

```json
{ "code": 1003, "message": "参数 id 不能为空", "data": null }
```

```json
{ "code": 1004, "message": "微博不存在", "data": null }
```

### 3.3 GET /api/weibo/search?kw=打卡 —— 微博搜索

- **功能说明**：按关键词对微博正文 `content` 或话题 `topic` 做 LIKE 模糊匹配，`created_at` 倒序分页返回。
- **是否需要 token**：否

**请求参数**（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| kw | string | 是 | 搜索关键词，为空返回 1003 |
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页条数，默认 10 |

**成功响应示例**（`GET /api/weibo/search?kw=打卡&page=1&size=10`，命中话题"健身打卡"及正文含"打卡"的 3 条）：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "kw": "打卡",
    "total": 3,
    "page": 1,
    "size": 10,
    "list": [
      {
        "id": 13,
        "user_id": 5,
        "nickname": "健身打卡人",
        "avatar": "/images/avatar5.png",
        "content": "深蹲重量终于上到自重了，从空杆到自重用了半年，数据不会骗人，继续练。#健身打卡#",
        "image": "/images/weibo_13.svg",
        "topic": "健身打卡",
        "views": 367,
        "created_at": "2026-11-28 15:44:33"
      },
      {
        "id": 14,
        "user_id": 5,
        "nickname": "健身打卡人",
        "avatar": "/images/avatar5.png",
        "content": "晨跑五公里打卡，今天空气很干净，配速比上周快了十五秒，状态回来了。#健身打卡#",
        "image": null,
        "topic": "健身打卡",
        "views": 254,
        "created_at": "2026-11-28 06:08:33"
      },
      {
        "id": 15,
        "user_id": 10,
        "nickname": "职场新人V",
        "avatar": "/images/avatar10.png",
        "content": "下班去健身房撸了一小时铁，比躺着刷手机舒服多了，运动完的快乐是实打实的。#健身打卡#",
        "image": null,
        "topic": "健身打卡",
        "views": 198,
        "created_at": "2026-11-27 20:32:33"
      }
    ]
  }
}
```

**失败响应示例**：

```json
{ "code": 1003, "message": "搜索关键词不能为空", "data": null }
```

## 四、用户接口

### 4.1 POST /api/user/register —— 用户注册

- **功能说明**：用户注册。后端二次校验用户名格式（4~16 位字母数字下划线）与密码长度（6~18 位），校验用户名唯一性，密码使用 bcryptjs 加密（cost 10）后入库，头像默认 `/images/avatar_default.png`。
- **是否需要 token**：否

**请求参数**（Body，JSON）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| username | string | 是 | 4~16 位字母数字下划线 |
| password | string | 是 | 长度 6~18 位 |
| nickname | string | 是 | 用户昵称 |

**成功响应示例**：

```json
{
  "code": 0,
  "message": "注册成功",
  "data": { "id": 14, "username": "zhang521_demo", "nickname": "演示用户" }
}
```

**失败响应示例**：

```json
{ "code": 1003, "message": "用户名、密码与昵称不能为空", "data": null }
```

```json
{ "code": 1003, "message": "用户名需为 4~16 位字母数字下划线", "data": null }
```

```json
{ "code": 1003, "message": "密码长度需为 6~18 位", "data": null }
```

```json
{ "code": 1001, "message": "用户名已存在", "data": null }
```

### 4.2 POST /api/user/login —— 用户登录

- **功能说明**：用户名 + 密码登录。密码使用 `bcrypt.compareSync` 比对；验证通过后服务端生成 64 位随机 hex token（`crypto.randomBytes(32)`），写入 `zhang521_token` 表并设置 7 天过期时间，响应返回 token 与用户基本信息。
- **是否需要 token**：否

**请求参数**（Body，JSON）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| username | string | 是 | 登录用户名 |
| password | string | 是 | 登录密码（明文传输，服务端 bcrypt 比对密文） |

**成功响应示例**：

```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "token": "9f2b7c4de86a51f30ba4c2d97e6185fa3c07b9d24e5f861a72c09d3b8e51f467",
    "userInfo": {
      "id": 2,
      "username": "zhang521_lvyou",
      "nickname": "旅游笔记",
      "avatar": "/images/avatar2.png"
    }
  }
}
```

**失败响应示例**：

```json
{ "code": 1003, "message": "用户名与密码不能为空", "data": null }
```

```json
{ "code": 1002, "message": "用户名或密码错误", "data": null }
```

### 4.3 GET /api/user/profile —— 个人信息

- **功能说明**：返回当前登录用户的资料（不含密码），并附带其发布的微博总数 `weibo_count`。
- **是否需要 token**：**是**

**请求参数**：无（用户身份由 token 解析得出，中间件挂载 `req.zhang521UserId`）

**成功响应示例**：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "id": 2,
    "username": "zhang521_lvyou",
    "nickname": "旅游笔记",
    "avatar": "/images/avatar2.png",
    "created_at": "2026-11-03 15:44:33",
    "weibo_count": 1
  }
}
```

**失败响应示例**（HTTP 401）：

```json
{ "code": 401, "message": "未登录或登录已失效", "data": null }
```

## 五、后台管理接口（全部需要 token）

> 以下接口经 `zhang521Router.use(zhang521Auth)` 统一挂载鉴权中间件，token 缺失 / 失效一律返回 1.4 节的 401 结构。

### 5.1 POST /api/admin/weibo/add —— 后台发布微博

- **功能说明**：后台发布微博，`views` 初始为 0；`user_id` 未传时默认以当前登录用户为作者，传入的 `user_id` 必须存在。
- **是否需要 token**：是

**请求参数**（Body，JSON）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| user_id | number | 否 | 作者用户 id，缺省取当前登录用户 id |
| content | string | 是 | 微博正文，不能为空 |
| image | string | 否 | 配图路径，可为空 |
| topic | string | 否 | 话题名，可为空 |

**成功响应示例**：

```json
{
  "code": 0,
  "message": "发布成功",
  "data": {
    "id": 19,
    "user_id": 13,
    "content": "后台管理端发布的一条测试微博。",
    "image": null,
    "topic": "数码科技",
    "views": 0,
    "created_at": "2026-12-03 20:15:00"
  }
}
```

**失败响应示例**：

```json
{ "code": 1003, "message": "微博内容不能为空", "data": null }
```

```json
{ "code": 1003, "message": "作者用户不存在", "data": null }
```

### 5.2 PUT /api/admin/weibo/:id —— 后台编辑微博

- **功能说明**：按 id 编辑微博，请求体中仅传需要修改的字段（`content` / `image` / `topic` 动态拼接 UPDATE）；一个字段都不传返回 1003。
- **是否需要 token**：是

**请求参数**：

| 参数 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| id | 路径 | number | 是 | 微博 id |
| content | Body | string | 否 | 新正文 |
| image | Body | string | 否 | 新配图路径，传空字符串置为 NULL |
| topic | Body | string | 否 | 新话题，传空字符串置为 NULL |

**成功响应示例**：

```json
{ "code": 0, "message": "更新成功", "data": { "id": 3 } }
```

**失败响应示例**：

```json
{ "code": 1004, "message": "微博不存在", "data": null }
```

```json
{ "code": 1003, "message": "没有需要更新的字段", "data": null }
```

### 5.3 DELETE /api/admin/weibo/:id —— 后台删除微博

- **功能说明**：按 id 删除微博，**级联删除该微博下的全部评论**（先删评论再删微博，保证外键一致性）。
- **是否需要 token**：是

**请求参数**：

| 参数 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| id | 路径 | number | 是 | 微博 id |

**成功响应示例**：

```json
{ "code": 0, "message": "删除成功", "data": null }
```

**失败响应示例**：

```json
{ "code": 1004, "message": "微博不存在", "data": null }
```

### 5.4 GET /api/admin/user/list —— 后台用户列表

- **功能说明**：分页返回用户列表，支持按 `username` 或 `nickname` 模糊搜索；**响应不包含 password 字段**；每项附带子查询统计的 `weibo_count`（该用户微博数），按 id 正序排列。
- **是否需要 token**：是

**请求参数**（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页条数，默认 10 |
| kw | string | 否 | 搜索关键词，匹配 username 或 nickname |

**成功响应示例**（测试库共 13 个用户）：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "total": 13,
    "page": 1,
    "size": 10,
    "list": [
      {
        "id": 1,
        "username": "zhang521_shuzhang",
        "nickname": "数码老张",
        "avatar": "/images/avatar1.png",
        "created_at": "2026-11-01 15:44:33",
        "weibo_count": 2
      },
      {
        "id": 2,
        "username": "zhang521_lvyou",
        "nickname": "旅游笔记",
        "avatar": "/images/avatar2.png",
        "created_at": "2026-11-03 15:44:33",
        "weibo_count": 1
      },
      {
        "id": 13,
        "username": "zhang521_admin",
        "nickname": "管理员",
        "avatar": "/images/avatar_admin.png",
        "created_at": "2026-10-19 15:44:33",
        "weibo_count": 0
      }
    ]
  }
}
```

**失败响应示例**：仅需 token，无业务失败场景；token 无效时返回 401 结构。

### 5.5 GET /api/admin/comment/list —— 后台评论列表

- **功能说明**：分页返回评论列表，支持按评论内容模糊搜索；每项 JOIN 微博表与用户表，附带所属微博 id、微博正文摘要 `weibo_content` 与评论人昵称，按评论时间倒序。
- **是否需要 token**：是

**请求参数**（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页条数，默认 10 |
| kw | string | 否 | 搜索关键词，匹配评论内容 |

**成功响应示例**（测试库共 24 条评论）：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "total": 24,
    "page": 1,
    "size": 10,
    "list": [
      {
        "id": 5,
        "weibo_id": 4,
        "weibo_content": "在大连滨海路骑行了一下午，海风和日落都太治愈了，路线整理好放评论区，周末走起。#旅行日记#",
        "nickname": "健身打卡人",
        "content": "求路线分享！",
        "created_at": "2026-12-02 11:56:33"
      },
      {
        "id": 1,
        "weibo_id": 1,
        "weibo_content": "今天上手了新款折叠屏，手感比想象中轻不少，铰链质感也进步明显，外屏亮度直接拉满，续航晚上再测。#数码科技#",
        "nickname": "旅游笔记",
        "content": "求测评！续航到底怎么样？",
        "created_at": "2026-12-03 14:08:33"
      }
    ]
  }
}
```

**失败响应示例**：仅需 token，无业务失败场景。

### 5.6 GET /api/admin/stat —— 后台统计数据

- **功能说明**：仪表盘数据源，全部来自真实数据库查询（禁止前端写死）。返回用户总数、微博总数、评论总数，以及**近 7 天（含今天）每天新增微博数数组 `last7days`**（按日期分组查询后映射到连续 7 天，无数据的日期补 0；每项同时输出 `count` 与 `new_weibo` 两个同值字段，兼容前端不同取值方式）。
- **是否需要 token**：是

**请求参数**：无

**成功响应示例**（以 2026-12-03 为当天，对应种子数据分布）：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "user_total": 13,
    "weibo_total": 18,
    "comment_total": 24,
    "last7days": [
      { "date": "2026-11-27", "count": 3, "new_weibo": 3 },
      { "date": "2026-11-28", "count": 2, "new_weibo": 2 },
      { "date": "2026-11-29", "count": 3, "new_weibo": 3 },
      { "date": "2026-11-30", "count": 2, "new_weibo": 2 },
      { "date": "2026-12-01", "count": 2, "new_weibo": 2 },
      { "date": "2026-12-02", "count": 3, "new_weibo": 3 },
      { "date": "2026-12-03", "count": 2, "new_weibo": 2 }
    ]
  }
}
```

**失败响应示例**：仅需 token，无业务失败场景。

## 六、AI 文案接口

### 6.1 POST /api/ai/generate —— AI 文案生成

- **功能说明**：由后端中转调用大模型 API 生成微博文案。大模型密钥仅存于 `backend/.env`（`ZHANG521_AI_KEY`），**不出后端、不进前端**；请求设置 **10 秒超时**（AbortController），调用失败 / 超时 / 返回内容为空时降级为本地模板文案（响应带 `fallback: true`，code 仍为 0）；内置**每用户每分钟 5 次**频控（内存 Map 实现），超限返回 1002。
- **是否需要 token**：是

**请求参数**（Body，JSON）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| topic | string | 是 | 文案主题，为空返回 1003 |

**成功响应示例**（大模型正常返回）：

```json
{
  "code": 0,
  "message": "生成成功",
  "data": {
    "topic": "初冬的第一场雪",
    "content": "推开窗才发现初雪已经落了满街，路灯下雪粒闪着细碎的光，呼出的白气把冬天变得具体。这样的日子适合热奶茶和一副毛手套，也适合把小确幸讲给你听。#初冬的第一场雪#"
  }
}
```

**成功响应示例**（大模型不可用时降级，`fallback` 标记为 true）：

```json
{
  "code": 0,
  "message": "生成成功",
  "data": {
    "topic": "初冬的第一场雪",
    "content": "今天的快乐是「初冬的第一场雪」给的！生活需要一点仪式感，把普通的日子过出光来。同样喜欢初冬的第一场雪的朋友，评论区集合，我们一起分享这份小美好。#初冬的第一场雪#",
    "fallback": true
  }
}
```

**失败响应示例**：

```json
{ "code": 1003, "message": "主题不能为空", "data": null }
```

```json
{ "code": 1002, "message": "请求过于频繁，请稍后再试", "data": null }
```

## 七、扩展管理接口（全部需要 token）

### 7.1 PUT /api/admin/user/:id —— 后台编辑用户

- **功能说明**：按 id 编辑用户昵称 / 头像，动态拼接 UPDATE；一个字段都不传返回 1003。
- **是否需要 token**：是

**请求参数**：

| 参数 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| id | 路径 | number | 是 | 用户 id |
| nickname | Body | string | 否 | 新昵称 |
| avatar | Body | string | 否 | 新头像路径 |

**成功响应示例**：

```json
{ "code": 0, "message": "更新成功", "data": { "id": 12 } }
```

**失败响应示例**：

```json
{ "code": 1004, "message": "用户不存在", "data": null }
```

```json
{ "code": 1003, "message": "没有需要更新的字段", "data": null }
```

### 7.2 DELETE /api/admin/user/:id —— 后台删除用户

- **功能说明**：按 id 删除用户，**级联删除其名下全部数据**：先删其微博下的评论，再删其本人评论、微博与 token 记录，最后删除用户，保证外键一致性。
- **是否需要 token**：是

**请求参数**：

| 参数 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| id | 路径 | number | 是 | 用户 id |

**成功响应示例**：

```json
{ "code": 0, "message": "删除成功", "data": null }
```

**失败响应示例**：

```json
{ "code": 1004, "message": "用户不存在", "data": null }
```

### 7.3 PUT /api/admin/comment/:id —— 后台编辑评论

- **功能说明**：按 id 修改评论内容（去除首尾空格后更新）。
- **是否需要 token**：是

**请求参数**：

| 参数 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| id | 路径 | number | 是 | 评论 id |
| content | Body | string | 是 | 新评论内容，不能为空 |

**成功响应示例**：

```json
{ "code": 0, "message": "更新成功", "data": { "id": 5 } }
```

**失败响应示例**：

```json
{ "code": 1004, "message": "评论不存在", "data": null }
```

```json
{ "code": 1003, "message": "评论内容不能为空", "data": null }
```

### 7.4 DELETE /api/admin/comment/:id —— 后台删除评论

- **功能说明**：按 id 删除单条评论。
- **是否需要 token**：是

**请求参数**：

| 参数 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| id | 路径 | number | 是 | 评论 id |

**成功响应示例**：

```json
{ "code": 0, "message": "删除成功", "data": null }
```

**失败响应示例**：

```json
{ "code": 1004, "message": "评论不存在", "data": null }
```

## 八、接口测试记录

测试环境：Windows 10 + Node.js（后端 `node app.js` 运行于 3000 端口）；测试方式：PowerShell `Invoke-RestMethod` 与 `curl.exe` 实测，浏览器页面联调验证。全部 17 个接口（13 主 + 4 扩展）均已实测通过。

| 序号 | 接口 | 测试方式 | 测试结果 |
| --- | --- | --- | --- |
| 1 | GET /api/weibo/list | PowerShell `Invoke-RestMethod http://localhost:3000/api/weibo/list?page=1&size=10`；再分别带 `topic=数码科技`、`user_id=2` 验证筛选 | 通过，total=18，topic 筛选返回 3 条，user_id=2 返回 1 条 |
| 2 | GET /api/weibo/detail | `Invoke-RestMethod 'http://localhost:3000/api/weibo/detail?id=1'`；不带 id、传 id=999 验证失败分支 | 通过，comment_count=3，views 自增 1；1003 / 1004 分支正确 |
| 3 | GET /api/weibo/search | `Invoke-RestMethod 'http://localhost:3000/api/weibo/search?kw=打卡'`；空 kw 验证 1003 | 通过，total=3；空关键词返回"搜索关键词不能为空" |
| 4 | POST /api/user/register | `Invoke-RestMethod -Method Post -Body '{"username":"zhang521_demo","password":"Passw0rd521","nickname":"演示用户"}' -ContentType application/json`；重复用户名、非法用户名验证 | 通过，注册成功返回 id；重复注册返回 1001，格式错误返回 1003 |
| 5 | POST /api/user/login | 以 `zhang521_lvyou / Passw0rd521` 登录；错误密码验证 1002 | 通过，返回 64 位 token 与 userInfo；密码错误返回"用户名或密码错误" |
| 6 | GET /api/user/profile | 登录取 token 后带 `Authorization: Bearer <token>` 请求；不带 token 验证 401 | 通过，返回 weibo_count=1；无 token 返回 HTTP 401 |
| 7 | POST /api/admin/weibo/add | 管理员 token 发布微博（传 content/topic，不传 user_id）；content 为空验证 1003 | 通过，返回新微博 id=19、views=0；空内容返回 1003 |
| 8 | PUT /api/admin/weibo/:id | 修改 id=3 的 topic 与 content；空请求体验证 1003；id=999 验证 1004 | 通过，更新后列表数据同步变化；两个失败分支均正确 |
| 9 | DELETE /api/admin/weibo/:id | 删除新增微博 id=19（该微博下有评论），再查 detail | 通过，返回"删除成功"，其评论一并删除 |
| 10 | GET /api/admin/user/list | 带 token 请求 `?page=1&size=10`；带 `kw=数码` 验证搜索 | 通过，total=13，返回项含 weibo_count 且**无 password 字段** |
| 11 | GET /api/admin/comment/list | 带 token 请求 `?page=1&size=10`；带 `kw=路线` 验证搜索 | 通过，total=24，返回项含 weibo_content 与 nickname |
| 12 | GET /api/admin/stat | 带 token 请求，与 SQLite 实际数据核对 | 通过，user_total=13、weibo_total=18、comment_total=24，last7days 为连续 7 天数组且与库中日期分布一致 |
| 13 | POST /api/ai/generate | 带 token 传 `{"topic":"初冬的第一场雪"}`；配置真实 key 实测调用大模型；断网 / 未配 key 验证降级；1 分钟内连发 6 次验证频控 | 通过，正常返回 AI 文案；降级时返回本地模板且 `fallback:true`；第 6 次返回 1002"请求过于频繁" |
| 扩展 1 | PUT /api/admin/user/:id | 修改 id=12 的 nickname 后查用户列表核对 | 通过，昵称更新成功 |
| 扩展 2 | DELETE /api/admin/user/:id | 删除测试新建用户（名下有微博与评论），再查微博列表 | 通过，其微博、评论、token 一并删除 |
| 扩展 3 | PUT /api/admin/comment/:id | 修改 id=5 的 content；空 content 验证 1003 | 通过，评论内容更新成功 |
| 扩展 4 | DELETE /api/admin/comment/:id | 删除 id=24 评论后查详情页评论数 | 通过，返回"删除成功"，评论数减少 |

**鉴权统一验证**：对全部需 token 接口不带 `Authorization` 头请求，均返回 HTTP 401 与 `{"code":401,"message":"未登录或登录已失效","data":null}`；使用过期 token 同样返回 401。
