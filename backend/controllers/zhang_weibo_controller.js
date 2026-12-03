/**
 * 文件说明: 前台微博控制器（分页列表、详情含评论、关键词搜索），无需 token
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
const zhangWeiboModel = require('../models/zhang_weibo_model');
const zhangCommentModel = require('../models/zhang_comment_model');

// GET /api/weibo/list?page=1&size=10&topic=xxx&user_id=2 微博分页列表
async function zhangList(req, res) {
  const zhangPage = Math.max(1, parseInt(req.query.page, 10) || 1);
  const zhangSize = Math.max(1, parseInt(req.query.size, 10) || 10);
  const zhangTopic = String(req.query.topic || '').trim();
  const zhangUserId = parseInt(req.query.user_id, 10) || 0;

  const zhangTotal = await zhangWeiboModel.zhangCount({ topic: zhangTopic, userId: zhangUserId });
  const zhangListData = await zhangWeiboModel.zhangList({
    topic: zhangTopic,
    userId: zhangUserId,
    page: zhangPage,
    size: zhangSize
  });

  res.json({
    code: 0,
    msg: 'success',
    data: { total: zhangTotal, page: zhangPage, size: zhangSize, list: zhangListData }
  });
}

// GET /api/weibo/detail?id=3 微博详情（含评论列表，浏览量 +1）
async function zhangDetail(req, res) {
  const zhangId = parseInt(req.query.id, 10);
  if (!zhangId) {
    return res.json({ code: 1003, msg: '参数 id 不能为空', data: null });
  }
  const zhangWeibo = await zhangWeiboModel.zhangFindById(zhangId);
  if (!zhangWeibo) {
    return res.json({ code: 1004, msg: '微博不存在', data: null });
  }

  // 浏览量 +1（详情页每访问一次累加一次）
  await zhangWeiboModel.zhangIncrementViews(zhangId);
  zhangWeibo.views += 1;

  const zhangComments = await zhangCommentModel.zhangListByWeibo(zhangId);

  res.json({
    code: 0,
    msg: 'success',
    data: { weibo: zhangWeibo, comment_count: zhangComments.length, comments: zhangComments }
  });
}

// GET /api/weibo/search?kw=xxx&page=1 微博搜索（content / topic 模糊匹配，分页）
async function zhangSearch(req, res) {
  const zhangKw = String(req.query.kw || '').trim();
  const zhangPage = Math.max(1, parseInt(req.query.page, 10) || 1);
  const zhangSize = Math.max(1, parseInt(req.query.size, 10) || 10);
  if (!zhangKw) {
    return res.json({ code: 1003, msg: '搜索关键词不能为空', data: null });
  }

  const zhangTotal = await zhangWeiboModel.zhangSearchCount(zhangKw);
  const zhangListData = await zhangWeiboModel.zhangSearch({
    kw: zhangKw,
    page: zhangPage,
    size: zhangSize
  });

  res.json({
    code: 0,
    msg: 'success',
    data: { kw: zhangKw, total: zhangTotal, page: zhangPage, size: zhangSize, list: zhangListData }
  });
}

module.exports = { zhangList, zhangDetail, zhangSearch };
