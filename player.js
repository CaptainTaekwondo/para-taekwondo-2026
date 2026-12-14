/* صفحة تسجيل اللاعب وإصدار بطاقة البطل — معاينة فورية + حفظ في Google Sheet/Drive عبر Apps Script (backend/players.gs)
   لاعب: يسجّل بياناته فقط. مدرب يشارك كلاعب: يسجّل بياناته ثم يضيف لاعبيه، ولكل لاعب كود وبطاقة. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const DEMO = typeof window.PTK_DEMO === "function";   // player.html?demo=1: سيرفر وهمي من demo-player.js
  const API = DEMO ? "demo" : (typeof CONFIG !== "undefined" && CONFIG.playerApi) || "";
  const AGE_DATE = (typeof CONFIG !== "undefined" && CONFIG.ageDate) || "2026-12-31";
  /* نوع اللاعب: para = بارا (PTP)، sup = لاعب داعم من غير تصنيف (PTS) */
  let ptype = "para";
  const isSup = () => ptype === "sup";
  const pfx = () => (isSup() ? "PTS-2026-" : "PTP-2026-");
  const typeOfCode = (c) => (/^PTS-/.test(String(c || "")) ? "sup" : "para");
  const W = 1584, H = 993, GOLD = "#f4cb55";

  /* ---------- بيانات ثابتة ---------- */
  const BELTS = [ // [id, عربي, English, لون, المستوى]
    ["white", "الأبيض", "White", "#ffffff", 1], ["yellow", "الأصفر", "Yellow", "#f2c91b", 1],
    ["green", "الأخضر", "Green", "#1e8e3e", 2], ["blue", "الأزرق", "Blue", "#1f4fb4", 2],
    ["red", "الأحمر", "Red", "#c41e2a", 3], ["black", "الأسود", "Black", "#0b0b0f", 3],
  ];
  const PARA = [
    ["P10", "الإعاقة البصرية", "Visual impairment"], ["P20", "الإعاقة الذهنية", "Intellectual impairment"],
    ["P31", "فئة عصبية أو حركية", "Neurological / motor"], ["P32", "فئة عصبية أو حركية", "Neurological / motor"],
    ["P33", "فئة عصبية أو حركية", "Neurological / motor"], ["P34", "فئة عصبية أو حركية", "Neurological / motor"],
    ["P40", "الإعاقة في الأطراف أو محدودية الحركة", "Limb impairment / limited movement"], ["P50", "مستخدمو الكراسي المتحركة", "Wheelchair users"],
    ["P60", "الصم أو الإعاقة السمعية", "Deaf / hearing impairment"], ["P70", "قِصار القامة", "Short stature"],
    ["NA", "لا أعرف / لم يُصنَّف بعد", "Not sure / not classified yet"],
  ];
  const AGES = [[8, "U8", "أقل من 8 سنوات", "Under 8"], [11, "U11", "أقل من 11 سنة", "Under 11"], [14, "U14", "أقل من 14 سنة", "Under 14"],
    [17, "U17", "أقل من 17 سنة", "Under 17"], [30, "U30", "أقل من 30 سنة", "Under 30"], [40, "U40", "أقل من 40 سنة", "Under 40"],
    [50, "U50", "أقل من 50 سنة", "Under 50"], [999, "O50", "أكثر من 50 سنة", "Over 50"]];
  const LVL_AR = ["", "الأول", "الثاني", "الثالث"];

  /* ---------- نصوص الواجهة ---------- */
  const T = {
    ar: {
      title: "تسجيل اللاعب وإصدار بطاقة البطل",
      lead: "املأ بيانات اللاعب وستظهر بطاقته أمامك فورًا. بعد الحفظ يحصل اللاعب على كوده الفريد وتحمّل البطاقة بصورة عالية الجودة.",
      sportland: "هذا تسجيل مبدئي لبيانات اللاعب وإصدار بطاقته. رفع فيديو المشاركة والتحكيم يتمّان عبر منظومة كابتن تايكوندو للتحكيم الرقمي CTJ بعد فتح رابطها رسميًا.",
      guideBtn: "شاهد شرح التسجيل مع مريم", guideT: "شرح التسجيل مع مريم", guideClose: "إغلاق", guideMin: "تصغير الفيديو", guideMax: "تكبير", guideBack: "رجوع 10 ثوانٍ ⏪", guideFwd: "⏩ تقديم 10 ثوانٍ", guideBackS: "10 ⏪", guideFwdS: "⏩ 10", guideWide: "↔ بالعرض", guideTall: "↕ بالطول",
      back: "العودة للموقع", lang: "English", choose: "اختر",
      titleSup: "تسجيل لاعب داعم وإصدار بطاقته", g2sup: "الحزام",
      typeT: "نوع اللاعب", typeHint: "اختر نوع اللاعب الذي ستسجّله.", typePara: "تسجيل لاعب بارا", typeParaHint: "للاعبين من أصحاب الهمم، مع رمز التصنيف.", typeSup: "تسجيل لاعب داعم", typeSupHint: "للاعبين المشاركين دعمًا لأصحاب الهمم، من غير تصنيف.",
      mineView: "عرض البطاقة", allBelts: "كل الأحزمة", allAges: "كل الفئات العمرية", ageL: "الفئة العمرية", mineSearchL: "ابحث عن لاعب", mineSearchPh: "ابحث بالكود أو الاسم أو النادي", mineResults: "النتائج: {n} من {t}", mineNoRes: "لا يوجد لاعب بهذا البحث.", idTip: "انقر على البطاقة للتعديل عليها", mineLoadPhoto: "جاري تحميل صورة اللاعب…", mineNoPhoto: "تعذّر تحميل صورة اللاعب.", mineAddP: "إضافة لاعبين بارا", mineAddS: "إضافة لاعبين داعمين", mineAll: "الكل", badgePara: "بارا", badgeSup: "داعم",
      modeT: "ماذا تريد أن تفعل؟", newId: "تسجيل جديد", newHint: "سجّل بيانات اللاعب لأول مرة واحصل على كوده وبطاقته.", editId: "تعديل بطاقة لاعب", editHint: "لديك كود اللاعب؟ عدّل بياناته أو صورته وأصدر بطاقته من جديد.",
      oneCard: "⚠️ تنبيه: يُسجَّل كل لاعب مرة واحدة فقط وببطاقة واحدة، وأي تسجيل مكرر لنفس اللاعب يُرفض. لتغيير بيانات اللاعب استخدم «تعديل بطاقة لاعب».",
      roleT: "مَن يسجّل؟", roleQ: "اختر صفتك في البطولة", rolePlayer: "لاعب", rolePlayerHint: "أسجّل بياناتي أنا فقط.", roleCoach: "مدرب", roleCoachHint: "أسجّل لاعبيّ، ويمكنني المشاركة أنا أيضًا كلاعب.", competeQ: "هل ستشارك أنت أيضًا كلاعب في البطولة؟", competeNo: "لا، سأسجّل لاعبيّ فقط", competeYes: "نعم، سأشارك كلاعب", g1coachOnly: "بياناتك كمدرب", eNoPlayers: "أضف لاعبًا واحدًا على الأقل.", doneCoachOnlyT: "تم تسجيل لاعبيك",
      gVideo: "فيديو المشاركة", video: "رابط فيديو المشاركة (يمكن إضافته لاحقًا)", videoHint: "ارفع الفيديو على قناتك في يوتيوب واجعله «عام» ليشاهده الجميع وتنتشر البطولة، ثم ضع رابطه هنا. يمكنك تركه الآن وإضافته لاحقًا من «تعديل بطاقة لاعب».",
      zAll: "تحديد الكل", zDl: "تحميل المحدد ({n}) ZIP", zMaking: "جاري تجهيز الملف…", zHint: "علّم على البطاقات اللي عايزها وحمّلها مرة واحدة، أو حمّل كل بطاقة لوحدها من PNG أو JPG.",
      aiBtn: "اصنع صورة لاعب احترافية من خلال AI ChatGPT", aiHint: "انسخ الأمر التالي، ثم الصقه في ChatGPT وأرسل صورة اللاعب عندما يطلبها.", aiCopy: "نسخ الأمر الاحترافي", aiGo: "انسخ واذهب مباشرة إلى ChatGPT", aiCopied: "تم النسخ ✓",
      gPromo: "المشاركة في الفيديو الترويجي (اختياري)", promoQ: "هل تريد المشاركة في الفيديو الترويجي للبطولة؟", promoQCoach: "هل تريد مشاركة لاعبيك في الفيديو الترويجي للبطولة؟", promoYes: "نعم", promoNo: "لا",
      promoHow: "صوّر اللاعب طوليًا ببدلة التايكوندو، وهو يقول شعار البطولة بصوت واضح: «أنا بطل… والأبطال لا يعرفون حدودًا». من غير كتابة أو ملصقات على الفيديو.",
      wa: "رقم واتساب للتواصل (إلزامي عند اختيار نعم)", eWa: "أدخل رقم واتساب صحيحًا مع رمز الدولة.", coachVid: "أرغب أن أشارك أنا أيضًا في الفيديو بصفتي المدرب",
      certNote: "🎓 بعد انتهاء البطولة وتجهيز تصميم شهادة المشاركة، يحصل كل لاعب مسجَّل على شهادة مشاركة بالكود الخاص به. احتفظ بالكود.",
      vClosed: "🔒 الخانة مغلقة مؤقتًا: لم يُفتح موعد إرسال الفيديوهات بعد. عند فتحه تضيف الرابط من «تعديل بطاقة لاعب» بالكود الخاص باللاعب.", vClosedPh: "تُفتح عند بدء موعد إرسال الفيديوهات",
      vChecking: "جاري التأكد من الرابط…", vOk: "✓ الرابط صالح. اضغط على الصورة لمشاهدة الفيديو والتأكد أنه الفيديو الصحيح.", vBadUrl: "هذا ليس رابط فيديو يوتيوب صحيحًا. انسخ الرابط من زر «مشاركة» في يوتيوب.", vMissing: "لم نجد هذا الفيديو. تأكد أنه منشور وأنه «عام» وليس «خاص» أو «مجدول».", vNet: "تعذّر التأكد من الرابط الآن. تحقق من الإنترنت.", eVideo: "صحّح رابط الفيديو أو امسحه واتركه لوقت لاحق.",
      consentCO: "أقرّ بصحة بيانات لاعبيّ، وبأنني مدربهم وحصلت على موافقتهم أو موافقة أولياء أمورهم على التسجيل واستخدام صورهم وبياناتهم لإصدار بطاقات البطل وفي تنظيم البطولة.",
      g1: "بيانات اللاعب", g1coach: "بياناتك كمدرب مشارك", g1added: "بيانات اللاعب الذي تضيفه", g2: "الحزام والتصنيف", g3: "التواصل وولي الأمر", g4: "صورة اللاعب", g4coach: "صورتك", g5: "الإقرار والحفظ",
      nameAr: "اسم اللاعب الكامل بالعربية", nameEn: "اسم اللاعب الكامل بالإنجليزية", nameArC: "اسمك الكامل بالعربية", nameEnC: "اسمك الكامل بالإنجليزية",
      gender: "الجنس", male: "ذكر", female: "أنثى", birth: "تاريخ الميلاد",
      ageCat: "الفئة العمرية (مبدئيًا): {c}", ageNote: "تُحسب الفئة حسب العمر في {d}، والحدود النهائية يعتمدها المنظمون.",
      countryAr: "الدولة بالعربية", countryEn: "الدولة بالإنجليزية",
      clubAr: "النادي أو الأكاديمية بالعربية (اختياري)", clubEn: "النادي أو الأكاديمية بالإنجليزية (اختياري)",
      belt: "لون الحزام", beltHint: "اختر لون الحزام الأساسي، ويشمل جميع درجاته. يُحدَّد المستوى تلقائيًا.", levelInfo: "المستوى {l}: فيديو المستوى {l}",
      para: "رمز تصنيف البارا", paraHint: "إن لم تكن تعرف الرمز اختر «لا أعرف / لم يُصنَّف بعد».",
      coach: "كود المدرب (اختياري)", coachHint: "آخر 4 أرقام من كود المدرب الظاهر على بطاقة المدرب، إن وُجد.", coachC: "كود بطاقتك كمدرب (اختياري)", coachHintC: "إن كانت لديك بطاقة مدرب، اكتب آخر 4 أرقام من كودها.",
      guardian: "اسم ولي الأمر", guardianHint: "مطلوب إذا كان عمر اللاعب أقل من 18 سنة.",
      email: "البريد الإلكتروني (إجباري)", emailHint: "يمكن استخدام نفس البريد لتسجيل أكثر من لاعب (مثل الإخوة).", eEmail: "أدخل بريدًا إلكترونيًا صحيحًا.",
      vLbl: "كود تأكيد البريد (6 أرقام)", vSend: "أرسل الكود", vResend: "إعادة الإرسال", vHint: "اضغط «أرسل الكود» وسيصلك كود على بريدك (تفقّد البريد المزعج أيضًا).", vSame: "أعدنا إرسال نفس الكود إلى بريدك، فأي رسالة منهم تنفع. أدخله هنا (صالح 10 دقائق).", vSent: "تم إرسال الكود إلى بريدك. أدخله هنا (صالح 10 دقائق).", vReq: "أدخل كود التأكيد المرسل إلى بريدك.", vBad: "الكود غير صحيح.", vExp: "انتهت صلاحية الكود. اطلب كودًا جديدًا.", vWait: "انتظر دقيقة قبل طلب كود جديد.", vQuota: "تعذّر الإرسال حاليًا بسبب كثرة الطلبات. حاول لاحقًا.", vMail: "تعذّر إرسال الكود لهذا البريد. تأكد من صحته.",
      phone: "رقم الهاتف (إجباري، مع رمز الدولة)", ePhone: "اختر رمز الدولة وأدخل رقم هاتف صحيحًا.", mineAdd: "إضافة لاعبين", mineDel: "إزالة", mineDelQ: "هل تريد إزالة اللاعب «{name}» من البطولة؟", mineB: "لاعبيني", mineBH: "للمدربين: اعرض لاعبيك وعدّلهم أو أزلهم أو أضف لاعبين جددًا بكود بطاقتك.", mineT: "لاعبيني", mineHint: "ادخل بكود بطاقة المدرب أو هاتفك أو بريدك مع كلمة المرور. تظهر هنا اللاعبون الذين سجلتهم.", mineCode: "كود بطاقة المدرب (آخر 4 أرقام فقط)", mineShow: "عرض لاعبيني", mineReq: "أدخل آخر 4 أرقام من الكود والهاتف والبريد.", mineNF: "لا توجد بطاقة مدرب بهذه البيانات. تأكد من الكود والهاتف والبريد.", mineWait: "محاولات كثيرة. حاول مرة أخرى بعد 15 دقيقة.", mineNone: "لا يوجد لاعبون مسجلون بهذا البريد وكود البطاقة.", mineCount: "عدد اللاعبين: {n}", mineEdit: "تعديل", mineDl: "تحميل البطاقة", mineNoCard: "البطاقة غير محفوظة بعد", coachSaved: "تم ملء بياناتك المحفوظة على هذا الجهاز.", coachForget: "مسح البيانات المحفوظة", remember: "احفظ بياناتي على هذا الجهاز لتسهيل التسجيل في المرة القادمة", saveNext: "حفظ مؤقت وإضافة اللاعب التالي", saveNote: "هذا الحفظ داخل الصفحة فقط، ولا يُسجَّل اللاعبون إلا بعد الضغط على زر الحفظ النهائي في أسفل الصفحة.", editP: "تعديل", pNoName: "لاعب بدون اسم", addClub: "أضف ناديًا آخر", addClubHint: "إذا كنت تدرّب في أكثر من نادٍ أضفها هنا، ثم اختر النادي الذي تشارك باسمه أنت وكل لاعب.", clubPick: "نادي اللاعب", clubPickSelf: "النادي الذي تشارك باسمه", clubPickPh: "اختر النادي", eClubPick: "اختر النادي من القائمة.", dialPick: "رمز الدولة", dialHint: "الرمز يتحدد حسب الدولة، ولو رقمك من دولة أخرى غيّره من القائمة.",
      photo: "اختر صورة واضحة للاعب", photoC: "اختر صورة شخصية واضحة", photoHint: "صورة بوجه واضح وخلفية بسيطة. اسحب الصورة داخل الإطار بإصبعك أو بالماوس لضبطها، وكبّرها بإصبعين أو بعجلة الماوس.", zoom: "تكبير الصورة",
      consent: "أقرّ بصحة البيانات، وبأنني اللاعب أو ولي أمره، وأوافق على استخدام صورة اللاعب وبياناته لإصدار بطاقة البطل وفي تنظيم البطولة.",
      consentC: "أقرّ بصحة بياناتي وبيانات لاعبيّ، وأوافق على استخدام صورتي وبياناتي لإصدار بطاقة البطل وفي تنظيم البطولة، وأقرّ بأنني حصلت على موافقة لاعبيّ أو أولياء أمورهم على تسجيلهم واستخدام صورهم وبياناتهم.",
      consentA: "أقرّ بصحة بيانات هذا اللاعب، وبأنني مدربه وحصلت على موافقته أو موافقة ولي أمره على التسجيل واستخدام صورته وبياناته لإصدار بطاقة البطل وفي تنظيم البطولة.",
      submit: "احفظ البيانات وأصدر البطاقة", submitEdit: "احفظ التعديلات وأصدر البطاقة", saving: "جاري الحفظ…", mineOpening: "جاري فتح بيانات اللاعب…",
      previewNote: "هذه معاينة حيّة. يظهر الكود الفريد بعد الحفظ.",
      demo: "وضع المعاينة: لم يُربط الحفظ بعد، لذلك لن تُسجَّل البيانات. البطاقة قابلة للتحميل للتجربة فقط.",
      doneT: "تم تسجيل اللاعب", doneEditT: "تم تحديث البيانات", doneCode: "كود اللاعب", keep: "احتفظ بالكود، فهو رقم اللاعب في البطولة.",
      dlPng: "تحميل البطاقة PNG", dlJpg: "تحميل JPG", another: "تسجيل جديد",
      gPlayers: "لاعبوك", playersHint: "أضف بيانات كل لاعب تدرّبه، ويحصل كل لاعب على كوده وبطاقته عند الحفظ. الدولة والنادي والبريد والهاتف تؤخذ من بياناتك.", addP: "إضافة لاعبين", remove: "حذف", showCard: "عرض البطاقة", playerN: "لاعب {n}", tabMe: "بطاقتك", addedT: "بطاقات لاعبيك", doneCoachT: "تم تسجيلك وتسجيل لاعبيك", savedOf: "تم حفظ {a} من {b} لاعبين.",
      driveOk: "تم حفظ نسخة من البطاقة لدى الإدارة.", driveWait: "جاري حفظ نسخة من البطاقة…", driveFail: "تعذّر حفظ نسخة البطاقة تلقائيًا، لكن البيانات سُجّلت.",
      vrHint: "اختر: هل أنت لاعب أم مدرب؟", vrPlayer: "🥋 لاعب", vrPlayerH: "ادخل بكودك وأرسل رابط فيديوك.", vrCoach: "🧑‍🏫 مدرب", vrCoachH: "ادخل بكود بطاقتك واختر لاعبيك واحدًا واحدًا.",
      vcHint: "ادخل بكود بطاقة المدرب أو هاتفك أو بريدك مع كلمة المرور. تظهر لك أكواد لاعبيك لتضيف رابط فيديو كل لاعب.", vcBtn: "عرض لاعبيّ", vcPick: "اضغط على كود اللاعب لإضافة رابط فيديوه.",
      vcCount: "تم حفظ فيديو {a} من {b} لاعب", vcEmpty: "لا يوجد لاعبون مسجلون بكود بطاقتك.", vcHas: "✓ تم الحفظ (اضغط للتعديل)", vcNone: "بدون فيديو بعد", vcSavedN: "✓ تم حفظ فيديو {c}. اختر اللاعب التالي.", vcFinish: "حفظ وتأكيد", vcOut: "خروج",
      vcSumOk: "✓ تم حفظ وتأكيد فيديوهات جميع اللاعبين ({n}). يمكنك تعديل أي رابط من هنا حتى إغلاق باب إرسال الفيديوهات.", vcSumMiss: "تم حفظ {a} من {b}. لم يُضف فيديو لـ: {l}. يمكنك إضافتها حتى إغلاق باب إرسال الفيديوهات.",
      vfNoneS: "بدون فيديو", vfDoneS: "تم الحفظ", vfBackList: "رجوع للقائمة", vfEdit: "تعديل رابط الفيديو", vfEnded: "🔒 انتهى موعد إرسال الفيديوهات.",
      vlT: "إرسال الفيديو", vlHint: "ادخل بكود اللاعب أو الهاتف أو البريد مع كلمة المرور. وبعد الدخول تظهر خانة رابط الفيديو.", vlBtn: "تأكيد البيانات",
      vfClosed: "🔒 لم يُفتح موعد إرسال الفيديوهات بعد. عند فتحه ادخل من نفس الزر وضع رابط الفيديو.", vfCode: "كود اللاعب", vfLink: "رابط فيديو يوتيوب", vfSave: "حفظ الفيديو", vfSaved: "✓ تم حفظ رابط الفيديو.", vfNeed: "ضع رابط فيديو يوتيوب سليمًا وانتظر ظهور علامة ✓ قبل الحفظ.", vfOther: "لاعب آخر",
      lkT: "تعديل بطاقة لاعب", lkHint: "ادخل بكود اللاعب أو الهاتف أو البريد مع كلمة المرور. وبعد الدخول تُفتح صفحة تعديل البطاقة.", lkPhone: "رقم الهاتف المسجَّل", lkEmail: "البريد الإلكتروني", lkCode: "كود اللاعب (آخر 4 أرقام فقط)", lkBtn: "عرض البيانات", lkBack: "رجوع",
      eNotFound: "لم نجد تسجيلًا بهذه البيانات. تأكد من كتابتها كما سجّلت.", eLk: "أدخل رقم الهاتف والبريد الإلكتروني والكود.", editBadge: "وضع التعديل: عدّل ما تريد ثم احفظ لإصدار البطاقة من جديد.",
      au_id: "الكود أو رقم الهاتف أو البريد أو الاسم", au_pass: "كلمة المرور", au_go: "دخول", au_first: "نسيت كلمة المرور؟",
      au_firstHint: "نرسل كود تأكيد من 6 أرقام إلى البريد المسجَّل، ثم تختار كلمة مرور جديدة.",
      au_cardL: "أول دخول ومعاك كود البطاقة بس؟", au_cardBack: "رجوع للدخول بكلمة المرور", au_cardEmail: "الإيميل اللي سجّلت بيه", au_cardHint: "اكتب الإيميل اللي سجّلت بيه في الخانة الأولى فوق، واختار نوع البطاقة، واكتب آخر 4 أرقام من كودها.", au_c4: "آخر 4 أرقام", au_cardGo: "متابعة", au_tPara: "بارا", au_tSup: "داعم", aeCard: "اكتب الإيميل اللي سجّلت بيه فوق، و4 أرقام من كود البطاقة.", aeCardBad: "الإيميل ونوع البطاقة وآخر 4 أرقام مش مطابقين لبطاقة مسجّلة من غير كلمة مرور. راجعهم، ولو عندك كلمة مرور ادخل بيها.", au_fpHint: "أهلًا! اختار كلمة مرور لحسابك واكتبها مرتين. بعد كده تدخل بالبريد أو الهاتف + كلمة المرور.",
      pLbl: "كلمة المرور (6 أحرف على الأقل)", p2Lbl: "أعد كتابة كلمة المرور", pHint: "هتدخل بيها المرات الجاية مع بريدك أو رقم هاتفك.",
      aeExists: "يوجد حساب بهذا البريد أو الهاتف بالفعل. ادخل بكلمة المرور.", aeCardHasPass: "الحساب ده عليه كلمة مرور بالفعل (عملتها قبل كده). ادخل بيها، ولو نسيتها دوس «رجوع للدخول بكلمة المرور» واختار «نسيت كلمة المرور؟».", aeHasPass: "عندك كلمة مرور بالفعل. ادخل بيها، أو اضغط «نسيت كلمة المرور؟».", aeFpExp: "انتهت المهلة. اكتب كود بطاقتك مرة أخرى.",
      au_send: "إرسال كود التأكيد", au_sent: "أرسلنا الكود إلى {e}", au_resend: "إعادة الإرسال ({s})", au_vcode: "كود التأكيد (من البريد)",
      au_new: "كلمة المرور الجديدة (6 أحرف على الأقل)", au_new2: "أعد كتابة كلمة المرور", au_save: "حفظ والدخول",      aeNeed: "اكتب بيانات الدخول وكلمة المرور.", aeNoPass: "لم تُنشئ كلمة مرور بعد. اضغط «أول دخول ومعاك كود البطاقة بس؟» تحت.", aeBad: "كلمة المرور غير صحيحة.",
      aeAmb: "أكثر من حساب بهذه البيانات. ادخل بالكود بدلًا منها.", aeWait: "محاولات كثيرة. انتظر 15 دقيقة ثم حاول مرة أخرى.", aeWeak: "كلمة المرور يجب أن تكون من 6 إلى 64 حرفًا.",
      aeMis: "كلمتا المرور غير متطابقتين.", aeVexp: "انتهت صلاحية الكود. اطلب كودًا جديدًا.", aeVbad: "كود التأكيد غير صحيح.", aeSess: "انتهت الجلسة. سجّل الدخول بكلمة المرور تاني.",
      aeTypeC: "هذا الحساب ليس حساب مدرب. ادخل بكود بطاقة المدرب.", aeTypeP: "هذا الحساب ليس حساب لاعب. ادخل بكود اللاعب.",
      eName: "اكتب الاسم الكامل (حرفان على الأقل).", eNameAr: "اكتب الاسم بالحروف العربية.", eNameEn: "اكتب الاسم بالحروف الإنجليزية.",
      eReq: "هذا الحقل مطلوب.", eBirth: "أدخل تاريخ ميلاد صحيحًا.", eCoach: "اكتب 4 أرقام فقط.", eGuardian: "اكتب اسم ولي الأمر لأن عمر اللاعب أقل من 18 سنة.",
      ePhoto: "أضف صورة اللاعب.", eConsent: "يلزم الإقرار للمتابعة.", eDup: "هذا اللاعب مسجّل مسبقًا بالكود {code}. استخدم «تعديل بطاقة لاعب».",
      eNet: "تعذّر الاتصال بالخادم. تحقق من الإنترنت وحاول مرة أخرى.", eSrv: "حدث خطأ أثناء الحفظ. حاول مرة أخرى بعد قليل.", eImg: "تعذّر قراءة هذه الصورة. جرّب صورة JPG أو PNG.",
      phName: "اسم اللاعب الكامل", phClub: "اسم النادي أو الأكاديمية",
      lblLevel: "المستوى", lblAge: "الفئة", lblPara: "التصنيف", lblCountry: "الدولة", lblClub: "النادي",
    },
    en: {
      title: "Player Registration & Champion Card",
      lead: "Fill in the player's details and the card appears live. After saving, the player gets a unique code and a high-quality card to download.",
      sportland: "This is the initial registration of the player's details and card. Uploading the performance video and judging take place on the CTJ – Captain Taekwondo Digital Judging System once its link is officially opened.",
      guideBtn: "Watch the registration guide (Arabic)", guideT: "Registration guide with Mariam", guideClose: "Close", guideMin: "Minimize video", guideMax: "Enlarge", guideBack: "⏪ Back 10 seconds", guideFwd: "Forward 10 seconds ⏩", guideBackS: "⏪ 10", guideFwdS: "10 ⏩", guideWide: "↔ Landscape", guideTall: "↕ Portrait",
      back: "Back to site", lang: "عربي", choose: "Choose",
      titleSup: "Supporting Player Registration & Card", g2sup: "Belt",
      typeT: "Player type", typeHint: "Choose the type of player you are registering.", typePara: "Register a para player", typeParaHint: "For players of determination, with a classification code.", typeSup: "Register a supporting player", typeSupHint: "For players taking part in support of people of determination, no classification.",
      mineView: "View card", allBelts: "All belts", allAges: "All age groups", ageL: "Age group", mineSearchL: "Search for a player", mineSearchPh: "Search by code, name or club", mineResults: "Results: {n} of {t}", mineNoRes: "No player matches this search.", idTip: "Tap the card to edit it", mineLoadPhoto: "Loading the player photo…", mineNoPhoto: "Could not load the player photo.", mineAddP: "Add para players", mineAddS: "Add supporting players", mineAll: "All", badgePara: "Para", badgeSup: "Supporter",
      modeT: "What would you like to do?", newId: "New registration", newHint: "Register the player for the first time and get the code and card.", editId: "Edit a player card", editHint: "Have the player's code? Update the details or photo and re-issue the card.",
      oneCard: "⚠️ Notice: each player registers once only, with one card; any duplicate registration of the same player is rejected. To change a player's details use “Edit a player card”.",
      roleT: "Who is registering?", roleQ: "Choose your role in the championship", rolePlayer: "Player", rolePlayerHint: "I register my own details only.", roleCoach: "Coach", roleCoachHint: "I register my players, and I can compete as a player too.", competeQ: "Will you also compete as a player?", competeNo: "No, I only register my players", competeYes: "Yes, I will compete as a player", g1coachOnly: "Your details as the coach", eNoPlayers: "Add at least one player.", doneCoachOnlyT: "Your players are registered",
      gVideo: "Performance video", video: "Performance video link (can be added later)", videoHint: "Upload the video to your YouTube channel and set it to “Public” so everyone can watch it and the championship spreads, then paste its link here. You can leave it for now and add it later from “Edit a player card”.",
      zAll: "Select all", zDl: "Download selected ({n}) ZIP", zMaking: "Preparing the file…", zHint: "Tick the cards you want and download them in one file, or download each card on its own as PNG or JPG.",
      aiBtn: "Create a professional athlete photo with ChatGPT AI", aiHint: "Copy the prompt below, paste it into ChatGPT and send the athlete's photo when asked.", aiCopy: "Copy the professional prompt", aiGo: "Copy & go to ChatGPT", aiCopied: "Copied ✓",
      gPromo: "Promo video participation (optional)", promoQ: "Would you like to appear in the championship promo video?", promoQCoach: "Would you like your players to appear in the championship promo video?", promoYes: "Yes", promoNo: "No",
      promoHow: "Film the athlete vertically in the Taekwondo uniform, clearly saying the championship slogan: “I am a champion… and champions know no limits”. No text or stickers on the video.",
      wa: "WhatsApp number (required if Yes)", eWa: "Enter a valid WhatsApp number with country code.", coachVid: "I would also like to appear in the video as the coach",
      certNote: "🎓 After the championship, once the participation certificate design is ready, every registered player gets a participation certificate with their code. Keep the code.",
      vClosed: "🔒 Temporarily closed: video submission has not opened yet. When it opens, add the link from “Edit a player card” using the player's code.", vClosedPh: "Opens when video submission starts",
      vChecking: "Checking the link…", vOk: "✓ The link works. Click the image to watch the video and make sure it is the right one.", vBadUrl: "This is not a valid YouTube video link. Copy it from the “Share” button on YouTube.", vMissing: "We could not find this video. Make sure it is published as “Public”, not “Private” or “Scheduled”.", vNet: "Could not check the link right now. Check your connection.", eVideo: "Fix the video link, or clear it and add it later.",
      consentCO: "I confirm my players' details are correct, that I am their coach, and that I have their or their guardians' consent to register them and to use their photos and details for the champion cards and the championship.",
      g1: "Player details", g1coach: "Your details as a competing coach", g1added: "Details of the player you are adding", g2: "Belt & classification", g3: "Contact & guardian", g4: "Player photo", g4coach: "Your photo", g5: "Declaration & save",
      nameAr: "Player full name (Arabic)", nameEn: "Player full name (English)", nameArC: "Your full name (Arabic)", nameEnC: "Your full name (English)",
      gender: "Gender", male: "Male", female: "Female", birth: "Date of birth",
      ageCat: "Age category (provisional): {c}", ageNote: "Calculated from the age on {d}; the final limits are set by the organisers.",
      countryAr: "Country (Arabic)", countryEn: "Country (English)",
      clubAr: "Club / Academy (Arabic, optional)", clubEn: "Club / Academy (English, optional)",
      belt: "Belt colour", beltHint: "Choose the main belt colour (all its grades). The level is set automatically.", levelInfo: "Level {l}: level {l} video",
      para: "Para classification code", paraHint: "If you don't know the code, choose “Not sure / not classified yet”.",
      coach: "Coach code (optional)", coachHint: "The last 4 digits of the code on the coach's ID card, if any.", coachC: "Your coach card code (optional)", coachHintC: "If you have a coach ID card, enter the last 4 digits of its code.",
      guardian: "Guardian's name", guardianHint: "Required if the player is under 18.",
      email: "Email (required)", emailHint: "The same email can register more than one player (e.g. siblings).", eEmail: "Enter a valid email address.",
      vLbl: "Email verification code (6 digits)", vSend: "Send code", vResend: "Resend", vHint: "Press “Send code” and we will email you a code (check spam too).", vSame: "We resent the same code to your email, so any of the messages works. Enter it here (valid 10 minutes).", vSent: "Code sent to your email. Enter it here (valid 10 minutes).", vReq: "Enter the verification code sent to your email.", vBad: "Incorrect code.", vExp: "The code has expired. Request a new one.", vWait: "Please wait a minute before requesting another code.", vQuota: "Sending is temporarily unavailable. Try again later.", vMail: "Could not send a code to this email. Check that it is correct.",
      phone: "Phone number (required, with country code)", ePhone: "Choose the country code and enter a valid phone number.", mineAdd: "Add players", mineDel: "Remove", mineDelQ: "Remove the player \"{name}\" from the championship?", mineB: "My players", mineBH: "For coaches: view, edit or remove your players, or add new ones with your card code.", mineT: "My players", mineHint: "Sign in with your coach card code, phone or email and your password. The players you registered appear here.", mineCode: "Coach card code (last 4 digits only)", mineShow: "Show my players", mineReq: "Enter the last 4 digits of the code, the phone and the email.", mineNF: "No coach card matches these details. Check the code, phone and email.", mineWait: "Too many attempts. Try again in 15 minutes.", mineNone: "No players are registered with this email and card code.", mineCount: "Players: {n}", mineEdit: "Edit", mineDl: "Download card", mineNoCard: "Card not saved yet", coachSaved: "Your saved details on this device were filled in.", coachForget: "Delete saved details", remember: "Save my details on this device to make the next registration easier", saveNext: "Save for now and add the next player", saveNote: "This keeps the player on this page only. Players are registered only after you press the final save button at the bottom of the page.", editP: "Edit", pNoName: "Unnamed player", addClub: "Add another club", addClubHint: "If you coach at more than one club, add them here, then choose the club you and each player will compete for.", clubPick: "Player's club", clubPickSelf: "The club you compete for", clubPickPh: "Choose the club", eClubPick: "Choose a club from the list.", dialPick: "Country code", dialHint: "The code follows your country. If your number is from another country, change it in the list.",
      photo: "Choose a clear photo of the player", photoC: "Choose a clear profile photo", photoHint: "Clear face, simple background. Drag the photo inside the frame with your finger or mouse to adjust it; pinch or scroll to zoom.", zoom: "Zoom",
      consent: "I confirm the data is correct, that I am the player or the player's guardian, and agree to the use of the player's photo and details to issue the champion card and run the championship.",
      consentC: "I confirm my details and my players' details are correct, agree to the use of my photo and details for the champion card and the championship, and confirm I have my players' or their guardians' consent to register them and use their photos and details.",
      consentA: "I confirm this player's data is correct, that I am the player's coach, and that I have the player's or guardian's consent to register and to use the player's photo and details for the champion card and the championship.",
      submit: "Save & issue the card", submitEdit: "Save changes & re-issue the card", saving: "Saving…", mineOpening: "Opening player details…",
      previewNote: "Live preview. The unique code appears after saving.",
      demo: "Preview mode: saving is not connected yet, so nothing is recorded. The card can be downloaded for testing only.",
      doneT: "The player is registered", doneEditT: "The details are updated", doneCode: "Player code", keep: "Keep this code — it is the player's championship number.",
      dlPng: "Download card (PNG)", dlJpg: "Download JPG", another: "New registration",
      gPlayers: "Your players", playersHint: "Add the details of each player you coach; every player gets a code and a card when you save. Country, club, email and phone are taken from your details.", addP: "Add players", remove: "Remove", showCard: "Show card", playerN: "Player {n}", tabMe: "Your card", addedT: "Your players' cards", doneCoachT: "You and your players are registered", savedOf: "{a} of {b} players saved.",
      driveOk: "A copy of the card was saved with the organisers.", driveWait: "Saving a copy of the card…", driveFail: "Could not store the card copy automatically, but the details are registered.",
      vrHint: "Are you a player or a coach?", vrPlayer: "🥋 Player", vrPlayerH: "Sign in with your code and send your video link.", vrCoach: "🧑‍🏫 Coach", vrCoachH: "Sign in with your card code and pick your players one by one.",
      vcHint: "Sign in with your coach card code, phone or email and your password. Your players' codes appear so you can add each video link.", vcBtn: "Show my players", vcPick: "Tap a player code to add that player's video link.",
      vcCount: "Videos saved for {a} of {b} players", vcEmpty: "No players are registered under your card code.", vcHas: "✓ Saved (tap to edit)", vcNone: "No video yet", vcSavedN: "✓ Video for {c} saved. Pick the next player.", vcFinish: "Save and confirm", vcOut: "Sign out",
      vcSumOk: "✓ Videos for all players ({n}) are saved and confirmed. You can edit any link from here until video submission closes.", vcSumMiss: "Saved {a} of {b}. No video yet for: {l}. You can add them until video submission closes.",
      vfNoneS: "No video", vfDoneS: "Saved", vfBackList: "Back to the list", vfEdit: "Edit video link", vfEnded: "🔒 The video submission period has ended.",
      vlT: "Send the video", vlHint: "Sign in with the player code, phone or email and your password. Then the video link field appears.", vlBtn: "Verify",
      vfClosed: "🔒 The video submission period has not opened yet. When it opens, come back through the same button and add the link.", vfCode: "Player code", vfLink: "YouTube video link", vfSave: "Save video", vfSaved: "✓ Video link saved.", vfNeed: "Enter a valid YouTube link and wait for the ✓ before saving.", vfOther: "Another player",
      lkT: "Edit a player card", lkHint: "Sign in with the player code, phone or email and your password. Then the card edit page opens.", lkPhone: "Registered phone number", lkEmail: "Email", lkCode: "Player code (last 4 digits only)", lkBtn: "Show details", lkBack: "Back",
      eNotFound: "No registration found with these details. Check them as you registered.", eLk: "Enter the phone number, email and code.", editBadge: "Edit mode: change what you need, then save to re-issue the card.",
      au_id: "Code, phone, email or name", au_pass: "Password", au_go: "Sign in", au_first: "Forgot your password?",
      au_firstHint: "We send a 6-digit code to the registered email, then you choose a new password.",
      au_cardL: "First sign-in with only your card code?", au_cardBack: "Back to password sign-in", au_cardEmail: "The email you registered with", au_cardHint: "Type the email you registered with in the first field above, choose the card type, and type the last 4 digits of its code.", au_c4: "Last 4 digits", au_cardGo: "Continue", au_tPara: "Para", au_tSup: "Supporter", aeCard: "Type your registered email above and the 4 digits of your card code.", aeCardBad: "The email, card type and last 4 digits do not match a registered card without a password. Check them, or sign in with your password if you have one.", au_fpHint: "Welcome! Choose a password for your account and type it twice. Next time sign in with your email or phone + password.",
      pLbl: "Password (at least 6 characters)", p2Lbl: "Confirm password", pHint: "You'll sign in with it next time using your email or phone.",
      aeExists: "An account with this email or phone already exists. Sign in with your password.", aeCardHasPass: "This account already has a password (you set it before). Sign in with it, or if you forgot it tap \"Back to password sign-in\" and choose \"Forgot your password?\".", aeHasPass: "You already have a password. Sign in with it, or tap \"Forgot your password?\".", aeFpExp: "Time ran out. Type your card code again.",
      au_send: "Send verification code", au_sent: "Code sent to {e}", au_resend: "Resend ({s})", au_vcode: "Verification code (from email)",
      au_new: "New password (at least 6 characters)", au_new2: "Repeat the password", au_save: "Save and sign in",      aeNeed: "Enter your sign-in details and password.", aeNoPass: "You have not set a password yet. Tap \"First sign-in with only your card code?\" below.", aeBad: "Wrong password.",
      aeAmb: "More than one account matches. Sign in with your code instead.", aeWait: "Too many attempts. Wait 15 minutes and try again.", aeWeak: "The password must be 6 to 64 characters.",
      aeMis: "The passwords do not match.", aeVexp: "The code has expired. Request a new one.", aeVbad: "Wrong verification code.", aeSess: "Session ended. Please sign in with your password again.",
      aeTypeC: "This is not a coach account. Sign in with the coach card code.", aeTypeP: "This is not a player account. Sign in with the player code.",
      eName: "Enter the full name (2+ characters).", eNameAr: "Write the name in Arabic letters.", eNameEn: "Write the name in English letters.",
      eReq: "This field is required.", eBirth: "Enter a valid date of birth.", eCoach: "Enter 4 digits only.", eGuardian: "Enter the guardian's name, as the player is under 18.",
      ePhoto: "Add the player's photo.", eConsent: "Please accept to continue.", eDup: "This player is already registered with code {code}. Use “Edit a player card”.",
      eNet: "Could not reach the server. Check your connection and retry.", eSrv: "Something went wrong while saving. Please try again shortly.", eImg: "This image could not be read. Try a JPG or PNG.",
      phName: "Player Full Name", phClub: "Club / Academy Name",
      lblLevel: "Level", lblAge: "Category", lblPara: "Class", lblCountry: "Country", lblClub: "Club",
    },
  };
  let lang = "ar";
  try { lang = localStorage.getItem("lang") === "en" ? "en" : "ar"; } catch (e) {}
  const t = (k) => T[lang][k] || T.ar[k] || k;

  /* ---------- الدول (عربي ↔ إنجليزي) ---------- */
  const COUNTRIES = [
    ["مصر","Egypt"],["السعودية","Saudi Arabia"],["الإمارات","United Arab Emirates"],["الكويت","Kuwait"],["قطر","Qatar"],["البحرين","Bahrain"],["عُمان","Oman"],["اليمن","Yemen"],
    ["العراق","Iraq"],["سوريا","Syria"],["لبنان","Lebanon"],["الأردن","Jordan"],["فلسطين","Palestine"],["ليبيا","Libya"],["تونس","Tunisia"],["الجزائر","Algeria"],
    ["المغرب","Morocco"],["موريتانيا","Mauritania"],["السودان","Sudan"],["جنوب السودان","South Sudan"],["الصومال","Somalia"],["جيبوتي","Djibouti"],["جزر القمر","Comoros"],
    ["تركيا","Turkey"],["إيران","Iran"],["باكستان","Pakistan"],["أفغانستان","Afghanistan"],["الهند","India"],["بنغلاديش","Bangladesh"],["إندونيسيا","Indonesia"],["ماليزيا","Malaysia"],
    ["كوريا الجنوبية","South Korea"],["اليابان","Japan"],["الصين","China"],["الفلبين","Philippines"],["تايلاند","Thailand"],["فيتنام","Vietnam"],["أوزبكستان","Uzbekistan"],["كازاخستان","Kazakhstan"],
    ["روسيا","Russia"],["أوكرانيا","Ukraine"],["ألمانيا","Germany"],["فرنسا","France"],["إيطاليا","Italy"],["إسبانيا","Spain"],["المملكة المتحدة","United Kingdom"],["هولندا","Netherlands"],
    ["السويد","Sweden"],["تركمانستان","Turkmenistan"],["أذربيجان","Azerbaijan"],["نيجيريا","Nigeria"],["السنغال","Senegal"],["كينيا","Kenya"],["إثيوبيا","Ethiopia"],["جنوب أفريقيا","South Africa"],
    ["الولايات المتحدة","United States"],["كندا","Canada"],["البرازيل","Brazil"],["المكسيك","Mexico"],["أستراليا","Australia"],
  ];
  const byAr = new Map(COUNTRIES.map(([a, e]) => [a, e])), byEn = new Map(COUNTRIES.map(([a, e]) => [e.toLowerCase(), a]));
  const DIAL = { "egypt": "20", "saudi arabia": "966", "united arab emirates": "971", "kuwait": "965", "qatar": "974", "bahrain": "973", "oman": "968", "yemen": "967",
    "iraq": "964", "syria": "963", "lebanon": "961", "jordan": "962", "palestine": "970", "libya": "218", "tunisia": "216", "algeria": "213",
    "morocco": "212", "mauritania": "222", "sudan": "249", "south sudan": "211", "somalia": "252", "djibouti": "253", "comoros": "269",
    "turkey": "90", "iran": "98", "pakistan": "92", "afghanistan": "93", "india": "91", "bangladesh": "880", "indonesia": "62", "malaysia": "60",
    "south korea": "82", "japan": "81", "china": "86", "philippines": "63", "thailand": "66", "vietnam": "84", "uzbekistan": "998", "kazakhstan": "7",
    "russia": "7", "ukraine": "380", "germany": "49", "france": "33", "italy": "39", "spain": "34", "united kingdom": "44", "netherlands": "31",
    "sweden": "46", "turkmenistan": "993", "azerbaijan": "994", "nigeria": "234", "senegal": "221", "kenya": "254", "ethiopia": "251", "south africa": "27",
    "united states": "1", "canada": "1", "brazil": "55", "mexico": "52", "australia": "61" };

  /* ---------- الأصول ---------- */
  const IMG = {};
  const loadImg1 = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const loadImg = (src) => loadImg1(src).catch(() => loadImg1(src + (src.startsWith("data:") || src.startsWith("blob:") ? "" : "?r=" + Date.now())));
  /* صور الكارت تتحمّل بعد ما الصفحة نفسها تظهر، عشان ما تزاحمش الخطوط والتصميم */
  const pageLoaded = document.readyState === "complete" ? Promise.resolve() : new Promise((r) => addEventListener("load", r, { once: true }));
  const assetsReady = pageLoaded.then(() => Promise.all([
    loadImg("assets/card/frame.webp").then((i) => (IMG.frame = i)),
    loadImg("assets/card/logo.webp").then((i) => (IMG.logo = i)),
    loadImg("assets/card/plaque-champion.webp").then((i) => (IMG.plaque = i)),
    loadImg("assets/card/slogan.webp").then((i) => (IMG.slogan = i)),
    loadImg("assets/card/divider.webp").then((i) => (IMG.divider = i)),
  ].map((p) => p.catch(() => {}))));
  const fontsReady = Promise.all(["800 48px Cairo", "700 28px Cairo", "600 20px Cairo"].map((f) => document.fonts.load(f, "أAa").catch(() => {}))).then(() => document.fonts.ready);

  /* ---------- حالة الصفحة ----------
     subject = صاحب بطاقة: main (الحقول الأساسية) أو block (لاعب يضيفه المدرب) */
  const newRid = () => { try { return crypto.randomUUID(); } catch (e) { return "r" + Date.now() + Math.random().toString(16).slice(2); } };
  const mkSub = (kind, el) => ({ kind, el, photo: null, zoom: 1, ox: 0, oy: 0, code: "", rid: newRid(), final: false, err: "" });
  const main = mkSub("main", null);
  const blocks = [];
  let active = main, mode = "new", editCode = "", role = "player", compete = false;
  const coachOnly = () => role === "coach" && !compete && mode !== "edit";   // مدرب لا يشارك: يسجّل لاعبيه فقط
  const sess = { token: "", email: "" };
  let fromMine = false;   // فتح التسجيل من صفحة «لاعبيني»: المدرب يضيف لاعبين فقط
  const F = {};
  ["nameAr", "nameEn", "countryAr", "countryEn", "clubAr", "clubEn", "birth", "belt", "para", "coach", "guardian", "email", "phone", "pass", "pass2"].forEach((k) => (F[k] = $("#f_" + k)));
  const canvas = $("#card"), ctx = canvas.getContext("2d");
  canvas.width = W; canvas.height = H;
  const INHERIT = ["countryAr", "countryEn", "clubAr", "clubEn"];

  /* الاسم الإنجليزي تلقائيًا من العربي: يُملأ فقط لو فاضي أو لسه بقيمة التحويل التلقائي السابقة (أي تعديل يدوي بيوقفه) */
  const autoEn = new WeakMap();
  document.addEventListener("input", (e) => {
    const a = e.target;
    if (!a || !window.ar2en) return;
    let en = null;
    if (a.id === "f_nameAr") en = F.nameEn;
    else if (a.dataset && a.dataset.k === "nameAr") { for (let p = a.parentElement; p && !en; p = p.parentElement) en = p.querySelector("[data-k=nameEn]"); }
    if (!en) return;
    if (en.value.trim() === "" || en.value === autoEn.get(en)) {
      const v = window.ar2en(a.value);
      en.value = v; autoEn.set(en, v);
      en.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });

  /* ---------- حسابات ---------- */
  function ageOf(birth) {
    if (!birth) return null;
    const b = new Date(birth + "T00:00:00"), d = new Date(AGE_DATE + "T00:00:00");
    if (isNaN(b) || b > new Date()) return null;
    let a = d.getFullYear() - b.getFullYear(); if (d.getMonth() < b.getMonth() || (d.getMonth() === b.getMonth() && d.getDate() < b.getDate())) a--;
    return a;
  }
  const ageCat = (age) => (age == null ? null : AGES.find((x) => age < x[0]));
  const beltOf = (id) => BELTS.find((b) => b[0] === id);
  const q = (sub, k) => sub.el.querySelector(`[data-k="${k}"]`);
  function val(sub, k) {
    if (sub.data) return sub.data[k] == null ? "" : String(sub.data[k]).trim();   // معاينة بطاقة لاعب من «لاعبيني»: من بياناته المحفوظة
    if ((sub.kind === "block" || withPlayers()) && (k === "clubAr" || k === "clubEn")) { const c = clubOf(sub); return c ? (k === "clubAr" ? c.ar : c.en) : ""; }   // النادي حسب اختيار المدرب له وللاعبيه
    if (sub.kind === "main" || INHERIT.includes(k)) {
      if (k === "gender") return ($("input[name=gender]:checked") || {}).value || "";
      return F[k] ? F[k].value.trim() : "";
    }
    if (k === "gender") return (sub.el.querySelector("input[data-k=gender]:checked") || {}).value || "";
    const e = q(sub, k); return e ? e.value.trim() : "";
  }

  /* ---------- أدوات الرسم ---------- */
  const PH = { x: 124, y: 302, w: 402, h: 508 };
  function archPath(c, x, y, w, h) {
    const rt = w * 0.30, rb = w * 0.06;
    c.beginPath();
    c.moveTo(x + rt, y); c.lineTo(x + w - rt, y); c.arcTo(x + w, y, x + w, y + rt, rt);
    c.lineTo(x + w, y + h - rb); c.arcTo(x + w, y + h, x + w - rb, y + h, rb);
    c.lineTo(x + rb, y + h); c.arcTo(x, y + h, x, y + h - rb, rb);
    c.lineTo(x, y + rt); c.arcTo(x, y, x + rt, y, rt); c.closePath();
  }
  function fitFont(c, text, weight, size, maxW) {
    let s = size; c.font = `${weight} ${s}px Cairo`;
    while (c.measureText(text).width > maxW && s > 4) { s -= 1; c.font = `${weight} ${s}px Cairo`; }
    return s;
  }
  function line(c, text, x, y, o) {
    c.save();
    c.direction = o.dir || "ltr"; c.textAlign = "center"; c.textBaseline = "middle";
    if ("letterSpacing" in c) c.letterSpacing = o.ls || "0px";
    if (o.maxW) fitFont(c, text, o.w, o.s, o.maxW); else c.font = `${o.w} ${o.s}px Cairo`;
    if (o.shadow) { c.shadowColor = "rgba(0,0,0,.95)"; c.shadowBlur = 14; c.shadowOffsetY = 3; }
    c.globalAlpha = o.a == null ? 1 : o.a; if (o.st) { c.lineJoin = "round"; c.lineWidth = o.st; c.strokeStyle = "#000"; c.strokeText(text, x, y); } c.fillStyle = o.c; c.fillText(text, x, y);
    c.restore();
  }
  function parts(c, arr, cx, y, gap, maxW) {
    c.save(); c.textBaseline = "middle"; c.textAlign = "left";
    const meas = (k) => { arr.forEach((p) => { c.font = `${p.w} ${Math.round(p.s * k)}px Cairo`; if ("letterSpacing" in c) c.letterSpacing = p.ls || "0px"; p.W = c.measureText(p.t).width; }); return arr.reduce((a, p) => a + p.W, 0) + gap * (arr.length - 1); };
    let k = 1, total = meas(k);
    if (maxW && total > maxW) { k = Math.max(0.25, maxW / total); total = meas(k); }
    let x = cx - total / 2;
    arr.forEach((p) => { c.font = `${p.w} ${Math.round(p.s * k)}px Cairo`; if ("letterSpacing" in c) c.letterSpacing = p.ls || "0px"; c.direction = p.dir || "ltr"; c.globalAlpha = p.a == null ? 1 : p.a; if (p.st) { c.lineJoin = "round"; c.lineWidth = p.st; c.strokeStyle = "#000"; c.strokeText(p.t, x, y); } c.fillStyle = p.c; c.fillText(p.t, x, y); x += p.W + gap; });
    c.restore();
  }
  function vgrad(c, x, y0, y1, a, b, w = 2) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y0, w, y1 - y0); }
  function hgrad(c, x0, x1, y, w = 2) { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, "rgba(244,203,85,0)"); g.addColorStop(.5, GOLD); g.addColorStop(1, "rgba(244,203,85,0)"); c.fillStyle = g; c.fillRect(x0, y, x1 - x0, w); }
  function coverRect(sub) {
    const img = sub.photo, base = Math.max(PH.w / img.width, PH.h / img.height), sc = base * sub.zoom;
    const dw = img.width * sc, dh = img.height * sc;
    const maxX = Math.max(0, (dw - PH.w) / 2), maxY = Math.max(0, (dh - PH.h) / 2);
    sub.ox = Math.max(-maxX, Math.min(maxX, sub.ox)); sub.oy = Math.max(-maxY, Math.min(maxY, sub.oy));
    return { x: PH.x + (PH.w - dw) / 2 + sub.ox, y: PH.y + (PH.h - dh) / 2 + sub.oy, w: dw, h: dh };
  }
  function placeholderPhoto(c) {
    const g = c.createLinearGradient(0, PH.y, 0, PH.y + PH.h); g.addColorStop(0, "#c4cede"); g.addColorStop(1, "#aab6cc"); c.fillStyle = g; c.fillRect(PH.x, PH.y, PH.w, PH.h);
    c.fillStyle = "#7886a0"; c.beginPath(); c.arc(PH.x + PH.w / 2, PH.y + 190, 72, 0, 7); c.fill();
    c.beginPath(); c.moveTo(PH.x + 30, PH.y + PH.h); c.quadraticCurveTo(PH.x + 40, PH.y + 330, PH.x + PH.w / 2, PH.y + 318); c.quadraticCurveTo(PH.x + PH.w - 40, PH.y + 330, PH.x + PH.w - 30, PH.y + PH.h); c.fill();
  }
  const safe = (fn) => { try { return fn(); } catch (e) { try { console.error("card draw:", e); } catch (x) {} } };
  const dimg = (c, im, ...a) => safe(() => { if (im && im.naturalWidth) c.drawImage(im, ...a); });

  /* ---------- رسم البطاقة ---------- */
  function drawCard(c, sub) {
    const v = (k, ph) => (val(sub, k) ? { s: val(sub, k), a: 1 } : { s: ph, a: 0.5 });
    c.clearRect(0, 0, W, H); c.fillStyle = "#030a24"; c.fillRect(0, 0, W, H);
    c.save(); archPath(c, PH.x - 6, PH.y - 6, PH.w + 12, PH.h + 12); c.clip();
    if (sub.photo) { const r = coverRect(sub); c.drawImage(sub.photo, r.x, r.y, r.w, r.h); } else placeholderPhoto(c);
    c.restore();
    dimg(c, IMG.frame, 0, 0, W, H);
    c.save(); c.beginPath(); c.arc(332.5, 168.5, 117.5, 0, 7); c.clip(); dimg(c, IMG.logo, 215, 51, 235, 235); c.restore();
    dimg(c, IMG.plaque, 132, 746, 386, 140);
    dimg(c, IMG.slogan, 685, 828, 760, 140);

    const CX = 937;
    const nAr = v("nameAr", "اسم اللاعب الكامل"), nEn = v("nameEn", "Player Full Name");
    line(c, nAr.s, CX, 421, { w: 800, s: 48, c: "#fff", dir: "rtl", maxW: 470, a: nAr.a, st: 2 });
    line(c, nEn.s, CX, 482, { w: 700, s: 28, c: GOLD, maxW: 470, a: nEn.a, st: 2 });
    dimg(c, IMG.divider, 707, 512, 460, 17);

    const lab = (x, y, e, a) => parts(c, [{ t: e, w: 700, s: 17, c: GOLD, ls: "0.8px", st: 1.4 }, { t: "|", w: 700, s: 17, c: "#9fb3e6", st: 1.4 }, { t: a, w: 700, s: 17, c: GOLD, dir: "rtl", st: 1.4 }], x, y, 6, 150);
    const XS = [CX + 160, CX, CX - 160];
    lab(XS[0], 550, "LEVEL", "المستوى"); lab(XS[1], 550, "CATEGORY", "الفئة"); lab(XS[2], 550, "CLASS", "التصنيف");
    vgrad(c, CX + 80, 540, 625, "rgba(244,203,85,0)", "rgba(244,203,85,.55)"); vgrad(c, CX - 80, 540, 625, "rgba(244,203,85,0)", "rgba(244,203,85,.55)");
    const b = beltOf(val(sub, "belt"));
    if (b) {
      c.save(); c.font = "800 30px Cairo"; const tw = Math.min(120, c.measureText(b[1]).width); c.restore();
      const x0 = XS[0] - (tw + 34) / 2;
      c.save(); c.beginPath(); c.arc(x0 + 12, 588, 12, 0, 7); c.fillStyle = b[3]; c.fill(); c.lineWidth = 3; c.strokeStyle = GOLD; c.stroke(); c.restore();
      line(c, b[1], x0 + 34 + tw / 2, 588, { w: 800, s: 30, c: "#fff", dir: "rtl", maxW: 120, st: 2 });
      parts(c, [{ t: "LEVEL " + b[4], w: 700, s: 17, c: "#e4ecff", st: 1.4 }, { t: "•", w: 700, s: 17, c: GOLD, st: 1.4 }, { t: "المستوى " + LVL_AR[b[4]], w: 700, s: 17, c: "#e4ecff", dir: "rtl", st: 1.4 }], XS[0], 624, 6, 150);
    } else line(c, "—", XS[0], 588, { w: 800, s: 30, c: "#fff", a: 0.5 });
    const ac = ageCat(ageOf(val(sub, "birth")));
    line(c, ac ? ac[1] : "U—", XS[1], 588, { w: 800, s: 34, c: "#ffd75e", a: ac ? 1 : 0.5, st: 2 });
    if (ac) line(c, lang === "en" ? ac[3] : ac[2], XS[1], 624, { w: 700, s: 17, c: "#e4ecff", dir: lang === "en" ? "ltr" : "rtl", maxW: 150, st: 1.4 });
    if (sub.data ? sub.data.type === "sup" : isSup()) {   // اللاعب الداعم: مكان التصنيف يكتب «داعم»
      line(c, "داعم", XS[2], 588, { w: 800, s: 34, c: "#ffd75e", dir: "rtl", maxW: 150, st: 2 });
      line(c, "SUPPORTER", XS[2], 624, { w: 700, s: 14, c: "#e4ecff", ls: "1px", maxW: 150, st: 1.2 });
    } else {
      const pc = val(sub, "para");
      line(c, pc && pc !== "NA" ? pc : "P—", XS[2], 588, { w: 800, s: 34, c: "#ffd75e", a: pc ? 1 : 0.5, st: 2 });
      line(c, "PARA TAEKWONDO", XS[2], 624, { w: 700, s: 14, c: "#e4ecff", ls: "1px", maxW: 150, st: 1.2 });
    }
    dimg(c, IMG.divider, 707, 646, 460, 17);

    const cAr = v("countryAr", "الدولة"), cEn = v("countryEn", "Country");
    parts(c, [{ t: cEn.s, w: 800, s: 24, c: "#e4ecff", a: cEn.a, st: 2 }, { t: "•", w: 800, s: 27, c: GOLD, st: 2 }, { t: cAr.s, w: 800, s: 27, c: "#fff", dir: "rtl", a: cAr.a, st: 2 }], CX, 690, 10, 470);
    const kAr = val(sub, "clubAr"), kEn = val(sub, "clubEn");
    if (kAr || kEn) parts(c, [kEn && { t: kEn, w: 700, s: 21, c: GOLD, st: 1.8 }, kEn && kAr && { t: "|", w: 700, s: 21, c: "#9fb3e6", st: 1.8 }, kAr && { t: kAr, w: 800, s: 23, c: "#fff", dir: "rtl", st: 1.8 }].filter(Boolean), CX, 732, 8, 470);
    else if (!sub.final) line(c, t("phClub"), CX, 732, { w: 700, s: 21, c: "#fff", a: 0.35, dir: lang === "en" ? "ltr" : "rtl" });

    vgrad(c, 644, 308, 415, "rgba(244,203,85,0)", GOLD);
    line(c, "ID NUMBER", 645, 442, { w: 700, s: 15, c: GOLD, ls: "4px", shadow: true, st: 1.2 });
    const code = sub.code || pfx() + "0000", seg = code.split("-"), cc = sub.code ? 1 : 0.5;
    [seg[0], seg[1], seg[2]].forEach((s, i) => line(c, s, 645, 496 + i * 78, { w: 800, s: 46, c: "#ffd75e", ls: "2px", shadow: true, a: cc, st: 2 }));
    hgrad(c, 615, 675, 535); hgrad(c, 615, 675, 613);
    vgrad(c, 644, 696, 803, GOLD, "rgba(244,203,85,0)");
  }
  const draw = () => safe(() => drawCard(ctx, active));
  let raf = 0; const redraw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
  function renderCanvas(sub) { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; safe(() => drawCard(cv.getContext("2d"), sub)); return cv; }

  /* ---------- القوائم والمعلومات ---------- */
  const beltOpts = () => `<option value="">${t("choose")}</option>` + BELTS.map((b) => `<option value="${b[0]}">${lang === "en" ? b[2] + " belt — Level " + b[4] : "الحزام " + b[1] + " — المستوى " + LVL_AR[b[4]]}</option>`).join("");
  const paraOpts = () => `<option value="">${t("choose")}</option>` + PARA.map((p) => `<option value="${p[0]}">${p[0] === "NA" ? (lang === "en" ? p[2] : p[1]) : p[0] + " — " + (lang === "en" ? p[2] : p[1])}</option>`).join("");
  function fillSelects() {
    document.querySelectorAll("#f_belt, select[data-k=belt]").forEach((s) => { const v = s.value; s.innerHTML = beltOpts(); s.value = v; });
    document.querySelectorAll("#f_para, select[data-k=para]").forEach((s) => { const v = s.value; s.innerHTML = paraOpts(); s.value = v; });
  }
  function infoFor(sub) {
    const age = ageOf(val(sub, "birth")), ac = ageCat(age), b = beltOf(val(sub, "belt"));
    const ageTxt = ac ? t("ageCat").replace("{c}", (lang === "en" ? ac[3] : ac[2]) + " (" + ac[1] + ")") + " — " + t("ageNote").replace("{d}", AGE_DATE) : "";
    const lvlTxt = b ? t("levelInfo").replaceAll("{l}", lang === "en" ? String(b[4]) : LVL_AR[b[4]]) : "";
    const minor = age != null && age < 18;
    if (sub.kind === "main") { $("#ageInfo").textContent = ageTxt; $("#levelInfo").textContent = lvlTxt; $("#guardianRow").hidden = !(minor || F.guardian.value.trim()); }
    else { sub.el.querySelector(".bAge").textContent = ageTxt; sub.el.querySelector(".bLevel").textContent = lvlTxt; sub.el.querySelector(".pguard").hidden = !(minor || val(sub, "guardian")); }
  }
  const infoAll = () => { infoFor(main); blocks.forEach(infoFor); };

  /* ---------- اختيار صاحب البطاقة في المعاينة ---------- */
  function subName(sub, i) { return val(sub, "nameAr") || val(sub, "nameEn") || (sub.kind === "main" ? t("tabMe") : t("playerN").replace("{n}", i)); }
  function renderTabs() {
    const box = $("#ptabs"), show = role === "coach" && blocks.length > 0 && mode !== "edit";
    box.hidden = !show; if (!show) return;
    const subs = tabSubs();
    box.innerHTML = subs.map((s, i) => `<button type="button" role="tab" aria-selected="${s === active}" data-i="${i}">${subName(s, i).replace(/[<>&"]/g, "")}</button>`).join("");
  }
  const tabSubs = () => (coachOnly() ? blocks.slice() : [main, ...blocks]);
  $("#ptabs").addEventListener("click", (e) => { const b = e.target.closest("button[data-i]"); if (b) setActive(tabSubs()[+b.dataset.i]); });
  function setActive(sub) {
    if (sub === main && coachOnly() && blocks.length) sub = blocks[0];
    active = sub; blocks.forEach((b) => b.el.classList.toggle("on", b === sub));
    renderTabs(); redraw();
  }

  /* ---------- الصورة ---------- */
  async function pickPhoto(sub, file, errKey) {
    if (!file) return; setErrS(sub, "photo", "");
    try {
      const img = await loadImg(URL.createObjectURL(file)); sub.photo = img; sub.zoom = 1; sub.ox = sub.oy = 0;
      const z = sub.kind === "main" ? $("#f_zoom") : sub.el.querySelector(".pzoomIn"); z.value = 1;
      (sub.kind === "main" ? $("#zoomRow") : sub.el.querySelector(".pzoom")).hidden = false;
      canvas.style.touchAction = "none"; setActive(sub);
    } catch (err) { sub.photo = null; setErrS(sub, "photo", t("eImg")); redraw(); }
  }
  $("#f_photo").addEventListener("change", (e) => pickPhoto(main, e.target.files && e.target.files[0]));
  $("#f_zoom").addEventListener("input", (e) => { main.zoom = parseFloat(e.target.value); setActive(main); });
  const ptrs = new Map(); let drag = null, pinch = null;
  const toCanvas = (ev) => { const r = canvas.getBoundingClientRect(); return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height }; };
  const inWin = (p) => p.x >= PH.x && p.x <= PH.x + PH.w && p.y >= PH.y && p.y <= PH.y + PH.h;
  const setZoom = (z) => { active.zoom = Math.max(1, Math.min(3, z)); const s = active.kind === "main" ? $("#f_zoom") : active.el.querySelector(".pzoomIn"); s.value = active.zoom; redraw(); };
  canvas.addEventListener("pointerdown", (ev) => {
    if (!active.photo || active.final) return; const p = toCanvas(ev); if (!inWin(p)) return;
    ptrs.set(ev.pointerId, p); canvas.setPointerCapture(ev.pointerId); canvas.classList.add("drag");
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: active.zoom }; drag = null; } else drag = { p, ox: active.ox, oy: active.oy };
    ev.preventDefault();
  });
  canvas.addEventListener("pointermove", (ev) => {
    if (!ptrs.has(ev.pointerId)) return; const p = toCanvas(ev); ptrs.set(ev.pointerId, p);
    if (pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; setZoom(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / (pinch.d || 1)); return; }
    if (drag) { active.ox = drag.ox + (p.x - drag.p.x); active.oy = drag.oy + (p.y - drag.p.y); redraw(); }
  });
  const endPtr = (ev) => { ptrs.delete(ev.pointerId); pinch = null; if (ptrs.size === 1) { const p = [...ptrs.values()][0]; drag = { p, ox: active.ox, oy: active.oy }; } else { drag = null; canvas.classList.remove("drag"); } };
  ["pointerup", "pointercancel"].forEach((n) => canvas.addEventListener(n, endPtr));
  canvas.addEventListener("wheel", (ev) => { if (!active.photo || active.final || !inWin(toCanvas(ev))) return; ev.preventDefault(); setZoom(active.zoom * (ev.deltaY < 0 ? 1.06 : 1 / 1.06)); }, { passive: false });

  /* ---------- الحقول الأساسية ---------- */
  $("#countries").innerHTML = COUNTRIES.map(([a]) => `<option value="${a}">`).join("");
  $("#countriesEn").innerHTML = COUNTRIES.map(([, e]) => `<option value="${e}">`).join("");
  F.countryAr.addEventListener("change", () => { const e = byAr.get(F.countryAr.value.trim()); if (e && (!F.countryEn.value.trim() || byEn.has(F.countryEn.value.trim().toLowerCase()))) { F.countryEn.value = e; redraw(); } });   // يتحدث لو الخانة فاضية أو فيها دولة من القائمة، ولا يمس ما كُتب يدويًا
  F.countryEn.addEventListener("change", () => { const a = byEn.get(F.countryEn.value.trim().toLowerCase()); if (a && (!F.countryAr.value.trim() || byAr.has(F.countryAr.value.trim()))) { F.countryAr.value = a; redraw(); } });
  /* قائمة رمز الدولة: تتبع دولة اللاعب تلقائيًا، ويمكن تغييرها لو الرقم من دولة أخرى */
  const dialSels = [$("#f_phoneDial"), $("#f_waDial")];
  /* الخانة المقفولة تعرض الرمز فقط عشان أسماء الدول الطويلة ماتتقصش، والقائمة نفسها بالأسماء كاملة */
  const dialShown = dialSels.map((s) => { const c = document.createElement("span"); c.className = "dialcode"; c.setAttribute("aria-hidden", "true"); s.after(c); return c; });
  function showDial() { dialSels.forEach((s, i) => { const d = DIAL[s.value]; dialShown[i].textContent = d ? "+" + d : t("dialPick"); dialShown[i].classList.toggle("empty", !d); }); }
  function fillDialOpts() {
    dialSels.forEach((s) => {
      const cur = s.value;
      s.innerHTML = `<option value="">${t("dialPick")}</option>` + COUNTRIES.map(([a, e]) => `<option value="${e.toLowerCase()}">+${DIAL[e.toLowerCase()]} ${lang === "en" ? e : a}</option>`).join("");
      s.value = cur;
    });
    showDial();
  }
  function syncDial(ev) {
    const fromAr = (byAr.get(F.countryAr.value.trim()) || "").toLowerCase(), fromEn = F.countryEn.value.trim().toLowerCase();
    const en = ev && ev.target === F.countryAr ? fromAr : fromEn || fromAr;   // الأولوية للخانة اللي اتغيرت
    if (DIAL[en]) dialSels.forEach((s) => { if (!s.dataset.touched) s.value = en; });
    showDial();
  }
  dialSels.forEach((s) => s.addEventListener("change", () => { s.dataset.touched = "1"; showDial(); }));
  ["change", "input"].forEach((ev) => [F.countryAr, F.countryEn].forEach((i) => i.addEventListener(ev, syncDial)));
  fillDialOpts();
  const mainFields = $("#regForm");
  mainFields.addEventListener("focusin", (e) => { if (!coachOnly() && !e.target.closest(".pblock") && !e.target.closest("#playersBox") && active !== main && (INHERIT.includes((e.target.id || "").slice(2)) ? false : true)) setActive(main); });
  Object.values(F).forEach((el) => ["input", "change"].forEach((n) => el.addEventListener(n, () => { infoAll(); renderTabs(); redraw(); })));
  $("#genderBox").addEventListener("change", redraw);
  ["#f_coach", "#f_lkCode"].forEach((s) => $(s).addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4); }));

  /* ---------- رابط فيديو المشاركة: يوتيوب فقط، ونتأكد أن الفيديو موجود من صورته المصغّرة ---------- */
  function ytId(u) {
    const m = String(u || "").trim().match(/^(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#\/].*)?$/);
    return m ? m[1] : "";
  }
  const ytUrl = (id) => "https://youtu.be/" + id;
  function thumbOk(id) {
    return new Promise((res) => {
      const i = new Image(); let done = false; const fin = (v) => { if (!done) { done = true; res(v); } };
      i.onload = () => fin(i.naturalWidth > 120 ? "ok" : "missing");   // الفيديو غير الموجود يرجع صورة 120×90 أو خطأ 404
      i.onerror = () => fin("missing"); setTimeout(() => fin("net"), 12000);
      i.src = `https://i.ytimg.com/vi/${id}/mqdefault.jpg?t=${Date.now()}`;
    });
  }
  // inp = حقل الرابط، msg = سطر الحالة، prev = مكان المعاينة. النتيجة في inp.dataset.v: "" فارغ | ok | bad
  async function checkVideo(inp, msg, prev) {
    const v = inp.value.trim(); prev.innerHTML = ""; msg.className = "vmsg";
    if (!v) { inp.dataset.v = ""; msg.textContent = ""; return; }
    const id = ytId(v);
    if (!id) { inp.dataset.v = "bad"; msg.textContent = t("vBadUrl"); msg.classList.add("bad"); return; }
    inp.dataset.v = "checking"; msg.textContent = t("vChecking"); const mine = (inp._seq = (inp._seq || 0) + 1);
    const r = await thumbOk(id); if (mine !== inp._seq) return;
    if (r === "ok") {
      inp.dataset.v = "ok"; inp.dataset.id = id; msg.textContent = t("vOk"); msg.classList.add("ok");
      prev.innerHTML = `<button type="button" class="vthumb" aria-label="Play"><img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="" width="320" height="180"><span aria-hidden="true">▶</span></button>`;
      prev.querySelector("button").addEventListener("click", () => { prev.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="YouTube" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`; });
    } else { inp.dataset.v = r === "net" ? "net" : "bad"; msg.textContent = t(r === "net" ? "vNet" : "vMissing"); msg.classList.add("bad"); }
  }
  function wireVideo(inp, msg, prev) {
    let tm = 0; const go = () => { clearTimeout(tm); tm = setTimeout(() => { if (inp.value.trim() === inp._last) return; inp._last = inp.value.trim(); checkVideo(inp, msg, prev); }, 500); };
    inp.addEventListener("input", go); inp.addEventListener("change", go); inp.addEventListener("paste", go);
  }
  const VDL = !DEMO && typeof CONFIG !== "undefined" && /^\d{4}-\d{2}-\d{2}$/.test(CONFIG.videoDeadline || "") ? new Date(CONFIG.videoDeadline + "T23:59:59") : null;   // آخر يوم للإرسال (بتوقيت جهاز المستخدم)
  const VIDEO_ENDED = !!VDL && Date.now() > VDL.getTime();
  const VIDEO_OPEN = DEMO || (typeof CONFIG !== "undefined" && CONFIG.videoOpen === true && !VIDEO_ENDED);   // وضع التجربة المحلي: الخانة مفتوحة دائمًا
  const SUP_OPEN = DEMO || (typeof CONFIG !== "undefined" && CONFIG.supportersOpen === true);   // اللاعب الداعم وتحسينات «لاعبيني»
  // قبل موعد إرسال الفيديوهات: الخانة مقفولة مع توضيح
  function lockVideo(inp, msg) {
    if (VIDEO_OPEN || !inp) return;
    inp.disabled = true; inp.value = ""; inp.placeholder = t("vClosedPh"); inp.dir = lang === "en" ? "ltr" : "rtl";
    msg.dataset.t = "vClosed"; msg.textContent = t("vClosed"); msg.className = "vmsg closed";
  }
  wireVideo($("#f_video"), $("#videoMsg"), $("#videoPrev")); lockVideo($("#f_video"), $("#videoMsg"));
  const videoInp = (sub) => (sub.kind === "main" ? $("#f_video") : sub.el.querySelector("[data-k=video]"));
  const videoVal = (sub) => { const i = videoInp(sub); return i && i.dataset.v === "ok" ? ytUrl(i.dataset.id) : ""; };

  /* ---------- نوادي المدرب: يضيف ما يشاء، ويختار النادي لنفسه ولكل لاعب ---------- */
  const clubRows = [];
  let clubSeq = 0;
  const pickOf = (sub) => (sub.kind === "main" ? $("#f_clubPick") : q(sub, "clubPick"));
  function clubs() {
    const list = [], a = F.clubAr.value.trim(), e = F.clubEn.value.trim();
    if (a || e) list.push({ id: "0", ar: a, en: e });
    if (withPlayers()) clubRows.forEach((r) => { const ca = r.querySelector("[data-c=ar]").value.trim(), ce = r.querySelector("[data-c=en]").value.trim(); if (ca || ce) list.push({ id: r.dataset.id, ar: ca, en: ce }); });
    return list;
  }
  function clubOf(sub) { const list = clubs(); return list.length <= 1 ? list[0] || null : list.find((c) => c.id === pickOf(sub).value) || null; }
  function syncClubs() {
    const list = clubs();
    [main, ...blocks].forEach((b) => {
      const s = pickOf(b), cur = s.value;
      s.textContent = ""; s.add(new Option(t("clubPickPh"), ""));
      list.forEach((c) => s.add(new Option(lang === "en" ? c.en || c.ar : c.ar || c.en, c.id)));
      s.value = list.some((c) => c.id === cur) ? cur : "";
      if (b !== main) b.el.querySelector(".pclub").hidden = list.length <= 1;
    });
    $("#mainClubRow").hidden = !withPlayers() || !compete || list.length <= 1;
    $("#moreClubs").hidden = !withPlayers() || !clubRows.length;
    $("#addClubRow").hidden = !withPlayers();
  }
  function addClubRow(noFocus) {
    const id = String(++clubSeq), r = document.createElement("div"); r.className = "clubrow"; r.dataset.id = id;
    r.innerHTML = `<div class="fld"><label for="c${id}_ar" data-t="clubAr">${t("clubAr")}</label><input id="c${id}_ar" data-c="ar" type="text" maxlength="60" dir="rtl" lang="ar"><p class="err" data-ce="ar" hidden></p></div>
      <div class="fld"><label for="c${id}_en" data-t="clubEn">${t("clubEn")}</label><input id="c${id}_en" data-c="en" type="text" maxlength="60" dir="ltr" lang="en"><p class="err" data-ce="en" hidden></p></div>
      <button type="button" class="prem" data-t="remove">${t("remove")}</button>`;
    r.addEventListener("input", () => { syncClubs(); renderTabs(); redraw(); });
    r.querySelector(".prem").addEventListener("click", () => { clubRows.splice(clubRows.indexOf(r), 1); r.remove(); syncClubs(); renderTabs(); redraw(); });
    $("#moreClubs").appendChild(r); clubRows.push(r); syncClubs(); if (!noFocus) r.querySelector("input").focus();
  }
  $("#addClub").addEventListener("click", () => addClubRow());

  /* بيانات المدرب تُحفظ على جهازه فقط بعد نجاح التسجيل، وتُملأ في الزيارة التالية (بدون الصور أو كود تأكيد البريد) */
  const COACH_KEY = "ptk_coach_v1";
  let coachFilled = false, coachNote = false;
  const readCoach = () => { try { const o = JSON.parse(localStorage.getItem(COACH_KEY) || "null"); return o && typeof o === "object" ? o : null; } catch (e) { return null; } };
  function forgetCoach() { try { localStorage.removeItem(COACH_KEY); } catch (e) {} coachNote = false; $("#coachSavedNote").hidden = true; }
  function rememberCoach() {
    if (DEMO) return;   // بيانات التجربة لا تُحفظ على الجهاز
    if (!$("#f_remember").checked) return forgetCoach();
    try {
      localStorage.setItem(COACH_KEY, JSON.stringify({
        nameAr: F.nameAr.value.trim(), nameEn: F.nameEn.value.trim(), countryAr: F.countryAr.value.trim(), countryEn: F.countryEn.value.trim(), coach: F.coach.value.trim(),
        email: F.email.value.trim(), phone: F.phone.value.trim(), dial: dialSels[0].value, dialTouched: !!dialSels[0].dataset.touched, clubs: clubs().map((c) => ({ ar: c.ar, en: c.en })),
      }));
    } catch (e) {}
  }
  function fillCoach() {
    if (coachFilled || role !== "coach" || mode === "edit") return;
    coachFilled = true;
    const o = readCoach(); if (!o) return;
    ["nameAr", "nameEn", "countryAr", "countryEn", "coach", "email", "phone"].forEach((k) => { if (!F[k].value.trim() && typeof o[k] === "string") F[k].value = o[k]; });
    const list = Array.isArray(o.clubs) ? o.clubs : [];
    if (list[0] && !F.clubAr.value.trim() && !F.clubEn.value.trim()) { F.clubAr.value = list[0].ar || ""; F.clubEn.value = list[0].en || ""; }
    if (!clubRows.length) list.slice(1).forEach((c) => { addClubRow(true); const r = clubRows[clubRows.length - 1]; r.querySelector("[data-c=ar]").value = c.ar || ""; r.querySelector("[data-c=en]").value = c.en || ""; });
    if (DIAL[o.dial]) { dialSels[0].value = o.dial; if (o.dialTouched) dialSels[0].dataset.touched = "1"; }
    syncDial(); coachNote = true; $("#coachSavedNote").hidden = false; syncClubs(); infoAll(); renderTabs(); redraw();
  }
  $("#coachForget").addEventListener("click", forgetCoach);
  $("#f_clubPick").addEventListener("change", () => { renderTabs(); redraw(); });
  [F.clubAr, F.clubEn].forEach((i) => i.addEventListener("input", syncClubs));

  /* ---------- لاعبو المدرب (+ أضف لاعب) ---------- */
  let bid = 0;
  function addBlock() {
    const id = ++bid, el = document.createElement("div"); el.className = "pblock";
    el.innerHTML = `
      <div class="phead"><b class="pt"></b><span class="psum"></span><span class="pbtns"><button type="button" class="pshow" data-t="showCard">${t("showCard")}</button> <button type="button" class="pshow pedit" data-t="editP">${t("editP")}</button> <button type="button" class="prem" data-t="remove">${t("remove")}</button></span></div>
      <div class="pbody">
      <div class="fld"><label for="b${id}_nameAr" data-t="nameAr">${t("nameAr")}</label><input id="b${id}_nameAr" data-k="nameAr" type="text" maxlength="60" dir="rtl" lang="ar"><p class="err" data-e="nameAr" hidden></p></div>
      <div class="fld"><label for="b${id}_nameEn" data-t="nameEn">${t("nameEn")}</label><input id="b${id}_nameEn" data-k="nameEn" type="text" maxlength="60" dir="ltr" lang="en"><p class="err" data-e="nameEn" hidden></p></div>
      <div class="fld"><span class="q" data-t="gender">${t("gender")}</span><div class="radios"><label><input type="radio" name="g${id}" data-k="gender" value="m"> <span data-t="male">${t("male")}</span></label><label><input type="radio" name="g${id}" data-k="gender" value="f"> <span data-t="female">${t("female")}</span></label></div><p class="err" data-e="gender" hidden></p></div>
      <div class="fld"><label for="b${id}_birth" data-t="birth">${t("birth")}</label><input id="b${id}_birth" data-k="birth" type="date" dir="ltr" min="1940-01-01"><p class="hint bAge"></p><p class="err" data-e="birth" hidden></p></div>
      <div class="fld pclub" hidden><label for="b${id}_clubPick" data-t="clubPick">${t("clubPick")}</label><select id="b${id}_clubPick" data-k="clubPick"></select><p class="err" data-e="clubPick" hidden></p></div>
      <div class="fld"><label for="b${id}_belt" data-t="belt">${t("belt")}</label><select id="b${id}_belt" data-k="belt">${beltOpts()}</select><p class="hint bLevel"></p><p class="err" data-e="belt" hidden></p></div>
      <div class="fld ppara"><label for="b${id}_para" data-t="para">${t("para")}</label><select id="b${id}_para" data-k="para">${paraOpts()}</select><p class="err" data-e="para" hidden></p></div>
      <div class="fld pguard" hidden><label for="b${id}_guardian" data-t="guardian">${t("guardian")}</label><input id="b${id}_guardian" data-k="guardian" type="text" maxlength="60"><p class="hint" data-t="guardianHint">${t("guardianHint")}</p><p class="err" data-e="guardian" hidden></p></div>
      <div class="fld"><label for="b${id}_photo" data-t="photo">${t("photo")}</label><input id="b${id}_photo" data-k="photo" type="file" accept="image/*"><p class="err" data-e="photo" hidden></p></div>
      <div class="fld pzoom" hidden><label data-t="zoom">${t("zoom")}</label><input class="pzoomIn" type="range" min="1" max="3" step="0.02" value="1"></div>
      <div class="fld"><label for="b${id}_video" data-t="video">${t("video")}</label><input id="b${id}_video" data-k="video" type="url" inputmode="url" dir="ltr" maxlength="200" placeholder="https://youtu.be/..." autocomplete="off"><p class="vmsg"></p><div class="vprev"></div><p class="err" data-e="video" hidden></p></div>
      </div>
      <div class="pfoot"><button type="button" class="btn addp pdone"><span aria-hidden="true">✓</span> <span data-t="saveNext">${t("saveNext")}</span></button><p class="hint" data-t="saveNote">${t("saveNote")}</p></div>`;
    $("#plist").appendChild(el);
    const sub = mkSub("block", el); blocks.push(sub);
    wireVideo(el.querySelector("[data-k=video]"), el.querySelector(".vmsg"), el.querySelector(".vprev")); lockVideo(el.querySelector("[data-k=video]"), el.querySelector(".vmsg"));
    el.addEventListener("focusin", () => { if (active !== sub) setActive(sub); });
    el.addEventListener("input", () => { sub.saved = false; infoFor(sub); renderTabs(); if (active === sub) redraw(); });
    el.addEventListener("change", (e) => { if (e.target.closest(".pbody")) sub.saved = false; if (e.target.dataset.k === "photo") pickPhoto(sub, e.target.files && e.target.files[0]); infoFor(sub); renderTabs(); if (active === sub) redraw(); });
    el.querySelector(".pzoomIn").addEventListener("input", (e) => { sub.zoom = parseFloat(e.target.value); setActive(sub); });
    el.querySelector(".pshow").addEventListener("click", () => { setActive(sub); canvas.scrollIntoView({ behavior: "smooth", block: "center" }); });
    el.querySelector(".prem").addEventListener("click", () => removeBlock(sub));
    el.querySelector(".pedit").addEventListener("click", () => { openBlock(sub); setActive(sub); });
    el.querySelector(".pdone").addEventListener("click", () => {
      if (!checkPerson(sub)) { const f = el.querySelector("[aria-invalid=true]"); if (f) f.focus(); return; }
      sub.saved = true;
      const next = blocks.find((b) => b !== sub && isBlank(b));
      if (next) { openBlock(next); setActive(next); next.el.querySelector("input").focus(); } else addBlock();
      (next || blocks[blocks.length - 1]).el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    syncClubs(); openBlock(sub); numberBlocks(); setActive(sub); el.querySelector("input").focus();
  }
  /* حفظ مؤقت داخل الصفحة: لاعب واحد مفتوح والباقي سطور مختصرة، حتى لا تطول الصفحة */
  function openBlock(sub) { blocks.forEach((b) => b.el.classList.toggle("collapsed", b !== sub)); updateSums(); }
  function updateSums() {
    blocks.forEach((b) => {
      const name = val(b, "nameAr") || val(b, "nameEn"), club = val(b, "clubAr") || val(b, "clubEn");
      b.el.querySelector(".psum").textContent = (b.saved ? "✓ " : "") + (name ? name + (club ? " — " + club : "") : t("pNoName"));
    });
  }
  const isBlank = (b) => !b.photo && !["nameAr", "nameEn", "birth", "guardian", "belt", "para", "gender"].some((k) => val(b, k)) && !q(b, "clubPick").value;
  function removeBlock(sub) {
    const wasOpen = !sub.el.classList.contains("collapsed");
    blocks.splice(blocks.indexOf(sub), 1); sub.el.remove(); numberBlocks();
    if (wasOpen && blocks.length) openBlock(blocks[blocks.length - 1]);
    setActive(active === sub ? (blocks[blocks.length - 1] || main) : active);
  }
  function numberBlocks() { blocks.forEach((b, i) => { b.el.querySelector(".pt").textContent = t("playerN").replace("{n}", i + 1); }); updateSums(); }
  $("#addP").addEventListener("click", addBlock);

  /* ---------- التحقق ---------- */
  const AR = /[؀-ۿ]/, EN = /[A-Za-z]/, EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const phoneOk = (v) => /^\+\d{8,15}$/.test(v);   // لازم بكود الدولة
  /* يوحّد الرقم بصيغة +رمز_الدولة والرقم حسب القائمة المختارة بجانبه، ويحذف صفر البداية */
  function normPhone(v, sel) {
    const s = String(v || "").replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[۰-۹]/g, (c) => "۰۱۲۳۴۵۶۷۸۹".indexOf(c)).trim();
    const all = s.replace(/\D/g, ""), dial = DIAL[sel.value] || "";
    let d;
    if (s.startsWith("+") || all.startsWith("00")) {   // كتب الرمز بنفسه: يُعتمد ما كتبه
      d = s.startsWith("+") ? all : all.slice(2);
      const m = Object.values(DIAL).find((x) => d.startsWith(x + "0"));
      if (m) d = m + d.slice(m.length).replace(/^0+/, "");
    } else {
      if (!dial) return s;   // لم يختر رمز الدولة: يرفضه التحقق
      const local = all.replace(/^0+/, "");
      const full = local.startsWith(dial) && local.length >= dial.length + 8 && (dial.length > 1 || local.length === 11);
      d = full ? local : dial + local;
    }
    return "+" + d;
  }
  function setErr(k, m) { const e = $("#e_" + k); if (e) { e.textContent = m; e.hidden = !m; } const inp = $("#f_" + k); if (inp) inp.setAttribute("aria-invalid", m ? "true" : "false"); }
  function setErrS(sub, k, m) {
    if (sub.kind === "main") return setErr(k, m);
    const e = sub.el.querySelector(`[data-e="${k}"]`); if (e) { e.textContent = m; e.hidden = !m; }
    const inp = q(sub, k); if (inp) inp.setAttribute("aria-invalid", m ? "true" : "false");
  }
  function checkPerson(sub) {
    let ok = true; const bad = (k, m) => { setErrS(sub, k, m); ok = false; };
    const chk = (k, re, msgRe) => { const v = val(sub, k); if (!v) return bad(k, t("eReq")); if (v.length < 2) return bad(k, t("eName")); if (!re.test(v)) return bad(k, msgRe); setErrS(sub, k, ""); };
    chk("nameAr", AR, t("eNameAr")); chk("nameEn", EN, t("eNameEn"));
    if (!val(sub, "gender")) bad("gender", t("eReq")); else setErrS(sub, "gender", "");
    const age = ageOf(val(sub, "birth")); if (age == null || age < 3 || age > 90) bad("birth", t("eBirth")); else setErrS(sub, "birth", "");
    if (!val(sub, "belt")) bad("belt", t("eReq")); else setErrS(sub, "belt", "");
    if (!isSup() && !val(sub, "para")) bad("para", t("eReq")); else setErrS(sub, "para", "");
    if (age != null && age < 18 && val(sub, "guardian").length < 2) bad("guardian", t("eGuardian")); else setErrS(sub, "guardian", "");
    if (sub.kind === "block" || withPlayers()) { if (clubs().length > 1 && !pickOf(sub).value) bad("clubPick", t("eClubPick")); else setErrS(sub, "clubPick", ""); }
    if (!sub.photo) bad("photo", t("ePhoto")); else setErrS(sub, "photo", "");
    const vi = videoInp(sub); if (vi && vi.value.trim() && vi.dataset.v !== "ok") bad("video", t("eVideo")); else setErrS(sub, "video", "");
    return ok;
  }
  function validate() {
    let ok = true; const bad = (k, m) => { setErr(k, m); ok = false; };
    if (coachOnly()) {   // المدرب الذي لا يشارك: الاسم وبيانات التواصل فقط
      const chkN = (k, re, msgRe) => { const v = F[k].value.trim(); if (!v) return bad(k, t("eReq")); if (v.length < 2) return bad(k, t("eName")); if (!re.test(v)) return bad(k, msgRe); setErr(k, ""); };
      chkN("nameAr", AR, t("eNameAr")); chkN("nameEn", EN, t("eNameEn"));
    } else ok = checkPerson(main);
    const chk = (k, re, msgRe, opt) => { const v = F[k].value.trim(); if (!v) return opt ? setErr(k, "") : bad(k, t("eReq")); if (v.length < 2) return bad(k, t("eName")); if (!re.test(v)) return bad(k, msgRe); setErr(k, ""); };
    chk("countryAr", AR, t("eNameAr")); chk("countryEn", EN, t("eNameEn"));
    chk("clubAr", AR, t("eNameAr"), true); chk("clubEn", EN, t("eNameEn"), true);
    if (withPlayers()) clubRows.forEach((r) => ["ar", "en"].forEach((side) => {
      const v = r.querySelector(`[data-c=${side}]`).value.trim(), e = r.querySelector(`[data-ce=${side}]`);
      const m = !v ? "" : v.length < 2 ? t("eName") : !(side === "ar" ? AR : EN).test(v) ? t(side === "ar" ? "eNameAr" : "eNameEn") : "";
      e.textContent = m; e.hidden = !m; if (m) ok = false;
    }));
    if (F.coach.value && !/^\d{4}$/.test(F.coach.value)) bad("coach", t("eCoach")); else setErr("coach", "");
    if (!EMAIL.test(F.email.value.trim())) bad("email", t("eEmail")); else setErr("email", "");
    if (needPass()) { const p = F.pass.value; if (p.length < 6 || p.length > 64) bad("pass", t("aeWeak")); else setErr("pass", ""); if (F.pass2.value !== p) bad("pass2", t("aeMis")); else setErr("pass2", ""); } else { setErr("pass", ""); setErr("pass2", ""); }
    if (mode !== "edit" && !phoneOk(normPhone(F.phone.value, dialSels[0]))) bad("phone", t("ePhone")); else setErr("phone", "");   // في التعديل الرقم تم التحقق منه بالفعل
    if (!$("#f_consent").checked) bad("consent", t("eConsent")); else setErr("consent", "");
    if (promoYes() && !phoneOk(normPhone($("#f_wa").value, dialSels[1]))) bad("wa", t("eWa")); else setErr("wa", "");
    let firstBad = ok ? null : main;
    if (withPlayers()) blocks.forEach((b) => { if (!checkPerson(b)) { ok = false; firstBad = firstBad || b; } });
    if (coachOnly() && !blocks.length) { ok = false; const m = $("#formErr"); m.textContent = t("eNoPlayers"); m.hidden = false; }
    return { ok, firstBad: firstBad || main };
  }
  const withPlayers = () => role === "coach" && mode !== "edit";
  const needPass = () => !!API && mode !== "edit" && !(sess.token && F.email.value.trim().toLowerCase() === sess.email);

  /* ---------- الاتصال بالخادم ---------- */
  /* في التعديل: الصورة تُرسل فقط لو اتغيرت أو اتحركت أو اتكبرت، عشان الأرشيف مايتملاش بنسخ مكررة */
  let savedPhoto = null;
  const photoSame = (sub) => !!savedPhoto && sub.photo === savedPhoto && sub.zoom === 1 && sub.ox === 0 && sub.oy === 0;
  function photoJpeg(sub) {
    const c = document.createElement("canvas"); c.width = PH.w * 2; c.height = PH.h * 2; const x = c.getContext("2d");
    const r = coverRect(sub); x.drawImage(sub.photo, (r.x - PH.x) * 2, (r.y - PH.y) * 2, r.w * 2, r.h * 2);
    return c.toDataURL("image/jpeg", 0.88);
  }
  let SID = "";   // جلسة الدخول بالباسورد؛ لازمة لكل أكشنات بيانات اللاعبين
  async function post(body, ms = 60000) {
    if (SID && !body.sid) body.sid = SID;
    if (DEMO) return window.PTK_DEMO(JSON.parse(JSON.stringify(body)));
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), ms);
    try { const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body), signal: ctl.signal, redirect: "follow" }); return JSON.parse(await r.text()); }
    finally { clearTimeout(tm); }
  }
  const blobOf = (cv, type, q2) => new Promise((res) => cv.toBlob(res, type, q2));
  let busy = false;

  function collect(sub, addedBy) {
    const birth = val(sub, "birth");
    return {
      rid: sub.rid, lang, ptype, role: sub.kind === "main" && role === "coach" ? "coach" : "player", addedBy: addedBy || "",
      nameAr: val(sub, "nameAr"), nameEn: val(sub, "nameEn"), gender: val(sub, "gender"), birth,
      ageCat: (ageCat(ageOf(birth)) || [])[1] || "", countryAr: F.countryAr.value.trim(), countryEn: F.countryEn.value.trim(),
      coachClubs: withPlayers() ? clubs().map((c) => ({ ar: c.ar, en: c.en })) : undefined,   // قائمة نوادي المدرب تُحفظ في ورقة منفصلة
      clubAr: val(sub, "clubAr"), clubEn: val(sub, "clubEn"), belt: val(sub, "belt"), level: (beltOf(val(sub, "belt")) || [])[4] || "",
      para: isSup() ? "" : val(sub, "para"), coachCode: F.coach.value && (sub.kind === "main" || role === "coach") ? "PTA-2026-" + F.coach.value : "", guardian: val(sub, "guardian"),
      coachName: sub.kind === "block" ? F.nameAr.value.trim() + " / " + F.nameEn.value.trim() : "", video: VIDEO_OPEN ? videoVal(sub) : undefined,
      promo: promoYes() ? "yes" : "no", whatsapp: promoYes() ? normPhone($("#f_wa").value, dialSels[1]) : "",
      coachInVideo: promoYes() && role === "coach" && sub.kind === "main" && $("#f_coachVid").checked ? "yes" : "no",   // undefined = لا يُرسل، فلا يُمسح رابط محفوظ
      email: F.email.value.trim().toLowerCase(), phone: mode === "edit" ? F.phone.value.trim() : normPhone(F.phone.value, dialSels[0]), photo: mode === "edit" && photoSame(sub) ? "" : photoJpeg(sub), pass: needPass() ? F.pass.value : "", pass2: needPass() ? F.pass2.value : "", token: sess.token,
    };
  }
  const errText = (e, code) => e === "player_exists" ? t("eDup").replace("{code}", code || "") : e === "bad_phone" ? t("ePhone") : e === "weak_pass" ? t("aeWeak") : e === "pass_mismatch" ? t("aeMis") : e === "acct_exists" ? t("aeExists") : e === "not_found" ? t("eNotFound") : e === "session" ? t("aeSess") : e === "net" ? t("eNet") : t("eSrv");

  $("#regForm").addEventListener("submit", async (ev) => {
    ev.preventDefault(); if (busy) return;
    if ($("#f_website").value) return; // honeypot
    if (withPlayers()) {   // الخانات الفاضية للاعب التالي لا تُحسب
      const blanks = blocks.filter(isBlank);
      if (coachOnly() && blanks.length === blocks.length) blanks.shift();
      blanks.forEach(removeBlock);
    }
    const v = validate();
    if (!v.ok) { if (v.firstBad.kind === "block") openBlock(v.firstBad); setActive(v.firstBad); const first = (v.firstBad.kind === "main" ? $("#regForm") : v.firstBad.el).querySelector("[aria-invalid=true]") || $("[aria-invalid=true]"); if (first) first.focus(); return; }
    busy = true; const btn = $("#submitBtn"); btn.disabled = true; btn.textContent = t("saving"); $("#formErr").hidden = true;
    let demo = !API;
    if (coachOnly()) return saveCoachOnly(btn);
    try {
      // 1) صاحب الحساب
      const data = collect(main); data.action = mode === "edit" ? "update" : "register"; if (mode === "edit") data.code = editCode;
      let res;
      if (API) { res = await post(data); if (!res || !res.ok) { const e = new Error((res && res.error) || "srv"); e.code = res && res.code; throw e; } }
      else res = mode === "edit" ? { ok: false, error: "srv" } : { ok: true, code: pfx() + "0000", demo: true };
      if (res.token) { sess.token = res.token; sess.email = data.email; }
      if (res.sid) SID = res.sid;
      main.code = res.code; main.final = true;
      // 2) لاعبو المدرب، واحدًا تلو الآخر
      if (withPlayers()) for (const b of blocks) {
        b.err = "";
        try {
          if (!API) { b.code = pfx() + "0000"; b.final = true; continue; }
          const d = collect(b, main.code); d.action = "register"; d.token = sess.token;
          const r = await post(d);
          if (r && r.ok) { b.code = r.code; b.final = true; } else b.err = errText(r && r.error, r && r.code);
        } catch (x) { b.err = errText("net"); }
      }
      busy = false; await finish(demo);
    } catch (err) {
      const e = err && err.message, m = $("#formErr");
      if (e === "weak_pass" || e === "pass_mismatch") { setErr(e === "pass_mismatch" ? "pass2" : "pass", errText(e)); sess.token = ""; $("#vbox").hidden = false; }
      m.textContent = (err && err.name === "AbortError") || err instanceof TypeError ? t("eNet") : errText(e, err && err.code); m.hidden = false;
      btn.disabled = false; btn.textContent = t(btn.dataset.t);
    } finally { busy = false; }
  });

  /* ---------- تحميل عدة بطاقات: تحديد يدوي أو تحديد الكل ثم ملف ZIP واحد ---------- */
  const zipState = { items: [] };
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u) => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  async function makeZip(files) {   // ZIP بدون ضغط (الصور مضغوطة أصلًا)
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    for (const f of files) {
      const data = new Uint8Array(await f.blob.arrayBuffer()), name = enc.encode(f.name), crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30)); [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, 0, 2], [12, 0x21, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, name.length, 2], [28, 0, 2]].forEach(([o, v, s]) => (s === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true)));
      const c = new DataView(new ArrayBuffer(46)); [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, 0, 2], [14, 0x21, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, name.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]].forEach(([o, v, s]) => (s === 4 ? c.setUint32(o, v, true) : c.setUint16(o, v, true)));
      parts.push(h, name, data); central.push(c, name); off += 30 + name.length + data.length;
    }
    const size = central.reduce((a, x) => a + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
    [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, files.length, 2], [10, files.length, 2], [12, size, 4], [16, off, 4], [20, 0, 2]].forEach(([o, v, s]) => (s === 4 ? e.setUint32(o, v, true) : e.setUint16(o, v, true)));
    return new Blob([...parts, ...central, e], { type: "application/zip" });
  }
  const zsel = () => [...document.querySelectorAll("#addedList .zsel")];
  function syncZip() {
    const all = zsel(), on = all.filter((x) => x.checked).length, za = $("#zAll");
    za.checked = on === all.length && on > 0; za.indeterminate = on > 0 && on < all.length;
    const b = $("#zDl"); b.disabled = !on; b.textContent = t("zDl").replace("{n}", on);
  }
  $("#addedList").addEventListener("change", (e) => { if (e.target.classList.contains("zsel")) syncZip(); });
  $("#zAll").addEventListener("change", (e) => { zsel().forEach((x) => (x.checked = e.target.checked)); syncZip(); });
  $("#zDl").addEventListener("click", async () => {
    const pick = zsel().filter((x) => x.checked).map((x) => zipState.items[+x.dataset.z]).filter(Boolean); if (!pick.length) return;
    const b = $("#zDl"); b.disabled = true; b.textContent = t("zMaking");
    try { const z = await makeZip(pick), a = document.createElement("a"); a.href = URL.createObjectURL(z); a.download = `Champion-Cards-${pick.length}.zip`; document.body.appendChild(a); a.click(); a.remove(); }
    finally { syncZip(); }
  });

  /* مدرب لا يشارك: يُحفظ اللاعبون فقط، أولهم بكلمة المرور والباقون بالـ token */
  async function saveCoachOnly(btn) {
    try {
      for (const b of blocks) {
        b.err = "";
        if (!API) { b.code = pfx() + "0000"; b.final = true; continue; }
        const d = collect(b, ""); d.action = "register";
        let r;
        try { r = await post(d); } catch (x) { b.err = errText("net"); continue; }
        if (r && r.ok) { b.code = r.code; b.final = true; if (r.token) { sess.token = r.token; sess.email = d.email; } if (r.sid) SID = r.sid; }
        else if (r && (r.error === "weak_pass" || r.error === "pass_mismatch") && !sess.token) throw new Error(r.error);
        else b.err = errText(r && r.error, r && r.code);
      }
      busy = false; await finish(!API);
    } catch (err) {
      const e = err && err.message; setErr(e === "pass_mismatch" ? "pass2" : "pass", errText(e)); $("#vbox").hidden = false;
      const m = $("#formErr"); m.textContent = errText(e); m.hidden = false; btn.disabled = false; btn.textContent = t(btn.dataset.t);
    } finally { busy = false; }
  }

  async function finish(demo) {
    if (!demo && withPlayers() && (main.final || blocks.some((b) => b.final))) rememberCoach();
    const co = coachOnly();
    $("#regForm").hidden = true; $("#result").hidden = false; $("#doneCode").textContent = main.code; $("#mainRes").hidden = co;
    const dt = $("#doneTitle"); dt.dataset.t = mode === "edit" ? "doneEditT" : co ? "doneCoachOnlyT" : withPlayers() && blocks.length ? "doneCoachT" : "doneT"; dt.textContent = t(dt.dataset.t);
    $("#demoNote").hidden = !demo; const ds = $("#driveSt"); ds.hidden = demo;
    setActive(co ? (blocks.find((b) => b.final) || main) : main);
    const outs = [];   // [sub, jpgBlob]
    const links = async (sub) => {
      const cv = renderCanvas(sub), png = await blobOf(cv, "image/png"), jpg = await blobOf(cv, "image/jpeg", 0.95);
      return { png: URL.createObjectURL(png), jpg: URL.createObjectURL(jpg), jpgBlob: jpg, pngBlob: png };
    };
    const fileBase = (sub, i) => `Player-ID-${sub.code}-${(val(sub, "nameEn") || "player" + i).replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "")}`;
    const zipItems = [];   // البطاقات المتاحة للتحميل الجماعي
    let m = null;
    if (!co) {
      m = await links(main); outs.push([main, m.jpgBlob]);
      const a1 = $("#dlPng"), a2 = $("#dlJpg"); a1.href = m.png; a1.download = fileBase(main, 0) + ".png"; a2.href = m.jpg; a2.download = fileBase(main, 0) + ".jpg";
    }
    const esc = (s) => String(s).replace(/[<>&"]/g, "");
    if (withPlayers() && blocks.length) {
      const rows = [];
      if (m) { zipItems.push({ name: fileBase(main, 0) + ".png", blob: m.pngBlob }); rows.push(`<li><label class="pick"><input type="checkbox" class="zsel" data-z="0" checked> <b dir="ltr">${main.code}</b> — ${esc(val(main, "nameAr"))} (${esc(t("tabMe"))})</label><span class="dl"><a href="${m.png}" download="${fileBase(main, 0)}.png">PNG</a><a href="${m.jpg}" download="${fileBase(main, 0)}.jpg">JPG</a></span></li>`); }
      for (const [i, b] of blocks.entries()) {
        const nm = esc(val(b, "nameAr") || t("playerN").replace("{n}", i + 1));
        if (b.err) { rows.push(`<li><span class="bad">${nm}: ${esc(b.err)}</span></li>`); continue; }
        const l = await links(b); outs.push([b, l.jpgBlob]);
        const base = fileBase(b, i + 1), z = zipItems.push({ name: base + ".png", blob: l.pngBlob }) - 1;
        rows.push(`<li><label class="pick"><input type="checkbox" class="zsel" data-z="${z}" checked> <b dir="ltr">${b.code}</b> — ${nm}</label><span class="dl"><a href="${l.png}" download="${base}.png">PNG</a><a href="${l.jpg}" download="${base}.jpg">JPG</a></span></li>`);
      }
      $("#addedList").innerHTML = rows.join(""); $("#addedBox").hidden = false;
      $("#zBar").hidden = zipItems.length < 2; zipState.items = zipItems; syncZip();
    } else $("#addedBox").hidden = true;
    renderTabs();
    $("#result").scrollIntoView({ behavior: "smooth", block: "start" });
    if (!demo && API) {
      ds.textContent = t("driveWait"); ds.dataset.s = "wait"; let okAll = true;
      for (const [sub, jpg] of outs) {
        const send = () => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(jpg); }).then((card) => post({ action: "card", rid: sub.rid, code: sub.code, card }, 90000));
        try { let r; try { r = await send(); } catch (e) { r = await send(); } if (!(r && r.ok)) okAll = false; } catch (e) { okAll = false; }
      }
      ds.textContent = t(okAll ? "driveOk" : "driveFail"); ds.dataset.s = okAll ? "ok" : "bad";
    }
  }
  $("#againBtn").addEventListener("click", () => { location.reload(); });

  /* ---------- اختيار الصفة (لاعب / مدرب) ---------- */
  function applyRole() {
    const coach = role === "coach";
    $("#roleBox").hidden = mode === "edit" || fromMine;
    const set = (sel, k) => { const el = $(sel); el.dataset.t = k; el.textContent = t(k); };
    set("#lg1", coach ? "g1coach" : "g1");
    set("#l_nameAr", coach ? "nameArC" : "nameAr"); set("#l_nameEn", coach ? "nameEnC" : "nameEn");
    set("#lg4", coach ? "g4coach" : "g4"); set("#l_photo", coach ? "photoC" : "photo");
    set("#l_coach", coach ? "coachC" : "coach"); set("#h_coach", coach ? "coachHintC" : "coachHint");
    const co = coachOnly();
    set("#t_consent", co ? "consentCO" : coach ? "consentC" : "consent");
    if (co) set("#lg1", "g1coachOnly");
    $("#competeRow").hidden = !coach || mode === "edit" || fromMine;
    ["#genderRow", "#birthRow", "#beltSet", "#photoSet", "#videoSet"].forEach((x) => ($(x).hidden = co));
    if (co) $("#guardianRow").hidden = true;
    $("#playersBox").hidden = !withPlayers();
    if (co && active === main && blocks.length) setActive(blocks[0]);
    set("#promoQ", coach && withPlayers() ? "promoQCoach" : "promoQ");
    $("#coachVidRow").hidden = !coach || mode === "edit";
    if (!withPlayers() && active !== main) setActive(main);
    $("#vbox").hidden = !needPass(); syncClubs(); renderTabs();
    $("#rememberRow").style.display = withPlayers() ? "" : "none"; $("#coachSavedNote").hidden = !withPlayers() || !coachNote;
  }
  document.querySelectorAll("input[name=role]").forEach((r) => r.addEventListener("change", () => { role = r.value; applyRole(); fillCoach(); }));   // لا يُفتح لاعب تلقائيًا: المدرب يضغط «إضافة لاعبين» بعد بياناته
  document.querySelectorAll("input[name=compete]").forEach((r) => r.addEventListener("change", () => { compete = r.value === "yes"; applyRole(); infoAll(); redraw(); }));
  F.email.addEventListener("input", () => { $("#vbox").hidden = !needPass(); });

  /* ---------- تسجيل جديد أو تعديل ---------- */
  const grid = $("#cgrid"), modeBox = $("#modeBox"), lkBox = $("#lookupBox");
  function showForm(m) {
    mode = m; modeBox.hidden = true; lkBox.hidden = true; grid.hidden = false;
    const sb = $("#submitBtn"); sb.dataset.t = m === "edit" ? "submitEdit" : "submit"; sb.textContent = t(sb.dataset.t);
    $("#editBadge").hidden = m !== "edit"; F.email.readOnly = m === "edit"; F.phone.readOnly = m === "edit"; dialSels[0].disabled = m === "edit";
    applyRole(); infoAll(); redraw();
  }
  /* نوع اللاعب: يغيّر العنوان وبداية الكود ويخفي خانة تصنيف البارا للاعب الداعم */
  function setType(tp) {
    ptype = tp === "sup" ? "sup" : "para";
    document.documentElement.classList.toggle("sup", isSup());
    const h = $("#pageTitle"); h.dataset.t = isSup() ? "titleSup" : "title"; h.textContent = t(h.dataset.t);
    const g = $("#lg2"); g.dataset.t = isSup() ? "g2sup" : "g2"; g.textContent = t(g.dataset.t);
    document.title = t(h.dataset.t) + " — " + (lang === "en" ? "Arab Para Taekwondo Basics 2026" : "أساسيات البارا تايكوندو 2026");
    $("#doneCode").textContent = pfx() + "0000"; redraw();
  }
  const typeBox = $("#typeBox");
  $("#btnNew").addEventListener("click", () => {
    if (!SUP_OPEN) { setType("para"); showForm("new"); return; }   // الميزة مقفولة: التسجيل القديم مباشرة
    modeBox.hidden = true; typeBox.hidden = false; $("#btnPara").focus();
  });
  $("#btnPara").addEventListener("click", () => { setType("para"); typeBox.hidden = true; showForm("new"); });
  $("#btnSup").addEventListener("click", () => { setType("sup"); typeBox.hidden = true; showForm("new"); });
  $("#typeBack").addEventListener("click", () => { typeBox.hidden = true; modeBox.hidden = false; });
  $("#btnEdit").addEventListener("click", () => { modeBox.hidden = true; lkBox.hidden = false; authFocus("lkBtn"); });
  /* زر «إرسال الفيديو» من الصفحة الرئيسية (player.html?video=1): دخول مباشر بالكود والإيميل والهاتف ثم الوصول لخانة الفيديو */
  const videoFlow = /[?&]video=1(?:&|$)/.test(location.search);
  if (videoFlow) {
    [["#lookupBox h2", "vlT"], ["#lookupBox .hint", "vlHint"], ["#lkBtn", "vlBtn"]].forEach(([sel, k]) => { const el = $(sel); el.dataset.t = k; el.textContent = t(k); });
    modeBox.hidden = true; $("#vRoleBox").hidden = false;
  }

  /* دخول مباشر بنوع اللاعب: player.html?type=sup أو ?type=para */
  const typeQ = (new URLSearchParams(location.search)).get("type");
  if ((typeQ === "sup" && SUP_OPEN) || typeQ === "para") {
    modeBox.hidden = true; setType(typeQ); typeBox.hidden = true; showForm("new");
  }

  /* «لاعبيني»: قائمة لاعبي المدرب بعد التحقق من الكود والهاتف والبريد */
  const mineBox = $("#mineBox"), mineErr = $("#mineErr"), mineList = $("#mineList"), mineBtn = $("#mineBtn");
  let mineCred = null, minePlayers = [], mineBusy = false, mineCoach = null, mineToken = "";
  const mineMsg = (m) => { mineErr.textContent = m; mineErr.hidden = !m; };
  const mineErrText = (e) => (e === "not_found" ? t("mineNF") : e === "session" ? t("aeSess") : e === "wait" ? t("mineWait") : e === "net" ? t("eNet") : t("eSrv"));
  let mineFilter = "all";   // all | para | sup
  let mineBelt = "", mineAge = "";   // "" = الكل
  /* من «لاعبيني»: المدرب متحقق منه خلاص، فنفتح بيانات اللاعب للتعديل على طول من غير نموذج البحث */
  let mineEditBusy = false;
  async function editMine(p) {
    if (mineEditBusy) return; mineEditBusy = true;
    closeId(); mineMsg(t("mineOpening"));
    try {
      const res = await post(Object.assign({ action: "lookup", player: p.code }, mineCred));
      if (!res || !res.ok) throw new Error((res && res.error) || "srv");
      await fillEdit(res, (res.data && res.data.email) || mineCred.email, (res.data && res.data.phone) || mineCred.phone);
      mineMsg(""); mineBox.hidden = true;
    } catch (e) { mineMsg(e instanceof TypeError || e.name === "AbortError" ? t("eNet") : mineErrText(e.message)); }
    finally { mineEditBusy = false; }
  }
  async function dlMine(p, btn, say) {
    if (btn.disabled) return; btn.disabled = true; say("");
    try {
      const r = await post(Object.assign({ action: "playercard", player: p.code }, mineCred), 90000);
      if (!r || !r.ok) throw new Error((r && r.error) || "srv");
      const a = document.createElement("a"); a.href = r.card; a.download = r.name; document.body.appendChild(a); a.click(); a.remove();
    } catch (err) { say(err instanceof TypeError || err.name === "AbortError" ? t("eNet") : mineErrText(err.message)); }
    btn.disabled = false;
  }
  /* معاينة بطاقة اللاعب: تترسم فورًا من بياناته، وصورته تتحمّل بعدها وتتحفظ عشان ماتتطلبش تاني (نفس فكرة نظام التحكيم) */
  const idModal = $("#idModal"), idc = $("#idc"), idCtx = idc.getContext("2d"), photoCache = new Map(), photoPending = new Map();
  /* صورة اللاعب: كاش + طلب واحد مشترك (التحميل المسبق وفتح البطاقة ما يكرروش الطلب) */
  function getPhoto(code, cred) {
    if (photoCache.has(code)) return Promise.resolve(photoCache.get(code));
    if (photoPending.has(code)) return photoPending.get(code);
    const pr = post(Object.assign({ action: "playerphoto", player: code }, cred), 60000)
      .then((r) => (r && r.ok ? loadImg(r.photo) : null))
      .then((im) => { if (im) photoCache.set(code, im); return im; })
      .catch(() => null)
      .finally(() => photoPending.delete(code));
    photoPending.set(code, pr); return pr;
  }
  /* تحميل مسبق في الخلفية بعد ظهور القائمة، 3 طلبات في نفس الوقت */
  function prefetchPhotos(players, cred) {
    if (!API) return;
    const q = (players || []).filter((p) => p && p.hasPhoto && !photoCache.has(p.code)).map((p) => p.code);
    const run = async () => { while (q.length) await getPhoto(q.shift(), cred); };
    for (let i = 0; i < 3; i++) run();
  }
  let idCur = null, idBack = null;
  const idMsg = (m) => { const e = $("#idMsg"); e.textContent = m; e.hidden = !m; };
  function drawId() { if (!idCur) return; safe(() => drawCard(idCtx, idCur)); }
  function openId(p) {
    idBack = document.activeElement;
    idCur = { kind: "view", data: Object.assign({}, p), code: p.code, final: true, photo: photoCache.get(p.code) || null, zoom: 1, ox: 0, oy: 0 };
    $("#idName").textContent = (lang === "en" ? p.nameEn || p.nameAr : p.nameAr || p.nameEn) + " — " + p.code; idMsg("");
    const acts = $("#idActs"); acts.textContent = "";
    if (p.hasCard) { const dl = document.createElement("button"); dl.type = "button"; dl.className = "btn fill"; dl.textContent = t("mineDl"); dl.addEventListener("click", () => dlMine(p, dl, idMsg)); acts.appendChild(dl); }
    idModal.hidden = false; document.documentElement.classList.add("guide-lock"); drawId(); $("#idX").focus();
    if (!idCur.photo && p.hasPhoto && API) {
      const want = p.code; idMsg(t("mineLoadPhoto"));
      getPhoto(want, mineCred)
        .then((im) => { if (!im) return; if (idCur && idCur.code === want) { idCur.photo = im; idMsg(""); drawId(); } })
        .catch(() => {})
        .finally(() => { if (idCur && idCur.code === want && !idCur.photo) idMsg(t("mineNoPhoto")); });
    }
  }
  function closeId() { if (idModal.hidden) return; idModal.hidden = true; idCur = null; document.documentElement.classList.remove("guide-lock"); if (idBack && idBack.focus) idBack.focus(); }
  $("#idX").addEventListener("click", closeId);
  /* الضغط على البطاقة نفسها يفتح التعديل */
  const idEdit = () => { if (idCur) editMine(idCur.data); };
  idc.addEventListener("click", idEdit);
  idc.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); idEdit(); } });
  idModal.addEventListener("click", (e) => { if (e.target === idModal) closeId(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeId(); });
  /* توحيد الحروف للبحث: الهمزات والتاء المربوطة والألف المقصورة والتشكيل، والإنجليزي بحروف صغيرة */
  const normQ = (s) => String(s || "").toLowerCase().replace(/[ً-ْٰـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
  /* كل كلمة تكتبها لازم تكون بداية كلمة في الاسم أو النادي (و«ال» مش لازمة)، أو جزء من الكود */
  const wordsOf = (p) => normQ([p.nameAr, p.nameEn, p.clubAr, p.clubEn].join(" ")).split(/[\s|/،,.\-]+/).filter(Boolean).flatMap((w) => (/^ال./.test(w) ? [w, w.slice(2)] : [w]));
  const matchQ = (p, q) => { const code = normQ(p.code), ws = wordsOf(p); return q.split(" ").every((tk) => code.includes(tk) || ws.some((w) => w.startsWith(tk))); };
  function renderMine() {
    mineList.textContent = "";
    const head = document.createElement("p"); head.className = "hint"; head.textContent = minePlayers.length ? t("mineCount").replace("{n}", minePlayers.length) : t("mineNone"); mineList.appendChild(head);
    const nOf = (tp) => minePlayers.filter((p) => typeOfCode(p.code) === tp).length;
    if (SUP_OPEN && nOf("para") && nOf("sup")) {   // الفلتر يظهر فقط لو عند المدرب النوعين
      const bar = document.createElement("div"); bar.className = "minefilter"; bar.setAttribute("role", "group");
      [["all", t("mineAll") + " (" + minePlayers.length + ")"], ["para", t("badgePara") + " (" + nOf("para") + ")"], ["sup", t("badgeSup") + " (" + nOf("sup") + ")"]].forEach(([k, label]) => {
        const fb = document.createElement("button"); fb.type = "button"; fb.textContent = label; fb.setAttribute("aria-pressed", String(mineFilter === k));
        fb.addEventListener("click", () => { mineFilter = k; renderMine(); }); bar.appendChild(fb);
      });
      mineList.appendChild(bar);
    } else mineFilter = "all";
    /* فلتر لون الحزام: يظهر فقط الأحزمة الموجودة عند لاعبي المدرب */
    const beltsHere = BELTS.filter((bt) => minePlayers.some((p) => p.belt === bt[0]));
    if (!beltsHere.some((bt) => bt[0] === mineBelt)) mineBelt = "";
    /* فلتر الفئة العمرية: نفس الفكرة، الفئات الموجودة فقط */
    const agesHere = AGES.filter((a) => minePlayers.some((p) => p.ageCat === a[1]));
    if (!agesHere.some((a) => a[1] === mineAge)) mineAge = "";
    if (SUP_OPEN && (beltsHere.length > 1 || agesHere.length > 1)) {   // قوائم منسدلة في سطر واحد
      const wrap = document.createElement("div"); wrap.className = "beltsel";
      const mkSel = (id, label, allTxt, items, cur, set) => {
        const sel = document.createElement("select"); sel.id = id; sel.setAttribute("aria-label", label);
        sel.add(new Option(allTxt + " (" + minePlayers.length + ")", ""));
        items.forEach(([v, txt, n]) => sel.add(new Option(txt + " (" + n + ")", v)));
        sel.value = cur;
        sel.addEventListener("change", () => { set(sel.value); renderMine(); const s = $("#" + id); if (s) s.focus(); });
        wrap.appendChild(sel);
      };
      if (beltsHere.length > 1) mkSel("mineBeltSel", t("belt"), t("allBelts"), beltsHere.map((bt) => [bt[0], lang === "en" ? bt[2] + " belt" : "الحزام " + bt[1], minePlayers.filter((p) => p.belt === bt[0]).length]), mineBelt, (v) => (mineBelt = v));
      if (agesHere.length > 1) mkSel("mineAgeSel", t("ageL"), t("allAges"), agesHere.map((a) => [a[1], (lang === "en" ? a[3] : a[2]), minePlayers.filter((p) => p.ageCat === a[1]).length]), mineAge, (v) => (mineAge = v));
      mineList.appendChild(wrap);
    }
    /* البحث اللحظي: بالكود أو الاسم (عربي/إنجليزي) أو النادي، والنتيجة تضيق مع كل حرف */
    const qv = normQ($("#mineSearch").value), shown = minePlayers.filter((p) => (mineFilter === "all" || typeOfCode(p.code) === mineFilter) && (!mineBelt || p.belt === mineBelt) && (!mineAge || p.ageCat === mineAge) && (!qv || matchQ(p, qv)));
    if (qv || mineFilter !== "all" || mineBelt || mineAge) {
      const rs = document.createElement("p"); rs.className = "hint mres"; rs.setAttribute("aria-live", "polite");
      rs.textContent = shown.length ? t("mineResults").replace("{n}", shown.length).replace("{t}", minePlayers.length) : t("mineNoRes"); mineList.appendChild(rs);
    }
    shown.forEach((p) => {
      const it = document.createElement("div"); it.className = "mineitem";
      const tp = typeOfCode(p.code);
      const b = document.createElement("b"); b.textContent = (lang === "en" ? p.nameEn || p.nameAr : p.nameAr || p.nameEn);
      if (SUP_OPEN) { const bd = document.createElement("span"); bd.className = "ptype " + tp; bd.textContent = t(tp === "sup" ? "badgeSup" : "badgePara"); b.appendChild(bd); }
      it.appendChild(b);
      const belt = beltOf(p.belt), club = lang === "en" ? p.clubEn || p.clubAr : p.clubAr || p.clubEn;
      const m = document.createElement("span"); m.className = "mmeta"; m.dir = "auto";
      m.textContent = [p.code, club, belt ? belt[lang === "en" ? 2 : 1] : "", p.ageCat, p.para].filter(Boolean).join(" • "); it.appendChild(m);
      const acts = document.createElement("div"); acts.className = "mineacts";
      if (SUP_OPEN) {   // معاينة البطاقة، والتعديل من البطاقة نفسها
        b.classList.add("mopen"); b.tabIndex = 0; b.setAttribute("role", "button"); b.title = t("mineView");
        b.addEventListener("click", () => openId(p)); b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openId(p); } });
        const vw = document.createElement("button"); vw.type = "button"; vw.className = "pshow pview"; vw.textContent = t("mineView");
        vw.addEventListener("click", () => openId(p)); acts.appendChild(vw);
      } else {   // الشكل القديم: زرار تعديل
        const ed = document.createElement("button"); ed.type = "button"; ed.className = "pshow"; ed.textContent = t("mineEdit");
        ed.addEventListener("click", () => editMine(p)); acts.appendChild(ed);
      }
      if (p.hasCard) {
        const dl = document.createElement("button"); dl.type = "button"; dl.className = "pshow"; dl.textContent = t("mineDl");
        dl.addEventListener("click", () => dlMine(p, dl, mineMsg));
        acts.appendChild(dl);
      } else {
        const none = document.createElement("span"); none.className = "mmeta"; none.textContent = t("mineNoCard"); acts.appendChild(none);
      }
      const del = document.createElement("button"); del.type = "button"; del.className = "prem"; del.textContent = t("mineDel");
      del.addEventListener("click", async () => {
        if (del.disabled || !window.confirm(t("mineDelQ").replace("{name}", p.nameAr || p.nameEn))) return;
        del.disabled = true; mineMsg("");
        try {
          const r = await post(Object.assign({ action: "deleteplayer", player: p.code }, mineCred), 90000);
          if (!r || !r.ok) throw new Error(btn === cardGo && r && /^(no_pass|bad_login|not_found)$/.test(r.error) ? "card_bad" : (r && r.error) || "srv");
          minePlayers = minePlayers.filter((x) => x !== p); renderMine();
        } catch (err) { del.disabled = false; mineMsg(err instanceof TypeError || err.name === "AbortError" ? t("eNet") : mineErrText(err.message)); }
      });
      acts.appendChild(del);
      it.appendChild(acts); mineList.appendChild(it);
    });
  }
  function showMineForm() { mineCred = null; minePlayers = []; mineList.hidden = true; mineList.textContent = ""; $("#mineForm").hidden = false; mineBtn.style.display = ""; $("#mineAdd").hidden = true; mineFilter = "all"; mineBelt = ""; mineAge = ""; $("#mineSearch").value = ""; $("#mineSearchBox").hidden = true; mineMsg(""); }
  $("#mineSearch").addEventListener("input", () => renderMine());
  /* إضافة لاعبين من صفحة المدرب: بياناته جاهزة من بطاقته، وبدون كود تأكيد لأن هويته اتراجعت */
  const mineAddAs = (tp) => {
    const c = mineCoach || {}, list = Array.isArray(c.clubs) ? c.clubs : [];
    setType(tp); coachFilled = true; fromMine = true; mineBox.hidden = true; showForm("new");
    F.nameAr.value = c.nameAr || ""; F.nameEn.value = c.nameEn || ""; F.countryAr.value = c.countryAr || ""; F.countryEn.value = c.countryEn || "";
    if (list[0]) { F.clubAr.value = list[0].ar || ""; F.clubEn.value = list[0].en || ""; }
    if (!clubRows.length) list.slice(1).forEach((x) => { addClubRow(true); const r = clubRows[clubRows.length - 1]; r.querySelector("[data-c=ar]").value = x.ar || ""; r.querySelector("[data-c=en]").value = x.en || ""; });
    F.coach.value = mineCred.code; F.email.value = mineCred.email; F.email.readOnly = true; F.phone.value = mineCred.phone;
    sess.token = mineToken; sess.email = mineCred.email;
    $("input[name=role][value=coach]").click(); $("input[name=compete][value=no]").click();
    syncDial(); applyRole(); infoAll(); renderTabs(); redraw(); addBlock();
  };
  $("#mineAddP").addEventListener("click", () => mineAddAs("para"));
  $("#mineAddS").addEventListener("click", () => mineAddAs("sup"));
  $("#btnMine").addEventListener("click", () => { modeBox.hidden = true; mineBox.hidden = false; showMineForm(); authFocus("mineBtn"); });
  $("#mineBack").addEventListener("click", () => { if (mineCred) return showMineForm(); mineBox.hidden = true; modeBox.hidden = false; mineMsg(""); });
  $("#f_mineCode").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4); });
  mineBtn.addEventListener("click", async () => {
    if (mineBusy) return;
    const cred = { code: $("#f_mineCode").value.trim(), phone: $("#f_minePhone").value.trim(), email: $("#f_mineEmail").value.trim().toLowerCase() };
    if (cred.code.length !== 4 || !cred.phone || !cred.email) return mineMsg(t("mineReq"));
    if (!API) return mineMsg(t("eSrv"));
    mineBusy = true; mineBtn.disabled = true; mineBtn.textContent = t("saving"); mineMsg("");
    try {
      const r = await post(Object.assign({ action: "myplayers" }, cred));
      if (!r || !r.ok) throw new Error((r && r.error) || "srv");
      mineCred = cred; minePlayers = r.players || []; mineCoach = r.coach || null; mineToken = r.token || ""; renderMine(); prefetchPhotos(minePlayers, cred);
      $("#mineForm").hidden = true; mineBtn.style.display = "none"; mineList.hidden = false; $("#mineAdd").hidden = false; $("#mineSearchBox").hidden = !SUP_OPEN || minePlayers.length < 2;
    } catch (err) { mineMsg(err instanceof TypeError || err.name === "AbortError" ? t("eNet") : mineErrText(err.message)); }
    mineBusy = false; mineBtn.disabled = false; mineBtn.textContent = t("mineShow");
  });
  async function fillEdit(res, email, phone) {
    const d = res.data; editCode = res.code; setType(typeOfCode(res.code));
    ["nameAr", "nameEn", "countryAr", "countryEn", "clubAr", "clubEn", "birth", "guardian"].forEach((k) => { F[k].value = d[k] || ""; });
    F.email.value = email; F.phone.value = phone; F.coach.value = (d.coachCode || "").slice(-4);
    if (VIDEO_OPEN) { $("#f_video").value = d.video || ""; checkVideo($("#f_video"), $("#videoMsg"), $("#videoPrev")); }
    const pr = $("input[name=promo][value=" + (d.promo === "yes" ? "yes" : "no") + "]"); if (pr) pr.checked = true;
    $("#promoMore").hidden = d.promo !== "yes"; $("#f_wa").value = d.whatsapp || ""; syncDial(); $("#f_coachVid").checked = d.coachInVideo === "yes"; $("#coachImg").hidden = d.coachInVideo !== "yes";
    fillSelects(); F.belt.value = d.belt || ""; F.para.value = d.para || "";
    const g = $("input[name=gender][value=" + (d.gender === "f" ? "f" : "m") + "]"); if (g && d.gender) g.checked = true;
    role = d.role === "coach" ? "coach" : "player";
    if (res.token) { sess.token = res.token; sess.email = email; }
    if (d.photo) { try { const img = await loadImg(d.photo); main.photo = img; savedPhoto = img; main.zoom = 1; main.ox = main.oy = 0; $("#f_zoom").value = 1; $("#zoomRow").hidden = false; canvas.style.touchAction = "none"; } catch (e) {} }
    main.code = editCode; $("#f_consent").checked = false;
    showForm("edit");
  }
  $("#lkBack").addEventListener("click", () => { lkBox.hidden = true; (videoFlow ? $("#vRoleBox") : modeBox).hidden = false; $("#lkErr").hidden = true; });
  let lkBusy = false;
  $("#lkBtn").addEventListener("click", async () => {
    if (lkBusy) return; const err = $("#lkErr"); err.hidden = true;
    const email = $("#f_lkEmail").value.trim().toLowerCase(), dg = $("#f_lkCode").value.replace(/\D/g, ""), code = dg ? $("#f_lkPfx").value + ("0000" + dg).slice(-4) : "", phone = $("#f_lkPhone").value.trim();
    if (!email || !code || !phone) { err.textContent = t("eLk"); err.hidden = false; return; }
    if (!API) { err.textContent = t("eSrv"); err.hidden = false; return; }
    lkBusy = true; const b = $("#lkBtn"); b.disabled = true; b.textContent = t("saving");
    try {
      const res = await post({ action: "lookup", email, phone, code, vf: videoFlow });
      if (!res || !res.ok) throw new Error((res && res.error) || "srv");
      if (videoFlow) { showVideoBox(res, email, phone); return; }
      await fillEdit(res, email, phone);
    } catch (e) {
      err.textContent = e && e.message === "not_found" ? t("eNotFound") : e && e.message === "session" ? t("aeSess") : (e && e.name === "AbortError") || e instanceof TypeError ? t("eNet") : t("eSrv"); err.hidden = false;
    } finally { lkBusy = false; b.disabled = false; b.textContent = t("lkBtn"); }
  });

  /* ---------- إرسال الفيديو فقط (player.html?video=1): لاعب أو مدرب، رابط يوتيوب بنفس التحقق ---------- */
  const vb = $("#videoBox"), vfIn = $("#vf_video"), vfMsg = $("#vf_msg"), vfPrev = $("#vf_prev"), vfErr = $("#vf_err"), vfDone = $("#vf_done"), vfSave = $("#vf_save"), vfEdit = $("#vf_edit"), vfBack = $("#vf_other");
  const vRole = $("#vRoleBox"), vCl = $("#vCoachLogin"), vList = $("#vListBox");
  let vEd = null, vfBusy = false, vCoach = null, vNote = "";   // vEd = اللاعب المفتوح الآن {code, base, saved, mode, p}
  const closedKey = () => (VIDEO_ENDED ? "vfEnded" : "vfClosed");
  const vHide = () => [vRole, lkBox, vCl, vList, vb].forEach((x) => { x.hidden = true; });
  wireVideo(vfIn, vfMsg, vfPrev);
  function setLocked(lock) { vfIn.disabled = lock || !VIDEO_OPEN; vfSave.hidden = lock || !VIDEO_OPEN; vfEdit.hidden = !(lock && VIDEO_OPEN); }
  /* معاينة بطاقة اللاعب فوق خانة الرابط: تترسم فورًا من بياناته المحفوظة، وصورته تتحمّل بعدها */
  const vfCv = $("#vfCard"), vfCtx = vfCv.getContext("2d"), vfCardMsg = $("#vfCardMsg");
  function drawVfCard(ed) { if (vEd === ed) safe(() => drawCard(vfCtx, ed.sub)); }
  function showVfCard(ed) {
    vfCardMsg.hidden = true;
    ed.sub = { kind: "view", data: Object.assign({ type: typeOfCode(ed.code) }, ed.data || {}), code: ed.code, final: true, photo: photoCache.get(ed.code) || null, zoom: 1, ox: 0, oy: 0 };
    drawVfCard(ed);
    if (ed.sub.photo) return;
    const done = (im) => { if (im) { photoCache.set(ed.code, im); ed.sub.photo = im; if (vEd === ed) vfCardMsg.hidden = true; drawVfCard(ed); } else if (vEd === ed) { vfCardMsg.textContent = t("mineNoPhoto"); vfCardMsg.hidden = false; } };
    if (ed.photoSrc) loadImg(ed.photoSrc).then(done, () => done(null));
    else if (ed.mode === "coach" && ed.p && ed.p.hasPhoto && API) {
      vfCardMsg.textContent = t("mineLoadPhoto"); vfCardMsg.hidden = false;
      getPhoto(ed.code, vCoach.cred).then(done, () => done(null));
    }
  }
  function openEditor(ed) {
    vEd = ed; vHide(); vb.hidden = false; $("#vfCode").textContent = ed.code; showVfCard(ed);
    const pn = ed.data && (lang === "en" ? ed.data.nameEn || ed.data.nameAr : ed.data.nameAr || ed.data.nameEn); $("#vfName").textContent = ed.mode === "coach" && pn ? "— " + pn : "";
    vfErr.hidden = true; vfDone.hidden = true; vfPrev.innerHTML = ""; vfMsg.textContent = ""; vfMsg.className = "vmsg";
    vfIn.value = ed.saved || ""; vfIn._last = vfIn.value; vfIn.dataset.v = "";
    vfBack.dataset.t = ed.mode === "coach" ? "vfBackList" : "vfOther"; vfBack.textContent = t(vfBack.dataset.t);
    if (ed.saved) checkVideo(vfIn, vfMsg, vfPrev);
    setLocked(!!ed.saved || !VIDEO_OPEN);
    if (!VIDEO_OPEN) { vfIn.placeholder = t("vClosedPh"); vfMsg.textContent = t(closedKey()); vfMsg.className = "vmsg closed"; }
    else if (!ed.saved) vfIn.focus();
  }
  function showVideoBox(res, email, phone) {   // لاعب: بعد التحقق من الكود والإيميل والهاتف
    const d = res.data || {};
    openEditor({ mode: "player", code: res.code, saved: d.video || "", data: d, photoSrc: d.photo || "", base: { email, phone, code: res.code } });
  }
  vfEdit.addEventListener("click", () => { setLocked(false); vfDone.hidden = true; vfIn.focus(); vfIn.select(); });
  vfSave.addEventListener("click", async () => {
    if (vfBusy || !vEd) return; vfErr.hidden = true; vfDone.hidden = true;
    if (vfIn.dataset.v !== "ok") { vfErr.textContent = t(vfIn.dataset.v === "net" ? "vNet" : "vfNeed"); vfErr.hidden = false; return; }
    vfBusy = true; vfSave.disabled = true; vfSave.textContent = t("saving");
    try {
      const url = ytUrl(vfIn.dataset.id), res = await post(Object.assign({ action: "setvideo", video: url }, vEd.base));
      if (!res || !res.ok) throw new Error((res && res.error) || "srv");
      vEd.saved = url;
      if (vEd.mode === "coach") { vEd.p.video = url; vNote = t("vcSavedN").replace("{c}", vEd.code); showList(); }
      else { setLocked(true); vfDone.textContent = t("vfSaved"); vfDone.hidden = false; }
    } catch (e) {
      vfErr.textContent = e && e.message === "not_found" ? t("eNotFound") : e && e.message === "session" ? t("aeSess") : e && e.message === "closed" ? t("vfEnded") : (e && e.name === "AbortError") || e instanceof TypeError ? t("eNet") : t("eSrv"); vfErr.hidden = false;
    } finally { vfBusy = false; vfSave.disabled = false; vfSave.textContent = t("vfSave"); }
  });
  vfBack.addEventListener("click", () => {
    if (vEd && vEd.mode === "coach") return showList();
    vHide(); lkBox.hidden = false; vEd = null; vfIn.value = ""; $("#f_lkCode").value = ""; authReset("lkBtn"); authFocus("lkBtn");
  });

  /* المدرب: كود بطاقته + هاتفه + بريده → قائمة أكواد لاعبيه → يختار لاعب ويضيف رابطه → التالي → «حفظ وتأكيد» */
  const vcErr = (m) => { $("#vc_err").textContent = m; $("#vc_err").hidden = !m; };
  $("#vc_code").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4); });
  /* فلاتر قائمة المدرب: بحث + الحالة + النوع + الحزام + الفئة العمرية. تظهر لما يزيد عدد اللاعبين عن VMIN */
  const VMIN = 6, vf = { q: "", st: "all", type: "all", belt: "", age: "" };
  const vSearch = document.createElement("input"); vSearch.type = "search"; vSearch.autocomplete = "off"; vSearch.setAttribute("enterkeyhint", "search");
  vSearch.addEventListener("input", () => { vf.q = vSearch.value; renderVItems(); });
  function renderVItems() {
    const ps = vCoach.players, box = $("#vc_list"), qv = normQ(vf.q); box.textContent = "";
    const shown = ps.filter((p) => (vf.st === "all" || (vf.st === "done") === !!p.video) && (vf.type === "all" || typeOfCode(p.code) === vf.type) && (!vf.belt || p.belt === vf.belt) && (!vf.age || p.ageCat === vf.age) && (!qv || matchQ(p, qv)));
    const filtered = !!qv || vf.st !== "all" || vf.type !== "all" || vf.belt || vf.age, rs = $("#vc_res");
    rs.hidden = !filtered; rs.textContent = shown.length ? t("mineResults").replace("{n}", shown.length).replace("{t}", ps.length) : t("mineNoRes");
    shown.forEach((p) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "vitem" + (p.video ? " done" : "");
      [["b", p.code], ["span", lang === "en" ? p.nameEn || p.nameAr : p.nameAr || p.nameEn], ["em", t(p.video ? "vcHas" : "vcNone")]].forEach(([tag, txt]) => { const el = document.createElement(tag); el.textContent = txt || ""; if (tag === "b") el.dir = "ltr"; b.appendChild(el); });
      b.addEventListener("click", () => { vNote = ""; openEditor({ mode: "coach", code: p.code, saved: p.video || "", p, data: p, base: { player: p.code, code: vCoach.cred.code, phone: vCoach.cred.phone, email: vCoach.cred.email } }); });
      box.appendChild(b);
    });
  }
  function buildVFilters() {
    const ps = vCoach.players, bar = $("#vc_filters"); bar.textContent = ""; bar.hidden = ps.length <= VMIN;
    if (bar.hidden) { Object.assign(vf, { q: "", st: "all", type: "all", belt: "", age: "" }); vSearch.value = ""; return; }
    const sb = document.createElement("div"); sb.className = "minesearch"; vSearch.value = vf.q; vSearch.placeholder = t("mineSearchPh"); vSearch.setAttribute("aria-label", t("mineSearchL")); sb.appendChild(vSearch); bar.appendChild(sb);
    const chips = (list, cur, set) => {
      const g = document.createElement("div"); g.className = "minefilter"; g.setAttribute("role", "group");
      list.forEach(([k, label]) => { const fb = document.createElement("button"); fb.type = "button"; fb.textContent = label; fb.setAttribute("aria-pressed", String(cur() === k)); fb.addEventListener("click", () => { set(k); [...g.children].forEach((c, i) => c.setAttribute("aria-pressed", String(list[i][0] === k))); renderVItems(); }); g.appendChild(fb); });
      bar.appendChild(g);
    };
    const nDone = ps.filter((p) => p.video).length;
    chips([["all", t("mineAll") + " (" + ps.length + ")"], ["none", t("vfNoneS") + " (" + (ps.length - nDone) + ")"], ["done", t("vfDoneS") + " (" + nDone + ")"]], () => vf.st, (k) => (vf.st = k));
    const nOf = (tp) => ps.filter((p) => typeOfCode(p.code) === tp).length;
    if (nOf("para") && nOf("sup")) chips([["all", t("mineAll")], ["para", t("badgePara") + " (" + nOf("para") + ")"], ["sup", t("badgeSup") + " (" + nOf("sup") + ")"]], () => vf.type, (k) => (vf.type = k));
    else vf.type = "all";
    const beltsHere = BELTS.filter((bt) => ps.some((p) => p.belt === bt[0])), agesHere = AGES.filter((a) => ps.some((p) => p.ageCat === a[1]));
    if (!beltsHere.some((bt) => bt[0] === vf.belt)) vf.belt = ""; if (!agesHere.some((a) => a[1] === vf.age)) vf.age = "";
    if (beltsHere.length > 1 || agesHere.length > 1) {
      const wrap = document.createElement("div"); wrap.className = "beltsel";
      const mkSel = (label, allTxt, items, cur, set) => { const sel = document.createElement("select"); sel.setAttribute("aria-label", label); sel.add(new Option(allTxt, "")); items.forEach(([v, txt, n]) => sel.add(new Option(txt + " (" + n + ")", v))); sel.value = cur; sel.addEventListener("change", () => { set(sel.value); renderVItems(); }); wrap.appendChild(sel); };
      if (beltsHere.length > 1) mkSel(t("belt"), t("allBelts"), beltsHere.map((bt) => [bt[0], lang === "en" ? bt[2] + " belt" : "الحزام " + bt[1], ps.filter((p) => p.belt === bt[0]).length]), vf.belt, (v) => (vf.belt = v));
      if (agesHere.length > 1) mkSel(t("ageL"), t("allAges"), agesHere.map((a) => [a[1], lang === "en" ? a[3] : a[2], ps.filter((p) => p.ageCat === a[1]).length]), vf.age, (v) => (vf.age = v));
      bar.appendChild(wrap);
    }
  }
  function showList() {
    vHide(); vList.hidden = false; vEd = null;
    const ps = vCoach.players, done = ps.filter((p) => p.video).length;
    $("#vc_count").textContent = ps.length ? t("vcCount").replace("{a}", done).replace("{b}", ps.length) : t("vcEmpty");
    buildVFilters(); renderVItems();
    $("#vc_note").textContent = vNote; $("#vc_note").hidden = !vNote; $("#vc_sum").hidden = true;
    $("#vc_finish").hidden = !ps.length;
  }
  $("#vc_btn").addEventListener("click", async () => {
    if (vfBusy) return; vcErr("");
    const cred = { code: $("#vc_code").value.trim(), phone: $("#vc_phone").value.trim(), email: $("#vc_email").value.trim().toLowerCase() };
    if (cred.code.length !== 4 || !cred.phone || !cred.email) return vcErr(t("mineReq"));
    if (!API) return vcErr(t("eSrv"));
    vfBusy = true; const b = $("#vc_btn"); b.disabled = true; b.textContent = t("saving");
    try {
      const r = await post(Object.assign({ action: "myplayers" }, cred));
      if (!r || !r.ok) throw new Error((r && r.error) || "srv");
      vCoach = { cred, players: r.players || [] }; vNote = ""; showList(); prefetchPhotos(vCoach.players, cred);
    } catch (err) { vcErr(err instanceof TypeError || err.name === "AbortError" ? t("eNet") : mineErrText(err.message)); }
    vfBusy = false; b.disabled = false; b.textContent = t("vcBtn");
  });
  $("#vc_finish").addEventListener("click", () => {
    const ps = vCoach.players, miss = ps.filter((p) => !p.video), s = $("#vc_sum");
    s.className = "vmsg " + (miss.length ? "closed" : "ok");
    s.textContent = miss.length ? t("vcSumMiss").replace("{a}", ps.length - miss.length).replace("{b}", ps.length).replace("{l}", miss.map((p) => p.code).join("، ")) : t("vcSumOk").replace("{n}", ps.length);
    s.hidden = false; $("#vc_note").hidden = true;
  });
  $("#vc_back").addEventListener("click", () => { vHide(); vRole.hidden = false; vcErr(""); });
  $("#vc_out").addEventListener("click", () => { vCoach = null; $("#vc_code").value = ""; $("#vc_phone").value = ""; $("#vc_email").value = ""; authReset("vc_btn"); vHide(); vRole.hidden = false; });
  $("#vrPlayer").addEventListener("click", () => { vHide(); lkBox.hidden = false; authFocus("lkBtn"); });
  $("#vrCoach").addEventListener("click", () => { vHide(); vCl.hidden = false; authFocus("vc_btn"); });

  /* ---------- الدخول بالمعرّف + الباسورد ---------- */
  const AUTH_ERR = { no_pass: "aeNoPass", bad_login: "aeBad", ambiguous: "aeAmb", wait: "aeWait", not_found: "eNotFound", weak_pass: "aeWeak", pass_mismatch: "aeMis", vcode_expired: "aeVexp", bad_vcode: "aeVbad", quota: "vQuota", mail_failed: "vMail", bad_email: "eEmail", session: "aeSess", has_pass: "aeHasPass", sess_expired: "aeFpExp", card_bad: "aeCardBad", card_has_pass: "aeCardHasPass" };
  const authErrText = (e) => t(AUTH_ERR[e] || "eSrv");
  function authReset(id) { const w = $('.auth[data-go="' + id + '"]'); if (w && w.authReset) w.authReset(); }
  function authFocus(id) { const w = $('.auth[data-go="' + id + '"]'); const i = w && !w.hidden && w.querySelector(".auId"); if (i) i.focus(); else if (w && w.nextElementSibling) { const f = w.nextElementSibling.querySelector("input"); if (f) f.focus(); } }
  /* زرار العين: يظهر/يخفي كلمة المرور */
  const EYE_ON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19c-7 0-11-7-11-7a19 19 0 0 1 5.1-5.9M9.9 5.2A9.6 9.6 0 0 1 12 5c7 0 11 7 11 7a19 19 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2"/><path d="M1 1l22 22"/></svg>';
  function addEye(inp) {
    if (!inp || inp.dataset.eye) return; inp.dataset.eye = "1";
    const wrap = document.createElement("span"); wrap.className = "pwWrap";
    inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
    const b = document.createElement("button"); b.type = "button"; b.className = "pwEye"; b.tabIndex = 0;
    const set = (show) => { inp.type = show ? "text" : "password"; b.innerHTML = show ? EYE_OFF : EYE_ON; const en = document.documentElement.lang === "en"; b.setAttribute("aria-label", show ? (en ? "Hide password" : "إخفاء كلمة المرور") : (en ? "Show password" : "إظهار كلمة المرور")); b.setAttribute("aria-pressed", show ? "true" : "false"); };
    b.addEventListener("click", () => { set(inp.type === "password"); inp.focus(); });
    set(false); wrap.appendChild(b);
  }
  document.querySelectorAll('input[type="password"]').forEach(addEye);
  document.querySelectorAll(".auth[data-auth]").forEach((w) => {
    const kind = w.dataset.auth, goId = w.dataset.go, goBtn = $("#" + goId), legacy = w.nextElementSibling;
    const el = (tag, cls, key, attr) => { const x = document.createElement(tag); if (cls) x.className = cls; if (key) { x.setAttribute(attr || "data-t", key); if ((attr || "data-t") === "data-t") x.textContent = t(key); else x.placeholder = t(key); } return x; };
    const inp = (key, type) => { const x = el("input", "", key, "data-tp"); x.type = type || "text"; x.autocomplete = type === "password" ? "current-password" : "username"; return x; };
    const idIn = inp("au_id"); idIn.classList.add("auId");
    const pwIn = inp("au_pass", "password");
    const go = el("button", "btn", "au_go"); go.type = "button";
    const err = el("p", "err auErr"); err.hidden = true;
    const firstL = el("button", "linkBtn", "au_first"); firstL.type = "button";
    const panel = el("div", "auPanel"); panel.hidden = true;
    const hint = el("p", "hint", "au_firstHint");
    const send = el("button", "btn ghost", "au_send"); send.type = "button";
    const sent = el("p", "hint auSent"); sent.hidden = true;
    const vIn = inp("au_vcode"); vIn.inputMode = "numeric"; vIn.autocomplete = "one-time-code";
    const n1 = inp("au_new", "password"), n2 = inp("au_new2", "password"); n1.autocomplete = n2.autocomplete = "new-password";
    const save = el("button", "btn", "au_save"); save.type = "button";
    const step2 = el("div", "auStep2"); step2.hidden = true; step2.append(vIn, n1, n2, save);
    panel.append(hint, send, sent, step2);
    /* أول دخول بكود البطاقة: الإيميل فوق + النوع (بارا/داعم) + آخر 4 أرقام، لأن الأرقام بتتكرر بين PTP وPTS */
    const cardL = el("button", "linkBtn", "au_cardL"); cardL.type = "button";
    const cardBox = el("div", "auCard"); cardBox.hidden = true;
    const cardHint = el("p", "hint", "au_cardHint");
    const cRow = el("div", "pfx"); cRow.dir = "ltr";
    /* PTP/PTS من القايمة، و"-2026-" ثابتة جنبها، والخانة لآخر 4 أرقام */
    let cPfx;
    if (kind === "coach") { cPfx = el("span"); cPfx.textContent = "PTA"; }
    else if (!SUP_OPEN) { cPfx = el("span"); cPfx.textContent = "PTP"; }
    else {
      cPfx = el("select"); cPfx.setAttribute("aria-label", "PTP / PTS");
      ["PTP", "PTS"].forEach((v) => { const o = el("option"); o.value = o.textContent = v; cPfx.appendChild(o); });
    }
    const cYear = el("span", "pfxMid"); cYear.textContent = "-2026-";
    const cDig = inp("au_c4"); cDig.inputMode = "numeric"; cDig.maxLength = 4; cDig.autocomplete = "off";
    cRow.append(cPfx, cYear, cDig);
    const cardGo = el("button", "btn", "au_cardGo"); cardGo.type = "button";
    cardGo.style.cssText = "display:block;margin:18px auto 0";
    cardBox.append(cardHint, cRow, cardGo);
    const fpBox = el("div", "auFirst"); fpBox.hidden = true;
    const fpHint = el("p", "hint", "au_fpHint");
    const f1 = inp("au_new", "password"), f2 = inp("au_new2", "password"); f1.autocomplete = f2.autocomplete = "new-password";
    const fpSave = el("button", "btn", "au_save"); fpSave.type = "button";
    fpSave.style.cssText = save.style.cssText = "display:block;margin:18px auto 0";
    fpBox.append(fpHint, f1, f2, fpSave);
    w.append(idIn, pwIn, go, err, fpBox, cardL, cardBox, firstL, panel);
    [pwIn, n1, n2, f1, f2].forEach(addEye);
    if (goBtn) goBtn.classList.add("authHide");
    if (legacy) legacy.hidden = true;   // خانات الكود/الإيميل/التليفون القديمة: مخفية ومتملية من الجلسة بس
    let busy = false, acct = "", timer = 0, ftok = "";
    function firstStep(r) {   // حساب قديم: كتب كود بطاقته مكان كلمة المرور ← يختار كلمة مرور مرتين
      ftok = r.ftok; pwIn.value = ""; panel.hidden = true; cardBox.hidden = true; cardGo.hidden = true; cardL.hidden = true; firstL.hidden = true; fpBox.hidden = false; show(""); f1.focus();
    }
    fpSave.addEventListener("click", () => {
      const pass = f1.value, pass2 = f2.value;
      if (!ftok || !pass || !pass2) return show(t("aeNeed"));
      if (pass.length < 6 || pass.length > 64) return show(t("aeWeak"));
      if (pass !== pass2) return show(t("aeMis"));
      call({ action: "firstpass", ftok, pass, pass2 }, fpSave, (r) => { ftok = ""; f1.value = f2.value = ""; fpBox.hidden = true; setCard(false); useSession(r); });
    });
    [f1, f2].forEach((x) => x.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); fpSave.click(); } }));
    const show = (m) => { err.textContent = m || ""; err.hidden = !m; };
    const typeOk = (who) => kind === "coach" ? who.type === "coach" : /^PT[PS]-/.test(who.code || "");
    function useSession(r) {
      const who = r.who || {};
      if (!typeOk(who)) return show(t(kind === "coach" ? "aeTypeC" : "aeTypeP"));
      SID = r.sid || "";
      const c = who.code || "", d4 = c.slice(-4);
      if (goId === "lkBtn") { $("#f_lkPhone").value = who.phone || ""; $("#f_lkEmail").value = who.email || ""; $("#f_lkPfx").value = c.slice(0, 9); $("#f_lkCode").value = d4; }
      else if (goId === "vc_btn") { $("#vc_code").value = d4; $("#vc_phone").value = who.phone || ""; $("#vc_email").value = who.email || ""; }
      else { $("#f_mineCode").value = d4; $("#f_minePhone").value = who.phone || ""; $("#f_mineEmail").value = who.email || ""; }
      pwIn.value = n1.value = n2.value = vIn.value = ""; panel.hidden = true; show("");
      if (goBtn) goBtn.click();
    }
    async function call(body, btn, ok) {
      if (busy) return; if (!API) return show(t("eSrv"));
      busy = true; btn.disabled = true; show("");
      let r = null;
      try {
        r = await post(body);
        if (r && !r.ok && r.error === "set_pass" && r.ftok) { busy = false; btn.disabled = false; return firstStep(r); }
        if (!r || !r.ok) throw new Error(btn === cardGo && r && /^(no_pass|bad_login|not_found)$/.test(r.error) ? "card_bad" : (r && r.error) || "srv");
      }
      catch (e) { r = null; show(e instanceof TypeError || e.name === "AbortError" ? t("eNet") : authErrText(e.message)); }
      busy = false; btn.disabled = false;
      if (r) ok(r);
    }
    go.addEventListener("click", () => {
      const id = idIn.value.trim(), pass = pwIn.value;
      if (!id || !pass) return show(t("aeNeed"));
      call({ action: "login", id, pass, kind }, go, useSession);
    });
    [idIn, pwIn].forEach((x) => x.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); go.click(); } }));
    [vIn, n1, n2].forEach((x) => x.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); save.click(); } }));
    firstL.addEventListener("click", () => { panel.hidden = !panel.hidden; cardBox.hidden = true; show(""); });
    /* وضع البطاقة: تختفي خانة كلمة المرور وزرار الدخول، وتظهر الإيميل + الكود */
    const setCard = (on) => {
      /* في وضع البطاقة «متابعة» تتنقل جنب «رجوع» في صف الأزرار تحت */
      const acts = goBtn && goBtn.parentNode;
      if (acts && acts.classList.contains("acts")) {
        if (on) { acts.insertBefore(cardGo, acts.firstChild); cardGo.style.cssText = ""; cardGo.classList.add("fill"); }
        else if (cardGo.parentNode !== cardBox) { cardBox.append(cardGo); cardGo.style.cssText = "display:block;margin:18px auto 0"; cardGo.classList.remove("fill"); }
      }
      cardBox.hidden = !on; cardGo.hidden = false; cardL.hidden = false; pwIn.parentNode.hidden = on; go.hidden = on; firstL.hidden = on; panel.hidden = true; fpBox.hidden = true; show("");
      const lk = on ? "au_cardBack" : "au_cardL"; cardL.dataset.t = lk; cardL.textContent = t(lk);
      const pk = on ? "au_cardEmail" : "au_id"; idIn.dataset.tp = pk; idIn.placeholder = t(pk);
    };
    cardL.addEventListener("click", () => { const on = cardBox.hidden; setCard(on); if (on) (idIn.value.trim() ? cDig : idIn).focus(); else pwIn.focus(); });
    cDig.addEventListener("input", () => { cDig.value = cDig.value.replace(/\D/g, "").slice(0, 4); });
    cardGo.addEventListener("click", () => {
      const id = idIn.value.trim(), dg = cDig.value.replace(/\D/g, "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id) || dg.length !== 4) { show(t("aeCard")); (id ? cDig : idIn).focus(); return; }
      const pfx = (cPfx.tagName === "SELECT" ? cPfx.value : cPfx.textContent) + "-2026-";
      call({ action: "login", id, pass: pfx + dg, kind }, cardGo, useSession);
    });
    cDig.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); cardGo.click(); } });
    send.addEventListener("click", () => {
      const id = idIn.value.trim(); if (!id) { show(t("aeNeed")); idIn.focus(); return; }
      call({ action: "passcode", id, lang, kind }, send, (r) => {
        acct = r.acct || ""; sent.textContent = t("au_sent").replace("{e}", r.to || ""); sent.hidden = false; step2.hidden = false; vIn.focus();
        let s = 60; clearInterval(timer); send.disabled = true;
        const tick = () => { send.textContent = t("au_send") + " " + t("au_resend").replace("{s}", s); if (--s < 0) { clearInterval(timer); timer = 0; send.disabled = false; send.textContent = t("au_send"); } };
        tick(); timer = setInterval(tick, 1000);
      });
    });
    save.addEventListener("click", () => {
      const vcode = vIn.value.replace(/\D/g, ""), pass = n1.value, pass2 = n2.value;
      if (!acct || !vcode || !pass || !pass2) return show(t("aeNeed"));
      if (pass !== pass2) return show(t("aeMis"));
      call({ action: "setpass", acct, vcode, pass, pass2 }, save, useSession);
    });
    w.authReset = () => { setCard(false); cDig.value = ""; idIn.value = pwIn.value = vIn.value = n1.value = n2.value = f1.value = f2.value = ""; ftok = ""; fpBox.hidden = true; panel.hidden = true; step2.hidden = true; sent.hidden = true; show(""); };
  });

  /* دخول مباشر للفيديو بنوع اللاعب: player.html?video=1&role=player أو role=coach */
  const roleQ = (new URLSearchParams(location.search)).get("role");
  if (videoFlow && roleQ === "player") { vHide(); lkBox.hidden = false; }
  if (videoFlow && roleQ === "coach") { vHide(); vCl.hidden = false; }

  /* ---------- الفيديو الترويجي ---------- */
  const promoYes = () => ($("input[name=promo]:checked") || {}).value === "yes";
  $("#promoBox").addEventListener("change", () => { $("#promoMore").hidden = !promoYes(); });
  $("#f_coachVid").addEventListener("change", (e) => { $("#coachImg").hidden = !e.target.checked; });

  /* ---------- أمر ChatGPT الجاهز لصورة لاعب احترافية ---------- */
  (function () {
    const btn = $("#aiBtn"), box = $("#aiBox"), ta = $("#aiText"); if (!btn) return;
    ta.value = window.AI_PROMPT_PLAYER || "";
    btn.addEventListener("click", () => { const open = box.hidden; box.hidden = !open; btn.setAttribute("aria-expanded", String(open)); });
    const copy = async () => { try { await navigator.clipboard.writeText(ta.value); } catch (e) { ta.removeAttribute("readonly"); ta.select(); try { document.execCommand("copy"); } catch (x) {} ta.setAttribute("readonly", ""); } };
    const flash = (el, key) => { el.textContent = t("aiCopied"); setTimeout(() => { el.textContent = t(key); }, 1800); };
    $("#aiCopy").addEventListener("click", async () => { await copy(); flash($("#aiCopy"), "aiCopy"); });
    $("#aiGo").addEventListener("click", async () => { await copy(); flash($("#aiGo"), "aiGo"); window.open("https://chatgpt.com/", "_blank", "noopener"); });
  })();

  /* ---------- اللغة ---------- */
  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
    document.querySelectorAll("[data-t]").forEach((el) => { const k = el.dataset.t; if (T[lang][k]) el.textContent = T[lang][k]; });
    document.querySelectorAll("[data-tp]").forEach((el) => { const k = el.dataset.tp; if (T[lang][k]) el.placeholder = T[lang][k]; });
    document.title = t($("#pageTitle").dataset.t || "title") + " — " + (lang === "en" ? "Arab Para Taekwondo Basics 2026" : "أساسيات البارا تايكوندو 2026");
    const sb = $("#submitBtn"); if (!busy) sb.textContent = t(sb.dataset.t);
    $("#langBtn").textContent = t("lang"); $("#demoBanner").hidden = !!API; if (mineCred) renderMine();
    fillSelects(); fillDialOpts(); numberBlocks(); applyRole(); infoAll(); draw();
    document.querySelectorAll("#f_video, [data-k=video]").forEach((i) => { if (!VIDEO_OPEN) { i.placeholder = t("vClosedPh"); i.dir = lang === "en" ? "ltr" : "rtl"; } });
  }
  $("#langBtn").addEventListener("click", () => { lang = lang === "en" ? "ar" : "en"; try { localStorage.setItem("lang", lang); } catch (e) {} applyLang(); });

  /* ---------- فيديو شرح التسجيل ---------- */
  (() => {
    const m = /(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/.exec((typeof CONFIG !== "undefined" && CONFIG.guideVideo) || "");
    if (!m) return;
    const btn = $("#guideBtn"), dlg = $("#guideDlg"), bg = $("#guideBg"), hd = $("#guideHd"), mv = $("#guideMv"), vol = $("#guideVol"), volIn = $("input", vol), volOut = $("output", vol), minB = $("#guideMin"), xB = $("#guideX"), wideB = $("#guideWide"), backB = $("#guideBack"), fwdB = $("#guideFwd");
    btn.hidden = false;
    let curT = 0, dur = 0, hello = 0;
    const cmd =(func, args) => { const f = $("iframe", mv); if (f && f.contentWindow) f.contentWindow.postMessage(JSON.stringify({ event: "command", func, args: args || [] }), "*"); };
    const setVol = (v) => { v = Math.max(0, Math.min(100, +v)); volIn.value = v; volOut.textContent = v + "%"; if (v > 0) cmd("unMute"); cmd("setVolume", [v]); if (v === 0) cmd("mute"); };
    volIn.addEventListener("input", () => setVol(volIn.value));
    vol.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => setVol(+volIn.value + +b.dataset.d)));
    btn.addEventListener("click", () => {
      const f = document.createElement("iframe");
      f.title = t("guideT"); f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
      f.src = `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
      f.addEventListener("load", () => { clearInterval(hello); listen(); hello = setInterval(listen, 1000); });
      curT = 0; volIn.value = 100; volOut.textContent = "100%";
      xB.setAttribute("aria-label", t("guideClose"));
      dlg.hidden = false; setMini(false); setWide(false); mv.replaceChildren(f); xB.focus();
    });
    const listen = () => { const f = $("iframe", mv); if (f && f.contentWindow) f.contentWindow.postMessage(JSON.stringify({ event: "listening" }), "*"); };
    window.addEventListener("message", (e) => { // الوقت الحالي للفيديو من مشغّل يوتيوب
      const f = $("iframe", mv); if (!f || e.source !== f.contentWindow) return;
      let d; try { d = JSON.parse(e.data); } catch (x) { return; }
      if (d && d.info && d.info.duration) dur = d.info.duration;
      if (d && d.info && typeof d.info.currentTime === "number") { curT = d.info.currentTime; clearInterval(hello); }
    });
    function setMini(on) { // لا نحرّك الإطار في الصفحة حتى لا يُعاد تحميل الفيديو
      dlg.classList.toggle("mini", on); bg.hidden = on;
      document.documentElement.classList.toggle("guide-lock", !on);
      dlg.toggleAttribute("aria-modal", false); if (!on) dlg.setAttribute("aria-modal", "true");
      dlg.style.left = dlg.style.top = dlg.style.bottom = "";
      minB.dataset.t = on ? "guideMax" : "guideMin"; minB.textContent = t(minB.dataset.t);
      backB.dataset.t = on ? "guideBackS" : "guideBack"; backB.textContent = t(backB.dataset.t); backB.setAttribute("aria-label", t("guideBack"));
      fwdB.dataset.t = on ? "guideFwdS" : "guideFwd"; fwdB.textContent = t(fwdB.dataset.t); fwdB.setAttribute("aria-label", t("guideFwd"));
    }
    function setWide(on) {
      dlg.classList.toggle("wide", on);
      wideB.dataset.t = on ? "guideTall" : "guideWide"; wideB.textContent = t(wideB.dataset.t);
      if (dlg.style.top) { const r = dlg.getBoundingClientRect(); moveTo(r.left, r.top); } // تبقى النافذة المسحوبة داخل الشاشة
    }
    wideB.addEventListener("click", () => setWide(!dlg.classList.contains("wide")));
    function closeGuide() {
      clearInterval(hello); mv.replaceChildren(); dlg.hidden = bg.hidden = true; // يوقف الفيديو والصوت
      document.documentElement.classList.remove("guide-lock"); btn.focus();
    }
    minB.addEventListener("click", () => setMini(!dlg.classList.contains("mini")));
    xB.addEventListener("click", closeGuide); bg.addEventListener("click", closeGuide);
    const seekBy = (s) => { curT = Math.max(0, curT + s); if (dur) curT = Math.min(curT, Math.max(0, dur - 1)); cmd("seekTo", [curT, true]); };
    backB.addEventListener("click", () => seekBy(-10));
    fwdB.addEventListener("click", () => seekBy(10));
    dlg.addEventListener("keydown", (e) => { // Esc وحصر التنقل بالتاب في العرض الكبير فقط
      if (dlg.classList.contains("mini")) return;
      if (e.key === "Escape") { closeGuide(); return; }
      if (e.key !== "Tab") return;
      const all = [...dlg.querySelectorAll("button, input, iframe")], first = all[0], last = all[all.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    /* سحب النافذة الصغيرة من شريطها العلوي */
    const clamp = (x, y) => [Math.max(0, Math.min(x, innerWidth - dlg.offsetWidth)), Math.max(0, Math.min(y, innerHeight - dlg.offsetHeight))];
    const moveTo = (x, y) => { [x, y] = clamp(x, y); dlg.style.left = x + "px"; dlg.style.top = y + "px"; dlg.style.bottom = "auto"; };
    let drag = null;
    hd.addEventListener("pointerdown", (e) => {
      if (!dlg.classList.contains("mini") || e.target.closest("button")) return;
      const r = dlg.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      hd.setPointerCapture(e.pointerId);
    });
    hd.addEventListener("pointermove", (e) => { if (drag) moveTo(e.clientX - drag.dx, e.clientY - drag.dy); });
    const endDrag = () => { drag = null; };
    hd.addEventListener("pointerup", endDrag); hd.addEventListener("pointercancel", endDrag);
    window.addEventListener("resize", () => { if (!dlg.hidden && dlg.classList.contains("mini") && dlg.style.top) { const r = dlg.getBoundingClientRect(); moveTo(r.left, r.top); } });
  })();

  /* الميزة مقفولة: الصفحة بنفس شكلها القديم (زرار إضافة واحد، وبداية الكود PTP ثابتة) */
  if (!SUP_OPEN) {
    $("#mineAddS").remove();
    const ap = $("#mineAddP"); ap.className = "btn addp"; ap.style.cssText = "max-width:520px;width:100%;margin-inline:auto";
    const sp = ap.querySelector("[data-t]"); sp.dataset.t = "mineAdd"; sp.textContent = t("mineAdd");
    $("#mineAdd").style.gridTemplateColumns = "1fr";
    const ps = $("#f_lkPfx"); ps.value = "PTP-2026-"; ps.hidden = true;
    const fix = document.createElement("span"); fix.textContent = "PTP-2026-"; ps.after(fix);
  }
  /* نقطة ربط لـ bulk.js (التسجيل بالجملة وروابط الفيديو بـ Excel) */
  window.PTK_X = {
    $, t, get lang() { return lang; }, post, get API() { return API; }, DEMO, VIDEO_OPEN, SUP_OPEN, BELTS, PARA, AGES, COUNTRIES, DIAL,
    ageOf, ageCat, ytId, ytUrl, thumbOk, loadImg, renderCanvas, photoJpeg, blobOf, makeZip, newRid, assetsReady, fontsReady,
    phoneFor: (phone, countryEn) => normPhone(phone, { value: String(countryEn || "").toLowerCase() }),
    mine: () => ({ cred: mineCred, coach: mineCoach, token: mineToken, players: minePlayers }),
    vcoach: () => vCoach,
    refreshVideoList: () => { if (vCoach) showList(); },
  };
  fillSelects(); applyRole(); infoAll();
  Promise.all([assetsReady, fontsReady]).then(() => { applyLang(); canvas.classList.add("ready"); });

  /* دخول مباشر لـ«لاعبيني»: player.html?mine=1 */
  if (/[?&]mine=1(?:&|$)/.test(location.search)) { modeBox.hidden = true; mineBox.hidden = false; showMineForm(); }

  /* دخول مباشر لتعديل البطاقة: player.html?edit=1 */
  if (/[?&]edit=1(?:&|$)/.test(location.search)) { modeBox.hidden = true; lkBox.hidden = false; }
})();
