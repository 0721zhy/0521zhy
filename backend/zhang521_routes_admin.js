/**
 * 文件说明: 后台管理接口（微博增删改、用户列表、评论列表、统计仪表盘及扩展管理接口），全部需 token
 * 姓名: zhang521
 * 学号: zhang521
 * 时间: 2026-12
 */
const express = require('express');
const { zhang521Db, zhang521FormatTime } = require('./zhang521_db');
const zhang521Auth = require('./zhang521_auth');

const zhang521Router = express.Router();

// 本文件下所有接口统一挂载 token 鉴权中间件
zhang521Router.use(zhang521Auth);

// 7. POST /api/admin/weibo/add 后台发布微博 {user_id, content, image, topic}
zhang521Router.post('/weibo/add', (req, res) => {
  const { user_id, content, image, topic } = req.body || {};
  if (!content || !String(content).trim()) {
    return res.json({ code: 1003, message: '微博内容不能为空', data: null });
  }
  // user_id 未传时默认以当前登录用户为作者
  const zhang521UserId = parseInt(user_id, 10) || req.zhang521UserId;
  const zhang521User = zhang521Db
    .prepare('SELECT id FROM zhang521_user WHERE id = ?')
    .get(zhang521UserId);
  if (!zhang521User) {
    return res.json({ code: 1003, message: '作者用户不存在', data: null });
  }
  const zhang521CreatedAt = zhang521FormatTime(new Date());
  const zhang521Info = zhang521Db
    .prepare('INSERT INTO zhang521_weibo (user_id, content, image, topic, views, created_at) VALUES (?, ?, ?, ?, 0, ?)')
    .run(zhang521UserId, String(content).trim(), image || null, topic || null, zhang521CreatedAt);
  res.json({
    code: 0,
    message: '发布成功',
    data: {
      id: Number(zhang521Info.lastInsertRowid),
      user_id: zhang521UserId,
      content: String(content).trim(),
      image: image || null,
      topic: topic || null,
      views: 0,
      created_at: zhang521CreatedAt
    }
  });
});

// 8. PUT /api/admin/weibo/:id 后台编辑微博（content / image / topic）
zhang521Router.put('/weibo/:id', (req, res) => {
  const zhang521Id = parseInt(req.params.id, 10);
  const zhang521Weibo = zhang521Db.prepare('SELECT id FROM zhang521_weibo WHERE id = ?').get(zhang521Id);
  if (!zhang521Weibo) {
    return res.json({ code: 1004, message: '微博不存在', data: null });
  }
  const { content, image, topic } = req.body || {};
  const zhang521Sets = [];
  const zhang521Params = [];
  if (content !== undefined) {
    zhang521Sets.push('content = ?');
    zhang521Params.push(String(content));
  }
  if (image !== undefined) {
    zhang521Sets.push('image = ?');
    zhang521Params.push(image || null);
  }
  if (topic !== undefined) {
    zhang521Sets.push('topic = ?');
    zhang521Params.push(topic || null);
  }
  if (!zhang521Sets.length) {
    return res.json({ code: 1003, message: '没有需要更新的字段', data: null });
  }
  zhang521Params.push(zhang521Id);
  zhang521Db.prepare(`UPDATE zhang521_weibo SET ${zhang521Sets.join(', ')} WHERE id = ?`).run(...zhang521Params);
  res.json({ code: 0, message: '更新成功', data: { id: zhang521Id } });
});

// 9. DELETE /api/admin/weibo/:id 后台删除微博（级联删除该微博评论）
zhang521Router.delete('/weibo/:id', (req, res) => {
  const zhang521Id = parseInt(req.params.id, 10);
  const zhang521Weibo = zhang521Db.prepare('SELECT id FROM zhang521_weibo WHERE id = ?').get(zhang521Id);
  if (!zhang521Weibo) {
    return res.json({ code: 1004, message: '微博不存在', data: null });
  }
  zhang521Db.prepare('DELETE FROM zhang521_comment WHERE weibo_id = ?').run(zhang521Id);
  zhang521Db.prepare('DELETE FROM zhang521_weibo WHERE id = ?').run(zhang521Id);
  res.json({ code: 0, message: '删除成功', data: null });
});

