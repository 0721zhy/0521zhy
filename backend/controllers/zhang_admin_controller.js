/**
 * 文件说明: 后台管理控制器（微博增删改、用户/评论管理、统计仪表盘及扩展接口），全部需 token
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
const bcrypt = require('bcryptjs');
const zhangUserModel = require('../models/zhang_user_model');
const zhangWeiboModel = require('../models/zhang_weibo_model');
const zhangCommentModel = require('../models/zhang_comment_model');
const zhangTokenModel = require('../models/zhang_token_model');
const { zhangFormatTime } = require('../config/zhang_db');

// POST /api/admin/weibo/add 后台发布微博 {user_id, content, image, topic}
async function zhangWeiboAdd(req, res) {
  const { user_id, content, image, topic } = req.body || {};
  if (!content || !String(content).trim()) {
    return res.json({ code: 1003, msg: '微博内容不能为空', data: null });
  }
  // user_id 未传时默认以当前登录用户为作者
  const zhangUserId = parseInt(user_id, 10) || req.zhangUserId;
  const zhangUser = await zhangUserModel.zhangFindById(zhangUserId);
  if (!zhangUser) {
    return res.json({ code: 1003, msg: '作者用户不存在', data: null });
  }
  const zhangCreatedAt = zhangFormatTime(new Date());
  const zhangId = await zhangWeiboModel.zhangCreate({
    userId: zhangUserId,
    content: String(content).trim(),
    image: image || null,
    topic: topic || null,
    createdAt: zhangCreatedAt
  });
  res.json({
    code: 0,
    msg: '发布成功',
    data: {
      id: zhangId,
      user_id: zhangUserId,
      content: String(content).trim(),
      image: image || null,
      topic: topic || null,
      views: 0,
      created_at: zhangCreatedAt
    }
  });
}

// PUT /api/admin/weibo/:id 后台编辑微博（content / image / topic）
async function zhangWeiboUpdate(req, res) {
  const zhangId = parseInt(req.params.id, 10);
  const zhangWeibo = await zhangWeiboModel.zhangFindById(zhangId);
  if (!zhangWeibo) {
    return res.json({ code: 1004, msg: '微博不存在', data: null });
  }
  const { content, image, topic } = req.body || {};
  const zhangData = {};
  if (content !== undefined) {
    zhangData.content = String(content);
  }
  if (image !== undefined) {
    zhangData.image = image || null;
  }
  if (topic !== undefined) {
    zhangData.topic = topic || null;
  }
  if (!Object.keys(zhangData).length) {
    return res.json({ code: 1003, msg: '没有需要更新的字段', data: null });
  }
  await zhangWeiboModel.zhangUpdate(zhangId, zhangData);
  res.json({ code: 0, msg: '更新成功', data: { id: zhangId } });
}

// DELETE /api/admin/weibo/:id 后台删除微博（级联删除该微博评论）
async function zhangWeiboDelete(req, res) {
  const zhangId = parseInt(req.params.id, 10);
  const zhangWeibo = await zhangWeiboModel.zhangFindById(zhangId);
  if (!zhangWeibo) {
    return res.json({ code: 1004, msg: '微博不存在', data: null });
  }
  await zhangCommentModel.zhangRemoveByWeibo(zhangId);
  await zhangWeiboModel.zhangRemove(zhangId);
  res.json({ code: 0, msg: '删除成功', data: null });
}

// GET /api/admin/user/list?page&size&kw 后台用户列表（不含 password）
async function zhangUserList(req, res) {
  const zhangPage = Math.max(1, parseInt(req.query.page, 10) || 1);
  const zhangSize = Math.max(1, parseInt(req.query.size, 10) || 10);
  const zhangKw = String(req.query.kw || '').trim();

  const zhangTotal = await zhangUserModel.zhangCount({ kw: zhangKw });
  const zhangListData = await zhangUserModel.zhangList({ kw: zhangKw, page: zhangPage, size: zhangSize });

  res.json({
    code: 0,
    msg: 'success',
    data: { total: zhangTotal, page: zhangPage, size: zhangSize, list: zhangListData }
  });
}

// GET /api/admin/comment/list?page&size&kw 后台评论列表（含微博内容与评论人昵称）
async function zhangCommentList(req, res) {
  const zhangPage = Math.max(1, parseInt(req.query.page, 10) || 1);
  const zhangSize = Math.max(1, parseInt(req.query.size, 10) || 10);
  const zhangKw = String(req.query.kw || '').trim();

  const zhangTotal = await zhangCommentModel.zhangCount({ kw: zhangKw });
  const zhangListData = await zhangCommentModel.zhangList({ kw: zhangKw, page: zhangPage, size: zhangSize });

  res.json({
    code: 0,
    msg: 'success',
    data: { total: zhangTotal, page: zhangPage, size: zhangSize, list: zhangListData }
  });
}

// GET /api/admin/stat 后台统计数据（真实数据库查询，禁止写死）
async function zhangStat(req, res) {
  const zhangUserTotal = await zhangUserModel.zhangCountAll();
  const zhangWeiboTotal = await zhangWeiboModel.zhangCountAll();
  const zhangCommentTotal = await zhangCommentModel.zhangCountAll();

  // 近 7 天（含今天）每天新增微博数：按日期分组查询后映射到连续 7 天
  const zhangSince = zhangFormatTime(new Date(Date.now() - 7 * 86400000));
  const zhangRows = await zhangWeiboModel.zhangLast7Days(zhangSince);
  const zhangDayMap = {};
  for (const zhangRow of zhangRows) {
    zhangDayMap[zhangRow.d] = Number(zhangRow.c);
  }
  const zhangLast7Days = [];
  for (let i = 6; i >= 0; i--) {
    const zhangDate = zhangFormatTime(new Date(Date.now() - i * 86400000)).slice(0, 10);
    const zhangCount = zhangDayMap[zhangDate] || 0;
    // 同时输出 count 与 new_weibo 两种字段名，兼容前端不同取值方式
    zhangLast7Days.push({ date: zhangDate, count: zhangCount, new_weibo: zhangCount });
  }

  res.json({
    code: 0,
    msg: 'success',
    data: {
      user_total: zhangUserTotal,
      weibo_total: zhangWeiboTotal,
      comment_total: zhangCommentTotal,
      last7days: zhangLast7Days
    }
  });
}

// 扩展: POST /api/admin/user/add 后台新增用户（密码为空时默认 Passw0rd521，bcrypt 加密入库）
async function zhangUserAdd(req, res) {
  const { username, nickname, password, avatar } = req.body || {};
  if (!username || !String(username).trim() || !nickname || !String(nickname).trim()) {
    return res.json({ code: 1003, msg: '用户名与昵称不能为空', data: null });
  }
  const zhangUsername = String(username).trim();
  const zhangExists = await zhangUserModel.zhangFindByUsername(zhangUsername);
  if (zhangExists) {
    return res.json({ code: 1001, msg: '用户名已存在', data: null });
  }
  // 密码留空时使用默认密码，沿用注册接口的 bcrypt 加密方式
  const zhangPassword = (password && String(password).trim()) || 'Passw0rd521';
  const zhangHash = bcrypt.hashSync(zhangPassword, 10);
  const zhangNickname = String(nickname).trim();
  const zhangAvatar = (avatar && String(avatar).trim()) || 'images/avatar1.svg';
  const zhangCreatedAt = zhangFormatTime(new Date());
  const zhangId = await zhangUserModel.zhangCreate({
    username: zhangUsername,
    password: zhangHash,
    nickname: zhangNickname,
    avatar: zhangAvatar,
    createdAt: zhangCreatedAt
  });
  res.json({
    code: 0,
    msg: '新增成功',
    data: {
      id: zhangId,
      username: zhangUsername,
      nickname: zhangNickname,
      avatar: zhangAvatar,
      created_at: zhangCreatedAt
    }
  });
}

// 扩展: POST /api/admin/comment/add 后台新增评论（校验微博与用户存在）
async function zhangCommentAdd(req, res) {
  const { weibo_id, user_id, content } = req.body || {};
  const zhangWeiboId = parseInt(weibo_id, 10);
  const zhangUserId = parseInt(user_id, 10);
  if (!zhangWeiboId || !zhangUserId || !content || !String(content).trim()) {
    return res.json({ code: 1003, msg: '微博ID、用户ID与评论内容不能为空', data: null });
  }
  const zhangWeibo = await zhangWeiboModel.zhangFindById(zhangWeiboId);
  if (!zhangWeibo) {
    return res.json({ code: 1004, msg: '微博不存在', data: null });
  }
  const zhangUser = await zhangUserModel.zhangFindById(zhangUserId);
  if (!zhangUser) {
    return res.json({ code: 1004, msg: '用户不存在', data: null });
  }
  const zhangContent = String(content).trim();
  const zhangCreatedAt = zhangFormatTime(new Date());
  const zhangId = await zhangCommentModel.zhangCreate({
    weiboId: zhangWeiboId,
    userId: zhangUserId,
    content: zhangContent,
    createdAt: zhangCreatedAt
  });
  res.json({
    code: 0,
    msg: '新增成功',
    data: {
      id: zhangId,
      weibo_id: zhangWeiboId,
      user_id: zhangUserId,
      nickname: zhangUser.nickname,
      content: zhangContent,
      created_at: zhangCreatedAt
    }
  });
}

// 扩展: PUT /api/admin/user/:id 后台编辑用户（昵称 / 头像）
async function zhangUserUpdate(req, res) {
  const zhangId = parseInt(req.params.id, 10);
  const zhangUser = await zhangUserModel.zhangFindById(zhangId);
  if (!zhangUser) {
    return res.json({ code: 1004, msg: '用户不存在', data: null });
  }
  const { nickname, avatar } = req.body || {};
  const zhangData = {};
  if (nickname !== undefined) {
    zhangData.nickname = String(nickname);
  }
  if (avatar !== undefined) {
    zhangData.avatar = avatar || null;
  }
  if (!Object.keys(zhangData).length) {
    return res.json({ code: 1003, msg: '没有需要更新的字段', data: null });
  }
  await zhangUserModel.zhangUpdate(zhangId, zhangData);
  res.json({ code: 0, msg: '更新成功', data: { id: zhangId } });
}

// 扩展: DELETE /api/admin/user/:id 后台删除用户（级联删其微博、评论与 token）
async function zhangUserDelete(req, res) {
  const zhangId = parseInt(req.params.id, 10);
  const zhangUser = await zhangUserModel.zhangFindById(zhangId);
  if (!zhangUser) {
    return res.json({ code: 1004, msg: '用户不存在', data: null });
  }
  // 先删其微博下的评论，再删其评论、微博、token，最后删用户，保证外键一致性
  await zhangCommentModel.zhangRemoveByWeiboOwner(zhangId);
  await zhangCommentModel.zhangRemoveByUser(zhangId);
  await zhangWeiboModel.zhangRemoveByUser(zhangId);
  await zhangTokenModel.zhangRemoveByUser(zhangId);
  await zhangUserModel.zhangRemove(zhangId);
  res.json({ code: 0, msg: '删除成功', data: null });
}

// 扩展: PUT /api/admin/comment/:id 后台编辑评论内容
async function zhangCommentUpdate(req, res) {
  const zhangId = parseInt(req.params.id, 10);
  const zhangComment = await zhangCommentModel.zhangFindById(zhangId);
  if (!zhangComment) {
    return res.json({ code: 1004, msg: '评论不存在', data: null });
  }
  const { content } = req.body || {};
  if (!content || !String(content).trim()) {
    return res.json({ code: 1003, msg: '评论内容不能为空', data: null });
  }
  await zhangCommentModel.zhangUpdate(zhangId, String(content).trim());
  res.json({ code: 0, msg: '更新成功', data: { id: zhangId } });
}

// 扩展: DELETE /api/admin/comment/:id 后台删除评论
async function zhangCommentDelete(req, res) {
  const zhangId = parseInt(req.params.id, 10);
  const zhangComment = await zhangCommentModel.zhangFindById(zhangId);
  if (!zhangComment) {
    return res.json({ code: 1004, msg: '评论不存在', data: null });
  }
  await zhangCommentModel.zhangRemove(zhangId);
  res.json({ code: 0, msg: '删除成功', data: null });
}

module.exports = {
  zhangWeiboAdd,
  zhangWeiboUpdate,
  zhangWeiboDelete,
  zhangUserList,
  zhangCommentList,
  zhangStat,
  zhangUserAdd,
  zhangUserUpdate,
  zhangUserDelete,
  zhangCommentAdd,
  zhangCommentUpdate,
  zhangCommentDelete
};
