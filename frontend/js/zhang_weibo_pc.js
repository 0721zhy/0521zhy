/**
 * 文件说明: 微博网页版发现页脚本——列表接口数据加载 / 卡片渲染(话题高亮·九宫格) /
 *          Tab 下划线滑动 / 关注按钮切换 / 搜索跳转 / 卡片跳详情
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、资源路径归一化
   接口头像为 /images/avatarN.png、配图为 /images/weibo_N.svg,
   本地仅提供 avatar1~12.svg 与 weibo_1~8.svg, 渲染前统一改写
   ============================================================ */
function zhangPcFixAvatar(src) {
  var match = /avatar(\d+)\.(?:png|jpe?g|svg)$/i.exec(String(src || ''));
  var num = match ? ((parseInt(match[1], 10) - 1) % 12 + 1) : 1;
  return 'images/avatar' + num + '.svg';
}

function zhangPcFixPics(src) {
  var rawList = String(src || '').split(',').map(function (s) {
    return s.trim();
  }).filter(Boolean);
  return rawList.map(function (item) {
    var match = /weibo_(\d+)\.(?:png|jpe?g|svg)$/i.exec(item);
    if (!match) {
      return item;
    }
    return 'images/weibo_' + ((parseInt(match[1], 10) - 1) % 8 + 1) + '.svg';
  });
}

/* ============================================================
   二、卡片字段处理
   ============================================================ */
function zhangPcPad(num) {
  return num < 10 ? '0' + num : '' + num;
}

// 参考图格式: 12-1 20:15
function zhangPcFormatTime(input) {
  var date = zhangParseDate(input);
  if (!date) {
    return '';
  }
  var md = (date.getMonth() + 1) + '-' + date.getDate();
  var hm = zhangPcPad(date.getHours()) + ':' + zhangPcPad(date.getMinutes());
  if (date.getFullYear() !== new Date().getFullYear()) {
    return date.getFullYear() + '-' + md + ' ' + hm;
  }
  return md + ' ' + hm;
}

// 互动/浏览数字: 超过 1 万显示为 x.x万
function zhangPcFormatNum(value) {
  var num = Number(value) || 0;
  if (num >= 10000) {
    return (num / 10000).toFixed(1).replace(/\.0$/, '') + '万';
  }
  return String(num);
}

// 正文转义后把 #话题# 换成橙色高亮
function zhangPcRenderText(content) {
  return zhangEscapeHtml(content).replace(/(#[^#\n]{1,30}#)/g, function (_, topic) {
    return '<span class="zhang_pc-topic">' + topic + '</span>';
  });
}

// 配图: 1 张单图, 多张九宫格
function zhangPcRenderPics(images) {
  if (!images.length) {
    return '';
  }
  if (images.length === 1) {
    return '<div class="zhang_pc-card__pics zhang_pc-card__pics--one">' +
      '<img src="' + zhangEscapeHtml(images[0]) + '" alt="微博配图" loading="lazy"></div>';
  }
  var html = '<div class="zhang_pc-card__pics zhang_pc-card__grid">';
  images.forEach(function (src) {
    html += '<img src="' + zhangEscapeHtml(src) + '" alt="微博配图" loading="lazy">';
  });
  return html + '</div>';
}

// 单张卡片 HTML(字段: nickname/avatar/content/image/created_at/views)
function zhangPcRenderCard(item) {
  var weibo = item || {};
  var id = zhangEscapeHtml(weibo.id);
  var name = zhangEscapeHtml(weibo.nickname || '微博用户');
  var avatar = zhangPcFixAvatar(weibo.avatar);
  var views = Number(weibo.views) || 0;
  // 接口未返回互动数, 按浏览量做稳定映射, 保证每张卡片数据一致
  var shares = Math.max(1, Math.round(views / 7));
  var comments = Math.max(1, Math.round(views / 5));
  var likes = Math.max(1, Math.round(views / 2));

  return '<article class="zhang_pc-card" data-id="' + id + '">' +
    '<div class="zhang_pc-card__avatar-wrap">' +
    '<img class="zhang_pc-card__avatar" src="' + avatar + '" alt="' + name + '的头像">' +
    '<span class="zhang_pc-card__badge"><i class="ri-checkbox-circle-fill"></i></span>' +
    '</div>' +
    '<div class="zhang_pc-card__body">' +
    '<button class="zhang_pc-card__follow" type="button">+关注</button>' +
    '<div class="zhang_pc-card__name-row">' +
    '<span class="zhang_pc-card__name">' + name + '</span>' +
    '<i class="ri-verified-badge-fill zhang_pc-card__vip" title="认证用户"></i>' +
    '</div>' +
    '<div class="zhang_pc-card__time">' + zhangPcFormatTime(weibo.created_at) + ' 来自 微博网页版</div>' +
    '<div class="zhang_pc-card__text">' + zhangPcRenderText(weibo.content) + '</div>' +
    zhangPcRenderPics(zhangPcFixPics(weibo.image)) +
    '<div class="zhang_pc-card__actions">' +
    '<span class="zhang_pc-card__action"><i class="ri-share-forward-line"></i>转发 ' +
    zhangPcFormatNum(shares) + '</span>' +
    '<span class="zhang_pc-card__action"><i class="ri-chat-3-line"></i>评论 ' +
    zhangPcFormatNum(comments) + '</span>' +
    '<span class="zhang_pc-card__action"><i class="ri-thumb-up-line"></i>赞 ' +
    zhangPcFormatNum(likes) + '</span>' +
    '<span class="zhang_pc-card__action zhang_pc-card__views"><i class="ri-eye-line"></i>' +
    zhangPcFormatNum(views) + '</span>' +
    '</div></div></article>';
}

