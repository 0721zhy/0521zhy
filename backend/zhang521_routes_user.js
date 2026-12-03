/**
 * 文件说明: 用户接口（注册、登录签发 token、个人信息），注册登录无需 token
 * 姓名: zhang521
 * 学号: zhang521
 * 时间: 2026-12
 */
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const { zhang521Db, zhang521FormatTime } = require('./zhang521_db');
const zhang521Auth = require('./zhang521_auth');

const zhang521Router = express.Router();

// 4. POST /api/user/register 用户注册（后端二次校验 + 唯一性 + bcrypt 加密入库）
zhang521Router.post('/register', (req, res) => {
  const { username, password, nickname } = req.body || {};
  if (!username || !password || !nickname) {
    return res.json({ code: 1003, message: '用户名、密码与昵称不能为空', data: null });
  }
  // 后端二次校验：用户名 4~16 位字母数字下划线、密码 6~18 位
  if (!/^[A-Za-z0-9_]{4,16}$/.test(String(username))) {
    return res.json({ code: 1003, message: '用户名需为 4~16 位字母数字下划线', data: null });
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 18) {
    return res.json({ code: 1003, message: '密码长度需为 6~18 位', data: null });
  }
  const zhang521Exists = zhang521Db
    .prepare('SELECT id FROM zhang521_user WHERE username = ?')
    .get(String(username));
  if (zhang521Exists) {
    return res.json({ code: 1001, message: '用户名已存在', data: null });
  }
  const zhang521Hash = bcrypt.hashSync(String(password), 10);
  const zhang521Info = zhang521Db
    .prepare('INSERT INTO zhang521_user (username, password, nickname, avatar, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(String(username), zhang521Hash, String(nickname), '/images/avatar_default.png', zhang521FormatTime(new Date()));
  res.json({
    code: 0,
    message: '注册成功',
    data: { id: Number(zhang521Info.lastInsertRowid), username, nickname }
  });
});

// 5. POST /api/user/login 用户登录（bcrypt.compare → 签发 32 字节随机 hex token，7 天过期）
zhang521Router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.json({ code: 1003, message: '用户名与密码不能为空', data: null });
  }
  const zhang521User = zhang521Db
    .prepare('SELECT * FROM zhang521_user WHERE username = ?')
    .get(String(username));
  if (!zhang521User || !bcrypt.compareSync(String(password), zhang521User.password)) {
    return res.json({ code: 1002, message: '用户名或密码错误', data: null });
  }
  // 服务端随机 token 方案：32 字节随机 hex，入库并设置 7 天过期时间
  const zhang521Token = crypto.randomBytes(32).toString('hex');
  const zhang521ExpiredAt = zhang521FormatTime(new Date(Date.now() + 7 * 86400000));
  zhang521Db
    .prepare('INSERT INTO zhang521_token (token, user_id, expired_at) VALUES (?, ?, ?)')
    .run(zhang521Token, zhang521User.id, zhang521ExpiredAt);
  res.json({
    code: 0,
    message: '登录成功',
    data: {
      token: zhang521Token,
      userInfo: {
        id: zhang521User.id,
        username: zhang521User.username,
        nickname: zhang521User.nickname,
        avatar: zhang521User.avatar
      }
    }
  });
});

// 6. GET /api/user/profile 个人信息（需 token，含当前用户微博数）
zhang521Router.get('/profile', zhang521Auth, (req, res) => {
  const zhang521User = zhang521Db
    .prepare('SELECT id, username, nickname, avatar, created_at FROM zhang521_user WHERE id = ?')
    .get(req.zhang521UserId);
  if (!zhang521User) {
    return res.status(401).json({ code: 401, message: '未登录或登录已失效', data: null });
  }
  const zhang521Count = zhang521Db
    .prepare('SELECT COUNT(*) AS c FROM zhang521_weibo WHERE user_id = ?')
    .get(zhang521User.id).c;
  res.json({
    code: 0,
    message: 'success',
    data: { ...zhang521User, weibo_count: zhang521Count }
  });
});

module.exports = zhang521Router;
