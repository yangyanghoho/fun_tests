// 时间感知：不看表，凭感觉按出指定的时长。同一个时长测 3 次，
// 成绩 = 平均相对误差（%），这样 4 秒、10 秒、20 秒的成绩也能放在一起比较（越小越好）。
const TIME_PRESETS = [4, 5, 6, 8, 10, 15];
const TIME_ROUNDS = 3;

// 3 次的结果条：目标、平均误差、整体偏早 / 偏晚，以及每次的误差
function timeBars(x) {
  if (!x || !Array.isArray(x.r) || !x.r.length) return "";
  const tm = +x.tm;
  if (!(tm > 0)) return "";
  const errs = x.r.map(([a]) => a - tm);
  const pct = (errs.reduce((s, e) => s + Math.abs(e) / tm, 0) / errs.length) * 100;
  const bias = Math.round((errs.reduce((s, e) => s + e, 0) / errs.length) * 1000);
  const biasTxt = Math.abs(bias) < 30 ? "整体几乎不偏" : bias > 0 ? `整体偏晚 ${bias} ms` : `整体偏早 ${-bias} ms`;
  const max = Math.max(...errs.map(Math.abs), 0.001);
  const rows = x.r.map(([a], i) => {
    const e = Math.round((a - tm) * 1000);
    const txt = e === 0 ? "正好" : e > 0 ? `晚 ${e} ms` : `早 ${-e} ms`;
    return `<div class="bar-row"><span>第 ${i + 1} 次</span><i style="--w:${((Math.abs(a - tm) / max) * 100).toFixed(1)}%"></i><b>${txt}</b></div>`;
  }).join("");
  return `<p class="muted small">目标 ${secLabel(tm)} · ${x.r.length} 次平均误差 ${pct.toFixed(1)}%（${biasTxt}）</p><div class="bars wide cat-time">${rows}</div>`;
}

