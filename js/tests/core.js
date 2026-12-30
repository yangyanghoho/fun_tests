// 测试注册表。加新测试：在 js/tests/ 下新建一个文件调用 registerTest({...})，
// 在 index.html 里引入、在 sw.js 的 ASSETS 里加上即可，首页、记录、分享都会自动支持。
//
// registerTest 字段：
//   id        唯一 id（会写进历史记录和分享链接，定了就不要改）
//   cat       分类 id，见下面 CATS
//   name      名称；desc 一句话介绍；icon 内联 SVG（stroke 风格）
//   better    "low" 越小越好（反应时间）/ "high" 越大越好（记忆长度）
//   fmt(v)    成绩显示文字；unit 单位（图表用）
//   grades    等级表，从好到差排列：{ g: "S", lim, title, desc }，
//             better=low 时 v <= lim 落在该档，better=high 时 v >= lim；最后一档 lim 填 null 兜底
//   intro     开始前的说明（HTML 字符串数组，每条一行）
//   time      预计用时文字；audio: true 表示需要声音
//   profile   true 表示「档案型」测试（性格这类）：没有好坏、不算「最好成绩」，
//             成绩 v 填 0~100 之间的一个参考分（这里用作可信度），真正的结果放在 detail 里
//   run(stage, api)  开始测试。stage 是空容器；api.finish(v, x) 结束并保存，x 是可选的细节对象；
//             返回一个清理函数（用户中途退出时调用）
//   detail(x) 可选：结果页显示细节的 HTML
//   result(v, x) 可选：结果页主体（替换默认的等级大字），给档案型测试用
const CATS = [
  { id: "speed", name: "反应", desc: "眼和手有多快" },
  { id: "hearing", name: "听觉", desc: "耳朵能分辨多细的音高" },
  { id: "memory", name: "记忆", desc: "短时间能记住多少东西" },
  { id: "time", name: "时间", desc: "不看表，心里那只钟准不准" },
  { id: "self", name: "自我", desc: "你是哪一种人" },
];

const TESTS = [];
const TEST = {};
function registerTest(t) {
  TESTS.push(t);
  TEST[t.id] = t;
}

function gradeOf(t, v) {
  for (const g of t.grades) {
    if (g.lim == null) return g;
    if (t.better === "low" ? v <= g.lim : v >= g.lim) return g;
  }
  return t.grades[t.grades.length - 1];
}
// 两个成绩比较：a 比 b 好返回正数
const cmpScore = (t, a, b) => (t.better === "low" ? b - a : a - b);
function bestOf(t, recs) {
  if (t.profile) return recs[0] || null; // 档案型没有「最好」，取最新一次
  let b = null;
  for (const r of recs) if (b === null || cmpScore(t, r.v, b.v) > 0) b = r;
  return b;
}
// 等级表里每一档的范围文字，例如「≤ 200 ms」
function gradeRange(t, i) {
  const g = t.grades[i];
  if (g.lim == null) {
    const prev = t.grades[i - 1];
    return t.better === "low" ? `> ${t.fmt(prev.lim)}` : `< ${t.fmt(prev.lim)}`;
  }
  return (t.better === "low" ? "≤ " : "≥ ") + t.fmt(g.lim);
}

// 小工具
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
