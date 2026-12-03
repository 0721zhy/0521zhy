/**
 * 文件说明: AI 文案生成控制器（后端中转大模型，10s 超时降级本地模板，每用户每分钟 5 次频控）
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
const zhangEnv = require('../config/zhang_env');

// 简单频控：内存 Map 按 user_id 记录窗口起点与次数，每分钟最多 5 次
const zhangAiRateMap = new Map();
const ZHANG_RATE_WINDOW = 60000;
const ZHANG_RATE_LIMIT = 5;

function zhangCheckRate(zhangUserId) {
  const zhangNow = Date.now();
  const zhangItem = zhangAiRateMap.get(zhangUserId);
  if (!zhangItem || zhangNow - zhangItem.start >= ZHANG_RATE_WINDOW) {
    zhangAiRateMap.set(zhangUserId, { start: zhangNow, count: 1 });
    return true;
  }
  if (zhangItem.count >= ZHANG_RATE_LIMIT) {
    return false;
  }
  zhangItem.count += 1;
  return true;
}

// system 提示词：约束输出为可直接发布的中文微博文案
const ZHANG_SYSTEM_PROMPT =
  '你是微博文案助手，根据主题生成 80~150 字、带 1 个 #话题# 的中文微博文案，只输出文案本身。';

// 降级模板：主题拼接三种随机句式，保证大模型不可用时接口仍可演示
const zhangFallbackTemplates = [
  (t) => `今天的快乐是「${t}」给的！生活需要一点仪式感，把普通的日子过出光来。同样喜欢${t}的朋友，评论区集合，我们一起分享这份小美好。#${t}#`,
  (t) => `关于${t}，我有太多话想说。它也许只是日常里的一件小事，却足以把一整天的心情都点亮。认真记录生活的人，运气都不会太差。#${t}#`,
  (t) => `被${t}治愈的一天！原来幸福可以这么具体，具体到一阵晚风、一句问候、一杯热饮。愿我们都能抓住这些微小而确定的美好。#${t}#`
];

// POST /api/ai/generate {topic} AI 文案生成（后端中转大模型，失败/超时降级）
async function zhangGenerate(req, res) {
  const zhangTopic = String((req.body || {}).topic || '').trim();
  if (!zhangTopic) {
    return res.json({ code: 1003, msg: '主题不能为空', data: null });
  }
  if (!zhangCheckRate(req.zhangUserId)) {
    return res.json({ code: 1002, msg: '请求过于频繁，请稍后再试', data: null });
  }

  let zhangTimer = null;
  try {
    // 10 秒超时控制，避免大模型接口卡死请求
    const zhangController = new AbortController();
    zhangTimer = setTimeout(() => zhangController.abort(), 10000);
    const zhangResp = await fetch(zhangEnv.ZHANG_AI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${zhangEnv.ZHANG_AI_KEY}`
      },
      body: JSON.stringify({
        model: zhangEnv.ZHANG_AI_MODEL,
        messages: [
          { role: 'system', content: ZHANG_SYSTEM_PROMPT },
          { role: 'user', content: `请以「${zhangTopic}」为主题生成一条微博文案` }
        ]
      }),
      signal: zhangController.signal
    });
    clearTimeout(zhangTimer);
    if (!zhangResp.ok) {
      throw new Error(`大模型接口返回 HTTP ${zhangResp.status}`);
    }
    const zhangJson = await zhangResp.json();
    const zhangContent = String(
      zhangJson.choices && zhangJson.choices[0] && zhangJson.choices[0].message
        ? zhangJson.choices[0].message.content
        : ''
    ).trim();
    if (!zhangContent) {
      throw new Error('大模型返回内容为空');
    }
    return res.json({ code: 0, msg: '生成成功', data: { topic: zhangTopic, content: zhangContent } });
  } catch (zhangErr) {
    if (zhangTimer) {
      clearTimeout(zhangTimer);
    }
    console.log(`AI 生成降级（${zhangErr.message}），改用本地模板文案`);
    const zhangTpl = zhangFallbackTemplates[Math.floor(Math.random() * zhangFallbackTemplates.length)];
    return res.json({
      code: 0,
      msg: '生成成功',
      data: { topic: zhangTopic, content: zhangTpl(zhangTopic), fallback: true }
    });
  }
}

module.exports = { zhangGenerate };
