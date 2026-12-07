/**
 * 文件说明: 微博网页版(PC)公共脚本——顶部导航登录态渲染 / 搜索框跳转绑定 /
 *          右栏登录推广卡 / 微博热搜榜(刷新 + 我的·热搜 Tab) / 首页 Tab 条 /
 *          TOP 回到顶部按钮
 *          依赖: js/zhang_common.js(zhangGetToken / zhangEscapeHtml 等工具)
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、头像路径归一化(与各页脚本保持一致)
   ============================================================ */
function zhangPcHeaderAvatar(src) {
  var raw = String(src || '');
  if (raw.indexOf('/images/real/') !== -1) {
    return raw;
  }
  var match = /avatar(\d+)\.(?:png|jpe?g|svg)$/i.exec(raw);
  var num = match ? ((parseInt(match[1], 10) - 1) % 12 + 1) : 1;
  return 'images/avatar' + num + '.svg';
}

/* ============================================================
   二、顶部导航右侧: 主题 / 发布 / 无障碍(登录态切换时一并保留)
   ============================================================ */
function zhangPcHeaderActions() {
  return '<button type="button" class="zhang_header__theme" title="切换主题" aria-label="切换主题">' +
    '<i class="ri-sun-line"></i></button>' +
    '<a class="zhang_header__publish" href="ai_create.html" title="发布微博" aria-label="发布微博">' +
    '<i class="ri-edit-box-line"></i></a>' +
    '<a class="zhang_header__a11y" href="about.html">无障碍</a>';
}

function zhangPcRenderAuthUser(name, avatar) {
  var box = document.getElementById('zhang_header-auth');
  if (!box) {
    return;
  }
  box.innerHTML =
    '<a class="zhang_header__user" href="profile.html" aria-label="个人中心">' +
    '<img class="zhang_header__user-avatar" src="' + zhangEscapeHtml(avatar || 'images/avatar1.svg') +
    '" alt="我的头像">' +
    '<span class="zhang_header__user-name">' + zhangEscapeHtml(name || '我的') + '</span>' +
    '</a>' +
    '<a class="zhang_header__logout" href="javascript:;" data-header-logout>退出</a>' +
    zhangPcHeaderActions();
  var logout = box.querySelector('[data-header-logout]');
  if (logout) {
    logout.addEventListener('click', function () {
      zhangClearToken();
      window.location.href = 'login.html';
    });
  }
}

function zhangPcInitHeaderAuth() {
  if (!document.getElementById('zhang_header-auth') || !zhangGetToken()) {
    return;
  }
  fetch(zhangApiBase() + '/api/user/profile', {
    headers: { Authorization: 'Bearer ' + zhangGetToken() }
  }).then(function (res) {
    return res.ok ? res.json() : null;
  }).then(function (json) {
    if (!json || json.code !== 0) {
      return;
    }
    var data = json.data || {};
    zhangPcRenderAuthUser(data.nickname, zhangPcHeaderAvatar(data.avatar));
  }).catch(function () {
    // 网络异常时保留登录/注册入口, 不影响页面其它功能
  });
}

/* ============================================================
   三、右栏登录推广卡: 未登录展示, 已登录隐藏(读取原有 zhang_token)
   ============================================================ */
function zhangPcInitPromo() {
  var promo = document.getElementById('zhang_pc-promo');
  if (promo && zhangGetToken()) {
    promo.hidden = true;
  }
}

/* ============================================================
   四、右栏微博热搜榜(10 条, 前三名橙红序号, 第 7 条「新」角标)
   ============================================================ */
var ZHANG_PC_HOT_LIST = [
  { name: '微博之夜阵容官宣', num: '342万', kw: '微博之夜' },
  { name: '跨年晚会节目单', num: '298万', kw: '跨年晚会' },
  { name: '考研倒计时冲刺', num: '256万', kw: '考研' },
  { name: '新款折叠屏上手体验', num: '213万', kw: '折叠屏' },
  { name: '冬日旅行目的地推荐', num: '187万', kw: '旅行' },
  { name: '初冬银杏最佳观赏地', num: '164万', kw: '银杏' },
  { name: '巷子里的宝藏小店', num: '132万', kw: '美食' },
  { name: '年度科幻片二刷细节', num: '109万', kw: '电影' },
  { name: '滨海路骑行路线分享', num: '86万', kw: '骑行' },
  { name: '考研数学答题技巧', num: '72万', kw: '考研数学' }
];

