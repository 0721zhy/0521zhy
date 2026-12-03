/**
 * 文件说明: token 数据访问层（zhang_token 表签发、校验、清理）
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
const { zhangPool } = require('../config/zhang_db');

// 写入新 token（登录成功后调用）
async function zhangCreate({ token, userId, expiredAt }) {
  await zhangPool.query(
    'INSERT INTO zhang_token (token, user_id, expired_at) VALUES (?, ?, ?)',
    [token, userId, expiredAt]
  );
}

// 查询有效 token（未过期），返回 { user_id, expired_at }
async function zhangFindValid(zhangToken) {
  const [zhangRows] = await zhangPool.query(
    'SELECT user_id, expired_at FROM zhang_token WHERE token = ? AND expired_at >= NOW()',
    [zhangToken]
  );
  return zhangRows[0] || null;
}

// 删除某用户全部 token（后台删除用户时级联使用）
async function zhangRemoveByUser(zhangUserId) {
  await zhangPool.query('DELETE FROM zhang_token WHERE user_id = ?', [zhangUserId]);
}

module.exports = { zhangCreate, zhangFindValid, zhangRemoveByUser };
