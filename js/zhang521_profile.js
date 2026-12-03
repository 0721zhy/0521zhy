/**
 * 文件说明: 个人中心脚本——token 登录守卫 / 个人信息渲染 /
 *          「我的微博 / 我的收藏」Tab 选项卡切换(事件委托) /
 *          我的微博按 user_id 分页 / 收藏读写 localStorage /
 *          资料修改弹层(复用后台扩展用户接口) / 退出登录
 * 姓名: zhang521（请替换为真实姓名拼音）
 * 学号: zhang521（请替换为真实学号）
 * 时间: 2026-12
 */
'use strict';

/* ============================================================
   一、登录守卫: 无 token 立即跳登录页(规划 3.4)
   ============================================================ */
if (!zhang521GetToken()) {
  zhang521Toast('请先登录');
  setTimeout(function () {
    window.location.href = 'login.html?from=' + encodeURIComponent('profile.html');
  }, 600);
} else {
  zhang521InitProfile();
}

/* ============================================================
   二、资源路径归一化(与列表页一致)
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
   三、个人信息加载与渲染
   ============================================================ */
var zhang521ProfileData = null;
var zhang521MyWeiboState = { page: 1, size: 2, total: 0, pages: 1 };

function zhang521RenderUser(data) {
  document.getElementById('zhang521_user-avatar').src = zhang521FixAvatar(data.avatar);
  document.getElementById('zhang521_user-name').textContent = data.nickname || '微博用户';
  document.getElementById('zhang521_user-id').textContent = '用户名: ' + (data.username || '');
  document.getElementById('zhang521_user-join').textContent =
    '注册于 ' + zhang521EscapeHtml(String(data.created_at || '').slice(0, 10));
  document.getElementById('zhang521_stat-weibo').textContent = data.weibo_count || 0;
  document.getElementById('zhang521_stat-fav').textContent = zhang521GetFavorites().length;
}

function zhang521LoadProfile() {
  zhang521Http('/api/user/profile').then(function (json) {
    if (!json || json.code !== 0) {
      zhang521Toast((json && json.message) || '获取个人信息失败');
      return;
    }
    zhang521ProfileData = json.data;
    zhang521RenderUser(zhang521ProfileData);
    zhang521LoadMyWeibo();
  }).catch(function () {
    // 401 已由公共层跳登录, 其余网络异常仅 toast
  });
}

/* ============================================================
   四、Tab 选项卡切换(JS 效果2, 规划 6.1-2, 事件委托)
   ============================================================ */
function zhang521BindTabs() {
  document.getElementById('zhang521_tabs').addEventListener('click', function (e) {
    var tab = e.target.closest('.zhang521_tab');
    if (!tab) {
      return;
    }
    document.querySelectorAll('#zhang521_tabs .zhang521_tab').forEach(function (item) {
      item.classList.toggle('zhang521_tab--active', item === tab);
    });
    var isWeibo = tab.dataset.tab === 'weibo';
    document.getElementById('zhang521_panel-weibo').classList.toggle('zhang521_hidden', !isWeibo);
    document.getElementById('zhang521_panel-fav').classList.toggle('zhang521_hidden', isWeibo);
    // 切换到收藏面板时重新读取, 保证与详情页最新收藏状态一致
    if (!isWeibo) {
      zhang521RenderFavPanel();
    }
  });
}

/* ============================================================
   五、我的微博: 按作者 user_id 分页(每页 2 条便于演示分页)
   ============================================================ */
function zhang521SyncMyPager() {
  var state = zhang521MyWeiboState;
  document.getElementById('zhang521_myweibo-info').textContent =
    '第 ' + state.page + ' / ' + state.pages + ' 页 · 共 ' + state.total + ' 条';
  document.getElementById('zhang521_myweibo-prev').disabled = state.page <= 1;
  document.getElementById('zhang521_myweibo-next').disabled = state.page >= state.pages;
}

