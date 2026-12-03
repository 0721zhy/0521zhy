/**
 * 文件说明: SQLite 数据库初始化（Node 内置 node:sqlite 模块）、建表、索引与测试数据写入
 * 姓名: zhang521
 * 学号: zhang521
 * 时间: 2026-12
 */
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');

// 数据库文件位于 backend/zhang521_weibo.sqlite（已被 .gitignore 排除）
const zhang521Db = new DatabaseSync(path.join(__dirname, 'zhang521_weibo.sqlite'));

// 建表与索引：三张业务表 + token 表（服务端随机 token 方案），存在则跳过
zhang521Db.exec(`
CREATE TABLE IF NOT EXISTS zhang521_user (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  nickname TEXT,
  avatar TEXT,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS zhang521_weibo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  image TEXT,
  topic TEXT,
  views INTEGER DEFAULT 0,
  created_at TEXT,
  FOREIGN KEY (user_id) REFERENCES zhang521_user(id)
);
CREATE TABLE IF NOT EXISTS zhang521_comment (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  weibo_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT,
  FOREIGN KEY (weibo_id) REFERENCES zhang521_weibo(id),
  FOREIGN KEY (user_id) REFERENCES zhang521_user(id)
);
CREATE TABLE IF NOT EXISTS zhang521_token (
  token TEXT PRIMARY KEY,
  user_id INTEGER,
  expired_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_zhang521_weibo_topic ON zhang521_weibo(topic);
CREATE INDEX IF NOT EXISTS idx_zhang521_weibo_user ON zhang521_weibo(user_id);
CREATE INDEX IF NOT EXISTS idx_zhang521_comment_weibo ON zhang521_comment(weibo_id);
`);

// 时间格式化：yyyy-MM-dd HH:mm:ss
function zhang521FormatTime(zhang521Date) {
  const zhang521P = (zhang521N) => String(zhang521N).padStart(2, '0');
  return `${zhang521Date.getFullYear()}-${zhang521P(zhang521Date.getMonth() + 1)}-${zhang521P(zhang521Date.getDate())} ${zhang521P(zhang521Date.getHours())}:${zhang521P(zhang521Date.getMinutes())}:${zhang521P(zhang521Date.getSeconds())}`;
}

// 测试用户数据: [序号, 用户名, 昵称, 头像, 注册时间(距今天数)]
const zhang521SeedUsers = [
  [1, 'zhang521_shuzhang', '数码老张', '/images/avatar1.png', 32],
  [2, 'zhang521_lvyou', '旅游笔记', '/images/avatar2.png', 30],
  [3, 'zhang521_meishi', '美食侦探小王', '/images/avatar3.png', 28],
  [4, 'zhang521_yingshi', '影视杂谈', '/images/avatar4.png', 27],
  [5, 'zhang521_jianshen', '健身打卡人', '/images/avatar5.png', 25],
  [6, 'zhang521_kaoyan', '考研日记', '/images/avatar6.png', 22],
  [7, 'zhang521_kafei', '咖啡因依赖', '/images/avatar7.png', 20],
  [8, 'zhang521_sheying', '摄影手记', '/images/avatar8.png', 18],
  [9, 'zhang521_shenye', '深夜食堂常客', '/images/avatar9.png', 15],
  [10, 'zhang521_zhichang', '职场新人V', '/images/avatar10.png', 12],
  [11, 'zhang521_zhuiju', '追剧少女', '/images/avatar11.png', 10],
  [12, 'zhang521_chengye', '城野漫步', '/images/avatar12.png', 8],
  [13, 'zhang521_admin', '管理员', '/images/avatar_admin.png', 45]
];

