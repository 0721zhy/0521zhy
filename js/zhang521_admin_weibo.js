/**
 * 文件说明: 后台微博管理页脚本
 *          访问守卫 / 内容+话题关键字搜索 / 分页列表 /
 *          新增微博弹层(作者下拉来自用户列表) / 编辑回填弹层 / 删除二次确认(级联删评论)
 *          列表数据来源: GET /api/weibo/list(无关键字) 与 GET /api/weibo/search(有关键字),
 *          两接口均返回作者昵称头像与浏览量, 覆盖前台列表与详情主要内容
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
var zhang521WeiboState = { page: 1, size: 10, kw: '', total: 0 };
var zhang521WeiboCache = [];      // 当前页数据缓存(编辑回填用)
var zhang521EditingWeiboId = 0;   // 正在编辑的微博 id(0 表示新增)
var zhang521AuthorLoaded = false; // 作者下拉是否已加载(弹层共用, 只拉一次)

/* ============================================================
   三、列表加载: 有关键字走搜索接口, 否则走列表接口(均分页)
   ============================================================ */
async function zhang521LoadWeiboList() {
  var tbody = document.getElementById('zhang521_weibo_tbody');
  tbody.innerHTML = '<tr><td colspan="8">加载中...</td></tr>';

  var kw = zhang521WeiboState.kw;
  var path = kw
    ? '/api/weibo/search?kw=' + encodeURIComponent(kw) +
      '&page=' + zhang521WeiboState.page + '&size=' + zhang521WeiboState.size
    : '/api/weibo/list?page=' + zhang521WeiboState.page + '&size=' + zhang521WeiboState.size;

  try {
    var json = await zhang521Http(path);
    if (json.code !== 0) {
      tbody.innerHTML = '<tr><td colspan="8">' + zhang521EscapeHtml(json.message || '加载失败') + '</td></tr>';
      return;
    }
    var data = json.data || {};
    zhang521WeiboState.total = Number(data.total) || 0;
    zhang521WeiboCache = Array.isArray(data.list) ? data.list : [];
    zhang521RenderWeiboTable(zhang521WeiboCache);
    zhang521RenderWeiboPager();
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="8">网络请求失败, 请检查后端服务</td></tr>';
  }
}

/* ============================================================
   四、表格渲染: 所有动态内容经 zhang521EscapeHtml 转义防 XSS;
   头像/配图做 onerror 兜底(seed 数据存在历史 .png 路径, 文件不存在)
   ============================================================ */
function zhang521RenderWeiboTable(list) {
  var tbody = document.getElementById('zhang521_weibo_tbody');
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="8">暂无微博数据</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(function (item) {
    var avatar = zhang521EscapeHtml(item.avatar || 'images/avatar1.svg');
    var nickname = zhang521EscapeHtml(item.nickname || '微博用户');
    var image = String(item.image || '').trim();
    var topic = item.topic
      ? '<span class="zhang521_topic">#' + zhang521EscapeHtml(item.topic) + '#</span>'
      : '<span class="zhang521_page-info">无</span>';

    return '<tr>' +
      '<td>' + zhang521EscapeHtml(item.id) + '</td>' +
      '<td><img class="zhang521_admin-thumb" src="' + avatar + '" alt="' + nickname +
        '的头像" onerror="this.onerror=null;this.src=\'images/avatar1.svg\'"> ' + nickname + '</td>' +
      '<td class="zhang521_admin-ellipsis" title="' + zhang521EscapeHtml(item.content) + '">' +
        zhang521EscapeHtml(item.content) + '</td>' +
      '<td>' + (image
        ? '<img class="zhang521_admin-thumb" style="border-radius:6px" src="' + zhang521EscapeHtml(image) +
          '" alt="微博配图" onerror="this.style.display=\'none\'">'
        : '<span class="zhang521_page-info">无</span>') + '</td>' +
      '<td>' + topic + '</td>' +
      '<td>' + (Number(item.views) || 0) + '</td>' +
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
function zhang521RenderWeiboPager() {
  var totalPages = Math.max(1, Math.ceil(zhang521WeiboState.total / zhang521WeiboState.size));
  document.getElementById('zhang521_weibo_pager_info').textContent =
    '第 ' + zhang521WeiboState.page + ' / ' + totalPages + ' 页 · 共 ' + zhang521WeiboState.total + ' 条';
  document.getElementById('zhang521_weibo_prev').disabled = zhang521WeiboState.page <= 1;
  document.getElementById('zhang521_weibo_next').disabled = zhang521WeiboState.page >= totalPages;
}

/* ============================================================
   六、搜索绑定: 回车或点按钮 → 回到第 1 页重新加载
   ============================================================ */
function zhang521BindWeiboSearch() {
  var kwInput = document.getElementById('zhang521_weibo_kw');
  function doSearch() {
    zhang521WeiboState.kw = kwInput.value.trim();
    zhang521WeiboState.page = 1;
    zhang521LoadWeiboList();
  }
  kwInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      doSearch();
    }
  });
  document.getElementById('zhang521_weibo_search_btn').addEventListener('click', doSearch);
  document.getElementById('zhang521_weibo_prev').addEventListener('click', function () {
    if (zhang521WeiboState.page > 1) {
      zhang521WeiboState.page -= 1;
      zhang521LoadWeiboList();
    }
  });
  document.getElementById('zhang521_weibo_next').addEventListener('click', function () {
    var totalPages = Math.max(1, Math.ceil(zhang521WeiboState.total / zhang521WeiboState.size));
    if (zhang521WeiboState.page < totalPages) {
      zhang521WeiboState.page += 1;
      zhang521LoadWeiboList();
    }
  });
}