function zhangPcRenderHotList() {
  var box = document.querySelector('[data-hot-list]');
  if (!box) {
    return;
  }
  box.innerHTML = ZHANG_PC_HOT_LIST.map(function (item, index) {
    var rank = index + 1;
    var rankClass = rank <= 3 ? ' zhang_pc-hot__rank--' + rank : '';
    var badge = rank === 7 ? '<span class="zhang_pc-hot__new">新</span>' : '';
    return '<li class="zhang_pc-hot__item"><a href="search.html?kw=' +
      encodeURIComponent(item.kw) + '" title="热度 ' + item.num + '">' +
      '<span class="zhang_pc-hot__rank' + rankClass + '">' + rank + '</span>' +
      '<span class="zhang_pc-hot__name">' + zhangEscapeHtml(item.name) + '</span>' +
      badge + '</a></li>';
  }).join('');
}

// 分段 Tab「我的 | 热搜」: 仅切换 active 样式
function zhangPcBindHotTabs() {
  var wrap = document.querySelector('.zhang_pc-hot__tabs');
  if (!wrap) {
    return;
  }
  wrap.addEventListener('click', function (e) {
    var tab = e.target.closest('.zhang_pc-hot__tab');
    if (!tab) {
      return;
    }
    Array.prototype.forEach.call(wrap.querySelectorAll('.zhang_pc-hot__tab'), function (btn) {
      var active = btn === tab;
      btn.classList.toggle('zhang_pc-hot__tab--active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  });
}

// 刷新按钮: 无网络请求, 仅重新渲染榜单
function zhangPcBindHotRefresh() {
  var btn = document.querySelector('.zhang_pc-hot__refresh');
  if (!btn) {
    return;
  }
  btn.addEventListener('click', function () {
    zhangPcRenderHotList();
  });
}

/* ============================================================
   五、首页中栏 Tab 条: 点击切换高亮(仅视觉交互)
   ============================================================ */
function zhangPcBindFeedTabs() {
  var wrap = document.querySelector('.zhang_pc-tabs');
  if (!wrap) {
    return;
  }
  wrap.addEventListener('click', function (e) {
    var tab = e.target.closest('.zhang_pc-tab');
    if (!tab) {
      return;
    }
    wrap.querySelectorAll('.zhang_pc-tab').forEach(function (btn) {
      btn.classList.toggle('zhang_pc-tab--active', btn === tab);
    });
  });
}

/* ============================================================
   六、TOP 回到顶部按钮: 滚动超过 400px 显示, 点击平滑回顶
   ============================================================ */
function zhangBindBackTop() {
  var btn = document.querySelector('.zhang_backtop');
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'zhang_backtop';
    btn.setAttribute('aria-label', '返回顶部');
    (document.querySelector('.zhang_app') || document.body).appendChild(btn);
  }
  btn.innerHTML = '<i class="ri-arrow-up-line" aria-hidden="true"></i><span>TOP</span>';

  var onScroll = zhangThrottle(function () {
    var scrolled = window.pageYOffset || document.documentElement.scrollTop;
    btn.classList.toggle('is-show', scrolled > 400);
  }, 150);
  window.addEventListener('scroll', onScroll, { passive: true });
  btn.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  onScroll();
}

/* ============================================================
   七、页面初始化
   ============================================================ */
(function zhangPcInit() {
  zhangPcInitHeaderAuth();
  zhangPcInitPromo();
  zhangPcRenderHotList();
  zhangPcBindHotTabs();
  zhangPcBindHotRefresh();
  zhangPcBindFeedTabs();
  zhangBindBackTop();
  // 统一为所有搜索框绑定回车/按钮跳转(已绑定过的由公共层去重)
  zhangBindSearchJump('.zhang_search-bar');
})();