function zhang521LoadMyWeibo() {
  if (!zhang521ProfileData) {
    return;
  }
  var state = zhang521MyWeiboState;
  var box = document.getElementById('zhang521_myweibo-box');
  var emptyEl = document.getElementById('zhang521_myweibo-empty');
  box.innerHTML = '<div class="zhang521_loading"><i class="ri-loader-4-line"></i><span>加载中…</span></div>';
  emptyEl.classList.add('zhang521_hidden');

  var url = '/api/weibo/list?page=' + state.page + '&size=' + state.size +
    '&user_id=' + encodeURIComponent(zhang521ProfileData.id);
  zhang521Http(url).then(function (json) {
    if (!json || json.code !== 0) {
      box.innerHTML = '';
      zhang521Toast((json && json.message) || '获取我的微博失败');
      return;
    }
    var data = json.data || {};
    var list = data.list || [];
    state.total = Number(data.total) || 0;
    state.pages = Math.max(1, Math.ceil(state.total / state.size));
    box.innerHTML = zhang521RenderCards(list);
    if (!list.length) {
      emptyEl.classList.remove('zhang521_hidden');
    }
    zhang521SyncMyPager();
  }).catch(function () {
    box.innerHTML = '';
  });
}

function zhang521BindMyPager() {
  document.getElementById('zhang521_myweibo-prev').addEventListener('click', function () {
    if (zhang521MyWeiboState.page > 1) {
      zhang521MyWeiboState.page -= 1;
      zhang521LoadMyWeibo();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  document.getElementById('zhang521_myweibo-next').addEventListener('click', function () {
    if (zhang521MyWeiboState.page < zhang521MyWeiboState.pages) {
      zhang521MyWeiboState.page += 1;
      zhang521LoadMyWeibo();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

/* ============================================================
   六、我的收藏: localStorage 读写(键 zhang521_favorites,
   与详情页收藏按钮共用同一数据结构)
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
  document.getElementById('zhang521_stat-fav').textContent = list.length;
}

// 单条收藏项: 头像昵称 + 正文摘要 + 查看详情/取消收藏
function zhang521RenderFavItem(item) {
  var safeId = zhang521EscapeHtml(item.id);
  return '<article class="zhang521_fav-item">' +
    '<img class="zhang521_avatar zhang521_fav-avatar" src="' + zhang521FixAvatar(item.avatar) + '" alt="作者头像">' +
    '<div class="zhang521_fav-main">' +
    '<div class="zhang521_fav-head">' +
    '<span class="zhang521_card__name">' + zhang521EscapeHtml(item.nickname || '微博用户') + '</span>' +
    '<span class="zhang521_card__time">' + zhang521EscapeHtml(String(item.created_at || '')) + '</span>' +
    '</div>' +
    '<p class="zhang521_fav-text">' + zhang521RenderContent(item.content) + '</p>' +
    '<div class="zhang521_fav-ops">' +
    '<button type="button" class="zhang521_btn zhang521_btn--small" data-fav-view="' + safeId + '">' +
    '<i class="ri-arrow-right-line"></i> 查看详情</button>' +
    '<button type="button" class="zhang521_btn zhang521_btn--small zhang521_fav-remove" data-fav-remove="' + safeId + '">' +
    '<i class="ri-heart-fill"></i> 取消收藏</button>' +
    '</div></div></article>';
}

function zhang521RenderFavPanel() {
  var list = zhang521GetFavorites();
  document.getElementById('zhang521_fav-count').textContent = list.length;
  document.getElementById('zhang521_stat-fav').textContent = list.length;
  document.getElementById('zhang521_fav-list').innerHTML = list.map(zhang521RenderFavItem).join('');
  document.getElementById('zhang521_fav-empty')
    .classList.toggle('zhang521_hidden', list.length > 0);
}

// 收藏面板事件委托: 查看详情跳 detail.html?id=, 取消收藏移除并刷新
function zhang521BindFavOps() {
  var panel = document.getElementById('zhang521_panel-fav');
  panel.addEventListener('click', function (e) {
    var viewBtn = e.target.closest('[data-fav-view]');
    var removeBtn = e.target.closest('[data-fav-remove]');
    if (viewBtn) {
      window.location.href = 'detail.html?id=' + encodeURIComponent(viewBtn.dataset.favView);
      return;
    }
    if (removeBtn) {
      zhang521SetFavorites(zhang521GetFavorites().filter(function (item) {
        return String(item.id) !== String(removeBtn.dataset.favRemove);
      }));
      zhang521RenderFavPanel();
      zhang521Toast('已取消收藏');
    }
  });
}

// 清空收藏: 二次确认后移除
function zhang521BindFavClear() {
  document.getElementById('zhang521_fav-clear').addEventListener('click', function () {
    if (!zhang521GetFavorites().length) {
      zhang521Toast('暂无收藏');
      return;
    }
    if (!window.confirm('确定清空全部收藏吗?')) {
      return;
    }
    zhang521SetFavorites([]);
    zhang521RenderFavPanel();
    zhang521Toast('收藏已清空');
  });
}

/* ============================================================
   七、资料修改弹层
   说明: 后端无普通用户改资料接口, 此处复用后台扩展接口
   PUT /api/admin/user/:id(仅需 token 鉴权)完成昵称与头像修改演示
   ============================================================ */
var zhang521EditState = { avatar: '' };

function zhang521OpenEditModal() {
  if (!zhang521ProfileData) {
    return;
  }
  zhang521EditState.avatar = zhang521FixAvatar(zhang521ProfileData.avatar);
  document.getElementById('zhang521_edit-nickname').value = zhang521ProfileData.nickname || '';
  zhang521SyncAvatarGrid();
  document.getElementById('zhang521_edit-modal').classList.remove('zhang521_hidden');
}

function zhang521CloseEditModal() {
  document.getElementById('zhang521_edit-modal').classList.add('zhang521_hidden');
}

// 生成 12 个本地头像供选择, 高亮当前选中
function zhang521SyncAvatarGrid() {
  var grid = document.getElementById('zhang521_avatar-grid');
  var html = '';
  for (var i = 1; i <= 12; i++) {
    var src = 'images/avatar' + i + '.svg';
    html += '<img src="' + src + '" alt="头像' + i + '" data-avatar="' + src + '"' +
      (src === zhang521EditState.avatar ? ' class="zhang521_avatar--selected"' : '') + '>';
  }
  grid.innerHTML = html;
}

function zhang521BindEditModal() {
  document.getElementById('zhang521_edit-open').addEventListener('click', zhang521OpenEditModal);
  document.getElementById('zhang521_edit-cancel').addEventListener('click', zhang521CloseEditModal);
  document.getElementById('zhang521_edit-mask').addEventListener('click', zhang521CloseEditModal);

  // 头像网格事件委托: 点击切换选中
  document.getElementById('zhang521_avatar-grid').addEventListener('click', function (e) {
    var img = e.target.closest('img[data-avatar]');
    if (!img) {
      return;
    }
    zhang521EditState.avatar = img.dataset.avatar;
    zhang521SyncAvatarGrid();
  });

  // 保存: 昵称非空校验 → PUT 更新 → 局部刷新用户卡
  document.getElementById('zhang521_edit-save').addEventListener('click', function () {
    var nicknameInput = document.getElementById('zhang521_edit-nickname');
    var nicknameErr = document.getElementById('zhang521_edit-nickname-err');
    var nickname = nicknameInput.value.trim();
    if (!nickname) {
      nicknameErr.classList.add('zhang521_show');
      return;
    }
    nicknameErr.classList.remove('zhang521_show');
    zhang521Http('/api/admin/user/' + encodeURIComponent(zhang521ProfileData.id), {
      method: 'PUT',
      data: { nickname: nickname, avatar: zhang521EditState.avatar }
    }).then(function (json) {
      if (!json || json.code !== 0) {
        zhang521Toast((json && json.message) || '保存失败, 请稍后重试');
        return;
      }
      zhang521ProfileData.nickname = nickname;
      zhang521ProfileData.avatar = zhang521EditState.avatar;
      zhang521RenderUser(zhang521ProfileData);
      zhang521CloseEditModal();
      zhang521Toast('资料已更新');
    }).catch(function () {
      // 网络异常已由公共层 toast
    });
  });

  // 昵称输入时清除错误提示
  document.getElementById('zhang521_edit-nickname').addEventListener('input', function () {
    document.getElementById('zhang521_edit-nickname-err').classList.remove('zhang521_show');
  });
}

/* ============================================================
   八、退出登录
   ============================================================ */
function zhang521BindLogout() {
  document.getElementById('zhang521_logout-btn').addEventListener('click', function () {
    zhang521ClearToken();
    zhang521Toast('已退出登录');
    setTimeout(function () {
      window.location.href = 'login.html';
    }, 700);
  });
}

/* ============================================================
   九、页面初始化(仅在已登录时执行)
   ============================================================ */
function zhang521InitProfile() {
  zhang521BindTabs();
  zhang521BindMyPager();
  zhang521BindFavOps();
  zhang521BindFavClear();
  zhang521BindEditModal();
  zhang521BindLogout();
  zhang521BindCardJump(document.getElementById('zhang521_myweibo-box'));
  zhang521RenderFavPanel();
  zhang521LoadProfile();
}
