/**
 * 文件说明: 微博网页版全站公共脚本
 *          包含: fetch 统一封装(自动携带 token/401 守卫) / 本地存储工具 /
 *          搜索历史 / toast / 防抖节流 / 返回顶部 / 搜索跳转 /
 *          时间格式化 / 微博卡片渲染 / URL 参数 / XSS 转义 / 粒子 Canvas 驱动
 *          依赖: fonts/remixicon.css(图标) + css/zhang_main.css(样式)
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、本地存储工具(token 与搜索历史)
   ============================================================ */
var ZHANG_TOKEN_KEY = 'zhang_token';
var ZHANG_HISTORY_KEY = 'zhang_search_history';

// 保存登录 token
function zhangSetToken(token) {
  if (token) {
    localStorage.setItem(ZHANG_TOKEN_KEY, token);
  }
}

// 读取登录 token
function zhangGetToken() {
  return localStorage.getItem(ZHANG_TOKEN_KEY) || '';
}

// 清除登录 token(退出登录 / token 失效)
function zhangClearToken() {
  localStorage.removeItem(ZHANG_TOKEN_KEY);
}

// 新增搜索关键词: 去重后放到队首, 最多保留 10 条
function zhangAddSearchHistory(kw) {
  var word = String(kw || '').trim();
  if (!word) {
    return;
  }
  var list = zhangGetSearchHistory().filter(function (item) {
    return item !== word;
  });
  list.unshift(word);
  localStorage.setItem(ZHANG_HISTORY_KEY, JSON.stringify(list.slice(0, 10)));
}

// 读取搜索历史(最多 10 条)
function zhangGetSearchHistory() {
  try {
    var list = JSON.parse(localStorage.getItem(ZHANG_HISTORY_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (err) {
    return [];
  }
}

// 清空搜索历史
function zhangClearSearchHistory() {
  localStorage.removeItem(ZHANG_HISTORY_KEY);
}

/* ============================================================
   二、toast 提示(单例复用, fixed 居中淡入淡出)
   ============================================================ */
var zhangToastTimer = null;

function zhangToast(msg, duration) {
  var el = document.getElementById('zhang_toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'zhang_toast';
    el.className = 'zhang_toast';
    document.body.appendChild(el);
  }
  el.textContent = String(msg || '');
  el.classList.add('zhang_toast--show');
  if (zhangToastTimer) {
    clearTimeout(zhangToastTimer);
  }
  zhangToastTimer = setTimeout(function () {
    el.classList.remove('zhang_toast--show');
  }, duration || 2000);
}

/* ============================================================
   三、防抖与节流(搜索输入 / scroll 监听等高频场景)
   ============================================================ */
// 防抖: 停止触发 wait 毫秒后才执行最后一次
function zhangDebounce(fn, wait) {
  var timer = null;
  return function () {
    var args = arguments;
    var ctx = this;
    if (timer) {
      clearTimeout(timer);
    }
    timer = setTimeout(function () {
      fn.apply(ctx, args);
    }, wait || 300);
  };
}

// 节流: wait 毫秒内最多执行一次
function zhangThrottle(fn, wait) {
  var lastTime = 0;
  return function () {
    var now = Date.now();
    if (now - lastTime >= (wait || 300)) {
      lastTime = now;
      fn.apply(this, arguments);
    }
  };
}

/* ============================================================
   四、fetch 统一封装: 自动携带 token, 401 清 token 跳登录页
   ============================================================ */
// 跳转登录页: 当前 URL 含 admin=1 或为后台页面时跳后台登录
function zhangJumpLogin() {
  var isAdmin = window.location.search.indexOf('admin=1') !== -1 ||
    window.location.pathname.indexOf('admin-') !== -1;
  window.location.href = isAdmin ? 'admin-login.html' : 'login.html';
}

// options: { method, data(对象自动 JSON), headers }
// 返回: 后端解析后的 JSON(401/网络异常时 reject, 不返回值)
// API 基地址: 由后端 521 端口静态托管访问时同源直连;
// 经 Live Server(5500 端口)或 file:// 打开时自动指向 http://localhost:521
function zhangApiBase() {
  var isLiveServer = window.location.port === '5500' ||
    window.location.protocol === 'file:';
  return isLiveServer ? 'http://localhost:521' : '';
}

async function zhangHttp(url, options) {
  var opts = options || {};
  var headers = Object.assign({}, opts.headers);
  var token = zhangGetToken();
  if (token) {
    headers['Authorization'] = 'Bearer ' + token;
  }
  if (opts.data !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  var res;
  try {
    res = await fetch(zhangApiBase() + url, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.data !== undefined ? JSON.stringify(opts.data) : undefined
    });
  } catch (err) {
    console.error('[zhang_api_error]', url, err);
    zhangToast('网络请求失败, 请检查后端服务');
    throw err;
  }

  // token 失效或未登录: 清除 token 并跳转登录页(规划 3.4 登录守卫)
  if (res.status === 401) {
    zhangClearToken();
    zhangToast('登录已失效, 请重新登录');
    setTimeout(zhangJumpLogin, 800);
    throw new Error('401 unauthorized');
  }

  var json = null;
  try {
    json = await res.json();
  } catch (err) {
    console.error('[zhang_api_error]', url, err);
    zhangToast('响应数据格式异常');
    throw err;
  }

  // 服务器返回的数据输出到控制台, 便于调试
  console.log('[zhang_api]', url, json);

  if (!res.ok) {
    zhangToast((json && json.msg) || ('请求失败(' + res.status + ')'));
    throw new Error('HTTP ' + res.status);
  }
  return json;
}

/* ============================================================
   五、返回顶部按钮(scroll 节流监听 + 点击回顶)
   ============================================================ */
function zhangInitBackTop() {
  var btn = document.querySelector('.zhang_backtop');
  if (!btn) {
    return;
  }
  // 节流处理 scroll 事件(规划 6.1-4)
  var onScroll = zhangThrottle(function () {
    var scrolled = window.pageYOffset || document.documentElement.scrollTop;
    btn.classList.toggle('zhang_backtop--show', scrolled > 300);
  }, 200);
  window.addEventListener('scroll', onScroll, { passive: true });
  btn.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  onScroll();
}

/* ============================================================
   六、搜索跳转: 输入框回车 / 按钮点击 → search.html?kw=
   ============================================================ */
function zhangBindSearchJump(selector) {
  // 页面可能存在多个搜索框(顶部导航 + 横幅/中栏), 逐个绑定并去重
  var boxes = document.querySelectorAll(selector || '.zhang_search-bar');
  Array.prototype.forEach.call(boxes, function (box) {
    if (!box || box.dataset.zhangSearchBound === '1') {
      return;
    }
    box.dataset.zhangSearchBound = '1';
    var input = box.querySelector('input');
    var btn = box.querySelector('button');

    function jump() {
      var kw = input ? input.value.trim() : '';
      if (!kw) {
        zhangToast('请输入搜索关键词');
        return;
      }
      zhangAddSearchHistory(kw); // 记录搜索历史(规划 6.1-5)
      window.location.href = 'search.html?kw=' + encodeURIComponent(kw);
    }

    if (input) {
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          jump();
        }
      });
    }
    if (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        jump();
      });
    }
  });
}

