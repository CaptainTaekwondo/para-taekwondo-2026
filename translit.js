/* تحويل الاسم العربي إلى حروف إنجليزية (قاموس أسماء شائعة + قواعد حروف). النتيجة مقترح قابل للتعديل. */
(function () {
  "use strict";
  const D = {
    "محمد": "Mohamed", "احمد": "Ahmed", "أحمد": "Ahmed", "محمود": "Mahmoud", "مصطفى": "Mostafa", "مصطفي": "Mostafa", "علي": "Ali", "على": "Ali", "عمر": "Omar", "عمرو": "Amr", "يوسف": "Youssef", "ياسين": "Yassin", "ابراهيم": "Ibrahim", "إبراهيم": "Ibrahim", "اسماعيل": "Ismail", "إسماعيل": "Ismail", "اسلام": "Islam", "إسلام": "Islam", "حسن": "Hassan", "حسين": "Hussein", "خالد": "Khaled", "عادل": "Adel", "سعيد": "Saeed", "سيد": "Sayed", "السيد": "El Sayed", "طارق": "Tarek", "زياد": "Ziad", "كريم": "Karim", "مازن": "Mazen", "مالك": "Malek", "ماجد": "Maged", "مروان": "Marwan", "ادم": "Adam", "آدم": "Adam", "رامي": "Ramy", "رامى": "Ramy", "سامي": "Samy", "سامى": "Samy", "شريف": "Sherif", "هاني": "Hany", "هانى": "Hany", "وليد": "Walid", "ياسر": "Yasser", "يحيى": "Yahya", "يحيي": "Yahya", "انس": "Anas", "أنس": "Anas", "بلال": "Belal", "جاسر": "Gaser", "حمزة": "Hamza", "حمزه": "Hamza", "ربيع": "Rabie", "رمضان": "Ramadan", "زكريا": "Zakaria", "سليمان": "Soliman", "صلاح": "Salah", "عثمان": "Osman", "عصام": "Essam", "عماد": "Emad", "فارس": "Fares", "فتحي": "Fathy", "فهد": "Fahd", "قاسم": "Kassem", "لؤي": "Louay", "ماهر": "Maher", "محسن": "Mohsen", "مؤمن": "Moamen", "مجدي": "Magdy", "معاذ": "Moaz", "منصور": "Mansour", "مهند": "Mohannad", "نادر": "Nader", "ناصر": "Nasser", "نبيل": "Nabil", "هشام": "Hesham", "هيثم": "Haitham", "ايمن": "Ayman", "أيمن": "Ayman", "ايهاب": "Ehab", "إيهاب": "Ehab", "اياد": "Eyad", "إياد": "Eyad", "اياس": "Eyas", "أحمد": "Ahmed", "بيشوي": "Bishoy", "مينا": "Mina", "جورج": "George", "مارك": "Mark", "بيتر": "Peter", "كيرلس": "Kerolos",
    "عبدالله": "Abdullah", "عبد الله": "Abdullah", "عبدالرحمن": "Abdelrahman", "عبد الرحمن": "Abdelrahman", "عبدالعزيز": "Abdelaziz", "عبدالرحيم": "Abdelrahim", "عبدالكريم": "Abdelkarim", "عبدالمجيد": "Abdelmageed", "عبدالفتاح": "Abdelfattah", "عبدالحميد": "Abdelhamid", "عبدالناصر": "Abdelnasser", "عبدالمنعم": "Abdelmonem", "عبدالقادر": "Abdelkader", "عبدالهادي": "Abdelhady", "عبدالسلام": "Abdelsalam", "عبدالوهاب": "Abdelwahab", "عبدالباسط": "Abdelbaset",
    "فاطمة": "Fatma", "فاطمه": "Fatma", "مريم": "Mariam", "نور": "Nour", "نورا": "Nora", "سارة": "Sara", "ساره": "Sara", "ريم": "Reem", "رنا": "Rana", "رنيم": "Raneem", "هدى": "Hoda", "هدي": "Hoda", "ملك": "Malak", "جنى": "Jana", "جني": "Jana", "جنة": "Jana", "لينا": "Lina", "ليلى": "Layla", "ليلي": "Layla", "ايمان": "Eman", "إيمان": "Eman", "اية": "Aya", "آية": "Aya", "ايه": "Aya", "اسماء": "Asmaa", "أسماء": "Asmaa", "منى": "Mona", "مني": "Mona", "دعاء": "Doaa", "رحمة": "Rahma", "رحمه": "Rahma", "سلمى": "Salma", "سلمي": "Salma", "شهد": "Shahd", "شيماء": "Shimaa", "هبة": "Heba", "هبه": "Heba", "هالة": "Hala", "هاله": "Hala", "هنا": "Hana", "هنى": "Hana", "حبيبة": "Habiba", "حبيبه": "Habiba", "خديجة": "Khadiga", "خديجه": "Khadiga", "عائشة": "Aisha", "عايشة": "Aisha", "زينب": "Zeinab", "زينة": "Zeina", "ياسمين": "Yasmin", "يارا": "Yara", "جيهان": "Gehan", "نادية": "Nadia", "نهى": "Noha", "نهي": "Noha", "امل": "Amal", "أمل": "Amal", "امينة": "Amina", "أمينة": "Amina", "بسمة": "Basma", "تقى": "Taqwa", "تقي": "Taqwa", "جميلة": "Gamila", "سمر": "Samar", "سهير": "Soheir", "علا": "Ola", "غادة": "Ghada", "فرح": "Farah", "كارما": "Karma", "لمياء": "Lamia", "مروة": "Marwa", "نجلاء": "Naglaa", "ندى": "Nada", "ندي": "Nada", "هاجر": "Hagar", "وفاء": "Wafaa", "ولاء": "Walaa",
    "ابو": "Abu", "أبو": "Abu", "ابن": "Ibn", "بن": "Bin", "ال": "El", "بنت": "Bent", "الدين": "El Din", "الله": "Allah", "الرحمن": "Elrahman", "الشيخ": "El Sheikh", "الجمال": "El Gamal", "النجار": "El Naggar", "الحداد": "El Haddad",
    "حامد": "Hamed", "حماده": "Hamada", "حمادة": "Hamada", "كمال": "Kamal", "جمال": "Gamal", "جلال": "Galal", "فوزي": "Fawzy", "فؤاد": "Fouad", "سالم": "Salem", "سلطان": "Sultan", "سعد": "Saad", "شعبان": "Shaaban", "رجب": "Ragab", "ممدوح": "Mamdouh", "نصر": "Nasr", "صبري": "Sabry", "صالح": "Saleh", "غانم": "Ghanem", "عاطف": "Atef", "عاصم": "Assem", "عوض": "Awad", "عيد": "Eid", "فتحى": "Fathy", "مرسي": "Morsy", "منير": "Mounir", "موسى": "Moussa", "موسي": "Moussa", "نصار": "Nassar", "همام": "Hammam", "وائل": "Wael", "يونس": "Younis", "شاهين": "Shaheen", "عزت": "Ezzat", "عز": "Ezz", "الدسوقي": "El Desouky", "عطية": "Attia", "عطيه": "Attia", "غنيم": "Ghoneim", "قنديل": "Kandil", "رضا": "Reda", "عواد": "Awad"
  };
  const L = { "ب": "b", "ت": "t", "ث": "th", "ج": "g", "ح": "h", "خ": "kh", "د": "d", "ذ": "z", "ر": "r", "ز": "z", "س": "s", "ش": "sh", "ص": "s", "ض": "d", "ط": "t", "ظ": "z", "ع": "a", "غ": "gh", "ف": "f", "ق": "k", "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h" };
  const strip = (w) => w.replace(/[ً-ٰٟـ]/g, "");
  const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const isCons = (u) => u && u.c;
  function rule(w) {
    const u = []; /* {s: النص, c: حرف ساكن؟} */
    const n = w.length;
    for (let i = 0; i < n; i++) {
      const ch = w[i], first = i === 0, last = i === n - 1;
      if (ch === "ا") { if (!first) u.push({ s: "a", c: false }); else u.push({ s: "a", c: false }); }
      else if (ch === "أ" || ch === "ء" || ch === "ئ" || ch === "ؤ") u.push({ s: first ? "a" : "", c: false });
      else if (ch === "إ") u.push({ s: "e", c: false });
      else if (ch === "آ") u.push({ s: "a", c: false });
      else if (ch === "ة") u.push({ s: "a", c: false });
      else if (ch === "ى") u.push({ s: "a", c: false });
      else if (ch === "و") { const prevC = i > 0 && !"اأإآ".includes(w[i - 1]); u.push(first ? { s: "w", c: true } : prevC && !last ? { s: "o", c: false } : { s: last ? "o" : "w", c: false }); }
      else if (ch === "ي") { u.push(first ? { s: "y", c: true } : last ? { s: "y", c: false } : { s: "i", c: false }); }
      else if (L[ch] !== undefined) u.push({ s: L[ch], c: true });
    }
    let out = "";
    for (let i = 0; i < u.length; i++) {
      out += u[i].s;
      if (isCons(u[i]) && isCons(u[i + 1]) && !(u[i].s === "s" && u[i + 1].s === "h")) out += "a";
    }
    return out;
  }
  function word(w) {
    const p = strip(w);
    if (!p) return "";
    if (D[p]) return D[p];
    if (p.length > 3 && p.startsWith("ال")) { const rest = p.slice(2); return "El " + (D[rest] || cap(rule(rest))); }
    if (p.length > 4 && p.startsWith("عبد") && D[p.slice(3)] === undefined) { const rest = p.slice(3).replace(/^ال/, ""); return "Abdel" + (D[rest] ? D[rest].toLowerCase() : rule(rest)); }
    return cap(rule(p));
  }
  function ar2en(s) {
    s = String(s || "");
    /* يبقى فقط الحروف العربية والمسافات */
    const parts = s.replace(/[^؀-ۿ\s]/g, " ").split(/\s+/).filter(Boolean);
    const res = [];
    for (let i = 0; i < parts.length; i++) {
      const two = strip(parts[i]) + " " + strip(parts[i + 1] || "");
      if (parts[i + 1] && D[two]) { res.push(D[two]); i++; continue; }
      const t = word(parts[i]); if (t) res.push(t);
    }
    return res.join(" ").replace(/\s+/g, " ").trim().slice(0, 60);
  }
  window.ar2en = ar2en;
})();
