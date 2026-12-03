/**
 * 文件说明: 话题列表页脚本——URLSearchParams 解析 topic / 话题胶囊筛选 /
 *          卡片列表渲染 / 上一页下一页分页 / 搜索跳转 / 返回顶部
 * 姓名: zhang521（请替换为真实姓名拼音）
 * 学号: zhang521（请替换为真实学号）
 * 时间: 2026-12
 */
'use strict';

/* ============================================================
   一、资源路径归一化(与首页一致: 后端图片路径改写到本地 svg)
   ============================================================ */
function zhang521FixAvatar(src) {
  var match = /avatar(\d+)\.(?:png|jpe?g|svg)$/i.exec(String(src || ''));
  var num = match ? ((parseInt(match[1], 10) - 1) % 12 + 1) : 1;
  return 'images/avatar' + num + '.svg';
}

function zhang521FixPics(src) {
  var rawList = String(src || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  return rawList.map(function (item) {
    var match = /weibo_(\d+)\.(?:png|jpe?g|svg)$/i.exec(item);
    if (!match) {
      return item;
    }
    return 'images/weibo_' + ((parseInt(match[1], 10) - 1) % 8 + 1) + '.svg';
  });
}

function zhang521NormalizeCard(item) {
  var weibo = Object.assign({}, item);
  weibo.avatar = zhang521FixAvatar(weibo.avatar);
  weibo.images = zhang521FixPics(weibo.image);
  return weibo;
}

function zhang521RenderCards(list) {
  return zhang521RenderWeiboCard((list || []).map(zhang521NormalizeCard));
}

// 卡片事件委托: 点击整卡跳详情
function zhang521BindCardJump(container) {
  if (!container) {
    return;
  }
  container.addEventListener('click', function (e) {
    var card = e.target.closest('.zhang521_card');
    if (!card || !card.dataset.id) {
      return;
    }
    window.location.href = 'detail.html?id=' + encodeURIComponent(card.dataset.id);
  });
}

/* ============================================================
   二、列表状态与加载
   ============================================================ */
var zhang521Topic = (zhang521Query('topic') || '').trim();
var zhang521ListState = { page: 1, size: 10, total: 0, pages: 1 };

// 同步话题胶囊选中态与标题文字
function zhang521SyncCapsules() {
  var caps = document.querySelectorAll('#zhang521_capsules .zhang521_capsule');
  caps.forEach(function (btn) {
    btn.classList.toggle('zhang521_capsule--active', (btn.dataset.topic || '') === zhang521Topic);
  });
  var title = document.querySelector('#zhang521_list-title span');
  title.textContent = zhang521Topic ? ('#' + zhang521Topic + '#') : '全部微博';
}

// 更新分页控件: 页码信息与按钮禁用态
function zhang521SyncPager() {
  var state = zhang521ListState;
  document.getElementById('zhang521_page-info').textContent =
    '第 ' + state.page + ' / ' + state.pages + ' 页 · 共 ' + state.total + ' 条';
  document.getElementById('zhang521_page-prev').disabled = state.page <= 1;
  document.getElementById('zhang521_page-next').disabled = state.page >= state.pages;
}

// 按当前话题与页码请求列表并渲染
function zhang521LoadList() {
  var box = document.getElementById('zhang521_list-box');
  var emptyEl = document.getElementById('zhang521_list-empty');
  box.innerHTML = '<div class="zhang521_loading"><i class="ri-loader-4-line"></i><span>加载中…</span></div>';
  emptyEl.classList.add('zhang521_hidden');

  var url = '/api/weibo/list?page=' + zhang521ListState.page + '&size=' + zhang521ListState.size;
  if (zhang521Topic) {
    url += '&topic=' + encodeURIComponent(zhang521Topic);
  }
  zhang521Http(url).then(function (json) {
    if (!json || json.code !== 0) {
      box.innerHTML = '';
      emptyEl.querySelector('p').textContent = (json && json.message) || '加载失败';
      emptyEl.classList.remove('zhang521_hidden');
      zhang521ListState.total = 0;
      zhang521ListState.pages = 1;
      zhang521SyncPager();
      return;
    }
    var data = json.data || {};
    var list = data.list || [];
    zhang521ListState.total = Number(data.total) || 0;
    zhang521ListState.pages = Math.max(1, Math.ceil(zhang521ListState.total / zhang521ListState.size));
    box.innerHTML = zhang521RenderCards(list);
    if (!list.length) {
      emptyEl.querySelector('p').textContent = '该话题下还没有微博';
      emptyEl.classList.remove('zhang521_hidden');
    }
    zhang521SyncPager();
  }).catch(function () {
    // 网络异常已由公共层 toast 提示
    box.innerHTML = '';
  });
}

// 切换到指定页码: 重新请求并平滑回到列表顶部
function zhang521GoPage(page) {
  if (page < 1 || page > zhang521ListState.pages) {
    return;
  }
  zhang521ListState.page = page;
  zhang521LoadList();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ============================================================
   三、事件绑定
   ============================================================ */
// 话题胶囊事件委托: 点击切换筛选并重置到第一页
function zhang521BindCapsules() {
  var wrap = document.getElementById('zhang521_capsules');
  wrap.addEventListener('click', function (e) {
    var btn = e.target.closest('.zhang521_capsule');
    if (!btn) {
      return;
    }
    zhang521Topic = btn.dataset.topic || '';
    zhang521ListState.page = 1;
    zhang521SyncCapsules();
    // 同步地址栏参数, 便于刷新后保持筛选状态(个别环境不支持时静默降级)
    try {
      var newUrl = 'list.html' + (zhang521Topic ? ('?topic=' + encodeURIComponent(zhang521Topic)) : '');
      window.history.replaceState(null, '', newUrl);
    } catch (err) {
      // 忽略地址栏更新失败, 不影响列表切换
    }
    zhang521LoadList();
  });
}

// 上一页 / 下一页按钮
function zhang521BindPager() {
  document.getElementById('zhang521_page-prev').addEventListener('click', function () {
    zhang521GoPage(zhang521ListState.page - 1);
  });
  document.getElementById('zhang521_page-next').addEventListener('click', function () {
    zhang521GoPage(zhang521ListState.page + 1);
  });
}

/* ============================================================
   四、页面初始化
   ============================================================ */
(function zhang521InitList() {
  // URL 无 topic 参数时保持空字符串(全部微博), 有则同步胶囊选中态
  zhang521SyncCapsules();
  zhang521BindSearchJump('.zhang521_search-bar');   // 搜索跳转(JS 效果6)
  zhang521BindCapsules();
  zhang521BindPager();
  zhang521BindCardJump(document.getElementById('zhang521_list-box'));
  zhang521InitBackTop();                            // 返回顶部(JS 效果4)
  zhang521LoadList();
})();
