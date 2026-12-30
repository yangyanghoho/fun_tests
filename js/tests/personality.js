// 16 型人格（自我探索）：四组维度参考荣格的类型学（1921 年，早已进入公有领域），
// 题目全部自己写，不使用任何现成量表的题目、计分材料或商标名称。
//
// 和常见版本不同的三个地方（都是为了让结果更诚实）：
//   1. 报百分比，不只报四个字母——人是连续的，很多维度你本来就接近中间
//   2. 落在 45%～55% 的维度明确标出来「这一维比较居中」，不硬切
//   3. 给一个「作答可信度」，并和上一次对比，让你自己看结果稳不稳定
//
// 仅供自我了解和娱乐，不是心理诊断，也不构成任何医学、招聘或教育决策依据。
const PT_ORDER = ["ISTJ", "ISFJ", "INFJ", "INTJ", "ISTP", "ISFP", "INFP", "INTP",
  "ESTP", "ESFP", "ENFP", "ENTP", "ESTJ", "ESFJ", "ENFJ", "ENTJ"];
const PT_DIMS = [
  { a: "E", b: "I", name: "精力来源", aDesc: "从和人相处里充电", bDesc: "从独处里充电" },
  { a: "S", b: "N", name: "接收信息", aDesc: "更相信具体和事实", bDesc: "更爱联想和可能性" },
  { a: "T", b: "F", name: "做决定", aDesc: "先讲道理和逻辑", bDesc: "先看感受和关系" },
  { a: "J", b: "P", name: "生活节奏", aDesc: "喜欢计划和确定", bDesc: "喜欢留白和灵活" },
];
// 32 题：每个维度 8 题，正反向各 4 题（反向题用来检查作答前后是否一致）。
// dir = +1 表示同意更靠近 a 那一极，-1 表示更靠近 b。
const PT_ITEMS = [
  // 精力来源 E / I
  { d: 0, dir: 1, t: "和一群不太熟的人待在一起，我很快就来劲" },
  { d: 0, dir: -1, t: "聚会久了，我需要找个安静的角落缓一缓" },
  { d: 0, dir: 1, t: "有了新想法，我更愿意先说出来，边说边理清" },
  { d: 0, dir: -1, t: "我更喜欢先在心里想清楚，再开口" },
  { d: 0, dir: 1, t: "周末我更想约人一起出门" },
  { d: 0, dir: -1, t: "周末我更想自己安安静静待着" },
  { d: 0, dir: 1, t: "认识新朋友这件事让我觉得有意思" },
  { d: 0, dir: -1, t: "人多的场合会消耗我的精力" },
  // 接收信息 S / N
  { d: 1, dir: 1, t: "我更相信亲眼看到、亲手做过的事" },
  { d: 1, dir: -1, t: "我常想事情背后的规律和别的可能" },
  { d: 1, dir: 1, t: "我喜欢具体、讲清楚的说明" },
  { d: 1, dir: -1, t: "我喜欢听比喻和联想出来的例子" },
  { d: 1, dir: 1, t: "做事我更看重眼下能落地的部分" },
  { d: 1, dir: -1, t: "我会为还没发生的事想好几种可能" },
  { d: 1, dir: 1, t: "记事情我习惯记细节" },
  { d: 1, dir: -1, t: "记事情我习惯记整体印象" },
  // 做决定 T / F
  { d: 2, dir: 1, t: "做决定时，我先看道理和事实" },
  { d: 2, dir: -1, t: "做决定时，我先考虑别人的感受" },
  { d: 2, dir: 1, t: "别人说我说话比较直接" },
  { d: 2, dir: -1, t: "别人说我说话会顾及人" },
  { d: 2, dir: 1, t: "争论时我更在意谁说得对" },
  { d: 2, dir: -1, t: "争论时我更在意别伤了和气" },
  { d: 2, dir: 1, t: "我评价一件事，看它有没有逻辑" },
  { d: 2, dir: -1, t: "我评价一件事，看它让人感觉如何" },
  // 生活节奏 J / P
  { d: 3, dir: 1, t: "我习惯先把事情安排妥当" },
  { d: 3, dir: -1, t: "我喜欢留点余地，到时候看情况再说" },
  { d: 3, dir: 1, t: "列待办清单会让我安心" },
  { d: 3, dir: -1, t: "临时改计划，我反而觉得挺有意思" },
  { d: 3, dir: 1, t: "我喜欢事情有个明确的结论" },
  { d: 3, dir: -1, t: "我喜欢把选项多留一会儿" },
  { d: 3, dir: 1, t: "出门前我一般会先想好怎么走" },
  { d: 3, dir: -1, t: "我常常走到哪儿算哪儿" },
];
const PT_LIKERT = ["完全不像我", "不太像", "说不好", "比较像", "非常像我"];
const PT_VALUES = [-2, -1, 0, 1, 2];