/* ============================================================
   七、作者下拉: GET /api/admin/user/list?size=100 拉取用户填充(仅新增时使用)
   ============================================================ */
async function zhang521LoadAuthorOptions() {
  if (zhang521AuthorLoaded) {
    return;
  }
  var select = document.getElementById('zhang521_weibo_author');
  try {
    var json = await zhang521Http('/api/admin/user/list?page=1&size=100');
    if (json.code !== 0) {
      select.innerHTML = '<option value="">用户列表加载失败</option>';
      return;
    }
    var list = (json.data && json.data.list) || [];
    select.innerHTML = '<option value="">请选择作者</option>' + list.map(function (user) {
      return '<option value="' + zhang521EscapeHtml(user.id) + '">' +
        zhang521EscapeHtml((user.nickname || user.username) + '(' + user.username + ')') +
        '</option>';
    }).join('');
    zhang521AuthorLoaded = true;
  } catch (err) {
    select.innerHTML = '<option value="">用户列表加载失败</option>';
  }
}

/* ============================================================
   八、弹层交互: 打开(mode 为 add / edit)与关闭
   ============================================================ */
function zhang521OpenWeiboModal(mode, item) {
  var modal = document.getElementById('zhang521_weibo_modal');
  var isEdit = mode === 'edit';
  zhang521EditingWeiboId = isEdit ? Number(item.id) : 0;
  document.getElementById('zhang521_weibo_modal_title').textContent = isEdit ? '编辑微博' : '新增微博';

  // 新增: 显示作者下拉; 编辑: 后端 PUT 不支持改作者, 展示只读文本
  document.getElementById('zhang521_weibo_author_item').hidden = isEdit;
  document.getElementById('zhang521_weibo_author_readonly').hidden = !isEdit;
  if (isEdit) {
    document.getElementById('zhang521_weibo_author_text').value = item.nickname || '微博用户';
  }

  document.getElementById('zhang521_weibo_content').value = isEdit ? (item.content || '') : '';
  document.getElementById('zhang521_weibo_image').value = isEdit ? String(item.image || '') : '';
  document.getElementById('zhang521_weibo_topic').value = isEdit ? String(item.topic || '') : '';
  zhang521RefreshImgPreview();

  modal.removeAttribute('hidden');
  if (isEdit) {
    zhang521AuthorLoaded = true; // 编辑态不触发下拉加载
  } else {
    zhang521LoadAuthorOptions();
  }
}

function zhang521CloseWeiboModal() {
  document.getElementById('zhang521_weibo_modal').setAttribute('hidden', '');
  zhang521EditingWeiboId = 0;
}

/* 配图输入变化时更新预览, 加载失败隐藏小图 */
function zhang521RefreshImgPreview() {
  var preview = document.getElementById('zhang521_weibo_img_preview');
  var path = document.getElementById('zhang521_weibo_image').value.trim();
  preview.style.display = '';
  preview.src = path || 'images/empty.svg';
}

