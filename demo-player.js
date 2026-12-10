/* وضع التجربة لصفحة اللاعب: player.html?demo=1
   سيرفر وهمي داخل المتصفح بدل Apps Script. لا شيء يُرسل للشيت أو Drive.
   البيانات تبقى في نفس التبويب فقط (sessionStorage)، والصور في الذاكرة لحد ما الصفحة تتقفل. */
(() => {
  "use strict";
  if (!/[?&]demo=1(&|$)/.test(location.search)) return;
  /* وضع التجربة محلي فقط (localhost أو ملف على الجهاز): على الموقع المنشور مغلق لحد ما يُعلن عن اللاعب الداعم */
  if (!/^(localhost|127\.0\.0\.1|\[::1\])?$/.test(location.hostname)) return;
  const KEY = "ptk_demo_v3";   // غيّر الرقم لما تتغيّر بيانات seed عشان التبويبات المفتوحة تاخد الجديد
  const seed = () => {
    const P = (code, nameAr, nameEn, clubAr, clubEn, birth, belt, para, gender, phone, guardian) => ({
      code, role: "player", nameAr, nameEn, clubAr, clubEn, countryAr: "مصر", countryEn: "Egypt", birth, belt, para, gender, phone, guardian,
      coachCode: "PTA-2026-0000", email: code.endsWith("9001") ? "demo@example.com" : "demo" + code.slice(-4) + "@example.com", fake: true, promo: "no", whatsapp: "", coachInVideo: "no", video: "",
    });
    return {
      next: { PTP: 9011, PTS: 9011 },
      players: [
        P("PTP-2026-9001", "يوسف تجريبي", "Youssef Demo", "نادي الاختبار", "Demo Club", "2016-03-12", "yellow", "P40", "m", "+201111111111", "أحمد تجريبي"),
        P("PTP-2026-9002", "مريم تجريبية", "Mariam Demo", "نادي الاختبار", "Demo Club", "2013-07-20", "green", "P20", "f", "+201222222222", "محمود تجريبي"),
        P("PTP-2026-9003", "عمر تجريبي", "Omar Demo", "نادي التجربة", "Trial Club", "2019-01-05", "white", "P10", "m", "+201000000000", "سعيد تجريبي"),
        P("PTS-2026-9004", "سارة داعمة", "Sara Demo", "نادي الاختبار", "Demo Club", "2014-09-01", "blue", "", "f", "+201333333333", "خالد تجريبي"),
        P("PTS-2026-9005", "آدم داعم", "Adam Demo", "نادي التجربة", "Trial Club", "2017-02-15", "yellow", "", "m", "+201000000000", "حسن تجريبي"),
        P("PTP-2026-9006", "ليلى تجريبية", "Layla Demo", "نادي الأبطال", "Champions Club", "2011-05-30", "red", "P30", "f", "+201444444444", "كريم تجريبي"),
        P("PTP-2026-9007", "كريم تجريبي", "Karim Demo", "نادي الأبطال", "Champions Club", "2009-11-02", "black", "P50", "m", "+201555555555", "سامي تجريبي"),
        P("PTP-2026-9008", "هنا تجريبية", "Hana Demo", "نادي الاختبار", "Demo Club", "2015-08-14", "blue", "P10", "f", "+201666666666", "وليد تجريبي"),
        P("PTS-2026-9009", "ياسين داعم", "Yassin Demo", "نادي الأبطال", "Champions Club", "2012-01-19", "green", "", "m", "+201777777777", "هاني تجريبي"),
        P("PTP-2026-9010", "نور تجريبية", "Nour Demo", "نادي التجربة", "Trial Club", "2018-04-09", "yellow", "P20", "f", "+201888888888", "ماجد تجريبي"),
      ],
    };
  };
  let db;
  try { db = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) {}
  if (!db || !Array.isArray(db.players)) db = seed();
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} };
  const photos = {}, cards = {};   // صور وبطاقات: في الذاكرة فقط
  /* صورة بديلة للاعبين الوهميين: خلفية ملونة وأول حرف من الاسم */
  const fakePhoto = (x) => {
    try {
      const c = document.createElement("canvas"); c.width = 400; c.height = 500;
      const g = c.getContext("2d"), hue = [...x.code].reduce((s, ch) => s + ch.charCodeAt(0), 0) % 360;
      g.fillStyle = "hsl(" + hue + ",45%,38%)"; g.fillRect(0, 0, 400, 500);
      g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.arc(200, 190, 85, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(200, 470, 150, 160, 0, Math.PI, 0); g.fill();
      g.fillStyle = "hsl(" + hue + ",45%,30%)"; g.font = "bold 90px Cairo, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(String(x.nameEn || "?").charAt(0).toUpperCase(), 200, 195);
      return c.toDataURL("image/jpeg", 0.85);
    } catch (e) { return ""; }
  };
  const photoOf = (x) => photos[x.code] || (x.fake ? (photos[x.code] = fakePhoto(x)) : "");
  const typ = (c) => (/^PTS-/.test(String(c || "")) ? "sup" : "para");
  const find = (c) => db.players.find((x) => x.code === c);
  /* الفئة العمرية: نفس حساب الصفحة تقريبًا (العمر في 31/12/2026) */
  const ageCat = (birth) => {
    const b = new Date(birth), ref = new Date("2026-12-31");
    if (isNaN(b)) return "";
    let a = ref.getFullYear() - b.getFullYear(); if (ref < new Date(ref.getFullYear(), b.getMonth(), b.getDate())) a--;
    const cut = [[8, "U8"], [11, "U11"], [14, "U14"], [17, "U17"], [30, "U30"], [40, "U40"], [50, "U50"]].find((c) => a < c[0]);
    return cut ? cut[1] : "O50";
  };
  const FIELDS = ["role", "nameAr", "nameEn", "gender", "birth", "countryAr", "countryEn", "clubAr", "clubEn", "belt", "para", "coachCode", "guardian", "email", "phone", "promo", "whatsapp", "coachInVideo", "video"];
  const pick = (b) => { const o = {}; FIELDS.forEach((k) => { if (b[k] !== undefined) o[k] = b[k]; }); return o; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  window.PTK_DEMO = async function (b) {
    await wait(350);   // إحساس بسيط بالانتظار زي السيرفر الحقيقي
    // زي السيرفر: أكشنات بيانات اللاعبين محتاجة جلسة دخول بالباسورد
    if (["lookup", "setvideo", "myplayers", "playercard", "playerphoto", "deleteplayer", "update"].indexOf(b.action) >= 0 && b.sid !== "demo-sid")
      return { ok: false, error: "session" };
    switch (b.action) {
      case "sendcode": return { ok: true };
      /* حسابات بكلمة مرور (تجربة): المدرب 0000 ولاعبي الشيت الوهمي. الكلمة الافتراضية 123456، كود التأكيد 111111 */
      case "login": case "passcode": case "setpass": case "firstpass": {
        db.pass = db.pass || {}; db.acct = db.acct || {};
        const acc = (id) => {
          const s = String(id || "").trim().toLowerCase(), dg = s.replace(/\D/g, "");
          if (b.kind === "coach") return (/^(pta-2026-)?0000$/.test(s) || s === "demo@example.com") ? { code: "PTA-2026-0000", type: "coach", nameAr: "مدرب تجريبي", nameEn: "Demo Coach", email: "demo@example.com", phone: "+201000000000" } : null;
          const x = db.players.find((p) => p.code.toLowerCase() === s || (s.includes("@") && String(p.email || "").toLowerCase() === s) || (s.length === 4 && p.code.endsWith("-" + s)) || (dg.length >= 8 && String(p.phone).replace(/\D/g, "").endsWith(dg.slice(-8))));
          return x ? { code: x.code, type: "player", nameAr: x.nameAr, nameEn: x.nameEn, email: x.email, phone: x.phone } : null;
        };
        const sess = (w) => ({ ok: true, sid: "demo-sid", token: "demo", who: w });
        if (b.action === "login") {
          const w = acc(b.id); if (!w) return { ok: false, error: "not_found" };
          const p = db.pass[w.code], pw = String(b.pass || "").trim(), id = String(b.id || "").trim();
          // حساب قديم من غير باسورد: كود البطاقة (أو 4 أرقام) مكان الباسورد، والمعرّف لازم نفس الإيميل المسجّل — زي السيرفر
          const isCard = pw.toUpperCase().replace(/\s/g, "") === w.code;   // الكود كامل بس، مش 4 أرقام
          if (!p && isCard && /@/.test(id) && String(w.email || "").toLowerCase() === id.toLowerCase()) {
            const ft = "ft-" + Date.now(); db.ftok = { [ft]: w }; save();
            return { ok: false, error: "set_pass", ftok: ft, who: w };
          }
          if (p && isCard && /@/.test(id) && String(w.email || "").toLowerCase() === id.toLowerCase()) return { ok: false, error: "card_has_pass" };
      if (!p) return { ok: false, error: "no_pass" };
          return p === b.pass ? sess(w) : { ok: false, error: "bad_login" };
        }
        if (b.action === "firstpass") {
          if (String(b.pass || "").length < 6) return { ok: false, error: "weak_pass" };
          if (b.pass !== b.pass2) return { ok: false, error: "pass_mismatch" };
          const w = (db.ftok || {})[b.ftok]; if (!w) return { ok: false, error: "sess_expired" };
          if (db.pass[w.code]) return { ok: false, error: "has_pass" };
          db.pass[w.code] = b.pass; delete db.ftok[b.ftok]; save(); return sess(w);
        }
        if (b.action === "passcode") {
          const w = acc(b.id); if (!w) return { ok: false, error: "not_found" };
          const id = "demo-" + w.code; db.acct[id] = w; save();
          return { ok: true, acct: id, to: "d***@example.com", has: !!db.pass[w.code] };
        }
        const w = db.acct[b.acct]; if (!w) return { ok: false, error: "not_found" };
        if (String(b.pass || "").length < 6) return { ok: false, error: "weak_pass" };
        if (b.pass !== b.pass2) return { ok: false, error: "pass_mismatch" };
        if (String(b.vcode) !== "111111") return { ok: false, error: "bad_vcode" };
        db.pass[w.code] = b.pass; save(); return sess(w);
      }
      case "myplayers":
        return { ok: true, token: "demo", coach: { nameAr: "مدرب تجريبي", nameEn: "Demo Coach", countryAr: "مصر", countryEn: "Egypt", clubs: [{ ar: "نادي الاختبار", en: "Demo Club" }, { ar: "نادي التجربة", en: "Trial Club" }] },
          players: db.players.filter((x) => x.role === "player").map((x) => ({ code: x.code, nameAr: x.nameAr, nameEn: x.nameEn, clubAr: x.clubAr, clubEn: x.clubEn, countryAr: x.countryAr, countryEn: x.countryEn,
            birth: x.birth, belt: x.belt, ageCat: ageCat(x.birth), para: x.para, type: typ(x.code), hasCard: !!cards[x.code], hasPhoto: !!photos[x.code] || !!x.fake, video: x.video || "" })) };
      case "lookup": {
        const x = find(b.player || b.code);
        if (!x) return { ok: false, error: "not_found" };
        const dg = (s) => String(s || "").replace(/\D/g, "").slice(-8);
        if (b.vf && (String(b.email || "").toLowerCase() !== x.email || dg(b.phone) !== dg(x.phone))) return { ok: false, error: "not_found" };   // زر «إرسال الفيديو»: تحقق حقيقي من الإيميل والهاتف
        return { ok: true, code: x.code, token: "demo", data: Object.assign({}, x, { photo: photoOf(x), phone: b.player ? x.phone : (b.phone || x.phone), email: b.player ? x.email : (b.email || x.email) }) };
      }
      case "setvideo": {
        const x = find(b.player || b.code);
        if (!x) return { ok: false, error: "not_found" };
        x.video = b.video; save(); return { ok: true, code: x.code };
      }
      case "register": {
        // تسجيل جديد: كلمة مرور مرتين بدل كود الإيميل (المدرب اللي بيسجّل لاعبيه بجلسته مش محتاج)
        const withPass = b.sid !== "demo-sid";
        if (withPass && String(b.pass || "").length < 6) return { ok: false, error: "weak_pass" };
        if (withPass && b.pass !== b.pass2) return { ok: false, error: "pass_mismatch" };
        const k = b.ptype === "sup" ? "PTS" : "PTP", code = k + "-2026-" + db.next[k]++;
        const o = Object.assign(pick(b), { code });
        if (k === "PTS") o.para = "";
        db.players.push(o); if (b.photo) photos[code] = b.photo;
        db.pass = db.pass || {}; if (withPass) db.pass[code] = b.pass; save();
        return withPass ? { ok: true, code, token: "demo", sid: "demo-sid" } : { ok: true, code, token: "demo" };
      }
      case "update": {
        const x = find(b.code);
        if (!x) return { ok: false, error: "not_found" };
        Object.assign(x, pick(b), { code: x.code, role: x.role }); if (b.photo) photos[x.code] = b.photo; save();
        return { ok: true, code: x.code };
      }
      case "card": if (b.code && b.card) cards[b.code] = b.card; return { ok: true };
      case "playerphoto": { const x = find(b.player), ph = x && photoOf(x); return ph ? { ok: true, photo: ph } : { ok: false, error: "not_found" }; }
      case "playercard": return cards[b.player] ? { ok: true, name: b.player + "-card.jpg", card: cards[b.player] } : { ok: false, error: "not_found" };
      case "deleteplayer": {
        const i = db.players.findIndex((x) => x.code === b.player);
        if (i < 0) return { ok: false, error: "not_found" };
        db.players.splice(i, 1); save(); return { ok: true };
      }
      default: return { ok: false, error: "bad_action" };
    }
  };

  /* شريط ثابت فوق الصفحة يوضح إنها تجربة */
  const bar = () => {
    if (document.getElementById("demoBar")) return;
    const en = document.documentElement.lang === "en";
    const d = document.createElement("div"); d.id = "demoBar"; d.setAttribute("role", "status");
    d.style.cssText = "position:sticky;top:0;z-index:999;background:#f2c91b;color:#111;font:700 14px/1.5 Cairo,system-ui,sans-serif;text-align:center;padding:8px 16px";
    d.innerHTML = en
      ? "Demo version: nothing is saved. Coach: demo@example.com with card code 0000 in the password field, then set a password. Forgot-password code: 111111. <a href='player.html' style='color:#111'>Real page</a>"
      : "نسخة تجريبية: لا يتم حفظ أي بيانات. المدرب: demo@example.com وكود البطاقة 0000 مكان كلمة المرور، وبعدها اختار كلمة مرور. كود «نسيت كلمة المرور»: 111111. <a href='player.html' style='color:#111'>الصفحة الحقيقية</a>";
    document.body.prepend(d);
  };
  if (document.body) bar(); else document.addEventListener("DOMContentLoaded", bar);
})();
