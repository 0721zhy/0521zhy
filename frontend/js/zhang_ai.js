/**
 * 文件说明: AI 文案生成页脚本——token 守卫 / Canvas 粒子背景(动画3) /
 *          生成按钮防重复提交与 loading 态 / 结果渲染与 fallback 提示 /
 *          navigator.clipboard 一键复制(含 execCommand 降级)
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、登录守卫: 该页需 token, 未登录跳登录页(规划 3.4)
   ============================================================ */
if (!zhangGetToken()) {
  zhangToast('请先登录后使用 AI 生成');
  setTimeout(function () {
    window.location.href = 'login.html?from=' + encodeURIComponent('ai_create.html');
  }, 600);
} else {
  zhangInitAi();
}

/* ============================================================
   二、生成提交与结果渲染
   ============================================================ */
var zhangAiState = { submitting: false, content: '' };

// 结果卡片渲染: content 经公共渲染函数转义并将 #话题# 包成红色胶囊
function zhangRenderResult(data) {
  zhangAiState.content = String(data.content || '');
  document.getElementById('zhang_ai-result-topic').textContent =
    '#' + (data.topic || '主题') + '#';
  document.getElementById('zhang_ai-result-text').innerHTML =
    zhangRenderContent(zhangAiState.content);
  // fallback: 大模型不可用时后端降级为本地模板文案, 前端如实提示
  document.getElementById('zhang_ai-fallback')
    .classList.toggle('zhang_hidden', !data.fallback);
  document.getElementById('zhang_ai-result')
    .classList.remove('zhang_hidden');
}

// 生成按钮 loading 态切换
function zhangSetBtnLoading(loading) {
  var btn = document.getElementById('zhang_ai-btn');
  btn.disabled = loading;
  btn.innerHTML = loading
    ? '<i class="ri-loader-4-line zhang_ai-spin"></i> 生成中…'
    : '<i class="ri-send-plane-line"></i> 生成文案';
}

// 提交生成: 校验主题非空 → POST /api/ai/generate → 渲染结果
function zhangSubmitGenerate(form) {
  var topicInput = document.getElementById('zhang_ai-topic');
  var topicErr = document.getElementById('zhang_ai-topic-err');
  var topic = topicInput.value.trim();

  if (!topic) {
    topicErr.classList.add('zhang_show');
    topicInput.focus();
    return;
  }
  topicErr.classList.remove('zhang_show');

  // 防重复提交: 生成中再次提交直接忽略
  if (zhangAiState.submitting) {
    zhangToast('正在生成中, 请稍候');
    return;
  }
  zhangAiState.submitting = true;
  zhangSetBtnLoading(true);

  zhangHttp('/api/ai/generate', {
    method: 'POST',
    data: { topic: topic }
  }).then(function (json) {
    zhangAiState.submitting = false;
    zhangSetBtnLoading(false);
    if (!json || json.code !== 0) {
      zhangToast((json && json.msg) || '生成失败, 请稍后重试');
      return;
    }
    zhangRenderResult(json.data || {});
    zhangToast('生成成功');
  }).catch(function () {
    zhangAiState.submitting = false;
    zhangSetBtnLoading(false);
  });
}

/* ============================================================
   三、一键复制(navigator.clipboard 优先, 失败降级 execCommand)
   ============================================================ */
function zhangCopyFallback(text) {
  var textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  var ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (err) {
    ok = false;
  }
  document.body.removeChild(textarea);
  zhangToast(ok ? '已复制到剪贴板, 去发布页粘贴吧' : '复制失败, 请长按文本手动复制');
}

function zhangCopyResult() {
  if (!zhangAiState.content) {
    zhangToast('还没有生成结果, 请先生成文案');
    return;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(zhangAiState.content).then(function () {
      zhangToast('已复制到剪贴板, 去发布页粘贴吧');
    }).catch(function () {
      zhangCopyFallback(zhangAiState.content);
    });
    return;
  }
  zhangCopyFallback(zhangAiState.content);
}

/* ============================================================
   四、页面初始化(仅在已登录时执行)
   ============================================================ */
function zhangInitAi() {
  // 粒子背景: requestAnimationFrame 逐帧绘制, 粒子漂浮 + 靠近连线(动画3, 规划 6.2-3)
  zhangInitParticles();

  document.getElementById('zhang_ai-topic').addEventListener('input', function () {
    document.getElementById('zhang_ai-topic-err').classList.remove('zhang_show');
  });
  document.getElementById('zhang_ai-form').addEventListener('submit', function (e) {
    e.preventDefault();
    zhangSubmitGenerate(e.target);
  });
  document.getElementById('zhang_ai-copy').addEventListener('click', zhangCopyResult);
}
