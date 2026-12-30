// Խաղի կարգավորումները։ Սովորաբար միայն այս ֆայլն է պետք փոխել։
(KL => {
  KL.CONFIG = {
    // Firebase Realtime Database-ի հասցեն, օրինակ՝ "https://kladovka-default-rtdb.europe-west1.firebasedatabase.app"
    // Քանի դեռ դատարկ է, սենյակները աշխատում են միայն նույն բրաուզերի երկու պատուհանների միջև։
    FIREBASE_URL: "https://kladovka-6c9ed-default-rtdb.europe-west1.firebasedatabase.app",
    // 1 = բաց են միայն v1 հերոսները, 2 = բաց են բոլոր 8-ը
    ACTIVE_RELEASE: 2,
    TURN_SECONDS: 20,       // այսքան վայրկյանից հետո ավտոմատ «Վահան»
    LEAVE_SECONDS: 60,      // այսքան ժամանակ կապի բացակայությունից հետո տեխնիկական հաղթանակ
  };
})(globalThis.KL ??= {});
