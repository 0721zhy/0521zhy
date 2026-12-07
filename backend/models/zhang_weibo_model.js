/**
 * 文件说明: 微博数据访问层（zhang_weibo 表分页、详情、搜索、增删改与统计查询）
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
const { zhangPool } = require('../config/zhang_db');

// 列表 / 详情公共查询字段（JOIN 用户表取昵称与头像）
const zhangFields =
  'w.id, w.user_id, u.nickname, u.avatar, w.content, w.image, w.topic, w.views, ' +
  'w.like_count, w.share_count, ' +
  '(SELECT COUNT(*) FROM zhang_comment c WHERE c.weibo_id = w.id) AS comment_count, ' +
  'w.created_at';

// 根据 topic / user_id 动态拼接筛选条件
function zhangBuildFilter({ topic, userId }) {
  const zhangConds = [];
  const zhangParams = [];
  if (topic) {
    zhangConds.push('w.topic LIKE ?');
    zhangParams.push(`%${topic}%`);
  }
  if (userId) {
    zhangConds.push('w.user_id = ?');
    zhangParams.push(userId);
  }
  return { where: zhangConds.length ? 'WHERE ' + zhangConds.join(' AND ') : '', params: zhangParams };
}

// 微博总数（可按 topic / user_id 过滤）
async function zhangCount({ topic, userId }) {
  const { where, params } = zhangBuildFilter({ topic, userId });
  const [zhangRows] = await zhangPool.query(
    `SELECT COUNT(*) AS c FROM zhang_weibo w ${where}`,
    params
  );
  return Number(zhangRows[0].c);
}

// 微博分页列表（created_at 倒序）
async function zhangList({ topic, userId, page, size }) {
  const { where, params } = zhangBuildFilter({ topic, userId });
  const [zhangRows] = await zhangPool.query(
    `SELECT ${zhangFields} FROM zhang_weibo w
     JOIN zhang_user u ON w.user_id = u.id
     ${where}
     ORDER BY w.created_at DESC LIMIT ? OFFSET ?`,
    [...params, size, (page - 1) * size]
  );
  return zhangRows;
}

// 微博详情（含作者昵称头像）
async function zhangFindById(zhangId) {
  const [zhangRows] = await zhangPool.query(
    `SELECT ${zhangFields} FROM zhang_weibo w
     JOIN zhang_user u ON w.user_id = u.id
     WHERE w.id = ?`,
    [zhangId]
  );
  return zhangRows[0] || null;
}

// 浏览量 +1
async function zhangIncrementViews(zhangId) {
  await zhangPool.query('UPDATE zhang_weibo SET views = views + 1 WHERE id = ?', [zhangId]);
}

// 关键词搜索总数（content / topic 模糊匹配）
async function zhangSearchCount(zhangKw) {
  const zhangLike = `%${zhangKw}%`;
  const [zhangRows] = await zhangPool.query(
    'SELECT COUNT(*) AS c FROM zhang_weibo WHERE content LIKE ? OR topic LIKE ?',
    [zhangLike, zhangLike]
  );
  return Number(zhangRows[0].c);
}

// 关键词搜索列表（分页）
async function zhangSearch({ kw, page, size }) {
  const zhangLike = `%${kw}%`;
  const [zhangRows] = await zhangPool.query(
    `SELECT ${zhangFields} FROM zhang_weibo w
     JOIN zhang_user u ON w.user_id = u.id
     WHERE w.content LIKE ? OR w.topic LIKE ?
     ORDER BY w.created_at DESC LIMIT ? OFFSET ?`,
    [zhangLike, zhangLike, size, (page - 1) * size]
  );
  return zhangRows;
}

// 新增微博，返回新微博 id
async function zhangCreate({ userId, content, image, topic, createdAt }) {
  const [zhangResult] = await zhangPool.query(
    'INSERT INTO zhang_weibo (user_id, content, image, topic, views, created_at) VALUES (?, ?, ?, ?, 0, ?)',
    [userId, content, image, topic, createdAt]
  );
  return zhangResult.insertId;
}

// 更新微博（content / image / topic）
async function zhangUpdate(zhangId, zhangData) {
  const zhangSets = [];
  const zhangParams = [];
  if (zhangData.content !== undefined) {
    zhangSets.push('content = ?');
    zhangParams.push(zhangData.content);
  }
  if (zhangData.image !== undefined) {
    zhangSets.push('image = ?');
    zhangParams.push(zhangData.image);
  }
  if (zhangData.topic !== undefined) {
    zhangSets.push('topic = ?');
    zhangParams.push(zhangData.topic);
  }
  if (!zhangSets.length) {
    return 0;
  }
  zhangParams.push(zhangId);
  const [zhangResult] = await zhangPool.query(
    `UPDATE zhang_weibo SET ${zhangSets.join(', ')} WHERE id = ?`,
    zhangParams
  );
  return zhangResult.affectedRows;
}

// 删除微博
async function zhangRemove(zhangId) {
  const [zhangResult] = await zhangPool.query('DELETE FROM zhang_weibo WHERE id = ?', [zhangId]);
  return zhangResult.affectedRows;
}

// 微博总数（后台统计，无过滤）
async function zhangCountAll() {
  const [zhangRows] = await zhangPool.query('SELECT COUNT(*) AS c FROM zhang_weibo');
  return Number(zhangRows[0].c);
}

// 近 7 天（含今天）每天新增微博数
async function zhangLast7Days(zhangSince) {
  const [zhangRows] = await zhangPool.query(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COUNT(*) AS c
     FROM zhang_weibo WHERE created_at >= ?
     GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')`,
    [zhangSince]
  );
  return zhangRows;
}

// 统计某用户发布的微博数（个人中心使用）
async function zhangCountByUser(zhangUserId) {
  const [zhangRows] = await zhangPool.query(
    'SELECT COUNT(*) AS c FROM zhang_weibo WHERE user_id = ?',
    [zhangUserId]
  );
  return Number(zhangRows[0].c);
}

// 删除某用户全部微博（后台删除用户时级联使用）
async function zhangRemoveByUser(zhangUserId) {
  await zhangPool.query('DELETE FROM zhang_weibo WHERE user_id = ?', [zhangUserId]);
}

module.exports = {
  zhangCount,
  zhangList,
  zhangFindById,
  zhangIncrementViews,
  zhangSearchCount,
  zhangSearch,
  zhangCreate,
  zhangUpdate,
  zhangRemove,
  zhangCountAll,
  zhangLast7Days,
  zhangCountByUser,
  zhangRemoveByUser
};
