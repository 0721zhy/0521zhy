/**
 * 文件说明: 简易 .env 解析模块（按行读取 KEY=VALUE，避免引入 dotenv 依赖）
 * 姓名: zhang521
 * 学号: zhang521
 * 时间: 2026-12
 */
const fs = require('fs');
const path = require('path');

// 逐行解析 backend/.env，返回键值对对象（文件不存在时返回空对象）
function zhang521LoadEnv() {
  const zhang521Result = {};
  const zhang521File = path.join(__dirname, '.env');
  if (!fs.existsSync(zhang521File)) {
    return zhang521Result;
  }
  const zhang521Lines = fs.readFileSync(zhang521File, 'utf8').split(/\r?\n/);
  for (const zhang521Line of zhang521Lines) {
    const zhang521Trim = zhang521Line.trim();
    if (!zhang521Trim || zhang521Trim.startsWith('#')) {
      continue;
    }
    const zhang521Idx = zhang521Trim.indexOf('=');
    if (zhang521Idx === -1) {
      continue;
    }
    const zhang521Key = zhang521Trim.slice(0, zhang521Idx).trim();
    let zhang521Value = zhang521Trim.slice(zhang521Idx + 1).trim();
    // 去除值两侧包裹的引号
    if (zhang521Value.length > 1 &&
        ((zhang521Value.startsWith('"') && zhang521Value.endsWith('"')) ||
         (zhang521Value.startsWith("'") && zhang521Value.endsWith("'")))) {
      zhang521Value = zhang521Value.slice(1, -1);
    }
    if (zhang521Key) {
      zhang521Result[zhang521Key] = zhang521Value;
    }
  }
  return zhang521Result;
}

module.exports = zhang521LoadEnv();
