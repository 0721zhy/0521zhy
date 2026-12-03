# zhang_prompt.md — AI 提示词记录

> 姓名：【张海玉】 | 学号：【24001010521】 | 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
>
> 本文件只追加、不覆盖。

---

## 记录 1

- 时间：2026-12-03
- 大模型：Glm.5.3.flash
- 提示词全文：

> 根据之前的文档，帮我完成项目（《高级网页设计I》三级项目，选题「微博移动端的模仿与制作」，依据 20 项评分标准实现前台 9 页 + 后台 5 页）

- AI 产出：完成前后端全部功能（前端 9 页 + 后台 5 页、Express 接口、鉴权、ECharts 仪表盘、AI 文案生成）。
- 人工修改：浏览器实测发现并修复仪表盘 flex 布局塌陷、种子用户名超长导致无法登录两个问题。

## 记录 2

- 时间：2026-12-03
- 大模型：Glm.5.3.flash
- 提示词全文：

> 大项目下导航图标一定要用 iconfont，D:\three\gaojiwangyesheji 我已经下载好放在这个文件夹里面了，你可以识别一下，提取出来放在我这个项目里面

- AI 产出：识别 iconfont 字体项目（zhy2026 / font_5244699，21 个图标），复制 woff2/woff/ttf/css 到 `frontend/fonts/`，把底部 Tab 与后台导航共 80 处图标替换为 `iconfont icon-*`。
- 人工修改：浏览器验证字体状态 loaded、22px 正常渲染。

## 记录 3

- 时间：2026-12-03
- 大模型：Glm.5.3.flash
- 提示词全文：

> 根据提示词完成内容（上传《全栈提示词(1).docx》：frontend/ 结构、端口 521、MySQL、zhang_ 前缀、RESTful+MVC、统一响应 {code,msg,data}、记录文件与文件头规范）

- AI 产出：目录重构为 `frontend/` + `backend/`；全项目 `zhang521_` → `zhang_`；响应字段 `message` → `msg`；端口 3000 → 521；后端由 SQLite 迁移到 MySQL 并按 MVC 分层重写（config/models/controllers/routes/middlewares）；生成 agents.md、zhang_prompt.md、backend/zhang_interface.md、backend/zhang_database.md。
- 人工修改：核对 17 个接口实测结果与数据库行数（13/18/24）。
