// 测一测：路由、页面、分享、设置
const APP_VERSION = "1.2.0";
const $ = (s, el = document) => el.querySelector(s);
const main = $("#app");
const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const ICON = {
  home: `<svg viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/></svg>`,
  history: `<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v4h4"/><path d="M12 8v4l3 2"/></svg>`,
  settings: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>`,
  back: `<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>`,
  close: `<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
  share: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4"/></svg>`,
  again: `<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/></svg>`,
  trash: `<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>`,
  play: `<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>`,
  copy: `<svg viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>`,
  download: `<svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>`,
  trophy: `<svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>`,
};

/* ============ 主题 ============ */
const THEME_COLOR = { dark: "#0b0b14", light: "#f6f5fb" };
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  $('meta[name="theme-color"]').setAttribute("content", THEME_COLOR[t]);
}
$("#themeBtn").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try { localStorage.setItem("ceyice-theme", next); } catch {}
});
applyTheme(document.documentElement.dataset.theme || "dark");

/* ============ 小工具 ============ */
let toastTimer = 0;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
function fmtDate(iso, withTime = true) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const p = (n) => String(n).padStart(2, "0");
  const y = d.getFullYear() !== new Date().getFullYear() ? `${d.getFullYear()}年` : "";
  return `${y}${d.getMonth() + 1}月${d.getDate()}日${withTime ? ` ${p(d.getHours())}:${p(d.getMinutes())}` : ""}`;
}
const badge = (g, cls = "") => `<span class="badge g-${h(g.g)} ${cls}">${h(g.g)}</span>`;
const catOf = (t) => CATS.find((c) => c.id === t.cat) || CATS[0];

/* ============ 路由 ============ */
// #/  #/t/<测试>  #/r/<记录 id>  #/s/<分享数据>  #/history[/<测试>]  #/settings
let route = { name: "home", arg: "" };
let active = null;        // 进行中的测试的清理函数
let fresh = null;         // 刚完成的测试：{ id, prevBest }，结果页显示「新纪录」

function parseHash() {
  const [, name = "", ...rest] = (location.hash || "#/").slice(1).split("/");
  return { name: name || "home", arg: decodeURIComponent(rest.join("/")) };
}
function go(path) { location.hash = "#/" + path; }
function stopActive() {
  if (active) { try { active(); } catch (e) { console.warn(e); } active = null; }
  document.body.classList.remove("testing");
}
function onRoute() {
  stopActive();
  route = parseHash();
  const tab = { home: "home", t: "home", r: "history", s: "home", history: "history", settings: "settings" }[route.name] || "home";
  document.querySelectorAll(".tabbar a").forEach((a) => a.classList.toggle("on", a.dataset.tab === tab));
  const view = { home: viewHome, t: viewTest, r: viewRecord, s: viewShared, history: viewHistory, settings: viewSettings }[route.name] || viewHome;
  main.scrollTop = 0;
  view(route.arg);
  main.classList.remove("enter");
  void main.offsetWidth;
  main.classList.add("enter");
}
addEventListener("hashchange", onRoute);

/* ============ 首页 ============ */
function testCard(t) {
  const recs = recordsOf(t.id), b = bestOf(t, recs);
  const foot = t.profile
    ? (b
      ? `<span class="muted small">上次 <b>${h(t.fmt(b.v))}</b> · 共 ${recs.length} 次</span><span class="go-chip">再测</span>`
      : `<span class="muted small">还没测过 · ${h(t.time)}</span><span class="go-chip">开始</span>`)
    : (b
      ? `<span class="muted small">最好 <b>${h(t.fmt(b.v))}</b> · ${recs.length} 次</span>${badge(gradeOf(t, b.v), "sm")}`
      : `<span class="muted small">还没测过 · ${h(t.time)}</span><span class="go-chip">开始</span>`);
  return `<a class="card test-card cat-${t.cat}" href="#/t/${t.id}">
    <span class="tc-icon">${t.icon}</span>
    <span class="tc-body"><b>${h(t.name)}</b><span>${h(t.desc)}</span></span>
    <span class="tc-foot">${foot}</span>
  </a>`;
}
function viewHome() {
  const total = store.history.length;
  const done = TESTS.filter((t) => recordsOf(t.id).length).length;
  main.innerHTML = `
    <section class="hero">
      <h1>测测你的<span class="grad">反应、听觉、记忆、时间感和性格</span></h1>
      <p class="muted">每项测试都会给出等级，成绩保存在本机，可以生成二维码发给朋友比一比。</p>
      <div class="hero-stats">
        <div><b>${total}</b><span>次测试</span></div>
        <div><b>${done}/${TESTS.length}</b><span>项已体验</span></div>
      </div>
    </section>
    ${CATS.map((c) => {
      const list = TESTS.filter((t) => t.cat === c.id);
      if (!list.length) return "";
      return `<section class="cat"><h2 class="sec-title">${h(c.name)} <small>${h(c.desc)}</small></h2><div class="cards">${list.map(testCard).join("")}</div></section>`;
    }).join("")}
    <p class="muted small center foot-note">更多测试陆续加入</p>`;
}

