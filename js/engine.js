// Մարտի կանոնները։ Միակ տեղը, որտեղ հաշվվում է վնասը. օֆլայն և օնլայն ռեժիմները կանչում են նույն ֆունկցիաները։
// Պատահականություն չկա, ուստի նույն ընտրությունները երկու սարքում էլ տալիս են նույն արդյունքը։
(KL => {
  const RULES = {
    CLASH_FAST: 0.7, CLASH_EVEN: 0.6, CLASH_SLOW: 0.5, // հարված ↔ հարված
    CHIP: 0.25,          // հարված → վահան. վահանի միջով անցնող մաս
    INTERRUPT: 1.25,     // հարված → կլադովկա. ընդհատում
    TRICK_CLASH: 0.7,    // կլադովկա ↔ կլադովկա
    RAGE_ROUND: 10, RAGE: 1.5, // 10-րդ ռաունդից վնասը ×1.5
    MAX_ROUND: 30,       // հետո հաղթում է ավելի շատ կյանք ունեցողը
    MAX_MISS: 3,         // երեք անընդմեջ ժամկետանց ռաունդ = պարտություն
  };
  const ACTIONS = ["strike", "block", "special"];

  const derive = f => ({
    hp: 80 + 4 * f.stats.hp,
    strike: 9 + f.stats.power,
    counter: 4 + f.stats.guard,
    soak: f.stats.guard * 0.3,
    speed: f.stats.speed,
    special: 16 + f.stats.trick,
    heal: f.move.heal, grit: f.move.grit,
  });

  // Որքան վնաս է հասցնում me-ն foe-ին
  function hit(me, foe, a, b) {
    if (a === "strike") {
      if (b === "strike") return me.strike * (me.speed > foe.speed ? RULES.CLASH_FAST : me.speed < foe.speed ? RULES.CLASH_SLOW : RULES.CLASH_EVEN);
      if (b === "block") return Math.max(1, me.strike * RULES.CHIP - foe.soak);
      return me.strike * RULES.INTERRUPT;
    }
    if (a === "block") return b === "strike" ? me.counter : 0;
    if (b === "strike") return me.special * me.grit;
    if (b === "block") return me.special;
    return me.special * RULES.TRICK_CLASH;
  }

  function resolve(f1, f2, a1, a2, round = 1) {
    const d1 = derive(f1), d2 = derive(f2), k = round >= RULES.RAGE_ROUND ? RULES.RAGE : 1;
    const healed = (d, a, b) => (a === "special" && b !== "strike" ? d.heal : 0);
    return {
      dmg1: Math.round(hit(d2, d1, a2, a1) * k), // վնաս, որ ստանում է P1-ը
      dmg2: Math.round(hit(d1, d2, a1, a2) * k),
      heal1: healed(d1, a1, a2), heal2: healed(d2, a2, a1),
    };
  }

  const lobby = () => ({ RoundNumber: 0, P1_HP: 0, P2_HP: 0, P1_Action: "", P2_Action: "", Phase: "waiting", Winner: "", Reason: "", P1_Miss: 0, P2_Miss: 0, StartedAt: 0 });
  const begin = (f1, f2) => ({ ...lobby(), RoundNumber: 1, P1_HP: derive(f1).hp, P2_HP: derive(f2).hp });

  // waiting → resolving
  function commit(s, f1, f2, c1, c2) {
    if (s.Phase !== "waiting" || s.RoundNumber < 1) return s;
    const r = resolve(f1, f2, c1.a, c2.a, s.RoundNumber);
    const hp = (now, dmg, heal, max) => (now - dmg <= 0 ? 0 : Math.min(max, now - dmg + heal));
    return { ...s, Phase: "resolving", P1_Action: c1.a, P2_Action: c2.a,
      P1_HP: hp(s.P1_HP, r.dmg1, r.heal1, derive(f1).hp), P2_HP: hp(s.P2_HP, r.dmg2, r.heal2, derive(f2).hp),
      P1_Miss: c1.auto ? s.P1_Miss + 1 : 0, P2_Miss: c2.auto ? s.P2_Miss + 1 : 0 };
  }

  function verdict(s) {
    const by = (l1, l2) => (l1 && l2 ? "draw" : l1 ? "p2" : l2 ? "p1" : "");
    let Winner = by(s.P1_HP <= 0, s.P2_HP <= 0);
    if (Winner) return { Winner, Reason: "ko" };
    Winner = by(s.P1_Miss >= RULES.MAX_MISS, s.P2_Miss >= RULES.MAX_MISS);
    if (Winner) return { Winner, Reason: "afk" };
    if (s.RoundNumber >= RULES.MAX_ROUND) return { Winner: s.P1_HP === s.P2_HP ? "draw" : s.P1_HP > s.P2_HP ? "p1" : "p2", Reason: "limit" };
    return null;
  }

  // resolving → waiting (հաջորդ ռաունդ) կամ finished։ Կանչում է միայն «հեղինակությունը» (P1 կամ տեղական շարժիչը)
  function advance(s) {
    if (s.Phase !== "resolving") return s;
    const v = verdict(s);
    return v ? { ...s, ...v, Phase: "finished" }
      : { ...s, Phase: "waiting", RoundNumber: s.RoundNumber + 1, P1_Action: "", P2_Action: "" };
  }

  // Վիճակը n-րդ ռաունդից առաջ՝ վերահաշվված ընտրությունների պատմությունից (էջը թարմացնելուց հետո)
  function replay(f1, f2, rounds, n) {
    let s = begin(f1, f2);
    for (let i = 1; i < n; i++) {
      const r = rounds["round_" + i];
      if (!r || !r.p1 || !r.p2) break;
      s = commit(s, f1, f2, r.p1, r.p2);
      if (i < n) s = { ...s, Phase: "waiting", RoundNumber: i + 1 };
    }
    return s;
  }

  Object.assign(KL, { RULES, ACTIONS, derive, resolve, lobby, begin, commit, verdict, advance, replay });
})(globalThis.KL ??= {});