// 16 型的名字和描述：全部自己写，只描述倾向，不下判断、不预测命运
const PT_TYPES = {
  ISTJ: { name: "务实派", tag: "说到做到，秩序感强", desc: "你偏好清楚的事实和稳定的节奏，答应的事会认真做完，不太喜欢临时变卦。别人和你合作会觉得踏实，不过有时也可以给自己留一点「不按计划来」的空间。" },
  ISFJ: { name: "守护者", tag: "细心，把身边人放在心上", desc: "你对具体的人和事有很强的记性，习惯默默把细节照顾好，不太主动邀功。这种可靠很难得，但也别忘了偶尔说出自己的需要。" },
  INFJ: { name: "洞察者", tag: "看得深，也放不下意义感", desc: "你习惯往更深处想，关心事情对人的意义，对人的情绪也敏感。你可能有很坚定的内在标准，偶尔会因为「想得太多」而累，把想法写下来或找人聊聊会轻松许多。" },
  INTJ: { name: "规划者", tag: "先想清楚，再动手", desc: "你喜欢先搭好框架再行动，对效率和逻辑有要求，不太在意别人眼里的「应该怎么做」。你的判断常常是长期视角，注意别让标准把自己也框住。" },
  ISTP: { name: "实干者", tag: "冷静，擅长解决问题", desc: "你更愿意动手试，而不是先讨论很久。遇到具体问题时你往往很稳，喜欢保留自由，不喜欢被繁琐的规则捆住。" },
  ISFP: { name: "体验派", tag: "感受细腻，活在当下", desc: "你对色彩、气味、氛围这些细节很敏感，喜欢按自己的节奏做事，不爱被推着走。你的温柔往往体现在具体的行动里。" },
  INFP: { name: "理想主义者", tag: "内心世界很大", desc: "你在意事情是不是符合自己的价值观，对文字、故事、有意义的连接特别有感觉。你不太喜欢冲突，但对自己认定的东西会很坚持。" },
  INTP: { name: "思考者", tag: "喜欢把道理琢磨透", desc: "你享受把一个想法拆开、推到底的过程，对「为什么」的兴趣大于「怎么做」。有时候想得比做得多，先动手做一个小版本会帮你往前走。" },
  ESTP: { name: "行动派", tag: "反应快，敢上手", desc: "你习惯先做起来再调整，在需要临场发挥的场合很自在，喜欢新鲜和刺激。注意给自己留一点复盘的时间，会走得更远。" },
  ESFP: { name: "氛围担当", tag: "把人聚起来的那个人", desc: "你天然会带动气氛，对人的情绪反应很快，喜欢当下的快乐。你的热情很有感染力，也记得留点时间给自己恢复。" },
  ENFP: { name: "点火者", tag: "想法多，热情来得快", desc: "你对新鲜事物充满好奇，擅长把人和想法连起来，常常一个念头就能带动一群人。热情容易分散，挑一两件真正想做的事深耕会更有成就感。" },
  ENTP: { name: "辩论家", tag: "喜欢换个角度看问题", desc: "你享受思辨和挑战常规，脑子里总有新点子，能把沉闷的话题聊活。你不太喜欢重复劳动，注意别为了「好玩」而忽略收尾。" },
  ESTJ: { name: "组织者", tag: "把事推进下去的人", desc: "你擅长把混乱理成流程，喜欢明确的目标和分工，说做就做。你的执行力很强，偶尔也试试先听完别人的想法再下结论。" },
  ESFJ: { name: "连接者", tag: "在意关系的黏合剂", desc: "你关注身边人的状态，擅长把大家照顾到，喜欢有归属感的氛围。你的付出常常被依赖，也要学会对过多的请求说不。" },
  ENFJ: { name: "引导者", tag: "擅长把人带到一起", desc: "你对人的潜力很敏感，愿意花力气帮别人变好，常常自然地成为组织者。你容易把别人的事揽到自己身上，记得给自己留力气。" },
  ENTJ: { name: "推进者", tag: "目标清楚，敢拍板", desc: "你看得见长远的图景，也愿意为目标承担压力，做事果断。你的推进力很强，多留意团队里那些没说出口的声音会更好。" },
};

