/**
 * 文件说明: token 鉴权中间件（解析 Authorization: Bearer <token>，校验存在且未过期）
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
const zhangTokenModel = require('../models/zhang_token_model');

// 校验失败统一返回 HTTP 401 与固定 JSON 结构
async function zhangAuth(req, res, next) {
  try {
    const zhangHeader = req.headers['authorization'] || '';
    const zhangToken = zhangHeader.startsWith('Bearer ') ? zhangHeader.slice(7).trim() : '';
    if (!zhangToken) {
      return res.status(401).json({ code: 401, msg: '未登录或登录已失效', data: null });
    }
    const zhangRow = await zhangTokenModel.zhangFindValid(zhangToken);
    if (!zhangRow) {
      return res.status(401).json({ code: 401, msg: '未登录或登录已失效', data: null });
    }
    // 将当前登录用户 id 挂到请求对象上，供后续接口使用
    req.zhangUserId = zhangRow.user_id;
    next();
  } catch (zhangErr) {
    next(zhangErr);
  }
}

module.exports = zhangAuth;