// 测试微博数据: [作者序号, 话题, 正文, 配图, 发布时间(距今天数, 保证近 7 天分布), 浏览量]
const zhang521SeedWeibos = [
  [1, '数码科技', '今天上手了新款折叠屏，手感比想象中轻不少，铰链质感也进步明显，外屏亮度直接拉满，续航晚上再测。#数码科技#', '/images/weibo_1.svg', 0.15, 328],
  [1, '数码科技', '给老笔记本换了块固态硬盘，开机从四十秒干到八秒，这钱花得太值了，早换早享受。#数码科技#', null, 0.5, 156],
  [10, '数码科技', '无线耳机又丢了一只，一查配单只的价格够买半副新的，厂商真是把生意做明白了。#数码科技#', null, 0.9, 89],
  [2, '旅行日记', '在大连滨海路骑行了一下午，海风和日落都太治愈了，路线整理好放评论区，周末走起。#旅行日记#', '/images/weibo_4.svg', 1.2, 512],
  [8, '旅行日记', '带着相机去拍了初冬的银杏，金色叶片在取景框里比肉眼看到的还要浓，快门按了个够。#旅行日记#', '/images/weibo_5.svg', 1.6, 233],
  [12, '旅行日记', '凌晨四点的泰山，登山道上全是头灯，登顶那刻的日出把一整夜的疲惫都清零了。#旅行日记#', null, 2.1, 664],
  [7, '美食探店', '发现一家开在巷子里的手冲咖啡店，豆单每天手写在小黑板上，老板说今天的豆子有茉莉花香。#美食探店#', '/images/weibo_7.svg', 2.5, 402],
  [9, '美食探店', '凌晨的炸串摊是打工人的精神避难所，多撒辣椒面多刷酱，谢谢老板。#美食探店#', null, 3.0, 178],
  [3, '美食探店', '新开的川菜馆试了水煮鱼，鱼片嫩得筷子一夹就断，就是吃完连灌了两瓶水。#美食探店#', '/images/weibo_9.svg', 3.4, 295],
  [4, '影视娱乐', '二刷了那部科幻片，第一遍看场面第二遍看细节，导演在背景里埋的彩蛋实在太多了。#影视娱乐#', '/images/weibo_10.svg', 3.8, 533],
  [11, '影视娱乐', '一口气追完八集根本停不下来，男女主对手戏张力拉满，编剧求你别刀我。#影视娱乐#', '/images/weibo_11.svg', 4.2, 876],
  [4, '影视娱乐', '老片重映厅里坐了不到十个人，但配乐每次响起都有人轻轻跟着哼，这就是大银幕的浪漫。#影视娱乐#', null, 4.6, 141],
  [5, '健身打卡', '深蹲重量终于上到自重了，从空杆到自重用了半年，数据不会骗人，继续练。#健身打卡#', '/images/weibo_13.svg', 5.0, 367],
  [5, '健身打卡', '晨跑五公里打卡，今天空气很干净，配速比上周快了十五秒，状态回来了。#健身打卡#', null, 5.4, 254],
  [10, '健身打卡', '下班去健身房撸了一小时铁，比躺着刷手机舒服多了，运动完的快乐是实打实的。#健身打卡#', null, 5.8, 198],
  [6, '校园生活', '图书馆占座成功，肖四也到手了，最后二十天，冲就完事了。#校园生活#', '/images/weibo_16.svg', 6.1, 445],
  [6, '校园生活', '模拟卷错了一片，晚上把错题全部重抄了一遍，一步一个脚印吧。#校园生活#', null, 6.4, 122],
  [11, '校园生活', '毕业前最后一次小组答辩结束了，全组去吃了顿火锅，散伙饭硬是吃出了庆功宴的味道。#校园生活#', '/images/weibo_18.svg', 6.8, 610]
];

