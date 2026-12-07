/**
 * 文件说明: 私信页脚本——会话列表渲染 / 会话切换 / 本地发送文本消息 / 联系人搜索
 *          依赖: js/zhang_common.js(zhangEscapeHtml)
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.12.07 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、会话数据(含一条图片消息, 使用本地真实照片)
   ============================================================ */
var ZHANG_MSG_CONVERSATIONS = [
  {
    id: 'travel',
    name: '旅游笔记',
    avatar: 'images/real/avatar4.jpg',
    profile: 'list.html?topic=旅行日记',
    state: '在线',
    unread: 2,
    time: '10:24',
    messages: [
      { from: 'them', text: '早上好！周末滨海路骑行活动还去吗？', time: '09:58' },
      { from: 'me', text: '去的，我准备八点从东门出发。', time: '10:02' },
      { from: 'them', text: '给你看下我昨天拍的海边日落，路线就沿着这条海岸线。', time: '10:10' },
      { from: 'them', image: 'images/media/photo7.jpg', time: '10:10' },
      { from: 'me', text: '太出片了，记得带上长焦镜头。', time: '10:18' },
      { from: 'them', text: '收到，那周六见～', time: '10:24' }
    ]
  },
  {
    id: 'photo',
    name: '摄影手记',
    avatar: 'images/real/avatar12.jpg',
    profile: 'list.html?topic=旅行日记',
    state: '离线',
    unread: 1,
    time: '昨天',
    messages: [
      { from: 'them', text: '上次那组银杏照片的原图发你了，注意查收。', time: '昨天 18:20' },
      { from: 'me', text: '谢谢！色调我很喜欢，是用 Lightroom 调的吗？', time: '昨天 18:31' },
      { from: 'them', text: '对，主要是压高光、提一点阴影，我整理个预设给你。', time: '昨天 18:33' }
    ]
  },
  {
    id: 'food',
    name: '美食侦探小王',
    avatar: 'images/real/avatar3.jpg',
    profile: 'list.html?topic=美食探店',
    state: '在线',
    unread: 0,
    time: '周一',
    messages: [
      { from: 'them', text: '巷子里那家小馆我替你去试了，招牌是手作汤面。', time: '周一 12:08' },
      { from: 'me', text: '排队长不长？周末想带朋友去。', time: '周一 12:15' },
      { from: 'them', text: '中午要等二十分钟，建议错峰。', time: '周一 12:17' }
    ]
  },
  {
    id: 'tech',
    name: '数码老张',
    avatar: 'images/real/avatar7.jpg',
    profile: 'list.html?topic=数码科技',
    state: '在线',
    unread: 0,
    time: '12-05',
    messages: [
      { from: 'them', text: '新到的折叠屏借你体验一周，记得写点感受。', time: '12-05 09:40' },
      { from: 'me', text: '好，正好测试一下续航和铰链手感。', time: '12-05 09:52' }
    ]
  }
];

var zhangMsgActive = ZHANG_MSG_CONVERSATIONS[0].id;

/* ============================================================
   二、渲染会话列表
   ============================================================ */
function zhangMsgRenderConv() {
  var box = document.getElementById('zhang_msg-conv');
  if (!box) {
    return;
  }
  var keyword = (document.getElementById('zhang_msg-search').value || '').trim();
  box.innerHTML = ZHANG_MSG_CONVERSATIONS.filter(function (item) {
    return !keyword || item.name.indexOf(keyword) !== -1;
  }).map(function (item) {
    var last = item.messages[item.messages.length - 1];
    var preview = last.image ? '[图片]' : last.text;
    var active = item.id === zhangMsgActive ? ' zhang_pc-msg__conv-item--active' : '';
    var badge = item.unread ? '<span class="zhang_pc-msg__conv-badge">' + item.unread + '</span>' : '';
    return '<li class="zhang_pc-msg__conv-item' + active + '" data-id="' + item.id + '">' +
      '<img class="zhang_pc-msg__conv-avatar" src="' + item.avatar + '" alt="' + zhangEscapeHtml(item.name) + '头像">' +
      '<div class="zhang_pc-msg__conv-main">' +
      '<p class="zhang_pc-msg__conv-top"><strong>' + zhangEscapeHtml(item.name) + '</strong>' +
      '<time>' + item.time + '</time></p>' +
      '<p class="zhang_pc-msg__conv-preview">' + zhangEscapeHtml(preview) + '</p>' +
      '</div>' + badge + '</li>';
  }).join('') || '<li class="zhang_pc-msg__conv-empty">没有找到联系人</li>';
}

/* ============================================================
   三、渲染聊天窗口
   ============================================================ */
function zhangMsgRenderChat() {
  var conv = zhangMsgGetActive();
  if (!conv) {
    return;
  }
  document.getElementById('zhang_msg-avatar').src = conv.avatar;
  document.getElementById('zhang_msg-avatar').alt = conv.name + '头像';
  document.getElementById('zhang_msg-name').textContent = conv.name;
  document.getElementById('zhang_msg-state').textContent = conv.state;
  document.getElementById('zhang_msg-profile').href = conv.profile;

  var box = document.getElementById('zhang_msg-bubbles');
  box.innerHTML = conv.messages.map(function (item) {
    var body = item.image
      ? '<img class="zhang_pc-msg__image" src="' + item.image + '" alt="聊天图片">'
      : zhangEscapeHtml(item.text);
    return '<div class="zhang_pc-msg__row zhang_pc-msg__row--' + item.from + '">' +
      (item.from === 'them'
        ? '<img class="zhang_pc-msg__bubble-avatar" src="' + conv.avatar + '" alt="">'
        : '') +
      '<div class="zhang_pc-msg__bubble">' + body +
      '<time>' + item.time + '</time></div></div>';
  }).join('');
  // 图片消息加载后会改变高度, 渲染完成后再滚动到底部
  box.scrollTop = box.scrollHeight;
  setTimeout(function () {
    box.scrollTop = box.scrollHeight;
  }, 80);
}

function zhangMsgGetActive() {
  return ZHANG_MSG_CONVERSATIONS.filter(function (item) {
    return item.id === zhangMsgActive;
  })[0];
}

/* ============================================================
   四、事件绑定: 切换会话 / 搜索 / 发送
   ============================================================ */
function zhangMsgBind() {
  var list = document.getElementById('zhang_msg-conv');
  list.addEventListener('click', function (e) {
    var item = e.target.closest('.zhang_pc-msg__conv-item');
    if (!item) {
      return;
    }
    zhangMsgActive = item.dataset.id;
    var conv = zhangMsgGetActive();
    if (conv) {
      conv.unread = 0;
    }
    zhangMsgRenderConv();
    zhangMsgRenderChat();
  });

  document.getElementById('zhang_msg-search').addEventListener('input', zhangMsgRenderConv);

  document.getElementById('zhang_msg-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var input = document.getElementById('zhang_msg-input');
    var text = input.value.trim();
    if (!text) {
      return;
    }
    var conv = zhangMsgGetActive();
    var now = new Date();
    conv.messages.push({
      from: 'me',
      text: text,
      time: ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2)
    });
    conv.time = '刚刚';
    input.value = '';
    zhangMsgRenderConv();
    zhangMsgRenderChat();
  });
}

(function zhangInitMessagePage() {
  zhangMsgRenderConv();
  zhangMsgRenderChat();
  zhangMsgBind();
})();
