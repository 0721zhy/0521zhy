# agents.md

> 项目：微博网页版的模仿与制作（《高级网页设计 I》三级项目）
> 本文件为项目开发规范，参与开发的所有 Agent 与开发者必须遵守。

## 项目结构与技术栈

- 前端：`frontend/` 目录
- 端形态：**网页端（PC 桌面浏览器）**，内容区最大宽度 1440px 的三栏布局；页面整体滚动，左右栏位置稳定；在 1280px / 1100px 断点下逐级收窄或隐藏右栏，不做移动端专属适配。
- viewport 统一为 `width=1200`。
- 原生 HTML、CSS、JavaScript，禁止使用任何前端框架（Vue / React / Angular / jQuery / Bootstrap）与任何 UI 组件库，禁止任何 CDN 链接。
  - 说明：课程评分明确要求「ECharts 仪表盘」「iconfont 自定义图标」等，因此允许 **ECharts、animate.css、iconfont、RemixIcon 四类资源以本地文件形式** 引入（分别位于 `frontend/js/lib/`、`frontend/css/lib/`、`frontend/fonts/`），全部随项目打包，不访问外网；Swiper 已移除，不再使用。
- 所有图片、视频等素材统一本地化到 `frontend/images/`、`frontend/videos/`，禁止外链引用。
- 目录结构：`frontend/` 下建 `css/`、`js/`、`fonts/`、`images/` 子目录；`fonts/` 存放 iconfont 图标文件。
- 后端：`backend/` 目录，Node.js + Express，RESTful + MVC 风格（`routes/` → `controllers/` → `models/` → `config/`），所有接口以 `/api/` 为前缀，端口固定为 **521**，并以 `express.static` 托管 `frontend/` 目录。
- 后端支持所有跨域访问（`Access-Control-Allow-Origin: *`，放行 `Authorization`、`Content-Type`，处理 `OPTIONS` 预检）。
- 后端依赖安装：优先 `cnpm i 包名`；失败或超时则使用 `npm i 包名`。
- 数据库：MySQL（库名 `zhang_weibo_mobile_db`），通过 `mysql2` 连接池访问。
- 数据库凭据写入 `backend/.env`（变量名：`DB_USER`、`DB_PASSWORD`、`DB_HOST`、`DB_NAME`），不得出现在代码或 agents.md 中；`.env` 同时加入 `.gitignore`。
- 根据后端的要求自行建立和修改数据库表，每张表建立后，插入至少 8 条有真实业务意义的测试数据。

## 命名与注释

- CSS 类名、JS 变量名、JS 函数名、数据库表名（及字段相关命名）一律以 `zhang_` 开头（常量使用 `ZHANG_` 前缀）。
- 每个文件头部包含注释块：

```
姓名：【张海玉】 | 学号：【24001010521】 |
时间：2026.11.30 | 大模型：{Glm.5.3.flash}
```

## 记录文件（一律追加写入，禁止覆盖已有内容）

- `521-zhy-prompt.md`（项目根目录）：每次向 AI 发出开发指令后，追加记录：时间 | 提示词全文 | 大模型名称。
- `backend/zhang_interface.md`：每次创建或修改接口后，追加：接口路径 | HTTP 方法 | 请求参数（含示例）| 响应格式（含 JSON 示例）| 修改时间。
- `backend/zhang_database.md`：每次建表、改表或插入数据后，按执行顺序追加对应 SQL 语句（含测试数据的 INSERT），要求仅凭此文件即可在新机器上完整重建数据库。
- 统一 JSON 响应格式：

```json
{ "code": 0, "msg": "提示信息", "data": {} }
```

`code=0` 表示成功，非 0 表示失败。

## 前端约定

- 服务器返回的数据和错误信息输出到浏览器控制台（`console.log` / `console.error`）。
- 新建 HTML 页面后，在 `frontend/index.html` 中追加超链接入口；文件名包含 `detail` 的页面除外。

## 运行方式

```bash
cd backend
npm install            # 首次安装依赖（express / bcryptjs / mysql2）
node app.js            # 启动服务，端口 521
# 浏览器访问 http://localhost:521/index.html
```

## Git 约定

- commit message 使用 `feat:` / `fix:` / `docs:` / `refactor:` / `style:` 前缀 + 中文简述。
- 禁止提交 `node_modules/`、`backend/.env` 与数据库导出文件。