// 测试评论数据: [微博序号, 评论人序号, 内容, 发布时间(微博发布后小时数)]
const zhang521SeedComments = [
  [1, 2, '求测评！续航到底怎么样？', 2],
  [1, 7, '外屏亮度这点对户外党太重要了', 3],
  [1, 11, '蹲一个详细开箱', 5],
  [2, 7, '我也该给老爷机换块固态了', 4],
  [4, 5, '求路线分享！', 1],
  [4, 12, '这条路线秋天去更美', 3],
  [4, 10, '收藏了，下周就去', 6],
  [5, 2, '构图太舒服了，求调色参数', 2],
  [6, 8, '夜爬泰山是每个大学生该有的体验', 5],
  [7, 3, '这家我上周也去过，老板还会拉花', 2],
  [7, 6, '考研期间全靠咖啡续命', 4],
  [7, 1, '豆单小黑板这个细节好评', 8],
  [8, 3, '炸串配冰可乐，绝了', 3],
  [9, 9, '水煮鱼配米饭能干三碗', 2],
  [9, 2, '辣度能选吗，我不太能吃辣', 5],
  [10, 11, '彩蛋攻略出一下呗', 3],
  [10, 8, '第二遍看确实完全不同的感受', 6],
  [11, 4, '这部剧的服化道也太用心了', 2],
  [11, 8, '机场偶遇那场戏我反复看了五遍', 4],
  [13, 10, '自重深蹲膜拜，我还差二十斤', 3],
  [14, 8, '早上这个点空气是真的好', 2],
  [15, 13, '运动完洗个澡，一天疲惫都没了', 3],
  [16, 3, '一起加油，图书馆三楼见', 2],
  [18, 12, '毕业快乐，前程似锦', 4]
];

// 写入测试数据：仅用户表为空时执行（重复启动不会重复插入）
function zhang521Seed() {
  const zhang521Count = zhang521Db.prepare('SELECT COUNT(*) AS c FROM zhang521_user').get().c;
  if (zhang521Count > 0) {
    console.log(`zhang521 数据库已初始化（用户 ${zhang521Count} 条），跳过测试数据写入`);
    return;
  }
  const zhang521Now = Date.now();
  const zhang521PassHash = bcrypt.hashSync('Passw0rd521', 10);
  const zhang521AdminHash = bcrypt.hashSync('Admin@521', 10);
  const zhang521InsertUser = zhang521Db.prepare(
    'INSERT INTO zhang521_user (username, password, nickname, avatar, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  const zhang521UserIds = {};
  for (const [idx, username, nickname, avatar, daysAgo] of zhang521SeedUsers) {
    const createdAt = zhang521FormatTime(new Date(zhang521Now - daysAgo * 86400000));
    const password = username === 'zhang521_admin' ? zhang521AdminHash : zhang521PassHash;
    const info = zhang521InsertUser.run(username, password, nickname, avatar, createdAt);
    zhang521UserIds[idx] = Number(info.lastInsertRowid);
  }

  // 插入微博并记录各条微博的自增 id 与发布时间戳（供评论关联）
  const zhang521InsertWeibo = zhang521Db.prepare(
    'INSERT INTO zhang521_weibo (user_id, content, image, topic, views, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const zhang521WeiboIds = {};
  const zhang521WeiboTimes = {};
  for (let i = 0; i < zhang521SeedWeibos.length; i++) {
    const [userIdx, topic, content, image, daysAgo, views] = zhang521SeedWeibos[i];
    const ts = zhang521Now - daysAgo * 86400000;
    const info = zhang521InsertWeibo.run(
      zhang521UserIds[userIdx], content, image, topic, views, zhang521FormatTime(new Date(ts))
    );
    zhang521WeiboIds[i + 1] = Number(info.lastInsertRowid);
    zhang521WeiboTimes[i + 1] = ts;
  }

  // 插入评论（时间 = 所属微博发布时间 + 偏移小时）
  const zhang521InsertComment = zhang521Db.prepare(
    'INSERT INTO zhang521_comment (weibo_id, user_id, content, created_at) VALUES (?, ?, ?, ?)'
  );
  for (const [weiboIdx, userIdx, content, hoursAfter] of zhang521SeedComments) {
    const ts = zhang521WeiboTimes[weiboIdx] + hoursAfter * 3600000;
    zhang521InsertComment.run(
      zhang521WeiboIds[weiboIdx], zhang521UserIds[userIdx], content, zhang521FormatTime(new Date(ts))
    );
  }
  console.log('zhang521 测试数据初始化完成: 用户 13 / 微博 18 / 评论 24');
}

zhang521Seed();

module.exports = { zhang521Db, zhang521FormatTime };
