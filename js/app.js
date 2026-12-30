// Էկրաններ և խաղի ռեժիմներ։ Երեք ռեժիմն էլ օգտագործում են նույն engine.js-ը և նույն stage.play()-ը։
(KL => {
  const $ = id => document.getElementById(id), { sound, rooms, CONFIG } = KL, F = KL.FIGHTERS;
  const ACT = { strike: "հարված", block: "վահան", special: "կլադովկա" }, STAT = { hp: "Կյանք", power: "Ուժ", guard: "Վահան", speed: "Արագություն", trick: "Կլադովկա" };
  const stage = new KL.Stage($("stage")); KL.debug = { stage };
  const app = { mode: "bot", level: "normal", mine: F[0], foe: null, run: 0 };
  const sleep = ms => new Promise(ok => setTimeout(ok, ms));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function show(id) {
    for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== id;
    const f = id === "fight"; document.body.classList.toggle("fighting", f); $("quit").hidden = !f;
    if (f) { stage.size(); stage.start(); sound.music(true); } else { stage.stop(); sound.music(false); }
  }
  let toastT; function toast(t) { $("toast").textContent = t; $("toast").hidden = false; clearTimeout(toastT); toastT = setTimeout(() => ($("toast").hidden = true), 3200); }

  // ── Ընտրության էկրան ──
  let picking, chosen, banned;
  function choose(title, { ban, levels, button = "Ընտրել", back } = {}) {
    show("select"); $("select-title").textContent = title; $("levels").hidden = !levels; $("pick").textContent = button; banned = ban; app.back = back || home;
    let start = app.mine === ban || !KL.isOpen(app.mine) ? F.find(f => f !== ban && KL.isOpen(f)) : app.mine;
    $("grid").replaceChildren(...F.map(f => {
      const b = el("button", KL.isOpen(f) ? (f === ban ? "taken" : "") : "shut"), i = new Image(); i.src = KL.art(f, "front"); i.alt = "";
      b.style.setProperty("--c", f.color); b.setAttribute("role", "option"); b.setAttribute("aria-label", KL.isOpen(f) ? f.name : "Շուտով"); b.dataset.id = f.id; b.disabled = !KL.isOpen(f) || f === ban;
      b.append(i, el("span", "", KL.isOpen(f) ? f.name : "Շուտով")); b.onclick = () => { sound.play("select"); dossier(f); }; return b;
    }));
    dossier(start); return new Promise(ok => (picking = ok));
  }
  function dossier(f) {
    chosen = f; for (const b of $("grid").children) b.setAttribute("aria-selected", b.dataset.id === f.id);
    const d = $("dossier"); d.style.setProperty("--c", f.color);
    const pic = el("div", "pic"), i = new Image(); i.src = KL.art(f, "quarter"); i.alt = f.name; pic.append(i);
    const t = el("div", "txt"), st = el("div", "stats"), mv = el("div", "mv");
    for (const k in STAT) { const r = el("div"), bar = el("i"); bar.style.setProperty("--v", f.stats[k] * 10 + "%"); r.append(el("span", "", STAT[k]), bar, el("span", "", f.stats[k])); st.append(r); }
    mv.append(el("b", "", f.move.name), el("span", "", KL.moveNote(f.move))); t.append(el("h3", "", f.name), el("div", "role", f.role), el("p", "", f.bio), st, mv); d.replaceChildren(pic, t);
    KL.loadRig(f.id).catch(() => {});
  }
  $("pick").onclick = () => { sound.play("radio"); const p = picking; picking = null; p?.(chosen); };
  for (const b of $("levels").children) { b.setAttribute("role", "radio"); b.onclick = () => { app.level = b.dataset.level; levels(); }; }
  function levels() { for (const b of $("levels").children) b.setAttribute("aria-checked", b.dataset.level === app.level); } levels();

  // ── Մարտի վահանակ ──
  const hud = [0, 1].map(i => ({ bar: $("hp" + i).parentElement, txt: $("hp" + i), hp: 0, max: 1 }));
  function setHP(i, v) { const h = hud[i]; h.hp = Math.max(0, Math.min(h.max, v)); h.txt.textContent = h.hp; h.bar.style.setProperty("--v", h.hp / h.max); }
  async function open(f1, f2, s, tags) {
    app.f = [f1, f2]; show("fight"); say(""); buttons(false); clock(null); roundNo(s.RoundNumber);
    [f1, f2].forEach((f, i) => { $("name" + i).textContent = f.name; $("tag" + i).textContent = tags[i] || ""; $("face" + i).src = KL.art(f, "quarter"); $("face" + i).style.setProperty("--c", f.color); hud[i].max = KL.derive(f).hp; });
    setHP(0, s.P1_HP); setHP(1, s.P2_HP); sound.warm(f1); sound.warm(f2); await stage.setup(f1, f2);
  }
  const say = t => { $("caption").textContent = t; };
  const roundNo = n => { $("round").textContent = "Ռաունդ " + n; };
  let lastTick; function clock(ms) { const v = ms == null ? "·" : Math.ceil(ms / 1000), hot = ms != null && v <= 5; if (hot && v !== lastTick && v > 0) sound.play("tick"); lastTick = v; $("clock").textContent = v; $("clock").parentElement.classList.toggle("hot", hot); }
  function buttons(on, picked) { for (const b of $("acts").children) { b.disabled = !on; b.classList.toggle("on", b.dataset.act === picked); } }
  let onAct = null; function act(a) { if (onAct && !$("fight").hidden && $("scene").hidden && $("handover").hidden) { const f = onAct; onAct = null; sound.play("select"); f(a); } }
  for (const b of $("acts").children) b.addEventListener("pointerdown", e => { if (e.button === 0 && !b.disabled) { sound.unlock(); act(b.dataset.act); } }), b.addEventListener("click", () => !b.disabled && act(b.dataset.act));
  addEventListener("keydown", e => { const a = { KeyA: "strike", KeyS: "block", KeyD: "special", ArrowLeft: "strike", ArrowDown: "block", ArrowRight: "special", Digit1: "strike", Digit2: "block", Digit3: "special" }[e.code]; if (a && !e.repeat && !$("fight").hidden) { sound.unlock(); act(a); } });

  function pick(limit, run) { // տեղական ռեժիմների ընտրություն ժամաչափով
    return new Promise(ok => {
      let left = limit * 1000, last = performance.now(); buttons(true); clock(left);
      const end = r => { clearInterval(t); onAct = null; if (r) buttons(false, r.auto ? null : r.a); ok(r); };
      const t = setInterval(() => { const now = performance.now(); if (!document.hidden) left -= Math.min(now - last, 1000); last = now; if (run !== app.run) return end(null); clock(Math.max(0, left)); if (left <= 0) end({ a: "block", auto: true }); }, 200);
      onAct = a => end({ a, auto: false });
    });
  }

  const RESULT = { "strike+strike": "Բախում. արագը քիչ է տուժում։", "strike+block": "Վահանը հետ մղեց հարվածը։", "strike+special": "Հարվածն ընդհատեց կլադովկան։", "block+special": "Կլադովկան ջարդեց վահանը։", "block+block": "Երկուսն էլ սպասեցին։", "special+special": "Կլադովկա կլադովկայի դեմ։" };
  stage.onSpecial = i => {
    const f = app.f[i], c = $("cutin"); c.className = "cutin" + (i ? " r" : ""); c.style.setProperty("--c", f.color);
    c.querySelector("img").src = KL.art(f, "quarter"); c.querySelector("b").textContent = f.move.name; c.querySelector("span").textContent = `«${f.lines.special}»`; void c.offsetWidth; c.classList.add("go"); sound.say(f, "special");
  };
  async function perform(prev, next) {
    const [f1, f2] = app.f, r = KL.resolve(f1, f2, next.P1_Action, next.P2_Action, prev.RoundNumber);
    buttons(false, null); clock(null); roundNo(prev.RoundNumber); setHP(0, prev.P1_HP); setHP(1, prev.P2_HP);
    const key = [next.P1_Action, next.P2_Action].sort((a, b) => ["strike", "block", "special"].indexOf(a) - ["strike", "block", "special"].indexOf(b)).join("+");
    say(`${f1.name}՝ ${ACT[next.P1_Action]}, ${f2.name}՝ ${ACT[next.P2_Action]}։ ${RESULT[key]}`);
    await stage.play({ a1: next.P1_Action, a2: next.P2_Action, ...r, hp1: next.P1_HP, hp2: next.P2_HP, round: prev.RoundNumber }, (i, d, h) => { setHP(i, hud[i].hp - d); if (h) setTimeout(() => setHP(i, i ? next.P2_HP : next.P1_HP), 260); });
    setHP(0, next.P1_HP); setHP(1, next.P2_HP);
  }

  const WHY = { afk: "Հակառակորդը երեք ռաունդ անընդմեջ չընտրեց։", left: "Հակառակորդը դուրս եկավ։", limit: "30 ռաունդն ավարտվեց, հաղթեց ավելի շատ կյանք ունեցողը։" };
  async function finish(s, side) { // side՝ p1, p2 կամ null (երբ երկուսն էլ այս սարքում են)
    const run = app.run, w = { p1: 0, p2: 1 }[s.Winner]; onAct = null; buttons(false); clock(null);
    if (w != null) { stage.pose(w, app.f[w].winPose || "win"); if (s.Reason !== "ko") stage.pose(1 - w, "idle"); await sleep(900); }
    if (run !== app.run) return;
    if (w != null) await KL.scene.play("win", { p1: app.f[0], p2: app.f[1], me: app.f[w], foe: app.f[1 - w] });
    if (run !== app.run) return;
    const f = app.f[w ?? (side === "p2" ? 1 : 0)]; $("over").style.setProperty("--c", w == null ? "#6b6472" : f.color); $("over-img").src = KL.art(f, "front");
    $("over-title").textContent = w == null ? "Ոչ-ոքի" : side ? (s.Winner === side ? "Հաղթանակ" : "Պարտություն") : f.name + " հաղթեց"; $("over-line").textContent = w == null ? "Կլադովկան դեռ փակ է։" : f.lines.win;
    $("over-why").textContent = s.Reason === "afk" && s.Winner !== side && side ? "Երեք ռաունդ անընդմեջ չընտրեցիր։" : WHY[s.Reason] || ""; $("again").disabled = app.role === "spectator" && app.mode === "online"; $("again").textContent = "Ռևանշ"; show("over");
  }

  // ── Օֆլայն՝ բոտի դեմ կամ երկուսով ──
  async function offline(f1, f2) {
    const run = ++app.run, bot = app.mode === "bot" ? new KL.Bot(app.level) : null; app.role = null;
    let s = KL.begin(f1, f2); app.again = () => offline(f1, f2);
    try { await open(f1, f2, s, bot ? ["ԴՈՒ", "ԲՈՏ"] : ["1", "2"]); } catch { toast("Նկարները չբեռնվեցին։ Ստուգիր ինտերնետը։"); return home(); }
    await KL.scene.play("intro", { p1: f1, p2: f2 }); if (run !== app.run) return;
    say("Ընտրիր գործողությունը"); sound.play("radio");
    while (s.Phase !== "finished") {
      roundNo(s.RoundNumber); let c1, c2;
      if (bot) { stage.stance(1, bot.state); c1 = await pick(CONFIG.TURN_SECONDS, run); if (!c1) return; c2 = { a: bot.choose(), auto: false }; bot.observe(c1.a); }
      else {
        c1 = await turn(f1, run); if (!c1) return; c2 = await turn(f2, run); if (!c2) return;
      }
      const next = KL.commit(s, f1, f2, c1, c2); await perform(s, next); if (run !== app.run) return;
      if (bot) bot.next({ took: s.P2_HP - next.P2_HP, dealt: s.P1_HP - next.P1_HP, hp: next.P2_HP / hud[1].max, foe: next.P1_HP / hud[0].max });
      // Տեղական ռեժիմում բացակայության պատիժ չկա
      s = KL.advance({ ...next, P1_Miss: 0, P2_Miss: 0 });
    }
    finish(s, bot ? "p1" : null);
  }
  async function turn(f, run) { // մեկ սարքով երկուսով
    $("hand-text").textContent = `Հերթը՝ ${f.name}։ Մյուսը թող չնայի էկրանին։`; buttons(false); $("handover").hidden = false;
    await new Promise(ok => { $("hand-ok").onclick = ok; app.cancel = ok; }); $("handover").hidden = true; if (run !== app.run) return null;
    say(`${f.name}, ընտրիր գործողությունը`); const c = await pick(CONFIG.TURN_SECONDS, run); buttons(false); return c;
  }

  // ── Առցանց ──
  const ERR = { missing: "Այդպիսի սենյակ չկա։ Ստուգիր կոդը։", denied: "Սերվերը թույլ չտվեց։ Ստուգիր Firebase-ի կանոնները։" };
  function lobby(code = "") { app.back = home; show("online"); $("lobby-new").hidden = false; $("lobby-wait").hidden = true; $("local-note").hidden = rooms.isCloud(); $("lobby-err").textContent = ""; $("code").value = code; }
  async function enter(fn) {
    const run = ++app.run, bs = [$("create"), $("join-form").querySelector("button")]; $("lobby-err").textContent = ""; for (const b of bs) b.disabled = true;
    try { const s = await fn(); if (run === app.run) connect(s); } catch (e) { if (run === app.run) $("lobby-err").textContent = ERR[e.message] || "Կապ չկա սերվերի հետ։ Փորձիր նորից։"; } finally { for (const b of bs) b.disabled = false; }
  }
  $("create").onclick = () => enter(() => rooms.create(app.mine.id));
  $("join-form").onsubmit = e => { e.preventDefault(); const c = $("code").value.trim(); c.length === 5 ? enter(() => rooms.join(c, app.mine.id)) : ($("lobby-err").textContent = "Կոդը 5 նիշ է։"); };
  const link = code => location.href.split("#")[0] + "#" + code;
  // QR-ը պետք է միայն, երբ սենյակը հասանելի է մյուս հեռախոսից
  function drawQR(code) {
    const q = $("qr"), on = rooms.isCloud() && location.protocol.startsWith("http"); q.toggleAttribute("hidden", !on); $("qr-note").hidden = !on; if (!on || q.dataset.code === code) return;
    const g = qrcode(0, "M"); g.addData(link(code)); g.make(); const n = g.getModuleCount(); let d = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (g.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
    q.setAttribute("viewBox", `0 0 ${n + 8} ${n + 8}`); q.innerHTML = `<rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#0e0a12"/>`; q.dataset.code = code;
  }
  $("share").onclick = async () => {
    const url = link(app.room.code), text = "Կլադովկա, սենյակ " + app.room.code;
    try { if (navigator.share && matchMedia("(hover:none)").matches) return await navigator.share({ title: "Կլադովկա", text, url }); await navigator.clipboard.writeText(url); toast("Հղումը պատճենվեց"); } catch (e) { if (e.name !== "AbortError") toast("Ուղարկիր կոդը՝ " + app.room.code); }
  };
  function connect(session) {
    app.room?.close(); app.mode = "online"; app.role = session.role; const run = ++app.run; let info = null, over = false; clearInterval(app.ticker);
    const alive = () => run === app.run, watching = () => app.room?.role === "spectator";
    app.ticker = setInterval(() => { if (!alive()) return clearInterval(app.ticker); if (info) clock(Math.max(0, (info.left -= 250))); }, 250);
    app.room = new rooms.Room(session, {
      lobby() { if (!alive()) return; if ($("lobby-wait").hidden || $("online").hidden) { show("online"); $("lobby-new").hidden = true; $("lobby-wait").hidden = false; app.back = quit; } $("room-code").textContent = app.room.code; drawQR(app.room.code); $("wait-text").textContent = app.room.room.players.p2 ? "Սկսում ենք" : "Սպասում ենք ընկերոջդ"; },
      async begin(f1, f2, s, fresh) {
        if (!alive()) return; const r = app.room.role; app.role = r; over = false;
        await open(f1, f2, s, [r === "p1" ? "ԴՈՒ" : "", r === "p2" ? "ԴՈՒ" : ""]); if (fresh && alive()) await KL.scene.play("intro", { p1: f1, p2: f2 }); if (!alive()) return; sound.play("radio");
      },
      turn(s, i) {
        if (!alive()) return; info = i; roundNo(s.RoundNumber); const free = !watching() && !i.mine; buttons(free, i.mine); onAct = free ? a => app.room.choose(a) : null;
        say(watching() ? "Դիտում ես մարտը" : !i.mine ? (i.foeReady ? "Հակառակորդն արդեն ընտրեց" : "Ընտրիր գործողությունը") : i.foeReady ? "Երկուսն էլ ընտրեցին" : "Սպասում ենք հակառակորդին");
      },
      async play(p, n) { if (!alive()) return; info = null; onAct = null; await perform(p, n); if (alive()) stage.stance(0), stage.stance(1); },
      over(s) { if (alive() && !over) { over = true; info = null; $("link-state").hidden = true; finish(s, watching() ? null : app.room.role); } },
      link(l) {
        if (!alive()) return; const b = $("link-state"), t = l.lost ? "Կապն ընդհատվեց, նորից ենք միանում" : l.away > 0 ? `Հակառակորդը կապի մեջ չէ, սպասում ենք ${l.away} վրկ` : ""; b.textContent = t; b.hidden = !t;
        if (l.again && !app.room.wants) $("over-why").textContent = "Հակառակորդն ուզում է ռևանշ։"; if (l.foeLeft) { $("over-why").textContent = "Հակառակորդը դուրս եկավ։"; $("again").disabled = true; }
      },
      gone() { if (alive()) { toast("Սենյակն այլևս չկա"); home(); } },
      moved() { over = false; info = null; },
    });
    app.again = () => { app.room.rematch(); $("again").disabled = true; $("again").textContent = "Սպասում ենք"; };
  }

  // ── Նավիգացիա ──
  function home() {
    app.run++; onAct = null; picking = null; clearInterval(app.ticker); app.room?.close(); app.room = null; KL.scene.stop(); $("handover").hidden = true; app.cancel?.(); app.cancel = null; $("link-state").hidden = true;
    const s = rooms.store.load(); $("go-resume").hidden = !s; show("title");
  }
  async function quit() { const r = app.room; app.room = null; home(); await r?.leave(); $("go-resume").hidden = true; }
  $("quit").onclick = quit; $("menu").onclick = quit;
  for (const b of document.querySelectorAll("[data-back]")) b.onclick = () => app.back?.();
  async function mode(m, code) {
    app.mode = m;
    const f = await choose(m === "duo" ? "Առաջին խաղացող" : "Ընտրիր հերոսիդ", { levels: m === "bot", button: m === "bot" ? "Մարտ" : "Ընտրել" }); app.mine = f;
    if (m === "online") { lobby(code); if (code) enter(() => rooms.join(code, f.id)); return; } // QR կամ հղումով եկածը միանգամից մտնում է
    if (m === "duo") return offline(f, await choose("Երկրորդ խաղացող", { ban: f, button: "Մարտ" }));
    const rest = F.filter(x => x !== f && KL.isOpen(x)); offline(f, rest[Math.floor(Math.random() * rest.length)]);
  }
  for (const b of document.querySelectorAll("[data-mode]")) b.onclick = () => { sound.play("select"); mode(b.dataset.mode); };
  $("go-resume").onclick = () => { const s = rooms.store.load(); s ? connect(s) : home(); };
  $("again").onclick = () => app.again?.();
  $("other").onclick = async () => { const m = app.mode; await quit(); mode(m); };
  $("go-help").onclick = () => $("help").showModal(); $("help-ok").onclick = () => $("help").close();
  const mute = () => $("mute").setAttribute("aria-pressed", sound.muted); mute(); $("mute").onclick = () => { sound.unlock(); sound.toggle(); mute(); };
  for (const e of ["pointerdown", "touchend", "keydown"]) addEventListener(e, () => sound.unlock(), { passive: true });
  document.addEventListener("contextmenu", e => { if (e.target.tagName !== "INPUT") e.preventDefault(); });

  F.forEach((f, i) => { const im = new Image(); im.src = KL.art(f, "quarter"); im.alt = ""; im.style.setProperty("--i", i); $("lineup").append(im); });
  document.fonts?.load("900 40px KLDisplay", "Ա").catch(() => {}); document.fonts?.load("800 24px KLText", "Ա").catch(() => {});

  // Էջը թարմացվեց մարտի ընթացքում. վերադառնում ենք նույն սենյակը։ #ԿՈԴ հղումը բացում է մուտքի էջը
  const ses = rooms.store.load(), hash = location.hash.slice(1).toUpperCase();
  if (hash) history.replaceState(null, "", location.pathname + location.search);
  if (ses?.tab && (!hash || hash === ses.code)) connect(ses); else { home(); if (/^[A-Z0-9]{5}$/.test(hash)) mode("online", hash); }
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})(globalThis.KL ??= {});