/* ============ 测试页 ============ */
function viewTest(id) {
  const t = TEST[id];
  if (!t) return go("");
  const recs = recordsOf(t.id), b = bestOf(t, recs);
  const noAudio = t.audio && !Sound.supported();
  main.innerHTML = `
    <div class="page-head"><a class="icon-btn" href="#/" aria-label="返回">${ICON.back}</a><h1>${h(t.name)}</h1></div>
    <section class="panel intro cat-${t.cat}">
      <div class="intro-top"><span class="tc-icon lg">${t.icon}</span><div><p>${h(t.desc)}</p><span class="muted small">${h(catOf(t).name)} · ${h(t.time)}${b ? ` · 最好 ${h(t.fmt(b.v))}` : ""}</span></div></div>
      <ol class="steps">${t.intro.map((s) => `<li>${s}</li>`).join("")}</ol>
      ${noAudio ? `<p class="warn">这个浏览器不支持网页音频，无法进行听觉测试。</p>` : ""}
      <button class="btn primary big wide" id="startBtn" ${noAudio ? "disabled" : ""}>${ICON.play}开始测试</button>
      ${t.audio ? `<button class="btn ghost sm" id="testSound">试听音量</button>` : ""}
    </section>
    ${t.profile ? profileIntroHTML(t, b) : `<h2 class="sec-title">等级标准</h2>${ladderHTML(t, b ? b.v : null)}`}`;
  $("#testSound")?.addEventListener("click", () => { Sound.unlock(); Sound.tone(440, 0.5); });
  $("#startBtn").addEventListener("click", () => startTest(t));
}
function startTest(t) {
  Sound.unlock();
  document.body.classList.add("testing");
  main.scrollTop = 0;
  main.innerHTML = `
    <div class="run-head"><b>${h(t.name)}</b><button class="btn ghost sm" id="quitBtn">${ICON.close}退出</button></div>
    <div class="stage" id="stage"></div>`;
  const prevBest = bestOf(t, recordsOf(t.id));
  let finished = false;
  const api = {
    finish(v, x) {
      if (finished) return;
      finished = true;
      stopActive();
      const rec = addRecord(t.id, v, x);
      fresh = { id: rec._id, prevBest };
      location.replace("#/r/" + encodeURIComponent(rec._id));
    },
  };
  $("#quitBtn").addEventListener("click", () => { stopActive(); viewTest(t.id); });
  active = t.run($("#stage"), api) || null;
}

