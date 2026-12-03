/**
 * 文件说明: 后台数据仪表盘脚本
 *          访问守卫(无 token 跳后台登录页) → GET /api/admin/stat 真实数据驱动
 *          三张统计卡片 + ECharts 近 7 天新增微博折线图 + 三实体总数柱状图
 *          图表随窗口 resize 自适应; 退出登录清除 token 返回后台登录页
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、访问守卫(规划 7.4): 后台页面必须先登录
   1. 无 token → 立即跳转 admin-login.html
   2. 有 token → 调 /api/user/profile 校验, 失效时由 zhangHttp
      的 401 拦截逻辑清 token 并跳转后台登录页
   ============================================================ */
(function zhangGuard() {
  if (!zhangGetToken()) {
    window.location.href = 'admin-login.html';
    return;
  }
  zhangHttp('/api/user/profile').then(function (json) {
    if (json.code !== 0) {
      // 非 401 的业务失败也视为登录态不可用, 主动跳转登录页
      zhangClearToken();
      window.location.href = 'admin-login.html';
      return;
    }
    // 顶栏展示当前管理员昵称
    var nameEl = document.getElementById('zhang_admin_name');
    if (nameEl) {
      nameEl.textContent = (json.data && json.data.nickname) || '管理员';
    }
  }).catch(function () {
    /* 401 已由 zhangHttp 统一处理(清 token + 跳转), 此处无需动作 */
  });
})();

/* ============================================================
   二、页面状态: 两个 ECharts 实例引用(resize 时复用)
   ============================================================ */
var zhangLineChart = null;
var zhangBarChart = null;

/* ============================================================
   三、渲染三张统计卡片(数据全部来自 /api/admin/stat 响应)
   ============================================================ */
function zhangRenderStatCards(data) {
  document.getElementById('zhang_stat_user').textContent = Number(data.user_total) || 0;
  document.getElementById('zhang_stat_weibo').textContent = Number(data.weibo_total) || 0;
  document.getElementById('zhang_stat_comment').textContent = Number(data.comment_total) || 0;
}

/* ============================================================
   四、图表 1: 近 7 天新增微博折线图
   数据: /api/admin/stat → data.last7days = [{date, count} × 7]
   ============================================================ */
function zhangRenderLineChart(last7days) {
  var el = document.getElementById('zhang_chart_line');
  var list = Array.isArray(last7days) ? last7days : [];
  zhangLineChart = echarts.init(el);
  zhangLineChart.setOption({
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
function zhangRenderBarChart(data) {
  var el = document.getElementById('zhang_chart_bar');
  zhangBarChart = echarts.init(el);
  zhangBarChart.setOption({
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
async function zhangLoadStat() {
  try {
    var json = await zhangHttp('/api/admin/stat');
    if (json.code !== 0) {
      zhangToast(json.msg || '统计数据加载失败');
      return;
    }
    var data = json.data || {};
    zhangRenderStatCards(data);
    // 图表实例已存在时仅更新数据, 避免重复 init
    if (zhangLineChart) {
      zhangLineChart.setOption({
        xAxis: { data: (data.last7days || []).map(function (item) { return String(item.date || '').slice(5); }) },
        series: [{ data: (data.last7days || []).map(function (item) { return Number(item.count) || 0; }) }]
      });
    } else {
      zhangRenderLineChart(data.last7days);
    }
    if (zhangBarChart) {
      zhangBarChart.setOption({
        series: [{ data: [
          Number(data.user_total) || 0,
          Number(data.weibo_total) || 0,
          Number(data.comment_total) || 0
        ] }]
      });
    } else {
      zhangRenderBarChart(data);
    }
  } catch (err) {
    /* 网络异常: zhangHttp 已统一 toast */
  }
}

/* ============================================================
   七、退出登录: 清 token 后跳转后台登录页(规划 7.4)
   ============================================================ */
function zhangLogout() {
  if (!window.confirm('确定退出后台管理系统吗?')) {
    return;
  }
  zhangClearToken();
  zhangToast('已退出登录');
  setTimeout(function () {
    window.location.href = 'admin-login.html';
  }, 500);
}

/* ============================================================
   八、初始化: 拉取统计 + 绑定 resize(图表自适应) + 退出 + 刷新
   ============================================================ */
function zhangInitDashboard() {
  zhangLoadStat();

  // 窗口尺寸变化时两个图表同步 resize(防抖避免高频触发)
  window.addEventListener('resize', zhangDebounce(function () {
    if (zhangLineChart) {
      zhangLineChart.resize();
    }
    if (zhangBarChart) {
      zhangBarChart.resize();
    }
  }, 200));

  document.getElementById('zhang_logout_btn').addEventListener('click', zhangLogout);
  document.getElementById('zhang_stat_refresh').addEventListener('click', zhangLoadStat);
}

zhangInitDashboard();
