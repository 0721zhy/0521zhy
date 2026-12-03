/**
 * 文件说明: 后台微博管理页脚本
 *          访问守卫 / 内容+话题关键字搜索 / 分页列表 /
 *          新增微博弹层(作者下拉来自用户列表) / 编辑回填弹层 / 删除二次确认(级联删评论)
 *          列表数据来源: GET /api/weibo/list(无关键字) 与 GET /api/weibo/search(有关键字),
 *          两接口均返回作者昵称头像与浏览量, 覆盖前台列表与详情主要内容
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
var zhangWeiboState = { page: 1, size: 10, kw: '', total: 0 };
var zhangWeiboCache = [];      // 当前页数据缓存(编辑回填用)
var zhangEditingWeiboId = 0;   // 正在编辑的微博 id(0 表示新增)
var zhangAuthorLoaded = false; // 作者下拉是否已加载(弹层共用, 只拉一次)

/* ============================================================
   三、列表加载: 有关键字走搜索接口, 否则走列表接口(均分页)
   ============================================================ */
async function zhangLoadWeiboList() {
  var tbody = document.getElementById('zhang_weibo_tbody');
  tbody.innerHTML = '<tr><td colspan="8">加载中...</td></tr>';

  var kw = zhangWeiboState.kw;
  var path = kw
    ? '/api/weibo/search?kw=' + encodeURIComponent(kw) +
      '&page=' + zhangWeiboState.page + '&size=' + zhangWeiboState.size
    : '/api/weibo/list?page=' + zhangWeiboState.page + '&size=' + zhangWeiboState.size;

  try {
    var json = await zhangHttp(path);
    if (json.code !== 0) {
      tbody.innerHTML = '<tr><td colspan="8">' + zhangEscapeHtml(json.msg || '加载失败') + '</td></tr>';
      return;
    }
    var data = json.data || {};
    zhangWeiboState.total = Number(data.total) || 0;
    zhangWeiboCache = Array.isArray(data.list) ? data.list : [];
    zhangRenderWeiboTable(zhangWeiboCache);
    zhangRenderWeiboPager();
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="8">网络请求失败, 请检查后端服务</td></tr>';
  }
}

/* ============================================================
   四、表格渲染: 所有动态内容经 zhangEscapeHtml 转义防 XSS;
   头像/配图做 onerror 兜底(seed 数据存在历史 .png 路径, 文件不存在)
   ============================================================ */
function zhangRenderWeiboTable(list) {
  var tbody = document.getElementById('zhang_weibo_tbody');
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="8">暂无微博数据</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(function (item) {
    var avatar = zhangEscapeHtml(item.avatar || 'images/avatar1.svg');
    var nickname = zhangEscapeHtml(item.nickname || '微博用户');
    var image = String(item.image || '').trim();
    var topic = item.topic
      ? '<span class="zhang_topic">#' + zhangEscapeHtml(item.topic) + '#</span>'
      : '<span class="zhang_page-info">无</span>';

    return '<tr>' +
      '<td>' + zhangEscapeHtml(item.id) + '</td>' +
      '<td><img class="zhang_admin-thumb" src="' + avatar + '" alt="' + nickname +
        '的头像" onerror="this.onerror=null;this.src=\'images/avatar1.svg\'"> ' + nickname + '</td>' +
      '<td class="zhang_admin-ellipsis" title="' + zhangEscapeHtml(item.content) + '">' +
        zhangEscapeHtml(item.content) + '</td>' +
      '<td>' + (image
        ? '<img class="zhang_admin-thumb" style="border-radius:6px" src="' + zhangEscapeHtml(image) +
          '" alt="微博配图" onerror="this.style.display=\'none\'">'
        : '<span class="zhang_page-info">无</span>') + '</td>' +
      '<td>' + topic + '</td>' +
      '<td>' + (Number(item.views) || 0) + '</td>' +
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
function zhangRenderWeiboPager() {
  var totalPages = Math.max(1, Math.ceil(zhangWeiboState.total / zhangWeiboState.size));
  document.getElementById('zhang_weibo_pager_info').textContent =
    '第 ' + zhangWeiboState.page + ' / ' + totalPages + ' 页 · 共 ' + zhangWeiboState.total + ' 条';
  document.getElementById('zhang_weibo_prev').disabled = zhangWeiboState.page <= 1;
  document.getElementById('zhang_weibo_next').disabled = zhangWeiboState.page >= totalPages;
}

/* ============================================================
   六、搜索绑定: 回车或点按钮 → 回到第 1 页重新加载
   ============================================================ */
function zhangBindWeiboSearch() {
  var kwInput = document.getElementById('zhang_weibo_kw');
  function doSearch() {
    zhangWeiboState.kw = kwInput.value.trim();
    zhangWeiboState.page = 1;
    zhangLoadWeiboList();
  }
  kwInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      doSearch();
    }
  });
  document.getElementById('zhang_weibo_search_btn').addEventListener('click', doSearch);
  document.getElementById('zhang_weibo_prev').addEventListener('click', function () {
    if (zhangWeiboState.page > 1) {
      zhangWeiboState.page -= 1;
      zhangLoadWeiboList();
    }
  });
  document.getElementById('zhang_weibo_next').addEventListener('click', function () {
    var totalPages = Math.max(1, Math.ceil(zhangWeiboState.total / zhangWeiboState.size));
    if (zhangWeiboState.page < totalPages) {
      zhangWeiboState.page += 1;
      zhangLoadWeiboList();
    }
  });
}

