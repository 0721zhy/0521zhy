<!--
/**
 * 文件说明: 微博移动端项目数据库文档（建库建表 SQL 与全部测试数据，可据此重建数据库）
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
-->

# 微博移动端数据库文档

- 数据库：MySQL 8.0
- 库名：`zhang_weibo_mobile_db`
- 字符集：`utf8mb4`
- 表：`zhang_user`、`zhang_weibo`、`zhang_comment`、`zhang_token`
- 测试数据：用户 13 条、微博 18 条、评论 24 条
- 后台新增用户 / 评论直接写入现有 `zhang_user` / `zhang_comment` 表，无新增表结构，不影响下方重建 SQL

## 一、重建步骤

1. 确保本机 MySQL 服务已启动。
2. 在 `backend` 目录执行以下命令（密码由命令行交互输入，不写入文档与代码）：

```bash
mysql -u root -p --default-character-set=utf8mb4 < sql/zhang_init.sql
```

3. 执行完成后可用以下语句校验：

```sql
USE zhang_weibo_mobile_db;
SELECT (SELECT COUNT(*) FROM zhang_user) AS users,
       (SELECT COUNT(*) FROM zhang_weibo) AS weibos,
       (SELECT COUNT(*) FROM zhang_comment) AS comments;
```

预期结果：`13 / 18 / 24`。

## 二、完整初始化 SQL（按执行顺序）

```sql
-- 1. 建库（若不存在则创建，字符集 utf8mb4）
CREATE DATABASE IF NOT EXISTS zhang_weibo_mobile_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE zhang_weibo_mobile_db;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 2. 删除旧表（按外键依赖倒序）
DROP TABLE IF EXISTS zhang_comment;
DROP TABLE IF EXISTS zhang_weibo;
DROP TABLE IF EXISTS zhang_token;
DROP TABLE IF EXISTS zhang_user;

-- 3. 建表

-- 用户表
CREATE TABLE zhang_user (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '用户主键',
  username VARCHAR(50) NOT NULL COMMENT '登录用户名',
  password VARCHAR(100) NOT NULL COMMENT 'bcrypt 加密后的密码',
  nickname VARCHAR(50) DEFAULT NULL COMMENT '昵称',
  avatar VARCHAR(255) DEFAULT NULL COMMENT '头像地址',
  created_at DATETIME DEFAULT NULL COMMENT '注册时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_zhang_user_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- 微博表
CREATE TABLE zhang_weibo (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '微博主键',
  user_id INT UNSIGNED NOT NULL COMMENT '作者用户 id',
  content TEXT NOT NULL COMMENT '微博正文',
  image VARCHAR(255) DEFAULT NULL COMMENT '配图地址',
  topic VARCHAR(50) DEFAULT NULL COMMENT '话题',
  views INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '浏览量',
  created_at DATETIME DEFAULT NULL COMMENT '发布时间',
  PRIMARY KEY (id),
  KEY idx_zhang_weibo_topic (topic),
  KEY idx_zhang_weibo_user (user_id),
  KEY idx_zhang_weibo_created (created_at),
  CONSTRAINT fk_zhang_weibo_user FOREIGN KEY (user_id) REFERENCES zhang_user (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='微博表';

-- 评论表
CREATE TABLE zhang_comment (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '评论主键',
  weibo_id INT UNSIGNED NOT NULL COMMENT '所属微博 id',
  user_id INT UNSIGNED NOT NULL COMMENT '评论人用户 id',
  content TEXT NOT NULL COMMENT '评论内容',
  created_at DATETIME DEFAULT NULL COMMENT '评论时间',
  PRIMARY KEY (id),
  KEY idx_zhang_comment_weibo (weibo_id),
  KEY idx_zhang_comment_user (user_id),
  CONSTRAINT fk_zhang_comment_weibo FOREIGN KEY (weibo_id) REFERENCES zhang_weibo (id),
  CONSTRAINT fk_zhang_comment_user FOREIGN KEY (user_id) REFERENCES zhang_user (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='评论表';

-- token 表（服务端随机 token 方案）
CREATE TABLE zhang_token (
  token VARCHAR(64) NOT NULL COMMENT '登录令牌',
  user_id INT UNSIGNED DEFAULT NULL COMMENT '所属用户 id',
  expired_at DATETIME DEFAULT NULL COMMENT '过期时间',
  PRIMARY KEY (token),
  KEY idx_zhang_token_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='登录令牌表';

-- 4. 测试数据

-- 4.1 用户 13 条（普通用户密码 Passw0rd521，管理员密码 123456，均为 bcrypt 密文）
INSERT INTO zhang_user (id, username, password, nickname, avatar, created_at) VALUES
(1, 'zhang_szhang', '$2b$10$Nuabxhkhpeeixkc2RhDuJOmJ0yQaIkZFe/SE6hVd8.vsTfAwoGsWW', '数码老张', '/images/real/avatar1.jpg', DATE_SUB(NOW(), INTERVAL 32 DAY)),
(2, 'zhang_lvyou', '$2b$10$Nuabxhkhpeeixkc2RhDuJOmJ0yQaIkZFe/SE6hVd8.vsTfAwoGsWW', '旅游笔记', '/images/real/avatar2.jpg', DATE_SUB(NOW(), INTERVAL 30 DAY)),
(3, 'zhang_meishi', '$2b$10$Nuabxhkhpeeixkc2RhDuJOmJ0yQaIkZFe/SE6hVd8.vsTfAwoGsWW', '美食侦探小王', '/images/real/avatar3.jpg', DATE_SUB(NOW(), INTERVAL 28 DAY)),
(4, 'zhang_yingshi', '$2b$10$Nuabxhkhpeeixkc2RhDuJOmJ0yQaIkZFe/SE6hVd8.vsTfAwoGsWW', '影视杂谈', '/images/real/avatar4.jpg', DATE_SUB(NOW(), INTERVAL 27 DAY)),
(5, 'zhang_jsuser', '$2b$10$Nuabxhkhpeeixkc2RhDuJOmJ0yQaIkZFe/SE6hVd8.vsTfAwoGsWW', '健身打卡人', '/images/real/avatar5.jpg', DATE_SUB(NOW(), INTERVAL 25 DAY)),
(6, 'zhang_kaoyan', '$2b$10$Nuabxhkhpeeixkc2RhDuJOmJ0yQaIkZFe/SE6hVd8.vsTfAwoGsWW', '考研日记', '/images/real/avatar6.jpg', DATE_SUB(NOW(), INTERVAL 22 DAY)),
(7, 'zhang_kafei', '$2b$10$Nuabxhkhpeeixkc2RhDuJOmJ0yQaIkZFe/SE6hVd8.vsTfAwoGsWW', '咖啡因依赖', '/images/real/avatar7.jpg', DATE_SUB(NOW(), INTERVAL 20 DAY)),
(8, 'zhang_sheying', '$2b$10$Nuabxhkhpeeixkc2RhDuJOmJ0yQaIkZFe/SE6hVd8.vsTfAwoGsWW', '摄影手记', '/images/real/avatar8.jpg', DATE_SUB(NOW(), INTERVAL 18 DAY)),
(9, 'zhang_shenye', '$2b$10$Nuabxhkhpeeixkc2RhDuJOmJ0yQaIkZFe/SE6hVd8.vsTfAwoGsWW', '深夜食堂常客', '/images/real/avatar9.jpg', DATE_SUB(NOW(), INTERVAL 15 DAY)),
(10, 'zhang_zcuser', '$2b$10$Nuabxhkhpeeixkc2RhDuJOmJ0yQaIkZFe/SE6hVd8.vsTfAwoGsWW', '职场新人V', '/images/real/avatar10.jpg', DATE_SUB(NOW(), INTERVAL 12 DAY)),
(11, 'zhang_zhuiju', '$2b$10$Nuabxhkhpeeixkc2RhDuJOmJ0yQaIkZFe/SE6hVd8.vsTfAwoGsWW', '追剧少女', '/images/real/avatar11.jpg', DATE_SUB(NOW(), INTERVAL 10 DAY)),
(12, 'zhang_chengye', '$2b$10$Nuabxhkhpeeixkc2RhDuJOmJ0yQaIkZFe/SE6hVd8.vsTfAwoGsWW', '城野漫步', '/images/real/avatar12.jpg', DATE_SUB(NOW(), INTERVAL 8 DAY)),
(13, 'zhang_admin', '$2b$10$0rOkKUru3gyPlBZrF.g2U.xdn1Fu7GM2pKdVoI35r5ZXmDH/pG3ii', '管理员', '//images/real/avatar_admin.jpg', DATE_SUB(NOW(), INTERVAL 45 DAY));

-- 4.2 微博 18 条（六大话题，created_at 分布在近 7 天）
INSERT INTO zhang_weibo (id, user_id, content, image, topic, views, created_at) VALUES
(1, 1, '今天上手了新款折叠屏，手感比想象中轻不少，铰链质感也进步明显，外屏亮度直接拉满，续航晚上再测。#数码科技#', '/images/real/weibo_1.jpg', '数码科技', 328, DATE_SUB(NOW(), INTERVAL 216 MINUTE)),
(2, 1, '给老笔记本换了块固态硬盘，开机从四十秒干到八秒，这钱花得太值了，早换早享受。#数码科技#', NULL, '数码科技', 156, DATE_SUB(NOW(), INTERVAL 720 MINUTE)),
(3, 10, '无线耳机又丢了一只，一查配单只的价格够买半副新的，厂商真是把生意做明白了。#数码科技#', NULL, '数码科技', 89, DATE_SUB(NOW(), INTERVAL 1296 MINUTE)),
(4, 2, '在大连滨海路骑行了一下午，海风和日落都太治愈了，路线整理好放评论区，周末走起。#旅行日记#', '/images/real/weibo_4.jpg', '旅行日记', 512, DATE_SUB(NOW(), INTERVAL 1728 MINUTE)),
(5, 8, '带着相机去拍了初冬的银杏，金色叶片在取景框里比肉眼看到的还要浓，快门按了个够。#旅行日记#', '/images/real/weibo_5.jpg', '旅行日记', 233, DATE_SUB(NOW(), INTERVAL 2304 MINUTE)),
(6, 12, '凌晨四点的泰山，登山道上全是头灯，登顶那刻的日出把一整夜的疲惫都清零了。#旅行日记#', NULL, '旅行日记', 664, DATE_SUB(NOW(), INTERVAL 3024 MINUTE)),
(7, 7, '发现一家开在巷子里的手冲咖啡店，豆单每天手写在小黑板上，老板说今天的豆子有茉莉花香。#美食探店#', '/images/real/weibo_7.jpg', '美食探店', 402, DATE_SUB(NOW(), INTERVAL 3600 MINUTE)),
(8, 9, '凌晨的炸串摊是打工人的精神避难所，多撒辣椒面多刷酱，谢谢老板。#美食探店#', NULL, '美食探店', 178, DATE_SUB(NOW(), INTERVAL 4320 MINUTE)),
(9, 3, '新开的川菜馆试了水煮鱼，鱼片嫩得筷子一夹就断，就是吃完连灌了两瓶水。#美食探店#', '/images/real/weibo_9.jpg', '美食探店', 295, DATE_SUB(NOW(), INTERVAL 4896 MINUTE)),
(10, 4, '二刷了那部科幻片，第一遍看场面第二遍看细节，导演在背景里埋的彩蛋实在太多了。#影视娱乐#', '/images/real/weibo_10.jpg', '影视娱乐', 533, DATE_SUB(NOW(), INTERVAL 5472 MINUTE)),
(11, 11, '一口气追完八集根本停不下来，男女主对手戏张力拉满，编剧求你别刀我。#影视娱乐#', '/images/real/weibo_11.jpg', '影视娱乐', 876, DATE_SUB(NOW(), INTERVAL 6048 MINUTE)),
(12, 4, '老片重映厅里坐了不到十个人，但配乐每次响起都有人轻轻跟着哼，这就是大银幕的浪漫。#影视娱乐#', NULL, '影视娱乐', 141, DATE_SUB(NOW(), INTERVAL 6624 MINUTE)),
(13, 5, '深蹲重量终于上到自重了，从空杆到自重用了半年，数据不会骗人，继续练。#健身打卡#', '/images/real/weibo_13.jpg', '健身打卡', 367, DATE_SUB(NOW(), INTERVAL 7200 MINUTE)),
(14, 5, '晨跑五公里打卡，今天空气很干净，配速比上周快了十五秒，状态回来了。#健身打卡#', NULL, '健身打卡', 254, DATE_SUB(NOW(), INTERVAL 7776 MINUTE)),
(15, 10, '下班去健身房撸了一小时铁，比躺着刷手机舒服多了，运动完的快乐是实打实的。#健身打卡#', NULL, '健身打卡', 198, DATE_SUB(NOW(), INTERVAL 8352 MINUTE)),
(16, 6, '图书馆占座成功，肖四也到手了，最后二十天，冲就完事了。#校园生活#', '/images/real/weibo_16.jpg', '校园生活', 445, DATE_SUB(NOW(), INTERVAL 8784 MINUTE)),
(17, 6, '模拟卷错了一片，晚上把错题全部重抄了一遍，一步一个脚印吧。#校园生活#', NULL, '校园生活', 122, DATE_SUB(NOW(), INTERVAL 9216 MINUTE)),
(18, 11, '毕业前最后一次小组答辩结束了，全组去吃了顿火锅，散伙饭硬是吃出了庆功宴的味道。#校园生活#', '/images/real/weibo_18.jpg', '校园生活', 610, DATE_SUB(NOW(), INTERVAL 9792 MINUTE));

-- 4.3 评论 24 条（评论时间为所属微博发布时间 + 偏移小时）
INSERT INTO zhang_comment (id, weibo_id, user_id, content, created_at) VALUES
(1, 1, 2, '求测评！续航到底怎么样？', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 1), INTERVAL 2 HOUR)),
(2, 1, 7, '外屏亮度这点对户外党太重要了', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 1), INTERVAL 3 HOUR)),
(3, 1, 11, '蹲一个详细开箱', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 1), INTERVAL 5 HOUR)),
(4, 2, 7, '我也该给老爷机换块固态了', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 2), INTERVAL 4 HOUR)),
(5, 4, 5, '求路线分享！', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 4), INTERVAL 1 HOUR)),
(6, 4, 12, '这条路线秋天去更美', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 4), INTERVAL 3 HOUR)),
(7, 4, 10, '收藏了，下周就去', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 4), INTERVAL 6 HOUR)),
(8, 5, 2, '构图太舒服了，求调色参数', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 5), INTERVAL 2 HOUR)),
(9, 6, 8, '夜爬泰山是每个大学生该有的体验', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 6), INTERVAL 5 HOUR)),
(10, 7, 3, '这家我上周也去过，老板还会拉花', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 7), INTERVAL 2 HOUR)),
(11, 7, 6, '考研期间全靠咖啡续命', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 7), INTERVAL 4 HOUR)),
(12, 7, 1, '豆单小黑板这个细节好评', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 7), INTERVAL 8 HOUR)),
(13, 8, 3, '炸串配冰可乐，绝了', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 8), INTERVAL 3 HOUR)),
(14, 9, 9, '水煮鱼配米饭能干三碗', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 9), INTERVAL 2 HOUR)),
(15, 9, 2, '辣度能选吗，我不太能吃辣', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 9), INTERVAL 5 HOUR)),
(16, 10, 11, '彩蛋攻略出一下呗', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 10), INTERVAL 3 HOUR)),
(17, 10, 8, '第二遍看确实完全不同的感受', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 10), INTERVAL 6 HOUR)),
(18, 11, 4, '这部剧的服化道也太用心了', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 11), INTERVAL 2 HOUR)),
(19, 11, 8, '机场偶遇那场戏我反复看了五遍', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 11), INTERVAL 4 HOUR)),
(20, 13, 10, '自重深蹲膜拜，我还差二十斤', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 13), INTERVAL 3 HOUR)),
(21, 14, 8, '早上这个点空气是真的好', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 14), INTERVAL 2 HOUR)),
(22, 15, 13, '运动完洗个澡，一天疲惫都没了', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 15), INTERVAL 3 HOUR)),
(23, 16, 3, '一起加油，图书馆三楼见', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 16), INTERVAL 2 HOUR)),
(24, 18, 12, '毕业快乐，前程似锦', DATE_ADD((SELECT created_at FROM zhang_weibo WHERE id = 18), INTERVAL 4 HOUR));

-- 5. 2026-12-07 新增微博互动计数字段（列表页直接展示点赞/转发，评论数由 zhang_comment 实时统计）
ALTER TABLE zhang_weibo
  ADD COLUMN like_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '点赞数' AFTER views,
  ADD COLUMN share_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '转发数' AFTER like_count;

UPDATE zhang_weibo SET like_count = 7 + (id * 13) % 240, share_count = 3 + (id * 3) % 17;

-- 6. 2026-12-10 补充登录令牌测试数据（8 条，对应 user_id 1~8，有效期 30 天）
INSERT IGNORE INTO zhang_token (token, user_id, expired_at) VALUES
('9aaba51639fb9cb5b284a9c0215f09139aaba51639fb9cb5b284a9c0215f0913', 1, DATE_ADD(NOW(), INTERVAL 30 DAY)),
('2288acaf31db2fb83ccbdecd24147f962288acaf31db2fb83ccbdecd24147f96', 2, DATE_ADD(NOW(), INTERVAL 30 DAY)),
('c0719e45183e8428aaca174ad5721925c0719e45183e8428aaca174ad5721925', 3, DATE_ADD(NOW(), INTERVAL 30 DAY)),
('ca8081ed1638a9fc838a32ce251e668fca8081ed1638a9fc838a32ce251e668f', 4, DATE_ADD(NOW(), INTERVAL 30 DAY)),
('39b86a20823b9649d972c29cfa68212c39b86a20823b9649d972c29cfa68212c', 5, DATE_ADD(NOW(), INTERVAL 30 DAY)),
('8848a0015e543a9c2147ab3d8dceb0ba8848a0015e543a9c2147ab3d8dceb0ba', 6, DATE_ADD(NOW(), INTERVAL 30 DAY)),
('3a517916d6dca188740df003b1ca2da93a517916d6dca188740df003b1ca2da9', 7, DATE_ADD(NOW(), INTERVAL 30 DAY)),
('9d3700166585641a310b12f3be84023e9d3700166585641a310b12f3be84023e', 8, DATE_ADD(NOW(), INTERVAL 30 DAY));

-- 7. 2026-12-10 管理员账号密码调整为 123456（普通账号保持不变）
UPDATE zhang_user SET password = '$2b$10$ZjP2PlAuLPz.dcwARvbcRuOdhKDmfpEQBmOo8BXyvhO0lBcgykgtO' WHERE username = 'zhang_admin';

SET FOREIGN_KEY_CHECKS = 1;
```
