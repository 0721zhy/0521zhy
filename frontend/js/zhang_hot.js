/**
 * 文件说明: 热搜榜页脚本——四类榜单数据渲染 / 分类切换 / 刷新热度
 *          依赖: js/zhang_common.js(zhangEscapeHtml)
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.12.07 | 大模型：{Glm.5.3.flash}
 */
'use strict';

/* ============================================================
   一、四类榜单数据(课程演示数据, 点击跳搜索页对应关键词)
   ============================================================ */
var ZHANG_HOT_BOARDS = {
  hot: [
    { t: '微博之夜阵容官宣', heat: '342万', tag: '沸', kw: '微博之夜' },
    { t: '跨年晚会节目单', heat: '298万', tag: '热', kw: '跨年晚会' },
    { t: '考研倒计时冲刺', heat: '256万', tag: '', kw: '考研' },
    { t: '新款折叠屏上手体验', heat: '213万', tag: '新', kw: '折叠屏' },
    { t: '冬日旅行目的地推荐', heat: '187万', tag: '', kw: '旅行' },
    { t: '初冬银杏最佳观赏地', heat: '164万', tag: '', kw: '银杏' },
    { t: '巷子里的宝藏小店', heat: '132万', tag: '新', kw: '美食' },
    { t: '年度科幻片二刷细节', heat: '109万', tag: '', kw: '电影' },
    { t: '滨海路骑行路线分享', heat: '86万', tag: '', kw: '骑行' },
    { t: '考研数学答题技巧', heat: '72万', tag: '', kw: '考研数学' },
    { t: '城市夜跑打卡地图', heat: '65万', tag: '', kw: '夜跑' },
    { t: '周末露营装备清单', heat: '58万', tag: '新', kw: '露营' }
  ],
  news: [
    { t: '全国多地迎来大范围降温', heat: '421万', tag: '沸', kw: '降温' },
    { t: '新一批高铁线路开通运营', heat: '356万', tag: '热', kw: '高铁' },
    { t: '医保药品目录再扩容', heat: '287万', tag: '', kw: '医保' },
    { t: '今年前三季度经济数据发布', heat: '246万', tag: '', kw: '经济数据' },
    { t: '多所高校公布寒假安排', heat: '198万', tag: '新', kw: '寒假' },
    { t: '新能源汽车下乡活动启动', heat: '172万', tag: '', kw: '新能源' },
    { t: '城市老旧小区改造提速', heat: '143万', tag: '', kw: '老旧小区' },
    { t: '冬季流感防护指南', heat: '126万', tag: '热', kw: '流感' },
    { t: '国产大飞机新增航线', heat: '104万', tag: '', kw: '国产大飞机' },
    { t: '最低工资标准调整', heat: '88万', tag: '', kw: '最低工资' },
    { t: '数字人民币试点扩围', heat: '73万', tag: '', kw: '数字人民币' },
    { t: '耕地保护新规落地', heat: '61万', tag: '', kw: '耕地保护' }
  ],
  ent: [
    { t: '年度电影票房榜出炉', heat: '389万', tag: '沸', kw: '票房' },
    { t: '跨年演唱会阵容曝光', heat: '331万', tag: '热', kw: '演唱会' },
    { t: '古装剧大结局口碑反转', heat: '274万', tag: '', kw: '古装剧' },
    { t: '青年演员获最佳新人奖', heat: '221万', tag: '新', kw: '最佳新人' },
    { t: '音乐节现场万人合唱', heat: '186万', tag: '', kw: '音乐节' },
    { t: '老牌乐队宣布巡演', heat: '154万', tag: '', kw: '巡演' },
    { t: '动画电影定档春节', heat: '133万', tag: '', kw: '动画电影' },
    { t: '综艺名场面再上热搜', heat: '117万', tag: '', kw: '综艺' },
    { t: '话剧巡演一票难求', heat: '92万', tag: '', kw: '话剧' },
    { t: '纪录片获国际奖项', heat: '78万', tag: '热', kw: '纪录片' },
    { t: '新人歌手首支单曲', heat: '64万', tag: '', kw: '单曲' },
    { t: '经典影视剧重映', heat: '57万', tag: '', kw: '重映' }
  ],
  society: [
    { t: '外卖骑手暖心救助获赞', heat: '318万', tag: '沸', kw: '骑手' },
    { t: '社区食堂覆盖更多街道', heat: '265万', tag: '热', kw: '社区食堂' },
    { t: '大学生返乡创业故事', heat: '212万', tag: '', kw: '返乡创业' },
    { t: '地铁站新增母婴室', heat: '178万', tag: '新', kw: '母婴室' },
    { t: '志愿者清理河道垃圾', heat: '149万', tag: '', kw: '志愿者' },
    { t: '老旧电梯加装新进展', heat: '127万', tag: '', kw: '加装电梯' },
    { t: '街头共享雨伞试点', heat: '106万', tag: '', kw: '共享雨伞' },
    { t: '小区停车位改造方案', heat: '89万', tag: '', kw: '停车位' },
    { t: '校园周边交通优化', heat: '75万', tag: '', kw: '交通优化' },
    { t: '快递包装回收计划', heat: '63万', tag: '', kw: '快递回收' },
    { t: '乡村图书角捐赠活动', heat: '52万', tag: '', kw: '图书角' },
    { t: '冬日送温暖公益行动', heat: '47万', tag: '', kw: '公益' }
  ]
};

