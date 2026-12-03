/**
 * 文件说明: 微博移动端全站公共脚本
 *          包含: fetch 统一封装(自动携带 token/401 守卫) / 本地存储工具 /
 *          搜索历史 / toast / 防抖节流 / 返回顶部 / 搜索跳转 /
 *          时间格式化 / 微博卡片渲染 / URL 参数 / XSS 转义 / 粒子 Canvas 驱动
 *          依赖: fonts/remixicon.css(图标) + css/zhang521_main.css(样式)
 * 姓名: zhang521（请替换为真实姓名拼音）
 * 学号: zhang521（请替换为真实学号）
 * 时间: 2026-12
 */
'use strict';

/* ============================================================
   一、本地存储工具(token 与搜索历史)
   ============================================================ */
var ZHANG521_TOKEN_KEY = 'zhang521_token';
var ZHANG521_HISTORY_KEY = 'zhang521_search_history';

// 保存登录 token
function zhang521SetToken(token) {
  if (token) {
    localStorage.setItem(ZHANG521_TOKEN_KEY, token);
  }
}

// 读取登录 token
function zhang521GetToken() {
  return localStorage.getItem(ZHANG521_TOKEN_KEY) || '';
}

// 清除登录 token(退出登录 / token 失效)
function zhang521ClearToken() {
  localStorage.removeItem(ZHANG521_TOKEN_KEY);
}

// 新增搜索关键词: 去重后放到队首, 最多保留 10 条
function zhang521AddSearchHistory(kw) {
  var word = String(kw || '').trim();
  if (!word) {
    return;
  }
  var list = zhang521GetSearchHistory().filter(function (item) {
    return item !== word;
  });
  list.unshift(word);
  localStorage.setItem(ZHANG521_HISTORY_KEY, JSON.stringify(list.slice(0, 10)));
}

