/**
 * 文件说明: 注册页脚本——用户名/密码/确认密码/昵称正则校验(submit 拦截 + blur 即时校验) /
 *          注册接口调用 / 后端 1001 用户名已存在错误回显到表单下方
 * 姓名: zhang521（请替换为真实姓名拼音）
 * 学号: zhang521（请替换为真实学号）
 * 时间: 2026-12
 */
'use strict';

/* ============================================================
   一、正则与表单校验(JS 效果3, 规划 6.1-3)
   用户名: 4~16 位字母数字下划线; 密码: 6~18 位非空白字符; 昵称: 非空
   ============================================================ */
var ZHANG521_USER_RE = /^[A-Za-z0-9_]{4,16}$/;
var ZHANG521_PASS_RE = /^\S{6,18}$/;

var zhang521RegState = { submitting: false };

// 显示/隐藏单个字段错误
function zhang521ShowFieldError(errId, msg) {
  var errEl = document.getElementById(errId);
  errEl.textContent = msg || errEl.textContent;
  errEl.classList.add('zhang521_show');
}

function zhang521HideFieldError(errId) {
  document.getElementById(errId).classList.remove('zhang521_show');
}

// 校验用户名
function zhang521CheckUsername() {
  var input = document.getElementById('zhang521_reg-username');
  var value = input.value.trim();
  if (!value) {
    zhang521ShowFieldError('zhang521_reg-username-err', '请输入用户名');
    return false;
  }
  if (!ZHANG521_USER_RE.test(value)) {
    zhang521ShowFieldError('zhang521_reg-username-err', '用户名需为 4~16 位字母数字下划线');
    return false;
  }
  zhang521HideFieldError('zhang521_reg-username-err');
  return true;
}

// 校验密码
function zhang521CheckPassword() {
  var input = document.getElementById('zhang521_reg-password');
  var value = input.value;
  if (!value) {
    zhang521ShowFieldError('zhang521_reg-password-err', '请输入密码');
    return false;
  }
  if (!ZHANG521_PASS_RE.test(value)) {
    zhang521ShowFieldError('zhang521_reg-password-err', '密码长度需为 6~18 位');
    return false;
  }
  zhang521HideFieldError('zhang521_reg-password-err');
  return true;
}

// 校验确认密码: 需与密码一致
function zhang521CheckConfirm() {
  var confirmInput = document.getElementById('zhang521_reg-confirm');
  var password = document.getElementById('zhang521_reg-password').value;
  if (!confirmInput.value) {
    zhang521ShowFieldError('zhang521_reg-confirm-err', '请再次输入密码');
    return false;
  }
  if (confirmInput.value !== password) {
    zhang521ShowFieldError('zhang521_reg-confirm-err', '两次输入的密码不一致');
    return false;
  }
  zhang521HideFieldError('zhang521_reg-confirm-err');
  return true;
}

// 校验昵称: 非空
function zhang521CheckNickname() {
  var input = document.getElementById('zhang521_reg-nickname');
  if (!input.value.trim()) {
    zhang521ShowFieldError('zhang521_reg-nickname-err', '昵称不能为空');
    return false;
  }
  zhang521HideFieldError('zhang521_reg-nickname-err');
  return true;
}

/* ============================================================
   二、注册提交
   ============================================================ */
// 密码经后端 bcrypt 加密入库, 前端全程不处理明文存储
function zhang521SubmitReg(form) {
  var btn = document.getElementById('zhang521_reg-btn');
  var formErr = document.getElementById('zhang521_reg-form-err');

  // submit 拦截: 逐项校验, 任一失败不提交
  var ok = zhang521CheckUsername() & zhang521CheckPassword() &
    zhang521CheckConfirm() & zhang521CheckNickname();
  if (!ok) {
    return;
  }
  if (zhang521RegState.submitting) {
    return;
  }
  zhang521RegState.submitting = true;
  btn.disabled = true;
  btn.textContent = '注册中…';
  formErr.classList.remove('zhang521_show');

  zhang521Http('/api/user/register', {
    method: 'POST',
    data: {
      username: document.getElementById('zhang521_reg-username').value.trim(),
      password: document.getElementById('zhang521_reg-password').value,
      nickname: document.getElementById('zhang521_reg-nickname').value.trim()
    }
  }).then(function (json) {
    if (!json || json.code !== 0) {
      // 1001 用户名已存在: 回显到用户名字段下方; 其余业务错误回显到表单底部
      if (json && json.code === 1001) {
        zhang521ShowFieldError('zhang521_reg-username-err', json.message || '用户名已存在');
      } else {
        formErr.textContent = (json && json.message) || '注册失败, 请稍后重试';
        formErr.classList.add('zhang521_show');
      }
      zhang521RegState.submitting = false;
      btn.disabled = false;
      btn.textContent = '注 册';
      return;
    }
    zhang521Toast('注册成功, 请登录');
    setTimeout(function () {
      window.location.href = 'login.html';
    }, 900);
  }).catch(function () {
    zhang521RegState.submitting = false;
    btn.disabled = false;
    btn.textContent = '注 册';
  });
}

/* ============================================================
   三、事件绑定与初始化
   ============================================================ */
(function zhang521InitRegister() {
  var form = document.getElementById('zhang521_reg-form');

  // blur 即时校验
  document.getElementById('zhang521_reg-username').addEventListener('blur', zhang521CheckUsername);
  document.getElementById('zhang521_reg-password').addEventListener('blur', zhang521CheckPassword);
  document.getElementById('zhang521_reg-confirm').addEventListener('blur', zhang521CheckConfirm);
  document.getElementById('zhang521_reg-nickname').addEventListener('blur', zhang521CheckNickname);

  // submit 事件统一拦截
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    zhang521SubmitReg(form);
  });
})();