/* ============================================================
   三、信息流加载: GET /api/weibo/list?page=1&size=10
   ============================================================ */
function zhangPcLoadFeed() {
  var box = document.getElementById('zhang_pc-feed');
  zhangHttp('/api/weibo/list?page=1&size=10').then(function (json) {
    if (!json || json.code !== 0) {
      box.innerHTML = '<div class="zhang_pc-feed__tip">' + zhangEscapeHtml((json && json.msg) || '加载失败') + '</div>';
      return;
    }
    var list = (json.data && json.data.list) || [];
    if (!list.length) {
      box.innerHTML = '<div class="zhang_pc-feed__tip">暂无微博内容</div>';
      return;
    }
    box.innerHTML = list.map(zhangPcRenderCard).join('');
  }).catch(function () {
    // 网络异常已由公共层 toast 提示, 此处给出页面内兜底文案
    box.innerHTML = '<div class="zhang_pc-feed__tip">网络异常, 请检查后端服务后刷新重试</div>';
  });
}

/* ============================================================
   四、Tab 下划线滑动
   ============================================================ */
function zhangPcMoveInk() {
  var ink = document.getElementById('zhang_pc-tab-ink');
  var active = document.querySelector('.zhang_pc-tab--active');
  if (!ink || !active) {
    return;
  }
  ink.style.left = active.offsetLeft + 'px';
  ink.style.width = active.offsetWidth + 'px';
}

function zhangPcBindTabs() {
  var wrap = document.getElementById('zhang_pc-tabs');
  if (!wrap) {
    return;
  }
  wrap.addEventListener('click', function (e) {
    var tab = e.target.closest('.zhang_pc-tab');
    if (!tab) {
      return;
    }
    wrap.querySelectorAll('.zhang_pc-tab').forEach(function (btn) {
      btn.classList.remove('zhang_pc-tab--active');
    });
    tab.classList.add('zhang_pc-tab--active');
    zhangPcMoveInk();
  });
  window.addEventListener('resize', zhangDebounce(zhangPcMoveInk, 150));
  zhangPcMoveInk();
}

/* ============================================================
   五、卡片交互: 点击进详情 / 关注按钮切换(不触发跳转)
   ============================================================ */
function zhangPcBindFeed() {
  var box = document.getElementById('zhang_pc-feed');
  box.addEventListener('click', function (e) {
    var follow = e.target.closest('.zhang_pc-card__follow');
    if (follow) {
      e.stopPropagation();
      var done = follow.classList.toggle('zhang_pc-card__follow--done');
      follow.textContent = done ? '已关注' : '+关注';
      zhangToast(done ? '关注成功' : '已取消关注');
      return;
    }
    var card = e.target.closest('.zhang_pc-card');
    if (card && card.dataset.id) {
      window.location.href = 'detail.html?id=' + encodeURIComponent(card.dataset.id);
    }
  });
}

/* ============================================================
   六、顶部搜索: 回车/按钮 → search.html?kw= 并记录历史
   ============================================================ */
function zhangPcBindSearch() {
  var input = document.getElementById('zhang_pc-search-input');
  var btn = document.getElementById('zhang_pc-search-btn');
  if (!input || !btn) {
    return;
  }

  function jump() {
    var kw = input.value.trim();
    if (!kw) {
      zhangToast('请输入搜索关键词');
      return;
    }
    zhangAddSearchHistory(kw);
    window.location.href = 'search.html?kw=' + encodeURIComponent(kw);
  }

  btn.addEventListener('click', jump);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      jump();
    }
  });
}

/* ============================================================
   七、页面初始化
   ============================================================ */
(function zhangInitWeiboPc() {
  zhangPcBindTabs();
  zhangPcBindFeed();
  zhangPcBindSearch();

  // 列表切换图标: 课程还原页仅做交互提示
  var view = document.getElementById('zhang_pc-view');
  if (view) {
    view.addEventListener('click', function () {
      zhangToast('已切换为列表视图');
    });
  }

  zhangPcLoadFeed();
})();
