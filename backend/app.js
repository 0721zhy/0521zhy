/**
 * 文件说明: 微博项目后端入口（Express 服务、CORS、静态托管、路由挂载）
 * 姓名: zhang521
 * 学号: zhang521
 * 时间: 2026-12
 */
const path = require('path');
const express = require('express');
const zhang521Env = require('./zhang521_env');

const zhang521App = express();

// 跨域配置：允许任意来源与 Authorization 头，并处理 OPTIONS 预检请求
zhang521App.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// JSON 请求体解析
zhang521App.use(express.json());

// 屏蔽 backend 目录本身，避免后端源码与 SQLite 文件被静态托管泄露
zhang521App.use('/backend', (req, res) => {
  res.status(404).json({ code: 404, message: 'Not Found', data: null });
});

// 静态托管项目根目录：3000 端口可直接访问前台页面、样式与图片资源，便于联调
zhang521App.use(express.static(path.join(__dirname, '..')));

// 挂载业务路由
zhang521App.use('/api/weibo', require('./zhang521_routes_weibo'));
zhang521App.use('/api/user', require('./zhang521_routes_user'));
zhang521App.use('/api/admin', require('./zhang521_routes_admin'));
zhang521App.use('/api/ai', require('./zhang521_routes_ai'));

// 统一 404 兜底（未匹配到的接口路径）
zhang521App.use((req, res) => {
  res.status(404).json({ code: 404, message: '接口不存在', data: null });
});

const zhang521Port = Number(zhang521Env.PORT) || 3000;
zhang521App.listen(zhang521Port, () => {
  console.log(`zhang521 微博后端已启动: http://127.0.0.1:${zhang521Port}`);
});