/* ============ 结果 ============ */
// 档案型测试的介绍区：说明四个维度怎么读，没有等级表
function profileIntroHTML(t, b) {
  const last = b ? `<p class="res-note">上次结果：<b>${h(t.fmt(b.v))}</b>${b.x && b.x.trust ? ` · 可信度 ${b.x.trust}%` : ""}</p>` : "";
  if (t.id !== "personality") return last;
  return `<h2 class="sec-title">四个维度</h2>
    <div class="panel pt-dims-intro">
      ${PT_DIMS.map((d) => `<div class="set-row"><div class="lbl"><b>${d.name}</b><span>${h(d.aDesc)} ↔ ${h(d.bDesc)}</span></div>
        <span class="pt-pair">${d.a} / ${d.b}</span></div>`).join("")}
      <p class="muted small" style="margin:10px 0 0">结果会给每个维度一个百分比，靠近 50% 说明这一维你比较居中。四个字母只是把连续的位置切成四段，方便说而已。</p>
    </div>
    ${last}`;
}
function ladderHTML(t, v) {
  const cur = v == null ? null : gradeOf(t, v);
  return `<div class="ladder">${t.grades.map((g, i) => `
    <div class="lad-row ${cur === g ? "cur" : ""}">${badge(g)}<div><b>${h(g.title)}</b><span>${h(gradeRange(t, i))}</span></div></div>`).join("")}</div>`;
}
function resultHTML(t, v, { date, name, note } = {}) {
  const g = gradeOf(t, v);
  return `<section class="result cat-${t.cat} g-${g.g}">
      ${name ? `<p class="res-from">${h(name)} 的成绩</p>` : ""}
      <span class="muted small">${h(t.name)}${date ? " · " + h(fmtDate(date)) : ""}</span>
      <div class="res-grade">${h(g.g)}</div>
      <div class="res-value">${h(t.fmt(v))}</div>
      <div class="res-title">${h(g.title)}</div>
      <p class="res-desc">${h(g.desc)}</p>
      ${note || ""}
    </section>`;
}
function viewRecord(id) {
  const rec = findRecord(id), t = rec && TEST[rec.tid];
  if (!t) { main.innerHTML = `<div class="empty"><p>这条记录不存在，可能已经删除。</p><a class="btn" href="#/history">去看记录</a></div>`; return; }
  const recs = recordsOf(t.id), b = bestOf(t, recs);
  let note = "";
  if (t.profile) {
    if (fresh && fresh.id === rec._id && recs.length > 1) note = `<p class="res-note">这是第 ${recs.length} 次记录，往下可以看这次和上次的对比</p>`;
  } else if (fresh && fresh.id === rec._id) {
    if (!fresh.prevBest) note = `<p class="res-note">第一次测试，已记为你的最好成绩</p>`;
    else if (cmpScore(t, rec.v, fresh.prevBest.v) > 0) note = `<p class="res-note new">${ICON.trophy}新纪录！之前最好 ${h(t.fmt(fresh.prevBest.v))}</p>`;
    else note = `<p class="res-note">你的最好成绩是 ${h(t.fmt(fresh.prevBest.v))}</p>`;
  } else if (b && b !== rec) note = `<p class="res-note">你的最好成绩是 ${h(t.fmt(b.v))}</p>`;
  else if (b === rec && recs.length > 1) note = `<p class="res-note new">${ICON.trophy}这是你的最好成绩</p>`;

  function resultBody() {
    if (!t.profile) return resultHTML(t, rec.v, { date: rec.d, note });
    const g = gradeOf(t, rec.v); // 档案型没有等级，gradeOf 返回 undefined，只用于兜底 class
    return `<section class="result pt cat-${t.cat} ${g ? "g-" + g.g : ""}">
        ${note}
        ${t.result ? t.result(rec.v, rec.x) : `<div class="res-value">${h(t.fmt(rec.v))}</div>`}
      </section>`;
  }
  const detail = t.detail ? t.detail(rec.x) : "";
  main.innerHTML = `
    <div class="page-head"><a class="icon-btn" href="#/history/${t.id}" aria-label="返回">${ICON.back}</a><h1>测试结果</h1>
      <button class="icon-btn danger" id="delBtn" aria-label="删除这条记录" title="删除">${ICON.trash}</button></div>
    ${resultBody()}
    <div class="actions">
      <a class="btn primary" href="#/t/${t.id}">${ICON.again}再测一次</a>
      <button class="btn" id="shareBtn">${ICON.share}二维码分享</button>
    </div>
    ${detail ? `<h2 class="sec-title">${t.profile ? "关于这个结果" : "本次细节"}</h2><section class="panel">${detail}</section>` : ""}
    ${t.profile ? "" : `<h2 class="sec-title">等级标准</h2>${ladderHTML(t, rec.v)}`}`;
  $("#shareBtn").addEventListener("click", () => openShare(t, rec));
  $("#delBtn").addEventListener("click", () => {
    if (!confirm(`删除这条「${t.name}」记录？${Sync.account() ? "已开启同步，其他设备上也会删除。" : ""}`)) return;
    deleteRecord(rec._id);
    toast("已删除");
    location.replace("#/history/" + t.id);
  });
}

