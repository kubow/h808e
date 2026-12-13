import { error, redirect } from "@sveltejs/kit";
import { enc, loadAreas, loadCategory } from "$lib/categoryPage";
import { findCategoryEntry, getAncestorCodes, normalizeCategoryCode } from "$lib/h808";
import { TOOLS } from "$lib/tools";
import { LOCALES } from "$lib/i18n";

export const prerender = true;

export function entries() {
  return LOCALES.flatMap((lang) => [
    { lang, code: "", tool: "" },
    ...enc.map((entry) => ({ lang, code: normalizeCategoryCode(entry.code), tool: "" })),
    // every tool at its own address, e.g. /cz/724/planets/
    ...Object.values(TOOLS).map((tool) => ({ lang, code: tool.code, tool: tool.app })),
  ]);
}

// The areas never change while the app runs: fetch their markdown once.
/** @type {Record<string, Promise<any>>} per language */
let areasPromise = {};

/**
 * One view for every URL (after the /cz or /en prefix): `/cz/` and `/cz/400` show the
 * scroll tour, `/cz/410` opens the section popup over it, `/cz/411` the topic popup.
 * `/cz/724/planets` shows the tool in place of the topic's text.
 */
export async function load({ params, fetch }) {
  const code = params.code ? normalizeCategoryCode(params.code) : "";
  if (code && !findCategoryEntry(enc, code)) {
    throw error(404, `Unknown category ${params.code}`);
  }

  const tool = params.tool ?? "";
  if (tool && TOOLS[tool]?.code !== code) {
    // a tool lives in one 72x topic: /cz/planets or /cz/410/planets lead there
    throw redirect(308, `/${params.lang}/${TOOLS[tool].code}/${tool}/`);
  }

  areasPromise[params.lang] ??= loadAreas(fetch, params.lang);
  // [main, section?, topic?]; follows enc.parent_code, so 434 -> ["600", "640", "434"]
  const [areaCode = "", sectionCode = "", topicCode = ""] = code ? getAncestorCodes(code, enc) : [];

  const [areas, section, topic] = await Promise.all([
    areasPromise[params.lang],
    sectionCode ? loadCategory(fetch, sectionCode, params.lang) : null,
    topicCode ? loadCategory(fetch, topicCode, params.lang) : null,
  ]);

  if (typeof window === "undefined") areasPromise = {}; // no cache across prerendered pages

  return {
    lang: params.lang,
    code,
    tool,
    areaCode,
    title: tool ? TOOLS[tool].name : findCategoryEntry(enc, code)?.area_cz ?? "",
    areas,
    section,
    topic,
  };
}
