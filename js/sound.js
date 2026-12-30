// Ձայներ։ Ներկառուցված էֆեկտները սինթեզվում են տեղում, ֆայլերը վերցվում են media.js-ից։
(KL => {
  let ac, out, noise, muted = false, music, voice;
  const cache = {};
  try { muted = localStorage.getItem("kladovka.muted") === "1"; } catch {}

  function unlock() { // iPhone-ում ձայնը միանում է միայն մատի հպումից
    if (!ac) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      out = ac.createGain(); out.gain.value = muted ? 0 : 0.8;
      const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== "running") ac.resume().catch(() => {});
  }
  function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function hiss(t, dur, peak, freq, q = 1, type = "bandpass", to = freq) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    env(g, t, 0.004, peak, dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  function tone(t, dur, peak, from, to = from, type = "sine") {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    env(g, t, 0.005, peak, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  const FX = {
    punch: t => { hiss(t, 0.12, 0.9, 1800, 0.7, "bandpass", 300); tone(t, 0.18, 0.9, 170, 45); },
    kick: t => { hiss(t, 0.16, 0.8, 900, 0.7, "bandpass", 200); tone(t, 0.26, 1, 130, 36); },
    block: t => { tone(t, 0.16, 0.35, 620, 410, "square"); tone(t, 0.3, 0.25, 1370, 1290, "triangle"); hiss(t, 0.06, 0.5, 3000); },
    whoosh: t => hiss(t, 0.2, 0.3, 500, 1.5, "bandpass", 2600),
    charge: t => { tone(t, 0.6, 0.22, 80, 520, "sawtooth"); hiss(t, 0.6, 0.18, 300, 2, "bandpass", 4000); },
    special: t => { tone(t, 0.7, 1, 110, 28); hiss(t, 0.6, 0.9, 2600, 0.5, "lowpass", 120); tone(t + 0.05, 0.4, 0.3, 300, 60, "sawtooth"); },
    glass: t => { for (const f of [2900, 3700, 4600, 5400]) tone(t + Math.random() * 0.05, 0.25, 0.13, f, f * 0.97, "triangle"); hiss(t, 0.2, 0.4, 6000, 0.8); },
    bark: t => { for (const d of [0, 0.17]) { tone(t + d, 0.12, 0.6, 420, 130, "sawtooth"); hiss(t + d, 0.1, 0.5, 900, 1); } },
    zap: t => { for (let i = 0; i < 6; i++) tone(t + i * 0.045, 0.05, 0.3, 90 + Math.random() * 900, 60, "square"); },
    ko: t => { tone(t, 1.3, 1, 150, 24); hiss(t, 0.9, 0.8, 1500, 0.5, "lowpass", 60); for (const f of [220, 330, 440]) tone(t + 0.3, 1.2, 0.14, f, f, "sawtooth"); },
    tick: t => tone(t, 0.05, 0.25, 1000, 1000, "square"),
    select: t => { tone(t, 0.06, 0.25, 700, 700, "square"); tone(t + 0.07, 0.08, 0.25, 1050, 1050, "square"); },
    radio: t => { hiss(t, 0.09, 0.35, 2000, 0.8); tone(t + 0.09, 0.07, 0.22, 1480); tone(t + 0.17, 0.07, 0.22, 1180); hiss(t + 0.25, 0.2, 0.12, 1500, 0.8); },
    // Ռադիոյի «խոսք», երբ ձայնագրություն չկա
    chatter: t => { hiss(t, 0.08, 0.3, 2200); for (let i = 0; i < 7; i++) { const f = 160 + Math.random() * 120; tone(t + 0.1 + i * 0.085, 0.075, 0.2, f, f * (0.8 + Math.random() * 0.4), "sawtooth"); } hiss(t + 0.72, 0.1, 0.3, 1800); },
  };
  // Ֆայլերը նվագարկվում են WebAudio-ով, որովհետև iPhone-ը թույլ չի տալիս Audio տարրին միանալ առանց հպման
  const load = src => cache[src] ||= fetch(src).then(r => { if (!r.ok) throw new Error(src); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)));
  async function file(src, { gain = 1, loop = false } = {}) {
    if (!ac) return null;
    let buf; try { buf = await load(src); } catch { // index.html-ը ֆայլից բացելիս fetch չկա
      delete cache[src]; if (muted) return null; const a = new Audio(src); a.loop = loop; a.volume = Math.min(1, gain * 0.8); try { await a.play(); } catch { return null; } return { stop: () => a.pause(), dur: a.duration || 0 };
    }
    const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = buf; n.loop = loop; g.gain.value = gain; n.connect(g); g.connect(out); n.start();
    return { stop: () => { try { n.stop(); } catch {} }, dur: buf.duration };
  }
  let turn = 0;
  KL.sound = {
    unlock,
    play(name, delay = 0) {
      const src = KL.MEDIA.SFX[name];
      if (src) return void setTimeout(() => file(src), delay * 1000);
      if (ac && ac.state === "running" && !muted && FX[name]) FX[name](ac.currentTime + delay);
    },
    // Վերադարձնում է խոսքի տևողությունը վայրկյաններով
    async say(f, moment) {
      const src = KL.MEDIA.VOICE[f.id]?.[moment], my = ++turn; voice?.stop(); voice = null;
      if (!src) { if (moment !== "hit") this.play("chatter"); return 0; }
      const v = await file(src, { gain: 1.25 }); if (my !== turn) { v?.stop(); return 0; }
      voice = v; return v?.dur || 0;
    },
    hush() { turn++; voice?.stop(); voice = null; },
    warm(f) { if (ac) for (const src of Object.values(KL.MEDIA.VOICE[f.id] || {})) load(src).catch(() => delete cache[src]); },
    async music(on) {
      if (!KL.MEDIA.MUSIC) return; this.wantMusic = on; if (!on) { music?.stop(); music = null; return; }
      if (!music) { const m = await file(KL.MEDIA.MUSIC, { gain: 0.35, loop: true }); if (this.wantMusic && !music) music = m; else m?.stop(); }
    },
    get muted() { return muted; },
    toggle() {
      muted = !muted; if (out) out.gain.value = muted ? 0 : 0.8;
      try { localStorage.setItem("kladovka.muted", muted ? "1" : "0"); } catch {}
      return muted;
    },
  };
})(globalThis.KL ??= {});