// 10. GET /api/admin/user/list?page&size&kw 后台用户列表（username/nickname 模糊搜索，不返回 password）
zhang521Router.get('/user/list', (req, res) => {
  const zhang521Page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const zhang521Size = Math.max(1, parseInt(req.query.size, 10) || 10);
  const zhang521Kw = String(req.query.kw || '').trim();
  const zhang521Where = zhang521Kw ? 'WHERE u.username LIKE ? OR u.nickname LIKE ?' : '';
  const zhang521Params = zhang521Kw ? [`%${zhang521Kw}%`, `%${zhang521Kw}%`] : [];

  const zhang521Total = zhang521Db
    .prepare(`SELECT COUNT(*) AS c FROM zhang521_user u ${zhang521Where}`)
    .get(...zhang521Params).c;
  const zhang521List = zhang521Db
    .prepare(
      `SELECT u.id, u.username, u.nickname, u.avatar, u.created_at,
              (SELECT COUNT(*) FROM zhang521_weibo w WHERE w.user_id = u.id) AS weibo_count
       FROM zhang521_user u
       ${zhang521Where}
       ORDER BY u.id ASC LIMIT ? OFFSET ?`
    )
    .all(...zhang521Params, zhang521Size, (zhang521Page - 1) * zhang521Size);

  res.json({
    code: 0,
    message: 'success',
    data: { total: zhang521Total, page: zhang521Page, size: zhang521Size, list: zhang521List }
  });
});

// 11. GET /api/admin/comment/list?page&size&kw 后台评论列表（内容模糊搜索，关联微博 id 与评论人昵称）
zhang521Router.get('/comment/list', (req, res) => {
  const zhang521Page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const zhang521Size = Math.max(1, parseInt(req.query.size, 10) || 10);
  const zhang521Kw = String(req.query.kw || '').trim();
  const zhang521Where = zhang521Kw ? 'WHERE c.content LIKE ?' : '';
  const zhang521Params = zhang521Kw ? [`%${zhang521Kw}%`] : [];

  const zhang521Total = zhang521Db
    .prepare(`SELECT COUNT(*) AS c FROM zhang521_comment c ${zhang521Where}`)
    .get(...zhang521Params).c;
  const zhang521List = zhang521Db
    .prepare(
      `SELECT c.id, c.weibo_id, w.content AS weibo_content, u.nickname, c.content, c.created_at
       FROM zhang521_comment c
       JOIN zhang521_weibo w ON c.weibo_id = w.id
       JOIN zhang521_user u ON c.user_id = u.id
       ${zhang521Where}
       ORDER BY c.created_at DESC LIMIT ? OFFSET ?`
    )
    .all(...zhang521Params, zhang521Size, (zhang521Page - 1) * zhang521Size);

  res.json({
    code: 0,
    message: 'success',
    data: { total: zhang521Total, page: zhang521Page, size: zhang521Size, list: zhang521List }
  });
});

// 12. GET /api/admin/stat 后台统计数据（真实数据库查询，禁止写死）
zhang521Router.get('/stat', (req, res) => {
  const zhang521UserTotal = zhang521Db.prepare('SELECT COUNT(*) AS c FROM zhang521_user').get().c;
  const zhang521WeiboTotal = zhang521Db.prepare('SELECT COUNT(*) AS c FROM zhang521_weibo').get().c;
  const zhang521CommentTotal = zhang521Db.prepare('SELECT COUNT(*) AS c FROM zhang521_comment').get().c;

  // 近 7 天（含今天）每天新增微博数：按日期分组查询后映射到连续 7 天
  const zhang521Since = zhang521FormatTime(new Date(Date.now() - 7 * 86400000));
  const zhang521Rows = zhang521Db
    .prepare(
      `SELECT substr(created_at, 1, 10) AS d, COUNT(*) AS c
       FROM zhang521_weibo WHERE created_at >= ?
       GROUP BY substr(created_at, 1, 10)`
    )
    .all(zhang521Since);
  const zhang521DayMap = {};
  for (const zhang521Row of zhang521Rows) {
    zhang521DayMap[zhang521Row.d] = zhang521Row.c;
  }
  const zhang521Last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const zhang521Date = zhang521FormatTime(new Date(Date.now() - i * 86400000)).slice(0, 10);
    const zhang521Count = zhang521DayMap[zhang521Date] || 0;
    // 同时输出 count 与 new_weibo 两种字段名，兼容前端不同取值方式
    zhang521Last7Days.push({ date: zhang521Date, count: zhang521Count, new_weibo: zhang521Count });
  }

  res.json({
    code: 0,
    message: 'success',
    data: {
      user_total: zhang521UserTotal,
      weibo_total: zhang521WeiboTotal,
      comment_total: zhang521CommentTotal,
      last7days: zhang521Last7Days
    }
  });
});

