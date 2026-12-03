/**
 * 文件说明: 后台用户管理页脚本
 *          访问守卫 / 用户名+昵称关键字搜索 / 分页 /
 *          新增弹层(用户名+昵称+密码+头像路径) / 编辑弹层(昵称+头像路径, 头像实时预览) /
 *          删除二次确认(级联删其微博与评论)
 *          数据: GET /api/admin/user/list(不含 password) / POST /api/admin/user/add /
 *                PUT /api/admin/user/:id / DELETE /api/admin/user/:id
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、访问守卫(规划 7.4): 无 token 立即跳后台登录页;
   有 token 则校验 /api/user/profile, 失效由 zhangHttp 的 401 逻辑跳转
   ============================================================ */
(function zhangGuard() {
  if (!zhangGetToken()) {
    window.location.href = 'admin-login.html';
    return;
  }
  zhangHttp('/api/user/profile').then(function (json) {
    if (json.code !== 0) {
      zhangClearToken();
      window.location.href = 'admin-login.html';
      return;
    }
    var nameEl = document.getElementById('zhang_admin_name');
    if (nameEl) {
      nameEl.textContent = (json.data && json.data.nickname) || '管理员';
    }
  }).catch(function () {
    /* 401 已由 zhangHttp 统一处理 */
  });
})();

/* ============================================================
   二、页面状态
   ============================================================ */
var zhangUserState = { page: 1, size: 10, kw: '', total: 0 };
var zhangUserCache = [];       // 当前页数据缓存(编辑回填用)
var zhangEditingUserId = 0;    // 正在编辑的用户 id

/* ============================================================
   三、列表加载: GET /api/admin/user/list?page&size&kw
   ============================================================ */
async function zhangLoadUserList() {
  var tbody = document.getElementById('zhang_user_tbody');
  tbody.innerHTML = '<tr><td colspan="7">加载中...</td></tr>';

  var kw = zhangUserState.kw;
  var path = '/api/admin/user/list?page=' + zhangUserState.page +
    '&size=' + zhangUserState.size +
    (kw ? '&kw=' + encodeURIComponent(kw) : '');

  try {
    var json = await zhangHttp(path);
    if (json.code !== 0) {
      tbody.innerHTML = '<tr><td colspan="7">' + zhangEscapeHtml(json.msg || '加载失败') + '</td></tr>';
      return;
    }
    var data = json.data || {};
    zhangUserState.total = Number(data.total) || 0;
    zhangUserCache = Array.isArray(data.list) ? data.list : [];
    zhangRenderUserTable(zhangUserCache);
    zhangRenderUserPager();
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7">网络请求失败, 请检查后端服务</td></tr>';
  }
}

/* ============================================================
   四、表格渲染: 所有动态内容经 zhangEscapeHtml 转义;
   头像 onerror 兜底(seed 数据存在历史 .png 路径, 文件不存在)
   ============================================================ */
function zhangRenderUserTable(list) {
  var tbody = document.getElementById('zhang_user_tbody');
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="7">暂无用户数据</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(function (item) {
    var avatar = zhangEscapeHtml(item.avatar || 'images/avatar1.svg');
    var nickname = zhangEscapeHtml(item.nickname || '微博用户');
    var username = zhangEscapeHtml(item.username);

    return '<tr>' +
      '<td>' + zhangEscapeHtml(item.id) + '</td>' +
      '<td><img class="zhang_admin-thumb" src="' + avatar + '" alt="' + nickname +
        '的头像" onerror="this.onerror=null;this.src=\'images/avatar1.svg\'"></td>' +
      '<td>' + username + '</td>' +
      '<td>' + nickname + '</td>' +
      '<td>' + (Number(item.weibo_count) || 0) + '</td>' +
      '<td>' + zhangEscapeHtml(item.created_at) + '</td>' +
      '<td>' +
        '<button class="zhang_admin-btn" data-act="edit" data-id="' + zhangEscapeHtml(item.id) + '">' +
          '<i class="ri-edit-line"></i>编辑</button> ' +
        '<button class="zhang_admin-btn zhang_admin-btn--delete" data-act="del" data-id="' + zhangEscapeHtml(item.id) + '">' +
          '<i class="ri-delete-bin-line"></i>删除</button>' +
      '</td></tr>';
  }).join('');
}

/* ============================================================
   五、分页器: 上一页 / 下一页 + 当前页码与总条数
   ============================================================ */
