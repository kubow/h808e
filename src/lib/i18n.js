// UI texts of the reader, from two sources:
//  - $lib/labels.json: labels owned by this app (tools, popup controls), { key: { cz, en } }
//  - $lib/store/language.json: Script's `language` table (System/H808E.ctb), exported as is
import { derived, writable } from "svelte/store";
import language from "$lib/store/language.json";
import labels from "$lib/labels.json";

const COLUMNS = { cz: "val_cz", en: "val_en", de: "val_de" };
/** languages offered by the switch in the side menu */
export const LOCALES = ["cz", "en"];

const ROWS = new Map([
  ...language.map((row) => [row.field_name, row]),
  ...Object.entries(labels).map(([key, text]) => [key, { val_cz: text.cz, val_en: text.en, val_de: text.de }]),
]);
/** last language the reader opened; only the root chooser (/) reads it */
export const STORAGE_KEY = "h808e-locale";

/**
 * Reader language. It comes from the address (/cz/…, /en/…): the root layout sets it
 * from the route before anything renders, so every prerendered file is in its language.
 * Nothing else should set it.
 */
export const locale = writable("cz");

/**
 * Internal path in the current language: $link("/600") -> "/en/600".
 * Paths that already carry a language, external URLs and anchors are left alone.
 */
export const link = derived(locale, ($locale) => (path = "/") => localizePath(path, $locale));

/** @param {string} path @param {string} lang */
export function localizePath(path, lang) {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return path;
  if (/^\/(cz|en)(\/|$)/.test(path)) return path;
  return path === "/" ? `/${lang}/` : `/${lang}${path}`;
}

/** The same page in another language: /cz/725/map/ -> /en/725/map/ */
export function switchLanguagePath(pathname, lang) {
  const rest = pathname.replace(/^\/(cz|en)(?=\/|$)/, "");
  return localizePath(rest || "/", lang);
}

/**
 * Text of one `language` row in `lang`, falling back to Czech, then English, then
 * `fallback` (or the key itself). `{name}` placeholders take their value from `params`.
 * @param {string} key
 * @param {string} [lang]
 * @param {Record<string, string | number> | null} [params]
 * @param {string} [fallback]
 */
export function translate(key, lang = "cz", params = null, fallback = key) {
  const row = ROWS.get(key);
  let text = row?.[COLUMNS[lang]] || row?.val_cz || row?.val_en || fallback;
  if (params) text = text.replace(/\{(\w+)\}/g, (match, name) => String(params[name] ?? match));
  return text;
}

/** In components: {$t("map_load")} follows the chosen language. */
export const t = derived(locale, ($locale) => (key, params = null, fallback = key) => translate(key, $locale, params, fallback));

/** BCP 47 tag of the reader language, for Intl formatting. */
export const intlLocale = derived(locale, ($locale) => ({ cz: "cs-CZ", en: "en-GB", de: "de-DE" })[$locale] ?? "cs-CZ");

/**
 * Name of a category in the reader language: works for enc rows (area_cz / area_en)
 * and the links of $lib/categoryPage (name / nameEn). English falls back to Czech.
 */
export const nameOf = derived(locale, ($locale) => (item) => {
  if (!item) return "";
  const cz = item.name ?? item.area_cz ?? "";
  const en = item.nameEn ?? item.area_en ?? "";
  return $locale === "en" ? en || cz : cz || en;
});
