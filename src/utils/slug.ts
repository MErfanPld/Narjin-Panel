/**
 * تبدیل نام فارسی به slug لاتین (بدون وابستگی).
 * تقریبی است و برای خوانایی ساخته شده؛ کاربر می‌تواند خروجی را دستی ویرایش کند.
 */

/** کلمات رایج که حروف‌نویسی ساده‌شان خوانا نیست (بعد از یکسان‌سازی ی/ک) */
const WORDS: Record<string, string> = {
  سالن: "salon",
  آرایشگاه: "arayeshgah",
  آرایش: "arayesh",
  زیبایی: "zibaei",
  زیبا: "ziba",
  بانو: "banu",
  بانوان: "banovan",
  مردانه: "mardane",
  زنانه: "zanane",
  ناخن: "nakhon",
  پوست: "pust",
  مو: "mo",
  مرکز: "markaz",
  کلینیک: "clinic",
  استایل: "style",
  خانم: "khanom",
  آقا: "agha",
  گروه: "goroh",
};

const LETTERS: Record<string, string> = {
  ا: "a", آ: "a", ب: "b", پ: "p", ت: "t", ث: "s", ج: "j", چ: "ch", ح: "h",
  خ: "kh", د: "d", ذ: "z", ر: "r", ز: "z", ژ: "zh", س: "s", ش: "sh", ص: "s",
  ض: "z", ط: "t", ظ: "z", ع: "", غ: "gh", ف: "f", ق: "gh", ک: "k", گ: "g",
  ل: "l", م: "m", ن: "n", و: "v", ه: "h", ی: "y", ء: "", ئ: "", ؤ: "o", أ: "a",
};

const DIGITS: Record<string, string> = {};
"۰۱۲۳۴۵۶۷۸۹".split("").forEach((d, i) => (DIGITS[d] = String(i)));
"٠١٢٣٤٥٦٧٨٩".split("").forEach((d, i) => (DIGITS[d] = String(i)));

const VOWELS = new Set(["a", "e", "i", "o", "u"]);

/** ي→ی، ك→ک، حذف کشیده، اعراب و نیم‌فاصله/کاراکترهای نامرئی، ارقام فارسی/عربی → لاتین */
export function normalizePersian(input: string): string {
  return input
    .replace(/ي|ى/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u06D5|\u06C0/g, "ه")
    .replace(/\u0640/g, "") // کشیده
    .replace(/\p{M}/gu, "") // اعراب و علامت‌های ترکیبی
    .replace(/‌|‍/g, " ") // نیم‌فاصله = فاصله
    .replace(/[۰-۹٠-٩]/g, (d) => DIGITS[d] ?? d);
}

function transliterateWord(word: string): string {
  if (WORDS[word]) return WORDS[word];
  const hasPersian = /[\u0600-\u06FF]/.test(word);
  const hasLatin = /[a-z]/i.test(word);
  // متن لاتین (مثلاً اسلاگ دستی) دست‌نخورده می‌ماند
  if (!hasPersian) return word;
  const chars = Array.from(word);
  let out = "";
  chars.forEach((ch, i) => {
    const prev = chars[i - 1];
    const next = chars[i + 1];
    const last = i === chars.length - 1;
    const prevOut = out.slice(-1);
    const prevIsVowel = VOWELS.has(prevOut);
    if (ch === "ع") out += i === 0 ? "a" : "";
    else if (ch === "ی") {
      if (last && prev === "ا") out += "ei"; // زیبایی → zibaei
      else if (i === 0 || prevIsVowel) out += "y";
      else out += "i";
    } else if (ch === "و") {
      // «و» بین دو همخوان صدای o می‌دهد؛ ابتدای کلمه یا بعد از مصوت v
      out += i === 0 || prevIsVowel || next === undefined ? (i === 0 ? "v" : "o") : "o";
    } else if (ch === "ه" && last && prev && prev !== "ا" && !prevIsVowel) out += "e";
    else if (ch in LETTERS) out += LETTERS[ch];
    else if (/[a-zA-Z0-9]/.test(ch)) out += ch.toLowerCase();
    else out += "-";
  });
  return hasLatin ? out : breakConsonantClusters(out);
}

/** همخوان‌های پشت‌سرهم ناخوانا هستند: مثلاً mhtab → mahtab (بعد از اولین همخوانِ خوشهٔ ≥۳تایی/ابتدای کلمه a می‌گذارد) */
function breakConsonantClusters(s: string): string {
  const parts = s.match(/ch|kh|sh|zh|gh|[a-z]|[^a-z]+/g) ?? [];
  const isCons = (p: string) => /^[a-z]/.test(p) && !VOWELS.has(p);
  let result = "";
  let i = 0;
  while (i < parts.length) {
    if (isCons(parts[i])) {
      let j = i;
      while (j < parts.length && isCons(parts[j])) j++;
      const len = j - i;
      const atStart = i === 0;
      if (len >= 3 || (len === 2 && atStart && j < parts.length)) {
        result += parts[i] + "a" + parts.slice(i + 1, j).join("");
      } else result += parts.slice(i, j).join("");
      i = j;
    } else {
      result += parts[i];
      i++;
    }
  }
  return result;
}

/** مرحلهٔ تایپ: خط تیره انتهایی حفظ می‌شود تا کاربر تبدیل فاصله به «-» را ببیند */
export function toSlugLive(value: string): string {
  const words = normalizePersian(value).toLowerCase().split(/[\s_]+/);
  return words
    .map(transliterateWord)
    .join("-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+/, "");
}

/** نسخهٔ نهایی (blur/submit): خط‌تیرهٔ ابتدا و انتها حذف می‌شود */
export function toSlug(value: string): string {
  return toSlugLive(value).replace(/-+$/, "");
}
