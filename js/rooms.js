// Առցանց սենյակներ։ Փոխանակվում են միայն ռաունդի ընտրությունները և ընդհանուր վիճակը, ոչ թե կադրերը։
// Սխեման և պաշտպանության կանոնները՝ firebase/database.rules.json և README.md։
(KL => {
  const C = KL.CONFIG, ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", KEY = "kladovka.session", NOW = { ".sv": "timestamp" };
  const rand = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => ABC[b % ABC.length]).join("");
  const url = () => (C.FIREBASE_URL || "").trim().replace(/\/+$/, "");

  // Երկու փոխադրող նույն ինտերֆեյսով՝ get(path) և put(path, value) → { ok, denied, val }
  const cloud = {
    async req(method, path, body) {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
      try {
        const r = await fetch(`${url()}/rooms/${path}.json`, { method, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl.signal, cache: "no-store" });
        if (r.status === 401 || r.status === 403) return { ok: false, denied: true };
        if (!r.ok) throw new Error("HTTP " + r.status);
        return { ok: true, val: await r.json() };
      } finally { clearTimeout(t); }
    },
    get(path) { return this.req("GET", path); },
    put(path, v) { return this.req("PUT", path, v); },
  };
  // Նույն բրաուզերի երկու պատուհանների համար (փորձարկում առանց Firebase-ի)
  const local = {
    read(code) { try { return JSON.parse(localStorage.getItem("kladovka.room." + code)); } catch { return null; } },
    async get(path) { return { ok: true, val: this.read(path) }; },
    async put(path, v) {
      const [code, ...rest] = path.split("/"), room = this.read(code), val = JSON.parse(JSON.stringify(v), (k, x) => (x && x[".sv"] ? Date.now() : x));
      const once = !rest.length || rest[0] === "players" || rest[0] === "next" || rest[0].startsWith("round_");
      const box = { room }; let o = box, k = "room"; for (const p of rest) { o = o[k] ||= {}; k = p; }
      if (once && o[k] != null) return { ok: false, denied: true };
      o[k] = val; localStorage.setItem("kladovka.room." + code, JSON.stringify(box.room));
      return { ok: true, val };
    },
  };
  const net = () => (url() ? cloud : local);

  const store = {
    save(s) { const v = JSON.stringify(s); try { sessionStorage.setItem(KEY, v); localStorage.setItem(KEY, v); } catch {} },
    // tab՝ true միայն եթե այս նույն պատուհանն էր խաղում (էջը թարմացվել է)
    load() { try { const a = sessionStorage.getItem(KEY); return a ? { ...JSON.parse(a), tab: true } : JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
    clear() { try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch {} },
  };

  const blank = players => ({ v: 1, created: NOW, players, state: KL.lobby(), seen: { p1: NOW } });
  async function create(fighter) {
    for (let i = 0; i < 6; i++) {
      const code = rand(5), id = rand(12);
      if ((await net().put(code, blank({ p1: { id, fighter } }))).ok) return { code, role: "p1", id, fighter };
    }
    throw new Error("denied");
  }
  async function join(code, fighter) {
    code = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const { val: r } = await net().get(code);
    if (!r || !r.players?.p1) throw new Error("missing");
    const id = rand(12);
    if (!r.players.p2) {
      await net().put(code + "/players/p2", { id, fighter }); // կանոնները թույլ են տալիս գրել միայն մեկ անգամ
      const now = (await net().get(code)).val;                // ստուգում ենք, թե ով է իրականում զբաղեցրել տեղը
      if (now?.players?.p2?.id === id) return { code, role: "p2", id, fighter };
    }
    return { code, role: "spectator", id, fighter };
  }

  /* hooks՝ lobby(room), begin(f1, f2, state, fresh), turn(state, info), play(prev, next, f1, f2, round), over(state), link(info), gone(), moved(session) */
  class Room {
    constructor(session, hooks) { Object.assign(this, session); this.h = hooks; this.skew = 0; this.reset(); this.pending = session.pending || null; store.save(this.session); this.wake = () => { if (!document.hidden) this.kick(); }; document.addEventListener("visibilitychange", this.wake); this.kick(); }
    get session() { return { code: this.code, role: this.role, id: this.id, fighter: this.fighter, pending: this.pending }; }
    get plays() { return this.role === "p1" || this.role === "p2"; }
    get foe() { return this.role === "p1" ? "p2" : "p1"; }
    reset() { this.started = this.ended = this.wants = false; this.done = 0; this.beat = 0; this.fail = 0; this.pending = null; }
    now() { return Date.now() + this.skew; }
    limit(s) { return s.StartedAt + (C.TURN_SECONDS + (s.RoundNumber === 1 ? 8 : 0)) * 1000; } // 1-ին ռաունդին ավելանում է ներածության ժամանակը
    put(path, v) { return net().put(this.code + "/" + path, v); }
    close() { this.closed = true; clearTimeout(this.timer); document.removeEventListener("visibilitychange", this.wake); }
    kick() { clearTimeout(this.timer); if (this.busy || this.closed) return; this.busy = true; this.tick().then(() => { this.fail = 0; }, e => { this.fail++; if (!(e instanceof TypeError) && e.name !== "AbortError") console.warn(e); }).finally(() => { this.busy = false; if (this.closed) return; this.h.link({ lost: this.fail >= 3, away: this.away }); this.timer = setTimeout(() => this.kick(), this.fail ? Math.min(1000 * this.fail, 5000) : this.started ? 900 : 1500); }); }

    choose(a) { const n = this.room?.state.RoundNumber; if (this.plays && !this.pending && n && this.room.state.Phase === "waiting") { this.pending = { n, a, auto: false }; store.save(this.session); this.h.turn(this.room.state, this.info()); this.kick(); } }
    rematch() { this.wants = true; this.kick(); }
    async leave() { this.close(); store.clear(); if (this.plays && this.started) try { await this.put("left/" + this.role, true); } catch {} }
    info() { const s = this.room.state, r = this.room["round_" + s.RoundNumber] || {}; const mine = this.pending?.n === s.RoundNumber ? this.pending.a : r[this.role]?.a; return { mine, foeReady: !!r[this.foe], left: Math.max(0, this.limit(s) - this.now()), role: this.role }; }

    async tick() {
      if (this.plays && Date.now() - this.beat > 5000) {
        const sent = Date.now(), r = await this.put("seen/" + this.role, NOW);
        if (r.ok && typeof r.val === "number") this.skew = r.val - (sent + Date.now()) / 2; this.beat = Date.now();
      }
      const { val: r } = await net().get(this.code); if (this.closed) return;
      if (!r?.players?.p1) { this.close(); store.clear(); return this.h.gone(); }
      this.room = r;
      if (this.plays && r.players[this.role]?.id !== this.id) { this.role = "spectator"; store.save(this.session); }
      let s = r.state; const host = this.role === "p1", n = s.RoundNumber;
      if (r.next && r.next !== this.code) { this.code = r.next; this.reset(); store.save(this.session); this.h.moved(this.session); return; }
      if (!r.players.p2) return this.h.lobby(r);
      const f1 = KL.fighter(r.players.p1.fighter), f2 = KL.fighter(r.players.p2.fighter);
      if (n === 0) { if (host) await this.put("state", { ...KL.begin(f1, f2), StartedAt: NOW }); return this.h.lobby(r); }

      const both = i => r["round_" + i]?.p1 && r["round_" + i]?.p2;
      if (!this.started) { // նոր մարտ կամ վերադարձ էջը թարմացնելուց հետո
        this.started = true; this.done = n - 1;
        await this.h.begin(f1, f2, KL.replay(f1, f2, r, n), n === 1 && s.Phase === "waiting" && !r.round_1);
      }
      // Ցուցադրում ենք դեռ չցուցադրված ռաունդը։ Հեռու մնացածը հասնում է առանց անիմացիայի
      const last = s.Phase === "waiting" ? n - 1 : n;
      if (this.done < last && both(last)) {
        const prev = KL.replay(f1, f2, r, last), c = r["round_" + last];
        this.done = last; await this.h.play(prev, KL.commit(prev, f1, f2, c.p1, c.p2), f1, f2); if (this.closed) return;
      }
      const seen = r.seen?.[this.foe] || 0; this.away = this.plays && s.Phase !== "finished" && this.now() - seen > 12000 ? Math.ceil((C.LEAVE_SECONDS * 1000 - (this.now() - seen)) / 1000) : 0;

      if (s.Phase === "finished") {
        if (!this.ended) { this.ended = true; this.h.over(s); }
        if (this.wants && !r.rematch?.[this.role]) await this.put("rematch/" + this.role, true);
        this.h.link({ again: r.rematch?.[this.foe], foeLeft: r.left?.[this.foe], away: 0 });
        if (host && r.rematch?.p1 && r.rematch?.p2) { // նոր սենյակ նույն խաղացողներով
          const code = rand(5); if ((await net().put(code, { ...blank(r.players), seen: { p1: NOW, p2: NOW } })).ok) await this.put("next", code);
        }
        return;
      }
      if (this.plays && (r.left?.[this.foe] || (this.role === "p2" && this.now() - seen > C.LEAVE_SECONDS * 1000 + 2000)))
        return void await this.put("state", { ...s, Phase: "finished", Winner: this.role, Reason: "left" });
      if (s.Phase === "resolving") { // անիմացիան ավարտվեց, հաջորդ ռաունդը բացում է միայն P1-ը
        if (host) { const x = KL.advance(s); await this.put("state", { ...x, StartedAt: x.Phase === "waiting" ? NOW : s.StartedAt }); }
        return;
      }
      // waiting՝ ընտրություններ
      const R = r["round_" + n] || {}, late = this.now() - this.limit(s);
      if (this.pending && this.pending.n !== n) this.pending = null;
      if (this.plays && !R[this.role]) {
        if (!this.pending && late > 0) this.pending = { n, a: "block", auto: true };
        if (this.pending) { const { a, auto } = this.pending, w = await this.put(`round_${n}/${this.role}`, { a, auto }); if (w.ok) R[this.role] = w.val; }
      }
      if (host && !R.p2 && late > 3000) { const w = await this.put(`round_${n}/p2`, { a: "block", auto: true }); if (w.ok) R.p2 = w.val; }
      if (host && R.p1 && R.p2) await this.put("state", KL.commit(s, f1, f2, R.p1, R.p2));
      r["round_" + n] = R; this.h.turn(s, this.info());
    }
  }
  KL.rooms = { create, join, Room, store, isCloud: () => !!url() };
})(globalThis.KL ??= {});
