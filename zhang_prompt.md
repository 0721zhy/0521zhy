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

## 记录 4

- 时间：2026-12-03
- 大模型：Glm.5.3.flash
- 提示词全文：

> 课程项目「微博移动端」需要补齐后台「新增」功能，以满足评分项 12「每个实体具备增、删、改、查」。补齐 `POST /api/admin/user/add` 与 `POST /api/admin/comment/add`，后台用户/评论页面增加新增弹层，并同步更新 zhang_interface.md 与 zhang_database.md。

- AI 产出：评论模型新增 `zhangCreate`；后台控制器新增 `zhangUserAdd`（bcrypt 加密、密码留空默认 Passw0rd521、重名 1001）与 `zhangCommentAdd`（校验微博/用户存在，1004）；路由挂载两个需 token 的 POST 接口；admin-user.html / admin-comment.html 及对应脚本增加新增弹层；接口文档更新为 19 个接口。
- 人工修改：启动 521 端口实测新增、401、1001 与 1004，清理测试数据，并用 `zhang_rebuild_test` 临时库验证数据库文档可重建。

## 记录 5

- 时间：2026-12-03
- 大模型：Glm.5.3.flash
- 提示词全文：

> 用 Express 设计微博、用户、评论三张表的 RESTful 接口，统一返回 {code,msg,data}，分页返回 total/page/size/list，详情接口返回微博正文加评论列表，浏览量每次访问自增。

- AI 产出：`/api/weibo/list`、`/api/weibo/detail`、`/api/weibo/search` 三个前台接口及模型层 SQL。
- 人工修改：补充 topic 与 user_id 双条件筛选，避免个人中心"我的微博"另开接口。

## 记录 6

- 时间：2026-12-03
- 大模型：Glm.5.3.flash
- 提示词全文：

> 实现登录注册：用户名 4~16 位字母数字下划线、密码 6~18 位正则校验，注册时后端再校验一次用户名唯一性，密码用 bcrypt 加密入库，登录成功签发随机 token 存库并设 7 天过期，前端存 localStorage 刷新后通过 profile 接口恢复登录态。

- AI 产出：注册/登录/个人信息接口 + bcryptjs 加密 + token 表与鉴权中间件；前端 login/register 页面表单校验与 token 持久化。
- 人工修改：调整种子用户名长度，使演示账号满足前端 4~16 位校验规则。

## 记录 7

- 时间：2026-12-03
- 大模型：Glm.5.3.flash
- 提示词全文：

> 写后台鉴权中间件，解析 Authorization Bearer token 并校验过期时间，挂载到所有 /api/admin 接口；前端 fetch 统一封装，收到 401 就清掉本地 token 并跳登录页，后台页面跳 admin-login。

- AI 产出：`middlewares/zhang_auth.js`、`zhangHttp()` 统一请求封装与 401 拦截跳转。
- 人工修改：区分前台与后台跳转目标，按 URL 含 admin- 前缀判断。

## 记录 8

- 时间：2026-12-03
- 大模型：Glm.5.3.flash
- 提示词全文：

> 后台仪表盘用 ECharts 画两个图：近 7 天新增微博折线图和三实体总数柱状图，数据必须来自 /api/admin/stat 真实查询，禁止写死；窗口 resize 时图表自适应。

- AI 产出：统计接口（user_total/weibo_total/comment_total/last7days）+ 两个图表渲染；浏览器实测 canvas 已绘制。
- 人工修改：修复 ≥720px 时 flex 行向布局把主体宽度压成 0 导致图表不显示的问题。

## 记录 9

- 时间：2026-12-03
- 大模型：Glm.5.3.flash
- 提示词全文：

> 实现 AI 微博文案生成：页面输入主题，前端带 token 调后端 /api/ai/generate，后端从 .env 读密钥中转调用大模型，密钥不能出现在前端；加 10 秒超时、每用户每分钟 5 次频控，大模型不可用时降级返回本地模板文案；结果支持一键复制。

- AI 产出：AI 中转接口（超时、频控 1002、降级 fallback）+ ai_create 页面（Canvas 粒子背景、loading 防重复提交、navigator.clipboard 复制）。
- 人工修改：实测真实调用成功，保留降级分支保证离线可演示。

## 记录 10

- 时间：2026-12-03
- 大模型：Glm.5.3.flash
- 提示词全文：

> 前台页面统一要求：每页正确 viewport、页头主体页脚完整、底部四个 Tab 固定导航、单列信息流、rem/百分比单位；列表页点卡片跳 detail.html?id=，详情页用 URLSearchParams 解析并按 id 请求接口；至少 6 个 JS 效果和 3 处动画，动画要覆盖 transition、animation、canvas 三类。

- AI 产出：9 个前台页面 + 8 个页面脚本，6 个 JS 效果与三类动画全部落地。
- 人工修改：为本地素材做路径兜底，头像/配图按 12/8 张取模映射，避免破图。

