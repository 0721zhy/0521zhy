/**
 * 文件说明: 前台微博接口（分页列表、详情含评论、关键词搜索），无需 token
 * 姓名: zhang521
 * 学号: zhang521
 * 时间: 2026-12
 */
const express = require('express');
const { zhang521Db } = require('./zhang521_db');

const zhang521Router = express.Router();

// 列表 / 详情公共查询字段（JOIN 用户表取昵称与头像）
const zhang521Fields =
  'w.id, w.user_id, u.nickname, u.avatar, w.content, w.image, w.topic, w.views, w.created_at';

// 1. GET /api/weibo/list?page=1&size=10&topic=xxx&user_id=2
//    微博分页列表（topic 模糊筛选、user_id 可选按作者过滤，created_at 倒序）
zhang521Router.get('/list', (req, res) => {
  const zhang521Page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const zhang521Size = Math.max(1, parseInt(req.query.size, 10) || 10);
  const zhang521Topic = String(req.query.topic || '').trim();
  const zhang521UserId = parseInt(req.query.user_id, 10) || 0;
  const zhang521Conds = [];
  const zhang521Params = [];
  if (zhang521Topic) {
    zhang521Conds.push('w.topic LIKE ?');
    zhang521Params.push(`%${zhang521Topic}%`);
  }
  if (zhang521UserId) {
    zhang521Conds.push('w.user_id = ?');
    zhang521Params.push(zhang521UserId);
  }
  const zhang521Where = zhang521Conds.length ? 'WHERE ' + zhang521Conds.join(' AND ') : '';

  const zhang521Total = zhang521Db
    .prepare(`SELECT COUNT(*) AS c FROM zhang521_weibo w ${zhang521Where}`)
    .get(...zhang521Params).c;
  const zhang521List = zhang521Db
    .prepare(
      `SELECT ${zhang521Fields} FROM zhang521_weibo w
       JOIN zhang521_user u ON w.user_id = u.id
       ${zhang521Where}
       ORDER BY w.created_at DESC LIMIT ? OFFSET ?`
    )
    .all(...zhang521Params, zhang521Size, (zhang521Page - 1) * zhang521Size);

  res.json({
    code: 0,
    message: 'success',
    data: { total: zhang521Total, page: zhang521Page, size: zhang521Size, list: zhang521List }
  });
});

// 2. GET /api/weibo/detail?id=3 微博详情（含评论列表，评论项带昵称头像，浏览量 +1）
zhang521Router.get('/detail', (req, res) => {
  const zhang521Id = parseInt(req.query.id, 10);
  if (!zhang521Id) {
    return res.json({ code: 1003, message: '参数 id 不能为空', data: null });
  }
  const zhang521Weibo = zhang521Db
    .prepare(
      `SELECT ${zhang521Fields} FROM zhang521_weibo w
       JOIN zhang521_user u ON w.user_id = u.id
       WHERE w.id = ?`
    )
    .get(zhang521Id);
  if (!zhang521Weibo) {
    return res.json({ code: 1004, message: '微博不存在', data: null });
  }

  // 浏览量 +1（详情页每访问一次累加一次）
  zhang521Db.prepare('UPDATE zhang521_weibo SET views = views + 1 WHERE id = ?').run(zhang521Id);
  zhang521Weibo.views += 1;

  const zhang521Comments = zhang521Db
    .prepare(
      `SELECT c.id, u.nickname, u.avatar, c.content, c.created_at
       FROM zhang521_comment c
       JOIN zhang521_user u ON c.user_id = u.id
       WHERE c.weibo_id = ?
       ORDER BY c.created_at ASC`
    )
    .all(zhang521Id);

  res.json({
    code: 0,
    message: 'success',
    data: { weibo: zhang521Weibo, comment_count: zhang521Comments.length, comments: zhang521Comments }
  });
});

// 3. GET /api/weibo/search?kw=xxx&page=1 微博搜索（content / topic LIKE 模糊匹配，分页）
zhang521Router.get('/search', (req, res) => {
  const zhang521Kw = String(req.query.kw || '').trim();
  const zhang521Page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const zhang521Size = Math.max(1, parseInt(req.query.size, 10) || 10);
  if (!zhang521Kw) {
    return res.json({ code: 1003, message: '搜索关键词不能为空', data: null });
  }
  const zhang521Like = `%${zhang521Kw}%`;
  const zhang521Total = zhang521Db
    .prepare('SELECT COUNT(*) AS c FROM zhang521_weibo WHERE content LIKE ? OR topic LIKE ?')
    .get(zhang521Like, zhang521Like).c;
  const zhang521List = zhang521Db
    .prepare(
      `SELECT ${zhang521Fields} FROM zhang521_weibo w
       JOIN zhang521_user u ON w.user_id = u.id
       WHERE w.content LIKE ? OR w.topic LIKE ?
       ORDER BY w.created_at DESC LIMIT ? OFFSET ?`
    )
    .all(zhang521Like, zhang521Like, zhang521Size, (zhang521Page - 1) * zhang521Size);

  res.json({
    code: 0,
    message: 'success',
    data: { kw: zhang521Kw, total: zhang521Total, page: zhang521Page, size: zhang521Size, list: zhang521List }
  });
});

module.exports = zhang521Router;
