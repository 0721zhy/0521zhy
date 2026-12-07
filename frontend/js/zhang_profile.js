/**
 * 文件说明: 个人中心脚本——token 登录守卫 / 个人信息渲染 /
 *          「我的微博 / 我的收藏」Tab 选项卡切换(事件委托) /
 *          我的微博按 user_id 分页 / 收藏读写 localStorage /
 *          资料修改弹层(复用后台扩展用户接口) / 退出登录
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、登录守卫: 无 token 立即跳登录页(规划 3.4)
   ============================================================ */
if (!zhangGetToken()) {
  zhangToast('请先登录');
  setTimeout(function () {
    window.location.href = 'login.html?from=' + encodeURIComponent('profile.html');
  }, 600);
} else {
  zhangInitProfile();
}

/* ============================================================
   二、资源路径归一化(与列表页一致)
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
   三、个人信息加载与渲染
   ============================================================ */
var zhangProfileData = null;
var zhangMyWeiboState = { page: 1, size: 2, total: 0, pages: 1 };

function zhangRenderUser(data) {
  document.getElementById('zhang_user-avatar').src = zhangFixAvatar(data.avatar);
  document.getElementById('zhang_user-name').textContent = data.nickname || '微博用户';
  document.getElementById('zhang_user-id').textContent = '用户名: ' + (data.username || '');
  document.getElementById('zhang_user-join').textContent =
    '注册于 ' + zhangEscapeHtml(String(data.created_at || '').slice(0, 10));
  document.getElementById('zhang_stat-weibo').textContent = data.weibo_count || 0;
  document.getElementById('zhang_stat-fav').textContent = zhangGetFavorites().length;
}

function zhangLoadProfile() {
  zhangHttp('/api/user/profile').then(function (json) {
    if (!json || json.code !== 0) {
      zhangToast((json && json.msg) || '获取个人信息失败');
      return;
    }
    zhangProfileData = json.data;
    zhangRenderUser(zhangProfileData);
    zhangLoadMyWeibo();
  }).catch(function () {
    // 401 已由公共层跳登录, 其余网络异常仅 toast
  });
}

/* ============================================================
   四、Tab 选项卡切换(JS 效果2, 规划 6.1-2, 事件委托)
   ============================================================ */
function zhangBindTabs() {
  document.getElementById('zhang_tabs').addEventListener('click', function (e) {
    var tab = e.target.closest('.zhang_tab');
    if (!tab) {
      return;
    }
    // 「编辑资料」Tab 仅打开资料修改弹层, 不切换内容面板
    if (tab.dataset.tab === 'edit') {
      zhangOpenEditModal();
      return;
    }
    document.querySelectorAll('#zhang_tabs .zhang_tab').forEach(function (item) {
      item.classList.toggle('zhang_tab--active', item === tab);
    });
    var isWeibo = tab.dataset.tab === 'weibo';
    document.getElementById('zhang_panel-weibo').classList.toggle('zhang_hidden', !isWeibo);
    document.getElementById('zhang_panel-fav').classList.toggle('zhang_hidden', isWeibo);
    // 切换到收藏面板时重新读取, 保证与详情页最新收藏状态一致
    if (!isWeibo) {
      zhangRenderFavPanel();
    }
  });
}

/* ============================================================
   五、我的微博: 按作者 user_id 分页(每页 2 条便于演示分页)
   ============================================================ */
function zhangSyncMyPager() {
  var state = zhangMyWeiboState;
  document.getElementById('zhang_myweibo-info').textContent =
    '第 ' + state.page + ' / ' + state.pages + ' 页 · 共 ' + state.total + ' 条';
  document.getElementById('zhang_myweibo-prev').disabled = state.page <= 1;
  document.getElementById('zhang_myweibo-next').disabled = state.page >= state.pages;
}

