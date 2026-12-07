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
  return 'images/real/avatar' + num + '.jpg';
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
    '<img class="zhang_header__user-avatar" src="' + zhangEscapeHtml(avatar || 'images/real/avatar1.jpg') +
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
  // 登录态切换后补回顶栏扩展按钮, 并同步第五个导航项头像
  var navAvatar = document.querySelector('.zhang_tabbar__avatar');
  if (navAvatar) {
    navAvatar.src = avatar || 'images/real/avatar1.jpg';
  }
  zhangPcInjectHeaderExtras();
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

  var zhangScroller = document.querySelector('.zhang_app .zhang_pc-main-col');
  // 右栏改为流式布局后中间列不再内部滚动, 此时监听整页滚动
  if (zhangScroller && zhangScroller.scrollHeight <= zhangScroller.clientHeight + 4) {
    zhangScroller = null;
  }

  var onScroll = zhangThrottle(function () {
    var scrolled = zhangScroller
      ? zhangScroller.scrollTop
      : (window.pageYOffset || document.documentElement.scrollTop);
    btn.classList.toggle('is-show', scrolled > 400);
  }, 150);
  window.addEventListener('scroll', onScroll, { passive: true });
  if (zhangScroller) {
    // 三栏 App 布局下，页面整体不滚动，监听中间列内部滚动
    zhangScroller.addEventListener('scroll', onScroll, { passive: true });
  }
  btn.addEventListener('click', function () {
    if (zhangScroller) {
      zhangScroller.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  onScroll();
}

/* ============================================================
   七、右栏粘性边界: 右栏随页面滚动, 最后一张卡片完整展示后
   固定在视口内, 不再继续上移(负 top 让右栏底部贴住视口底部)
   ============================================================ */
function zhangPcSyncAsideSticky() {
  var aside = document.querySelector('.zhang_app .zhang_pc-aside');
  if (!aside) {
    return;
  }
  if (window.getComputedStyle(aside).display === 'none') {
    aside.style.top = '';
    return;
  }
  // 内容高度不足一屏时从顶栏下方 84px 开始固定, 超出时允许负偏移
  var top = Math.min(84, window.innerHeight - aside.offsetHeight - 16);
  aside.style.top = top + 'px';
}

function zhangPcInitAsideSticky() {
  var aside = document.querySelector('.zhang_app .zhang_pc-aside');
  if (!aside) {
    return;
  }
  zhangPcSyncAsideSticky();
  window.addEventListener('resize', zhangPcSyncAsideSticky);
  // 右栏内容变化(登录态切换 / 换一换)时重新计算边界
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(zhangPcSyncAsideSticky).observe(aside);
  }
}

/* ============================================================
   八、顶栏扩展: 游戏 / 设置下拉菜单 / 第五个导航项真实头像
   ============================================================ */
var zhangHeaderMenuBound = false;

// 设置下拉菜单(对照微博网页版: 账号设置 ~ 退出)
function zhangPcSettingsMenuHtml() {
  var items = [
    { text: '账号设置', href: 'profile.html' },
    { text: 'V认证', href: 'profile.html' },
    { text: '会员中心', href: 'profile.html' },
    { text: '账号安全', href: 'profile.html' },
    { text: '隐私设置', href: 'profile.html' },
    { text: '消息设置', href: 'message.html' },
    { text: '屏蔽设置', href: 'profile.html' },
    { text: '使用偏好', href: 'profile.html' },
    { text: '意见反馈', href: 'about.html' },
    { text: '帮助中心', href: 'about.html' }
  ];
  var links = items.map(function (item) {
    return '<a role="menuitem" href="' + item.href + '">' + item.text + '</a>';
  }).join('');
  return '<button type="button" class="zhang_header__iconbtn zhang_header__game" title="游戏中心" aria-label="游戏中心">' +
    '<i class="ri-gamepad-line"></i></button>' +
    '<div class="zhang_header__settings">' +
    '<button type="button" class="zhang_header__iconbtn zhang_header__settings-btn" title="设置" aria-label="设置" aria-haspopup="true" aria-expanded="false">' +
    '<i class="ri-settings-3-line"></i></button>' +
    '<div class="zhang_header__dropdown" role="menu">' +
    links +
    '<div class="zhang_header__dropdown-divider"></div>' +
    '<button type="button" role="menuitem" class="zhang_header__dropdown-logout" data-header-menu-logout>退出</button>' +
    '</div></div>';
}

function zhangPcCloseSettingsMenu() {
  document.querySelectorAll('.zhang_header__settings.is-open').forEach(function (wrap) {
    wrap.classList.remove('is-open');
    var btn = wrap.querySelector('.zhang_header__settings-btn');
    if (btn) {
      btn.setAttribute('aria-expanded', 'false');
    }
  });
}

// 向登录/注册区注入扩展按钮; 已注入时跳过, 可重复调用(登录态切换后)
function zhangPcInjectHeaderExtras() {
  var auth = document.getElementById('zhang_header-auth');
  if (!auth) {
    return;
  }
  var theme = auth.querySelector('.zhang_header__theme');
  if (theme && !auth.querySelector('.zhang_header__settings')) {
    theme.insertAdjacentHTML('beforebegin', zhangPcSettingsMenuHtml());
  }

  var settings = auth.querySelector('.zhang_header__settings');
  if (settings && !settings.dataset.bound) {
    settings.dataset.bound = '1';
    settings.querySelector('.zhang_header__settings-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      var open = settings.classList.toggle('is-open');
      this.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    settings.querySelector('[data-header-menu-logout]').addEventListener('click', function () {
      zhangClearToken();
      window.location.href = 'login.html';
    });
  }

  var game = auth.querySelector('.zhang_header__game');
  if (game && !game.dataset.bound) {
    game.dataset.bound = '1';
    game.addEventListener('click', function () {
      zhangToast('游戏中心建设中, 敬请期待');
    });
  }

  if (!zhangHeaderMenuBound) {
    zhangHeaderMenuBound = true;
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.zhang_header__settings')) {
        zhangPcCloseSettingsMenu();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        zhangPcCloseSettingsMenu();
      }
    });
  }
}

