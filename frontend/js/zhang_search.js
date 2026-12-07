/**
 * 文件说明: 搜索结果页脚本——URLSearchParams 解析 kw / 搜索历史 chips 渲染与清空 /
 *          搜索接口分页加载 / 结果卡片跳详情 / 搜索跳转绑定
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、资源路径归一化(与列表页一致)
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
  container.addEventListener('click', function (e) {
    var card = e.target.closest('.zhang_card');
    if (!card || !card.dataset.id) {
      return;
    }
    window.location.href = 'detail.html?id=' + encodeURIComponent(card.dataset.id);
  });
}

/* ============================================================
   二、搜索历史 chips(JS 效果5, 规划 6.1-5)
   ============================================================ */
var zhangKw = (zhangQuery('kw') || '').trim();
var zhangSearchState = { page: 1, size: 10, total: 0, pages: 1 };

// 渲染历史 chips: 点击 chip 重新搜索; 无历史时显示占位
function zhangRenderHistory() {
  var list = zhangGetSearchHistory();
  var html = list.map(function (word) {
    return '<button type="button" class="zhang_chip" data-kw="' +
      zhangEscapeHtml(word) + '">' + zhangEscapeHtml(word) + '</button>';
  }).join('');
  document.getElementById('zhang_chips').innerHTML = html;
  document.getElementById('zhang_history-empty')
    .classList.toggle('zhang_hidden', list.length > 0);
}

function zhangBindHistory() {
  // chip 点击 → 重新搜索(跳转 search.html?kw=)
  document.getElementById('zhang_chips').addEventListener('click', function (e) {
    var chip = e.target.closest('.zhang_chip');
    if (!chip) {
      return;
    }
    window.location.href = 'search.html?kw=' + encodeURIComponent(chip.dataset.kw);
  });
  // 清空按钮
  document.getElementById('zhang_history-clear').addEventListener('click', function () {
    zhangClearSearchHistory();
    zhangRenderHistory();
    zhangToast('搜索历史已清空');
  });
}

/* ============================================================
   三、搜索结果加载与分页
   ============================================================ */
function zhangSyncPager() {
  var state = zhangSearchState;
  document.getElementById('zhang_result-info').textContent =
    '第 ' + state.page + ' / ' + state.pages + ' 页 · 共 ' + state.total + ' 条';
  document.getElementById('zhang_result-prev').disabled = state.page <= 1;
  document.getElementById('zhang_result-next').disabled = state.page >= state.pages;
}

function zhangLoadResult() {
  var box = document.getElementById('zhang_result-box');
  var emptyEl = document.getElementById('zhang_result-empty');
  var titleEl = document.getElementById('zhang_result-title');
  var pagerEl = document.getElementById('zhang_result-pager');
  box.innerHTML = '<div class="zhang_loading"><i class="ri-loader-4-line"></i><span>加载中…</span></div>';
  emptyEl.classList.add('zhang_hidden');

  var url = '/api/weibo/search?kw=' + encodeURIComponent(zhangKw) +
    '&page=' + zhangSearchState.page + '&size=' + zhangSearchState.size;
  zhangHttp(url).then(function (json) {
    if (!json || json.code !== 0) {
      box.innerHTML = '';
      titleEl.innerHTML = '';
      emptyEl.querySelector('p').textContent = (json && json.msg) || '搜索失败';
      emptyEl.classList.remove('zhang_hidden');
      pagerEl.classList.add('zhang_hidden');
      return;
    }
    var data = json.data || {};
    var list = data.list || [];
    zhangSearchState.total = Number(data.total) || 0;
    zhangSearchState.pages = Math.max(1, Math.ceil(zhangSearchState.total / zhangSearchState.size));
    // 回填结果总数
    var totalEl = document.getElementById('zhang_result-total');
    if (totalEl) {
      totalEl.textContent = zhangSearchState.total;
    }
    box.innerHTML = zhangRenderCards(list);
    pagerEl.classList.remove('zhang_hidden');
    if (!list.length) {
      emptyEl.querySelector('p').textContent = '没有找到与「' + zhangEscapeHtml(zhangKw) + '」相关的微博';
      emptyEl.classList.remove('zhang_hidden');
      pagerEl.classList.add('zhang_hidden');
    }
    zhangSyncPager();
  }).catch(function () {
    box.innerHTML = '';
  });
}

function zhangGoPage(page) {
  if (page < 1 || page > zhangSearchState.pages) {
    return;
  }
  zhangSearchState.page = page;
  zhangLoadResult();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function zhangBindPager() {
  document.getElementById('zhang_result-prev').addEventListener('click', function () {
    zhangGoPage(zhangSearchState.page - 1);
  });
  document.getElementById('zhang_result-next').addEventListener('click', function () {
    zhangGoPage(zhangSearchState.page + 1);
  });
}

/* ============================================================
   四、页面初始化
   ============================================================ */
(function zhangInitSearch() {
  // 回填搜索框关键词: 中栏大搜索框与顶部导航搜索框同步显示
  var mainInput = document.querySelector('#zhang_search-main input');
  var headerInput = document.querySelector('.zhang_search-bar input');
  if (mainInput && zhangKw) {
    mainInput.value = zhangKw;
  }
  if (headerInput && zhangKw) {
    headerInput.value = zhangKw;
  }
  zhangBindSearchJump('.zhang_search-bar');   // 搜索跳转(JS 效果6)
  zhangBindHistory();
  zhangBindPager();
  zhangBindCardJump(document.getElementById('zhang_result-box'));

  zhangRenderHistory();

  if (!zhangKw) {
    // 无 kw: 仅提示输入关键词, 不发请求
    document.getElementById('zhang_result-title').textContent = '输入关键词开始搜索微博';
    document.getElementById('zhang_result-empty').querySelector('p').textContent =
      '在上方搜索框输入关键词, 回车或点放大镜开始搜索';
    document.getElementById('zhang_result-empty').classList.remove('zhang_hidden');
    document.getElementById('zhang_result-pager').classList.add('zhang_hidden');
    return;
  }
  // 有 kw: 记录搜索历史并请求结果
  zhangAddSearchHistory(zhangKw);
  zhangRenderHistory();
  document.getElementById('zhang_result-title').innerHTML =
    '找到 <strong id="zhang_result-total">…</strong> 条与「' +
    zhangEscapeHtml(zhangKw) + '」相关的微博';
  zhangLoadResult();
})();