function zhangLoadMyWeibo() {
  if (!zhangProfileData) {
    return;
  }
  var state = zhangMyWeiboState;
  var box = document.getElementById('zhang_myweibo-box');
  var emptyEl = document.getElementById('zhang_myweibo-empty');
  box.innerHTML = '<div class="zhang_loading"><i class="ri-loader-4-line"></i><span>加载中…</span></div>';
  emptyEl.classList.add('zhang_hidden');

  var url = '/api/weibo/list?page=' + state.page + '&size=' + state.size +
    '&user_id=' + encodeURIComponent(zhangProfileData.id);
  zhangHttp(url).then(function (json) {
    if (!json || json.code !== 0) {
      box.innerHTML = '';
      zhangToast((json && json.msg) || '获取我的微博失败');
      return;
    }
    var data = json.data || {};
    var list = data.list || [];
    state.total = Number(data.total) || 0;
    state.pages = Math.max(1, Math.ceil(state.total / state.size));
    box.innerHTML = zhangRenderCards(list);
    if (!list.length) {
      emptyEl.classList.remove('zhang_hidden');
    }
    zhangSyncMyPager();
  }).catch(function () {
    box.innerHTML = '';
  });
}

function zhangBindMyPager() {
  document.getElementById('zhang_myweibo-prev').addEventListener('click', function () {
    if (zhangMyWeiboState.page > 1) {
      zhangMyWeiboState.page -= 1;
      zhangLoadMyWeibo();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  document.getElementById('zhang_myweibo-next').addEventListener('click', function () {
    if (zhangMyWeiboState.page < zhangMyWeiboState.pages) {
      zhangMyWeiboState.page += 1;
      zhangLoadMyWeibo();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

/* ============================================================
   六、我的收藏: localStorage 读写(键 zhang_favorites,
   与详情页收藏按钮共用同一数据结构)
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
  document.getElementById('zhang_stat-fav').textContent = list.length;
}

// 单条收藏项: 头像昵称 + 正文摘要 + 查看详情/取消收藏
function zhangRenderFavItem(item) {
  var safeId = zhangEscapeHtml(item.id);
  return '<article class="zhang_fav-item">' +
    '<img class="zhang_avatar zhang_fav-avatar" src="' + zhangFixAvatar(item.avatar) + '" alt="作者头像">' +
    '<div class="zhang_fav-main">' +
    '<div class="zhang_fav-head">' +
    '<span class="zhang_card__name">' + zhangEscapeHtml(item.nickname || '微博用户') + '</span>' +
    '<span class="zhang_card__time">' + zhangEscapeHtml(String(item.created_at || '')) + '</span>' +
    '</div>' +
    '<p class="zhang_fav-text">' + zhangRenderContent(item.content) + '</p>' +
    '<div class="zhang_fav-ops">' +
    '<button type="button" class="zhang_btn zhang_btn--small" data-fav-view="' + safeId + '">' +
    '<i class="ri-arrow-right-line"></i> 查看详情</button>' +
    '<button type="button" class="zhang_btn zhang_btn--small zhang_fav-remove" data-fav-remove="' + safeId + '">' +
    '<i class="ri-heart-fill"></i> 取消收藏</button>' +
    '</div></div></article>';
}

function zhangRenderFavPanel() {
  var list = zhangGetFavorites();
  document.getElementById('zhang_fav-count').textContent = list.length;
  document.getElementById('zhang_stat-fav').textContent = list.length;
  document.getElementById('zhang_fav-list').innerHTML = list.map(zhangRenderFavItem).join('');
  document.getElementById('zhang_fav-empty')
    .classList.toggle('zhang_hidden', list.length > 0);
}

// 收藏面板事件委托: 查看详情跳 detail.html?id=, 取消收藏移除并刷新
function zhangBindFavOps() {
  var panel = document.getElementById('zhang_panel-fav');
  panel.addEventListener('click', function (e) {
    var viewBtn = e.target.closest('[data-fav-view]');
    var removeBtn = e.target.closest('[data-fav-remove]');
    if (viewBtn) {
      window.location.href = 'detail.html?id=' + encodeURIComponent(viewBtn.dataset.favView);
      return;
    }
    if (removeBtn) {
      zhangSetFavorites(zhangGetFavorites().filter(function (item) {
        return String(item.id) !== String(removeBtn.dataset.favRemove);
      }));
      zhangRenderFavPanel();
      zhangToast('已取消收藏');
    }
  });
}

// 清空收藏: 二次确认后移除
function zhangBindFavClear() {
  document.getElementById('zhang_fav-clear').addEventListener('click', function () {
    if (!zhangGetFavorites().length) {
      zhangToast('暂无收藏');
      return;
    }
    if (!window.confirm('确定清空全部收藏吗?')) {
      return;
    }
    zhangSetFavorites([]);
    zhangRenderFavPanel();
    zhangToast('收藏已清空');
  });
}

/* ============================================================
   七、资料修改弹层
   说明: 后端无普通用户改资料接口, 此处复用后台扩展接口
   PUT /api/admin/user/:id(仅需 token 鉴权)完成昵称与头像修改演示
   ============================================================ */
var zhangEditState = { avatar: '' };

function zhangOpenEditModal() {
  if (!zhangProfileData) {
    return;
  }
  zhangEditState.avatar = zhangFixAvatar(zhangProfileData.avatar);
  document.getElementById('zhang_edit-nickname').value = zhangProfileData.nickname || '';
  zhangSyncAvatarGrid();
  document.getElementById('zhang_edit-modal').classList.remove('zhang_hidden');
}

function zhangCloseEditModal() {
  document.getElementById('zhang_edit-modal').classList.add('zhang_hidden');
}

// 生成 12 个本地头像供选择, 高亮当前选中
function zhangSyncAvatarGrid() {
  var grid = document.getElementById('zhang_avatar-grid');
  var html = '';
  for (var i = 1; i <= 12; i++) {
    var src = 'images/avatar' + i + '.svg';
    html += '<img src="' + src + '" alt="头像' + i + '" data-avatar="' + src + '"' +
      (src === zhangEditState.avatar ? ' class="zhang_avatar--selected"' : '') + '>';
  }
  grid.innerHTML = html;
}

function zhangBindEditModal() {
  document.getElementById('zhang_edit-open').addEventListener('click', zhangOpenEditModal);
  document.getElementById('zhang_edit-cancel').addEventListener('click', zhangCloseEditModal);
  document.getElementById('zhang_edit-mask').addEventListener('click', zhangCloseEditModal);

  // 头像网格事件委托: 点击切换选中
  document.getElementById('zhang_avatar-grid').addEventListener('click', function (e) {
    var img = e.target.closest('img[data-avatar]');
    if (!img) {
      return;
    }
    zhangEditState.avatar = img.dataset.avatar;
    zhangSyncAvatarGrid();
  });

  // 保存: 昵称非空校验 → PUT 更新 → 局部刷新用户卡
  document.getElementById('zhang_edit-save').addEventListener('click', function () {
    var nicknameInput = document.getElementById('zhang_edit-nickname');
    var nicknameErr = document.getElementById('zhang_edit-nickname-err');
    var nickname = nicknameInput.value.trim();
    if (!nickname) {
      nicknameErr.classList.add('zhang_show');
      return;
    }
    nicknameErr.classList.remove('zhang_show');
    zhangHttp('/api/admin/user/' + encodeURIComponent(zhangProfileData.id), {
      method: 'PUT',
      data: { nickname: nickname, avatar: zhangEditState.avatar }
    }).then(function (json) {
      if (!json || json.code !== 0) {
        zhangToast((json && json.msg) || '保存失败, 请稍后重试');
        return;
      }
      zhangProfileData.nickname = nickname;
      zhangProfileData.avatar = zhangEditState.avatar;
      zhangRenderUser(zhangProfileData);
      zhangCloseEditModal();
      zhangToast('资料已更新');
    }).catch(function () {
      // 网络异常已由公共层 toast
    });
  });

  // 昵称输入时清除错误提示
  document.getElementById('zhang_edit-nickname').addEventListener('input', function () {
    document.getElementById('zhang_edit-nickname-err').classList.remove('zhang_show');
  });
}

/* ============================================================
   八、退出登录
   ============================================================ */
function zhangBindLogout() {
  document.getElementById('zhang_logout-btn').addEventListener('click', function () {
    zhangClearToken();
    zhangToast('已退出登录');
    setTimeout(function () {
      window.location.href = 'login.html';
    }, 700);
  });
}

/* ============================================================
   九、页面初始化(仅在已登录时执行)
   ============================================================ */
function zhangInitProfile() {
  zhangBindTabs();
  zhangBindMyPager();
  zhangBindFavOps();
  zhangBindFavClear();
  zhangBindEditModal();
  zhangBindLogout();
  zhangBindCardJump(document.getElementById('zhang_myweibo-box'));
  zhangRenderFavPanel();
  zhangLoadProfile();
}