// 第五个导航项: 默认人形图标替换为真实人物头像(圆形裁剪)
function zhangPcInitNavAvatar() {
  var item = document.querySelector('.zhang_tabbar__item[href="profile.html"]');
  if (!item || item.querySelector('.zhang_tabbar__avatar')) {
    return;
  }
  var icon = item.querySelector('i');
  if (!icon) {
    return;
  }
  item.classList.add('zhang_tabbar__item--avatar');
  icon.outerHTML = '<img class="zhang_tabbar__avatar" src="images/real/avatar1.jpg" alt="我的头像">';
}

/* ============================================================
   九、页面初始化
   ============================================================ */
(function zhangPcInit() {
  zhangPcInitNavAvatar();
  zhangPcInjectHeaderExtras();
  zhangPcInitHeaderAuth();
  zhangPcInitPromo();
  zhangPcRenderHotList();
  zhangPcBindHotTabs();
  zhangPcBindHotRefresh();
  zhangPcBindFeedTabs();
  zhangBindBackTop();
  zhangPcInitAsideSticky();
  // 统一为所有搜索框绑定回车/按钮跳转(已绑定过的由公共层去重)
  zhangBindSearchJump('.zhang_search-bar');
})();

/* ============================================================
   三、左侧分组展开收起 + 右栏「你可能感兴趣的人」换一换
   ============================================================ */
(function () {
  // 左侧「展开 / 收起」：默认展示 7 条分组，展开后显示全部
  var zhangSideMore = document.getElementById('zhang_side_more');
  var zhangSideGroups = document.getElementById('zhang_side_groups');
  if (zhangSideMore && zhangSideGroups) {
    zhangSideMore.addEventListener('click', function () {
      var zhangOpen = zhangSideGroups.classList.toggle('is-open');
      zhangSideMore.classList.toggle('is-open', zhangOpen);
      zhangSideMore.setAttribute('aria-expanded', zhangOpen ? 'true' : 'false');
      zhangSideMore.innerHTML = (zhangOpen ? '收起' : '展开') +
        ' <i class="ri-arrow-' + (zhangOpen ? 'up' : 'down') + '-s-line"></i>';
    });
  }

  // 右栏推荐用户：6 位真实用户，每次「换一换」轮换 3 位
  var zhangRecoUsers = [
    { id: 2, name: '旅游笔记', desc: '分享旅途中的风景与攻略', avatar: 'images/real/avatar2.jpg' },
    { id: 3, name: '美食侦探小王', desc: '城市里的隐藏美食地图', avatar: 'images/real/avatar3.jpg' },
    { id: 7, name: '咖啡因依赖', desc: '每天一杯手冲的日常', avatar: 'images/real/avatar7.jpg' },
    { id: 11, name: '追剧少女', desc: '新剧开播第一时间追', avatar: 'images/real/avatar11.jpg' },
    { id: 12, name: '城野漫步', desc: '周末自驾与露营记录', avatar: 'images/real/avatar12.jpg' },
    { id: 13, name: '管理员', desc: '官方账号，发布站点公告', avatar: 'images/real/avatar_admin.jpg' }
  ];
  var zhangRecoList = document.getElementById('zhang_reco_list');
  var zhangRecoRefresh = document.getElementById('zhang_reco_refresh');
  var zhangRecoStart = 0;

  function zhangRenderReco() {
    if (!zhangRecoList) {
      return;
    }
    var zhangHtml = '';
    for (var zhangI = 0; zhangI < 3; zhangI++) {
      var zhangUser = zhangRecoUsers[(zhangRecoStart + zhangI) % zhangRecoUsers.length];
      zhangHtml +=
        '<li class="zhang_pc-reco__item">' +
          '<img class="zhang_pc-reco__avatar" src="' + zhangUser.avatar + '" alt="' + zhangUser.name + '的头像">' +
          '<div class="zhang_pc-reco__meta">' +
            '<p class="zhang_pc-reco__name">' + zhangUser.name + '</p>' +
            '<p class="zhang_pc-reco__desc">' + zhangUser.desc + '</p>' +
          '</div>' +
          '<a class="zhang_pc-reco__follow" href="list.html?user_id=' + zhangUser.id + '">关注</a>' +
        '</li>';
    }
    zhangRecoList.innerHTML = zhangHtml;
  }

  if (zhangRecoRefresh) {
    zhangRecoRefresh.addEventListener('click', function () {
      zhangRecoStart = (zhangRecoStart + 3) % zhangRecoUsers.length;
      zhangRenderReco();
    });
  }
  zhangRenderReco();
})();
