/**
 * 文件说明: 后台用户管理页脚本
 *          访问守卫 / 用户名+昵称关键字搜索 / 分页 /
 *          编辑弹层(昵称+头像路径, 头像实时预览) / 删除二次确认(级联删其微博与评论)
 *          数据: GET /api/admin/user/list(不含 password) / PUT /api/admin/user/:id / DELETE /api/admin/user/:id
 * 姓名: zhang521(请替换为真实姓名拼音)
 * 学号: zhang521(请替换为真实学号)
 * 时间: 2026-12
 */
'use strict';

/* ============================================================
   一、访问守卫(规划 7.4): 无 token 立即跳后台登录页;
   有 token 则校验 /api/user/profile, 失效由 zhang521Http 的 401 逻辑跳转
   ============================================================ */
(function zhang521Guard() {
  if (!zhang521GetToken()) {
    window.location.href = 'admin-login.html';
    return;
  }
  zhang521Http('/api/user/profile').then(function (json) {
    if (json.code !== 0) {
      zhang521ClearToken();
      window.location.href = 'admin-login.html';
      return;
    }
    var nameEl = document.getElementById('zhang521_admin_name');
    if (nameEl) {
      nameEl.textContent = (json.data && json.data.nickname) || '管理员';
    }
  }).catch(function () {
    /* 401 已由 zhang521Http 统一处理 */
  });
})();

/* ============================================================
   二、页面状态
   ============================================================ */
var zhang521UserState = { page: 1, size: 10, kw: '', total: 0 };
var zhang521UserCache = [];       // 当前页数据缓存(编辑回填用)
var zhang521EditingUserId = 0;    // 正在编辑的用户 id

/* ============================================================
   三、列表加载: GET /api/admin/user/list?page&size&kw
   ============================================================ */
async function zhang521LoadUserList() {
  var tbody = document.getElementById('zhang521_user_tbody');
  tbody.innerHTML = '<tr><td colspan="7">加载中...</td></tr>';

  var kw = zhang521UserState.kw;
  var path = '/api/admin/user/list?page=' + zhang521UserState.page +
    '&size=' + zhang521UserState.size +
    (kw ? '&kw=' + encodeURIComponent(kw) : '');

  try {
    var json = await zhang521Http(path);
    if (json.code !== 0) {
      tbody.innerHTML = '<tr><td colspan="7">' + zhang521EscapeHtml(json.message || '加载失败') + '</td></tr>';
      return;
    }
    var data = json.data || {};
    zhang521UserState.total = Number(data.total) || 0;
    zhang521UserCache = Array.isArray(data.list) ? data.list : [];
    zhang521RenderUserTable(zhang521UserCache);
    zhang521RenderUserPager();
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7">网络请求失败, 请检查后端服务</td></tr>';
  }
}

/* ============================================================
   四、表格渲染: 所有动态内容经 zhang521EscapeHtml 转义;
   头像 onerror 兜底(seed 数据存在历史 .png 路径, 文件不存在)
   ============================================================ */
function zhang521RenderUserTable(list) {
  var tbody = document.getElementById('zhang521_user_tbody');
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="7">暂无用户数据</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(function (item) {
    var avatar = zhang521EscapeHtml(item.avatar || 'images/avatar1.svg');
    var nickname = zhang521EscapeHtml(item.nickname || '微博用户');
    var username = zhang521EscapeHtml(item.username);

    return '<tr>' +
      '<td>' + zhang521EscapeHtml(item.id) + '</td>' +
      '<td><img class="zhang521_admin-thumb" src="' + avatar + '" alt="' + nickname +
        '的头像" onerror="this.onerror=null;this.src=\'images/avatar1.svg\'"></td>' +
      '<td>' + username + '</td>' +
      '<td>' + nickname + '</td>' +
      '<td>' + (Number(item.weibo_count) || 0) + '</td>' +
      '<td>' + zhang521EscapeHtml(item.created_at) + '</td>' +
      '<td>' +
        '<button class="zhang521_admin-btn" data-act="edit" data-id="' + zhang521EscapeHtml(item.id) + '">' +
          '<i class="ri-edit-line"></i>编辑</button> ' +
        '<button class="zhang521_admin-btn zhang521_admin-btn--delete" data-act="del" data-id="' + zhang521EscapeHtml(item.id) + '">' +
          '<i class="ri-delete-bin-line"></i>删除</button>' +
      '</td></tr>';
  }).join('');
}

/* ============================================================
   五、分页器: 上一页 / 下一页 + 当前页码与总条数
   ============================================================ */
function zhang521RenderUserPager() {
  var totalPages = Math.max(1, Math.ceil(zhang521UserState.total / zhang521UserState.size));
  document.getElementById('zhang521_user_pager_info').textContent =
    '第 ' + zhang521UserState.page + ' / ' + totalPages + ' 页 · 共 ' + zhang521UserState.total + ' 条';
  document.getElementById('zhang521_user_prev').disabled = zhang521UserState.page <= 1;
  document.getElementById('zhang521_user_next').disabled = zhang521UserState.page >= totalPages;
}

/* ============================================================
   六、搜索与翻页绑定: 回车或点按钮 → 回到第 1 页重新加载
   ============================================================ */
