// 绝对音感：不给参考音，听一个音直接说出音名。每题前放一段噪声，冲掉对上一个音的记忆，
// 防止靠「比上一个高几度」的相对音感来答。答对得 1 分，差一个半音得 0.5 分。
const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const NOTE_SOLFA = ["do", "", "re", "", "mi", "fa", "", "sol", "", "la", "", "si"];

registerTest({
  id: "abspitch",
  cat: "hearing",
  name: "绝对音感",
  desc: "不给参考音，听一个音说出它是 do re mi 里的哪个",
  icon: `<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>`,
  better: "high",
  unit: "%",
  audio: true,
  fmt: (v) => `${Math.round(v)} 分`,
  time: "约 2 分钟",
  intro: [
    "一共 12 题，每题先放一小段噪声，然后放一个琴音",
    "在键盘上点出这个音的音名，<b>不用管高低八度</b>",
    "答对得满分，只差一个半音得一半分，满分 100",
    "完全瞎猜平均约 17 分；真正的绝对音感大约万分之一的人才有",
    "iPhone 请关闭静音开关",
  ],
  grades: [
    { g: "S", lim: 90, title: "绝对音感", desc: "几乎每个音都能直接叫出名字，这是很少见的能力。" },
    { g: "A", lim: 70, title: "准绝对音感", desc: "大多数音都认得出，可能是长期练琴形成的音高记忆。" },
    { g: "B", lim: 45, title: "音高记忆不错", desc: "明显高于瞎猜，对某些常听的音很熟悉。" },
    { g: "C", lim: 25, title: "有点感觉", desc: "比随机猜好一些，偶尔能认出来。" },
    { g: "D", lim: null, title: "相对音感型", desc: "和绝大多数人一样，靠相对音高听音乐。这完全不影响唱歌和学乐器。" },
  ],
  detail(x) {
    if (!x || !Array.isArray(x.q)) return "";
    const cell = ([n, a]) => {
      const d = Math.min((n - a + 12) % 12, (a - n + 12) % 12);
      return `<span class="${d === 0 ? "ok" : d === 1 ? "near" : "bad"}"><b>${NOTE_NAMES[n]}</b><small>${d === 0 ? "✓" : "答 " + NOTE_NAMES[a]}</small></span>`;
    };
    return `<p class="muted small">每题的正确答案（绿 = 答对，黄 = 差半音，红 = 答错）</p><div class="note-grid">${x.q.map(cell).join("")}</div>`;
  },
  run(stage, api) {
    const N = 12;
    let round = 0, score = 0, note = -1, midi = 60, busy = true, dead = false;
    const qs = [], timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const WHITE = [0, 2, 4, 5, 7, 9, 11], BLACK = [[1, 1], [3, 2], [6, 4], [8, 5], [10, 6]]; // [音, 在第几个白键左侧]
    stage.innerHTML = `
      <div class="panel test-panel">
        <div class="row-between"><span class="muted small" id="apProg"></span><b id="apScore"></b></div>
        <div class="listen" id="apListen"><i></i><span id="apTip">准备…</span></div>
        <div class="piano" id="apKeys">
          ${WHITE.map((n) => `<button class="key white" data-n="${n}" disabled><b>${NOTE_NAMES[n]}</b><small>${NOTE_SOLFA[n]}</small></button>`).join("")}
          ${BLACK.map(([n, pos]) => `<button class="key black" data-n="${n}" style="--pos:${pos}" disabled><b>${NOTE_NAMES[n]}</b></button>`).join("")}
        </div>
        <div class="row-between"><button class="btn ghost sm" id="apRe" disabled>重听</button><span class="muted small">不用管高低八度</span></div>
      </div>`;
    const $ = (s) => stage.querySelector(s);
    const keys = [...stage.querySelectorAll(".key")], listen = $("#apListen"), tip = $("#apTip"), re = $("#apRe");
    const lock = (b) => { busy = b; keys.forEach((k) => (k.disabled = b)); re.disabled = b; };
    const draw = () => { $("#apProg").textContent = `第 ${round} / ${N} 题`; $("#apScore").textContent = `${Math.round((score / N) * 100)} 分`; };

    function playNote(withNoise) {
      lock(true);
      listen.classList.add("on");
      tip.textContent = withNoise ? "清空耳朵…" : "听…";
      const off = withNoise ? 0.9 : 0;
      if (withNoise) Sound.noise(0.6, 0);
      Sound.piano(Sound.midiFreq(midi), 1.5, off);
      later(() => (tip.textContent = "听…"), off * 1000);
      later(() => { listen.classList.remove("on"); tip.textContent = "这是哪个音？"; if (!dead) lock(false); }, (off + 0.8) * 1000);
    }
    function next() {
      round++;
      let n;
      do n = randInt(0, 11); while (n === note); // 不连续出同一个音
      note = n;
      midi = 48 + n + 12 * randInt(0, 2); // C3～B5
      draw();
      playNote(true);
    }
    function answer(a) {
      if (busy) return;
      lock(true);
      const d = Math.min((note - a + 12) % 12, (a - note + 12) % 12);
      score += d === 0 ? 1 : d === 1 ? 0.5 : 0;
      qs.push([note, a]);
      const right = keys.find((k) => +k.dataset.n === note), mine = keys.find((k) => +k.dataset.n === a);
      if (mine !== right) mine.classList.add("bad");
      right.classList.add("ok");
      tip.textContent = d === 0 ? `答对了，是 ${NOTE_NAMES[note]}` : `是 ${NOTE_NAMES[note]}${d === 1 ? "，只差半音" : ""}`;
      draw();
      later(() => {
        keys.forEach((k) => k.classList.remove("ok", "bad"));
        if (round >= N) { dead = true; api.finish(Math.round((score / N) * 100), { q: qs }); }
        else next();
      }, 1300);
    }
    keys.forEach((k) => k.addEventListener("click", () => answer(+k.dataset.n)));
    re.addEventListener("click", () => !busy && playNote(false));
    later(next, 300);
    return () => { dead = true; timers.forEach(clearTimeout); Sound.hush(); };
  },
});
