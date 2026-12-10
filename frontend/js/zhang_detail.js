/**
 * 文件说明: 微博详情页脚本——URLSearchParams 解析 id(空参容错) /
 *          详情渲染(正文+大图+话题+浏览量) / 评论列表 / 收藏读写 localStorage
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、资源路径归一化(后端图片路径改写到本地 svg, 与列表页一致)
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

/* ============================================================
   二、收藏读写(localStorage 键 zhang_favorites, 上限 50 条)
   个人中心「我的收藏」按同一键与字段结构读取渲染
   ============================================================ */
var ZHANG_FAV_KEY = 'zhang_favorites';

function zhangGetFavorites() {
  try {
    var list = JSON.parse(localStorage.getItem(ZHANG_FAV_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (err) {
    return [];
  }
}

function zhangSetFavorites(list) {
  localStorage.setItem(ZHANG_FAV_KEY, JSON.stringify(list.slice(0, 50)));
}

function zhangIsFavorited(id, list) {
  return list.some(function (item) { return String(item.id) === String(id); });
}

// 切换收藏状态并同步按钮样式
function zhangToggleFavorite() {
  if (!zhangDetailData) {
    return;
  }
  var list = zhangGetFavorites();
  if (zhangIsFavorited(zhangDetailData.id, list)) {
    zhangSetFavorites(list.filter(function (item) {
      return String(item.id) !== String(zhangDetailData.id);
    }));
    zhangSyncFavBtn(false);
    zhangToast('已取消收藏');
  } else {
    var weibo = zhangDetailData;
    list.unshift({
      id: weibo.id,
      nickname: weibo.nickname,
      avatar: zhangFixAvatar(weibo.avatar),
      content: weibo.content,
      image: weibo.image,
      topic: weibo.topic,
      views: weibo.views,
      created_at: weibo.created_at,
      saved_at: Date.now()
    });
    zhangSetFavorites(list);
    zhangSyncFavBtn(true);
    zhangToast('收藏成功, 可在「我的-我的收藏」查看');
  }
}

// 收藏按钮样式与文字
function zhangSyncFavBtn(active) {
  var btn = document.getElementById('zhang_fav-btn');
  if (!btn) {
    return;
  }
  btn.classList.toggle('zhang_fav-btn--active', active);
  btn.innerHTML = active
    ? '<i class="ri-heart-fill"></i> 已收藏'
    : '<i class="ri-heart-line"></i> 收藏';
}

/* ============================================================
   三、详情渲染
   ============================================================ */
var zhangId = (zhangQuery('id') || '').trim();
var zhangDetailData = null;
var zhangCommentData = null;

// 渲染详情主卡片: 完整正文 + 大图 + 话题 + 浏览量/评论数 + 收藏操作
function zhangRenderDetail(weibo, commentCount) {
  var topic = weibo.topic
    ? '<a class="zhang_topic" href="list.html?topic=' + encodeURIComponent(weibo.topic) + '">#' +
      zhangEscapeHtml(weibo.topic) + '#</a>'
    : '';
  var pics = zhangFixPics(weibo.image);
  var picHtml = pics.length
    ? '<img class="zhang_detail-pic" src="' + zhangEscapeHtml(pics[0]) + '" alt="微博配图">'
    : '';
  return '<article class="zhang_card zhang_detail-card animate__animated animate__fadeInUp">' +
    '<div class="zhang_card__head">' +
    '<img class="zhang_avatar" src="' + zhangFixAvatar(weibo.avatar) + '" alt="作者头像">' +
    '<div class="zhang_card__meta">' +
    '<span class="zhang_card__name">' + zhangEscapeHtml(weibo.nickname || '微博用户') + '</span>' +
    '<span class="zhang_card__time">' + zhangEscapeHtml(String(weibo.created_at || '')) + '</span>' +
    '</div></div>' +
    '<div class="zhang_card__text">' + topic + zhangRenderContent(weibo.content) + '</div>' +
    picHtml +
    '<div class="zhang_detail-stats">' +
    '<span><i class="ri-eye-line"></i> ' + (Number(weibo.views) || 0) + ' 浏览</span>' +
    '<span><i class="ri-chat-3-line"></i> ' + commentCount + ' 评论</span>' +
    '</div>' +
    '<div class="zhang_detail-actions">' +
    '<button type="button" class="zhang_btn" id="zhang_fav-btn"><i class="ri-heart-line"></i> 收藏</button>' +
    '<button type="button" class="zhang_btn zhang_btn--ghost" id="zhang_view-comments"><i class="ri-chat-3-line"></i> 查看评论</button>' +
    '</div></article>';
}

// 渲染评论列表(评论人头像昵称 + 相对时间), 内容全部转义
function zhangRenderComments(list) {
  return list.map(function (comment) {
    return '<li class="zhang_comment-item">' +
      '<img class="zhang_comment-avatar" src="' + zhangFixAvatar(comment.avatar) + '" alt="评论人头像">' +
      '<div class="zhang_comment-body">' +
      '<div class="zhang_comment-head">' +
      '<span class="zhang_comment-name">' + zhangEscapeHtml(comment.nickname || '微博用户') + '</span>' +
      '<span class="zhang_comment-time">' + zhangFormatTime(comment.created_at) + '</span>' +
      '</div>' +
      '<p class="zhang_comment-text">' + zhangEscapeHtml(comment.content) + '</p>' +
      '</div></li>';
  }).join('');
}

// 显示容错提示(缺 id / 微博不存在 / 加载失败)
function zhangShowError(msg) {
  document.getElementById('zhang_detail-loading').classList.add('zhang_hidden');
  document.getElementById('zhang_detail-error-msg').textContent = msg;
  document.getElementById('zhang_detail-error').classList.remove('zhang_hidden');
}

// 按需展示评论: 首次点击「查看评论」时渲染并展开评论栏, 之后再次点击仅滚动定位
function zhangShowComments() {
  if (!zhangCommentData) {
    return;
  }
  var listEl = document.getElementById('zhang_comment-list');
  if (!listEl.innerHTML) {
    listEl.innerHTML = zhangRenderComments(zhangCommentData);
    document.getElementById('zhang_comment-empty')
      .classList.toggle('zhang_hidden', zhangCommentData.length > 0);
  }
  document.getElementById('zhang_comment-sec').classList.remove('zhang_hidden');
  document.querySelector('.zhang_pc-detail').classList.remove('zhang_pc-detail--comments-hidden');
  setTimeout(function () {
    document.getElementById('zhang_comment-sec')
      .scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 60);
}

// 请求详情接口并渲染(浏览量由后端自增后返回)
function zhangLoadDetail() {
  zhangHttp('/api/weibo/detail?id=' + encodeURIComponent(zhangId)).then(function (json) {
    if (!json || json.code !== 0) {
      zhangShowError((json && json.msg) || '加载失败, 请稍后重试');
      return;
    }
    var data = json.data || {};
    var weibo = data.weibo || {};
    var comments = data.comments || [];
    var commentCount = Number(data.comment_count) || comments.length;
    zhangDetailData = weibo;

    document.getElementById('zhang_detail-loading').classList.add('zhang_hidden');
    document.getElementById('zhang_detail-box').innerHTML =
      zhangRenderDetail(weibo, commentCount);
    document.getElementById('zhang_comment-count').textContent = commentCount;
    // 评论数据先缓存, 默认不渲染, 由「查看评论」按钮触发按需展示
    zhangCommentData = comments;
    // 恢复收藏态
    zhangSyncFavBtn(zhangIsFavorited(weibo.id, zhangGetFavorites()));
    document.getElementById('zhang_fav-btn').addEventListener('click', zhangToggleFavorite);
  }).catch(function () {
    zhangShowError('加载失败, 请检查后端服务后重试');
  });
}

/* ============================================================
   四、页面初始化
   ============================================================ */
(function zhangInitDetail() {
  // 返回上一页
  document.getElementById('zhang_back-btn').addEventListener('click', function () {
    window.history.back();
  });

  // 空参容错: 无 id 或非法 id 不发请求, 直接提示(规划 11.2 常见错误预防)
  if (!zhangId || !/^\d+$/.test(zhangId)) {
    zhangShowError('参数错误: 缺少微博 id, 请从列表页进入');
    return;
  }
  // 「查看评论」按需加载: 详情卡片为动态渲染, 使用事件委托绑定
  document.getElementById('zhang_detail-box').addEventListener('click', function (e) {
    if (e.target.closest('#zhang_view-comments')) {
      e.preventDefault();
      zhangShowComments();
    }
  });

  zhangLoadDetail();
})();
