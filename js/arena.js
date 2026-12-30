// Արենան՝ կիսամութ կլադովկա։ Անշարժ մասը մեկ անգամ է նկարվում, շարժվում են լամպը, բանկաները, նեոնը և փոշին։
(KL => {
  const X0 = -270, Y0 = -420, W = 1500, H = 960, FLOOR = 446, INK = "#0c0810", Q = 1.4;
  let base, seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function box(x, a, b, w, h, fill, lw = 5) { x.fillStyle = fill; x.fillRect(a, b, w, h); x.strokeStyle = INK; x.lineWidth = lw; x.strokeRect(a, b, w, h); }
  function hatch(x, a, b, w, h, n, col = "rgba(8,4,14,.5)") { // կոմիքսի ստվերագծեր
    x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.strokeStyle = col; x.lineWidth = 2.5; x.beginPath();
    for (let i = 0; i < n; i++) { const p = a + w * (0.45 + 0.6 * i / n); x.moveTo(p, b + h); x.lineTo(p + h * 0.35, b); } x.stroke(); x.restore();
  }
  function ell(x, a, b, r, s, fill, lw = 5) { x.beginPath(); x.ellipse(a, b, r, s, 0, 0, 7); x.fillStyle = fill; x.fill(); if (lw) { x.strokeStyle = INK; x.lineWidth = lw; x.stroke(); } }

  function paint() {
    const c = document.createElement("canvas"); c.width = W * Q; c.height = H * Q;
    const x = c.getContext("2d"); x.scale(Q, Q); x.translate(-X0, -Y0); x.lineJoin = "round";
    let g = x.createLinearGradient(X0, 0, X0 + W, 0);
    g.addColorStop(0, "#123a47"); g.addColorStop(0.36, "#2c2539"); g.addColorStop(0.64, "#352236"); g.addColorStop(1, "#5a1a2c");
    x.fillStyle = g; x.fillRect(X0, Y0, W, H);
    // Աղյուսներ
    x.strokeStyle = "rgba(8,4,14,.42)"; x.lineWidth = 2.5;
    for (let r = 0, y = Y0; y < FLOOR; y += 30, r++) for (let i = X0 - (r % 2) * 36; i < X0 + W; i += 72) {
      const t = rnd(); if (t < 0.5) { x.fillStyle = t < 0.2 ? "rgba(255,220,190,.05)" : "rgba(0,0,0,.13)"; x.fillRect(i, y, 72, 30); }
      if (t > 0.12) x.strokeRect(i, y, 72, 30);
    }
    // Հատակ
    g = x.createLinearGradient(0, FLOOR - 30, 0, 560); g.addColorStop(0, "#1f1a26"); g.addColorStop(1, "#3a2f3a");
    x.fillStyle = g; x.fillRect(X0, FLOOR - 34, W, 300);
    x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); x.moveTo(X0, FLOOR - 34); x.lineTo(X0 + W, FLOOR - 34); x.stroke();
    x.lineWidth = 2.5; x.beginPath(); for (let i = -12; i <= 12; i++) { x.moveTo(480 + i * 70, FLOOR - 34); x.lineTo(480 + i * 170, 700); } for (const y of [430, 462, 510, 580]) { x.moveTo(X0, y); x.lineTo(X0 + W, y); } x.strokeStyle = "rgba(8,4,14,.4)"; x.stroke();
    // Խողովակներ
    for (const [y, h, col] of [[-30, 20, "#3d4a55"], [2, 12, "#6b3a35"]]) { box(x, X0 - 9, y, W + 18, h, col, 5); x.fillStyle = "rgba(255,255,255,.14)"; x.fillRect(X0, y + 3, W, 3); for (let i = X0 + 90; i < X0 + W; i += 260) box(x, i, y - 4, 22, h + 8, col, 4); }
    // Ավտոտնակի դարպաս մեջտեղում
    box(x, 330, 150, 300, 262, "#2a2433", 7);
    for (let y = 158; y < 405; y += 25) { box(x, 338, y, 284, 22, y % 50 ? "#4a4258" : "#433b50", 3); }
    hatch(x, 338, 158, 284, 250, 9); box(x, 455, 380, 50, 14, "#a88a4a", 4);
    // Ձախ դարակաշար
    box(x, 28, 96, 262, 322, "#17121d", 6);
    for (let i = 0; i < 4; i++) box(x, 20, 172 + i * 78, 278, 13, "#7d5836", 5);
    box(x, 20, 88, 14, 330, "#5f4129", 5); box(x, 284, 88, 14, 330, "#5f4129", 5);
    box(x, 44, 288, 84, 52, "#a9824f"); hatch(x, 44, 288, 84, 52, 6); x.fillStyle = "#c9a15f"; x.fillRect(76, 290, 14, 48);
    box(x, 205, 294, 70, 46, "#8f6b3f"); hatch(x, 205, 294, 70, 46, 5);
    box(x, 48, 370, 66, 38, "#b23a3a"); box(x, 74, 360, 16, 12, "#5a2020", 4); ell(x, 165, 386, 26, 22, "#94784a"); ell(x, 215, 390, 22, 18, "#7e6740");
    box(x, 48, 126, 30, 46, "#5f7f8a"); box(x, 84, 116, 24, 56, "#a23b48"); box(x, 112, 132, 34, 40, "#c7a04c"); box(x, 212, 122, 60, 50, "#3f5b66"); hatch(x, 212, 122, 60, 50, 5);
    // Հեռու ձախ՝ սառնարան
    box(x, -160, 150, 130, 264, "#2f6a78", 7); box(x, -160, 150, 130, 80, "#357686", 6); box(x, -52, 176, 9, 36, "#cfd6d2", 4); box(x, -52, 250, 9, 60, "#cfd6d2", 4); hatch(x, -160, 236, 130, 176, 8);
    // Աջ՝ գործիքների տախտակ, անվադողեր, տակառ
    box(x, 672, 104, 210, 132, "#6d4b33", 6); hatch(x, 672, 104, 210, 132, 7);
    x.strokeStyle = INK; x.lineCap = "round"; const tool = (pts, w, col) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.strokeStyle = INK; x.lineWidth = w + 7; x.stroke(); x.strokeStyle = col; x.lineWidth = w; x.stroke(); };
    tool([[700, 130], [700, 210]], 7, "#b98a4d"); tool([[686, 130], [716, 130]], 13, "#8f9aa5");
    tool([[748, 126], [748, 206]], 9, "#9aa7b3"); tool([[738, 122], [758, 122]], 10, "#9aa7b3");
    tool([[790, 130], [850, 200]], 8, "#d0433f"); tool([[850, 128], [796, 204]], 8, "#d0433f");
    x.lineCap = "butt";
    for (let i = 0; i < 4; i++) { ell(x, 735 + (i % 2) * 6, 398 - i * 36, 62, 23, "#25212c", 6); ell(x, 735 + (i % 2) * 6, 393 - i * 36, 32, 10, i === 3 ? "#0c0810" : "#38323f", 4); }
    box(x, 822, 296, 86, 118, "#a5323f", 6); ell(x, 865, 297, 43, 12, "#c94a52", 5); box(x, 819, 330, 92, 9, "#7c2230", 4); box(x, 819, 372, 92, 9, "#7c2230", 4); hatch(x, 822, 300, 86, 112, 7);
    // Հեռու աջ՝ դուռ
    box(x, 960, 130, 150, 284, "#5e2836", 8); box(x, 976, 148, 118, 110, "#6f3041", 5); box(x, 976, 276, 118, 122, "#6f3041", 5); ell(x, 1086, 268, 8, 8, "#e0b04a", 4); hatch(x, 962, 134, 146, 276, 9);
    // Հեծանիվի անիվ պատին
    x.strokeStyle = INK; x.lineWidth = 13; x.beginPath(); x.arc(600, 72, 44, 0, 7); x.stroke(); x.strokeStyle = "#8b95a5"; x.lineWidth = 5; x.stroke();
    x.lineWidth = 1.5; x.beginPath(); for (let i = 0; i < 9; i++) { const a = i * Math.PI / 9; x.moveTo(600 + Math.cos(a) * 42, 72 + Math.sin(a) * 42); x.lineTo(600 - Math.cos(a) * 42, 72 - Math.sin(a) * 42); } x.stroke();
    // Տպագրական կետեր
    x.fillStyle = "rgba(255,240,220,.045)"; for (let a = X0; a < X0 + W; a += 9) for (let b = Y0; b < 410; b += 9) x.fillRect(a + ((b - Y0) / 9 % 2) * 4.5, b, 3, 3);
    return c;
  }

  const JARS = [[158, 172, "#d8452f"], [184, 172, "#e59a2b"], [50, 250, "#b7283d"], [80, 250, "#e59a2b"], [110, 250, "#6f9b3c"], [140, 250, "#b7283d"], [172, 250, "#d8452f"], [204, 250, "#e8c04a"], [236, 250, "#6f9b3c"], [262, 250, "#b7283d"]];
  const motes = Array.from({ length: 26 }, (_, i) => [(i * 137) % 960, (i * 71) % 400, 0.4 + (i % 5) / 5]);

  // t՝ վայրկյան, jolt՝ 0..1 ցնցման ուժ, surge՝ լույսի թարթում
  function draw(x, t, jolt, surge) {
    base ||= paint();
    x.drawImage(base, X0, Y0, W, H);
    for (let i = 0; i < JARS.length; i++) {
      const [a, b, col] = JARS[i], dy = jolt > 0.05 ? -Math.abs(Math.sin(t * 34 + i * 1.7)) * 9 * jolt : 0, r = jolt > 0.05 ? Math.sin(t * 40 + i) * 0.12 * jolt : 0;
      x.save(); x.translate(a, b + dy); x.rotate(r);
      box(x, -11, -30, 22, 28, col, 3.5); x.fillStyle = "rgba(255,255,255,.4)"; x.fillRect(-7, -26, 4, 18); box(x, -10, -37, 20, 8, "#cfc3a5", 3.5); x.restore();
    }
    // Նեոն
    const on = surge ? Math.random() > 0.5 : Math.sin(t * 1.3) > -0.985 && Math.sin(t * 7.1) * Math.sin(t * 0.43) < 0.93;
    x.save(); x.textAlign = "center"; x.font = "900 50px KLDisplay, sans-serif"; x.lineJoin = "round";
    if (on) { const g = x.createRadialGradient(455, 95, 10, 455, 95, 230); g.addColorStop(0, "rgba(255,40,80,.42)"); g.addColorStop(1, "rgba(255,40,80,0)"); x.fillStyle = g; x.fillRect(200, -100, 520, 400); }
    x.strokeStyle = INK; x.lineWidth = 14; x.strokeText("ԿԼԱԴՈՎԿԱ", 448, 140); x.strokeStyle = on ? "#ff3158" : "#5a2231"; x.lineWidth = 6; x.strokeText("ԿԼԱԴՈՎԿԱ", 448, 140); x.fillStyle = on ? "#ffe3e0" : "#2b1620"; x.fillText("ԿԼԱԴՈՎԿԱ", 448, 140);
    x.restore();
    // Ճոճվող լամպ
    const sw = Math.sin(t * 1.5) * (0.05 + jolt * 0.35), lx = 480 + Math.sin(sw) * 170, ly = -110 + Math.cos(sw) * 170, lit = surge ? Math.random() * 0.8 : 1;
    x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.moveTo(480, Y0); x.lineTo(480, -110); x.lineTo(lx, ly - 14); x.stroke();
    x.save(); x.globalCompositeOperation = "lighter";
    let g = x.createLinearGradient(0, ly, 0, 470); g.addColorStop(0, `rgba(255,214,140,${0.3 * lit})`); g.addColorStop(1, "rgba(255,190,110,0)");
    x.fillStyle = g; x.beginPath(); x.moveTo(lx - 12, ly); x.lineTo(lx - 330 + sw * 200, 480); x.lineTo(lx + 330 + sw * 200, 480); x.lineTo(lx + 12, ly); x.fill();
    x.save(); x.translate(480 + sw * 160, 474); x.scale(1, 0.14); g = x.createRadialGradient(0, 0, 10, 0, 0, 360); g.addColorStop(0, `rgba(255,205,130,${0.4 * lit})`); g.addColorStop(1, "rgba(255,190,110,0)"); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 360, 0, 7); x.fill(); x.restore();
    x.fillStyle = "rgba(255,226,180,.5)"; for (const [a, b, v] of motes) { const px = (a + t * 9 * v) % 960, py = (b + Math.sin(t * v + a) * 14); x.fillRect(px, py, 2.4 * v + 0.8, 2.4 * v + 0.8); }
    x.restore();
    x.save(); x.translate(lx, ly); x.rotate(-sw); box(x, -9, -24, 18, 16, "#3a3540", 4); ell(x, 0, 4, 14, 16, lit > 0.4 ? "#fff0c0" : "#7a6a4a", 4); x.restore();
  }
  KL.arena = { draw, FLOOR, X0, W };
})(globalThis.KL ??= {});
