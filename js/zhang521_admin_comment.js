/**
 * 文件说明: 后台评论管理页脚本
 *          访问守卫 / 内容关键字搜索(后端 kw) + 所属微博 id 过滤(前端当前页过滤) /
 *          分页 / 编辑弹层(修改评论内容) / 删除二次确认
 *          数据: GET /api/admin/comment/list / PUT /api/admin/comment/:id / DELETE /api/admin/comment/:id
 *          说明: 后端列表接口仅支持 kw 参数, 故 weibo_id 过滤在当前页数据上本地完成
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
var zhang521CommentState = { page: 1, size: 10, kw: '', wid: '', total: 0 };
var zhang521CommentCache = [];    // 当前页数据缓存(编辑回填 + wid 本地过滤)
var zhang521EditingCommentId = 0; // 正在编辑的评论 id

/* ============================================================
   三、列表加载: GET /api/admin/comment/list?page&size&kw
   ============================================================ */
async function zhang521LoadCommentList() {
  var tbody = document.getElementById('zhang521_comment_tbody');
  tbody.innerHTML = '<tr><td colspan="6">加载中...</td></tr>';

  var kw = zhang521CommentState.kw;
  var path = '/api/admin/comment/list?page=' + zhang521CommentState.page +
    '&size=' + zhang521CommentState.size +
    (kw ? '&kw=' + encodeURIComponent(kw) : '');

  try {
    var json = await zhang521Http(path);
    if (json.code !== 0) {
      tbody.innerHTML = '<tr><td colspan="6">' + zhang521EscapeHtml(json.message || '加载失败') + '</td></tr>';
      return;
    }
    var data = json.data || {};
    zhang521CommentState.total = Number(data.total) || 0;
    zhang521CommentCache = Array.isArray(data.list) ? data.list : [];
    zhang521RenderCommentTable();
    zhang521RenderCommentPager();
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="6">网络请求失败, 请检查后端服务</td></tr>';
  }
}

/* ============================================================
   四、表格渲染: 先按 wid(所属微博 id)本地过滤当前页, 再拼接行;
   所有动态内容经 zhang521EscapeHtml 转义防 XSS
   ============================================================ */
function zhang521RenderCommentTable() {
  var tbody = document.getElementById('zhang521_comment_tbody');
  var wid = zhang521CommentState.wid;
  var list = zhang521CommentCache.filter(function (item) {
    return !wid || Number(item.weibo_id) === wid;
  });

  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="6">' +
      (wid && zhang521CommentCache.length ? '当前页无该微博(id=' + wid + ')的评论' : '暂无评论数据') +
      '</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(function (item) {
    return '<tr>' +
      '<td>' + zhang521EscapeHtml(item.id) + '</td>' +
      '<td class="zhang521_admin-ellipsis" title="' + zhang521EscapeHtml(item.content) + '">' +
        zhang521EscapeHtml(item.content) + '</td>' +
      '<td class="zhang521_admin-ellipsis" title="' + zhang521EscapeHtml(item.weibo_content) + '">' +
        '#' + zhang521EscapeHtml(item.weibo_id) + ' ' + zhang521EscapeHtml(item.weibo_content) + '</td>' +
      '<td>' + zhang521EscapeHtml(item.nickname || '微博用户') + '</td>' +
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
function zhang521RenderCommentPager() {
  var totalPages = Math.max(1, Math.ceil(zhang521CommentState.total / zhang521CommentState.size));
  document.getElementById('zhang521_comment_pager_info').textContent =
    '第 ' + zhang521CommentState.page + ' / ' + totalPages + ' 页 · 共 ' + zhang521CommentState.total + ' 条';
  document.getElementById('zhang521_comment_prev').disabled = zhang521CommentState.page <= 1;
  document.getElementById('zhang521_comment_next').disabled = zhang521CommentState.page >= totalPages;
}

/* ============================================================
   六、搜索与翻页绑定:
   kw 回车或点按钮 → 回到第 1 页重新请求;
   wid 输入变化 → 仅对当前页数据本地过滤(防抖)
   ============================================================ */
function zhang521BindCommentSearch() {
  var kwInput = document.getElementById('zhang521_comment_kw');
  var widInput = document.getElementById('zhang521_comment_wid');

  function doSearch() {
    zhang521CommentState.kw = kwInput.value.trim();
    zhang521CommentState.page = 1;
    zhang521LoadCommentList();
  }
  kwInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      doSearch();
    }
  });
  document.getElementById('zhang521_comment_search_btn').addEventListener('click', doSearch);

  // weibo_id 过滤: 输入防抖后本地重渲染, 不重新请求
  widInput.addEventListener('input', zhang521Debounce(function () {
    var value = widInput.value.trim();
    zhang521CommentState.wid = value ? parseInt(value, 10) || 0 : 0;
    zhang521RenderCommentTable();
  }, 300));

  document.getElementById('zhang521_comment_prev').addEventListener('click', function () {
    if (zhang521CommentState.page > 1) {
      zhang521CommentState.page -= 1;
      zhang521LoadCommentList();
    }
  });
  document.getElementById('zhang521_comment_next').addEventListener('click', function () {
    var totalPages = Math.max(1, Math.ceil(zhang521CommentState.total / zhang521CommentState.size));
    if (zhang521CommentState.page < totalPages) {
      zhang521CommentState.page += 1;
      zhang521LoadCommentList();
    }
  });
}