/* ============ 分享（二维码） ============ */
// 链接格式：<网页地址>#/s/<base64url(JSON)>，JSON = { t 测试, v 成绩, d 时间（秒）, n 昵称 }
function b64url(str) {
  let bin = "";
  for (const b of new TextEncoder().encode(str)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unb64url(s) {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}
function shareURL(t, rec) {
  const p = { t: t.id, v: rec.v, d: Math.round(new Date(rec.d).getTime() / 1000) };
  const n = String(store.settings.name || "").trim().slice(0, 16);
  if (n) p.n = n;
  return location.href.split("#")[0] + "#/s/" + b64url(JSON.stringify(p));
}
function readShare(s) {
  try {
    const p = JSON.parse(unb64url(s));
    const t = TEST[p.t];
    const v = +p.v;
    if (!t || !Number.isFinite(v) || v < 0 || v > 1e6) return null;
    const d = Number.isFinite(+p.d) ? new Date(+p.d * 1000).toISOString() : null;
    return { t, v, d, n: typeof p.n === "string" ? p.n.slice(0, 16) : "" };
  } catch { return null; }
}

function wrapText(ctx, text, maxW) {
  const lines = [];
  let line = "";
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxW && line) { lines.push(line); line = ch; }
    else line += ch;
  }
  if (line) lines.push(line);
  return lines;
}
const GRADE_COLORS = { S: ["#fbbf24", "#f97316"], A: ["#a78bfa", "#ec4899"], B: ["#60a5fa", "#6366f1"], C: ["#34d399", "#14b8a6"], D: ["#94a3b8", "#64748b"] };
function shareCard(t, rec, url) {
  const W = 720, H = 1120, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d"), g = t.profile ? null : gradeOf(t, rec.v);
  const F = `"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif`;
  const bg = x.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#312e81"); bg.addColorStop(0.55, "#6d28d9"); bg.addColorStop(1, "#db2777");
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  // 光斑
  [[120, 140, 260, "rgba(56,189,248,.35)"], [640, 520, 300, "rgba(244,114,182,.35)"], [200, 980, 280, "rgba(167,139,250,.35)"]].forEach(([cx, cy, r, col]) => {
    const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    rg.addColorStop(0, col); rg.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = rg; x.fillRect(0, 0, W, H);
  });
  x.textAlign = "center"; x.fillStyle = "rgba(255,255,255,.75)";
  x.font = `600 28px ${F}`;
  x.fillText("测一测 · 趣味能力测试", W / 2, 76);
  const name = String(store.settings.name || "").trim();
  x.fillStyle = "#fff"; x.font = `700 44px ${F}`;
  x.fillText(name ? `${name} 的${t.name}` : t.name, W / 2, 150);

  if (g) {
    // 等级圆
    const [c1, c2] = GRADE_COLORS[g.g] || GRADE_COLORS.D;
    const gg = x.createLinearGradient(W / 2 - 80, 190, W / 2 + 80, 350);
    gg.addColorStop(0, c1); gg.addColorStop(1, c2);
    x.beginPath(); x.arc(W / 2, 270, 80, 0, Math.PI * 2); x.fillStyle = gg; x.fill();
    x.lineWidth = 6; x.strokeStyle = "rgba(255,255,255,.85)"; x.stroke();
    x.fillStyle = "#fff"; x.font = `800 96px ${F}`; x.textBaseline = "middle";
    x.fillText(g.g, W / 2, 276);
    x.textBaseline = "alphabetic";

    x.font = `800 72px ${F}`; x.fillText(t.fmt(rec.v), W / 2, 438);
    x.font = `700 36px ${F}`; x.fillStyle = "rgba(255,255,255,.95)"; x.fillText(g.title, W / 2, 494);
    x.font = `400 26px ${F}`; x.fillStyle = "rgba(255,255,255,.8)";
    wrapText(x, g.desc, W - 160).slice(0, 2).forEach((l, i) => x.fillText(l, W / 2, 546 + i * 38));
  } else {
    // 档案型（性格）：四个字母当主角，再给出四维百分比
    const code = t.fmt(rec.v).replace(/\s*型$/, "");
    const info = (typeof PT_TYPES !== "undefined" && PT_TYPES[code]) || null;
    x.fillStyle = "#fff"; x.font = `800 128px ${F}`; x.textBaseline = "middle";
    x.fillText(code, W / 2, 262);
    x.textBaseline = "alphabetic";
    x.font = `800 64px ${F}`; x.fillText(info ? info.name : code, W / 2, 424);
    x.font = `400 26px ${F}`; x.fillStyle = "rgba(255,255,255,.82)";
    if (info && info.tag) wrapText(x, info.tag, W - 180).slice(0, 2).forEach((l, i) => x.fillText(l, W / 2, 478 + i * 36));
    if (rec.x && Array.isArray(rec.x.d) && rec.x.d.length === 4) {
      x.font = `500 24px ${F}`; x.fillStyle = "rgba(255,255,255,.7)";
      x.fillText(rec.x.d.map((p, i) => `${PT_DIMS[i].a}${p}% / ${PT_DIMS[i].b}${100 - p}%`).join("   "), W / 2, 560);
    }
  }

  // 二维码
  const Q = 340, qx = (W - Q) / 2, qy = 650;
  x.fillStyle = "#fff";
  x.beginPath(); x.roundRect ? x.roundRect(qx - 20, qy - 20, Q + 40, Q + 40, 28) : x.rect(qx - 20, qy - 20, Q + 40, Q + 40); x.fill();
  QR.draw(x, QR.encode(url, "M"), qx, qy, Q, { quiet: 2, dark: "#1e1b4b" });
  x.fillStyle = "rgba(255,255,255,.9)"; x.font = `500 26px ${F}`;
  x.fillText("扫码查看成绩，也来测一测", W / 2, qy + Q + 72);
  x.fillStyle = "rgba(255,255,255,.6)"; x.font = `400 22px ${F}`;
  x.fillText(fmtDate(rec.d), W / 2, qy + Q + 110);
  return c;
}
function openShare(t, rec) {
  const url = shareURL(t, rec);
  const local = location.protocol === "file:" || /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
  let canvas;
  try { canvas = shareCard(t, rec, url); } catch (e) { toast("生成二维码失败：" + e.message); return; }
  const src = canvas.toDataURL("image/png");
  const sheet = document.createElement("div");
  sheet.className = "sheet";
  sheet.innerHTML = `
    <div class="sheet-card" role="dialog" aria-modal="true" aria-label="分享成绩">
      <div class="row-between"><b>分享成绩</b><button class="icon-btn" id="shClose" aria-label="关闭">${ICON.close}</button></div>
      <img class="share-img" src="${src}" alt="成绩卡片和二维码" />
      <p class="muted small center">长按图片可以保存或发给朋友，扫码就能看到这份成绩</p>
      ${local ? `<p class="warn small">现在是用本机地址打开的，别的手机扫码打不开。部署到网站（如 GitHub Pages）后再分享。</p>` : ""}
      ${store.settings.name ? "" : `<p class="muted small center">想在卡片上显示名字？去「设置 → 昵称」填一下</p>`}
      <div class="actions">
        <button class="btn" id="shCopy">${ICON.copy}复制链接</button>
        <button class="btn primary" id="shSave">${ICON.download}${navigator.canShare ? "分享图片" : "保存图片"}</button>
      </div>
    </div>`;
  document.body.appendChild(sheet);
  requestAnimationFrame(() => sheet.classList.add("show"));
  const close = () => { sheet.classList.remove("show"); setTimeout(() => sheet.remove(), 250); removeEventListener("hashchange", close); };
  addEventListener("hashchange", close);
  sheet.addEventListener("click", (e) => { if (e.target === sheet) close(); });
  $("#shClose", sheet).addEventListener("click", close);
  $("#shCopy", sheet).addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(url); toast("链接已复制"); }
    catch { prompt("复制这个链接：", url); }
  });
  $("#shSave", sheet).addEventListener("click", () => {
    canvas.toBlob(async (blob) => {
      const fname = `测一测-${t.name}-${t.fmt(rec.v).replace(/\s/g, "")}.png`;
      const file = new File([blob], fname, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: `我的${t.name}成绩`, text: url }); return; }
        catch (e) { if (e.name === "AbortError") return; }
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = fname;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, "image/png");
  });
}