registerTest({
  id: "time",
  cat: "time",
  name: "时间感知",
  desc: "不看表，凭感觉按出 5 秒，看看你心里那只钟准不准",
  icon: `<svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4.2l2.6 2.4M9 2.5h6M12 2.5v3"/></svg>`,
  better: "low",
  unit: "%",
  fmt: (v) => `${(+v).toFixed(1)}% 误差`,
  time: "约 1 分钟",
  intro: [
    "先选一个时长（4、5、6、10 秒等），也可以自己填",
    "点开始后屏幕不会显示过了多久，你觉得时间到了就再点一下停止",
    "同一个时长测 3 次，按平均误差的<b>百分比</b>评级，所以长一点短一点都能比",
    "小技巧：心里用固定的节奏默数，比如一秒一下，或者用呼吸打拍子，会比干等准很多",
  ],
  grades: [
    { g: "S", lim: 2, title: "人体节拍器", desc: "平均误差在 2% 以内，5 秒的偏差不到 0.1 秒，对时间的把握接近专业乐手。" },
    { g: "A", lim: 4, title: "时间感极佳", desc: "误差很小，心里像有一只很准的钟。" },
    { g: "B", lim: 8, title: "靠谱", desc: "高于平均，不用看表也能估个八九不离十。" },
    { g: "C", lim: 15, title: "普通人", desc: "正常范围。大多数人干等都会差一截，用稳定的默数节奏会准很多。" },
    { g: "D", lim: null, title: "再校准一下", desc: "偏差比较大，可能走神了，或者没有固定的节奏。休息一下，用默数再试一次。" },
  ],
  detail(x) { return timeBars(x); },
  run(stage, api) {
    const saved = Math.round((+store.settings.timeTarget || 5) * 2) / 2;
    let target = Math.max(1, Math.min(60, saved));
    let round = 0, state = "ready", t0 = 0, timer = 0, raf = 0, dead = false;
    const res = []; // [实际秒数, 误差 ms]，误差 = 实际 - 目标
    stage.innerHTML = `
      <div class="panel test-panel">
        <div class="row-between"><span class="muted small" id="tpHud"></span><span class="muted small" id="tpRound"></span></div>
        <div class="tp-picks" id="tpPicks">
          <div class="chips">${TIME_PRESETS.map((s) => `<button class="chip" type="button" data-s="${s}">${s} 秒</button>`).join("")}</div>
          <label class="tp-custom"><span class="muted small">自定义</span><input class="input" id="tpIn" type="number" inputmode="decimal" min="1" max="60" step="0.5" value="${target}" aria-label="自定义秒数" /><span class="muted small">秒</span></label>
        </div>
        <div class="tp-pad" id="tpPad" data-s="ready" role="button" tabindex="0" aria-live="assertive">
          <div class="tp-big" id="tpBig">开始</div>
          <div class="tp-sub" id="tpSub"></div>
        </div>
        <div class="dots" id="tpDots">${Array.from({ length: TIME_ROUNDS }, () => "<i></i>").join("")}</div>
      </div>`;
    const q = (s) => stage.querySelector(s);
    const pad = q("#tpPad"), big = q("#tpBig"), sub = q("#tpSub"), hud = q("#tpHud"), roundEl = q("#tpRound");
    const picks = q("#tpPicks"), inEl = q("#tpIn"), dots = stage.querySelectorAll("#tpDots i");
    const chips = [...stage.querySelectorAll("#tpPicks .chip")];

    const drawHud = () => {
      hud.textContent = `目标 ${secLabel(target)}`;
      roundEl.textContent = `第 ${round + 1} / ${TIME_ROUNDS} 次`;
    };
    function setReady() {
      state = "ready"; pad.dataset.s = "ready";
      big.textContent = "开始";
      sub.textContent = round === 0
        ? `${secLabel(target)} 到了就再点一下，屏幕不会显示时间`
        : `准备好就点这里，第 ${round + 1} 次`;
      drawHud();
    }
    function setTarget(n, fromInput) {
      if (!Number.isFinite(n)) return;
      target = Math.max(1, Math.min(60, Math.round(n * 2) / 2));
      if (!fromInput) inEl.value = String(target);
      chips.forEach((b) => b.classList.toggle("on", +b.dataset.s === target));
      if (state === "ready") setReady();
      else drawHud();
      if (store.settings.timeTarget !== target) { store.settings.timeTarget = target; save(); }
    }
    // 编辑时长只在第一次开始之前允许，开始后固定，3 次才可比
    function lockPicks() {
      picks.classList.add("locked");
      chips.forEach((b) => (b.disabled = true));
      inEl.disabled = true;
    }
    function begin() {
      state = "run"; pad.dataset.s = "run";
      big.textContent = "计时中…";
      sub.textContent = `目标 ${secLabel(target)} · 到了就点这里`;
      drawHud();
      // 等这一帧画完再记开始时间，和眼睛看到「开始计时」的时刻对齐
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { t0 = performance.now(); });
    }
    function stop() {
      if (!t0) return;
      const a = (performance.now() - t0) / 1000;
      // 刚点开始就又点了一下，肯定是手滑，这一次不算，也不算次数。
      // 短时长按 1/4 判断，长时长最多放宽到 2 秒，免得把「真的提前很多」当成手滑
      if (a < Math.min(target * 0.25, 2)) {
        state = "invalid"; pad.dataset.s = "invalid";
        big.textContent = "太快了";
        sub.textContent = "这一次不算，准备一下再来";
        timer = setTimeout(() => { if (!dead) setReady(); }, 1200);
        return;
      }
      const e = Math.round((a - target) * 1000);
      res.push([+a.toFixed(3), e]);
      dots[res.length - 1].classList.add("on");
      state = "result"; pad.dataset.s = "result";
      big.textContent = `${a.toFixed(2)} 秒`;
      // 差得多的时候用秒说，比「早了 12292 ms」好读
      const errTxt = (v) => (Math.abs(v) >= 1000 ? `${(Math.abs(v) / 1000).toFixed(2)} 秒` : `${Math.abs(v)} ms`);
      sub.textContent = (e === 0 ? "正好！" : e > 0 ? `晚了 ${errTxt(e)}` : `早了 ${errTxt(e)}`) + ` · 目标 ${secLabel(target)}`;
      drawHud();
      if (res.length >= TIME_ROUNDS) {
        timer = setTimeout(finish, 1900);
      } else {
        round++;
        timer = setTimeout(() => { if (!dead) setReady(); }, 1700);
      }
    }
    function finish() {
      if (dead) return;
      dead = true;
      const score = (res.reduce((s, [a]) => s + Math.abs(a - target) / target, 0) / res.length) * 100;
      store.settings.timeTarget = target;
      api.finish(+score.toFixed(1), { tm: target, r: res });
    }
    function hit(e) {
      if (e) e.preventDefault();
      if (dead) return;
      if (e && e.button != null && e.button !== 0) return;
      if (state === "ready") {
        if (round === 0) {
          // 光标还停在输入框里就直接点了开始：先取输入框里的值
          const n = parseFloat(inEl.value);
          if (Number.isFinite(n) && n !== target) setTarget(n, true);
          lockPicks();
        }
        begin();
      } else if (state === "run") {
        stop();
      }
    }
    const onKey = (e) => {
      if (e.repeat || (e.code !== "Space" && e.key !== "Enter")) return;
      const el = e.target;
      if (el && el.closest && el.closest("input, button, textarea, select")) return;
      hit(e);
    };
    chips.forEach((b) => b.addEventListener("click", () => {
      if (state !== "ready" || round !== 0) return;
      setTarget(+b.dataset.s, false);
      pad.focus({ preventScroll: true }); // 顺手把焦点交给计时区，按空格就能开始
    }));
    inEl.addEventListener("change", () => {
      const n = parseFloat(inEl.value);
      if (Number.isFinite(n)) setTarget(n, true);
      inEl.value = String(target); // 显示取整 / 限幅后的值
    });
    inEl.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      inEl.blur(); // 触发 change，把输入框里的值应用上
      pad.focus({ preventScroll: true });
    });
    pad.addEventListener("pointerdown", hit);
    addEventListener("keydown", onKey);
    setTarget(target, false);
    return () => {
      dead = true;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
    };
  },
});

// 秒数显示：整数不带小数点，0.5 秒的倍数保留一位
function secLabel(s) {
  return `${Number.isInteger(s) ? s : (+s).toFixed(1)} 秒`;
}
