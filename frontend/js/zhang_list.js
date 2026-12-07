/**
 * 文件说明: 话题列表页脚本——URLSearchParams 解析 topic / 话题胶囊筛选 /
 *          卡片列表渲染 / 上一页下一页分页 / 搜索跳转 / 返回顶部
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、资源路径归一化(与首页一致: 后端图片路径改写到本地 svg)
   ============================================================ */
function zhangFixAvatar(src) {
  var raw = String(src || '');
  if (raw.indexOf('/images/real/') !== -1) {
    return raw;
  }
  var match = /avatar(\d+)\.(?:png|jpe?g|svg)$/i.exec(raw);
  var num = match ? ((parseInt(match[1], 10) - 1) % 12 + 1) : 1;
  return 'images/avatar' + num + '.svg';
}

function zhangFixPics(src) {
  var rawList = String(src || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  return rawList.map(function (item) {
    if (item.indexOf('/images/real/') !== -1) {
      return item;
    }
    var match = /weibo_(\d+)\.(?:png|jpe?g|svg)$/i.exec(item);
    if (!match) {
      return item;
    }
    return 'images/weibo_' + ((parseInt(match[1], 10) - 1) % 8 + 1) + '.svg';
  });
}

function zhangNormalizeCard(item) {
  var weibo = Object.assign({}, item);
  weibo.avatar = zhangFixAvatar(weibo.avatar);
  weibo.images = zhangFixPics(weibo.image);
  return weibo;
}

function zhangRenderCards(list) {
  return zhangRenderWeiboCard((list || []).map(zhangNormalizeCard));
}

// 卡片事件委托: 点击整卡跳详情
function zhangBindCardJump(container) {
  if (!container) {
    return;
  }
  container.addEventListener('click', function (e) {
    var card = e.target.closest('.zhang_card');
    if (!card || !card.dataset.id) {
      return;
    }
    window.location.href = 'detail.html?id=' + encodeURIComponent(card.dataset.id);
  });
}

/* ============================================================
   二、列表状态与加载
   ============================================================ */
var zhangTopic = (zhangQuery('topic') || '').trim();
var zhangUserId = (zhangQuery('user_id') || '').trim();
var zhangListState = { page: 1, size: 10, total: 0, pages: 1 };

// 同步话题胶囊选中态与标题文字
function zhangSyncCapsules() {
  var caps = document.querySelectorAll('#zhang_capsules .zhang_capsule');
  caps.forEach(function (btn) {
    btn.classList.toggle('zhang_capsule--active', (btn.dataset.topic || '') === zhangTopic);
  });
  var title = document.querySelector('#zhang_list-title span');
  if (zhangUserId) {
    title.textContent = 'TA的微博';
  } else {
    title.textContent = zhangTopic ? ('#' + zhangTopic + '#') : '全部微博';
  }
}

// 更新分页控件: 页码信息与按钮禁用态
function zhangSyncPager() {
  var state = zhangListState;
  document.getElementById('zhang_page-info').textContent =
    '第 ' + state.page + ' / ' + state.pages + ' 页 · 共 ' + state.total + ' 条';
  document.getElementById('zhang_page-prev').disabled = state.page <= 1;
  document.getElementById('zhang_page-next').disabled = state.page >= state.pages;
}

// 按当前话题与页码请求列表并渲染
function zhangLoadList() {
  var box = document.getElementById('zhang_list-box');
  var emptyEl = document.getElementById('zhang_list-empty');
  box.innerHTML = '<div class="zhang_loading"><i class="ri-loader-4-line"></i><span>加载中…</span></div>';
  emptyEl.classList.add('zhang_hidden');

  var url = '/api/weibo/list?page=' + zhangListState.page + '&size=' + zhangListState.size;
  if (zhangTopic) {
    url += '&topic=' + encodeURIComponent(zhangTopic);
  }
  if (zhangUserId) {
    url += '&user_id=' + encodeURIComponent(zhangUserId);
  }
  zhangHttp(url).then(function (json) {
    if (!json || json.code !== 0) {
      box.innerHTML = '';
      emptyEl.querySelector('p').textContent = (json && json.msg) || '加载失败';
      emptyEl.classList.remove('zhang_hidden');
      zhangListState.total = 0;
      zhangListState.pages = 1;
      zhangSyncPager();
      return;
    }
    var data = json.data || {};
    var list = data.list || [];
    zhangListState.total = Number(data.total) || 0;
    zhangListState.pages = Math.max(1, Math.ceil(zhangListState.total / zhangListState.size));
    box.innerHTML = zhangRenderCards(list);
    if (!list.length) {
      emptyEl.querySelector('p').textContent = '该话题下还没有微博';
      emptyEl.classList.remove('zhang_hidden');
    }
    zhangSyncPager();
  }).catch(function () {
    // 网络异常已由公共层 toast 提示
    box.innerHTML = '';
  });
}

// 切换到指定页码: 重新请求并平滑回到列表顶部
function zhangGoPage(page) {
  if (page < 1 || page > zhangListState.pages) {
    return;
  }
  zhangListState.page = page;
  zhangLoadList();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ============================================================
   三、事件绑定
   ============================================================ */
// 话题胶囊事件委托: 点击切换筛选并重置到第一页
function zhangBindCapsules() {
  var wrap = document.getElementById('zhang_capsules');
  wrap.addEventListener('click', function (e) {
    var btn = e.target.closest('.zhang_capsule');
    if (!btn) {
      return;
    }
    zhangTopic = btn.dataset.topic || '';
    zhangListState.page = 1;
    zhangSyncCapsules();
    // 同步地址栏参数, 便于刷新后保持筛选状态(个别环境不支持时静默降级)
    try {
      var newUrl = 'list.html' + (zhangTopic ? ('?topic=' + encodeURIComponent(zhangTopic)) : '');
      window.history.replaceState(null, '', newUrl);
    } catch (err) {
      // 忽略地址栏更新失败, 不影响列表切换
    }
    zhangLoadList();
  });
}

// 上一页 / 下一页按钮
function zhangBindPager() {
  document.getElementById('zhang_page-prev').addEventListener('click', function () {
    zhangGoPage(zhangListState.page - 1);
  });
  document.getElementById('zhang_page-next').addEventListener('click', function () {
    zhangGoPage(zhangListState.page + 1);
  });
}

/* ============================================================
   四、页面初始化
   ============================================================ */
(function zhangInitList() {
  // URL 无 topic 参数时保持空字符串(全部微博), 有则同步胶囊选中态
  zhangSyncCapsules();
  zhangBindSearchJump('.zhang_search-bar');   // 搜索跳转(JS 效果6)
  zhangBindCapsules();
  zhangBindPager();
  zhangBindCardJump(document.getElementById('zhang_list-box'));
  zhangLoadList();
})();
