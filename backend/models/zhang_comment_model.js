/**
 * 文件说明: 评论数据访问层（zhang_comment 表详情评论、后台列表、增删改与级联清理）
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
const { zhangPool } = require('../config/zhang_db');

// 某条微博下的评论列表（带评论人昵称与头像，按时间正序）
async function zhangListByWeibo(zhangWeiboId) {
  const [zhangRows] = await zhangPool.query(
    `SELECT c.id, u.nickname, u.avatar, c.content, c.created_at
     FROM zhang_comment c
     JOIN zhang_user u ON c.user_id = u.id
     WHERE c.weibo_id = ?
     ORDER BY c.created_at ASC`,
    [zhangWeiboId]
  );
  return zhangRows;
}

// 某条微博的评论总数
async function zhangCountByWeibo(zhangWeiboId) {
  const [zhangRows] = await zhangPool.query(
    'SELECT COUNT(*) AS c FROM zhang_comment WHERE weibo_id = ?',
    [zhangWeiboId]
  );
  return Number(zhangRows[0].c);
}

// 后台评论列表总数（内容模糊搜索）
async function zhangCount({ kw }) {
  const zhangParams = [];
  let zhangWhere = '';
  if (kw) {
    zhangWhere = 'WHERE c.content LIKE ?';
    zhangParams.push(`%${kw}%`);
  }
  const [zhangRows] = await zhangPool.query(
    `SELECT COUNT(*) AS c FROM zhang_comment c ${zhangWhere}`,
    zhangParams
  );
  return Number(zhangRows[0].c);
}

// 后台评论列表（关联微博内容与评论人昵称，按时间倒序）
async function zhangList({ kw, page, size }) {
  const zhangParams = [];
  let zhangWhere = '';
  if (kw) {
    zhangWhere = 'WHERE c.content LIKE ?';
    zhangParams.push(`%${kw}%`);
  }
  const [zhangRows] = await zhangPool.query(
    `SELECT c.id, c.weibo_id, w.content AS weibo_content, u.nickname, c.content, c.created_at
     FROM zhang_comment c
     JOIN zhang_weibo w ON c.weibo_id = w.id
     JOIN zhang_user u ON c.user_id = u.id
     ${zhangWhere}
     ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
    [...zhangParams, size, (page - 1) * size]
  );
  return zhangRows;
}

// 新增评论，返回新评论 id
async function zhangCreate({ weiboId, userId, content, createdAt }) {
  const [zhangResult] = await zhangPool.query(
    'INSERT INTO zhang_comment (weibo_id, user_id, content, created_at) VALUES (?, ?, ?, ?)',
    [weiboId, userId, content, createdAt]
  );
  return zhangResult.insertId;
}

// 按 id 查询评论是否存在
async function zhangFindById(zhangId) {
  const [zhangRows] = await zhangPool.query('SELECT id FROM zhang_comment WHERE id = ?', [zhangId]);
  return zhangRows[0] || null;
}

// 更新评论内容
async function zhangUpdate(zhangId, zhangContent) {
  const [zhangResult] = await zhangPool.query(
    'UPDATE zhang_comment SET content = ? WHERE id = ?',
    [zhangContent, zhangId]
  );
  return zhangResult.affectedRows;
}

// 删除单条评论
async function zhangRemove(zhangId) {
  const [zhangResult] = await zhangPool.query('DELETE FROM zhang_comment WHERE id = ?', [zhangId]);
  return zhangResult.affectedRows;
}

// 删除某条微博下的全部评论（后台删除微博时级联使用）
async function zhangRemoveByWeibo(zhangWeiboId) {
  await zhangPool.query('DELETE FROM zhang_comment WHERE weibo_id = ?', [zhangWeiboId]);
}

// 删除某用户发表的全部评论（后台删除用户时级联使用）
async function zhangRemoveByUser(zhangUserId) {
  await zhangPool.query('DELETE FROM zhang_comment WHERE user_id = ?', [zhangUserId]);
}

// 删除某用户微博下的全部评论（后台删除用户时级联使用）
async function zhangRemoveByWeiboOwner(zhangUserId) {
  await zhangPool.query(
    'DELETE FROM zhang_comment WHERE weibo_id IN (SELECT id FROM zhang_weibo WHERE user_id = ?)',
    [zhangUserId]
  );
}

// 评论总数（后台统计）
async function zhangCountAll() {
  const [zhangRows] = await zhangPool.query('SELECT COUNT(*) AS c FROM zhang_comment');
  return Number(zhangRows[0].c);
}

module.exports = {
  zhangListByWeibo,
  zhangCountByWeibo,
  zhangCount,
  zhangList,
  zhangCreate,
  zhangFindById,
  zhangUpdate,
  zhangRemove,
  zhangRemoveByWeibo,
  zhangRemoveByUser,
  zhangRemoveByWeiboOwner,
  zhangCountAll
};