// 读取搜索历史(最多 10 条)
function zhang521GetSearchHistory() {
  try {
    var list = JSON.parse(localStorage.getItem(ZHANG521_HISTORY_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (err) {
    return [];
  }
}

// 清空搜索历史
function zhang521ClearSearchHistory() {
  localStorage.removeItem(ZHANG521_HISTORY_KEY);
}

/* ============================================================
   二、toast 提示(单例复用, fixed 居中淡入淡出)
   ============================================================ */
var zhang521ToastTimer = null;

function zhang521Toast(msg, duration) {
  var el = document.getElementById('zhang521_toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'zhang521_toast';
    el.className = 'zhang521_toast';
    document.body.appendChild(el);
  }
  el.textContent = String(msg || '');
  el.classList.add('zhang521_toast--show');
  if (zhang521ToastTimer) {
    clearTimeout(zhang521ToastTimer);
  }
  zhang521ToastTimer = setTimeout(function () {
    el.classList.remove('zhang521_toast--show');
  }, duration || 2000);
}

/* ============================================================
   三、防抖与节流(搜索输入 / scroll 监听等高频场景)
   ============================================================ */
// 防抖: 停止触发 wait 毫秒后才执行最后一次
function zhang521Debounce(fn, wait) {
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
function zhang521Throttle(fn, wait) {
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
function zhang521JumpLogin() {
  var isAdmin = window.location.search.indexOf('admin=1') !== -1 ||
    window.location.pathname.indexOf('admin-') !== -1;
  window.location.href = isAdmin ? 'admin-login.html' : 'login.html';
}

// options: { method, data(对象自动 JSON), headers }
// 返回: 后端解析后的 JSON(401/网络异常时 reject, 不返回值)
// API 基地址: 由后端 3000 端口静态托管访问时同源直连;
// 经 Live Server(5500 端口)或 file:// 打开时自动指向 http://localhost:3000
function zhang521ApiBase() {
  var isLiveServer = window.location.port === '5500' ||
    window.location.protocol === 'file:';
  return isLiveServer ? 'http://localhost:3000' : '';
}

async function zhang521Http(url, options) {
  var opts = options || {};
  var headers = Object.assign({}, opts.headers);
  var token = zhang521GetToken();
  if (token) {
    headers['Authorization'] = 'Bearer ' + token;
  }
  if (opts.data !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  var res;
  try {
    res = await fetch(zhang521ApiBase() + url, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.data !== undefined ? JSON.stringify(opts.data) : undefined
    });
  } catch (err) {
    zhang521Toast('网络请求失败, 请检查后端服务');
    throw err;
  }

  // token 失效或未登录: 清除 token 并跳转登录页(规划 3.4 登录守卫)
  if (res.status === 401) {
    zhang521ClearToken();
    zhang521Toast('登录已失效, 请重新登录');
    setTimeout(zhang521JumpLogin, 800);
    throw new Error('401 unauthorized');
  }

  var json = null;
  try {
    json = await res.json();
  } catch (err) {
    zhang521Toast('响应数据格式异常');
    throw err;
  }

  if (!res.ok) {
    zhang521Toast((json && json.message) || ('请求失败(' + res.status + ')'));
    throw new Error('HTTP ' + res.status);
  }
  return json;
}

/* ============================================================
   五、返回顶部按钮(scroll 节流监听 + 点击回顶)
   ============================================================ */
function zhang521InitBackTop() {
  var btn = document.querySelector('.zhang521_backtop');
  if (!btn) {
    return;
  }
  // 节流处理 scroll 事件(规划 6.1-4)
  var onScroll = zhang521Throttle(function () {
    var scrolled = window.pageYOffset || document.documentElement.scrollTop;
    btn.classList.toggle('zhang521_backtop--show', scrolled > 300);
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
function zhang521BindSearchJump(selector) {
  var box = document.querySelector(selector || '.zhang521_search-bar');
  if (!box) {
    return;
  }
  var input = box.querySelector('input');
  var btn = box.querySelector('button');

  function jump() {
    var kw = input ? input.value.trim() : '';
    if (!kw) {
      zhang521Toast('请输入搜索关键词');
      return;
    }
    zhang521AddSearchHistory(kw); // 记录搜索历史(规划 6.1-5)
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
}

/* ============================================================
   七、URL 参数读取封装
   ============================================================ */
// zhang521Query('id') → 当前页面 URL 中 ?id= 的值(无则返回 null)
function zhang521Query(param) {
  return new URLSearchParams(window.location.search).get(param);
}

/* ============================================================
   八、时间格式化: 相对时间(刚刚 / x 分钟前 / 当天 / 今年 / 更早)
   ============================================================ */
function zhang521ParseDate(input) {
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

function zhang521Pad(num) {
  return num < 10 ? '0' + num : '' + num;
}

function zhang521FormatTime(input) {
  var date = zhang521ParseDate(input);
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
    return zhang521Pad(date.getHours()) + ':' + zhang521Pad(date.getMinutes());
  }
  var md = zhang521Pad(date.getMonth() + 1) + '-' + zhang521Pad(date.getDate());
  if (date.getFullYear() === now.getFullYear()) {
    return md;
  }
  return date.getFullYear() + '-' + md;
}

/* ============================================================
   九、XSS 转义(渲染用户内容前必须调用)
   ============================================================ */
function zhang521EscapeHtml(str) {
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
function zhang521RenderContent(content) {
  var safe = zhang521EscapeHtml(content);
  return safe.replace(/(#[^#\n]{1,30}#)/g, function (_, topic) {
    return '<span class="zhang521_topic">' + topic + '</span>';
  });
}

// images 兼容数组或逗号分隔字符串, 最多展示 9 张
function zhang521RenderPics(images) {
  var list = Array.isArray(images) ? images : String(images || '').split(',');
  list = list.map(function (s) { return String(s).trim(); }).filter(Boolean).slice(0, 9);
  if (!list.length) {
    return '';
  }
  var html = '<div class="zhang521_card__pics">';
  list.forEach(function (src) {
    html += '<img class="zhang521_card__pic" src="' + zhang521EscapeHtml(src) +
      '" alt="微博配图" loading="lazy">';
  });
  return html + '</div>';
}

// 单张卡片 HTML
function zhang521RenderOneCard(item) {
  var weibo = item || {};
  var id = zhang521EscapeHtml(weibo.id);
  var avatar = zhang521EscapeHtml(weibo.avatar || 'images/avatar1.svg');
  var name = zhang521EscapeHtml(weibo.nickname || '微博用户');
  var topic = weibo.topic
    ? '<span class="zhang521_topic">#' + zhang521EscapeHtml(weibo.topic) + '#</span> '
    : '';
  var views = Number(weibo.views) || 0;
  var likes = Number(weibo.like_count) || 0;
  var comments = Number(weibo.comment_count) || 0;
  var shares = Number(weibo.share_count) || 0;

  return '<article class="zhang521_card" data-id="' + id + '">' +
    '<div class="zhang521_card__head">' +
    '<img class="zhang521_avatar" src="' + avatar + '" alt="' + name + '的头像">' +
    '<div class="zhang521_card__meta">' +
    '<span class="zhang521_card__name">' + name + '</span>' +
    '<span class="zhang521_card__time">' + zhang521FormatTime(weibo.created_at) + '</span>' +
    '</div></div>' +
    '<div class="zhang521_card__text">' + topic + zhang521RenderContent(weibo.content) + '</div>' +
    zhang521RenderPics(weibo.images) +
    '<div class="zhang521_card__extra">' +
    '<span><i class="ri-eye-line"></i> ' + views + '</span>' +
    '<span><i class="ri-time-line"></i> ' + zhang521EscapeHtml(String(weibo.created_at || '')) + '</span>' +
    '</div>' +
    '<div class="zhang521_card__actions">' +
    '<span class="zhang521_card__action"><i class="ri-share-line"></i>转发 ' + shares + '</span>' +
    '<span class="zhang521_card__action"><i class="ri-chat-3-line"></i>评论 ' + comments + '</span>' +
    '<span class="zhang521_card__action"><i class="ri-heart-line"></i>赞 ' + likes + '</span>' +
    '</div></article>';
}

// 列表渲染入口: zhang521RenderWeiboCard(list) → 拼接后的卡片 HTML 字符串
function zhang521RenderWeiboCard(list) {
  if (!Array.isArray(list) || !list.length) {
    return '';
  }
  return list.map(zhang521RenderOneCard).join('');
}

/* ============================================================
   十一、粒子 Canvas 驱动(规划 6.2-3, ai_create.html 背景)
   动画3: requestAnimationFrame 逐帧绘制, 粒子漂浮 + 靠近连线
   用法: <canvas class="zhang521_particles"></canvas> 后调用
        zhang521InitParticles()
   ============================================================ */
function zhang521ParticlesFit(canvas) {
  var dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
}

// 生成初始粒子数组(数量按屏幕面积自适应, 上限 80)
function zhang521ParticlesCreate(count) {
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

function zhang521InitParticles(maxDist) {
  var canvas = document.querySelector('.zhang521_particles');
  if (!canvas) {
    return;
  }
  var ctx = canvas.getContext('2d');
  var dist = maxDist || 120;
  zhang521ParticlesFit(canvas);
  // 数量随窗口面积变化, 每约 18000px² 一个粒子
  var count = Math.min(80, Math.max(24,
    Math.round(window.innerWidth * window.innerHeight / 18000)));
  var particles = zhang521ParticlesCreate(count);

  // 窗口自适应: 重置画布尺寸并重建粒子
  window.addEventListener('resize', zhang521Debounce(function () {
    zhang521ParticlesFit(canvas);
    particles = zhang521ParticlesCreate(count);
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
