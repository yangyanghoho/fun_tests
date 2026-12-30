// 节拍同步：先听 4 拍准备，再跟着 80 BPM（每拍 750 毫秒）的拍子点 16 下。
// 成绩 = 每一拍和拍子的平均偏差（毫秒，越小越好）；没跟上的拍子按半拍算，
// 所以漏拍会让成绩明显变差，光点得快没用。
const SYNC_BPM = 80;
const SYNC_SPB = 60 / SYNC_BPM;
const SYNC_COUNT_IN = 4;
const SYNC_BEATS = 16;
const SYNC_MISS = Math.round(SYNC_SPB * 400); // 漏一拍算 300 ms

registerTest({
  id: "sync",
  cat: "time",
  name: "节拍同步",
  desc: "跟着拍子一起点，看看你和节拍器差多少毫秒",
  icon: `<svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v12"/><path d="M3 9v6M6.5 6.5v11"/><circle cx="6" cy="18" r="2.4"/></svg>`,
  better: "low",
  unit: "ms",
  audio: true,
  fmt: (v) => `${Math.round(v)} ms`,
  time: "约 30 秒",
  intro: [
    "先听 4 拍准备，每小节第一拍声音更高",
    "然后跟着拍子一起点屏幕（电脑上也可以按空格），一共 16 拍",
    "点得越贴近拍子越好，早一点晚一点都算偏差，取平均值",
    "速度是 80 BPM，每拍 0.75 秒；建议戴耳机、关掉手机静音",
  ],
  grades: [
    { g: "S", lim: 20, title: "人体节拍器", desc: "平均偏差 20 毫秒以内，比大多数业余乐手还稳，接近专业鼓手。" },
    { g: "A", lim: 35, title: "节奏感很好", desc: "30 毫秒上下是很扎实的跟拍水平，玩乐器会很有优势。" },
    { g: "B", lim: 55, title: "稳", desc: "高于平均，跟着音乐点头、打拍子不会乱。" },
    { g: "C", lim: 85, title: "普通人", desc: "正常范围。多数人是偏晚一点，跟着心里的「哒」提前一点会好很多。" },
    { g: "D", lim: null, title: "再找找拍子", desc: "可能拍子没听清或者漏了几拍。先听两遍，用脚或手指轻轻打拍子再点。" },
  ],
  detail(x) {
    if (!x || !Array.isArray(x.h) || !x.h.length) return "";
    const n = x.h.length;
    const errs = x.h.map(([e]) => e);
    const mean = errs.reduce((s, e) => s + e, 0) / n;
    const abs = errs.reduce((s, e) => s + Math.abs(e), 0) / n;
    const sd = Math.sqrt(errs.reduce((s, e) => s + (e - mean) ** 2, 0) / n);
    const bias = Math.abs(mean) < 15 ? "几乎不偏" : mean > 0 ? `整体偏晚 ${Math.round(mean)} ms` : `整体偏早 ${-Math.round(mean)} ms`;
    const missed = x.h.filter(([, hit]) => !hit).length;
    // 每拍一根柱子：向上 = 晚了，向下 = 早了；漏拍画成灰色小叉
    const W = 320, H = 116, P = 10, mid = H / 2;
    const max = Math.max(80, ...errs.map(Math.abs));
    const X = (i) => P + ((i + 0.5) / n) * (W - 2 * P);
    const bw = Math.max(5, ((W - 2 * P) / n) * 0.5);
    const bars = x.h.map(([e, hit], i) => {
      if (!hit) return `<rect x="${(X(i) - bw / 2).toFixed(1)}" y="${mid - 2}" width="${bw.toFixed(1)}" height="4" class="miss"/>`;
      const a = Math.abs(e), h = Math.max(2, (a / max) * (mid - 8));
      const y = e >= 0 ? mid - h : mid;
      const cls = a <= 40 ? "ok" : a <= 90 ? "near" : "bad";
      return `<rect x="${(X(i) - bw / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" class="${cls}"/>`;
    }).join("");
    return `<p class="muted small">${SYNC_BPM} BPM · 平均偏差 ${Math.round(abs)} ms · 稳定度 ±${Math.round(sd)} ms · ${bias}${missed ? ` · 漏了 ${missed} 拍` : ""}</p>
      <svg class="chart sync-chart" viewBox="0 0 ${W} ${H}" aria-label="每一拍早或晚多少毫秒">
        <line x1="${P}" y1="${mid}" x2="${W - P}" y2="${mid}" class="zero"/>
        ${bars}
      </svg>
      <p class="muted small sync-cap">柱子向上 = 晚了，向下 = 早了；越短越准，灰色是没跟上的拍子</p>`;
  },
  run(stage, api) {
    const TOTAL = SYNC_COUNT_IN + SYNC_BEATS;
    let t0 = 0, lat = 0, phase = "ready", dead = false, raf = 0, endTimer = 0, lastBeat = -1;
    const hits = new Array(SYNC_BEATS).fill(null); // 每拍的偏差（毫秒），没点就是 null
    stage.innerHTML = `
      <div class="panel test-panel">
        <div class="row-between"><span class="muted small" id="syHud"></span><span class="muted small" id="syTip">${SYNC_BPM} BPM</span></div>
        <div class="sync-pad" id="syPad" data-s="ready" role="button" tabindex="0" aria-live="assertive">
          <div class="sync-ring" id="syRing"><i></i></div>
          <div class="sync-big" id="syBig">准备好了就点开始</div>
          <div class="sync-sub" id="sySub">先听 4 拍，然后跟着一起点</div>
        </div>
        <div class="dots" id="syDots">${Array.from({ length: SYNC_BEATS }, () => "<i></i>").join("")}</div>
      </div>`;
    const q = (s) => stage.querySelector(s);
    const pad = q("#syPad"), big = q("#syBig"), sub = q("#sySub"), hud = q("#syHud"), ring = q("#syRing");
    const dots = stage.querySelectorAll("#syDots i");
    const beatAt = (k) => t0 + k * SYNC_SPB;

    function drawHud() {
      hud.textContent = phase === "tap" ? `第 ${Math.min(SYNC_BEATS, Math.max(0, lastBeat - SYNC_COUNT_IN + 1))} / ${SYNC_BEATS} 拍` : `准备 ${SYNC_COUNT_IN} 拍`;
    }
    function pulse() {
      ring.classList.remove("beat");
      void ring.offsetWidth; // 强制重排，让动画每次都能重播
      ring.classList.add("beat");
    }
    function start() {
      phase = "count";
      pad.dataset.s = "run";
      big.textContent = "准备…";
      sub.textContent = "先听 4 拍";
      lat = Sound.latency();
      t0 = Sound.now() + 0.7;
      // 整段节拍一次排进音频图，比逐个 setTimeout 稳得多
      for (let k = 0; k < TOTAL; k++) Sound.click(beatAt(k), k % 4 === 0);
      drawHud();
      raf = requestAnimationFrame(frame);
      // 兜底：rAF 被系统暂停时也要能收尾
      endTimer = setTimeout(finish, (TOTAL * SYNC_SPB + 1.6) * 1000);
    }
    function frame() {
      if (dead) return;
      const now = Sound.now();
      // 听到的拍子比排进音频图的时间晚 lat，用这个时刻对齐画面
      const k = Math.floor((now - t0 - lat) / SYNC_SPB + 0.001);
      if (k !== lastBeat) {
        lastBeat = k;
        if (k >= 0 && k < TOTAL) {
          pulse();
          if (k === SYNC_COUNT_IN) {
            phase = "tap";
            big.textContent = "跟着点！";
            sub.textContent = `第 1 / ${SYNC_BEATS} 拍`;
          } else if (phase === "count") {
            big.textContent = String(SYNC_COUNT_IN - k);
          } else if (k >= SYNC_COUNT_IN) {
            sub.textContent = `第 ${Math.min(SYNC_BEATS, k - SYNC_COUNT_IN + 1)} / ${SYNC_BEATS} 拍`;
          }
          drawHud();
        }
        if (k >= TOTAL) return finish();
      }
      raf = requestAnimationFrame(frame);
    }
    function tap(e) {
      if (e) e.preventDefault();
      if (dead) return;
      if (e && e.button != null && e.button !== 0) return;
      if (phase === "ready") return start();
      if (phase !== "tap") return; // 准备阶段跟着打拍子不算成绩
      // 把这次点击换算成「耳朵听到」的音频时间：扣掉输出延迟
      const ta = Sound.now() - lat;
      const k = Math.round((ta - t0) / SYNC_SPB);
      if (k < SYNC_COUNT_IN || k >= TOTAL) return;
      const idx = k - SYNC_COUNT_IN;
      if (hits[idx] != null) return; // 同一拍只算第一次
      hits[idx] = Math.round(ta * 1000) - Math.round(beatAt(k) * 1000);
      dots[idx].classList.add("on");
      ring.classList.add("hit");
      setTimeout(() => ring.classList.remove("hit"), 110);
    }
    function finish() {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(endTimer);
      phase = "done";
      pad.dataset.s = "done";
      const errs = hits.map((e) => (e == null ? SYNC_MISS : e));
      const mean = errs.reduce((s, e) => s + Math.abs(e), 0) / errs.length;
      big.textContent = `${Math.round(mean)} ms`;
      sub.textContent = "完成";
      setTimeout(() => api.finish(+mean.toFixed(1), { h: hits.map((e) => [e == null ? SYNC_MISS : e, e == null ? 0 : 1]), bpm: SYNC_BPM }), 800);
    }
    const onKey = (e) => {
      if (e.repeat || (e.code !== "Space" && e.key !== "Enter")) return;
      const el = e.target;
      if (el && el.closest && el.closest("input, button, textarea, select")) return;
      tap(e);
    };
    pad.addEventListener("pointerdown", tap);
    addEventListener("keydown", onKey);
    big.textContent = "准备好了就点开始";
    sub.textContent = "先听 4 拍，然后跟着一起点";
    hud.textContent = `准备 ${SYNC_COUNT_IN} 拍`;
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(endTimer);
      removeEventListener("keydown", onKey);
      Sound.hush();
    };
  },
});
