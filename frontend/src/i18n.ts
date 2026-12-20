import messages from "./messages.json";

export const languages = ["kk", "ru", "en"] as const;
export type Language = (typeof languages)[number];
const saved = localStorage.getItem("pitch-language");
export let language: Language = saved === "ru" || saved === "en" ? saved : "kk";
document.documentElement.lang = language;

export function setLanguage(value: Language) {
  language = value;
  localStorage.setItem("pitch-language", value);
  document.documentElement.lang = value;
}

export function tr(key: string): string {
  if (language === "kk" || !Object.hasOwn(messages, key)) return key;
  return messages[key as keyof typeof messages][language === "ru" ? 0 : 1];
}

const units = {
  ұсыныс: ["предложение", "предложения", "предложений", "offer", "offers"],
  тауар: ["товар", "товара", "товаров", "product", "products"],
  пікір: ["отзыв", "отзыва", "отзывов", "review", "reviews"],
  қала: ["город", "города", "городов", "city", "cities"],
} as const;
const russian = new Intl.PluralRules("ru");
export function countLabel(n: number, key: keyof typeof units) {
  if (language === "kk") return n + " " + key;
  const forms = units[key];
  const form = russian.select(n);
  return (
    n +
    " " +
    forms[
      language === "en"
        ? n === 1
          ? 3
          : 4
        : form === "one"
          ? 0
          : form === "few"
            ? 1
            : 2
    ]
  );
}
