/**
 * 文件说明: 微博详情页脚本——URLSearchParams 解析 id(空参容错) /
 *          详情渲染(正文+大图+话题+浏览量) / 评论列表 / 收藏读写 localStorage
 * 姓名: zhang521（请替换为真实姓名拼音）
 * 学号: zhang521（请替换为真实学号）
 * 时间: 2026-12
 */
'use strict';

/* ============================================================
   一、资源路径归一化(后端图片路径改写到本地 svg, 与列表页一致)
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

/* ============================================================
   二、收藏读写(localStorage 键 zhang521_favorites, 上限 50 条)
   个人中心「我的收藏」按同一键与字段结构读取渲染
   ============================================================ */
var ZHANG521_FAV_KEY = 'zhang521_favorites';

function zhang521GetFavorites() {
  try {
    var list = JSON.parse(localStorage.getItem(ZHANG521_FAV_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (err) {
    return [];
  }
}

function zhang521SetFavorites(list) {
  localStorage.setItem(ZHANG521_FAV_KEY, JSON.stringify(list.slice(0, 50)));
}

function zhang521IsFavorited(id, list) {
  return list.some(function (item) { return String(item.id) === String(id); });
}

// 切换收藏状态并同步按钮样式
function zhang521ToggleFavorite() {
  if (!zhang521DetailData) {
    return;
  }
  var list = zhang521GetFavorites();
  if (zhang521IsFavorited(zhang521DetailData.id, list)) {
    zhang521SetFavorites(list.filter(function (item) {
      return String(item.id) !== String(zhang521DetailData.id);
    }));
    zhang521SyncFavBtn(false);
    zhang521Toast('已取消收藏');
  } else {
    var weibo = zhang521DetailData;
    list.unshift({
      id: weibo.id,
      nickname: weibo.nickname,
      avatar: zhang521FixAvatar(weibo.avatar),
      content: weibo.content,
      image: weibo.image,
      topic: weibo.topic,
      views: weibo.views,
      created_at: weibo.created_at,
      saved_at: Date.now()
    });
    zhang521SetFavorites(list);
    zhang521SyncFavBtn(true);
    zhang521Toast('收藏成功, 可在「我的-我的收藏」查看');
  }
}

// 收藏按钮样式与文字
function zhang521SyncFavBtn(active) {
  var btn = document.getElementById('zhang521_fav-btn');
  if (!btn) {
    return;
  }
  btn.classList.toggle('zhang521_fav-btn--active', active);
  btn.innerHTML = active
    ? '<i class="ri-heart-fill"></i> 已收藏'
    : '<i class="ri-heart-line"></i> 收藏';
}

/* ============================================================
   三、详情渲染
   ============================================================ */
var zhang521Id = (zhang521Query('id') || '').trim();
var zhang521DetailData = null;

// 渲染详情主卡片: 完整正文 + 大图 + 话题 + 浏览量/评论数 + 收藏操作
function zhang521RenderDetail(weibo, commentCount) {
  var topic = weibo.topic
    ? '<a class="zhang521_topic" href="list.html?topic=' + encodeURIComponent(weibo.topic) + '">#' +
      zhang521EscapeHtml(weibo.topic) + '#</a>'
    : '';
  var pics = zhang521FixPics(weibo.image);
  var picHtml = pics.length
    ? '<img class="zhang521_detail-pic" src="' + zhang521EscapeHtml(pics[0]) + '" alt="微博配图">'
    : '';
  return '<article class="zhang521_card zhang521_detail-card animate__animated animate__fadeInUp">' +
    '<div class="zhang521_card__head">' +
    '<img class="zhang521_avatar" src="' + zhang521FixAvatar(weibo.avatar) + '" alt="作者头像">' +
    '<div class="zhang521_card__meta">' +
    '<span class="zhang521_card__name">' + zhang521EscapeHtml(weibo.nickname || '微博用户') + '</span>' +
    '<span class="zhang521_card__time">' + zhang521EscapeHtml(String(weibo.created_at || '')) + '</span>' +
    '</div></div>' +
    '<div class="zhang521_card__text">' + topic + zhang521RenderContent(weibo.content) + '</div>' +
    picHtml +
    '<div class="zhang521_detail-stats">' +
    '<span><i class="ri-eye-line"></i> ' + (Number(weibo.views) || 0) + ' 浏览</span>' +
    '<span><i class="ri-chat-3-line"></i> ' + commentCount + ' 评论</span>' +
    '</div>' +
    '<div class="zhang521_detail-actions">' +
    '<button type="button" class="zhang521_btn" id="zhang521_fav-btn"><i class="ri-heart-line"></i> 收藏</button>' +
    '<a class="zhang521_btn zhang521_btn--ghost" href="#zhang521_comment-sec"><i class="ri-chat-3-line"></i> 查看评论</a>' +
    '</div></article>';
}

// 渲染评论列表(评论人头像昵称 + 相对时间), 内容全部转义
function zhang521RenderComments(list) {
  return list.map(function (comment) {
    return '<li class="zhang521_comment-item">' +
      '<img class="zhang521_comment-avatar" src="' + zhang521FixAvatar(comment.avatar) + '" alt="评论人头像">' +
      '<div class="zhang521_comment-body">' +
      '<div class="zhang521_comment-head">' +
      '<span class="zhang521_comment-name">' + zhang521EscapeHtml(comment.nickname || '微博用户') + '</span>' +
      '<span class="zhang521_comment-time">' + zhang521FormatTime(comment.created_at) + '</span>' +
      '</div>' +
      '<p class="zhang521_comment-text">' + zhang521EscapeHtml(comment.content) + '</p>' +
      '</div></li>';
  }).join('');
}

// 显示容错提示(缺 id / 微博不存在 / 加载失败)
function zhang521ShowError(msg) {
  document.getElementById('zhang521_detail-loading').classList.add('zhang521_hidden');
  document.getElementById('zhang521_detail-error-msg').textContent = msg;
  document.getElementById('zhang521_detail-error').classList.remove('zhang521_hidden');
}

// 请求详情接口并渲染(浏览量由后端自增后返回)
function zhang521LoadDetail() {
  zhang521Http('/api/weibo/detail?id=' + encodeURIComponent(zhang521Id)).then(function (json) {
    if (!json || json.code !== 0) {
      zhang521ShowError((json && json.message) || '加载失败, 请稍后重试');
      return;
    }
    var data = json.data || {};
    var weibo = data.weibo || {};
    var comments = data.comments || [];
    var commentCount = Number(data.comment_count) || comments.length;
    zhang521DetailData = weibo;

    document.getElementById('zhang521_detail-loading').classList.add('zhang521_hidden');
    document.getElementById('zhang521_detail-box').innerHTML =
      zhang521RenderDetail(weibo, commentCount);
    document.getElementById('zhang521_comment-count').textContent = commentCount;
    document.getElementById('zhang521_comment-list').innerHTML = zhang521RenderComments(comments);
    document.getElementById('zhang521_comment-sec').classList.remove('zhang521_hidden');
    if (!comments.length) {
      document.getElementById('zhang521_comment-empty').classList.remove('zhang521_hidden');
    }
    // 恢复收藏态
    zhang521SyncFavBtn(zhang521IsFavorited(weibo.id, zhang521GetFavorites()));
    document.getElementById('zhang521_fav-btn').addEventListener('click', zhang521ToggleFavorite);
  }).catch(function () {
    zhang521ShowError('加载失败, 请检查后端服务后重试');
  });
}

/* ============================================================
   四、页面初始化
   ============================================================ */
(function zhang521InitDetail() {
  // 返回上一页
  document.getElementById('zhang521_back-btn').addEventListener('click', function () {
    window.history.back();
  });

  // 空参容错: 无 id 或非法 id 不发请求, 直接提示(规划 11.2 常见错误预防)
  if (!zhang521Id || !/^\d+$/.test(zhang521Id)) {
    zhang521ShowError('参数错误: 缺少微博 id, 请从列表页进入');
    return;
  }
  zhang521LoadDetail();
})();
