// 心算冲刺：60 秒内做 20 以内的加减法，能做多快多准。
// 成绩 = 做对的题数 / 用时（秒）× 60，也就是「每分钟做对几题」（越大越好）。
// 答对自动出下一题；答错要停下来看清答案，浪费的时间自然就让分数变低，不用额外扣分。
const MATH_TIME = 60;

registerTest({
  id: "math",
  cat: "speed",
  name: "心算冲刺",
  desc: "60 秒内能做对多少道 20 以内的加减法",
  icon: `<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9h4M9 7v4M14.5 8.5l3 3M17.5 8.5l-3 3M7 15h4M14.5 15h3"/></svg>`,
  better: "high",
  unit: "题/分",
  fmt: (v) => `${Math.round(v)} 题/分`,
  time: "1 分钟",
  intro: [
    "60 秒计时，题目都是 20 以内的加减法（结果不会是负数）",
    "用下面的数字键盘输入答案，按「确定」提交；电脑上可以直接打字、回车确认",
    "答对自动出下一题；答错要停下来看清正确答案，白白花掉时间",
    "成绩 = 每分钟做对的题数，答得快不如答得又准又快",
  ],
  grades: [
    { g: "S", lim: 40, title: "人形计算器", desc: "每分钟 40 题以上，几乎不用想，属于心算非常快的人。" },
    { g: "A", lim: 30, title: "心算高手", desc: "又快又准，日常算账从不需要计算器。" },
    { g: "B", lim: 22, title: "利落", desc: "高于平均，两位数的加减法张口就来。" },
    { g: "C", lim: 14, title: "普通人", desc: "正常范围。不熟练的话别急着追求速度，先保证不出错。" },
    { g: "D", lim: null, title: "慢慢来", desc: "可能是太紧张或者按错了键。深呼吸，先把每一题算对。" },
  ],
  detail(x) {
    if (!x || !Number.isFinite(+x.n)) return "";
    const t = +x.t || MATH_TIME;
    const acc = x.a ? Math.round((x.a / x.n) * 100) : 0;
    const avg = x.a ? t / x.a : 0;
    return `<div class="stats">
        <div><span>做了</span><b>${x.n} 题</b></div>
        <div><span>正确率</span><b>${acc}%</b></div>
        <div><span>每题</span><b>${avg ? avg.toFixed(1) + " 秒" : "-"}</b></div>
      </div>
      <p class="muted small">答对 ${x.a} 题、答错 ${x.n - x.a} 题，用时 ${Math.round(t)} 秒${x.w ? `，最快一题 ${(x.w / 1000).toFixed(2)} 秒` : ""}</p>`;
  },
  run(stage, api) {
    let left = MATH_TIME, right = 0, wrong = 0, input = "", dead = false, fastest = 0;
    let timer = 0, qShownAt = 0, cur = null, locked = false;
    stage.innerHTML = `
      <div class="panel test-panel">
        <div class="row-between"><span class="muted small" id="mhHud"></span><span class="muted small" id="mhScore"></span></div>
        <div class="progress thin"><i id="mhBar"></i></div>
        <div class="math-show" id="mhShow">
          <div class="math-q" id="mhQ"></div>
          <div class="math-in empty" id="mhIn">输入答案</div>
        </div>
        <div class="numpad" id="mhPad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="btn" data-k="${n}">${n}</button>`).join("")}
          <button class="btn ghost" data-k="del" aria-label="删除">⌫</button><button class="btn" data-k="0">0</button><button class="btn primary" data-k="ok">确定</button>
        </div>
      </div>`;
    const q = (s) => stage.querySelector(s);
    const show = q("#mhShow"), qEl = q("#mhQ"), inEl = q("#mhIn"), hud = q("#mhHud"), scoreEl = q("#mhScore"), bar = q("#mhBar");
    const pad = q("#mhPad");

    function drawHud() {
      hud.textContent = `还剩 ${Math.ceil(left)} 秒`;
      scoreEl.textContent = `✓ ${right}${wrong ? ` ✗ ${wrong}` : ""}`;
    }
    function newQuestion() {
      // 20 以内的加减：加法两个数都不超过 20 且和不超过 20；减法保证结果非负
      let a, b, op;
      if (Math.random() < 0.5) {
        a = randInt(2, 18); b = randInt(1, 20 - a); op = "+";
      } else {
        a = randInt(3, 20); b = randInt(1, a - 1); op = "−";
      }
      cur = { a, b, op, ans: op === "+" ? a + b : a - b };
      input = "";
      qEl.textContent = `${a} ${op} ${b} = ?`;
      show.className = "math-show";
      inEl.className = "math-in empty";
      inEl.textContent = "输入答案";
      qShownAt = performance.now();
      drawHud();
    }
    function drawInput() {
      inEl.textContent = input || "输入答案";
      inEl.classList.toggle("empty", !input);
    }
    function key(k) {
      if (dead || locked) return;
      if (k === "del") input = input.slice(0, -1);
      else if (k === "ok") return submit();
      else if (input.length < 3) input += k;
      drawInput();
    }
    function submit() {
      if (dead || locked || !cur || !input) return;
      locked = true;
      const ok = +input === cur.ans;
      const ms = performance.now() - qShownAt;
      if (ok) {
        right++;
        if (!fastest || ms < fastest) fastest = ms;
        show.classList.add("ok");
        qEl.textContent = "✓";
      } else {
        wrong++;
        // 答错要看清楚答案，耽误的时间本身就是代价，不额外扣分
        show.classList.add("bad");
        qEl.textContent = `${cur.a} ${cur.op} ${cur.b} = ${cur.ans}`;
      }
      inEl.className = "math-in";
      inEl.textContent = ok ? `+1 · ${(ms / 1000).toFixed(1)} 秒` : "看答案，继续";
      drawHud();
      setTimeout(() => {
        locked = false;
        if (!dead) newQuestion();
      }, ok ? 260 : 900);
    }
    function finish() {
      if (dead) return;
      dead = true;
      clearInterval(timer);
      const used = MATH_TIME - left;
      const score = used > 1 ? (right / used) * 60 : 0;
      qEl.textContent = "时间到";
      inEl.className = "math-in";
      inEl.textContent = `答对 ${right} 题`;
      show.className = "math-show done";
      api.finish(+Math.max(0, score).toFixed(1), { n: right + wrong, a: right, t: +used.toFixed(1), w: fastest ? Math.round(fastest) : 0 });
    }
    timer = setInterval(() => {
      if (dead) return;
      left -= 0.1;
      if (left <= 0) { left = 0; return finish(); }
      bar.style.width = `${(left / MATH_TIME) * 100}%`;
      if (Math.ceil(left) !== Math.ceil(left + 0.1)) drawHud();
    }, 100);
    bar.style.width = "100%";
    pad.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) key(b.dataset.k); });
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) key(e.key);
      else if (e.key === "Backspace") key("del");
      else if (e.key === "Enter") key("ok");
    };
    addEventListener("keydown", onKey);
    newQuestion();
    return () => { dead = true; clearInterval(timer); removeEventListener("keydown", onKey); };
  },
});
