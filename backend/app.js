/**
 * 文件说明: 微博项目后端入口（Express 服务、CORS、静态托管、路由挂载、统一错误处理）
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
const path = require('path');
const express = require('express');
const zhangEnv = require('./config/zhang_env');
const zhangIndexRouter = require('./routes/zhang_index_router');

const zhangApp = express();

// 跨域配置：允许任意来源与 Authorization 头，并处理 OPTIONS 预检请求
zhangApp.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// JSON 请求体解析
zhangApp.use(express.json());

// 屏蔽 backend 目录本身，避免后端源码与配置被静态托管泄露
zhangApp.use('/backend', (req, res) => {
  res.status(404).json({ code: 404, msg: 'Not Found', data: null });
});

// 静态托管 frontend 目录：521 端口可直接访问前台页面、样式与图片资源
zhangApp.use(express.static(path.join(__dirname, '..', 'frontend')));

// 挂载业务路由（统一 /api 前缀）
zhangApp.use('/api', zhangIndexRouter);

// 统一 404 兜底（未匹配到的接口路径）
zhangApp.use((req, res) => {
  res.status(404).json({ code: 404, msg: '接口不存在', data: null });
});

// 统一错误处理：数据库或代码异常时返回标准结构，避免服务崩溃
zhangApp.use((zhangErr, req, res, next) => {
  console.error('zhang 服务异常:', zhangErr.message);
  res.status(500).json({ code: 500, msg: '服务器内部错误', data: null });
});

const zhangPort = Number(zhangEnv.PORT) || 521;
zhangApp.listen(zhangPort, () => {
  console.log(`zhang 微博后端已启动: http://127.0.0.1:${zhangPort}`);
});
