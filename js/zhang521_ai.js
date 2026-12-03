/**
 * 文件说明: AI 文案生成页脚本——token 守卫 / Canvas 粒子背景(动画3) /
 *          生成按钮防重复提交与 loading 态 / 结果渲染与 fallback 提示 /
 *          navigator.clipboard 一键复制(含 execCommand 降级)
 * 姓名: zhang521（请替换为真实姓名拼音）
 * 学号: zhang521（请替换为真实学号）
 * 时间: 2026-12
 */
'use strict';

/* ============================================================
   一、登录守卫: 该页需 token, 未登录跳登录页(规划 3.4)
   ============================================================ */
if (!zhang521GetToken()) {
  zhang521Toast('请先登录后使用 AI 生成');
  setTimeout(function () {
    window.location.href = 'login.html?from=' + encodeURIComponent('ai_create.html');
  }, 600);
} else {
  zhang521InitAi();
}

/* ============================================================
   二、生成提交与结果渲染
   ============================================================ */
var zhang521AiState = { submitting: false, content: '' };

// 结果卡片渲染: content 经公共渲染函数转义并将 #话题# 包成红色胶囊
function zhang521RenderResult(data) {
  zhang521AiState.content = String(data.content || '');
  document.getElementById('zhang521_ai-result-topic').textContent =
    '#' + (data.topic || '主题') + '#';
  document.getElementById('zhang521_ai-result-text').innerHTML =
    zhang521RenderContent(zhang521AiState.content);
  // fallback: 大模型不可用时后端降级为本地模板文案, 前端如实提示
  document.getElementById('zhang521_ai-fallback')
    .classList.toggle('zhang521_hidden', !data.fallback);
  document.getElementById('zhang521_ai-result')
    .classList.remove('zhang521_hidden');
}

// 生成按钮 loading 态切换
function zhang521SetBtnLoading(loading) {
  var btn = document.getElementById('zhang521_ai-btn');
  btn.disabled = loading;
  btn.innerHTML = loading
    ? '<i class="ri-loader-4-line zhang521_ai-spin"></i> 生成中…'
    : '<i class="ri-send-plane-line"></i> 生成文案';
}

// 提交生成: 校验主题非空 → POST /api/ai/generate → 渲染结果
function zhang521SubmitGenerate(form) {
  var topicInput = document.getElementById('zhang521_ai-topic');
  var topicErr = document.getElementById('zhang521_ai-topic-err');
  var topic = topicInput.value.trim();

  if (!topic) {
    topicErr.classList.add('zhang521_show');
    topicInput.focus();
    return;
  }
  topicErr.classList.remove('zhang521_show');

  // 防重复提交: 生成中再次提交直接忽略
  if (zhang521AiState.submitting) {
    zhang521Toast('正在生成中, 请稍候');
    return;
  }
  zhang521AiState.submitting = true;
  zhang521SetBtnLoading(true);

  zhang521Http('/api/ai/generate', {
    method: 'POST',
    data: { topic: topic }
  }).then(function (json) {
    zhang521AiState.submitting = false;
    zhang521SetBtnLoading(false);
    if (!json || json.code !== 0) {
      zhang521Toast((json && json.message) || '生成失败, 请稍后重试');
      return;
    }
    zhang521RenderResult(json.data || {});
    zhang521Toast('生成成功');
  }).catch(function () {
    zhang521AiState.submitting = false;
    zhang521SetBtnLoading(false);
  });
}

/* ============================================================
   三、一键复制(navigator.clipboard 优先, 失败降级 execCommand)
   ============================================================ */
function zhang521CopyFallback(text) {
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
  zhang521Toast(ok ? '已复制到剪贴板, 去发布页粘贴吧' : '复制失败, 请长按文本手动复制');
}

function zhang521CopyResult() {
  if (!zhang521AiState.content) {
    zhang521Toast('还没有生成结果, 请先生成文案');
    return;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(zhang521AiState.content).then(function () {
      zhang521Toast('已复制到剪贴板, 去发布页粘贴吧');
    }).catch(function () {
      zhang521CopyFallback(zhang521AiState.content);
    });
    return;
  }
  zhang521CopyFallback(zhang521AiState.content);
}

/* ============================================================
   四、页面初始化(仅在已登录时执行)
   ============================================================ */
function zhang521InitAi() {
  // 粒子背景: requestAnimationFrame 逐帧绘制, 粒子漂浮 + 靠近连线(动画3, 规划 6.2-3)
  zhang521InitParticles();

  document.getElementById('zhang521_ai-topic').addEventListener('input', function () {
    document.getElementById('zhang521_ai-topic-err').classList.remove('zhang521_show');
  });
  document.getElementById('zhang521_ai-form').addEventListener('submit', function (e) {
    e.preventDefault();
    zhang521SubmitGenerate(e.target);
  });
  document.getElementById('zhang521_ai-copy').addEventListener('click', zhang521CopyResult);
}