/* ============================================================
   七、编辑弹层: 回填所属微博/评论人(只读)与评论内容
   ============================================================ */
function zhang521OpenCommentModal(item) {
  zhang521EditingCommentId = Number(item.id);
  document.getElementById('zhang521_comment_meta').value =
    '微博#' + item.weibo_id + ' · 评论人: ' + (item.nickname || '微博用户');
  document.getElementById('zhang521_comment_content').value = String(item.content || '');
  document.getElementById('zhang521_comment_modal').removeAttribute('hidden');
}

function zhang521CloseCommentModal() {
  document.getElementById('zhang521_comment_modal').setAttribute('hidden', '');
  zhang521EditingCommentId = 0;
}

/* ============================================================
   八、弹层提交: PUT /api/admin/comment/:id {content}, 成功后刷新当前页
   ============================================================ */
async function zhang521SubmitComment(event) {
  event.preventDefault();
  var content = document.getElementById('zhang521_comment_content').value.trim();
  if (!content) {
    zhang521Toast('评论内容不能为空');
    return;
  }
  try {
    var json = await zhang521Http('/api/admin/comment/' + zhang521EditingCommentId, {
      method: 'PUT',
      data: { content: content }
    });
    if (json.code !== 0) {
      zhang521Toast(json.message || '保存失败');
      return;
    }
    zhang521Toast('评论已更新');
    zhang521CloseCommentModal();
    zhang521LoadCommentList();
  } catch (err) {
    /* 网络异常: zhang521Http 已统一 toast */
  }
}

/* ============================================================
   九、删除评论: confirm 二次确认 → DELETE /api/admin/comment/:id;
   当前页删空时回退一页
   ============================================================ */
async function zhang521DeleteComment(id) {
  if (!window.confirm('确定删除这条评论(id=' + id + ')吗? 删除后不可恢复!')) {
    return;
  }
  try {
    var json = await zhang521Http('/api/admin/comment/' + id, { method: 'DELETE' });
    if (json.code !== 0) {
      zhang521Toast(json.message || '删除失败');
      return;
    }
    zhang521Toast('删除成功');
    var visibleCount = zhang521CommentCache.filter(function (item) {
      return !zhang521CommentState.wid || Number(item.weibo_id) === zhang521CommentState.wid;
    }).length;
    if (visibleCount <= 1 && zhang521CommentState.page > 1) {
      zhang521CommentState.page -= 1;
    }
    zhang521LoadCommentList();
  } catch (err) {
    /* 网络异常: zhang521Http 已统一 toast */
  }
}

/* ============================================================
   十、表格操作事件委托(编辑 / 删除按钮)
   ============================================================ */
function zhang521BindTableActions() {
  document.getElementById('zhang521_comment_tbody').addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) {
      return;
    }
    var id = Number(btn.getAttribute('data-id'));
    var item = zhang521CommentCache.find(function (row) { return Number(row.id) === id; });
    if (btn.getAttribute('data-act') === 'edit') {
      if (item) {
        zhang521OpenCommentModal(item);
      }
    } else {
      zhang521DeleteComment(id);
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

function zhang521InitCommentPage() {
  zhang521BindCommentSearch();
  zhang521BindTableActions();

  // 弹层: 取消 / 关闭按钮 / 点遮罩关闭
  document.getElementById('zhang521_comment_cancel').addEventListener('click', zhang521CloseCommentModal);
  document.getElementById('zhang521_comment_modal_close').addEventListener('click', zhang521CloseCommentModal);
  document.getElementById('zhang521_comment_modal_mask').addEventListener('click', zhang521CloseCommentModal);
  document.getElementById('zhang521_comment_form').addEventListener('submit', zhang521SubmitComment);

  document.getElementById('zhang521_logout_btn').addEventListener('click', zhang521Logout);

  zhang521LoadCommentList();
}

zhang521InitCommentPage();