/* ============================================================
   九、弹层提交: 新增走 POST /api/admin/weibo/add,
   编辑走 PUT /api/admin/weibo/:id(content/image/topic), 成功后刷新当前页
   ============================================================ */
async function zhang521SubmitWeibo(event) {
  event.preventDefault();
  var content = document.getElementById('zhang521_weibo_content').value.trim();
  if (!content) {
    zhang521Toast('微博内容不能为空');
    return;
  }
  var image = document.getElementById('zhang521_weibo_image').value.trim();
  var topic = document.getElementById('zhang521_weibo_topic').value.trim();

  try {
    var json;
    if (zhang521EditingWeiboId) {
      json = await zhang521Http('/api/admin/weibo/' + zhang521EditingWeiboId, {
        method: 'PUT',
        data: { content: content, image: image, topic: topic }
      });
    } else {
      var userId = parseInt(document.getElementById('zhang521_weibo_author').value, 10);
      if (!userId) {
        zhang521Toast('请选择微博作者');
        return;
      }
      json = await zhang521Http('/api/admin/weibo/add', {
        method: 'POST',
        data: { user_id: userId, content: content, image: image, topic: topic }
      });
    }
    if (json.code !== 0) {
      zhang521Toast(json.message || '保存失败');
      return;
    }
    zhang521Toast(zhang521EditingWeiboId ? '微博已更新' : '微博发布成功');
    zhang521CloseWeiboModal();
    zhang521LoadWeiboList();
  } catch (err) {
    /* 网络异常: zhang521Http 已统一 toast */
  }
}

/* ============================================================
   十、删除微博: confirm 二次确认 → DELETE /api/admin/weibo/:id;
   后端会级联删除该微博全部评论; 当前页删空时回退一页
   ============================================================ */
async function zhang521DeleteWeibo(id) {
  if (!window.confirm('确定删除这条微博(id=' + id + ')吗? 其下所有评论将一并删除, 且不可恢复!')) {
    return;
  }
  try {
    var json = await zhang521Http('/api/admin/weibo/' + id, { method: 'DELETE' });
    if (json.code !== 0) {
      zhang521Toast(json.message || '删除失败');
      return;
    }
    zhang521Toast('删除成功');
    var isLastOne = zhang521WeiboCache.length <= 1;
    if (isLastOne && zhang521WeiboState.page > 1) {
      zhang521WeiboState.page -= 1;
    }
    zhang521LoadWeiboList();
  } catch (err) {
    /* 网络异常: zhang521Http 已统一 toast */
  }
}

/* ============================================================
   十一、表格操作事件委托(编辑 / 删除按钮)
   ============================================================ */
function zhang521BindTableActions() {
  document.getElementById('zhang521_weibo_tbody').addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) {
      return;
    }
    var id = Number(btn.getAttribute('data-id'));
    var item = zhang521WeiboCache.find(function (row) { return Number(row.id) === id; });
    if (btn.getAttribute('data-act') === 'edit') {
      if (item) {
        zhang521OpenWeiboModal('edit', item);
      }
    } else {
      zhang521DeleteWeibo(id);
    }
  });
}

/* ============================================================
   十二、退出登录与初始化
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

function zhang521InitWeiboPage() {
  zhang521BindWeiboSearch();
  zhang521BindTableActions();

  // 预览小图加载失败(路径无效)时隐藏, 避免破图
  document.getElementById('zhang521_weibo_img_preview')
    .addEventListener('error', function () {
      this.style.display = 'none';
    });

  // 弹层: 新增 / 取消 / 关闭按钮 / 点遮罩关闭 / 输入配图路径实时预览
  document.getElementById('zhang521_weibo_add_btn').addEventListener('click', function () {
    zhang521OpenWeiboModal('add');
  });
  document.getElementById('zhang521_weibo_cancel').addEventListener('click', zhang521CloseWeiboModal);
  document.getElementById('zhang521_weibo_modal_close').addEventListener('click', zhang521CloseWeiboModal);
  document.getElementById('zhang521_weibo_modal_mask').addEventListener('click', zhang521CloseWeiboModal);
  document.getElementById('zhang521_weibo_image').addEventListener('input', zhang521RefreshImgPreview);
  document.getElementById('zhang521_weibo_form').addEventListener('submit', zhang521SubmitWeibo);

  document.getElementById('zhang521_logout_btn').addEventListener('click', zhang521Logout);

  zhang521LoadWeiboList();
}

zhang521InitWeiboPage();
