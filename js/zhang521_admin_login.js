/**
 * 文件说明: 后台管理员登录页脚本
 *          用户名/密码正则校验 → POST /api/user/login → 写入 token → 跳转数据仪表盘
 *          后端确认: 登录接口返回的 userInfo 无角色字段(role), 登录成功即放行;
 *          若后续后端补充 role 字段, 则仅预置管理员 zhang521_admin 可进入后台
 * 姓名: zhang521(请替换为真实姓名拼音)
 * 学号: zhang521(请替换为真实学号)
 * 时间: 2026-12
 */
'use strict';

/* ============================================================
   一、正则校验规则(与后端二次校验规则保持一致)
   ============================================================ */
var ZHANG521_USERNAME_RE = /^[A-Za-z0-9_]{4,16}$/; // 用户名: 4~16 位字母数字下划线
var ZHANG521_PASSWORD_RE = /^\S{6,18}$/;           // 密码: 6~18 位非空白字符

/* ============================================================
   二、单个字段校验: 通过返回 true, 失败显示红色错误提示
   ============================================================ */
function zhang521ValidateField(input, errorEl, regex) {
  var value = input.value.trim();
  var passed = regex.test(value);
  errorEl.classList.toggle('zhang521_show', !passed);
  return passed;
}

/* ============================================================
   三、执行登录: 校验通过 → POST /api/user/login → 处理响应
   注意: 后端业务失败时 HTTP 仍为 200(code != 0), 需在此判断 code
   ============================================================ */
async function zhang521DoLogin(event) {
  event.preventDefault();
  var usernameEl = document.getElementById('zhang521_login_username');
  var passwordEl = document.getElementById('zhang521_login_password');
  var usernameErr = document.getElementById('zhang521_login_username_error');
  var passwordErr = document.getElementById('zhang521_login_password_error');
  var submitBtn = document.getElementById('zhang521_login_submit');

  // 前端正则校验, 任意一项不通过则终止提交
  var passUser = zhang521ValidateField(usernameEl, usernameErr, ZHANG521_USERNAME_RE);
  var passPwd = zhang521ValidateField(passwordEl, passwordErr, ZHANG521_PASSWORD_RE);
  if (!passUser || !passPwd) {
    zhang521Toast('请按提示修正输入后再登录');
    return;
  }

  submitBtn.disabled = true;
  try {
    var json = await zhang521Http('/api/user/login', {
      method: 'POST',
      data: { username: usernameEl.value.trim(), password: passwordEl.value }
    });
    if (json.code !== 0) {
      // 用户名或密码错误(1002)等业务失败: 展示后端返回的提示
      zhang521Toast(json.message || '登录失败');
      return;
    }
    var data = json.data || {};
    // 管理员判定: 若 userInfo 带角色字段则必须是预置管理员才放行;
    // 当前后端无 role 字段, 登录成功即写入 token 放行(见文件头说明)
    var info = data.userInfo || {};
    if (info.role !== undefined && info.username !== 'zhang521_admin') {
      zhang521Toast('该账号不具备后台管理权限');
      return;
    }
    // 登录成功: 写入 token, 跳转数据仪表盘
    zhang521SetToken(data.token);
    zhang521Toast('登录成功, 正在进入后台');
    setTimeout(function () {
      window.location.href = 'admin-dashboard.html';
    }, 600);
  } catch (err) {
    // 网络异常等: zhang521Http 已统一 toast, 此处仅结束加载态
  } finally {
    submitBtn.disabled = false;
  }
}

/* ============================================================
   四、初始化: 绑定表单提交与输入时的错误提示清除
   ============================================================ */
function zhang521InitLoginPage() {
  document.getElementById('zhang521_login_form')
    .addEventListener('submit', zhang521DoLogin);
  // 输入时隐藏对应错误提示, 避免旧提示误导
  var pairs = [
    ['zhang521_login_username', 'zhang521_login_username_error'],
    ['zhang521_login_password', 'zhang521_login_password_error']
  ];
  pairs.forEach(function (pair) {
    document.getElementById(pair[0]).addEventListener('input', function () {
      document.getElementById(pair[1]).classList.remove('zhang521_show');
    });
  });
}

zhang521InitLoginPage();
