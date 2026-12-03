/**
 * 文件说明: 微博项目数据库重建脚本（建表 + 全部测试数据，可在空 SQLite 库直接执行）
 * 姓名: zhang521
 * 学号: zhang521
 * 时间: 2026-12
 */

DROP TABLE IF EXISTS zhang521_comment;
DROP TABLE IF EXISTS zhang521_weibo;
DROP TABLE IF EXISTS zhang521_user;
DROP TABLE IF EXISTS zhang521_token;

CREATE TABLE zhang521_user (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  nickname TEXT,
  avatar TEXT,
  created_at TEXT
);

CREATE TABLE zhang521_weibo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  image TEXT,
  topic TEXT,
  views INTEGER DEFAULT 0,
  created_at TEXT,
  FOREIGN KEY (user_id) REFERENCES zhang521_user(id)
);

CREATE TABLE zhang521_comment (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  weibo_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT,
  FOREIGN KEY (weibo_id) REFERENCES zhang521_weibo(id),
  FOREIGN KEY (user_id) REFERENCES zhang521_user(id)
);

CREATE TABLE zhang521_token (
  token TEXT PRIMARY KEY,
  user_id INTEGER,
  expired_at TEXT
);

CREATE INDEX idx_zhang521_weibo_topic ON zhang521_weibo(topic);
CREATE INDEX idx_zhang521_weibo_user ON zhang521_weibo(user_id);
CREATE INDEX idx_zhang521_comment_weibo ON zhang521_comment(weibo_id);

-- zhang521_user 测试数据（13 条）
INSERT INTO zhang521_user (id, username, password, nickname, avatar, created_at) VALUES (1, 'zhang521_shuzhang', '$2b$10$M6f3SQxDMyfkB6sciFurUeGLtxqhN3Kp98BhrG3cB.nZIpLWnci6e', '数码老张', '/images/avatar1.png', '2026-11-01 15:44:33');
INSERT INTO zhang521_user (id, username, password, nickname, avatar, created_at) VALUES (2, 'zhang521_lvyou', '$2b$10$M6f3SQxDMyfkB6sciFurUeGLtxqhN3Kp98BhrG3cB.nZIpLWnci6e', '旅游笔记', '/images/avatar2.png', '2026-11-03 15:44:33');
INSERT INTO zhang521_user (id, username, password, nickname, avatar, created_at) VALUES (3, 'zhang521_meishi', '$2b$10$M6f3SQxDMyfkB6sciFurUeGLtxqhN3Kp98BhrG3cB.nZIpLWnci6e', '美食侦探小王', '/images/avatar3.png', '2026-11-05 15:44:33');
INSERT INTO zhang521_user (id, username, password, nickname, avatar, created_at) VALUES (4, 'zhang521_yingshi', '$2b$10$M6f3SQxDMyfkB6sciFurUeGLtxqhN3Kp98BhrG3cB.nZIpLWnci6e', '影视杂谈', '/images/avatar4.png', '2026-11-06 15:44:33');
INSERT INTO zhang521_user (id, username, password, nickname, avatar, created_at) VALUES (5, 'zhang521_jianshen', '$2b$10$M6f3SQxDMyfkB6sciFurUeGLtxqhN3Kp98BhrG3cB.nZIpLWnci6e', '健身打卡人', '/images/avatar5.png', '2026-11-08 15:44:33');
INSERT INTO zhang521_user (id, username, password, nickname, avatar, created_at) VALUES (6, 'zhang521_kaoyan', '$2b$10$M6f3SQxDMyfkB6sciFurUeGLtxqhN3Kp98BhrG3cB.nZIpLWnci6e', '考研日记', '/images/avatar6.png', '2026-11-11 15:44:33');
INSERT INTO zhang521_user (id, username, password, nickname, avatar, created_at) VALUES (7, 'zhang521_kafei', '$2b$10$M6f3SQxDMyfkB6sciFurUeGLtxqhN3Kp98BhrG3cB.nZIpLWnci6e', '咖啡因依赖', '/images/avatar7.png', '2026-11-13 15:44:33');
INSERT INTO zhang521_user (id, username, password, nickname, avatar, created_at) VALUES (8, 'zhang521_sheying', '$2b$10$M6f3SQxDMyfkB6sciFurUeGLtxqhN3Kp98BhrG3cB.nZIpLWnci6e', '摄影手记', '/images/avatar8.png', '2026-11-15 15:44:33');
INSERT INTO zhang521_user (id, username, password, nickname, avatar, created_at) VALUES (9, 'zhang521_shenye', '$2b$10$M6f3SQxDMyfkB6sciFurUeGLtxqhN3Kp98BhrG3cB.nZIpLWnci6e', '深夜食堂常客', '/images/avatar9.png', '2026-11-18 15:44:33');
INSERT INTO zhang521_user (id, username, password, nickname, avatar, created_at) VALUES (10, 'zhang521_zhichang', '$2b$10$M6f3SQxDMyfkB6sciFurUeGLtxqhN3Kp98BhrG3cB.nZIpLWnci6e', '职场新人V', '/images/avatar10.png', '2026-11-21 15:44:33');
INSERT INTO zhang521_user (id, username, password, nickname, avatar, created_at) VALUES (11, 'zhang521_zhuiju', '$2b$10$M6f3SQxDMyfkB6sciFurUeGLtxqhN3Kp98BhrG3cB.nZIpLWnci6e', '追剧少女', '/images/avatar11.png', '2026-11-23 15:44:33');
INSERT INTO zhang521_user (id, username, password, nickname, avatar, created_at) VALUES (12, 'zhang521_chengye', '$2b$10$M6f3SQxDMyfkB6sciFurUeGLtxqhN3Kp98BhrG3cB.nZIpLWnci6e', '城野漫步', '/images/avatar12.png', '2026-11-25 15:44:33');
INSERT INTO zhang521_user (id, username, password, nickname, avatar, created_at) VALUES (13, 'zhang521_admin', '$2b$10$ouiCA7vCd1hGhniTx2xch.7swWnTSw1KpPFQI3ENssOF5ZGih7HUe', '管理员', '/images/avatar_admin.png', '2026-10-19 15:44:33');

