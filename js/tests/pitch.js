// 音高辨别极限：连放两个音，选哪个更高。答对两次差距变小，答错一次差距变大（2 下 1 上阶梯法），
// 差距会收敛到你大约 71% 能答对的位置，这就是你的辨别极限（单位：音分，100 音分 = 一个半音）。
registerTest({
  id: "pitch",
  cat: "hearing",
  name: "音高辨别极限",
  desc: "两个音哪个更高？差距越来越小，直到分不出来",
  icon: `<svg viewBox="0 0 24 24"><path d="M3 12h2l2-6 3 12 3-9 2 5 2-2h4"/></svg>`,
  better: "low",
  unit: "音分",
  audio: true,
  fmt: (v) => `${v < 10 ? (+v).toFixed(1) : Math.round(v)} 音分`,
  time: "约 2～4 分钟",
  intro: [
    "每一题连续播放两个音，选出<b>更高</b>的那个",
    "一开始差半音（100 音分），答对会越来越难，答错会变容易",
    "分不清时凭感觉猜，猜错没关系，系统会自动找到你的极限",
    "建议戴耳机、在安静的地方测；iPhone 请关闭静音开关",
  ],
  grades: [
    { g: "S", lim: 5, title: "金耳朵", desc: "能分辨 5 音分以内的差别，接近调音师和专业乐手的水平。" },
    { g: "A", lim: 10, title: "音乐耳", desc: "非常敏锐，比大多数人细得多，学乐器会很有优势。" },
    { g: "B", lim: 20, title: "敏锐", desc: "高于平均，听得出明显的跑调。" },
    { g: "C", lim: 45, title: "普通", desc: "正常范围，大多数没受过训练的人在这里。多练习会进步得很快。" },
    { g: "D", lim: null, title: "需要练习", desc: "差半音以内比较难分辨。环境噪声和外放音质也有影响，可以戴耳机再试。" },
  ],
  detail(x) {
    if (!x || !Array.isArray(x.h) || x.h.length < 2) return "";
    // 阶梯曲线：每题的差距（对数刻度）
    const W = 320, H = 120, P = 6;
    const lg = x.h.map((e) => Math.log10(Math.max(0.5, e[0])));
    const lo = Math.min(...lg, Math.log10(2)), hi = Math.max(...lg, Math.log10(100));
    const X = (i) => P + (i / (x.h.length - 1)) * (W - 2 * P);
    const Y = (v) => H - P - ((v - lo) / (hi - lo || 1)) * (H - 2 * P);
    const path = lg.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join("");
    const pts = x.h.map((e, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(lg[i]).toFixed(1)}" r="2.6" class="${e[1] ? "ok" : "bad"}"/>`).join("");
    return `<p class="muted small">每题的音高差（越往下越难），绿点答对、红点答错，共 ${x.h.length} 题，基准音约 ${x.f || "-"} Hz</p>
      <svg class="chart stair" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${path}"/>${pts}</svg>`;
  },
  run(stage, api) {
    const MAX_REV = 10, MAX_TRIALS = 60, FLOOR = 0.5, CEIL = 300;
    let diff = 100, streak = 0, dir = 0, trial = 0, answer = 0, busy = true, dead = false;
    const reversals = [], hist = [];
    const base = 330 * Math.pow(2, Math.random()); // 330～660 Hz，每次测试换一个基准，避免记住绝对音高
    stage.innerHTML = `
      <div class="panel test-panel">
        <div class="meter"><span>当前差距</span><b id="pDiff"></b><small id="pHz"></small></div>
        <div class="tone-dots"><i id="pD1">1</i><i id="pD2">2</i></div>
        <div class="choice">
          <button class="btn big" id="pA1" disabled>第 1 个更高</button>
          <button class="btn big" id="pA2" disabled>第 2 个更高</button>
        </div>
        <div class="row-between">
          <button class="btn ghost sm" id="pRe" disabled>重听</button>
          <span class="muted small" id="pProg"></span>
        </div>
        <div class="progress"><i id="pBar"></i></div>
      </div>`;
    const $ = (s) => stage.querySelector(s);
    const d1 = $("#pD1"), d2 = $("#pD2"), a1 = $("#pA1"), a2 = $("#pA2"), re = $("#pRe");
    let freqs = [0, 0], timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    function lock(b) { busy = b; a1.disabled = a2.disabled = re.disabled = b; }
    function draw() {
      $("#pDiff").textContent = `${diff < 10 ? diff.toFixed(1) : Math.round(diff)} 音分`;
      $("#pHz").textContent = `约 ${(base * (Math.pow(2, diff / 1200) - 1)).toFixed(diff < 10 ? 2 : 1)} Hz`;
      $("#pProg").textContent = `第 ${trial} 题 · 转折 ${reversals.length}/${MAX_REV}`;
      $("#pBar").style.width = `${Math.min(100, (reversals.length / MAX_REV) * 100)}%`;
    }
    function play() {
      lock(true);
      const D = 0.5, GAP = 0.35;
      Sound.tone(freqs[0], D, 0.15);
      Sound.tone(freqs[1], D, 0.15 + D + GAP);
      later(() => d1.classList.add("on"), 180);
      later(() => d1.classList.remove("on"), 180 + D * 1000);
      later(() => d2.classList.add("on"), 180 + (D + GAP) * 1000);
      later(() => { d2.classList.remove("on"); if (!dead) lock(false); }, 180 + (2 * D + GAP) * 1000);
    }
    function next() {
      trial++;
      // 两个音以基准为中心上下各偏一半，并随机加一点整体偏移，避免只听其中一个音就能判断
      const jitter = Math.pow(2, (Math.random() - 0.5) * 60 / 1200);
      const lowF = base * jitter * Math.pow(2, -diff / 2400), highF = base * jitter * Math.pow(2, diff / 2400);
      answer = Math.random() < 0.5 ? 1 : 2;
      freqs = answer === 1 ? [highF, lowF] : [lowF, highF];
      draw();
      later(play, 450);
    }
    function respond(k) {
      if (busy) return;
      lock(true);
      const ok = k === answer;
      hist.push([+diff.toFixed(2), ok ? 1 : 0]);
      const btn = k === 1 ? a1 : a2;
      btn.classList.add(ok ? "flash-ok" : "flash-bad");
      later(() => btn.classList.remove("flash-ok", "flash-bad"), 450);
      // 前两次转折前步子大（快速接近），之后步子小（精细测量）
      const f = reversals.length < 2 ? 1.6 : 1.26;
      let move = 0;
      if (ok) { streak++; if (streak >= 2) { streak = 0; move = -1; } }
      else { streak = 0; move = 1; }
      if (move) {
        if (dir && move !== dir) reversals.push(diff);
        dir = move;
        diff = move < 0 ? Math.max(FLOOR, diff / f) : Math.min(CEIL, diff * f);
      }
      if (reversals.length >= MAX_REV || trial >= MAX_TRIALS) return end();
      later(next, 500);
    }
    function end() {
      dead = true;
      // 去掉前两个转折（还在快速接近阶段），剩下的取几何平均
      let use = reversals.slice(2);
      if (use.length < 2) use = reversals.length ? reversals : [diff];
      const v = Math.exp(use.reduce((s, x) => s + Math.log(x), 0) / use.length);
      api.finish(+v.toFixed(2), { h: hist, f: Math.round(base) });
    }
    a1.addEventListener("click", () => respond(1));
    a2.addEventListener("click", () => respond(2));
    re.addEventListener("click", () => !busy && play());
    const onKey = (e) => { if (e.key === "1" || e.key === "ArrowLeft") respond(1); if (e.key === "2" || e.key === "ArrowRight") respond(2); };
    addEventListener("keydown", onKey);
    next();
    return () => { dead = true; timers.forEach(clearTimeout); removeEventListener("keydown", onKey); Sound.hush(); };
  },
});
