<!--
/**
 * 文件说明: 微博移动端项目后端接口文档（19 个接口的路径、方法、参数、响应与修改时间）
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
-->

# 微博移动端后端接口文档

- 服务地址：`http://localhost:521`
- 统一响应结构：`{"code":0,"msg":"提示信息","data":{...}}`；`code=0` 成功，非 0 失败
- 未登录 / token 失效：HTTP 401 + `{"code":401,"msg":"未登录或登录已失效","data":null}`
- 业务码：`1001` 用户名已存在；`1002` 登录失败或请求过频；`1003` 参数缺失；`1004` 数据不存在
- 需鉴权接口统一请求头：`Authorization: Bearer <token>`

## 一、前台微博接口

### 1. GET /api/weibo/list

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/weibo/list` | GET | `page=1&size=10&topic=数码科技&user_id=1`（均可选，默认 page=1、size=10） | `data:{total,page,size,list:[{id,user_id,nickname,avatar,content,image,topic,views,created_at}]}` | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"success","data":{"total":18,"page":1,"size":3,"list":[{"id":1,"user_id":1,"nickname":"数码老张","avatar":"/images/avatar1.png","content":"今天上手了新款折叠屏……#数码科技#","image":"/images/weibo_1.svg","topic":"数码科技","views":328,"created_at":"2026-12-03 13:51:03"}]}}
```

### 2. GET /api/weibo/detail

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/weibo/detail` | GET | `id=1`（必填） | `data:{weibo:{...views 已 +1},comment_count,comments:[{id,nickname,avatar,content,created_at}]}`；缺 id → 1003；不存在 → 1004 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"success","data":{"weibo":{"id":1,"user_id":1,"nickname":"数码老张","avatar":"/images/avatar1.png","content":"今天上手了新款折叠屏……#数码科技#","image":"/images/weibo_1.svg","topic":"数码科技","views":329,"created_at":"2026-12-03 13:51:03"},"comment_count":3,"comments":[{"id":1,"nickname":"旅游笔记","avatar":"/images/avatar2.png","content":"求测评！续航到底怎么样？","created_at":"2026-12-03 15:51:03"}]}}
```

### 3. GET /api/weibo/search

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/weibo/search` | GET | `kw=咖啡&page=1&size=10`（kw 必填） | `data:{kw,total,page,size,list:[...]}`；kw 为空 → 1003 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"success","data":{"kw":"咖啡","total":1,"page":1,"size":10,"list":[{"id":7,"user_id":7,"nickname":"咖啡因依赖","avatar":"/images/avatar7.png","content":"发现一家开在巷子里的手冲咖啡店……#美食探店#","image":"/images/weibo_7.svg","topic":"美食探店","views":402,"created_at":"2026-12-01 05:27:03"}]}}
```

## 二、用户接口

### 4. POST /api/user/register

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/user/register` | POST | JSON：`{"username":"zhang_newuser","password":"Test123456","nickname":"新注册用户"}` | `data:{id,username,nickname}`；缺参/格式错 → 1003；重名 → 1001 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"注册成功","data":{"id":14,"username":"zhang_newuser","nickname":"新注册用户"}}
```

### 5. POST /api/user/login

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/user/login` | POST | JSON：`{"username":"zhang_admin","password":"Admin@521"}` | `data:{token,userInfo:{id,username,nickname,avatar}}`；失败 → 1002；缺参 → 1003 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"登录成功","data":{"token":"345ac2be0f26e514f2886771c7fdc7457312ec80ce6c910bc07f8925ac245fa5","userInfo":{"id":13,"username":"zhang_admin","nickname":"管理员","avatar":"/images/avatar_admin.png"}}}
```

### 6. GET /api/user/profile

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/user/profile` | GET | 请求头 `Authorization: Bearer <token>` | `data:{id,username,nickname,avatar,created_at,weibo_count}`；未登录 → HTTP 401 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"success","data":{"id":13,"username":"zhang_admin","nickname":"管理员","avatar":"/images/avatar_admin.png","created_at":"2026-10-19 17:27:03","weibo_count":0}}
```

## 三、后台管理接口（全部需 token）

### 7. POST /api/admin/weibo/add

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/admin/weibo/add` | POST | JSON：`{"user_id":1,"content":"后台测试发布的一条微博 #数码科技#","image":"/images/weibo_1.svg","topic":"数码科技"}`；user_id 可省略，默认当前登录用户 | `data:{id,user_id,content,image,topic,views,created_at}`；内容为空/作者不存在 → 1003 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"发布成功","data":{"id":19,"user_id":1,"content":"后台测试发布的一条微博 #数码科技#","image":"/images/weibo_1.svg","topic":"数码科技","views":0,"created_at":"2026-12-03 17:28:09"}}
```

### 8. PUT /api/admin/weibo/:id

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/admin/weibo/:id` | PUT | 路径 `id=19`；JSON：`{"content":"后台已编辑的微博内容 #数码科技#","topic":"数码科技"}` | `data:{id}`；不存在 → 1004；无可更新字段 → 1003 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"更新成功","data":{"id":19}}
```

### 9. DELETE /api/admin/weibo/:id

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/admin/weibo/:id` | DELETE | 路径 `id=19` | `data:null`；删除微博并级联删除其评论；不存在 → 1004 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"删除成功","data":null}
```

### 10. GET /api/admin/user/list

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/admin/user/list` | GET | `page=1&size=10&kw=数码`（均可选） | `data:{total,page,size,list:[{id,username,nickname,avatar,created_at,weibo_count}]}`（不含 password） | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"success","data":{"total":13,"page":1,"size":2,"list":[{"id":1,"username":"zhang_szhang","nickname":"数码老张","avatar":"/images/avatar1.png","created_at":"2026-11-01 17:27:03","weibo_count":2}]}}
```

### 11. GET /api/admin/comment/list

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/admin/comment/list` | GET | `page=1&size=10&kw=好`（均可选） | `data:{total,page,size,list:[{id,weibo_id,weibo_content,nickname,content,created_at}]}` | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"success","data":{"total":24,"page":1,"size":2,"list":[{"id":3,"weibo_id":1,"weibo_content":"今天上手了新款折叠屏……#数码科技#","nickname":"追剧少女","content":"蹲一个详细开箱","created_at":"2026-12-03 18:51:03"}]}}
```

### 12. GET /api/admin/stat

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/admin/stat` | GET | 无（需 token） | `data:{user_total,weibo_total,comment_total,last7days:[{date,count,new_weibo}]}` | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"success","data":{"user_total":13,"weibo_total":18,"comment_total":24,"last7days":[{"date":"2026-11-27","count":3,"new_weibo":3},{"date":"2026-11-28","count":2,"new_weibo":2},{"date":"2026-11-29","count":3,"new_weibo":3},{"date":"2026-11-30","count":2,"new_weibo":2},{"date":"2026-12-01","count":2,"new_weibo":2},{"date":"2026-12-02","count":3,"new_weibo":3},{"date":"2026-12-03","count":2,"new_weibo":2}]}}
```

## 四、AI 接口

### 13. POST /api/ai/generate

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/ai/generate` | POST | JSON：`{"topic":"咖啡时光"}`（需 token） | `data:{topic,content}`；大模型不可用/超时降级时额外带 `fallback:true`；topic 为空 → 1003；每分钟超 5 次 → 1002 | 2026-11-30 |

响应示例（真实调用成功）：

```json
{"code":0,"msg":"生成成功","data":{"topic":"咖啡时光","content":"早晨的阳光透过窗帘，一杯香浓的咖啡伴着书香，开始了新一天的探索。#咖啡时光#"}}
```

降级响应示例：

```json
{"code":0,"msg":"生成成功","data":{"topic":"咖啡时光","content":"今天的快乐是「咖啡时光」给的！……#咖啡时光#","fallback":true}}
```

## 五、扩展管理接口

### 14. PUT /api/admin/user/:id

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/admin/user/:id` | PUT | 路径 `id=14`；JSON：`{"nickname":"新昵称","avatar":"/images/avatar_default.png"}` | `data:{id}`；不存在 → 1004；无可更新字段 → 1003 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"更新成功","data":{"id":14}}
```

### 15. DELETE /api/admin/user/:id

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/admin/user/:id` | DELETE | 路径 `id=14` | `data:null`；级联删除其微博、评论与 token；不存在 → 1004 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"删除成功","data":null}
```

### 16. PUT /api/admin/comment/:id

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/admin/comment/:id` | PUT | 路径 `id=24`；JSON：`{"content":"毕业快乐，前程似锦！"}` | `data:{id}`；不存在 → 1004；内容为空 → 1003 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"更新成功","data":{"id":24}}
```

### 17. DELETE /api/admin/comment/:id

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/admin/comment/:id` | DELETE | 路径 `id=24` | `data:null`；不存在 → 1004 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"删除成功","data":null}
```

### 18. POST /api/admin/user/add

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/admin/user/add` | POST | JSON：`{"username":"zhang_addtest","nickname":"后台新增用户","password":"","avatar":"images/avatar1.svg"}`；password 留空默认 `Passw0rd521`，avatar 可选 | `data:{id,username,nickname,avatar,created_at}`；缺参 → 1003；重名 → 1001；未登录 → HTTP 401 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"新增成功","data":{"id":14,"username":"zhang_addtest","nickname":"后台新增用户","avatar":"images/avatar1.svg","created_at":"2026-12-03 18:30:00"}}
```

用户名重复示例：

```json
{"code":1001,"msg":"用户名已存在","data":null}
```

### 19. POST /api/admin/comment/add

| 接口路径 | HTTP 方法 | 请求参数（含示例） | 响应格式（含 JSON 示例） | 修改时间 |
| --- | --- | --- | --- | --- |
| `/api/admin/comment/add` | POST | JSON：`{"weibo_id":1,"user_id":2,"content":"后台新增的一条评论"}` | `data:{id,weibo_id,user_id,nickname,content,created_at}`；缺参 → 1003；微博/用户不存在 → 1004；未登录 → HTTP 401 | 2026-11-30 |

响应示例：

```json
{"code":0,"msg":"新增成功","data":{"id":25,"weibo_id":1,"user_id":2,"nickname":"旅游笔记","content":"后台新增的一条评论","created_at":"2026-12-03 18:30:00"}}
```

## 变更记录 2026-12-07：列表 / 详情 / 搜索响应新增互动计数字段

| 项目 | 说明 |
| --- | --- |
| 影响接口 | `GET /api/weibo/list`、`GET /api/weibo/detail`、`GET /api/weibo/search` |
| 新增字段 | `like_count`（点赞数，`zhang_weibo.like_count`）、`share_count`（转发数，`zhang_weibo.share_count`）、`comment_count`（评论数，子查询实时统计 `zhang_comment`） |
| 用途 | 列表页直接展示转发 / 评论 / 点赞数，无需进入详情页 |

请求示例：`GET /api/weibo/list?page=1&size=2`

响应示例：

```json
{"code":0,"msg":"success","data":{"total":18,"page":1,"size":2,"list":[{"id":1,"user_id":1,"nickname":"数码老张","avatar":"images/avatar1.svg","content":"今天上手了新款折叠屏……#数码科技#","image":"/images/weibo_1.svg","topic":"数码科技","views":339,"like_count":20,"share_count":6,"comment_count":3,"created_at":"2026-12-03 13:51:03"}]}}
```

详情接口 `data.weibo` 同样包含上述三个字段，`data.comment_count` 保持不变。
