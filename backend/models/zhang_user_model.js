/**
 * 文件说明: 用户数据访问层（zhang_user 表的增删改查、用户列表与微博数统计）
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
const { zhangPool } = require('../config/zhang_db');

// 按用户名查询（登录、注册唯一性校验使用）
async function zhangFindByUsername(zhangUsername) {
  const [zhangRows] = await zhangPool.query(
    'SELECT * FROM zhang_user WHERE username = ?',
    [zhangUsername]
  );
  return zhangRows[0] || null;
}

// 按 id 查询（不含 password）
async function zhangFindById(zhangId) {
  const [zhangRows] = await zhangPool.query(
    'SELECT id, username, nickname, avatar, created_at FROM zhang_user WHERE id = ?',
    [zhangId]
  );
  return zhangRows[0] || null;
}

// 新增用户，返回新用户 id
async function zhangCreate({ username, password, nickname, avatar, createdAt }) {
  const [zhangResult] = await zhangPool.query(
    'INSERT INTO zhang_user (username, password, nickname, avatar, created_at) VALUES (?, ?, ?, ?, ?)',
    [username, password, nickname, avatar, createdAt]
  );
  return zhangResult.insertId;
}

// 用户总数（后台统计）
async function zhangCountAll() {
  const [zhangRows] = await zhangPool.query('SELECT COUNT(*) AS c FROM zhang_user');
  return Number(zhangRows[0].c);
}

// 后台用户列表：支持 username/nickname 模糊搜索，附带微博数，不含 password
async function zhangList({ kw, page, size }) {
  const zhangParams = [];
  let zhangWhere = '';
  if (kw) {
    zhangWhere = 'WHERE u.username LIKE ? OR u.nickname LIKE ?';
    zhangParams.push(`%${kw}%`, `%${kw}%`);
  }
  const [zhangRows] = await zhangPool.query(
    `SELECT u.id, u.username, u.nickname, u.avatar, u.created_at,
            (SELECT COUNT(*) FROM zhang_weibo w WHERE w.user_id = u.id) AS weibo_count
     FROM zhang_user u
     ${zhangWhere}
     ORDER BY u.id ASC LIMIT ? OFFSET ?`,
    [...zhangParams, size, (page - 1) * size]
  );
  return zhangRows;
}

// 用户总数（可按关键词统计）
async function zhangCount({ kw }) {
  const zhangParams = [];
  let zhangWhere = '';
  if (kw) {
    zhangWhere = 'WHERE u.username LIKE ? OR u.nickname LIKE ?';
    zhangParams.push(`%${kw}%`, `%${kw}%`);
  }
  const [zhangRows] = await zhangPool.query(
    `SELECT COUNT(*) AS c FROM zhang_user u ${zhangWhere}`,
    zhangParams
  );
  return Number(zhangRows[0].c);
}

// 更新用户资料（昵称 / 头像）
async function zhangUpdate(zhangId, zhangFields) {
  const zhangSets = [];
  const zhangParams = [];
  if (zhangFields.nickname !== undefined) {
    zhangSets.push('nickname = ?');
    zhangParams.push(zhangFields.nickname);
  }
  if (zhangFields.avatar !== undefined) {
    zhangSets.push('avatar = ?');
    zhangParams.push(zhangFields.avatar);
  }
  if (!zhangSets.length) {
    return 0;
  }
  zhangParams.push(zhangId);
  const [zhangResult] = await zhangPool.query(
    `UPDATE zhang_user SET ${zhangSets.join(', ')} WHERE id = ?`,
    zhangParams
  );
  return zhangResult.affectedRows;
}

// 删除用户（级联数据由控制器按顺序清理）
async function zhangRemove(zhangId) {
  const [zhangResult] = await zhangPool.query('DELETE FROM zhang_user WHERE id = ?', [zhangId]);
  return zhangResult.affectedRows;
}

module.exports = {
  zhangFindByUsername,
  zhangFindById,
  zhangCreate,
  zhangCountAll,
  zhangList,
  zhangCount,
  zhangUpdate,
  zhangRemove
};
