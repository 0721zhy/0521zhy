/**
 * 文件说明: 路由汇总入口（挂载 /api/weibo、/api/user、/api/admin、/api/ai 全部接口）
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
const express = require('express');
const zhangAuth = require('../middlewares/zhang_auth');
const zhangWeiboController = require('../controllers/zhang_weibo_controller');
const zhangUserController = require('../controllers/zhang_user_controller');
const zhangAdminController = require('../controllers/zhang_admin_controller');
const zhangAiController = require('../controllers/zhang_ai_controller');

const zhangRouter = express.Router();

// ===== 前台微博接口（无需 token） =====
zhangRouter.get('/weibo/list', zhangWeiboController.zhangList);
zhangRouter.get('/weibo/detail', zhangWeiboController.zhangDetail);
zhangRouter.get('/weibo/search', zhangWeiboController.zhangSearch);

// ===== 用户接口（注册登录无需 token，个人信息需 token） =====
zhangRouter.post('/user/register', zhangUserController.zhangRegister);
zhangRouter.post('/user/login', zhangUserController.zhangLogin);
zhangRouter.get('/user/profile', zhangAuth, zhangUserController.zhangProfile);

// ===== 后台管理接口（全部需 token） =====
zhangRouter.post('/admin/weibo/add', zhangAuth, zhangAdminController.zhangWeiboAdd);
zhangRouter.put('/admin/weibo/:id', zhangAuth, zhangAdminController.zhangWeiboUpdate);
zhangRouter.delete('/admin/weibo/:id', zhangAuth, zhangAdminController.zhangWeiboDelete);
zhangRouter.get('/admin/user/list', zhangAuth, zhangAdminController.zhangUserList);
zhangRouter.get('/admin/comment/list', zhangAuth, zhangAdminController.zhangCommentList);
zhangRouter.get('/admin/stat', zhangAuth, zhangAdminController.zhangStat);
// 扩展接口
zhangRouter.post('/admin/user/add', zhangAuth, zhangAdminController.zhangUserAdd);
zhangRouter.post('/admin/comment/add', zhangAuth, zhangAdminController.zhangCommentAdd);
zhangRouter.put('/admin/user/:id', zhangAuth, zhangAdminController.zhangUserUpdate);
zhangRouter.delete('/admin/user/:id', zhangAuth, zhangAdminController.zhangUserDelete);
zhangRouter.put('/admin/comment/:id', zhangAuth, zhangAdminController.zhangCommentUpdate);
zhangRouter.delete('/admin/comment/:id', zhangAuth, zhangAdminController.zhangCommentDelete);

// ===== AI 文案生成接口（需 token） =====
zhangRouter.post('/ai/generate', zhangAuth, zhangAiController.zhangGenerate);

module.exports = zhangRouter;
