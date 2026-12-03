/**
 * 文件说明: 注册页脚本——用户名/密码/确认密码/昵称正则校验(submit 拦截 + blur 即时校验) /
 *          注册接口调用 / 后端 1001 用户名已存在错误回显到表单下方
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、正则与表单校验(JS 效果3, 规划 6.1-3)
   用户名: 4~16 位字母数字下划线; 密码: 6~18 位非空白字符; 昵称: 非空
   ============================================================ */
var ZHANG_USER_RE = /^[A-Za-z0-9_]{4,16}$/;
var ZHANG_PASS_RE = /^\S{6,18}$/;

var zhangRegState = { submitting: false };

// 显示/隐藏单个字段错误
function zhangShowFieldError(errId, msg) {
  var errEl = document.getElementById(errId);
  errEl.textContent = msg || errEl.textContent;
  errEl.classList.add('zhang_show');
}

function zhangHideFieldError(errId) {
  document.getElementById(errId).classList.remove('zhang_show');
}

// 校验用户名
function zhangCheckUsername() {
  var input = document.getElementById('zhang_reg-username');
  var value = input.value.trim();
  if (!value) {
    zhangShowFieldError('zhang_reg-username-err', '请输入用户名');
    return false;
  }
  if (!ZHANG_USER_RE.test(value)) {
    zhangShowFieldError('zhang_reg-username-err', '用户名需为 4~16 位字母数字下划线');
    return false;
  }
  zhangHideFieldError('zhang_reg-username-err');
  return true;
}

// 校验密码
function zhangCheckPassword() {
  var input = document.getElementById('zhang_reg-password');
  var value = input.value;
  if (!value) {
    zhangShowFieldError('zhang_reg-password-err', '请输入密码');
    return false;
  }
  if (!ZHANG_PASS_RE.test(value)) {
    zhangShowFieldError('zhang_reg-password-err', '密码长度需为 6~18 位');
    return false;
  }
  zhangHideFieldError('zhang_reg-password-err');
  return true;
}

// 校验确认密码: 需与密码一致
function zhangCheckConfirm() {
  var confirmInput = document.getElementById('zhang_reg-confirm');
  var password = document.getElementById('zhang_reg-password').value;
  if (!confirmInput.value) {
    zhangShowFieldError('zhang_reg-confirm-err', '请再次输入密码');
    return false;
  }
  if (confirmInput.value !== password) {
    zhangShowFieldError('zhang_reg-confirm-err', '两次输入的密码不一致');
    return false;
  }
  zhangHideFieldError('zhang_reg-confirm-err');
  return true;
}

// 校验昵称: 非空
function zhangCheckNickname() {
  var input = document.getElementById('zhang_reg-nickname');
  if (!input.value.trim()) {
    zhangShowFieldError('zhang_reg-nickname-err', '昵称不能为空');
    return false;
  }
  zhangHideFieldError('zhang_reg-nickname-err');
  return true;
}

/* ============================================================
   二、注册提交
   ============================================================ */
// 密码经后端 bcrypt 加密入库, 前端全程不处理明文存储
function zhangSubmitReg(form) {
  var btn = document.getElementById('zhang_reg-btn');
  var formErr = document.getElementById('zhang_reg-form-err');

  // submit 拦截: 逐项校验, 任一失败不提交
  var ok = zhangCheckUsername() & zhangCheckPassword() &
    zhangCheckConfirm() & zhangCheckNickname();
  if (!ok) {
    return;
  }
  if (zhangRegState.submitting) {
    return;
  }
  zhangRegState.submitting = true;
  btn.disabled = true;
  btn.textContent = '注册中…';
  formErr.classList.remove('zhang_show');

  zhangHttp('/api/user/register', {
    method: 'POST',
    data: {
      username: document.getElementById('zhang_reg-username').value.trim(),
      password: document.getElementById('zhang_reg-password').value,
      nickname: document.getElementById('zhang_reg-nickname').value.trim()
    }
  }).then(function (json) {
    if (!json || json.code !== 0) {
      // 1001 用户名已存在: 回显到用户名字段下方; 其余业务错误回显到表单底部
      if (json && json.code === 1001) {
        zhangShowFieldError('zhang_reg-username-err', json.msg || '用户名已存在');
      } else {
        formErr.textContent = (json && json.msg) || '注册失败, 请稍后重试';
        formErr.classList.add('zhang_show');
      }
      zhangRegState.submitting = false;
      btn.disabled = false;
      btn.textContent = '注 册';
      return;
    }
    zhangToast('注册成功, 请登录');
    setTimeout(function () {
      window.location.href = 'login.html';
    }, 900);
  }).catch(function () {
    zhangRegState.submitting = false;
    btn.disabled = false;
    btn.textContent = '注 册';
  });
}

/* ============================================================
   三、事件绑定与初始化
   ============================================================ */
(function zhangInitRegister() {
  var form = document.getElementById('zhang_reg-form');

  // blur 即时校验
  document.getElementById('zhang_reg-username').addEventListener('blur', zhangCheckUsername);
  document.getElementById('zhang_reg-password').addEventListener('blur', zhangCheckPassword);
  document.getElementById('zhang_reg-confirm').addEventListener('blur', zhangCheckConfirm);
  document.getElementById('zhang_reg-nickname').addEventListener('blur', zhangCheckNickname);

  // submit 事件统一拦截
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    zhangSubmitReg(form);
  });
})();