// 扩展: PUT /api/admin/user/:id 后台编辑用户（昵称 / 头像）
zhang521Router.put('/user/:id', (req, res) => {
  const zhang521Id = parseInt(req.params.id, 10);
  const zhang521User = zhang521Db.prepare('SELECT id FROM zhang521_user WHERE id = ?').get(zhang521Id);
  if (!zhang521User) {
    return res.json({ code: 1004, message: '用户不存在', data: null });
  }
  const { nickname, avatar } = req.body || {};
  const zhang521Sets = [];
  const zhang521Params = [];
  if (nickname !== undefined) {
    zhang521Sets.push('nickname = ?');
    zhang521Params.push(String(nickname));
  }
  if (avatar !== undefined) {
    zhang521Sets.push('avatar = ?');
    zhang521Params.push(avatar || null);
  }
  if (!zhang521Sets.length) {
    return res.json({ code: 1003, message: '没有需要更新的字段', data: null });
  }
  zhang521Params.push(zhang521Id);
  zhang521Db.prepare(`UPDATE zhang521_user SET ${zhang521Sets.join(', ')} WHERE id = ?`).run(...zhang521Params);
  res.json({ code: 0, message: '更新成功', data: { id: zhang521Id } });
});

// 扩展: DELETE /api/admin/user/:id 后台删除用户（级联删其微博、评论与 token）
zhang521Router.delete('/user/:id', (req, res) => {
  const zhang521Id = parseInt(req.params.id, 10);
  const zhang521User = zhang521Db.prepare('SELECT id FROM zhang521_user WHERE id = ?').get(zhang521Id);
  if (!zhang521User) {
    return res.json({ code: 1004, message: '用户不存在', data: null });
  }
  // 先删其微博下的评论，再删其评论、微博、token，最后删用户，保证外键一致性
  zhang521Db.prepare('DELETE FROM zhang521_comment WHERE weibo_id IN (SELECT id FROM zhang521_weibo WHERE user_id = ?)').run(zhang521Id);
  zhang521Db.prepare('DELETE FROM zhang521_comment WHERE user_id = ?').run(zhang521Id);
  zhang521Db.prepare('DELETE FROM zhang521_weibo WHERE user_id = ?').run(zhang521Id);
  zhang521Db.prepare('DELETE FROM zhang521_token WHERE user_id = ?').run(zhang521Id);
  zhang521Db.prepare('DELETE FROM zhang521_user WHERE id = ?').run(zhang521Id);
  res.json({ code: 0, message: '删除成功', data: null });
});

// 扩展: PUT /api/admin/comment/:id 后台编辑评论内容
zhang521Router.put('/comment/:id', (req, res) => {
  const zhang521Id = parseInt(req.params.id, 10);
  const zhang521Comment = zhang521Db.prepare('SELECT id FROM zhang521_comment WHERE id = ?').get(zhang521Id);
  if (!zhang521Comment) {
    return res.json({ code: 1004, message: '评论不存在', data: null });
  }
  const { content } = req.body || {};
  if (!content || !String(content).trim()) {
    return res.json({ code: 1003, message: '评论内容不能为空', data: null });
  }
  zhang521Db.prepare('UPDATE zhang521_comment SET content = ? WHERE id = ?').run(String(content).trim(), zhang521Id);
  res.json({ code: 0, message: '更新成功', data: { id: zhang521Id } });
});

// 扩展: DELETE /api/admin/comment/:id 后台删除评论
zhang521Router.delete('/comment/:id', (req, res) => {
  const zhang521Id = parseInt(req.params.id, 10);
  const zhang521Comment = zhang521Db.prepare('SELECT id FROM zhang521_comment WHERE id = ?').get(zhang521Id);
  if (!zhang521Comment) {
    return res.json({ code: 1004, message: '评论不存在', data: null });
  }
  zhang521Db.prepare('DELETE FROM zhang521_comment WHERE id = ?').run(zhang521Id);
  res.json({ code: 0, message: '删除成功', data: null });
});

module.exports = zhang521Router;
