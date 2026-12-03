/**
 * 文件说明: 用户控制器（注册、登录签发 token、个人信息），注册登录无需 token
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const zhangUserModel = require('../models/zhang_user_model');
const zhangTokenModel = require('../models/zhang_token_model');
const zhangWeiboModel = require('../models/zhang_weibo_model');
const { zhangFormatTime } = require('../config/zhang_db');

// POST /api/user/register 用户注册（后端二次校验 + 唯一性 + bcrypt 加密入库）
async function zhangRegister(req, res) {
  const { username, password, nickname } = req.body || {};
  if (!username || !password || !nickname) {
    return res.json({ code: 1003, msg: '用户名、密码与昵称不能为空', data: null });
  }
  // 后端二次校验：用户名 4~16 位字母数字下划线、密码 6~18 位
  if (!/^[A-Za-z0-9_]{4,16}$/.test(String(username))) {
    return res.json({ code: 1003, msg: '用户名需为 4~16 位字母数字下划线', data: null });
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 18) {
    return res.json({ code: 1003, msg: '密码长度需为 6~18 位', data: null });
  }
  const zhangExists = await zhangUserModel.zhangFindByUsername(String(username));
  if (zhangExists) {
    return res.json({ code: 1001, msg: '用户名已存在', data: null });
  }
  const zhangHash = bcrypt.hashSync(String(password), 10);
  const zhangId = await zhangUserModel.zhangCreate({
    username: String(username),
    password: zhangHash,
    nickname: String(nickname),
    avatar: '/images/avatar_default.png',
    createdAt: zhangFormatTime(new Date())
  });
  res.json({
    code: 0,
    msg: '注册成功',
    data: { id: zhangId, username, nickname }
  });
}

// POST /api/user/login 用户登录（bcrypt.compare → 签发 32 字节随机 hex token，7 天过期）
async function zhangLogin(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.json({ code: 1003, msg: '用户名与密码不能为空', data: null });
  }
  const zhangUser = await zhangUserModel.zhangFindByUsername(String(username));
  if (!zhangUser || !bcrypt.compareSync(String(password), zhangUser.password)) {
    return res.json({ code: 1002, msg: '用户名或密码错误', data: null });
  }
  // 服务端随机 token 方案：32 字节随机 hex，入库并设置 7 天过期时间
  const zhangToken = crypto.randomBytes(32).toString('hex');
  const zhangExpiredAt = zhangFormatTime(new Date(Date.now() + 7 * 86400000));
  await zhangTokenModel.zhangCreate({ token: zhangToken, userId: zhangUser.id, expiredAt: zhangExpiredAt });
  res.json({
    code: 0,
    msg: '登录成功',
    data: {
      token: zhangToken,
      userInfo: {
        id: zhangUser.id,
        username: zhangUser.username,
        nickname: zhangUser.nickname,
        avatar: zhangUser.avatar
      }
    }
  });
}

// GET /api/user/profile 个人信息（需 token，含当前用户微博数）
async function zhangProfile(req, res) {
  const zhangUser = await zhangUserModel.zhangFindById(req.zhangUserId);
  if (!zhangUser) {
    return res.status(401).json({ code: 401, msg: '未登录或登录已失效', data: null });
  }
  const zhangCount = await zhangWeiboModel.zhangCountByUser(zhangUser.id);
  res.json({
    code: 0,
    msg: 'success',
    data: { ...zhangUser, weibo_count: zhangCount }
  });
}

module.exports = { zhangRegister, zhangLogin, zhangProfile };