function viewShared(s) {
  const p = readShare(s);
  if (!p) { main.innerHTML = `<div class="empty"><p>这个分享链接无法识别，可能复制得不完整。</p><a class="btn" href="#/">回首页</a></div>`; return; }
  if (p.t.profile) {
    main.innerHTML = `
      <div class="page-head"><a class="icon-btn" href="#/" aria-label="回首页">${ICON.back}</a><h1>朋友的结果</h1></div>
      <section class="result pt cat-${p.t.cat}">
        ${p.n ? `<p class="res-from">${h(p.n)} 的${h(p.t.name)}</p>` : ""}
        <span class="muted small">${h(p.t.name)}${p.d ? " · " + h(fmtDate(p.d)) : ""}</span>
        <div class="res-value">${h(p.t.fmt(p.v))}</div>
        <p class="res-desc">这是 TA 的类型。想看自己的？点下面的按钮测一次。</p>
      </section>
      <div class="actions"><a class="btn primary" href="#/t/${p.t.id}">${ICON.play}我也来测</a><a class="btn" href="#/">看看其他测试</a></div>`;
    return;
  }
  const mine = bestOf(p.t, recordsOf(p.t.id));
  let note = `<p class="res-note">你还没测过，来比一比？</p>`;
  if (mine) {
    const c = cmpScore(p.t, mine.v, p.v);
    note = `<p class="res-note ${c > 0 ? "new" : ""}">你的最好成绩 ${h(p.t.fmt(mine.v))}，${c > 0 ? "比 TA 好" : c === 0 ? "和 TA 一样" : "还差一点"}</p>`;
  }
  main.innerHTML = `
    <div class="page-head"><a class="icon-btn" href="#/" aria-label="回首页">${ICON.back}</a><h1>朋友的成绩</h1></div>
    ${resultHTML(p.t, p.v, { date: p.d, name: p.n || "朋友", note })}
    <div class="actions"><a class="btn primary" href="#/t/${p.t.id}">${ICON.play}我也来测</a><a class="btn" href="#/">看看其他测试</a></div>
    <h2 class="sec-title">等级标准</h2>
    ${ladderHTML(p.t, p.v)}`;
}

