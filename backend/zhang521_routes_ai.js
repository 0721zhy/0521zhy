/**
 * 文件说明: AI 文案生成接口（后端中转调用大模型 API，10s 超时降级为本地模板文案，含每用户每分钟频控）
 * 姓名: zhang521
 * 学号: zhang521
 * 时间: 2026-12
 */
const express = require('express');
const zhang521Auth = require('./zhang521_auth');
const zhang521Env = require('./zhang521_env');

const zhang521Router = express.Router();

// token 鉴权：密钥只在后端流转，前端不接触任何 API Key
zhang521Router.use(zhang521Auth);

// 简单频控：内存 Map 按 user_id 记录窗口起点与次数，每分钟最多 5 次
const zhang521AiRateMap = new Map();
const ZHANG521_RATE_WINDOW = 60000;
const ZHANG521_RATE_LIMIT = 5;

function zhang521CheckRate(zhang521UserId) {
  const zhang521Now = Date.now();
  const zhang521Item = zhang521AiRateMap.get(zhang521UserId);
  if (!zhang521Item || zhang521Now - zhang521Item.start >= ZHANG521_RATE_WINDOW) {
    zhang521AiRateMap.set(zhang521UserId, { start: zhang521Now, count: 1 });
    return true;
  }
  if (zhang521Item.count >= ZHANG521_RATE_LIMIT) {
    return false;
  }
  zhang521Item.count += 1;
  return true;
}

// system 提示词：约束输出为可直接发布的中文微博文案
const ZHANG521_SYSTEM_PROMPT =
  '你是微博文案助手，根据主题生成 80~150 字、带 1 个 #话题# 的中文微博文案，只输出文案本身。';

// 降级模板：主题拼接三种随机句式，保证大模型不可用时接口仍可演示
const zhang521FallbackTemplates = [
  (t) => `今天的快乐是「${t}」给的！生活需要一点仪式感，把普通的日子过出光来。同样喜欢${t}的朋友，评论区集合，我们一起分享这份小美好。#${t}#`,
  (t) => `关于${t}，我有太多话想说。它也许只是日常里的一件小事，却足以把一整天的心情都点亮。认真记录生活的人，运气都不会太差。#${t}#`,
  (t) => `被${t}治愈的一天！原来幸福可以这么具体，具体到一阵晚风、一句问候、一杯热饮。愿我们都能抓住这些微小而确定的美好。#${t}#`
];

// 13. POST /api/ai/generate {topic} AI 文案生成（后端中转大模型，失败/超时降级）
zhang521Router.post('/generate', async (req, res) => {
  const zhang521Topic = String((req.body || {}).topic || '').trim();
  if (!zhang521Topic) {
    return res.json({ code: 1003, message: '主题不能为空', data: null });
  }
  if (!zhang521CheckRate(req.zhang521UserId)) {
    return res.json({ code: 1002, message: '请求过于频繁，请稍后再试', data: null });
  }

  let zhang521Timer = null;
  try {
    // 10 秒超时控制，避免大模型接口卡死请求
    const zhang521Controller = new AbortController();
    zhang521Timer = setTimeout(() => zhang521Controller.abort(), 10000);
    const zhang521Resp = await fetch(zhang521Env.ZHANG521_AI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${zhang521Env.ZHANG521_AI_KEY}`
      },
      body: JSON.stringify({
        model: zhang521Env.ZHANG521_AI_MODEL,
        messages: [
          { role: 'system', content: ZHANG521_SYSTEM_PROMPT },
          { role: 'user', content: `请以「${zhang521Topic}」为主题生成一条微博文案` }
        ]
      }),
      signal: zhang521Controller.signal
    });
    clearTimeout(zhang521Timer);
    if (!zhang521Resp.ok) {
      throw new Error(`大模型接口返回 HTTP ${zhang521Resp.status}`);
    }
    const zhang521Json = await zhang521Resp.json();
    const zhang521Content = String(
      zhang521Json.choices && zhang521Json.choices[0] && zhang521Json.choices[0].message
        ? zhang521Json.choices[0].message.content
        : ''
    ).trim();
    if (!zhang521Content) {
      throw new Error('大模型返回内容为空');
    }
    return res.json({ code: 0, message: '生成成功', data: { topic: zhang521Topic, content: zhang521Content } });
  } catch (zhang521Err) {
    if (zhang521Timer) {
      clearTimeout(zhang521Timer);
    }
    console.log(`AI 生成降级（${zhang521Err.message}），改用本地模板文案`);
    const zhang521Tpl = zhang521FallbackTemplates[Math.floor(Math.random() * zhang521FallbackTemplates.length)];
    return res.json({
      code: 0,
      message: '生成成功',
      data: { topic: zhang521Topic, content: zhang521Tpl(zhang521Topic), fallback: true }
    });
  }
});

module.exports = zhang521Router;