var zhangHotBoard = 'hot';

/* ============================================================
   二、渲染榜单: 序号 / 标题 / 标签 / 热度
   ============================================================ */
function zhangHotRender() {
  var box = document.getElementById('zhang_hotpage-list');
  if (!box) {
    return;
  }
  var list = ZHANG_HOT_BOARDS[zhangHotBoard] || [];
  box.innerHTML = list.map(function (item, index) {
    var rank = index + 1;
    var rankClass = rank <= 3 ? ' zhang_pc-hotpage__rank--top' : '';
    var tag = item.tag ? '<span class="zhang_pc-hotpage__badge">' + item.tag + '</span>' : '';
    return '<li class="zhang_pc-hotpage__item">' +
      '<a href="search.html?kw=' + encodeURIComponent(item.kw) + '">' +
      '<span class="zhang_pc-hotpage__rank' + rankClass + '">' + rank + '</span>' +
      '<span class="zhang_pc-hotpage__name">' + zhangEscapeHtml(item.t) + '</span>' +
      tag +
      '<span class="zhang_pc-hotpage__heat">' + item.heat + '</span>' +
      '</a></li>';
  }).join('');
}

/* ============================================================
   三、分类切换 + 刷新
   ============================================================ */
function zhangHotBindTabs() {
  var wrap = document.getElementById('zhang_hotpage-tabs');
  if (!wrap) {
    return;
  }
  wrap.addEventListener('click', function (e) {
    var btn = e.target.closest('.zhang_pc-hotpage__tab');
    if (!btn) {
      return;
    }
    zhangHotBoard = btn.dataset.board || 'hot';
    wrap.querySelectorAll('.zhang_pc-hotpage__tab').forEach(function (item) {
      item.classList.toggle('zhang_pc-hotpage__tab--active', item === btn);
    });
    zhangHotRender();
  });

  var refresh = document.getElementById('zhang_hotpage-refresh');
  if (refresh) {
    refresh.addEventListener('click', function () {
      // 模拟刷新: 每条热度上下浮动 0~9 万, 保持榜单结构不变
      (ZHANG_HOT_BOARDS[zhangHotBoard] || []).forEach(function (item) {
        var num = parseInt(item.heat, 10) + Math.floor(Math.random() * 10) - 4;
        item.heat = Math.max(10, num) + '万';
      });
      zhangHotRender();
    });
  }
}

(function zhangInitHotPage() {
  zhangHotRender();
  zhangHotBindTabs();
})();