/* ============================================================
   七、作者下拉: GET /api/admin/user/list?size=100 拉取用户填充(仅新增时使用)
   ============================================================ */
async function zhangLoadAuthorOptions() {
  if (zhangAuthorLoaded) {
    return;
  }
  var select = document.getElementById('zhang_weibo_author');
  try {
    var json = await zhangHttp('/api/admin/user/list?page=1&size=100');
    if (json.code !== 0) {
      select.innerHTML = '<option value="">用户列表加载失败</option>';
      return;
    }
    var list = (json.data && json.data.list) || [];
    select.innerHTML = '<option value="">请选择作者</option>' + list.map(function (user) {
      return '<option value="' + zhangEscapeHtml(user.id) + '">' +
        zhangEscapeHtml((user.nickname || user.username) + '(' + user.username + ')') +
        '</option>';
    }).join('');
    zhangAuthorLoaded = true;
  } catch (err) {
    select.innerHTML = '<option value="">用户列表加载失败</option>';
  }
}

/* ============================================================
   八、弹层交互: 打开(mode 为 add / edit)与关闭
   ============================================================ */
function zhangOpenWeiboModal(mode, item) {
  var modal = document.getElementById('zhang_weibo_modal');
  var isEdit = mode === 'edit';
  zhangEditingWeiboId = isEdit ? Number(item.id) : 0;
  document.getElementById('zhang_weibo_modal_title').textContent = isEdit ? '编辑微博' : '新增微博';

  // 新增: 显示作者下拉; 编辑: 后端 PUT 不支持改作者, 展示只读文本
  document.getElementById('zhang_weibo_author_item').hidden = isEdit;
  document.getElementById('zhang_weibo_author_readonly').hidden = !isEdit;
  if (isEdit) {
    document.getElementById('zhang_weibo_author_text').value = item.nickname || '微博用户';
  }

  document.getElementById('zhang_weibo_content').value = isEdit ? (item.content || '') : '';
  document.getElementById('zhang_weibo_image').value = isEdit ? String(item.image || '') : '';
  document.getElementById('zhang_weibo_topic').value = isEdit ? String(item.topic || '') : '';
  zhangRefreshImgPreview();

  modal.removeAttribute('hidden');
  if (isEdit) {
    zhangAuthorLoaded = true; // 编辑态不触发下拉加载
  } else {
    zhangLoadAuthorOptions();
  }
}

function zhangCloseWeiboModal() {
  document.getElementById('zhang_weibo_modal').setAttribute('hidden', '');
  zhangEditingWeiboId = 0;
}

/* 配图输入变化时更新预览, 加载失败隐藏小图 */
function zhangRefreshImgPreview() {
  var preview = document.getElementById('zhang_weibo_img_preview');
  var path = document.getElementById('zhang_weibo_image').value.trim();
  preview.style.display = '';
  preview.src = path || 'images/empty.svg';
}