function zhangRenderUserPager() {
  var totalPages = Math.max(1, Math.ceil(zhangUserState.total / zhangUserState.size));
  document.getElementById('zhang_user_pager_info').textContent =
    '第 ' + zhangUserState.page + ' / ' + totalPages + ' 页 · 共 ' + zhangUserState.total + ' 条';
  document.getElementById('zhang_user_prev').disabled = zhangUserState.page <= 1;
  document.getElementById('zhang_user_next').disabled = zhangUserState.page >= totalPages;
}

/* ============================================================
   六、搜索与翻页绑定: 回车或点按钮 → 回到第 1 页重新加载
   ============================================================ */
function zhangBindUserSearch() {
  var kwInput = document.getElementById('zhang_user_kw');
  function doSearch() {
    zhangUserState.kw = kwInput.value.trim();
    zhangUserState.page = 1;
    zhangLoadUserList();
  }
  kwInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      doSearch();
    }
  });
  document.getElementById('zhang_user_search_btn').addEventListener('click', doSearch);
  document.getElementById('zhang_user_prev').addEventListener('click', function () {
    if (zhangUserState.page > 1) {
      zhangUserState.page -= 1;
      zhangLoadUserList();
    }
  });
  document.getElementById('zhang_user_next').addEventListener('click', function () {
    var totalPages = Math.max(1, Math.ceil(zhangUserState.total / zhangUserState.size));
    if (zhangUserState.page < totalPages) {
      zhangUserState.page += 1;
      zhangLoadUserList();
    }
  });
}

/* ============================================================
   七、编辑弹层: 回填用户名(只读) / 昵称 / 头像路径
   ============================================================ */
function zhangOpenUserModal(item) {
  zhangEditingUserId = Number(item.id);
  document.getElementById('zhang_user_username').value = item.username || '';
  document.getElementById('zhang_user_nickname').value = item.nickname || '';
  document.getElementById('zhang_user_avatar').value = String(item.avatar || '');
  zhangRefreshAvatarPreview();
  document.getElementById('zhang_user_modal').removeAttribute('hidden');
}

function zhangCloseUserModal() {
  document.getElementById('zhang_user_modal').setAttribute('hidden', '');
  zhangEditingUserId = 0;
}

/* 头像输入变化时更新预览 */
function zhangRefreshAvatarPreview() {
  var preview = document.getElementById('zhang_user_avatar_preview');
  var path = document.getElementById('zhang_user_avatar').value.trim();
  preview.style.display = '';
  preview.src = path || 'images/avatar1.svg';
}

/* ============================================================
   八、新增用户弹层: 打开时清空表单并设置默认头像;
   提交 POST /api/admin/user/add, 密码留空由后端使用默认密码
   ============================================================ */
function zhangOpenUserAddModal() {
  document.getElementById('zhang_user_add_username').value = '';
  document.getElementById('zhang_user_add_nickname').value = '';
  document.getElementById('zhang_user_add_password').value = '';
  document.getElementById('zhang_user_add_avatar').value = 'images/avatar1.svg';
  zhangRefreshAddAvatarPreview();
  document.getElementById('zhang_user_add_modal').removeAttribute('hidden');
}

function zhangCloseUserAddModal() {
  document.getElementById('zhang_user_add_modal').setAttribute('hidden', '');
}

/* 新增弹层头像输入变化时更新预览 */
function zhangRefreshAddAvatarPreview() {
  var preview = document.getElementById('zhang_user_add_avatar_preview');
  var path = document.getElementById('zhang_user_add_avatar').value.trim();
  preview.style.display = '';
  preview.src = path || 'images/avatar1.svg';
}

async function zhangSubmitUserAdd(event) {
  event.preventDefault();
  var username = document.getElementById('zhang_user_add_username').value.trim();
  var nickname = document.getElementById('zhang_user_add_nickname').value.trim();
  var password = document.getElementById('zhang_user_add_password').value.trim();
  var avatar = document.getElementById('zhang_user_add_avatar').value.trim();

  if (!username) {
    zhangToast('用户名不能为空');
    return;
  }
  if (!nickname) {
    zhangToast('昵称不能为空');
    return;
  }

  try {
    var json = await zhangHttp('/api/admin/user/add', {
      method: 'POST',
      data: { username: username, nickname: nickname, password: password, avatar: avatar }
    });
    if (json.code !== 0) {
      zhangToast(json.msg || '新增失败');
      return;
    }
    zhangToast('用户已新增');
    zhangCloseUserAddModal();
    zhangLoadUserList();
  } catch (err) {
    /* 网络异常: zhangHttp 已统一 toast */
  }
}

/* ============================================================
   九、弹层提交: PUT /api/admin/user/:id {nickname, avatar}, 成功后刷新当前页
   ============================================================ */