/* ============ 记录 ============ */
function chartHTML(t, recs) {
  const pts = recs.slice(0, 30).reverse();
  if (pts.length < 2) return `<p class="muted small">再测几次就能看到趋势图</p>`;
  const W = 320, H = 110, P = 8;
  const vs = pts.map((r) => r.v), lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || 1;
  const X = (i) => P + (i / (pts.length - 1)) * (W - 2 * P);
  // 往上 = 更好（反应时间这类越小越好的，纵轴反过来）
  const Y = (v) => { const r = (v - lo) / span; return P + (t.better === "low" ? r : 1 - r) * (H - 2 * P); };
  const line = pts.map((r, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(r.v).toFixed(1)}`).join("");
  const area = `${line}L${X(pts.length - 1).toFixed(1)},${H}L${X(0).toFixed(1)},${H}Z`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="最近 ${pts.length} 次成绩趋势">
      <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".35"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
      <path d="${area}" fill="url(#cg)"/><path d="${line}" class="ln"/>
      ${pts.map((r, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(r.v).toFixed(1)}" r="3"/>`).join("")}
    </svg><p class="muted small chart-cap">最近 ${pts.length} 次 · 越往上越好</p>`;
}
// 记录页的四维对比条：实心 = 这次，空心 = 上次
function ptDimsBars(cur, prevOk) {
  return `<div class="pt-dims">${cur.map((p, i) => {
    const d = PT_DIMS[i];
    const a = Math.max(0, Math.min(100, Math.round(p)));
    const pv = prevOk && Array.isArray(prevOk) && prevOk.length === 4 ? Math.max(0, Math.min(100, Math.round(prevOk[i]))) : null;
    return `<div class="pt-dim">
        <div class="pt-dim-top"><span class="pt-pole">${d.a} ${a}%</span><span class="pt-dim-name">${d.name}</span><span class="pt-pole right">${100 - a}% ${d.b}</span></div>
        <div class="pt-bar"><i style="width:${a}%"></i><b></b>${pv != null ? `<em style="left:${pv}%"></em>` : ""}</div>
      </div>`;
  }).join("")}</div>`;
}
function viewHistory(tid) {
  const t = TEST[tid] || null;
  const recs = t ? recordsOf(t.id) : store.history.filter((r) => TEST[r.tid]);
  let summary = "";
  if (t && t.profile && recs.length) {
    summary = `<section class="panel">
      <div class="stats">
        <div><span>次数</span><b>${recs.length}</b></div>
        <div><span>上次</span><b>${h(t.fmt(recs[0].v))}</b></div>
        <div><span>可信度</span><b>${recs[0].x && recs[0].x.trust ? recs[0].x.trust + "%" : "-"}</b></div>
      </div>
      ${recs[0].x && Array.isArray(recs[0].x.d) ? ptDimsBars(recs[0].x.d, recs[1] && recs[1].x && recs[1].x.d) : ""}
      <p class="muted small chart-cap">${recs.length > 1 ? "实心是这次，空心是上次" : "再测一次就能看到变化"}</p>
    </section>`;
  } else if (t && recs.length) {
    const b = bestOf(t, recs), avg = recs.reduce((s, r) => s + r.v, 0) / recs.length;
    summary = `<section class="panel">
      <div class="stats">
        <div><span>次数</span><b>${recs.length}</b></div>
        <div><span>最好</span><b>${h(t.fmt(b.v))}</b>${badge(gradeOf(t, b.v), "sm")}</div>
        <div><span>平均</span><b>${h(t.fmt(+avg.toFixed(t.better === "low" && avg >= 10 ? 0 : 1)))}</b></div>
      </div>
      ${chartHTML(t, recs)}
    </section>`;
  }
  main.innerHTML = `
    <div class="page-head"><h1>测试记录</h1></div>
    <div class="chips">
      <a class="chip ${t ? "" : "on"}" href="#/history">全部</a>
      ${TESTS.map((x) => `<a class="chip ${t === x ? "on" : ""}" href="#/history/${x.id}">${h(x.name)}</a>`).join("")}
    </div>
    ${summary}
    ${recs.length ? `<div class="list">${recs.slice(0, 300).map((r) => {
      const x = TEST[r.tid], g = x.profile ? null : gradeOf(x, r.v);
      return `<a class="row cat-${x.cat}" href="#/r/${encodeURIComponent(r._id)}">
        <span class="tc-icon sm">${x.icon}</span>
        <span class="row-main"><b>${h(x.name)}</b><span>${h(fmtDate(r.d))}</span></span>
        <span class="row-val">${h(x.fmt(r.v))}</span>${g ? badge(g, "sm") : ""}
      </a>`;
    }).join("")}</div>${recs.length > 300 ? `<p class="muted small center">只显示最近 300 条</p>` : ""}`
    : `<div class="empty"><p>${t ? `还没有「${h(t.name)}」的记录` : "还没有任何记录"}</p><a class="btn primary" href="#/${t ? "t/" + t.id : ""}">去测一测</a></div>`}`;
}

/* ============ 设置 ============ */
function viewSettings() {
  const dark = document.documentElement.dataset.theme === "dark";
  const synced = !!Sync.account();
  main.innerHTML = `
    <div class="page-head"><h1>设置</h1></div>
    <h2 class="sec-title">常规</h2>
    <div class="panel stack">
      <div class="set-row"><div class="lbl"><b>外观</b><span>只影响这台设备</span></div>
        <div class="seg"><button class="${dark ? "" : "on"}" data-theme="light">浅色</button><button class="${dark ? "on" : ""}" data-theme="dark">深色</button></div></div>
      <div class="set-row"><div class="lbl"><b>昵称</b><span>显示在分享卡片上，可以不填</span></div>
        <input class="input sm" id="nameIn" maxlength="16" placeholder="不填" value="${h(store.settings.name)}" autocomplete="nickname" /></div>
      <div class="set-row"><div class="lbl"><b>音量</b><span>听觉测试和方块音效</span></div>
        <div class="vol"><input type="range" id="volIn" min="0" max="1" step="0.05" value="${+store.settings.vol}" aria-label="音量" /><button class="btn ghost sm" id="volTest">试听</button></div></div>
    </div>
    <div id="syncBox">${syncPanelHTML()}</div>
    <h2 class="sec-title">数据</h2>
    <div class="panel stack">
      <div class="set-row"><div class="lbl"><b>备份</b><span>${synced ? "已开启同步，WebDAV 上也有一份；导入会替换所有设备上的记录" : "导出成 JSON 文件，换设备时导入"}</span></div>
        <div class="btns"><button class="btn ghost sm" id="expBtn">导出</button><button class="btn ghost sm" id="impBtn">导入</button><input type="file" id="impFile" accept="application/json,.json" hidden /></div></div>
      <div class="set-row"><div class="lbl"><b>持久化存储</b><span id="persistState">检查中…</span></div>
        <button class="btn ghost sm" id="persistBtn" hidden>申请</button></div>
      <div class="set-row"><div class="lbl"><b>清空记录</b><span>删除全部 ${store.history.length} 条成绩${synced ? "；已开启同步，其他设备也会清空" : ""}</span></div>
        <button class="btn danger sm" id="clrBtn">清空</button></div>
    </div>
    <h2 class="sec-title">关于</h2>
    <div class="panel"><p class="muted small" style="margin:0">测一测 v${APP_VERSION} · 纯前端，数据只保存在你的设备上（开启同步后另存一份到你自己的 WebDAV）。测试结果仅供娱乐，受设备、耳机和环境影响，不是医学或专业评估。</p></div>`;

  main.querySelectorAll(".seg [data-theme]").forEach((b) => b.addEventListener("click", () => {
    applyTheme(b.dataset.theme);
    try { localStorage.setItem("ceyice-theme", b.dataset.theme); } catch {}
    viewSettings();
  }));
  $("#nameIn").addEventListener("change", (e) => { store.settings.name = e.target.value.trim().slice(0, 16); save(); toast("已保存"); });
  $("#volIn").addEventListener("input", (e) => { store.settings.vol = +e.target.value; Sound.setVolume(+e.target.value); });
  $("#volIn").addEventListener("change", () => save());
  $("#volTest").addEventListener("click", () => { Sound.unlock(); Sound.setVolume(+store.settings.vol); Sound.piano(Sound.midiFreq(69), 1.2); });
  $("#expBtn").addEventListener("click", exportData);
  $("#impBtn").addEventListener("click", () => $("#impFile").click());
  $("#impFile").addEventListener("change", (e) => { const f = e.target.files[0]; if (f) importData(f); e.target.value = ""; });
  $("#clrBtn").addEventListener("click", () => {
    if (!store.history.length) return toast("没有记录");
    if (!confirm(`确定清空全部 ${store.history.length} 条成绩？此操作不能撤销。${Sync.account() ? "\n已开启同步，其他设备上的记录也会被清空。" : ""}`)) return;
    SYNC.reset();
    store.history = [];
    save();
    toast("已清空");
    viewSettings();
  });
  bindSyncUI(viewSettings);
}

function exportData() {
  const data = { app: "ceyice", v: 1, exportedAt: new Date().toISOString(), history: store.history, settings: { name: store.settings.name, vol: store.settings.vol } };
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `测一测备份-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function importData(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { return toast("不是有效的 JSON 文件"); }
  if (!data || data.app !== "ceyice" || !Array.isArray(data.history)) return toast("这不是「测一测」的备份文件");
  const recs = data.history.filter((r) => r && TEST[r.tid] && Number.isFinite(+r.v) && !isNaN(new Date(r.d)))
    .map((r) => ({ ...r, v: +r.v }));
  if (!confirm(`导入 ${recs.length} 条记录，会替换当前的 ${store.history.length} 条。${Sync.account() ? "\n已开启同步，其他设备上的记录也会被替换。" : ""}\n确定导入？`)) return;
  SYNC.reset();
  store.history = recs.sort((a, b) => (a.d < b.d ? 1 : -1));
  if (data.settings && typeof data.settings === "object") {
    if (typeof data.settings.name === "string") store.settings.name = data.settings.name.slice(0, 16);
    if (Number.isFinite(+data.settings.vol)) store.settings.vol = Math.max(0, Math.min(1, +data.settings.vol));
  }
  save();
  toast(`已导入 ${recs.length} 条记录`);
  viewSettings();
}

