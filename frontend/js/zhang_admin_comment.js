/**
 * 文件说明: 后台评论管理页脚本
 *          访问守卫 / 内容关键字搜索(后端 kw) + 所属微博 id 过滤(前端当前页过滤) /
 *          分页 / 新增弹层(微博ID+用户ID+评论内容) / 编辑弹层(修改评论内容) / 删除二次确认
 *          数据: GET /api/admin/comment/list / POST /api/admin/comment/add /
 *                PUT /api/admin/comment/:id / DELETE /api/admin/comment/:id
 *          说明: 后端列表接口仅支持 kw 参数, 故 weibo_id 过滤在当前页数据上本地完成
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
var zhangCommentState = { page: 1, size: 10, kw: '', wid: '', total: 0 };
var zhangCommentCache = [];    // 当前页数据缓存(编辑回填 + wid 本地过滤)
var zhangEditingCommentId = 0; // 正在编辑的评论 id

/* ============================================================
   三、列表加载: GET /api/admin/comment/list?page&size&kw
   ============================================================ */
async function zhangLoadCommentList() {
  var tbody = document.getElementById('zhang_comment_tbody');
  tbody.innerHTML = '<tr><td colspan="6">加载中...</td></tr>';

  var kw = zhangCommentState.kw;
  var path = '/api/admin/comment/list?page=' + zhangCommentState.page +
    '&size=' + zhangCommentState.size +
    (kw ? '&kw=' + encodeURIComponent(kw) : '');

  try {
    var json = await zhangHttp(path);
    if (json.code !== 0) {
      tbody.innerHTML = '<tr><td colspan="6">' + zhangEscapeHtml(json.msg || '加载失败') + '</td></tr>';
      return;
    }
    var data = json.data || {};
    zhangCommentState.total = Number(data.total) || 0;
    zhangCommentCache = Array.isArray(data.list) ? data.list : [];
    zhangRenderCommentTable();
    zhangRenderCommentPager();
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="6">网络请求失败, 请检查后端服务</td></tr>';
  }
}

/* ============================================================
   四、表格渲染: 先按 wid(所属微博 id)本地过滤当前页, 再拼接行;
   所有动态内容经 zhangEscapeHtml 转义防 XSS
   ============================================================ */
function zhangRenderCommentTable() {
  var tbody = document.getElementById('zhang_comment_tbody');
  var wid = zhangCommentState.wid;
  var list = zhangCommentCache.filter(function (item) {
    return !wid || Number(item.weibo_id) === wid;
  });

  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="6">' +
      (wid && zhangCommentCache.length ? '当前页无该微博(id=' + wid + ')的评论' : '暂无评论数据') +
      '</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(function (item) {
    return '<tr>' +
      '<td>' + zhangEscapeHtml(item.id) + '</td>' +
      '<td class="zhang_admin-ellipsis" title="' + zhangEscapeHtml(item.content) + '">' +
        zhangEscapeHtml(item.content) + '</td>' +
      '<td class="zhang_admin-ellipsis" title="' + zhangEscapeHtml(item.weibo_content) + '">' +
        '#' + zhangEscapeHtml(item.weibo_id) + ' ' + zhangEscapeHtml(item.weibo_content) + '</td>' +
      '<td>' + zhangEscapeHtml(item.nickname || '微博用户') + '</td>' +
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
function zhangRenderCommentPager() {
  var totalPages = Math.max(1, Math.ceil(zhangCommentState.total / zhangCommentState.size));
  document.getElementById('zhang_comment_pager_info').textContent =
    '第 ' + zhangCommentState.page + ' / ' + totalPages + ' 页 · 共 ' + zhangCommentState.total + ' 条';
  document.getElementById('zhang_comment_prev').disabled = zhangCommentState.page <= 1;
  document.getElementById('zhang_comment_next').disabled = zhangCommentState.page >= totalPages;
}

/* ============================================================
   六、搜索与翻页绑定:
   kw 回车或点按钮 → 回到第 1 页重新请求;
   wid 输入变化 → 仅对当前页数据本地过滤(防抖)
   ============================================================ */
function zhangBindCommentSearch() {
  var kwInput = document.getElementById('zhang_comment_kw');
  var widInput = document.getElementById('zhang_comment_wid');

  function doSearch() {
    zhangCommentState.kw = kwInput.value.trim();
    zhangCommentState.page = 1;
    zhangLoadCommentList();
  }
  kwInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      doSearch();
    }
  });
  document.getElementById('zhang_comment_search_btn').addEventListener('click', doSearch);

  // weibo_id 过滤: 输入防抖后本地重渲染, 不重新请求
  widInput.addEventListener('input', zhangDebounce(function () {
    var value = widInput.value.trim();
    zhangCommentState.wid = value ? parseInt(value, 10) || 0 : 0;
    zhangRenderCommentTable();
  }, 300));

  document.getElementById('zhang_comment_prev').addEventListener('click', function () {
    if (zhangCommentState.page > 1) {
      zhangCommentState.page -= 1;
      zhangLoadCommentList();
    }
  });
  document.getElementById('zhang_comment_next').addEventListener('click', function () {
    var totalPages = Math.max(1, Math.ceil(zhangCommentState.total / zhangCommentState.size));
    if (zhangCommentState.page < totalPages) {
      zhangCommentState.page += 1;
      zhangLoadCommentList();
    }
  });
}

/* ============================================================
   七、编辑弹层: 回填所属微博/评论人(只读)与评论内容
   ============================================================ */