function zhang521BindUserSearch() {
  var kwInput = document.getElementById('zhang521_user_kw');
  function doSearch() {
    zhang521UserState.kw = kwInput.value.trim();
    zhang521UserState.page = 1;
    zhang521LoadUserList();
  }
  kwInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      doSearch();
    }
  });
  document.getElementById('zhang521_user_search_btn').addEventListener('click', doSearch);
  document.getElementById('zhang521_user_prev').addEventListener('click', function () {
    if (zhang521UserState.page > 1) {
      zhang521UserState.page -= 1;
      zhang521LoadUserList();
    }
  });
  document.getElementById('zhang521_user_next').addEventListener('click', function () {
    var totalPages = Math.max(1, Math.ceil(zhang521UserState.total / zhang521UserState.size));
    if (zhang521UserState.page < totalPages) {
      zhang521UserState.page += 1;
      zhang521LoadUserList();
    }
  });
}

/* ============================================================
   七、编辑弹层: 回填用户名(只读) / 昵称 / 头像路径
   ============================================================ */
function zhang521OpenUserModal(item) {
  zhang521EditingUserId = Number(item.id);
  document.getElementById('zhang521_user_username').value = item.username || '';
  document.getElementById('zhang521_user_nickname').value = item.nickname || '';
  document.getElementById('zhang521_user_avatar').value = String(item.avatar || '');
  zhang521RefreshAvatarPreview();
  document.getElementById('zhang521_user_modal').removeAttribute('hidden');
}

function zhang521CloseUserModal() {
  document.getElementById('zhang521_user_modal').setAttribute('hidden', '');
  zhang521EditingUserId = 0;
}

/* 头像输入变化时更新预览 */
function zhang521RefreshAvatarPreview() {
  var preview = document.getElementById('zhang521_user_avatar_preview');
  var path = document.getElementById('zhang521_user_avatar').value.trim();
  preview.style.display = '';
  preview.src = path || 'images/avatar1.svg';
}

/* ============================================================
   八、弹层提交: PUT /api/admin/user/:id {nickname, avatar}, 成功后刷新当前页
   ============================================================ */
async function zhang521SubmitUser(event) {
  event.preventDefault();
  var nickname = document.getElementById('zhang521_user_nickname').value.trim();
  if (!nickname) {
    zhang521Toast('昵称不能为空');
    return;
  }
  var avatar = document.getElementById('zhang521_user_avatar').value.trim();

  try {
    var json = await zhang521Http('/api/admin/user/' + zhang521EditingUserId, {
      method: 'PUT',
      data: { nickname: nickname, avatar: avatar }
    });
    if (json.code !== 0) {
      zhang521Toast(json.message || '保存失败');
      return;
    }
    zhang521Toast('用户信息已更新');
    zhang521CloseUserModal();
    zhang521LoadUserList();
  } catch (err) {
    /* 网络异常: zhang521Http 已统一 toast */
  }
}

/* ============================================================
   九、删除用户: confirm 二次确认 → DELETE /api/admin/user/:id;
   后端会级联删除其微博、评论与登录 token; 当前页删空时回退一页
   ============================================================ */
async function zhang521DeleteUser(id, nickname) {
  var tip = '确定删除用户「' + (nickname || id) + '」吗? 其发布的微博与评论将一并删除, 且不可恢复!';
  if (!window.confirm(tip)) {
    return;
  }
  try {
    var json = await zhang521Http('/api/admin/user/' + id, { method: 'DELETE' });
    if (json.code !== 0) {
      zhang521Toast(json.message || '删除失败');
      return;
    }
    zhang521Toast('删除成功');
    var isLastOne = zhang521UserCache.length <= 1;
    if (isLastOne && zhang521UserState.page > 1) {
      zhang521UserState.page -= 1;
    }
    zhang521LoadUserList();
  } catch (err) {
    /* 网络异常: zhang521Http 已统一 toast */
  }
}

/* ============================================================
   十、表格操作事件委托(编辑 / 删除按钮)
   ============================================================ */
function zhang521BindTableActions() {
  document.getElementById('zhang521_user_tbody').addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) {
      return;
    }
    var id = Number(btn.getAttribute('data-id'));
    var item = zhang521UserCache.find(function (row) { return Number(row.id) === id; });
    if (btn.getAttribute('data-act') === 'edit') {
      if (item) {
        zhang521OpenUserModal(item);
      }
    } else {
      zhang521DeleteUser(id, item && item.nickname);
    }
  });
}

/* ============================================================
   十一、退出登录与初始化
   ============================================================ */
function zhang521Logout() {
  if (!window.confirm('确定退出后台管理系统吗?')) {
    return;
  }
  zhang521ClearToken();
  zhang521Toast('已退出登录');
  setTimeout(function () {
    window.location.href = 'admin-login.html';
  }, 500);
}

function zhang521InitUserPage() {
  zhang521BindUserSearch();
  zhang521BindTableActions();

  // 弹层: 取消 / 关闭按钮 / 点遮罩关闭 / 头像路径实时预览
  document.getElementById('zhang521_user_cancel').addEventListener('click', zhang521CloseUserModal);
  document.getElementById('zhang521_user_modal_close').addEventListener('click', zhang521CloseUserModal);
  document.getElementById('zhang521_user_modal_mask').addEventListener('click', zhang521CloseUserModal);
  document.getElementById('zhang521_user_avatar').addEventListener('input', zhang521RefreshAvatarPreview);
  document.getElementById('zhang521_user_avatar_preview')
    .addEventListener('error', function () {
      this.style.display = 'none';
    });
  document.getElementById('zhang521_user_form').addEventListener('submit', zhang521SubmitUser);

  document.getElementById('zhang521_logout_btn').addEventListener('click', zhang521Logout);

  zhang521LoadUserList();
}

zhang521InitUserPage();