-- zhang521_weibo 测试数据（18 条）
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (1, 1, '今天上手了新款折叠屏，手感比想象中轻不少，铰链质感也进步明显，外屏亮度直接拉满，续航晚上再测。#数码科技#', '/images/weibo_1.svg', '数码科技', 328, '2026-12-03 12:08:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (2, 1, '给老笔记本换了块固态硬盘，开机从四十秒干到八秒，这钱花得太值了，早换早享受。#数码科技#', NULL, '数码科技', 156, '2026-12-03 03:44:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (3, 10, '无线耳机又丢了一只，一查配单只的价格够买半副新的，厂商真是把生意做明白了。#数码科技#', NULL, '数码科技', 89, '2026-12-02 18:08:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (4, 2, '在大连滨海路骑行了一下午，海风和日落都太治愈了，路线整理好放评论区，周末走起。#旅行日记#', '/images/weibo_4.svg', '旅行日记', 512, '2026-12-02 10:56:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (5, 8, '带着相机去拍了初冬的银杏，金色叶片在取景框里比肉眼看到的还要浓，快门按了个够。#旅行日记#', '/images/weibo_5.svg', '旅行日记', 233, '2026-12-02 01:20:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (6, 12, '凌晨四点的泰山，登山道上全是头灯，登顶那刻的日出把一整夜的疲惫都清零了。#旅行日记#', NULL, '旅行日记', 664, '2026-12-01 13:20:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (7, 7, '发现一家开在巷子里的手冲咖啡店，豆单每天手写在小黑板上，老板说今天的豆子有茉莉花香。#美食探店#', '/images/weibo_7.svg', '美食探店', 402, '2026-12-01 03:44:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (8, 9, '凌晨的炸串摊是打工人的精神避难所，多撒辣椒面多刷酱，谢谢老板。#美食探店#', NULL, '美食探店', 178, '2026-11-30 15:44:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (9, 3, '新开的川菜馆试了水煮鱼，鱼片嫩得筷子一夹就断，就是吃完连灌了两瓶水。#美食探店#', '/images/weibo_9.svg', '美食探店', 295, '2026-11-30 06:08:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (10, 4, '二刷了那部科幻片，第一遍看场面第二遍看细节，导演在背景里埋的彩蛋实在太多了。#影视娱乐#', '/images/weibo_10.svg', '影视娱乐', 533, '2026-11-29 20:32:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (11, 11, '一口气追完八集根本停不下来，男女主对手戏张力拉满，编剧求你别刀我。#影视娱乐#', '/images/weibo_11.svg', '影视娱乐', 876, '2026-11-29 10:56:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (12, 4, '老片重映厅里坐了不到十个人，但配乐每次响起都有人轻轻跟着哼，这就是大银幕的浪漫。#影视娱乐#', NULL, '影视娱乐', 141, '2026-11-29 01:20:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (13, 5, '深蹲重量终于上到自重了，从空杆到自重用了半年，数据不会骗人，继续练。#健身打卡#', '/images/weibo_13.svg', '健身打卡', 367, '2026-11-28 15:44:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (14, 5, '晨跑五公里打卡，今天空气很干净，配速比上周快了十五秒，状态回来了。#健身打卡#', NULL, '健身打卡', 254, '2026-11-28 06:08:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (15, 10, '下班去健身房撸了一小时铁，比躺着刷手机舒服多了，运动完的快乐是实打实的。#健身打卡#', NULL, '健身打卡', 198, '2026-11-27 20:32:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (16, 6, '图书馆占座成功，肖四也到手了，最后二十天，冲就完事了。#校园生活#', '/images/weibo_16.svg', '校园生活', 445, '2026-11-27 13:20:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (17, 6, '模拟卷错了一片，晚上把错题全部重抄了一遍，一步一个脚印吧。#校园生活#', NULL, '校园生活', 122, '2026-11-27 06:08:33');
INSERT INTO zhang521_weibo (id, user_id, content, image, topic, views, created_at) VALUES (18, 11, '毕业前最后一次小组答辩结束了，全组去吃了顿火锅，散伙饭硬是吃出了庆功宴的味道。#校园生活#', '/images/weibo_18.svg', '校园生活', 610, '2026-11-26 20:32:33');

-- zhang521_comment 测试数据（24 条）
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (1, 1, 2, '求测评！续航到底怎么样？', '2026-12-03 14:08:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (2, 1, 7, '外屏亮度这点对户外党太重要了', '2026-12-03 15:08:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (3, 1, 11, '蹲一个详细开箱', '2026-12-03 17:08:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (4, 2, 7, '我也该给老爷机换块固态了', '2026-12-03 07:44:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (5, 4, 5, '求路线分享！', '2026-12-02 11:56:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (6, 4, 12, '这条路线秋天去更美', '2026-12-02 13:56:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (7, 4, 10, '收藏了，下周就去', '2026-12-02 16:56:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (8, 5, 2, '构图太舒服了，求调色参数', '2026-12-02 03:20:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (9, 6, 8, '夜爬泰山是每个大学生该有的体验', '2026-12-01 18:20:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (10, 7, 3, '这家我上周也去过，老板还会拉花', '2026-12-01 05:44:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (11, 7, 6, '考研期间全靠咖啡续命', '2026-12-01 07:44:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (12, 7, 1, '豆单小黑板这个细节好评', '2026-12-01 11:44:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (13, 8, 3, '炸串配冰可乐，绝了', '2026-11-30 18:44:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (14, 9, 9, '水煮鱼配米饭能干三碗', '2026-11-30 08:08:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (15, 9, 2, '辣度能选吗，我不太能吃辣', '2026-11-30 11:08:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (16, 10, 11, '彩蛋攻略出一下呗', '2026-11-29 23:32:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (17, 10, 8, '第二遍看确实完全不同的感受', '2026-11-30 02:32:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (18, 11, 4, '这部剧的服化道也太用心了', '2026-11-29 12:56:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (19, 11, 8, '机场偶遇那场戏我反复看了五遍', '2026-11-29 14:56:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (20, 13, 10, '自重深蹲膜拜，我还差二十斤', '2026-11-28 18:44:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (21, 14, 8, '早上这个点空气是真的好', '2026-11-28 08:08:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (22, 15, 13, '运动完洗个澡，一天疲惫都没了', '2026-11-27 23:32:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (23, 16, 3, '一起加油，图书馆三楼见', '2026-11-27 15:20:33');
INSERT INTO zhang521_comment (id, weibo_id, user_id, content, created_at) VALUES (24, 18, 12, '毕业快乐，前程似锦', '2026-11-27 00:32:33');