function zhangOpenCommentModal(item) {
  zhangEditingCommentId = Number(item.id);
  document.getElementById('zhang_comment_meta').value =
    '微博#' + item.weibo_id + ' · 评论人: ' + (item.nickname || '微博用户');
  document.getElementById('zhang_comment_content').value = String(item.content || '');
  document.getElementById('zhang_comment_modal').removeAttribute('hidden');
}

function zhangCloseCommentModal() {
  document.getElementById('zhang_comment_modal').setAttribute('hidden', '');
  zhangEditingCommentId = 0;
}

/* ============================================================
   八、新增评论弹层: 打开时清空表单;
   提交 POST /api/admin/comment/add {weibo_id, user_id, content}
   ============================================================ */
function zhangOpenCommentAddModal() {
  document.getElementById('zhang_comment_add_wid').value = '';
  document.getElementById('zhang_comment_add_uid').value = '';
  document.getElementById('zhang_comment_add_content').value = '';
  document.getElementById('zhang_comment_add_modal').removeAttribute('hidden');
}

function zhangCloseCommentAddModal() {
  document.getElementById('zhang_comment_add_modal').setAttribute('hidden', '');
}

async function zhangSubmitCommentAdd(event) {
  event.preventDefault();
  var wid = parseInt(document.getElementById('zhang_comment_add_wid').value, 10);
  var uid = parseInt(document.getElementById('zhang_comment_add_uid').value, 10);
  var content = document.getElementById('zhang_comment_add_content').value.trim();

  if (!wid) {
    zhangToast('请输入微博ID');
    return;
  }
  if (!uid) {
    zhangToast('请输入用户ID');
    return;
  }
  if (!content) {
    zhangToast('评论内容不能为空');
    return;
  }

  try {
    var json = await zhangHttp('/api/admin/comment/add', {
      method: 'POST',
      data: { weibo_id: wid, user_id: uid, content: content }
    });
    if (json.code !== 0) {
      zhangToast(json.msg || '新增失败');
      return;
    }
    zhangToast('评论已新增');
    zhangCloseCommentAddModal();
    zhangLoadCommentList();
  } catch (err) {
    /* 网络异常: zhangHttp 已统一 toast */
  }
}

/* ============================================================
   九、弹层提交: PUT /api/admin/comment/:id {content}, 成功后刷新当前页
   ============================================================ */
async function zhangSubmitComment(event) {
  event.preventDefault();
  var content = document.getElementById('zhang_comment_content').value.trim();
  if (!content) {
    zhangToast('评论内容不能为空');
    return;
  }
  try {
    var json = await zhangHttp('/api/admin/comment/' + zhangEditingCommentId, {
      method: 'PUT',
      data: { content: content }
    });
    if (json.code !== 0) {
      zhangToast(json.msg || '保存失败');
      return;
    }
    zhangToast('评论已更新');
    zhangCloseCommentModal();
    zhangLoadCommentList();
  } catch (err) {
    /* 网络异常: zhangHttp 已统一 toast */
  }
}

/* ============================================================
   十、删除评论: confirm 二次确认 → DELETE /api/admin/comment/:id;
   当前页删空时回退一页
   ============================================================ */
async function zhangDeleteComment(id) {
  if (!window.confirm('确定删除这条评论(id=' + id + ')吗? 删除后不可恢复!')) {
    return;
  }
  try {
    var json = await zhangHttp('/api/admin/comment/' + id, { method: 'DELETE' });
    if (json.code !== 0) {
      zhangToast(json.msg || '删除失败');
      return;
    }
    zhangToast('删除成功');
    var visibleCount = zhangCommentCache.filter(function (item) {
      return !zhangCommentState.wid || Number(item.weibo_id) === zhangCommentState.wid;
    }).length;
    if (visibleCount <= 1 && zhangCommentState.page > 1) {
      zhangCommentState.page -= 1;
    }
    zhangLoadCommentList();
  } catch (err) {
    /* 网络异常: zhangHttp 已统一 toast */
  }
}

/* ============================================================
   十一、表格操作事件委托(编辑 / 删除按钮)
   ============================================================ */
function zhangBindTableActions() {
  document.getElementById('zhang_comment_tbody').addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) {
      return;
    }
    var id = Number(btn.getAttribute('data-id'));
    var item = zhangCommentCache.find(function (row) { return Number(row.id) === id; });
    if (btn.getAttribute('data-act') === 'edit') {
      if (item) {
        zhangOpenCommentModal(item);
      }
    } else {
      zhangDeleteComment(id);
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

function zhangInitCommentPage() {
  zhangBindCommentSearch();
  zhangBindTableActions();

  // 弹层: 取消 / 关闭按钮 / 点遮罩关闭
  document.getElementById('zhang_comment_cancel').addEventListener('click', zhangCloseCommentModal);
  document.getElementById('zhang_comment_modal_close').addEventListener('click', zhangCloseCommentModal);
  document.getElementById('zhang_comment_modal_mask').addEventListener('click', zhangCloseCommentModal);
  document.getElementById('zhang_comment_form').addEventListener('submit', zhangSubmitComment);

  // 新增弹层: 打开 / 取消 / 关闭 / 点遮罩关闭
  document.getElementById('zhang_comment_add_btn').addEventListener('click', zhangOpenCommentAddModal);
  document.getElementById('zhang_comment_add_cancel').addEventListener('click', zhangCloseCommentAddModal);
  document.getElementById('zhang_comment_add_close').addEventListener('click', zhangCloseCommentAddModal);
  document.getElementById('zhang_comment_add_mask').addEventListener('click', zhangCloseCommentAddModal);
  document.getElementById('zhang_comment_add_form').addEventListener('submit', zhangSubmitCommentAdd);

  document.getElementById('zhang_logout_btn').addEventListener('click', zhangLogout);

  zhangLoadCommentList();
}

zhangInitCommentPage();
