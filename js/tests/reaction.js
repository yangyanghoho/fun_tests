// 反应速度：屏幕变绿立刻点，测 5 次取平均
registerTest({
  id: "reaction",
  cat: "speed",
  name: "反应速度",
  desc: "屏幕一变绿就点，看看你的反应有多快",
  icon: `<svg viewBox="0 0 24 24"><path d="M13 2 4.5 13.5H12L11 22l8.5-11.5H12L13 2Z"/></svg>`,
  better: "low",
  unit: "ms",
  fmt: (v) => `${Math.round(v)} ms`,
  time: "约 1 分钟",
  intro: [
    "屏幕先是<b class='c-red'>红色</b>，随机等几秒后变成<b class='c-green'>绿色</b>",
    "变绿的瞬间尽快点击屏幕（电脑上也可以按空格）",
    "变绿之前点了、或者快到不可能（不到 100 毫秒）算抢跑，这一次重来",
    "一共 5 次，取平均值",
  ],
  grades: [
    { g: "S", lim: 200, title: "闪电反射", desc: "顶尖水平，职业电竞选手和短跑运动员常见的反应速度。" },
    { g: "A", lim: 240, title: "猎豹", desc: "明显快于大多数人，眼手配合非常好。" },
    { g: "B", lim: 290, title: "敏捷", desc: "比平均水平快一些。" },
    { g: "C", lim: 350, title: "普通人", desc: "正常范围。手机屏幕本身也有几十毫秒延迟，换台设备可能更快。" },
    { g: "D", lim: null, title: "慢半拍", desc: "可能是走神了，或者设备延迟较大。休息一下再试试？" },
  ],
  detail(x) {
    if (!x || !Array.isArray(x.t)) return "";
    const max = Math.max(...x.t, 1);
    return `<div class="bars">${x.t.map((v, i) => `<div class="bar-row"><span>第 ${i + 1} 次</span><i style="--w:${(v / max) * 100}%"></i><b>${v} ms</b></div>`).join("")}</div>`;
  },
  run(stage, api) {
    const N = 5;
    const times = [];
    let state = "wait", timer = 0, t0 = 0;
    stage.innerHTML = `
      <div class="rx-pad" id="rxPad" role="button" tabindex="0" aria-live="assertive">
        <div class="rx-big" id="rxBig"></div><div class="rx-sub" id="rxSub"></div>
      </div>
      <div class="dots" id="rxDots">${Array.from({ length: N }, () => "<i></i>").join("")}</div>`;
    const pad = stage.querySelector("#rxPad"), big = stage.querySelector("#rxBig"), sub = stage.querySelector("#rxSub");
    const dots = stage.querySelectorAll("#rxDots i");

    function show(s, b, t) { state = s; pad.dataset.s = s; big.textContent = b; sub.textContent = t || ""; }
    function arm() {
      show("wait", "等绿色…", `第 ${times.length + 1} / ${N} 次`);
      timer = setTimeout(() => {
        show("go", "点！");
        // 颜色写进去后，在下一帧开始时记时间，接近屏幕真正变绿的时刻
        requestAnimationFrame(() => { t0 = performance.now(); });
      }, 1500 + Math.random() * 3000);
    }
    function hit(e) {
      if (e) e.preventDefault();
      const now = performance.now();
      if (state === "wait") {
        clearTimeout(timer);
        show("early", "太早了！", "点击重来这一次");
      } else if (state === "go") {
        if (!t0) return; // 还没到下一帧，忽略
        const rt = Math.round(now - t0);
        // 人的反应不可能快于约 100ms，更快的是预判猜中，按抢跑处理
        if (rt < 100) { t0 = 0; show("early", "太早了！", `${rt} ms 是预判，不算。点击重来这一次`); return; }
        times.push(rt);
        dots[times.length - 1].classList.add("on");
        if (times.length >= N) {
          show("done", `${rt} ms`, "完成");
          const avg = times.reduce((a, b) => a + b, 0) / N;
          setTimeout(() => api.finish(Math.round(avg), { t: times }), 700);
        } else {
          show("shown", `${rt} ms`, "点击继续");
        }
        t0 = 0;
      } else if (state === "early" || state === "shown") {
        arm();
      }
    }
    const onKey = (e) => { if (e.code === "Space" || e.key === "Enter") hit(e); };
    pad.addEventListener("pointerdown", hit);
    addEventListener("keydown", onKey);
    arm();
    return () => { clearTimeout(timer); removeEventListener("keydown", onKey); };
  },
});
