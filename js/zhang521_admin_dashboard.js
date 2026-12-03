/**
 * 文件说明: 后台数据仪表盘脚本
 *          访问守卫(无 token 跳后台登录页) → GET /api/admin/stat 真实数据驱动
 *          三张统计卡片 + ECharts 近 7 天新增微博折线图 + 三实体总数柱状图
 *          图表随窗口 resize 自适应; 退出登录清除 token 返回后台登录页
 * 姓名: zhang521(请替换为真实姓名拼音)
 * 学号: zhang521(请替换为真实学号)
 * 时间: 2026-12
 */
'use strict';

/* ============================================================
   一、访问守卫(规划 7.4): 后台页面必须先登录
   1. 无 token → 立即跳转 admin-login.html
   2. 有 token → 调 /api/user/profile 校验, 失效时由 zhang521Http
      的 401 拦截逻辑清 token 并跳转后台登录页
   ============================================================ */
(function zhang521Guard() {
  if (!zhang521GetToken()) {
    window.location.href = 'admin-login.html';
    return;
  }
  zhang521Http('/api/user/profile').then(function (json) {
    if (json.code !== 0) {
      // 非 401 的业务失败也视为登录态不可用, 主动跳转登录页
      zhang521ClearToken();
      window.location.href = 'admin-login.html';
      return;
    }
    // 顶栏展示当前管理员昵称
    var nameEl = document.getElementById('zhang521_admin_name');
    if (nameEl) {
      nameEl.textContent = (json.data && json.data.nickname) || '管理员';
    }
  }).catch(function () {
    /* 401 已由 zhang521Http 统一处理(清 token + 跳转), 此处无需动作 */
  });
})();

/* ============================================================
   二、页面状态: 两个 ECharts 实例引用(resize 时复用)
   ============================================================ */
var zhang521LineChart = null;
var zhang521BarChart = null;

/* ============================================================
   三、渲染三张统计卡片(数据全部来自 /api/admin/stat 响应)
   ============================================================ */
function zhang521RenderStatCards(data) {
  document.getElementById('zhang521_stat_user').textContent = Number(data.user_total) || 0;
  document.getElementById('zhang521_stat_weibo').textContent = Number(data.weibo_total) || 0;
  document.getElementById('zhang521_stat_comment').textContent = Number(data.comment_total) || 0;
}

/* ============================================================
   四、图表 1: 近 7 天新增微博折线图
   数据: /api/admin/stat → data.last7days = [{date, count} × 7]
   ============================================================ */
function zhang521RenderLineChart(last7days) {
  var el = document.getElementById('zhang521_chart_line');
  var list = Array.isArray(last7days) ? last7days : [];
  zhang521LineChart = echarts.init(el);
  zhang521LineChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 36, right: 20, top: 30, bottom: 28 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: list.map(function (item) { return String(item.date || '').slice(5); }) // 仅展示 MM-DD
    },
    yAxis: { type: 'value', minInterval: 1 },
    series: [{
      name: '新增微博',
      type: 'line',
      smooth: true,
      symbolSize: 7,
      itemStyle: { color: '#e6162d' },
      areaStyle: { opacity: 0.12 },
      data: list.map(function (item) { return Number(item.count) || 0; })
    }]
  });
}

/* ============================================================
   五、图表 2: 用户 / 微博 / 评论总数柱状图
   数据: /api/admin/stat → user_total / weibo_total / comment_total
   ============================================================ */
function zhang521RenderBarChart(data) {
  var el = document.getElementById('zhang521_chart_bar');
  zhang521BarChart = echarts.init(el);
  zhang521BarChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 36, right: 20, top: 30, bottom: 28 },
    xAxis: { type: 'category', data: ['用户总数', '微博总数', '评论总数'] },
    yAxis: { type: 'value', minInterval: 1 },
    series: [{
      name: '数量',
      type: 'bar',
      barWidth: '36%',
      itemStyle: { color: '#e6162d', borderRadius: [4, 4, 0, 0] },
      data: [
        Number(data.user_total) || 0,
        Number(data.weibo_total) || 0,
        Number(data.comment_total) || 0
      ]
    }]
  });
}

/* ============================================================
   六、加载统计数据: code != 0 时按业务失败提示(HTTP 200 不走异常分支)
   ============================================================ */
async function zhang521LoadStat() {
  try {
    var json = await zhang521Http('/api/admin/stat');
    if (json.code !== 0) {
      zhang521Toast(json.message || '统计数据加载失败');
      return;
    }
    var data = json.data || {};
    zhang521RenderStatCards(data);
    // 图表实例已存在时仅更新数据, 避免重复 init
    if (zhang521LineChart) {
      zhang521LineChart.setOption({
        xAxis: { data: (data.last7days || []).map(function (item) { return String(item.date || '').slice(5); }) },
        series: [{ data: (data.last7days || []).map(function (item) { return Number(item.count) || 0; }) }]
      });
    } else {
      zhang521RenderLineChart(data.last7days);
    }
    if (zhang521BarChart) {
      zhang521BarChart.setOption({
        series: [{ data: [
          Number(data.user_total) || 0,
          Number(data.weibo_total) || 0,
          Number(data.comment_total) || 0
        ] }]
      });
    } else {
      zhang521RenderBarChart(data);
    }
  } catch (err) {
    /* 网络异常: zhang521Http 已统一 toast */
  }
}

/* ============================================================
   七、退出登录: 清 token 后跳转后台登录页(规划 7.4)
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

/* ============================================================
   八、初始化: 拉取统计 + 绑定 resize(图表自适应) + 退出 + 刷新
   ============================================================ */
function zhang521InitDashboard() {
  zhang521LoadStat();

  // 窗口尺寸变化时两个图表同步 resize(防抖避免高频触发)
  window.addEventListener('resize', zhang521Debounce(function () {
    if (zhang521LineChart) {
      zhang521LineChart.resize();
    }
    if (zhang521BarChart) {
      zhang521BarChart.resize();
    }
  }, 200));

  document.getElementById('zhang521_logout_btn').addEventListener('click', zhang521Logout);
  document.getElementById('zhang521_stat_refresh').addEventListener('click', zhang521LoadStat);
}

zhang521InitDashboard();
