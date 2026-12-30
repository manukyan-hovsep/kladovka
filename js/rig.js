// Հերոսի «տիկնիկը»՝ նկարից կտրված մասեր, որոնք պտտվում են հոդերի շուրջ։
// Անկյունները աստիճաններով են. 0 = ներքև, 90 = առաջ (դեպի հակառակորդը), 180 = վերև։
(KL => {
  const R = Math.PI / 180, S = 0.46;
  const POSES = {
    idle:    { lean: 5, head: -2, nu: 18, nl: 118, fu: 42, fl: 128, tn: -14, sn: -30, tf: 24, sf: -4 },
    tense:   { lean: 14, head: -8, nu: 5, nl: 125, fu: 55, fl: 120, tn: -26, sn: -44, tf: 36, sf: -2 },
    back:    { lean: -7, head: 4, nu: 50, nl: 158, fu: 62, fl: 166, tn: -4, sn: -20, tf: 14, sf: -8 },
    power:   { lean: 2, head: 6, nu: -28, nl: 12, fu: 28, fl: -6, tn: -24, sn: -26, tf: 24, sf: 16, glow: 1 },
    windup:  { lean: -10, head: 4, nu: 40, nl: 140, fu: -20, fl: 95, tn: -28, sn: -52, tf: 14, sf: -12 },
    punch:   { lean: 19, head: -10, nu: 0, nl: 118, fu: 84, fl: 89, tn: -38, sn: -46, tf: 46, sf: 2 },
    kickup:  { lean: -8, head: 4, nu: 34, nl: 130, fu: 10, fl: 100, tn: -6, sn: -18, tf: 72, sf: -40 },
    kick:    { lean: -24, head: 14, nu: 0, nl: 70, fu: -30, fl: 20, tn: -10, sn: -12, tf: 96, sf: 98 },
    block:   { lean: -5, head: 6, nu: 58, nl: 168, fu: 74, fl: 172, tn: -22, sn: -42, tf: 26, sf: -14 },
    shove:   { lean: 14, head: -4, nu: 70, nl: 108, fu: 78, fl: 100, tn: -30, sn: -42, tf: 36, sf: 0 },
    cast:    { lean: -12, head: -4, nu: 150, nl: 172, fu: 158, fl: 182, tn: -18, sn: -28, tf: 22, sf: 4, glow: 1 },
    release: { lean: 20, head: -10, nu: 72, nl: 84, fu: 86, fl: 90, tn: -36, sn: -44, tf: 44, sf: 4 },
    hit:     { lean: -22, head: -10, nu: -20, nl: 30, fu: 30, fl: 70, tn: 8, sn: -28, tf: 28, sf: 10 },
    ko:      { lean: -8, head: -8, nu: 40, nl: 20, fu: 150, fl: 165, tn: 8, sn: -6, tf: 24, sf: -16, rot: -84, open: 1 },
    win:     { lean: -3, head: 2, nu: -26, nl: 34, fu: 168, fl: 178, tn: -12, sn: -12, tf: 14, sf: 8 },
    siu:     { lean: -6, head: -4, nu: -42, nl: -30, fu: 44, fl: 30, tn: -26, sn: -22, tf: 28, sf: 22 },
  };
  const KEYS = ["lean", "head", "nu", "nl", "fu", "fl", "tn", "sn", "tf", "sf", "rot", "glow"];
  function mix(a, b, u) {
    const p = {}; for (const k of KEYS) p[k] = (a[k] || 0) + ((b[k] || 0) - (a[k] || 0)) * u;
    p.open = u > 0.5 ? b.open : a.open; return p;
  }

  const img = {}, dark = {};
  // Բեռնում է մասերի նկարը և պատրաստում «հեռու» ձեռքի մուգ տարբերակը
  KL.loadRig = id => img[id] ||= new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => {
      const c = document.createElement("canvas"); c.width = i.width; c.height = i.height;
      const x = c.getContext("2d"); x.drawImage(i, 0, 0);
      x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(16,6,34,.26)"; x.fillRect(0, 0, c.width, c.height);
      img[id].el = i; dark[id] = c; ok(i);
    };
    i.onerror = () => { delete img[id]; no(new Error("Նկարը չբեռնվեց՝ " + id)); };
    i.src = KL.art({ id }, "parts");
  });

  function part(x, src, p, px, py, phi, up) { // phi՝ ցանկալի ուղղությունը
    const rest = Math.atan2(p[6], p[7]);
    const rot = up ? phi * R : -(phi * R - rest);
    x.save(); x.translate(px, py); x.rotate(rot); x.drawImage(src, p[0], p[1], p[2], p[3], -p[4], -p[5], p[2], p[3]); x.restore();
    const L = Math.hypot(p[6], p[7]);
    return [px + Math.sin(phi * R) * L, py + Math.cos(phi * R) * L];
  }
  function fist(x, [px, py], phi, skin, far) {
    const [lo, mid, hi] = skin;
    x.save(); x.translate(px, py); x.rotate(-phi * R + Math.PI / 2); x.lineJoin = "round";
    x.beginPath(); x.moveTo(-8, -17); x.lineTo(14, -20); x.quadraticCurveTo(32, -18, 33, -4); x.quadraticCurveTo(35, 14, 24, 20); x.lineTo(-2, 20); x.quadraticCurveTo(-13, 12, -8, -17); x.closePath();
    x.fillStyle = mid; x.fill();
    x.save(); x.clip(); x.fillStyle = lo; x.fillRect(-20, 9, 60, 14); x.fillStyle = far ? "rgba(16,6,34,.3)" : hi; far ? x.fillRect(-20, -24, 60, 50) : x.fillRect(8, -21, 20, 6); x.restore();
    x.strokeStyle = "#0e0a12"; x.lineWidth = 5; x.stroke();
    x.lineWidth = 3; x.beginPath(); for (const y of [-9, 0, 9]) { x.moveTo(16, y); x.lineTo(31, y); } x.moveTo(-2, 4); x.quadraticCurveTo(8, 12, 18, 6); x.stroke();
    x.restore();
  }

  // Նկարում է հերոսին (0,0) կետում կանգնած, դեպի աջ նայող
  function draw(x, id, p, scale = 1) {
    const g = KL.RIGS[id], P = g.parts, src = img[id]?.el; if (!src) return;
    const dk = dark[id], s = S * scale;
    const end = (q, a, o) => { const L = Math.hypot(q[6], q[7]); return [o[0] + Math.sin(a * R) * L, o[1] + Math.cos(a * R) * L]; };
    const foot = (T, Q, B, o, a, b) => end(Q, b, end(T, a, o))[1] + B[3] - B[5];
    const floor = Math.max(foot(P.nT, P.nS, P.nB, g.at.nL, p.tn, p.sn), foot(P.fT, P.fS, P.fB, g.at.fL, p.tf, p.sf));
    x.save(); x.scale(s, s);
    if (p.rot) { x.translate(0, -Math.abs(Math.sin(p.rot * R)) * 62); x.rotate(p.rot * R); }
    x.translate(0, -floor);
    const c = Math.cos(p.lean * R), n = Math.sin(p.lean * R), at = ([a, b]) => [a * c - b * n, a * n + b * c];
    const arm = (o, u, l, far) => {
      const m = far ? dk : src, e = end(P.nU, u, o), w = end(P.nF, l, e);
      const hand = () => p.open ? part(x, m, P.nH, w[0], w[1], l) : fist(x, w, l, g.skin, far);
      part(x, m, P.nU, o[0], o[1], u);
      hand(); part(x, m, P.nF, e[0], e[1], l);
    };
    const leg = (T, Q, B, o, a, b) => {
      const k = end(T, a, o), f = end(Q, b, k);
      part(x, src, T, o[0], o[1], a); part(x, src, Q, k[0], k[1], b);
      part(x, src, B, f[0], f[1], b * (Math.abs(b) > 60 ? 0.8 : 0.35));
    };
    const fo = at(g.at.fA); arm([fo[0] - 14, fo[1]], p.fu, p.fl, true);
    leg(P.fT, P.fS, P.fB, g.at.fL, p.tf, p.sf);
    leg(P.nT, P.nS, P.nB, g.at.nL, p.tn, p.sn);
    part(x, src, P.body, 0, 0, p.lean, 1);
    const nk = at(g.at.neck); part(x, src, P.head, nk[0], nk[1], p.lean * 0.6 + p.head, 1);
    const no = at(g.at.nA); arm([no[0] + 10, no[1]], p.nu, p.nl, false);
    x.restore();
  }
  Object.assign(KL, { POSES, mixPose: mix, drawRig: draw });
})(globalThis.KL ??= {});
