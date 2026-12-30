// Բեմը՝ նկարում է արենան և հերոսներին, խաղարկում է ռաունդի արդյունքը։
// Մարտի կանոններ այստեղ չկան. play()-ը միայն ցույց է տալիս այն, ինչ հաշվել է engine.js-ը։
(KL => {
  const { POSES, mixPose, sound } = KL, FLOOR = KL.arena.FLOOR + 14, INK = "#0c0810", HOME = 142;
  const T_HIT = 430, T_SPEC = 1000; // հարվածի և կլադովկայի հասնելու պահերը, մվ
  const calm = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const ease = u => (u < 0 ? 0 : u > 1 ? 1 : 1 - (1 - u) ** 3);
  const { sin, cos, PI, abs, max, min, random } = Math;

  class Stage {
    constructor(canvas) {
      this.cv = canvas; this.x = canvas.getContext("2d"); this.t = 0; this.jolt = 0; this.surge = 0; this.flash = 0; this.freeze = 0; this.slow = 0;
      this.f = [null, null]; this.fx = []; this.bits = []; this.calls = []; this.queue = [];
      this.off = document.createElement("canvas"); this.off.width = this.off.height = 720; this.ox = this.off.getContext("2d");
      this.rim = document.createElement("canvas"); this.rim.width = this.rim.height = 720; this.rx = this.rim.getContext("2d");
      new ResizeObserver(() => this.size()).observe(canvas); this.size();
      this.running = false; this.loop = this.loop.bind(this);
    }
    size() {
      const r = this.cv.getBoundingClientRect(); if (!r.width) return;
      const d = min(devicePixelRatio || 1, this.lite ? 1.25 : 2); this.cv.width = r.width * d; this.cv.height = r.height * d;
      const s = max(min(r.height / 540, r.width / 462), r.width / KL.arena.W);
      this.k = s * d; this.vw = r.width / s; this.vh = r.height / s; if (!this.running && this.f[0]) this.render();
    }
    async setup(f1, f2) {
      await Promise.all([KL.loadRig(f1.id), KL.loadRig(f2.id)]);
      this.f = [f1, f2].map((f, i) => ({ data: f, dir: i ? -1 : 1, home: 480 + (i ? HOME : -HOME), dx: 0, keys: [[0, "idle", 0]], base: "idle", pose: POSES.idle, ghost: 0 }));
      this.fx = []; this.bits = []; this.calls = []; this.queue = []; this.jolt = this.surge = this.flash = this.freeze = this.slow = 0;
    }
    start() { if (!this.running) { this.running = true; this.last = 0; requestAnimationFrame(this.loop); } }
    stop() { this.running = false; }
    // Սպասման կեցվածք, այդ թվում բոտի «հուշումը»
    stance(i, name = "idle") {
      const f = this.f[i]; if (!f) return; f.base = { approach: "tense", retreat: "back", charge: "power" }[name] || name;
      f.keys = [[this.t, f.mixName || f.pose, f.dx], [this.t + 260, f.base, { tense: 34, back: -34 }[f.base] || 0]];
    }
    at(ms, fn) { this.queue.push([this.t + ms, fn]); this.queue.sort((a, b) => a[0] - b[0]); }

    /* r = { a1, a2, dmg1, dmg2, heal1, heal2, hp1, hp2, round }, onHit(i, dmg, heal) */
    play(r, onHit) {
      const A = [r.a1, r.a2], dmg = [r.dmg1, r.dmg2], heal = [r.heal1, r.heal2], hp = [r.hp1, r.hp2], end = [0, 0], hitAt = [null, null];
      const kick = r.round % 2 === 0, t0 = this.t;
      for (const i of [0, 1]) {
        const j = 1 - i, f = this.f[i], me = A[i], foe = A[j], K = [[0, f.pose, f.dx]], cut = me === "special" && foe === "strike";
        const reach = foe === "strike" ? HOME - 66 : HOME * 2 - 122;
        if (me === "strike") {
          K.push([200, kick ? "kickup" : "windup", reach * 0.45], [T_HIT - 20, kick ? "kick" : "punch", reach - (kick ? 14 : 0)], [T_HIT + 150, kick ? "kick" : "punch", reach - (kick ? 14 : 0)]);
          if (foe !== "block") K.push([T_HIT + 520, "idle", 0]);
          this.at(150, () => sound.play("whoosh"));
        } else if (me === "special") {
          K.push([220, "cast", -16], [cut ? T_HIT : T_SPEC - 180, "cast", -20]);
          this.at(120, () => sound.play("charge"));
          if (cut) K.push([T_HIT + 420, "hit", -30]); else K.push([T_SPEC - 90, "release", 26], [T_SPEC + 300, "release", 26], [T_SPEC + 640, "idle", 0]);
          this.at(60, () => { if (!cut) this.onSpecial?.(i); });
          if (!cut || dmg[j]) this.at(cut ? T_HIT + 140 : T_SPEC - 330, () => this.fx.push({ kind: f.data.move.kind, t: this.t, dur: 330, from: i, weak: cut }));
        } else {
          K.push([190, "block", 6], [(foe === "special" ? T_SPEC : T_HIT) + 90, "block", 0]);
          if (foe === "strike") K.push([T_HIT + 220, "shove", 30], [T_HIT + 420, "shove", 24], [T_HIT + 700, "idle", 0]);
          else if (foe === "block") K.push([T_HIT + 350, "block", 0], [T_HIT + 600, "idle", 0]);
        }
        // Երբ է վնասը հասնում այս հերոսին
        const at = foe === "special" ? (me === "strike" ? T_HIT + 470 : T_SPEC) : foe === "block" ? T_HIT + 240 : T_HIT;
        if (dmg[i] || heal[i]) hitAt[i] = at;
        if (dmg[i] > 0) {
          const chip = me === "block" && foe === "strike", dead = hp[i] <= 0;
          if (!chip || dead) {
            while (K.length > 1 && K[K.length - 1][0] > at) K.pop();
            const x = K[K.length - 1][2]; K.push([at, K[K.length - 1][1], x]);
            if (dead) K.push([at + 90, "hit", x - 50], [at + 620, "ko", -58], [at + 1700, "ko", -58]);
            else K.push([at + 80, "hit", x - 40], [at + 300, "hit", min(x - 50, -10)], [at + 620, "idle", 0]);
          }
        }
        f.keys = K.map(([t, p, d]) => [t0 + t, p, d]); end[i] = K[K.length - 1][0];
      }
      const mid = 480 + (A[0] === "strike" && A[1] !== "strike" ? HOME - 40 : A[1] === "strike" && A[0] !== "strike" ? 40 - HOME : 0);
      for (const i of [0, 1]) if (hitAt[i] != null) this.at(hitAt[i], () => {
        const foe = A[1 - i], big = foe === "special" && !(A[i] === "strike"), dead = hp[i] <= 0, x = this.f[i].home + this.f[i].dx * this.f[i].dir;
        onHit?.(i, dmg[i], heal[i]);
        if (!dmg[i]) return;
        const chip = A[i] === "block" && foe === "strike";
        this.impact(x, FLOOR - 190, big || dead ? 1 : chip ? 0.25 : 0.55, this.f[1 - i].data.color);
        sound.play(big ? "special" : chip ? "block" : foe === "block" ? "punch" : kick ? "kick" : "punch");
        if (big) { const k = this.f[1 - i].data.move.kind; if (k === "bolt" || k === "pad") sound.play("zap"); if (k === "shaker") sound.play("glass"); if (k === "dog") sound.play("bark"); this.f[i].ghost = 1; }
        this.num(x, "−" + dmg[i], "#fff3dc");
        if (!dead && dmg[i] >= 14) this.at(330, () => { sound.say(this.f[i].data, "hit"); this.calls.push({ speech: 1, text: this.f[i].data.lines.hit, i, life: 900, t: this.t }); });
        if (dead) { sound.play("ko", 0.15); this.slow = calm ? 0 : 700; this.call("ԿՆՈԿԱՈՒՏ", 480, 130, 84, "#e0213f", 1500); }
        else if (big) this.call("ԿԼԱԴՈՎԿԱ՜", 480, 125, 66, "#e0213f", 950);
        else if (!chip && !(A[0] === "strike" && A[1] === "strike" && i)) this.call(foe === "block" ? "ԿԱ՜Ց" : kick ? "ԴՐԸ՜ՄՓ" : "ԲԱ՜Մ", (x + mid) / 2, 140, 60, "#f2b632", 700);
        else if (chip) this.call("ԹԽԿ", x, 165, 40, "#27d3e6", 420);
      });
      for (const i of [0, 1]) if (heal[i]) this.at((hitAt[i] ?? T_SPEC) + 260, () => this.num(this.f[i].home, "+" + heal[i], "#8ff0a4"));
      if (A[0] === "block" && A[1] === "block") this.at(T_HIT, () => { sound.play("block"); this.call("Հը՞", 480, 150, 54, "#27d3e6", 700); });
      const ko = hp[0] <= 0 || hp[1] <= 0, dur = max(...end) + 120 + (ko ? 500 : 0);
      // Եթե էջը թաքնված է, կադրեր չկան, ուստի պահեստային ժամաչափ է պետք, որ առցանց մարտը չկանգնի
      return new Promise(done => { let ok = 0; const fin = () => { if (!ok) { ok = 1; done(); } }; this.at(dur, fin); setTimeout(fin, dur + 1900); });
    }
    pose(i, name, dx = 0) { const f = this.f[i]; if (f) { f.base = name; f.keys = [[this.t, f.pose, f.dx], [this.t + 300, name, dx]]; } }

    call(text, x, y, size, color, life) { this.calls.push({ text, x, y, size, color, life, t: this.t, rot: (random() - 0.5) * 0.16 - 0.06, seed: random() * 9 }); }
    num(x, text, color) { this.calls.push({ num: 1, text, x: x + (random() - 0.5) * 30, y: 210, size: 46, color, life: 800, t: this.t }); }
    impact(x, y, p, color) {
      this.jolt = max(this.jolt, p * (calm ? 0.2 : 1)); this.freeze = calm ? 0 : 40 + p * 90; if (p > 0.9) this.flash = calm ? 0.2 : 0.75;
      const cols = ["#fff3dc", "#f2b632", color];
      for (let i = 0; i < 8 + p * 26; i++) { const a = random() * 2 * PI, v = 140 + random() * 520 * p + 60; this.bits.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - 160, s: 3 + random() * 9 * (0.5 + p), c: cols[i % 3], a: 1, r: random() * 6 }); }
      this.fx.push({ kind: "burst", t: this.t, dur: 170, x, y, p });
    }

    loop(now) {
      if (!this.running) return;
      const gap = now - (this.last || now), raw = min(gap, 50); this.last = now; this.pace(gap);
      this.step(raw); this.render(); requestAnimationFrame(this.loop);
    }
    // Եթե սարքը չի հասցնում, նվազեցնում ենք որակը, որ շարժումը սահուն մնա
    pace(gap) {
      if (gap <= 0 || gap > 250) return; this.avg = (this.avg || 16) * 0.96 + gap * 0.04; this.seen = (this.seen || 0) + 1;
      if (!this.lite && this.seen > 90 && this.avg > 25) { this.lite = true; this.size(); }
    }
    step(dt) {
      this.clock = (this.clock || 0) + dt / 1000;
      this.jolt = max(0, this.jolt - dt / 420); this.flash = max(0, this.flash - dt / 160); this.surge = max(0, this.surge - dt);
      if (this.freeze > 0) { this.freeze -= dt; return; }
      if (this.slow > 0) { this.slow -= dt; dt *= 0.35; }
      this.t += dt;
      while (this.queue.length && this.queue[0][0] <= this.t) this.queue.shift()[1]();
      for (const f of this.f) if (f) {
        const K = f.keys; let i = 0; while (i < K.length - 1 && K[i + 1][0] <= this.t) i++;
        const P = p => (typeof p === "string" ? POSES[p] : p), a = K[i], b = K[i + 1];
        if (b) { const u = ease((this.t - a[0]) / max(1, b[0] - a[0])); f.pose = mixPose(P(a[1]), P(b[1]), u); f.dx = a[2] + (b[2] - a[2]) * u; } else { f.pose = P(a[1]); f.dx = a[2]; f.rest = a[1]; }
        f.ghost = max(0, f.ghost - dt / 500);
      }
      const s = dt / 1000; for (const b of this.bits) { b.vy += 1100 * s; b.x += b.vx * s; b.y += b.vy * s; if (b.y > FLOOR + 10) { b.y = FLOOR + 10; b.vy *= -0.35; b.vx *= 0.6; } b.a -= s * 1.3; b.r += s * 6; }
      this.bits = this.bits.filter(b => b.a > 0); this.fx = this.fx.filter(e => this.t - e.t < e.dur + (e.kind === "burst" ? 0 : 500)); this.calls = this.calls.filter(c => this.t - c.t < c.life);
    }

    render() {
      const x = this.x; if (!this.k) return;
      x.setTransform(this.k, 0, 0, this.k, 0, 0);
      const j = calm ? 0 : this.jolt * 13; x.translate(this.vw / 2 - 480 + (random() - 0.5) * j, this.vh - 540 + (random() - 0.5) * j);
      KL.arena.draw(x, this.clock || 0, this.jolt, this.surge > 0);
      const order = this.f[0]?.dx > this.f[1]?.dx ? [1, 0] : [0, 1]; // հարձակվողը՝ առջևում
      for (const i of order) if (this.f[i]) this.fighter(this.f[i], i);
      for (const e of this.fx) this.effect(e);
      for (const b of this.bits) { x.save(); x.globalAlpha = min(1, b.a * 1.6); x.translate(b.x, b.y); x.rotate(b.r); x.fillStyle = b.c; x.strokeStyle = INK; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-b.s, -b.s * 0.5); x.lineTo(b.s, -b.s * 0.7); x.lineTo(b.s * 0.3, b.s); x.closePath(); x.fill(); x.stroke(); x.restore(); }
      // Մթնեցված եզրեր
      const L = 480 - this.vw / 2, T = 540 - this.vh, g = x.createRadialGradient(480, 300, 180, 480, 300, max(this.vw, this.vh) * 0.72); g.addColorStop(0, "rgba(8,3,14,0)"); g.addColorStop(1, "rgba(8,3,14,.78)"); x.fillStyle = g; x.fillRect(L - 20, T - 20, this.vw + 40, this.vh + 40);
      for (const c of this.calls) this.callout(c);
      if (this.flash > 0) { x.fillStyle = `rgba(255,240,215,${this.flash * 0.7})`; x.fillRect(L - 20, T - 20, this.vw + 40, this.vh + 40); }
    }

    fighter(f, i) {
      const { x, ox, rx, off, rim } = this, px = f.home + f.dx * f.dir, Z = 1.6;
      const br = f.rest === f.base || f.pose === POSES[f.base] ? sin((this.clock || 0) * 3.1 + i * 2) : 0;
      const p = br && f.base !== "ko" ? { ...f.pose, lean: f.pose.lean + br * 1.1, nl: f.pose.nl + br * 4, fl: f.pose.fl - br * 4, tf: f.pose.tf + br * 1.2, sf: f.pose.sf - br * 1.2 } : f.pose;
      x.save(); x.fillStyle = "rgba(6,2,10,.5)"; x.beginPath(); x.ellipse(px - (p.rot ? f.dir * 60 * abs(sin(p.rot * PI / 180)) : 0), FLOOR + 3, 74 + abs(p.rot || 0) * 0.8, 12, 0, 0, 7); x.fill(); x.restore();
      ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, 720, 720); ox.setTransform(Z, 0, 0, Z, 330, 640); KL.drawRig(ox, f.data.id, p);
      // Եզրային լույս՝ կապույտ ձախից, կարմիր աջից
      rx.setTransform(1, 0, 0, 1, 0, 0);
      const side = (col, d) => { rx.globalCompositeOperation = "copy"; rx.drawImage(off, 0, 0); rx.globalCompositeOperation = "destination-out"; rx.drawImage(off, d, 2); rx.globalCompositeOperation = "source-in"; rx.fillStyle = col; rx.fillRect(0, 0, 720, 720); ox.save(); ox.setTransform(1, 0, 0, 1, 0, 0); ox.drawImage(rim, 0, 0); ox.restore(); };
      if (!this.lite) { side(f.dir > 0 ? "#2fd9ee" : "#ff3a5f", 4); side(f.dir > 0 ? "#ff3a5f" : "#2fd9ee", -3); }
      if (f.ghost) { ox.save(); ox.setTransform(1, 0, 0, 1, 0, 0); ox.globalCompositeOperation = "source-atop"; ox.globalAlpha = f.ghost * 0.8; ox.fillStyle = "#fff"; ox.fillRect(0, 0, 720, 720); ox.restore(); }
      x.save(); x.translate(px, FLOOR); x.scale(f.dir / Z, 1 / Z);
      if (p.glow > 0.05) { x.save(); x.globalCompositeOperation = "lighter"; const r = 200 * Z * (0.9 + 0.08 * sin((this.clock || 0) * 22)), g = x.createRadialGradient(0, -170 * Z, 10, 0, -170 * Z, r); g.addColorStop(0, f.data.color); g.addColorStop(1, "rgba(0,0,0,0)"); x.globalAlpha = 0.5 * p.glow; x.fillStyle = g; x.fillRect(-r, -170 * Z - r, r * 2, r * 2); x.restore(); }
      x.drawImage(off, -330, -640); x.restore();
    }

    callout(c) {
      const x = this.x, u = (this.t - c.t) / c.life, half = this.vw / 2 - 10;
      x.save(); x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
      if (c.num) { x.globalAlpha = min(1, (1 - u) * 3); x.translate(c.x, c.y - ease(u) * 70); x.font = `900 ${c.size}px KLDisplay, sans-serif`; x.strokeStyle = INK; x.lineWidth = 11; x.strokeText(c.text, 0, 0); x.fillStyle = c.color; x.fillText(c.text, 0, 0); x.restore(); return; }
      if (c.speech) { const f = this.f[c.i]; x.font = "800 24px KLText, sans-serif"; const w = x.measureText(c.text).width + 34, X = max(480 - half + w / 2, min(480 + half - w / 2, f.home + f.dx * f.dir - f.dir * 26)), Y = FLOOR - 338; x.globalAlpha = min(1, (1 - u) * 5); x.translate(X, Y); x.beginPath(); x.moveTo(-w / 2, -21); x.lineTo(w / 2, -24); x.lineTo(w / 2 - 4, 20); x.lineTo(12, 21); x.lineTo(4, 40); x.lineTo(-10, 21); x.lineTo(-w / 2 + 5, 19); x.closePath(); x.fillStyle = "#fff8e8"; x.fill(); x.strokeStyle = INK; x.lineWidth = 5; x.stroke(); x.fillStyle = INK; x.fillText(c.text, 0, 0); x.restore(); return; }
      x.font = `900 ${c.size}px KLDisplay, sans-serif`; let w = x.measureText(c.text).width / 2 + c.size * 0.75, k = 1;
      if (w > half) k = half / w;
      const pop = u < 0.12 ? 1.25 - u * 2.1 : 1; x.globalAlpha = min(1, (1 - u) * 5);
      const wx = w * k * 1.1; x.translate(max(480 - half + wx, min(480 + half - wx, c.x)), c.y); x.rotate(c.rot); x.scale(k * pop, k * pop);
      const star = (ex, ey, col, lw) => { x.beginPath(); for (let i = 0; i < 30; i++) { const a = i / 30 * 2 * PI, r = i % 2 ? 0.78 : 1 + 0.17 * sin(i * 5.3 + c.seed); x.lineTo(cos(a) * ex * r, sin(a) * ey * r); } x.closePath(); x.fillStyle = col; x.fill(); if (lw) { x.strokeStyle = INK; x.lineWidth = lw; x.stroke(); } };
      star(w * 1.12, c.size * 1.15, "#fff3dc", 7); star(w * 0.98, c.size * 0.92, c.color, 4);
      x.transform(1, 0, -0.16, 1, 0, 0); x.strokeStyle = INK; x.lineWidth = c.size * 0.2; x.strokeText(c.text, 3, 5); x.fillStyle = c.color === "#e0213f" ? "#fff3dc" : "#fffdf5"; x.fillText(c.text, 0, 0); x.restore();
    }

    effect(e) {
      const x = this.x, u = (this.t - e.t) / e.dur, INKW = 5; x.save(); x.lineJoin = "round"; x.strokeStyle = INK; x.lineWidth = INKW;
      if (e.kind === "burst") { x.translate(e.x, e.y); const r = 30 + 110 * e.p * ease(u); x.globalAlpha = 1 - u; x.fillStyle = "#fff3dc"; x.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, q = i % 2 ? r * 0.35 : r * (0.8 + 0.3 * sin(i * 7)); x.lineTo(cos(a) * q, sin(a) * q); } x.closePath(); x.fill(); x.stroke(); x.restore(); return; }
      const A = this.f[e.from], B = this.f[1 - e.from], d = A.dir, x0 = A.home + 60 * d, x1 = B.home, y = FLOOR - 175, v = min(u, 1), after = max(0, u - 1); x.globalAlpha = max(0, 1 - max(0, after - 0.6) * 1.2) * (e.weak ? 0.75 : 1);
      const px = x0 + (x1 - x0) * v, arc = y - sin(v * PI) * 110;
      const jag = (n, amp, col, w) => { x.beginPath(); x.moveTo(x0, y - 20); for (let i = 1; i < n; i++) x.lineTo(x0 + (x1 - x0) * v * i / n, y + (random() - 0.5) * amp); x.lineTo(px, y); x.strokeStyle = col; x.lineWidth = w; x.stroke(); };
      switch (e.kind) {
        case "bolt": if (after < 0.7) { if (!calm) this.surge = 200; x.lineCap = "round"; for (let i = 0; i < 2; i++) { jag(9, 90, INK, 15); jag(9, 90, "#27d3e6", 9); jag(9, 60, "#f4ffff", 4); } } break;
        // Խոսքի ամպիկ, որ ընկնում է գլխին
        case "bubble": { const k = after ? 1 : v * v, w = 226; x.translate(x1, FLOOR - 236 - (1 - k) * 400); x.rotate((1 - k) * 0.3 * d + (after ? sin(after * 22) * 0.06 * max(0, 1 - after * 2) : 0));
          x.beginPath(); x.moveTo(-w / 2, -60); x.quadraticCurveTo(0, -84, w / 2, -58); x.quadraticCurveTo(w / 2 + 22, 0, w / 2 - 6, 52); x.lineTo(24, 58); x.lineTo(-6 * d, 104); x.lineTo(-22, 58); x.lineTo(-w / 2 + 4, 54); x.quadraticCurveTo(-w / 2 - 22, 0, -w / 2, -60); x.closePath(); x.fillStyle = "#fff8e8"; x.fill(); x.lineWidth = 8; x.stroke();
          x.fillStyle = INK; x.textAlign = "center"; x.font = "900 37px KLDisplay, sans-serif"; x.fillText("ՆԱ ԷԼ ԷՐ", 0, -12); x.fillText("ԱՅԴՊԵՍ ԱՍՈՒՄ", 0, 30, 200); break; }
        // Խաղային վահանակ և պիքսելների պայթյուն
        case "pad": if (v < 1) { x.translate(px, arc); x.rotate(v * 8 * d); x.beginPath(); x.moveTo(-34, -24); x.lineTo(34, -24); x.quadraticCurveTo(60, -20, 56, 26); x.quadraticCurveTo(46, 44, 26, 14); x.lineTo(-26, 14); x.quadraticCurveTo(-46, 44, -56, 26); x.quadraticCurveTo(-60, -20, -34, -24); x.closePath(); x.fillStyle = "#6b45b8"; x.fill(); x.stroke(); x.fillStyle = INK; x.fillRect(-40, -8, 20, 6); x.fillRect(-33, -15, 6, 20); for (const [a, b, c] of [[24, -12, "#f2b632"], [36, -4, "#e0213f"], [24, 4, "#27d3e6"]]) { x.beginPath(); x.arc(a, b, 5, 0, 7); x.fillStyle = c; x.fill(); } }
          else { const c = ["#9b6bd6", "#27d3e6", "#f2b632", "#e0213f"], r = 40 + 120 * ease(after * 2.4); for (let i = 0; i < 22; i++) { const a = i * 2.4, q = r * (0.35 + (i * 29 % 65) / 100), z = 24 - after * 14; if (z > 2) box(x, x1 + Math.round(cos(a) * q / 12) * 12, y + Math.round(sin(a) * q / 12) * 12, z, z, c[i % 4], 4); } } break;
        // Ռեակտիվ ինքնաթիռ
        case "jet": { const jx = 480 - d * 620 + d * 1240 * min(u / 1.7, 1), jy = 150 + sin(u * 2) * 10; x.save(); x.translate(jx, jy); x.scale(d, 1);
            x.globalAlpha *= 0.9; x.fillStyle = "#ffcf6b"; x.beginPath(); x.moveTo(-104, -9); x.lineTo(-190 - random() * 50, 0); x.lineTo(-104, 9); x.fill();
            const poly = (c, ...q) => { x.beginPath(); for (let i = 0; i < q.length; i += 2) x.lineTo(q[i], q[i + 1]); x.closePath(); x.fillStyle = c; x.fill(); x.stroke(); };
            poly("#5d6b7c", -92, -10, -118, -58, -84, -58, -44, -12); poly("#8797a8", -108, -14, 30, -20, 78, -10, 132, 4, 70, 14, -108, 13); poly("#5d6b7c", -30, 4, -92, 40, -56, 42, 42, 8); poly("#27d3e6", 22, -19, 44, -32, 76, -11); x.restore();
            if (u > 0.55 && v < 1) { const k = (u - 0.55) / 0.45; x.translate(x1 - 120 * d * (1 - k), 170 + (y - 170) * k); x.rotate(d > 0 ? 0.9 : 2.24); x.fillStyle = "#e0213f"; x.beginPath(); x.moveTo(26, 0); x.lineTo(8, -10); x.lineTo(-26, -10); x.lineTo(-26, 10); x.lineTo(8, 10); x.closePath(); x.fill(); x.stroke(); }
            if (after) { x.globalAlpha = max(0, 1 - after); splat(x, x1, y + 30, after, "#f2782b", 11); } break; }
        case "shaker": if (v < 1) { x.translate(px, arc); x.rotate(v * 10 * d); x.fillStyle = "#c3ced8"; x.beginPath(); x.moveTo(-22, -20); x.lineTo(22, -20); x.lineTo(17, 44); x.lineTo(-17, 44); x.closePath(); x.fill(); x.stroke(); x.fillStyle = "#e9f1f6"; x.beginPath(); x.moveTo(-22, -20); x.lineTo(-12, -46); x.lineTo(12, -46); x.lineTo(22, -20); x.closePath(); x.fill(); x.stroke(); box(x, -8, -60, 16, 14, "#c3ced8", 4); x.fillStyle = "#fff"; x.fillRect(-13, -12, 6, 44); }
          else { splat(x, x1, y, after, "#27d3e6", 12); x.fillStyle = "#a8d84e"; x.beginPath(); x.arc(0, 0, 22, 0, 7); x.fill(); x.stroke(); x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 3; i++) { const a = i * PI / 3; x.moveTo(cos(a) * 20, sin(a) * 20); x.lineTo(-cos(a) * 20, -sin(a) * 20); } x.stroke(); } break;
        case "ball": { const q = after ? 1 : v * v, bx = after ? x1 - d * after * 190 : x0 + (x1 - x0) * q, by = after ? y - sin(min(1, after) * PI) * 130 + after * 150 : FLOOR - 30 + (y - 10 - FLOOR + 30) * q;
          if (!after) { x.strokeStyle = "#fff3dc"; x.lineWidth = 7; x.beginPath(); for (const o of [-16, 0, 16]) { x.moveTo(bx - 34 * d, by + o); x.lineTo(bx - (90 + 40 * v) * d, by + o * 1.6 + 14); } x.stroke(); x.strokeStyle = INK; x.lineWidth = 5; }
          x.translate(bx, by); x.rotate(u * 12 * d); x.beginPath(); x.arc(0, 0, 29, 0, 7); x.fillStyle = "#fff8ee"; x.fill(); x.stroke(); x.fillStyle = INK; const pent = (r, ox, oy) => { x.beginPath(); for (let i = 0; i < 5; i++) x.lineTo(ox + cos(i * 1.2566) * r, oy + sin(i * 1.2566) * r); x.fill(); }; pent(10, 0, 0); x.lineWidth = 3; for (let i = 0; i < 5; i++) { const a = i * 1.2566; x.beginPath(); x.moveTo(cos(a) * 9, sin(a) * 9); x.lineTo(cos(a) * 20, sin(a) * 20); x.stroke(); pent(6, cos(a) * 24, sin(a) * 24); } break; }
        // Շունը
        case "dog": { const q = after ? 1 : v, r = u * 13, up = after ? 0 : abs(sin(v * PI * 1.5)) * 44; x.translate(x0 - 30 * d + (x1 - x0 - 34 * d) * q, FLOOR - 78 - up - (q > 0.7 ? (min(q, 1) - 0.7) * 130 : 0)); x.scale(d * 1.15, 1.15); x.rotate(q > 0.7 ? -0.28 : sin(r) * 0.07); x.lineCap = "round";
          const leg = (a, s, c) => { x.beginPath(); x.moveTo(a, 18); const k = after ? 14 * s : sin(r + a) * 28; x.lineTo(a + k * 0.6, 42); x.lineTo(a + k, 62); x.strokeStyle = INK; x.lineWidth = 21; x.stroke(); x.strokeStyle = c; x.lineWidth = 12; x.stroke(); };
          leg(-44, -1, "#8a4d22"); leg(36, 1, "#8a4d22"); x.strokeStyle = INK; x.lineWidth = 15; x.beginPath(); x.moveTo(-58, -8); x.quadraticCurveTo(-84, -20, -80 + sin(r * 2) * 6, -44); x.stroke();
          x.lineWidth = 5; x.fillStyle = "#2b2430"; x.beginPath(); x.moveTo(-64, 0); x.quadraticCurveTo(-56, -30, 0, -26); x.quadraticCurveTo(44, -34, 56, -6); x.quadraticCurveTo(54, 30, 20, 30); x.quadraticCurveTo(-20, 22, -44, 28); x.quadraticCurveTo(-66, 26, -64, 0); x.fill(); x.stroke();
          x.fillStyle = "#b0662c"; x.beginPath(); x.ellipse(42, 16, 12, 9, 0.4, 0, 7); x.fill(); leg(-32, 1, "#b0662c"); leg(48, -1, "#b0662c"); x.strokeStyle = INK; x.lineWidth = 5;
          x.fillStyle = "#2b2430"; x.beginPath(); x.arc(70, -34, 27, 0, 7); x.fill(); x.stroke(); x.fillStyle = "#b0662c"; x.beginPath(); x.moveTo(78, -44); x.lineTo(116, -38); x.lineTo(118, -26); x.lineTo(84, -22); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.moveTo(80, -20); x.lineTo(108, -10); x.lineTo(76, -8); x.closePath(); x.fill(); x.stroke(); x.fillStyle = "#fff"; for (const k of [88, 98, 107]) { x.beginPath(); x.moveTo(k, -25); x.lineTo(k + 7, -26); x.lineTo(k + 4, -16); x.fill(); }
          x.fillStyle = INK; x.beginPath(); x.arc(116, -36, 6, 0, 7); x.fill(); x.fillStyle = "#17121d"; x.beginPath(); x.moveTo(50, -56); x.quadraticCurveTo(34, -46, 42, -20); x.quadraticCurveTo(58, -26, 64, -52); x.closePath(); x.fill(); x.stroke(); x.fillStyle = "#ffd84a"; x.beginPath(); x.arc(80, -46, 4.5, 0, 7); x.fill(); x.strokeStyle = "#e0213f"; x.lineWidth = 9; x.beginPath(); x.moveTo(44, -14); x.quadraticCurveTo(56, 0, 72, -6); x.stroke(); break; }
        // Անիմեի էներգիայի ալիք
        case "wave": { const k = after ? max(0, 1 - after * 1.6) : 1, h = (46 + sin(u * 40) * 7) * k; if (h < 2) break; const e1 = x0 + (x1 + 40 * d - x0) * v; x.lineCap = "round";
          for (const [w, c] of [[h * 2 + 12, INK], [h * 2, "#f2782b"], [h * 1.3, "#ffc23d"], [h * 0.6, "#fffbe6"]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(x0 + 34 * d, y); x.lineTo(e1, y); x.stroke(); }
          x.strokeStyle = "#fff3dc"; x.lineWidth = 4; x.beginPath(); for (let i = 0; i < 7; i++) { const o = (i - 3) * 30, s0 = x0 + ((i * 97 + u * 900) % 260) * d; x.moveTo(s0, y + o); x.lineTo(s0 + 60 * d, y + o); } x.stroke(); break; }
      }
      x.restore();
    }
  }
  function box(x, a, b, w, h, fill, lw = 5) { x.fillStyle = fill; x.fillRect(a, b, w, h); x.strokeStyle = INK; x.lineWidth = lw; x.strokeRect(a, b, w, h); }
  function splat(x, cx, cy, u, col, n) {
    x.translate(cx, cy); x.beginPath(); const r = 50 + 60 * ease(u * 3);
    for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * 2 * PI, q = i % 2 ? r * 0.5 : r * (0.9 + 0.35 * sin(i * 3.7)); x.lineTo(cos(a) * q, sin(a) * q + (i % 2 ? 0 : max(0, sin(a)) * u * 60)); } x.closePath(); x.fillStyle = col; x.fill(); x.stroke();
    x.fillStyle = "rgba(255,255,255,.45)"; x.beginPath(); x.ellipse(-r * 0.2, -r * 0.2, r * 0.16, r * 0.09, -0.6, 0, 7); x.fill();
  }
  KL.Stage = Stage;
})(globalThis.KL ??= {});
