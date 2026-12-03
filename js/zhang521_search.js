/**
 * 文件说明: 搜索结果页脚本——URLSearchParams 解析 kw / 搜索历史 chips 渲染与清空 /
 *          搜索接口分页加载 / 结果卡片跳详情 / 搜索跳转绑定
 * 姓名: zhang521（请替换为真实姓名拼音）
 * 学号: zhang521（请替换为真实学号）
 * 时间: 2026-12
 */
'use strict';

/* ============================================================
   一、资源路径归一化(与列表页一致)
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
  container.addEventListener('click', function (e) {
    var card = e.target.closest('.zhang521_card');
    if (!card || !card.dataset.id) {
      return;
    }
    window.location.href = 'detail.html?id=' + encodeURIComponent(card.dataset.id);
  });
}

/* ============================================================
   二、搜索历史 chips(JS 效果5, 规划 6.1-5)
   ============================================================ */
var zhang521Kw = (zhang521Query('kw') || '').trim();
var zhang521SearchState = { page: 1, size: 10, total: 0, pages: 1 };

// 渲染历史 chips: 点击 chip 重新搜索; 无历史时显示占位
function zhang521RenderHistory() {
  var list = zhang521GetSearchHistory();
  var html = list.map(function (word) {
    return '<button type="button" class="zhang521_chip" data-kw="' +
      zhang521EscapeHtml(word) + '">' + zhang521EscapeHtml(word) + '</button>';
  }).join('');
  document.getElementById('zhang521_chips').innerHTML = html;
  document.getElementById('zhang521_history-empty')
    .classList.toggle('zhang521_hidden', list.length > 0);
}

function zhang521BindHistory() {
  // chip 点击 → 重新搜索(跳转 search.html?kw=)
  document.getElementById('zhang521_chips').addEventListener('click', function (e) {
    var chip = e.target.closest('.zhang521_chip');
    if (!chip) {
      return;
    }
    window.location.href = 'search.html?kw=' + encodeURIComponent(chip.dataset.kw);
  });
  // 清空按钮
  document.getElementById('zhang521_history-clear').addEventListener('click', function () {
    zhang521ClearSearchHistory();
    zhang521RenderHistory();
    zhang521Toast('搜索历史已清空');
  });
}

/* ============================================================
   三、搜索结果加载与分页
   ============================================================ */
function zhang521SyncPager() {
  var state = zhang521SearchState;
  document.getElementById('zhang521_result-info').textContent =
    '第 ' + state.page + ' / ' + state.pages + ' 页 · 共 ' + state.total + ' 条';
  document.getElementById('zhang521_result-prev').disabled = state.page <= 1;
  document.getElementById('zhang521_result-next').disabled = state.page >= state.pages;
}

function zhang521LoadResult() {
  var box = document.getElementById('zhang521_result-box');
  var emptyEl = document.getElementById('zhang521_result-empty');
  var titleEl = document.getElementById('zhang521_result-title');
  var pagerEl = document.getElementById('zhang521_result-pager');
  box.innerHTML = '<div class="zhang521_loading"><i class="ri-loader-4-line"></i><span>加载中…</span></div>';
  emptyEl.classList.add('zhang521_hidden');

  var url = '/api/weibo/search?kw=' + encodeURIComponent(zhang521Kw) +
    '&page=' + zhang521SearchState.page + '&size=' + zhang521SearchState.size;
  zhang521Http(url).then(function (json) {
    if (!json || json.code !== 0) {
      box.innerHTML = '';
      titleEl.innerHTML = '';
      emptyEl.querySelector('p').textContent = (json && json.message) || '搜索失败';
      emptyEl.classList.remove('zhang521_hidden');
      pagerEl.classList.add('zhang521_hidden');
      return;
    }
    var data = json.data || {};
    var list = data.list || [];
    zhang521SearchState.total = Number(data.total) || 0;
    zhang521SearchState.pages = Math.max(1, Math.ceil(zhang521SearchState.total / zhang521SearchState.size));
    // 回填结果总数
    var totalEl = document.getElementById('zhang521_result-total');
    if (totalEl) {
      totalEl.textContent = zhang521SearchState.total;
    }
    box.innerHTML = zhang521RenderCards(list);
    pagerEl.classList.remove('zhang521_hidden');
    if (!list.length) {
      emptyEl.querySelector('p').textContent = '没有找到与「' + zhang521EscapeHtml(zhang521Kw) + '」相关的微博';
      emptyEl.classList.remove('zhang521_hidden');
      pagerEl.classList.add('zhang521_hidden');
    }
    zhang521SyncPager();
  }).catch(function () {
    box.innerHTML = '';
  });
}

function zhang521GoPage(page) {
  if (page < 1 || page > zhang521SearchState.pages) {
    return;
  }
  zhang521SearchState.page = page;
  zhang521LoadResult();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function zhang521BindPager() {
  document.getElementById('zhang521_result-prev').addEventListener('click', function () {
    zhang521GoPage(zhang521SearchState.page - 1);
  });
  document.getElementById('zhang521_result-next').addEventListener('click', function () {
    zhang521GoPage(zhang521SearchState.page + 1);
  });
}

/* ============================================================
   四、页面初始化
   ============================================================ */
(function zhang521InitSearch() {
  // 回填搜索框关键词
  var input = document.querySelector('.zhang521_search-bar input');
  if (input && zhang521Kw) {
    input.value = zhang521Kw;
  }
  zhang521BindSearchJump('.zhang521_search-bar');   // 搜索跳转(JS 效果6)
  zhang521BindHistory();
  zhang521BindPager();
  zhang521BindCardJump(document.getElementById('zhang521_result-box'));

  zhang521RenderHistory();

  if (!zhang521Kw) {
    // 无 kw: 仅提示输入关键词, 不发请求
    document.getElementById('zhang521_result-title').textContent = '输入关键词开始搜索微博';
    document.getElementById('zhang521_result-empty').querySelector('p').textContent =
      '在上方搜索框输入关键词, 回车或点放大镜开始搜索';
    document.getElementById('zhang521_result-empty').classList.remove('zhang521_hidden');
    document.getElementById('zhang521_result-pager').classList.add('zhang521_hidden');
    return;
  }
  // 有 kw: 记录搜索历史并请求结果
  zhang521AddSearchHistory(zhang521Kw);
  zhang521RenderHistory();
  document.getElementById('zhang521_result-title').innerHTML =
    '找到 <strong id="zhang521_result-total">…</strong> 条与「' +
    zhang521EscapeHtml(zhang521Kw) + '」相关的微博';
  zhang521LoadResult();
})();