## 记录 11

- 时间：2026-12-03
- 大模型：Glm.5.3.flash
- 提示词全文：

> 对照 20 项评分标准逐条核验项目：页面数、viewport、目录结构、agents.md、文件头注释、URL 传参、鉴权拦截、图表数据来源、无 CDN、提示词条数、数据库文档可重建性。

- AI 产出：逐项核验脚本与修复清单（补齐后台登录页页头、agents.md 命名、提示词补至 12 条、后台用户/评论新增）。
- 人工修改：人工复核实测输出，确认 4 张表行数 13/18/24。

## 记录 12

- 时间：2026-12-03
- 大模型：Glm.5.3.flash
- 提示词全文：

> 生成演示视频脚本与项目报告提纲，包含项目介绍、核心功能演示、技术亮点、AI 使用过程说明，以及报告三部分（项目需求和实现、项目实现与发布、AI 使用说明与项目总结）的截图清单。

- AI 产出：演示视频分镜脚本与项目报告写作提纲（含参考截图、提示词截图、Git 提交记录截图要求）。
- 人工修改：由本人按提纲录制视频、补充真实截图与发布链接。

## 记录 13

- 时间：2026-12-06
- 大模型：Glm.5.3.flash
- 提示词全文：

> 请移除当前代码中所有针对移动端适配、移动端专属组件、移动端样式及移动端交互逻辑的相关内容，仅保留网页端（PC端）的完整功能实现、页面结构、样式代码和交互逻辑。确保网页端的所有功能正常运行，页面布局在桌面浏览器中显示完整且交互流畅，无需保留任何移动端相关的判断条件、响应式适配规则或移动端专属代码片段。根据微博网页来更改，我要做的和链接里面网页一样 https://weibo.com/newlogin?tabtype=weibo&gid=102803&openLoginLayer=0&url=

- AI 产出：新建 `css/zhang_pc.css` 与 `js/zhang_pc.js`，9 个前台页面改为微博网页版深色三栏布局（顶部导航 + 星空横幅 + 左右侧栏 + 信息流/网格），底部 Tab 保留为居中胶囊；删除 `zhang_main.css` 中全部 `@media` 断点与移动端专属属性，viewport 统一 `width=1200`，页面文案「移动端」改为「网页版」。
- 人工修改：1280 宽截图逐页核对首页/列表/详情/登录/关于，确认详情页 760+400 两栏、后台图表正常绘制、数据库恢复 13/18/24。

## 记录 14

- 时间：2026-12-07
- 大模型：Glm.5.3.flash
- 提示词全文：

> 请将当前页面的底部导航栏组件替换为顶部导航栏组件……【1.保留菜单项/路由/图标/跳转逻辑 2.定位从 fixed bottom:0 改为 fixed top:0 3.主体增加 padding-top 4.适配移动端与桌面端 5.保持高亮与菜单展开收起 6.测试跳转与滚动】

- AI 产出：`css/zhang_pc.css` 中 `.zhang_tabbar` 由底部胶囊改为固定顶部横条（`top:64px`，高 52px，通栏，横向可滚动），`.zhang_main` 上内边距改为 72px；详情/个人中心/关于页右侧 sticky 栏与锚点偏移由 84px 调整为 140px；新增 ≤1023px 多栏堆叠、≤760px 导航收缩、≤640px 单列三档断点。
- 人工修改：逐页验证 5 个导航项跳转与高亮（首页/话题/搜索/发布/我的）、430/768/1280 三档截图确认无遮挡与横向溢出。

## 记录 15

- 时间：2026-12-07
- 大模型：Glm.5.3.flash
- 提示词全文：

> 请按照以下要求对当前微博风格的网页界面进行修改和优化：1.侧边导航栏样式调整，与标准微博界面保持一致，移除可见边框；2.修复点赞评论数据不显示，列表页直接展示点赞数与评论数；3.对照真实微博官方网页的顶部导航栏样式、布局、交互逻辑全面调整。参考链接 https://weibo.com/newlogin?tabtype=weibo&gid=102803&openLoginLayer=0&url=https://weibo.com/

- AI 产出：`zhang_weibo` 新增 `like_count`、`share_count` 字段并由接口返回，`comment_count` 用子查询实时统计；9 个前台页面的导航块并入顶栏，改为微博式纯图标导航（激活橙色 + 下划线），登录改橙色实心、注册改描边；左栏改为透明无边框，选中项橙色文字 + 浅橙底；同步更新 `zhang_database.md`、`zhang_interface.md`、`zhang_init.sql`。
- 人工修改：1280 宽逐页核对顶栏不重叠、5 个导航项跳转与高亮、列表页卡片显示「转发 6 评论 3 赞 20」，8 个页面无横向滚动。