/* ============================================================
   七、URL 参数读取封装
   ============================================================ */
// zhangQuery('id') → 当前页面 URL 中 ?id= 的值(无则返回 null)
function zhangQuery(param) {
  return new URLSearchParams(window.location.search).get(param);
}

/* ============================================================
   八、时间格式化: 相对时间(刚刚 / x 分钟前 / 当天 / 今年 / 更早)
   ============================================================ */
function zhangParseDate(input) {
  if (input instanceof Date) {
    return isNaN(input.getTime()) ? null : input;
  }
  if (typeof input === 'number') {
    var ts = input < 1e12 ? input * 1000 : input; // 秒级时间戳兼容
    var d = new Date(ts);
    return isNaN(d.getTime()) ? null : d;
  }
  var str = String(input || '').trim();
  if (!str) {
    return null;
  }
  // iOS Safari 不识别 yyyy-mm-dd hh:mm:ss, 统一替换为斜杠
  var d2 = new Date(str.replace(/-/g, '/').replace('T', ' ').split('.')[0]);
  return isNaN(d2.getTime()) ? null : d2;
}

function zhangPad(num) {
  return num < 10 ? '0' + num : '' + num;
}

function zhangFormatTime(input) {
  var date = zhangParseDate(input);
  if (!date) {
    return '';
  }
  var now = new Date();
  var diff = now.getTime() - date.getTime();
  if (diff >= 0 && diff < 60 * 1000) {
    return '刚刚';
  }
  if (diff >= 0 && diff < 60 * 60 * 1000) {
    return Math.floor(diff / 60000) + ' 分钟前';
  }
  var sameDay = date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
  if (sameDay) {
    return zhangPad(date.getHours()) + ':' + zhangPad(date.getMinutes());
  }
  var md = zhangPad(date.getMonth() + 1) + '-' + zhangPad(date.getDate());
  if (date.getFullYear() === now.getFullYear()) {
    return md;
  }
  return date.getFullYear() + '-' + md;
}

/* ============================================================
   九、XSS 转义(渲染用户内容前必须调用)
   ============================================================ */
