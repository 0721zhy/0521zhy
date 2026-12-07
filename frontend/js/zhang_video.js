/**
 * 文件说明: 视频页脚本——视频 / 图片板块切换(切换时暂停播放中的视频)
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.12.07 | 大模型：{Glm.5.3.flash}
 */
'use strict';

function zhangPauseVideos() {
  document.querySelectorAll('#zhang_media-video video').forEach(function (video) {
    video.pause();
  });
}

function zhangBindMediaTabs() {
  var wrap = document.getElementById('zhang_media-tabs');
  var panels = {
    video: document.getElementById('zhang_media-video'),
    photo: document.getElementById('zhang_media-photo')
  };
  if (!wrap || !panels.video || !panels.photo) {
    return;
  }
  wrap.addEventListener('click', function (e) {
    var btn = e.target.closest('.zhang_pc-media-tab');
    if (!btn) {
      return;
    }
    var panel = btn.dataset.panel;
    wrap.querySelectorAll('.zhang_pc-media-tab').forEach(function (item) {
      item.classList.toggle('zhang_pc-media-tab--active', item === btn);
    });
    panels.video.classList.toggle('zhang_hidden', panel !== 'video');
    panels.photo.classList.toggle('zhang_hidden', panel !== 'photo');
    if (panel !== 'video') {
      zhangPauseVideos();
    }
  });
}

(function zhangInitVideoPage() {
  zhangBindMediaTabs();
})();
