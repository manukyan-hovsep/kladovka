// Ձայնային ֆայլերի և կատսցենաների տեղերը։ Մարտի կոդին ձեռք տալ պետք չէ։
//
// VOICE՝ հերոսի id → պահ → ֆայլ։ Պահերը՝ intro, special, hit, win։
//   Հիմա assets/voice/-ում համակարգչային ձայներ են։ Ձեր ձայնագրությունը նույն անունով (օրինակ՝ gor-intro.mp3) դրեք դրա փոխարեն։
// SFX՝ էֆեկտ → ֆայլ, փոխարինում է ներկառուցված ձայնին։ Անունները՝ punch, kick, block, special, ko, tick, radio, select
// MUSIC՝ մեկ ֆայլ, կրկնվում է մարտի ընթացքում
// SCENES՝ "intro", "win" կամ հերոսի անձնական՝ "gor:intro", "gor:win"։
//   Տարբերակ 1, կոմիքսի կադրեր՝ [{ who: "me", art: "front", text: "...", ms: 1600 }, ...]
//     who՝ me, foe, p1, p2 կամ հերոսի id։ art՝ front, quarter, back։ image: "assets/scenes/x.webp" փոխարինում է նկարը։
//     voice: "intro" միացնում է այդ հերոսի ձայնը։ {line} տեքստում դառնում է հերոսի այդ պահի խոսքը։
//   Տարբերակ 2, տեսանյութ՝ { video: "assets/scenes/gor-win.mp4" }
(KL => {
  const VOICE = {};
  for (const f of KL.FIGHTERS) VOICE[f.id] = Object.fromEntries(["intro", "special", "hit", "win"].map(m => [m, `assets/voice/${f.id}-${m}.mp3`]));
  KL.MEDIA = {
    VOICE,
    SFX: {},
    MUSIC: "",
    SCENES: {
      intro: [
        { who: "p1", art: "quarter", text: "{line}", voice: "intro", ms: 1700 },
        { who: "p2", art: "quarter", text: "{line}", voice: "intro", ms: 1700 },
      ],
      win: [
        { who: "me", art: "quarter", text: "{line}", voice: "win", ms: 2200 },
      ],
    },
  };
})(globalThis.KL ??= {});
