import { error, redirect } from "@sveltejs/kit";
import { enc, loadAreas, loadCategory } from "$lib/categoryPage";
import { findCategoryEntry, getAncestorCodes, normalizeCategoryCode } from "$lib/h808";
import { TOOLS } from "$lib/tools";

export const prerender = true;

export function entries() {
  return [
    ...enc.map((entry) => ({ code: normalizeCategoryCode(entry.code), tool: "" })),
    // every tool at its own address, e.g. /724/planets/
    ...Object.values(TOOLS).map((tool) => ({ code: tool.code, tool: tool.app })),
  ];
}

// The areas never change while the app runs: fetch their markdown once.
let areasPromise;

/**
 * One view for every URL: `/` and `/400` show the scroll tour, `/410` opens the
 * section popup over it, `/411` the topic popup stacked on its section.
 * `/724/planets` shows the tool in place of the topic's text.
 */
export async function load({ params, fetch }) {
  const code = params.code ? normalizeCategoryCode(params.code) : "";
  if (code && !findCategoryEntry(enc, code)) {
    throw error(404, `Unknown category ${params.code}`);
  }

  const tool = params.tool ?? "";
  if (tool && TOOLS[tool]?.code !== code) {
    // a tool lives in one 72x topic: /planets or /410/planets lead there
    throw redirect(308, `/${TOOLS[tool].code}/${tool}/`);
  }

  areasPromise ??= loadAreas(fetch);
  // [main, section?, topic?]; follows enc.parent_code, so 434 -> ["600", "640", "434"]
  const [areaCode = "", sectionCode = "", topicCode = ""] = code ? getAncestorCodes(code, enc) : [];

  const [areas, section, topic] = await Promise.all([
    areasPromise,
    sectionCode ? loadCategory(fetch, sectionCode) : null,
    topicCode ? loadCategory(fetch, topicCode) : null,
  ]);

  if (typeof window === "undefined") areasPromise = undefined; // no cache across prerendered pages

  return {
    code,
    tool,
    areaCode,
    title: tool ? TOOLS[tool].name : findCategoryEntry(enc, code)?.area_cz ?? "",
    areas,
    section,
    topic,
  };
}
