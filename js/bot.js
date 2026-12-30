// Բոտը պարզ վիճակային մեքենա է՝ approach (մոտենում է), retreat (նահանջում է), charge (լիցքավորվում է)։
// Վիճակը երևում է կեցվածքից, ուստի ուշադիր խաղացողը կարող է կռահել հաջորդ քայլը։
(KL => {
  const ODDS = {
    approach: { strike: 0.7, block: 0.12, special: 0.18 },
    retreat: { strike: 0.2, block: 0.65, special: 0.15 },
    charge: { strike: 0.24, block: 0.1, special: 0.66 },
  };
  const BEATS = { strike: "block", block: "special", special: "strike" }; // ինչն է հաղթում բանալուն
  // bluff՝ որքան հաճախ է կեցվածքը խաբում, read՝ որքան հաճախ է հաշվի առնում քո սովորությունները
  const LEVELS = { easy: { bluff: 0, read: 0 }, normal: { bluff: 0.3, read: 0.15 }, hard: { bluff: 0.6, read: 0.4 } };

  function pick(odds, rnd) {
    let r = rnd();
    for (const k in odds) if ((r -= odds[k]) < 0) return k;
    return "strike";
  }

  class Bot {
    constructor(level = "normal", rnd = Math.random) {
      this.lv = LEVELS[level]; this.rnd = rnd; this.state = "approach"; this.stay = 0; this.seen = [];
    }
    // Ռաունդից հետո՝ նոր վիճակի ընտրություն։ hp և foe՝ 0..1
    next({ took = 0, dealt = 0, hp = 1, foe = 1 } = {}) {
      const was = this.state, r = this.rnd();
      if (took >= 14 && r < 0.6) this.state = "retreat";
      else if (hp < 0.35 && r < 0.5) this.state = "charge";
      else if (dealt >= 10 && r < 0.6) this.state = "approach";
      else if (foe < 0.25 && r < 0.7) this.state = "approach";
      else if (this.stay >= 1 || r < 0.5) {
        const others = Object.keys(ODDS).filter(s => s !== was);
        this.state = others[Math.floor(this.rnd() * others.length)];
      }
      this.stay = this.state === was ? this.stay + 1 : 0;
      return this.state;
    }
    choose() {
      if (this.seen.length >= 2 && this.rnd() < this.lv.read) {
        const count = {};
        for (const a of this.seen.slice(-5)) count[a] = (count[a] || 0) + 1;
        const habit = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
        return BEATS[habit];
      }
      const real = this.rnd() < this.lv.bluff ? pick({ approach: 0.45, retreat: 0.35, charge: 0.2 }, this.rnd) : this.state;
      return pick(ODDS[real], this.rnd);
    }
    observe(action) { this.seen.push(action); }
  }
  Object.assign(KL, { Bot, BEATS });
})(globalThis.KL ??= {});
