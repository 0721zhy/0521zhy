/**
 * 文件说明: 登录页脚本——用户名/密码正则校验(submit 拦截 + blur 即时校验) /
 *          登录接口调用 / token 写入 localStorage / 登录守卫回跳
 * 姓名: zhang521（请替换为真实姓名拼音）
 * 学号: zhang521（请替换为真实学号）
 * 时间: 2026-12
 */
'use strict';

/* ============================================================
   一、正则与表单校验(JS 效果3, 规划 6.1-3)
   用户名: 4~16 位字母数字下划线; 密码: 6~18 位非空白字符
   ============================================================ */
var ZHANG521_USER_RE = /^[A-Za-z0-9_]{4,16}$/;
var ZHANG521_PASS_RE = /^\S{6,18}$/;

var zhang521LoginState = { submitting: false };

// 单字段即时校验: 通过返回 true, 失败显示对应错误提示
function zhang521ValidateInput(input, errEl, re, msg) {
  var value = input.value.trim();
  var ok = re.test(value);
  errEl.textContent = msg;
  errEl.classList.toggle('zhang521_show', !ok && value !== '');
  if (ok) {
    errEl.classList.remove('zhang521_show');
  }
  return ok && value !== '';
}

// 提交前整表校验: 任一字段不通过则拦截
function zhang521ValidateAll(usernameInput, passwordInput) {
  var usernameErr = document.getElementById('zhang521_login-username-err');
  var passwordErr = document.getElementById('zhang521_login-password-err');
  var okUser = zhang521ValidateInput(usernameInput, usernameErr, ZHANG521_USER_RE, '用户名需为 4~16 位字母数字下划线');
  var okPass = zhang521ValidateInput(passwordInput, passwordErr, ZHANG521_PASS_RE, '密码长度需为 6~18 位');
  if (!usernameInput.value.trim()) {
    usernameErr.textContent = '请输入用户名';
    usernameErr.classList.add('zhang521_show');
  }
  if (!passwordInput.value) {
    passwordErr.textContent = '请输入密码';
    passwordErr.classList.add('zhang521_show');
  }
  return okUser && okPass;
}

/* ============================================================
   二、登录提交
   ============================================================ */
// 解析 from 参数仅允许站内相对地址, 防止开放跳转
function zhang521ResolveFrom() {
  var from = zhang521Query('from') || '';
  if (from && from.indexOf('//') === -1 && !/^[a-z]+:/i.test(from) && from.charAt(0) !== '/') {
    return from;
  }
  return 'profile.html';
}

// 登录成功: token 写入 localStorage(JS 效果5) → toast → 跳转目标页
function zhang521LoginSuccess(data) {
  zhang521SetToken(data.token);
  var target = zhang521ResolveFrom();
  zhang521Toast('登录成功, 正在跳转…');
  setTimeout(function () {
    window.location.href = target;
  }, 800);
}

function zhang521SubmitLogin(form) {
  var usernameInput = document.getElementById('zhang521_login-username');
  var passwordInput = document.getElementById('zhang521_login-password');
  var formErr = document.getElementById('zhang521_login-form-err');
  var btn = document.getElementById('zhang521_login-btn');

  // submit 拦截: 校验不通过直接 preventDefault 返回
  if (!zhang521ValidateAll(usernameInput, passwordInput)) {
    return;
  }
  if (zhang521LoginState.submitting) {
    return;
  }
  zhang521LoginState.submitting = true;
  btn.disabled = true;
  btn.textContent = '登录中…';
  formErr.classList.remove('zhang521_show');

  zhang521Http('/api/user/login', {
    method: 'POST',
    data: { username: usernameInput.value.trim(), password: passwordInput.value }
  }).then(function (json) {
    if (!json || json.code !== 0) {
      // 业务失败(如 1002 用户名或密码错误): 表单下方红色提示
      formErr.textContent = (json && json.message) || '登录失败, 请稍后重试';
      formErr.classList.add('zhang521_show');
      zhang521LoginState.submitting = false;
      btn.disabled = false;
      btn.textContent = '登 录';
      return;
    }
    zhang521LoginSuccess(json.data || {});
  }).catch(function () {
    zhang521LoginState.submitting = false;
    btn.disabled = false;
    btn.textContent = '登 录';
  });
}

/* ============================================================
   三、事件绑定与初始化
   ============================================================ */
(function zhang521InitLogin() {
  var form = document.getElementById('zhang521_login-form');
  var usernameInput = document.getElementById('zhang521_login-username');
  var passwordInput = document.getElementById('zhang521_login-password');

  // blur 即时校验
  usernameInput.addEventListener('blur', function () {
    zhang521ValidateInput(usernameInput, document.getElementById('zhang521_login-username-err'),
      ZHANG521_USER_RE, '用户名需为 4~16 位字母数字下划线');
  });
  passwordInput.addEventListener('blur', function () {
    zhang521ValidateInput(passwordInput, document.getElementById('zhang521_login-password-err'),
      ZHANG521_PASS_RE, '密码长度需为 6~18 位');
  });

  // submit 事件统一拦截
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    zhang521SubmitLogin(form);
  });
})();
