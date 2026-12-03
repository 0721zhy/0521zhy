/**
 * 文件说明: 简易 .env 解析模块（按行读取 KEY=VALUE，避免引入 dotenv 依赖）
 * 姓名：【张海玉】 | 学号：【24001010521】
 * 时间：2026.11.30 | 大模型：{Glm.5.3.flash}
 */
const fs = require('fs');
const path = require('path');

// 逐行解析 backend/.env，返回键值对对象（文件不存在时返回空对象）
function zhangLoadEnv() {
  const zhangResult = {};
  const zhangFile = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(zhangFile)) {
    return zhangResult;
  }
  const zhangLines = fs.readFileSync(zhangFile, 'utf8').split(/\r?\n/);
  for (const zhangLine of zhangLines) {
    const zhangTrim = zhangLine.trim();
    if (!zhangTrim || zhangTrim.startsWith('#')) {
      continue;
    }
    const zhangIdx = zhangTrim.indexOf('=');
    if (zhangIdx === -1) {
      continue;
    }
    const zhangKey = zhangTrim.slice(0, zhangIdx).trim();
    let zhangValue = zhangTrim.slice(zhangIdx + 1).trim();
    // 去除值两侧包裹的引号
    if (zhangValue.length > 1 &&
        ((zhangValue.startsWith('"') && zhangValue.endsWith('"')) ||
         (zhangValue.startsWith("'") && zhangValue.endsWith("'")))) {
      zhangValue = zhangValue.slice(1, -1);
    }
    if (zhangKey) {
      zhangResult[zhangKey] = zhangValue;
    }
  }
  return zhangResult;
}

module.exports = zhangLoadEnv();