registerTest({
  id: "personality",
  cat: "self",
  name: "16 型人格",
  desc: "32 道题，看看你在四个维度上的倾向和位置",
  icon: `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c0-4.1 3.4-7.4 7.5-7.4s7.5 3.3 7.5 7.4"/></svg>`,
  profile: true,
  better: "high",
  unit: "型",
  fmt: (v) => `${PT_ORDER[Math.max(0, Math.min(15, Math.round(+v || 0)))]} 型`,
  time: "约 4 分钟",
  intro: [
    "一共 32 题，按第一感觉选就好，没有对错，也没有好成绩和坏成绩",
    "每个维度会给你一个<b>百分比</b>，而不是一刀切——很多人本来就接近中间",
    "做完会显示这次作答的<b>可信度</b>，并和你上一次的结果对比",
    "结果是倾向，不是标签；状态、年龄、环境都会让它慢慢变化",
  ],
  grades: [],
  // 结果页主体：四字母 + 名字 + 四个维度的百分比条
  result(v, x) {
    const dims = (x && x.d) || [];
    if (dims.length !== 4) return `<div class="res-value">${h(this.fmt(v))}</div>`;
    const code = x.c || PT_ORDER[Math.max(0, Math.min(15, Math.round(+v || 0)))];
    const info = PT_TYPES[code] || { name: "", tag: "", desc: "" };
    return `
      <span class="muted small">${h(this.name)}${x.at ? " · " + h(x.at) : ""}</span>
      <div class="pt-code">${code.split("").map((c, i) => `<span>${c}</span>`).join("")}</div>
      <div class="res-title">${h(info.name)}</div>
      <p class="res-desc">${h(info.tag)}</p>
      ${dims.map((p, i) => ptDimHTML(i, p)).join("")}
      ${ptTrustHTML(x)}
      ${ptNotesHTML(dims)}`;
  },
  detail(x) {
    const dims = (x && x.d) || [];
    if (dims.length !== 4) return "";
    const info = PT_TYPES[x.c] || {};
    const code = x.c || "";
    const mid = dims.map((p, i) => [i, p]).filter(([, p]) => Math.abs(p - 50) < 5);
    const prev = Array.isArray(x.prev) && x.prev.length === 4 ? x.prev : null;
    return `<p>${h(info.desc || "")}</p>
      ${prev ? `<p class="muted small">和上次相比：${dims.map((p, i) => {
        const d = Math.round(p - prev[i]);
        return `${PT_DIMS[i].name} ${d === 0 ? "没变" : (d > 0 ? "+" : "") + d}`;
      }).join("、")}</p>` : `<p class="muted small">这是第一次测，下次再测就能看到变化了。</p>`}
      ${mid.length ? `<p class="muted small pt-mid-note">中间值：${mid.map(([i]) => PT_DIMS[i].name).join("、")} 接近一半，这几维换一种心情可能就换边，不必太当真。</p>` : ""}
      <p class="muted small pt-disclaimer">本测试基于公开的荣格类型学维度、题库为本项目自拟，仅供自我了解和娱乐，<b>不是心理诊断</b>，不作为医学、招聘或教育决策依据。人格是连续的，结果会随状态变化。</p>`;
  },
  run(stage, api) {
    let idx = 0;
    const answers = new Array(PT_ITEMS.length).fill(null);
    const times = new Array(PT_ITEMS.length).fill(0);
    let shownAt = 0, dead = false;
    stage.innerHTML = `
      <div class="panel test-panel">
        <div class="row-between"><span class="muted small" id="ptProg"></span><span class="muted small" id="ptDim"></span></div>
        <div class="progress"><i id="ptBar"></i></div>
        <div class="pt-q" id="ptQ"></div>
        <div class="pt-opts" id="ptOpts">
          ${PT_LIKERT.map((l, i) => `<button class="btn pt-opt" data-v="${i}">${l}</button>`).join("")}
        </div>
        <div class="row-between">
          <button class="btn ghost sm" id="ptBack" disabled>上一题</button>
          <span class="muted small">按 1～5 也可以</span>
        </div>
      </div>`;
    const q = (s) => stage.querySelector(s);
    const qEl = q("#ptQ"), opts = q("#ptOpts"), bar = q("#ptBar"), prog = q("#ptProg"), dimEl = q("#ptDim"), back = q("#ptBack");
    const btns = [...stage.querySelectorAll(".pt-opt")];

    function draw() {
      const it = PT_ITEMS[idx], dm = PT_DIMS[it.d];
      qEl.textContent = it.t;
      prog.textContent = `第 ${idx + 1} / ${PT_ITEMS.length} 题`;
      dimEl.textContent = dm.name;
      bar.style.width = `${((idx + 1) / PT_ITEMS.length) * 100}%`;
      back.disabled = idx === 0;
      btns.forEach((b, i) => b.classList.toggle("on", answers[idx] === i));
      shownAt = performance.now();
    }
    function pick(i) {
      if (dead) return;
      if (answers[idx] === null) times[idx] = performance.now() - shownAt;
      answers[idx] = i;
      btns.forEach((b, k) => b.classList.toggle("on", k === i));
      // 选完稍等一下再翻页，让人看清自己选了什么
      setTimeout(() => {
        if (dead) return;
        if (idx < PT_ITEMS.length - 1) { idx++; draw(); }
        else finish();
      }, 130);
    }
    function prev() {
      if (idx === 0) return;
      idx--; draw();
    }
    function finish() {
      if (dead) return;
      dead = true;
      let totalS = 0, totalAbs = 0;
      const dims = [0, 1, 2, 3].map((d) => {
        let s = 0, abs = 0;
        PT_ITEMS.forEach((it, i) => {
          if (it.d !== d) return;
          const v = PT_VALUES[answers[i] ?? 2];
          s += it.dir * v;
          abs += Math.abs(v);
        });
        totalS += Math.abs(s);
        totalAbs += abs;
        // s 的范围是 -16..16，映射成「a 极占多少百分比」
        return Math.round(((s + 16) / 32) * 100);
      });
      const code = dims.map((p, i) => (p >= 50 ? PT_DIMS[i].a : PT_DIMS[i].b)).join("");
      const typeIdx = Math.max(0, PT_ORDER.indexOf(code));
      // 可信度：一是答得快不快，二是前后一致不一致（正反向题有没有互相打脸）
      const answered = times.filter((t) => t > 0);
      const avgSec = answered.length ? answered.reduce((a, b) => a + b, 0) / answered.length / 1000 : 0;
      const speed = avgSec < 0.7 ? 0.45 : avgSec < 1.0 ? 0.7 : avgSec < 1.5 ? 0.88 : 1;
      const coherence = totalAbs ? totalS / totalAbs : 0;
      const trust = Math.round(Math.max(10, Math.min(100, 100 * speed * (0.55 + 0.55 * coherence))));
      const prevRec = recordsOf("personality")[0];
      const prevD = prevRec && prevRec.x && Array.isArray(prevRec.x.d) && prevRec.x.d.length === 4 ? prevRec.x.d : null;
      api.finish(typeIdx, { c: code, d: dims, trust, prev: prevD, n: PT_ITEMS.length });
    }
    function onKey(e) {
      if (dead) return;
      const n = +e.key;
      if (n >= 1 && n <= 5) { e.preventDefault(); return pick(n - 1); }
      if (e.key === "ArrowLeft" || e.key === "Backspace") { e.preventDefault(); return prev(); }
    }
    opts.addEventListener("click", (e) => { const b = e.target.closest(".pt-opt"); if (b) pick(+b.dataset.v); });
    back.addEventListener("click", prev);
    addEventListener("keydown", onKey);
    draw();
    return () => { dead = true; removeEventListener("keydown", onKey); };
  },
});

