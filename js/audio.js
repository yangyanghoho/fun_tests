// Web Audio 声音合成：纯音（音高辨别）、钢琴风格音（绝对音感）、噪声（打乱音高记忆）
// iOS 要求在用户点击时创建 / 恢复 AudioContext，所以每个听觉测试的「开始」按钮里先调用 Sound.unlock()
const Sound = (() => {
  let ctx = null, master = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = vol();
      master.connect(ctx.destination);
    }
    return ctx;
  }
  const vol = () => Math.max(0, Math.min(1, +store.settings.vol || 0));

  // 在点击事件里调用：恢复音频并播放一段静音，iOS 才会放行之后的声音
  function unlock() {
    const c = ensure();
    if (!c) return false;
    if (c.state !== "running") c.resume().catch(() => {});
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
    s.buffer = b; s.connect(c.destination); s.start(0);
    return true;
  }
  const supported = () => !!(window.AudioContext || window.webkitAudioContext);
  function setVolume(v) { if (master) master.gain.setTargetAtTime(Math.max(0, Math.min(1, v)), ctx.currentTime, 0.02); }

  // 纯音：带 15ms 淡入淡出，避免咔哒声；when 是相对现在的秒数
  function tone(freq, dur = 0.5, when = 0, { type = "sine", gain = 0.35 } = {}) {
    const c = ensure();
    if (!c) return 0;
    const t = c.currentTime + 0.03 + when;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.015);
    g.gain.setValueAtTime(gain, t + dur - 0.03);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.02);
    return t;
  }

  // 钢琴风格：多个谐波叠加 + 指数衰减，高次谐波衰减更快
  function piano(freq, dur = 1.4, when = 0, gain = 0.32) {
    const c = ensure();
    if (!c) return 0;
    const t = c.currentTime + 0.03 + when;
    const out = c.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(gain, t + 0.008);
    out.gain.exponentialRampToValueAtTime(gain * 0.35, t + 0.35);
    out.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    out.connect(master);
    [1, 0.5, 0.28, 0.14, 0.08, 0.04].forEach((amp, i) => {
      const n = i + 1;
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = freq * n * (1 + 0.0004 * n * n); // 轻微的非谐性，听起来更像琴弦
      g.gain.setValueAtTime(amp, t);
      g.gain.exponentialRampToValueAtTime(amp * 0.05 + 0.0001, t + dur / (1 + i * 0.6));
      o.connect(g).connect(out);
      o.start(t); o.stop(t + dur + 0.05);
    });
    return t;
  }

  // 一段带通噪声，用来冲掉对上一个音的记忆
  function noise(dur = 0.6, when = 0, gain = 0.12) {
    const c = ensure();
    if (!c) return 0;
    const t = c.currentTime + 0.03 + when;
    const len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    s.buffer = buf;
    f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 0.4;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.05);
    g.gain.setValueAtTime(gain, t + dur - 0.1);
    g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(f).connect(g).connect(master);
    s.start(t); s.stop(t + dur + 0.02);
    return t;
  }

  // 一串音阶式的音乐和弦块（序列记忆的格子音）
  const blip = (freq) => tone(freq, 0.22, 0, { type: "triangle", gain: 0.25 });

  // 节拍器：在「绝对音频时间」when（秒，ctx.currentTime 的刻度）敲一下，accent 是每小节的第一拍。
  // 用绝对时间排好整段节拍，比 setTimeout 逐个触发准得多，不会越走越偏。
  function click(when, accent = false) {
    const c = ensure();
    if (!c) return 0;
    const t = Math.max(c.currentTime, when);
    const o = c.createOscillator(), g = c.createGain();
    o.type = "square";
    o.frequency.value = accent ? 1568 : 1047;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(accent ? 0.22 : 0.13, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0004, t + 0.045);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.06);
    return t;
  }

  // 声音从「排进音频图」到「真的从扬声器响出来」的延迟（秒）。
  // 跟着拍子点时要把这段延迟扣掉，否则成绩会集体偏晚十几毫秒。
  const latency = () => (ctx ? ctx.outputLatency || ctx.baseLatency || 0 : 0);

  // 停止所有正在播放的声音（退出测试时）
  function hush() {
    if (!ctx) return;
    const old = master;
    master = ctx.createGain();
    master.gain.value = vol();
    master.connect(ctx.destination);
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.01);
    setTimeout(() => old.disconnect(), 200);
  }

  const midiFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
  return { unlock, supported, setVolume, tone, piano, noise, blip, click, latency, hush, midiFreq, now: () => (ctx ? ctx.currentTime : 0) };
})();