function zhangEscapeHtml(str) {
  return String(str === undefined || str === null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ============================================================
   十、微博卡片渲染(供信息流/话题/搜索/个人中心/后台复用)
   期望字段: id, nickname, avatar, content, images, topic,
            views, like_count, comment_count, share_count, created_at
   返回 HTML 字符串; 卡片带 data-id, 供页面事件委托跳转详情
   ============================================================ */
// 正文转义后将 #话题# 包成红色胶囊标签
function zhangRenderContent(content) {
  var safe = zhangEscapeHtml(content);
  return safe.replace(/(#[^#\n]{1,30}#)/g, function (_, topic) {
    return '<span class="zhang_topic">' + topic + '</span>';
  });
}

// images 兼容数组或逗号分隔字符串, 最多展示 9 张
function zhangRenderPics(images) {
  var list = Array.isArray(images) ? images : String(images || '').split(',');
  list = list.map(function (s) { return String(s).trim(); }).filter(Boolean).slice(0, 9);
  if (!list.length) {
    return '';
  }
  var html = '<div class="zhang_card__pics">';
  list.forEach(function (src) {
    html += '<img class="zhang_card__pic" src="' + zhangEscapeHtml(src) +
      '" alt="微博配图" loading="lazy">';
  });
  return html + '</div>';
}

// 单张卡片 HTML
function zhangRenderOneCard(item) {
  var weibo = item || {};
  var id = zhangEscapeHtml(weibo.id);
  var avatar = zhangEscapeHtml(weibo.avatar || 'images/avatar1.svg');
  var name = zhangEscapeHtml(weibo.nickname || '微博用户');
  var topic = weibo.topic
    ? '<span class="zhang_topic">#' + zhangEscapeHtml(weibo.topic) + '#</span> '
    : '';
  var views = Number(weibo.views) || 0;
  var likes = Number(weibo.like_count) || 0;
  var comments = Number(weibo.comment_count) || 0;
  var shares = Number(weibo.share_count) || 0;

  return '<article class="zhang_card" data-id="' + id + '">' +
    '<div class="zhang_card__head">' +
    '<img class="zhang_avatar" src="' + avatar + '" alt="' + name + '的头像">' +
    '<div class="zhang_card__meta">' +
    '<span class="zhang_card__name">' + name + '</span>' +
    '<span class="zhang_card__time">' + zhangFormatTime(weibo.created_at) + '</span>' +
    '</div></div>' +
    '<div class="zhang_card__text">' + topic + zhangRenderContent(weibo.content) + '</div>' +
    zhangRenderPics(weibo.images) +
    '<div class="zhang_card__extra">' +
    '<span><i class="ri-eye-line"></i> ' + views + '</span>' +
    '<span><i class="ri-time-line"></i> ' + zhangEscapeHtml(String(weibo.created_at || '')) + '</span>' +
    '</div>' +
    '<div class="zhang_card__actions">' +
    '<span class="zhang_card__action"><i class="ri-share-line"></i>转发 ' + shares + '</span>' +
    '<span class="zhang_card__action"><i class="ri-chat-3-line"></i>评论 ' + comments + '</span>' +
    '<span class="zhang_card__action"><i class="ri-heart-line"></i>赞 ' + likes + '</span>' +
    '</div></article>';
}

// 列表渲染入口: zhangRenderWeiboCard(list) → 拼接后的卡片 HTML 字符串
function zhangRenderWeiboCard(list) {
  if (!Array.isArray(list) || !list.length) {
    return '';
  }
  return list.map(zhangRenderOneCard).join('');
}

/* ============================================================
   十一、粒子 Canvas 驱动(规划 6.2-3, ai_create.html 背景)
   动画3: requestAnimationFrame 逐帧绘制, 粒子漂浮 + 靠近连线
   用法: <canvas class="zhang_particles"></canvas> 后调用
        zhangInitParticles()
   ============================================================ */
function zhangParticlesFit(canvas) {
  var dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
}

// 生成初始粒子数组(数量按屏幕面积自适应, 上限 80)
function zhangParticlesCreate(count) {
  var arr = [];
  for (var i = 0; i < count; i++) {
    arr.push({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      r: 1 + Math.random() * 2.2
    });
  }
  return arr;
}

function zhangInitParticles(maxDist) {
  var canvas = document.querySelector('.zhang_particles');
  if (!canvas) {
    return;
  }
  var ctx = canvas.getContext('2d');
  var dist = maxDist || 120;
  zhangParticlesFit(canvas);
  // 数量随窗口面积变化, 每约 18000px² 一个粒子
  var count = Math.min(80, Math.max(24,
    Math.round(window.innerWidth * window.innerHeight / 18000)));
  var particles = zhangParticlesCreate(count);

  // 窗口自适应: 重置画布尺寸并重建粒子
  window.addEventListener('resize', zhangDebounce(function () {
    zhangParticlesFit(canvas);
    particles = zhangParticlesCreate(count);
  }, 300));

  function step() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles.forEach(function (p) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > window.innerWidth) { p.vx = -p.vx; }
      if (p.y < 0 || p.y > window.innerHeight) { p.vy = -p.vy; }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(230, 22, 45, 0.45)';
      ctx.fill();
    });
    // 距离小于阈值的两两连线, 线透明度随距离衰减
    for (var i = 0; i < particles.length; i++) {
      for (var j = i + 1; j < particles.length; j++) {
        var a = particles[i];
        var b = particles[j];
        var dx = a.x - b.x;
        var dy = a.y - b.y;
        var len = Math.sqrt(dx * dx + dy * dy);
        if (len < dist) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = 'rgba(230, 22, 45, ' + (0.25 * (1 - len / dist)).toFixed(3) + ')';
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
