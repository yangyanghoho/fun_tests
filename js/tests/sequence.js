// 方块序列记忆：九宫格按顺序亮起，照着顺序点回来。每过一关多亮一个，点错就结束。
// 成绩 = 完整复现的最长序列长度
registerTest({
  id: "sequence",
  cat: "memory",
  name: "方块序列",
  desc: "记住九宫格亮起的顺序，再按顺序点出来",
  icon: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
  better: "high",
  unit: "个",
  fmt: (v) => `${v} 个`,
  time: "约 1～3 分钟",
  intro: [
    "九个方块会按顺序一个个亮起",
    "亮完后照着同样的顺序点出来",
    "每过一关序列加长一个，点错一次就结束",
    "打开声音会有音高提示，更好记",
  ],
  grades: [
    { g: "S", lim: 15, title: "超级大脑", desc: "能复现 15 个以上的序列，空间记忆极强。" },
    { g: "A", lim: 11, title: "记忆高手", desc: "远超平均，注意力和空间记忆都很好。" },
    { g: "B", lim: 8, title: "优秀", desc: "高于平均水平。" },
    { g: "C", lim: 5, title: "普通", desc: "正常范围。试着把路线想象成一个图形来记。" },
    { g: "D", lim: null, title: "热身中", desc: "刚开始不熟悉规则很正常，多玩几次会明显进步。" },
  ],
  run(stage, api) {
    const NOTES = [60, 62, 64, 67, 69, 72, 74, 76, 79]; // 五声音阶，每个格子一个音
    const seq = [];
    let pos = 0, phase = "show", dead = false;
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    stage.innerHTML = `
      <div class="panel test-panel">
        <div class="row-between"><span class="muted small" id="sqLv"></span><span class="muted small" id="sqTip"></span></div>
        <div class="grid9" id="sqGrid">${Array.from({ length: 9 }, (_, i) => `<button class="cell" data-i="${i}" aria-label="方块 ${i + 1}"></button>`).join("")}</div>
      </div>`;
    const cells = [...stage.querySelectorAll(".cell")], tip = stage.querySelector("#sqTip"), lv = stage.querySelector("#sqLv"), grid = stage.querySelector("#sqGrid");
    const flash = (i, ms) => {
      cells[i].classList.add("lit");
      if (store.settings.vol > 0) Sound.blip(Sound.midiFreq(NOTES[i]));
      later(() => cells[i].classList.remove("lit"), ms);
    };
    function level() {
      if (dead) return;
      seq.push(randInt(0, 8));
      pos = 0; phase = "show";
      lv.textContent = `第 ${seq.length} 关`;
      tip.textContent = "看好…";
      grid.classList.add("watch");
      const on = Math.max(260, 480 - seq.length * 12), gap = 180; // 越往后越快一点
      seq.forEach((c, k) => later(() => flash(c, on), 500 + k * (on + gap)));
      later(() => { phase = "input"; grid.classList.remove("watch"); tip.textContent = "轮到你了"; }, 500 + seq.length * (on + gap));
    }
    function tap(i) {
      if (phase !== "input") return;
      if (i === seq[pos]) {
        flash(i, 200);
        pos++;
        if (pos >= seq.length) {
          phase = "wait";
          tip.textContent = "✓ 正确";
          grid.classList.add("good");
          later(() => grid.classList.remove("good"), 400);
          later(level, 800);
        }
      } else {
        phase = "over"; dead = true;
        cells[i].classList.add("wrong");
        cells[seq[pos]].classList.add("hint");
        tip.textContent = "点错了";
        grid.classList.add("bad");
        later(() => api.finish(seq.length - 1, null), 1300);
      }
    }
    grid.addEventListener("pointerdown", (e) => { const b = e.target.closest(".cell"); if (b) { e.preventDefault(); tap(+b.dataset.i); } });
    level();
    return () => { dead = true; timers.forEach(clearTimeout); };
  },
});