/* ============ 多设备同步（WebDAV）+ 持久化存储 ============ */
const SYNC_DIR_HINT = "https://dav.example.com/ceyice/";
const SYNC_REFRESH = new Set(["home", "history", "r"]); // 收到其他设备的数据后自动刷新这些页面

function syncPanelHTML() {
  const a = Sync.account();
  if (!a) {
    return `<h2 class="sec-title">多设备同步 <small>WebDAV</small></h2>
    <div class="panel">
      <p class="muted small sync-tip">填上你自己的 WebDAV，手机和电脑之间自动同步成绩。每台设备填一次，账号只保存在这台设备上。不填也能正常使用。</p>
      <form id="syncForm" class="sync-form">
        <label class="field wide"><span>WebDAV 文件夹地址</span><input class="input" id="dUrl" type="url" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" placeholder="${SYNC_DIR_HINT}" required /></label>
        <label class="field"><span>用户名</span><input class="input" id="dUser" autocomplete="username" autocapitalize="off" spellcheck="false" required /></label>
        <label class="field"><span>密码</span><input class="input" id="dPass" type="password" autocomplete="current-password" required /></label>
        <div class="wide"><button class="btn primary sm" id="dLogin">连接并同步</button></div>
      </form>
      <p class="muted small sync-tip" style="margin:12px 0 0">需要 HTTPS，并且服务器允许本网站跨域访问（CORS），配置方法见 README。建议用专门的同步账号。</p>
    </div>`;
  }
  return `<h2 class="sec-title">多设备同步 <small>WebDAV</small></h2>
  <div class="panel stack">
    <div class="set-row"><div class="lbl"><b>${h(a.user)}</b><span class="sync-info">${h(a.url)}</span></div></div>
    <div class="set-row"><div class="lbl"><b>状态</b><span class="sync-state" id="syncState"></span></div>
      <div class="btns"><button class="btn primary sm" id="dNow">立即同步</button><button class="btn ghost sm" id="dOut">退出登录</button></div></div>
  </div>`;
}