/* ============================================================
   九、弹层提交: 新增走 POST /api/admin/weibo/add,
   编辑走 PUT /api/admin/weibo/:id(content/image/topic), 成功后刷新当前页
   ============================================================ */
async function zhangSubmitWeibo(event) {
  event.preventDefault();
  var content = document.getElementById('zhang_weibo_content').value.trim();
  if (!content) {
    zhangToast('微博内容不能为空');
    return;
  }
  var image = document.getElementById('zhang_weibo_image').value.trim();
  var topic = document.getElementById('zhang_weibo_topic').value.trim();

  try {
    var json;
    if (zhangEditingWeiboId) {
      json = await zhangHttp('/api/admin/weibo/' + zhangEditingWeiboId, {
        method: 'PUT',
        data: { content: content, image: image, topic: topic }
      });
    } else {
      var userId = parseInt(document.getElementById('zhang_weibo_author').value, 10);
      if (!userId) {
        zhangToast('请选择微博作者');
        return;
      }
      json = await zhangHttp('/api/admin/weibo/add', {
        method: 'POST',
        data: { user_id: userId, content: content, image: image, topic: topic }
      });
    }
    if (json.code !== 0) {
      zhangToast(json.msg || '保存失败');
      return;
    }
    zhangToast(zhangEditingWeiboId ? '微博已更新' : '微博发布成功');
    zhangCloseWeiboModal();
    zhangLoadWeiboList();
  } catch (err) {
    /* 网络异常: zhangHttp 已统一 toast */
  }
}

/* ============================================================
   十、删除微博: confirm 二次确认 → DELETE /api/admin/weibo/:id;
   后端会级联删除该微博全部评论; 当前页删空时回退一页
   ============================================================ */
async function zhangDeleteWeibo(id) {
  if (!window.confirm('确定删除这条微博(id=' + id + ')吗? 其下所有评论将一并删除, 且不可恢复!')) {
    return;
  }
  try {
    var json = await zhangHttp('/api/admin/weibo/' + id, { method: 'DELETE' });
    if (json.code !== 0) {
      zhangToast(json.msg || '删除失败');
      return;
    }
    zhangToast('删除成功');
    var isLastOne = zhangWeiboCache.length <= 1;
    if (isLastOne && zhangWeiboState.page > 1) {
      zhangWeiboState.page -= 1;
    }
    zhangLoadWeiboList();
  } catch (err) {
    /* 网络异常: zhangHttp 已统一 toast */
  }
}

/* ============================================================
   十一、表格操作事件委托(编辑 / 删除按钮)
   ============================================================ */
function zhangBindTableActions() {
  document.getElementById('zhang_weibo_tbody').addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) {
      return;
    }
    var id = Number(btn.getAttribute('data-id'));
    var item = zhangWeiboCache.find(function (row) { return Number(row.id) === id; });
    if (btn.getAttribute('data-act') === 'edit') {
      if (item) {
        zhangOpenWeiboModal('edit', item);
      }
    } else {
      zhangDeleteWeibo(id);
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

function zhangInitWeiboPage() {
  zhangBindWeiboSearch();
  zhangBindTableActions();

  // 预览小图加载失败(路径无效)时隐藏, 避免破图
  document.getElementById('zhang_weibo_img_preview')
    .addEventListener('error', function () {
      this.style.display = 'none';
    });

  // 弹层: 新增 / 取消 / 关闭按钮 / 点遮罩关闭 / 输入配图路径实时预览
  document.getElementById('zhang_weibo_add_btn').addEventListener('click', function () {
    zhangOpenWeiboModal('add');
  });
  document.getElementById('zhang_weibo_cancel').addEventListener('click', zhangCloseWeiboModal);
  document.getElementById('zhang_weibo_modal_close').addEventListener('click', zhangCloseWeiboModal);
  document.getElementById('zhang_weibo_modal_mask').addEventListener('click', zhangCloseWeiboModal);
  document.getElementById('zhang_weibo_image').addEventListener('input', zhangRefreshImgPreview);
  document.getElementById('zhang_weibo_form').addEventListener('submit', zhangSubmitWeibo);

  document.getElementById('zhang_logout_btn').addEventListener('click', zhangLogout);

  zhangLoadWeiboList();
}

zhangInitWeiboPage();
