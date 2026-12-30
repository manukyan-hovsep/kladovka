// Հերոսների ցանկը։ Տեքստերը, հատկանիշներն ու հարվածի անունը փոխվում են այստեղ։
// stats՝ 1-ից 10, գումարը պահիր 25, որպեսզի հերոսները հավասար ուժ ունենան։
// move.kind՝ bubble, pad, jet, shaker, ball, dog, wave, bolt (տեսողական էֆեկտը, stage.js)։
// move.heal՝ հաջող կլադովկայից հետո վերականգնվող կյանք։ move.grit՝ վնասի մասը, որ անցնում է նույնիսկ ընդհատվելիս։
(KL => {
  KL.FIGHTERS = [
    { id: "hayko", release: 1, name: "Hayko", role: "Էքսցենտրիկ", color: "#e8792b",
      bio: "Ականջակալներում միշտ Արիանա Գրանդեն է։ Ցանկացած խոսքի մեջ երկրորդ իմաստ է գտնում։",
      move: { name: "Երկրորդ իմաստ", kind: "bubble", heal: 0, grit: 0 },
      stats: { hp: 7, power: 5, guard: 5, speed: 1, trick: 7 },
      lines: { intro: "Ի՜նչ նեղ է այստեղ։ Նա էլ էր այդպես ասում։", special: "Նա էլ էր այդպես ասո՜ւմ", hit: "Կամա՜ց", win: "Շուտ վերջացավ։ Նա էլ էր այդպես ասում։" } },
    { id: "davos", release: 1, name: "DavoS", role: "Գեյմեր", color: "#9b6bd6",
      bio: "Կլադովկայում ինտերնետ չկա, բայց պինգն արդեն ստուգել է։",
      move: { name: "Ուլտրա կոմբո", kind: "pad", heal: 0, grit: 0.25 },
      stats: { hp: 4, power: 5, guard: 4, speed: 8, trick: 4 },
      lines: { intro: "Սպասի, կարգավորումները նայեմ։", special: "Ուլտրա կոմբո՜", hit: "Լա՜գ էր", win: "Խաղն ավարտված է։ Հաջորդը։" } },
    { id: "gor", release: 1, name: "Gor", role: "Արշավորդ", color: "#f2b632",
      bio: "Շաբաթ-կիրակի սարերում է։ Մնացած օրերին երկնքում ռեակտիվ ինքնաթիռ է փնտրում։",
      move: { name: "Օդային հարված", kind: "jet", heal: 0, grit: 0.15 },
      stats: { hp: 5, power: 7, guard: 3, speed: 5, trick: 5 },
      lines: { intro: "Դու չես անցնի։", special: "Օդային հարվա՜ծ", hit: "Մորդո՜ր", win: "Մեկ մատանի, մեկ հաղթող։" } },
    { id: "hoso", release: 1, name: "Hoso", role: "Բարմեն", color: "#27d3e6",
      bio: "Կոկտեյլը պատրաստում է պիտ-ստոպից արագ։ Ֆերստապենի մրցարշավի ժամին պատվեր չի ընդունում։",
      move: { name: "Տան կոկտեյլ", kind: "shaker", heal: 6, grit: 0 },
      stats: { hp: 6, power: 5, guard: 4, speed: 4, trick: 6 },
      lines: { intro: "Ի՞նչ ես խմելու։", special: "Տան հաշվի՜ն", hit: "Բաժա՜կս", win: "Առաջին տեղ, ինչպես Մաքսը։ Հաշիվը բերե՞մ։" } },
    { id: "davod", release: 2, name: "DavoD", role: "Իրավաբան ֆուտբոլիստ", color: "#5fb8a5",
      bio: "Դաշտում չի խախտում, որովհետև կանոնագիրքն անգիր գիտի։",
      move: { name: "Տասնմեկմետրանոց", kind: "ball", heal: 0, grit: 0.25 },
      stats: { hp: 6, power: 4, guard: 7, speed: 4, trick: 4 },
      lines: { intro: "Ամեն խոսքդ կօգտագործվի քո դեմ։", special: "Ըստ օրենքի՝ պենա՜լ", hit: "Բողոքարկո՜ւմ եմ", win: "Վճիռը վերջնական է։" } },
    { id: "gev", release: 2, name: "Gev", role: "Անիմեի սիրահար", color: "#e0213f",
      bio: "Ռոտվեյլերի խառնուրդ շուն ունի։ Շունն էլ արդեն անիմե է նայում։",
      move: { name: "Շունը բաց է", kind: "dog", heal: 0, grit: 0 },
      stats: { hp: 7, power: 6, guard: 4, speed: 2, trick: 6 },
      lines: { intro: "Նա չի կծում։ Համարյա։", special: "Բռնի՜ր, տղաս", hit: "Նանի՞", win: "Լավ տղա։ Շանն եմ ասում։" } },
    { id: "grig", release: 2, name: "Grig", role: "Ռոնալդոյի ֆանատ", color: "#e59a2b", winPose: "siu",
      bio: "Անիմեից սովորել է գոռալ հարվածից առաջ, Ռոնալդոյից՝ հարվածից հետո։",
      move: { name: "Սիու ալիք", kind: "wave", heal: 3, grit: 0 },
      stats: { hp: 5, power: 6, guard: 4, speed: 6, trick: 4 },
      lines: { intro: "Սա դեռ իմ վերջին ձևը չէ։", special: "Սիուուո՜ւ", hit: "Դատավո՜ր", win: "Սիուուուո՜ւ" } },
    { id: "ero", release: 2, name: "Ero", role: "Ավտոէլեկտրիկ", color: "#3fa7f5",
      bio: "Մերսեդեսի խնդիրը ձայնից է հասկանում։ Մյուս մեքենաների հետ չի խոսում։",
      move: { name: "Կարճ միացում", kind: "bolt", heal: 3, grit: 0.15 },
      stats: { hp: 5, power: 5, guard: 6, speed: 6, trick: 3 },
      lines: { intro: "Տեսնենք՝ լարերդ տեղո՞ւմ են։", special: "Կարճ միացո՜ւմ", hit: "Ապահովի՜չս", win: "Միացավ։ Հինգ րոպեի գործ էր։" } },
  ];
  KL.fighter = id => KL.FIGHTERS.find(f => f.id === id);
  KL.isOpen = f => f.release <= KL.CONFIG.ACTIVE_RELEASE;
  KL.art = (f, view) => `assets/fighters/${f.id}-${view}.webp`; // front, quarter, back, parts
  KL.moveNote = m => [m.heal && `Հաջողության դեպքում +${m.heal} կյանք`, m.grit && `Ընդհատվելիս էլ հասցնում է վնասի ${m.grit * 100}%-ը`].filter(Boolean).join("։ ") || "Ամենամեծ վնասը «Վահանի» դեմ";
})(globalThis.KL ??= {});
