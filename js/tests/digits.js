// 数字记忆广度：看一串数字，消失后输入。答对加一位，共 2 次机会。成绩 = 答对的最长位数
registerTest({
  id: "digits",
  cat: "memory",
  name: "数字记忆",
  desc: "一串数字闪现后消失，你能记住几位？",
  icon: `<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 10v4M10.5 10h2v4h-2M15.5 10h2v2h-2v2h2"/></svg>`,
  better: "high",
  unit: "位",
  fmt: (v) => `${v} 位`,
  time: "约 2 分钟",
  intro: [
    "屏幕上会出现一串数字，几秒后消失",
    "消失后用下面的数字键盘把它按顺序输入",
    "答对加一位，从 3 位开始；一共有 2 次答错的机会",
    "普通成年人大约能记 7 位",
  ],
  grades: [
    { g: "S", lim: 12, title: "过目不忘", desc: "能记住 12 位以上，非常罕见，通常要靠分组、联想等记忆技巧。" },
    { g: "A", lim: 10, title: "记忆高手", desc: "远超平均，工作记忆很强。" },
    { g: "B", lim: 8, title: "优秀", desc: "高于平均，记电话号码不在话下。" },
    { g: "C", lim: 6, title: "普通", desc: "正常范围（7 ± 2 位）。试试把数字三四个一组来记。" },
    { g: "D", lim: null, title: "需要专注", desc: "可能是分心了。把数字分组、默念出声会有帮助。" },
  ],
  detail(x) {
    if (!x || !x.miss) return "";
    return `<p class="muted small">最后答错的一题</p><div class="cmp"><div><span>正确</span><b class="mono">${x.miss[0]}</b></div><div><span>你的输入</span><b class="mono">${x.miss[1] || "（空）"}</b></div></div>`;
  },
  run(stage, api) {
    let len = 3, lives = 2, best = 0, target = "", input = "", phase = "show", dead = false, timer = 0, miss = null;
    stage.innerHTML = `
      <div class="panel test-panel">
        <div class="row-between"><span class="muted small" id="dgLv"></span><span class="lives" id="dgLives"></span></div>
        <div class="digit-show" id="dgShow"></div>
        <div class="progress thin"><i id="dgBar"></i></div>
        <div class="numpad" id="dgPad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="btn" data-k="${n}">${n}</button>`).join("")}
          <button class="btn ghost" data-k="del" aria-label="删除">⌫</button><button class="btn" data-k="0">0</button><button class="btn primary" data-k="ok">确定</button>
        </div>
      </div>`;
    const $ = (s) => stage.querySelector(s);
    const show = $("#dgShow"), bar = $("#dgBar"), pad = $("#dgPad");
    const setPad = (on) => pad.querySelectorAll("button").forEach((b) => (b.disabled = !on));
    function hud() {
      $("#dgLv").textContent = `${len} 位`;
      $("#dgLives").innerHTML = Array.from({ length: 2 }, (_, i) => `<i class="${i < lives ? "on" : ""}"></i>`).join("");
    }
    function round() {
      if (dead) return;
      phase = "show"; input = "";
      target = String(randInt(1, 9)); // 第一位不为 0
      while (target.length < len) target += randInt(0, 9);
      hud(); setPad(false);
      show.className = "digit-show big";
      show.textContent = target;
      const ms = 1000 + len * 550;
      bar.style.transition = "none"; bar.style.width = "100%";
      requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = `width ${ms}ms linear`; bar.style.width = "0%"; }));
      timer = setTimeout(ask, ms);
    }
    function ask() {
      phase = "input";
      show.className = "digit-show input";
      drawInput(); setPad(true);
    }
    function drawInput() { show.textContent = input || "输入刚才的数字"; show.classList.toggle("empty", !input); }
    function key(k) {
      if (phase !== "input") return;
      if (k === "del") input = input.slice(0, -1);
      else if (k === "ok") return submit();
      else if (input.length < 30) input += k;
      drawInput();
    }
    function submit() {
      phase = "judge"; setPad(false);
      const ok = input === target;
      show.className = `digit-show ${ok ? "ok" : "bad"}`;
      if (ok) { best = len; len++; show.textContent = "✓ 正确"; }
      else { lives--; miss = [target, input]; show.innerHTML = `<small>正确是</small> ${target}`; }
      hud();
      if (lives <= 0) { dead = true; timer = setTimeout(() => api.finish(best, { miss }), 1400); return; }
      timer = setTimeout(round, ok ? 800 : 1800);
    }
    pad.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) key(b.dataset.k); });
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) key(e.key);
      else if (e.key === "Backspace") key("del");
      else if (e.key === "Enter") key("ok");
    };
    addEventListener("keydown", onKey);
    round();
    return () => { dead = true; clearTimeout(timer); removeEventListener("keydown", onKey); };
  },
});
