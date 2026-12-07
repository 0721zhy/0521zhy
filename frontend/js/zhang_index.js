/**
 * 文件说明: 首页脚本——Swiper 话题轮播 / 信息流触底自动加载 /
 *          卡片事件委托跳详情 / 搜索跳转 / 返回顶部 / 资源路径归一化
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、资源路径归一化
   后端种子数据引用 avatar1.png / weibo_9.svg 等本地不存在的文件,
   本地仅提供 avatar1~12.svg 与 weibo_1~8.svg, 渲染前统一改写路径
   ============================================================ */
// 头像路径: 提取编号并对 12 取模映射到本地 svg
function zhangFixAvatar(src) {
  var raw = String(src || '');
  if (raw.indexOf('/images/real/') !== -1) {
    return raw;
  }
  var match = /avatar(\d+)\.(?:png|jpe?g|svg)$/i.exec(raw);
  var num = match ? ((parseInt(match[1], 10) - 1) % 12 + 1) : 1;
  return 'images/avatar' + num + '.svg';
}

// 配图路径: 逗号分隔的多张图逐张对 8 取模映射到本地 svg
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

// 后端字段归一化: image(单数) → images(复数), 头像/配图改写为本地路径
function zhangNormalizeCard(item) {
  var weibo = Object.assign({}, item);
  weibo.avatar = zhangFixAvatar(weibo.avatar);
  weibo.images = zhangFixPics(weibo.image);
  return weibo;
}

// 卡片渲染入口: 复用公共库 zhangRenderWeiboCard
function zhangRenderCards(list) {
  return zhangRenderWeiboCard((list || []).map(zhangNormalizeCard));
}

/* ============================================================
   二、卡片事件委托: 点击整卡跳详情 detail.html?id=
   ============================================================ */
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
   三、话题轮播(JS 效果1, 规划 6.1-1): 自动播放 3s + 指示点可点
   ============================================================ */
function zhangInitSwiper() {
  if (typeof Swiper !== 'function') {
    return;
  }
  new Swiper('.zhang_swiper', {
    loop: true,
    speed: 500,
    autoplay: { delay: 3000, disableOnInteraction: false },
    pagination: { el: '.zhang_swiper .swiper-pagination', clickable: true }
  });
}

/* ============================================================
   四、信息流触底加载(JS 效果4, 规划 6.1-4): scroll 节流监听
   ============================================================ */
var zhangFeedState = { page: 0, total: 0, loading: false, failed: false, hasMore: true };

// 更新底部状态行文字与可点击样式
function zhangFeedStatus(text, clickable) {
  var el = document.getElementById('zhang_feed-status');
  if (!el) {
    return;
  }
  el.textContent = text;
  el.classList.toggle('zhang_load-status--click', !!clickable);
}

// 分页加载微博列表: 首屏第一页, 触底后自动加载下一页追加渲染
function zhangLoadFeed() {
  if (zhangFeedState.loading) {
    return;
  }
  zhangFeedState.loading = true;
  zhangFeedState.failed = false;
  zhangFeedStatus('正在加载…', false);
  var page = zhangFeedState.page + 1;
  zhangHttp('/api/weibo/list?page=' + page + '&size=10').then(function (json) {
    zhangFeedState.loading = false;
    if (!json || json.code !== 0) {
      zhangFeedState.failed = true;
      zhangFeedStatus('加载失败, 点击重试', true);
      return;
    }
    var data = json.data || {};
    zhangFeedState.page = page;
    zhangFeedState.total = Number(data.total) || 0;
    var list = data.list || [];
    var emptyEl = document.getElementById('zhang_feed-empty');
    if (!list.length) {
      if (page === 1) {
        emptyEl.classList.remove('zhang_hidden');
      }
      zhangFeedState.hasMore = false;
      zhangFeedStatus(page === 1 ? '' : '— 已经到底了 —', false);
      return;
    }
    document.getElementById('zhang_feed-list')
      .insertAdjacentHTML('beforeend', zhangRenderCards(list));
    var loaded = document.querySelectorAll('#zhang_feed-list .zhang_card').length;
    zhangFeedState.hasMore = loaded < zhangFeedState.total;
    zhangFeedStatus(zhangFeedState.hasMore ? '上滑加载更多' : '— 已经到底了 —', false);
  }).catch(function () {
    // 网络异常已由公共层 toast 提示, 此处恢复状态并允许点击重试
    zhangFeedState.loading = false;
    zhangFeedState.failed = true;
    zhangFeedStatus('加载失败, 点击重试', true);
  });
}

// 滚动节流监听: 距底部 240px 内触发加载下一页(三栏布局下监听中间列)
function zhangInitFeedScroll() {
  var zhangScroller = document.querySelector('.zhang_app .zhang_pc-main-col');
  var zhangTarget = zhangScroller || window;
  zhangTarget.addEventListener('scroll', zhangThrottle(function () {
    if (!zhangFeedState.hasMore || zhangFeedState.loading) {
      return;
    }
    var zhangBottom;
    var zhangLimit;
    if (zhangScroller) {
      zhangBottom = zhangScroller.scrollTop + zhangScroller.clientHeight;
      zhangLimit = zhangScroller.scrollHeight - 240;
    } else {
      var doc = document.documentElement;
      zhangBottom = (window.pageYOffset || doc.scrollTop) + window.innerHeight;
      zhangLimit = doc.scrollHeight - 240;
    }
    if (zhangBottom >= zhangLimit) {
      zhangLoadFeed();
    }
  }, 200), { passive: true });
}

// 状态行点击: 加载失败时重试, 其余情况手动触发一次加载
function zhangBindStatusClick() {
  var el = document.getElementById('zhang_feed-status');
  if (!el) {
    return;
  }
  el.addEventListener('click', function () {
    if (zhangFeedState.loading) {
      return;
    }
    if (zhangFeedState.failed || zhangFeedState.hasMore) {
      zhangLoadFeed();
    }
  });
}

/* ============================================================
   五、页面初始化
   ============================================================ */
(function zhangInitIndex() {
  zhangInitSwiper();
  zhangBindSearchJump('.zhang_search-bar');   // 搜索跳转(JS 效果6, 规划 6.1-6)
  zhangBindCardJump(document.getElementById('zhang_feed-list'));
  zhangBindStatusClick();
  zhangInitFeedScroll();
  zhangLoadFeed();
})();
