/**
 * 文件说明: token 鉴权中间件（解析 Authorization: Bearer <token>，校验存在且未过期）
 * 姓名: zhang521
 * 学号: zhang521
 * 时间: 2026-12
 */
const { zhang521Db } = require('./zhang521_db');

// 校验失败统一返回 HTTP 401 与固定 JSON 结构
function zhang521Auth(req, res, next) {
  const zhang521Header = req.headers['authorization'] || '';
  const zhang521Token = zhang521Header.startsWith('Bearer ') ? zhang521Header.slice(7).trim() : '';
  if (!zhang521Token) {
    return res.status(401).json({ code: 401, message: '未登录或登录已失效', data: null });
  }
  const zhang521Row = zhang521Db
    .prepare('SELECT user_id, expired_at FROM zhang521_token WHERE token = ?')
    .get(zhang521Token);
  if (!zhang521Row || new Date(zhang521Row.expired_at).getTime() < Date.now()) {
    return res.status(401).json({ code: 401, message: '未登录或登录已失效', data: null });
  }
  // 将当前登录用户 id 挂到请求对象上，供后续接口使用
  req.zhang521UserId = zhang521Row.user_id;
  next();
}

module.exports = zhang521Auth;