async function zhangSubmitUser(event) {
  event.preventDefault();
  var nickname = document.getElementById('zhang_user_nickname').value.trim();
  if (!nickname) {
    zhangToast('昵称不能为空');
    return;
  }
  var avatar = document.getElementById('zhang_user_avatar').value.trim();

  try {
    var json = await zhangHttp('/api/admin/user/' + zhangEditingUserId, {
      method: 'PUT',
      data: { nickname: nickname, avatar: avatar }
    });
    if (json.code !== 0) {
      zhangToast(json.msg || '保存失败');
      return;
    }
    zhangToast('用户信息已更新');
    zhangCloseUserModal();
    zhangLoadUserList();
  } catch (err) {
    /* 网络异常: zhangHttp 已统一 toast */
  }
}

/* ============================================================
   十、删除用户: confirm 二次确认 → DELETE /api/admin/user/:id;
   后端会级联删除其微博、评论与登录 token; 当前页删空时回退一页
   ============================================================ */
async function zhangDeleteUser(id, nickname) {
  var tip = '确定删除用户「' + (nickname || id) + '」吗? 其发布的微博与评论将一并删除, 且不可恢复!';
  if (!window.confirm(tip)) {
    return;
  }
  try {
    var json = await zhangHttp('/api/admin/user/' + id, { method: 'DELETE' });
    if (json.code !== 0) {
      zhangToast(json.msg || '删除失败');
      return;
    }
    zhangToast('删除成功');
    var isLastOne = zhangUserCache.length <= 1;
    if (isLastOne && zhangUserState.page > 1) {
      zhangUserState.page -= 1;
    }
    zhangLoadUserList();
  } catch (err) {
    /* 网络异常: zhangHttp 已统一 toast */
  }
}

/* ============================================================
   十一、表格操作事件委托(编辑 / 删除按钮)
   ============================================================ */
function zhangBindTableActions() {
  document.getElementById('zhang_user_tbody').addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) {
      return;
    }
    var id = Number(btn.getAttribute('data-id'));
    var item = zhangUserCache.find(function (row) { return Number(row.id) === id; });
    if (btn.getAttribute('data-act') === 'edit') {
      if (item) {
        zhangOpenUserModal(item);
      }
    } else {
      zhangDeleteUser(id, item && item.nickname);
    }
  });
}

/* ============================================================
   十二、退出登录与初始化
   ============================================================ */
function zhangLogout() {
  if (!window.confirm('确定退出后台管理系统吗?')) {
    return;
  }
  zhangClearToken();
  zhangToast('已退出登录');
  setTimeout(function () {
    window.location.href = 'admin-login.html';
  }, 500);
}

function zhangInitUserPage() {
  zhangBindUserSearch();
  zhangBindTableActions();

  // 弹层: 取消 / 关闭按钮 / 点遮罩关闭 / 头像路径实时预览
  document.getElementById('zhang_user_cancel').addEventListener('click', zhangCloseUserModal);
  document.getElementById('zhang_user_modal_close').addEventListener('click', zhangCloseUserModal);
  document.getElementById('zhang_user_modal_mask').addEventListener('click', zhangCloseUserModal);
  document.getElementById('zhang_user_avatar').addEventListener('input', zhangRefreshAvatarPreview);
  document.getElementById('zhang_user_avatar_preview')
    .addEventListener('error', function () {
      this.style.display = 'none';
    });
  document.getElementById('zhang_user_form').addEventListener('submit', zhangSubmitUser);

  // 新增弹层: 打开 / 取消 / 关闭 / 点遮罩关闭 / 头像路径实时预览
  document.getElementById('zhang_user_add_btn').addEventListener('click', zhangOpenUserAddModal);
  document.getElementById('zhang_user_add_cancel').addEventListener('click', zhangCloseUserAddModal);
  document.getElementById('zhang_user_add_close').addEventListener('click', zhangCloseUserAddModal);
  document.getElementById('zhang_user_add_mask').addEventListener('click', zhangCloseUserAddModal);
  document.getElementById('zhang_user_add_avatar').addEventListener('input', zhangRefreshAddAvatarPreview);
  document.getElementById('zhang_user_add_avatar_preview')
    .addEventListener('error', function () {
      this.style.display = 'none';
    });
  document.getElementById('zhang_user_add_form').addEventListener('submit', zhangSubmitUserAdd);

  document.getElementById('zhang_logout_btn').addEventListener('click', zhangLogout);

  zhangLoadUserList();
}

zhangInitUserPage();
