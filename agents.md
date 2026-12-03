# 项目开发规范（agents.md）

> 项目名：微博移动端的模仿与制作
> 命名前缀：`zhang521`（本项目所有代码标识均以此前缀开头）
> 适用范围：本项目全部前端/后端代码、数据库脚本与开发文档，参与开发的所有 Agent 与开发者必须遵守。

## 一、项目概况

本项目为《高级网页设计 I》课程三级项目，选题为「微博移动端的模仿与制作」，以移动端 H5 页面（以 375px~750px 视口为主）还原微博的核心产品形态，功能模块包括信息流、话题、搜索、微博详情、评论、登录注册、个人中心、AI 文案生成与后台管理。项目采用前后端分离的路径 A 技术栈：前端使用 HTML5 + CSS3 + 原生 JavaScript（ES6+），后端使用 Node.js + Express + SQLite，前端通过 fetch 调用后端 RESTful 接口获取数据；所有第三方库（ECharts、Swiper、animate.css、iconfont 等）均下载到本地 `css/lib`、`js/lib` 目录引用，不依赖外网 CDN，保证课程演示环境离线可运行、可评分。

## 二、命名约定

**所有类名、变量名、函数名、数据表名、样式与脚本文件名一律以 `zhang521` 开头**，保证代码归属可追溯、便于评分与查重。具体规则与示例如下：

| 类别 | 规则 | 示例 |
| --- | --- | --- |
| CSS 类名 | `zhang521_` + 小写单词，下划线分隔 | `.zhang521_nav`、`.zhang521_card` |
| JS 函数名 | `zhang521` + 大驼峰，动词开头 | `zhang521GetToken()`、`zhang521RenderList()`、`zhang521Http()` |
| JS 变量名 | `zhang521` + 大驼峰 | `zhang521CurrentUser` |
| 数据表名 | `zhang521_` + 小写单词，下划线分隔 | `zhang521_user` |
| 样式/脚本文件名 | `zhang521_` + 小写单词，下划线分隔 | `zhang521_main.css`、`zhang521_index.js` |
| localStorage 键名 | `zhang521_` + 小写单词，下划线分隔 | `zhang521_token`、`zhang521_search_history` |

补充说明：

- HTML 页面文件按功能命名（如 `index.html`、`admin-login.html`），可不加前缀，但页面内引用的样式与脚本文件必须带前缀。
- 图片资源文件名全英文小写 + 下划线（如 `weibo_logo.png`），统一放入 `images/`。
- 禁止出现无前缀的自定义类名、函数名、表名，防止与他人代码冲突。

## 三、目录约定

```
weibo_project/
├── css/          # 项目自有样式（zhang521_*.css）
│   └── lib/      # 本地第三方 css（animate.css、swiper、iconfont 等）
├── js/           # 项目自有脚本（zhang521_*.js）
│   └── lib/      # 本地第三方 js（echarts、swiper 等）
├── fonts/        # iconfont 等字体文件
├── images/       # 图片资源
├── backend/      # Node.js + Express 后端（前后端分离，独立运行于 3000 端口）
└── docs/         # 过程性文档暂存（最终交付的开发文档放项目根目录）
```

- 静态资源按 `css / js / fonts / images` 四类分目录存放，禁止散落在页面同级目录。
- 前后端分离：`backend/` 为独立 Node 工程（含自己的 package.json），前端页面不直接读写数据库，一律通过后端接口访问。
- 所有文件名全英文小写，禁止使用中文、空格与特殊字符命名文件。

## 四、代码风格

- 缩进统一使用 2 个空格，禁止使用 Tab。
- JavaScript 字符串统一使用单引号，语句结尾加分号。
- HTML 使用语义化标签（header / nav / main / section / footer 等），做到结构、样式、行为三层分离。
- 每个函数只做一件事（单一职责），单个函数建议不超过 50 行，超长逻辑拆分子函数。
- 注释使用中文简明说明，写在关键逻辑、函数定义与复杂样式上方，不写废话注释。
- 接口请求统一封装（如 `zhang521Http()`），错误提示与加载状态的处理方式保持一致。

## 五、文件头注释模板

本项目所有 `.css`、`.js`、后端源码与 SQL 文件顶部必须添加如下文件头注释（提交前请将姓名、学号替换为真实信息）：

```
/**
 * 文件说明: xxx
 * 姓名: zhang521（请替换为真实姓名拼音）
 * 学号: zhang521（请替换为真实学号）
 * 时间: 2026-12
 */
```

## 六、Git 约定

- commit message 使用 `feat:` / `fix:` / `docs:` / `style:` 等前缀 + 中文简述。
- 禁止提交 `node_modules/`、`backend/.env`、SQLite 数据库文件（详见 `.gitignore`）。
