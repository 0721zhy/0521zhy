# 图片素材来源说明（真实照片，全部本地化）

本项目页面中的所有配图与人像均来自 **Unsplash**（https://unsplash.com）的免费授权真实摄影作品，
不使用 AI 生成图片、不使用带文字截图。所有文件已下载至 `frontend/images/real/`，运行时不请求任何外网资源。

- 授权说明：Unsplash License（可免费用于商业与非商业项目，无需署名，本项目仍在此完整标注来源以示可追溯）。
- 下载参数：微博配图 `w=800&h=600&fit=crop&q=80`；头像 `w=200&h=200&fit=crop&q=80`。
- 校验：全部文件为 HTTP 200 实际下载所得，已逐张人工查看确认为真实摄影照片。

## 微博配图

| 文件 | 原图地址（Unsplash） | 内容 |
| --- | --- | --- |
| weibo_1.jpg | https://images.unsplash.com/photo-1517336714731-489689fd1ca8 | 笔记本键盘特写（数码） |
| weibo_2.jpg | https://images.unsplash.com/photo-1519389950473-47ba0277781c | 多人使用电脑办公（数码） |
| weibo_3.jpg | https://images.unsplash.com/photo-1518770660439-4636190af475 | 电路板元件（数码） |
| weibo_4.jpg | https://images.unsplash.com/photo-1501785888041-af3ef285b470 | 山野湖泊风景（旅行） |
| weibo_5.jpg | https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1 | 公路旅行（旅行） |
| weibo_6.jpg | https://images.unsplash.com/photo-1469474968028-56623f02e42e | 森林晨雾（旅行） |
| weibo_7.jpg | https://images.unsplash.com/photo-1504674900247-0877df9cc836 | 餐桌菜品（美食） |
| weibo_8.jpg | https://images.unsplash.com/photo-1517248135467-4c7edcad34c4 | 餐厅内景（美食） |
| weibo_9.jpg | https://images.unsplash.com/photo-1495474472287-4d71bcdd2085 | 咖啡与甜点（美食） |
| weibo_10.jpg | https://images.unsplash.com/photo-1489599849927-2ee91cede3ba | 影院银幕（影视） |
| weibo_11.jpg | https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c | 电影放映机与观众（影视） |
| weibo_12.jpg | https://images.unsplash.com/photo-1478720568477-152d9b164e26 | 家庭影院屏幕（影视） |
| weibo_13.jpg | https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b | 健身房器械训练（健身） |
| weibo_14.jpg | https://images.unsplash.com/photo-1534438327276-14e5300c3a48 | 健身房训练（健身） |
| weibo_15.jpg | https://images.unsplash.com/photo-1517836357463-d25dfeac3438 | 力量训练（健身） |
| weibo_16.jpg | https://images.unsplash.com/photo-1521587760476-6c12a4b040da | 图书馆书架（校园） |
| weibo_17.jpg | https://images.unsplash.com/photo-1517486808906-6ca8b3f04846 | 教室学习（校园） |
| weibo_18.jpg | https://images.unsplash.com/photo-1503676260728-1c00da094a0b | 毕业生抛帽（校园） |

## 用户头像

| 文件 | 原图地址（Unsplash） |
| --- | --- |
| avatar1.jpg | https://images.unsplash.com/photo-1500648767791-00dcc994a43e |
| avatar2.jpg | https://images.unsplash.com/photo-1494790108377-be9c29b29330 |
| avatar3.jpg | https://images.unsplash.com/photo-1534528741775-53994a69daeb |
| avatar4.jpg | https://images.unsplash.com/photo-1506794778202-cad84cf45f1d |
| avatar5.jpg | https://images.unsplash.com/photo-1517841905240-472988babdf9 |
| avatar6.jpg | https://images.unsplash.com/photo-1527980965255-d3b416303d12 |
| avatar7.jpg | https://images.unsplash.com/photo-1535713875002-d1d0cf377fde |
| avatar8.jpg | https://images.unsplash.com/photo-1544005313-94ddf0286df2 |
| avatar9.jpg | https://images.unsplash.com/photo-1519085360753-af0119f7cbe7 |
| avatar10.jpg | https://images.unsplash.com/photo-1502685104226-ee32379fefbe |
| avatar11.jpg | https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d |
| avatar12.jpg | https://images.unsplash.com/photo-1438761681033-6461ffad8d80 |
| avatar13.jpg | https://images.unsplash.com/photo-1487412720507-e7ab37603c6f |
| avatar_admin.jpg | https://images.unsplash.com/photo-1472099645785-5658abf4ff4e |

## 说明

- 原 `images/*.svg` 为项目早期自绘占位图，现保留作为后备资源，页面已统一改用上述真实照片。
- 数据库 `zhang_user.avatar`、`zhang_weibo.image` 字段已同步更新为 `/images/real/*.jpg`，
  重建脚本 `backend/sql/zhang_init.sql` 与 `backend/zhang_database.md` 已一并修改，可按文档直接还原。