// 一条维度：两端字母 + 百分比条，靠近中间时标出来
function ptDimHTML(i, pct) {
  const d = PT_DIMS[i];
  const aPct = Math.max(0, Math.min(100, Math.round(pct)));
  const bPct = 100 - aPct;
  const mid = Math.abs(aPct - 50) < 5;
  const left = aPct >= 50;
  return `<div class="pt-dim ${mid ? "mid" : ""}">
      <div class="pt-dim-top">
        <span class="pt-pole ${left ? "win" : ""}">${d.a} ${aPct}%</span>
        <span class="pt-dim-name">${d.name}</span>
        <span class="pt-pole right ${left ? "" : "win"}">${bPct}% ${d.b}</span>
      </div>
      <div class="pt-bar" role="img" aria-label="${d.a} ${aPct}%，${d.b} ${bPct}%">
        <i style="width:${aPct}%"></i><b></b>
      </div>
      <div class="pt-dim-sub">${left ? h(d.aDesc) : h(d.bDesc)}${mid ? ' · <b class="pt-mid">接近中间</b>' : ""}</div>
    </div>`;
}
function ptTrustHTML(x) {
  const trust = +x.trust || 0;
  if (!trust) return "";
  const level = trust >= 75 ? "ok" : trust >= 50 ? "warn" : "bad";
  const txt = trust >= 75 ? "作答比较认真，结果可以参考"
    : trust >= 50 ? "作答偏快或前后有些矛盾，结果可能不太稳，休息一下再做一次会更准"
    : "答得太快或者前后不一致，这次结果参考价值不大，建议重做";
  return `<p class="pt-trust ${level}">作答可信度 ${trust}% · ${h(txt)}</p>`;
}
function ptNotesHTML(dims) {
  const mid = dims.map((p, i) => [i, p]).filter(([, p]) => Math.abs(p - 50) < 5).map(([i]) => PT_DIMS[i]);
  const notes = [];
  if (mid.length) notes.push(`<b>${mid.map((d) => d.a + "/" + d.b).join("、")}</b> 这几维你在中间，两种都像你，不用纠结到底属于哪一边。`);
  notes.push("四个字母只是把连续的位置切成四段，方便说而已。");
  return `<div class="pt-notes">${notes.map((n) => `<p class="muted small">${n}</p>`).join("")}
      <p class="muted small pt-disclaimer">仅供自我了解和娱乐，<b>不是心理诊断</b>，不作为医学、招聘或教育决策依据。人格是连续的，结果会随状态变化；如正经历困扰，请咨询专业人士。</p></div>`;
}
