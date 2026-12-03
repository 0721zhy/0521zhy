/**
 * 文件说明: MySQL 连接池初始化（mysql2/promise），并提供统一时间格式化工具
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
const mysql = require('mysql2/promise');
const zhangEnv = require('./zhang_env');

// 创建 MySQL 连接池：所有凭据均来自 backend/.env，不写死在代码中
const zhangPool = mysql.createPool({
  host: zhangEnv.DB_HOST || '127.0.0.1',
  user: zhangEnv.DB_USER || 'root',
  password: zhangEnv.DB_PASSWORD || '',
  database: zhangEnv.DB_NAME || 'zhang_weibo_mobile_db',
  port: Number(zhangEnv.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  // 让 DATETIME 以 'YYYY-MM-DD HH:mm:ss' 字符串返回，保持与原接口一致的字段格式
  dateStrings: true
});

// 时间格式化：yyyy-MM-dd HH:mm:ss
function zhangFormatTime(zhangDate) {
  const zhangP = (zhangN) => String(zhangN).padStart(2, '0');
  return `${zhangDate.getFullYear()}-${zhangP(zhangDate.getMonth() + 1)}-${zhangP(zhangDate.getDate())} ${zhangP(zhangDate.getHours())}:${zhangP(zhangDate.getMinutes())}:${zhangP(zhangDate.getSeconds())}`;
}

module.exports = { zhangPool, zhangFormatTime };
