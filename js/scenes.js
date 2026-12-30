// Կատսցենաների նվագարկիչ։ Բովանդակությունը գալիս է media.js-ի SCENES-ից։
(KL => {
  const box = document.getElementById("scene"); let stop = null;
  // cast՝ { p1, p2, me, foe }
  KL.scene = {
    async play(name, cast) {
      const S = KL.MEDIA.SCENES, sc = S[(cast.me || cast.p1).id + ":" + name] || S[name]; if (!sc || document.hidden) return;
      let skipped = false; stop = () => { skipped = true; next?.(); }; let next;
      const wait = ms => new Promise(ok => { const t = setTimeout(ok, ms); next = () => { clearTimeout(t); ok(); }; });
      box.replaceChildren(); box.hidden = false;
      const tap = e => { e.preventDefault(); skipped = true; next?.(); }; box.addEventListener("pointerdown", tap);
      const key = e => { if (["Enter", "Space", "Escape"].includes(e.code)) tap(e); }; addEventListener("keydown", key);
      try {
        if (sc.video) {
          const v = document.createElement("video"); v.src = sc.video; v.playsInline = true; v.muted = KL.sound.muted; box.append(v);
          const end = new Promise(ok => { v.onended = v.onerror = ok; }); v.play().catch(() => { v.muted = true; v.play().catch(() => next?.()); });
          await Promise.race([end, wait(60000)]); v.pause();
        } else for (const [i, p] of sc.entries()) {
          if (skipped) break;
          const f = cast[p.who] || KL.fighter(p.who), pan = document.createElement("div"); pan.className = "pan" + (f === cast.p2 && cast.p1 !== cast.p2 ? " r" : ""); pan.style.setProperty("--c", f.color);
          const im = new Image(); im.alt = ""; im.src = p.image || KL.art(f, p.art || "quarter");
          const nm = document.createElement("div"); nm.className = "nm2"; nm.textContent = f.name;
          const say = document.createElement("div"); say.className = "say"; say.textContent = (p.text || "").replace("{line}", f.lines[p.voice || name] || "");
          pan.append(im, nm); if (say.textContent) pan.append(say); box.append(pan);
          if (!i) { const s = document.createElement("div"); s.className = "skip"; s.style.zIndex = 9; s.textContent = "Հպիր՝ բաց թողնելու համար"; box.append(s); }
          await Promise.race([im.decode().catch(() => {}), new Promise(ok => setTimeout(ok, 600))]);
          if (skipped) break;
          KL.sound.play(p.sfx || "radio");
          const len = p.voice ? await Promise.race([KL.sound.say(f, p.voice), new Promise(ok => setTimeout(ok, 500, 0))]) : 0;
          if (!skipped) await wait(Math.max(p.ms || 1600, len * 1000 + 250));
        }
      } finally { if (skipped) KL.sound.hush(); box.hidden = true; box.replaceChildren(); box.removeEventListener("pointerdown", tap); removeEventListener("keydown", key); stop = null; }
    },
    stop() { stop?.(); },
  };
})(globalThis.KL ??= {});
