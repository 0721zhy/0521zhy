/**
 * 文件说明: 首页脚本——Swiper 话题轮播 / 信息流触底自动加载 /
 *          卡片事件委托跳详情 / 搜索跳转 / 返回顶部 / 资源路径归一化
 * 姓名: zhang521（请替换为真实姓名拼音）
 * 学号: zhang521（请替换为真实学号）
 * 时间: 2026-12
 */
'use strict';

/* ============================================================
   一、资源路径归一化
   后端种子数据引用 avatar1.png / weibo_9.svg 等本地不存在的文件,
   本地仅提供 avatar1~12.svg 与 weibo_1~8.svg, 渲染前统一改写路径
   ============================================================ */
// 头像路径: 提取编号并对 12 取模映射到本地 svg
function zhang521FixAvatar(src) {
  var match = /avatar(\d+)\.(?:png|jpe?g|svg)$/i.exec(String(src || ''));
  var num = match ? ((parseInt(match[1], 10) - 1) % 12 + 1) : 1;
  return 'images/avatar' + num + '.svg';
}

// 配图路径: 逗号分隔的多张图逐张对 8 取模映射到本地 svg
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

// 后端字段归一化: image(单数) → images(复数), 头像/配图改写为本地路径
function zhang521NormalizeCard(item) {
  var weibo = Object.assign({}, item);
  weibo.avatar = zhang521FixAvatar(weibo.avatar);
  weibo.images = zhang521FixPics(weibo.image);
  return weibo;
}

// 卡片渲染入口: 复用公共库 zhang521RenderWeiboCard
function zhang521RenderCards(list) {
  return zhang521RenderWeiboCard((list || []).map(zhang521NormalizeCard));
}

/* ============================================================
   二、卡片事件委托: 点击整卡跳详情 detail.html?id=
   ============================================================ */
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
   三、话题轮播(JS 效果1, 规划 6.1-1): 自动播放 3s + 指示点可点
   ============================================================ */
function zhang521InitSwiper() {
  if (typeof Swiper !== 'function') {
    return;
  }
  new Swiper('.zhang521_swiper', {
    loop: true,
    speed: 500,
    autoplay: { delay: 3000, disableOnInteraction: false },
    pagination: { el: '.zhang521_swiper .swiper-pagination', clickable: true }
  });
}

/* ============================================================
   四、信息流触底加载(JS 效果4, 规划 6.1-4): scroll 节流监听
   ============================================================ */
var zhang521FeedState = { page: 0, total: 0, loading: false, failed: false, hasMore: true };

// 更新底部状态行文字与可点击样式
function zhang521FeedStatus(text, clickable) {
  var el = document.getElementById('zhang521_feed-status');
  if (!el) {
    return;
  }
  el.textContent = text;
  el.classList.toggle('zhang521_load-status--click', !!clickable);
}

// 分页加载微博列表: 首屏第一页, 触底后自动加载下一页追加渲染
function zhang521LoadFeed() {
  if (zhang521FeedState.loading) {
    return;
  }
  zhang521FeedState.loading = true;
  zhang521FeedState.failed = false;
  zhang521FeedStatus('正在加载…', false);
  var page = zhang521FeedState.page + 1;
  zhang521Http('/api/weibo/list?page=' + page + '&size=10').then(function (json) {
    zhang521FeedState.loading = false;
    if (!json || json.code !== 0) {
      zhang521FeedState.failed = true;
      zhang521FeedStatus('加载失败, 点击重试', true);
      return;
    }
    var data = json.data || {};
    zhang521FeedState.page = page;
    zhang521FeedState.total = Number(data.total) || 0;
    var list = data.list || [];
    var emptyEl = document.getElementById('zhang521_feed-empty');
    if (!list.length) {
      if (page === 1) {
        emptyEl.classList.remove('zhang521_hidden');
      }
      zhang521FeedState.hasMore = false;
      zhang521FeedStatus(page === 1 ? '' : '— 已经到底了 —', false);
      return;
    }
    document.getElementById('zhang521_feed-list')
      .insertAdjacentHTML('beforeend', zhang521RenderCards(list));
    var loaded = document.querySelectorAll('#zhang521_feed-list .zhang521_card').length;
    zhang521FeedState.hasMore = loaded < zhang521FeedState.total;
    zhang521FeedStatus(zhang521FeedState.hasMore ? '上滑加载更多' : '— 已经到底了 —', false);
  }).catch(function () {
    // 网络异常已由公共层 toast 提示, 此处恢复状态并允许点击重试
    zhang521FeedState.loading = false;
    zhang521FeedState.failed = true;
    zhang521FeedStatus('加载失败, 点击重试', true);
  });
}

// 滚动节流监听: 距底部 240px 内触发加载下一页
function zhang521InitFeedScroll() {
  window.addEventListener('scroll', zhang521Throttle(function () {
    if (!zhang521FeedState.hasMore || zhang521FeedState.loading) {
      return;
    }
    var doc = document.documentElement;
    var bottom = (window.pageYOffset || doc.scrollTop) + window.innerHeight;
    if (bottom >= doc.scrollHeight - 240) {
      zhang521LoadFeed();
    }
  }, 200), { passive: true });
}

// 状态行点击: 加载失败时重试, 其余情况手动触发一次加载
function zhang521BindStatusClick() {
  var el = document.getElementById('zhang521_feed-status');
  if (!el) {
    return;
  }
  el.addEventListener('click', function () {
    if (zhang521FeedState.loading) {
      return;
    }
    if (zhang521FeedState.failed || zhang521FeedState.hasMore) {
      zhang521LoadFeed();
    }
  });
}

/* ============================================================
   五、页面初始化
   ============================================================ */
(function zhang521InitIndex() {
  zhang521InitSwiper();
  zhang521BindSearchJump('.zhang521_search-bar');   // 搜索跳转(JS 效果6, 规划 6.1-6)
  zhang521BindCardJump(document.getElementById('zhang521_feed-list'));
  zhang521BindStatusClick();
  zhang521InitBackTop();                            // 返回顶部(JS 效果4, 规划 6.1-4)
  zhang521InitFeedScroll();
  zhang521LoadFeed();
})();