let syncLoggingIn = false;
function bindSyncUI(rerender) {
  const drawPersist = (on) => {
    const el = $("#persistState"), btn = $("#persistBtn");
    if (!el) return;
    if (on === null) { el.textContent = "这个浏览器不支持"; btn.hidden = true; return; }
    el.textContent = on ? "✓ 已开启，浏览器空间不足时也不会自动清除本应用数据" : "未开启，浏览器空间紧张时可能清掉数据";
    btn.hidden = !!on;
  };
  Sync.persisted().then(drawPersist);
  $("#persistBtn")?.addEventListener("click", async () => {
    const ok = await Sync.requestPersist();
    drawPersist(ok);
    if (!ok) toast("浏览器暂未批准，常用一段时间或装到桌面后更容易获批");
  });
  $("#syncForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#dLogin");
    btn.disabled = true;
    btn.textContent = "连接中…";
    syncLoggingIn = true;
    try {
      await Sync.login($("#dUrl").value, $("#dUser").value.trim(), $("#dPass").value);
      toast("已连接，同步完成");
      rerender();
    } catch (err) {
      toast(err.message || "连接失败");
      btn.disabled = false;
      btn.textContent = "连接并同步";
    } finally {
      syncLoggingIn = false;
    }
  });
  $("#dNow")?.addEventListener("click", () => Sync.syncNow().then(() => toast("同步完成")).catch((err) => toast(err.message)));
  $("#dOut")?.addEventListener("click", () => {
    if (!confirm("退出后这台设备不再同步，本机已有的记录会保留。确定退出？")) return;
    Sync.logout();
    toast("已退出同步");
    rerender();
  });
  drawSyncState();
}

function syncTime(t) {
  const d = new Date(t);
  const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return d.toDateString() === new Date().toDateString() ? hm : `${d.getMonth() + 1}月${d.getDate()}日 ${hm}`;
}
function syncStateText() {
  const st = Sync.status(), a = Sync.account();
  if (st.state === "syncing") return ["", "同步中…"];
  if (st.state === "error") return ["error", st.msg || "同步失败"];
  if (st.state === "offline") return ["offline", st.msg || "离线"];
  if (!a || !a.lastSync) return ["", "还没有同步过"];
  return ["ok", `上次同步 ${syncTime(a.lastSync)}${a.dirty ? "，有修改等待上传" : ""}`];
}
const syncBtn = $("#syncBtn");
function drawSyncState() {
  const st = Sync.status();
  const [cls, txt] = syncStateText();
  syncBtn.hidden = st.state === "off";
  syncBtn.dataset.state = st.state;
  syncBtn.title = txt;
  syncBtn.setAttribute("aria-label", `立即同步（${txt}）`);
  const el = $("#syncState");
  if (el) { el.className = `sync-state ${cls}`; el.textContent = txt; }
}
syncBtn.addEventListener("click", () => {
  if (Sync.status().state === "error" && route.name !== "t") go("settings");
  Sync.syncNow().then(() => toast("同步完成")).catch((err) => toast(err.message));
});
Sync.on("status", drawSyncState);
// 其他设备的数据合并进来后刷新当前页面；测试进行中、设置页不刷新
Sync.on("applied", () => {
  if (syncLoggingIn || active || !SYNC_REFRESH.has(route.name)) return;
  const y = main.scrollTop;
  onRoute();
  main.scrollTop = y;
});

/* ============ 启动 ============ */
onRoute();
drawSyncState();
Sync.init();             // 已登录时在后台同步，不阻塞首屏
Sync.requestPersist();   // 申请持久化存储，减少数据被浏览器自动清理的可能
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
