import { redirect } from "@sveltejs/kit";
import { enc } from "$lib/categoryPage";
import { normalizeCategoryCode } from "$lib/h808";
import { TOOLS } from "$lib/tools";

// Addresses from before the language prefix (/600/, /725/map/) were Czech:
// each keeps working as a prerendered redirect to its /cz/ page.
export const prerender = true;

export function entries() {
  return [
    ...enc.map((entry) => ({ code: normalizeCategoryCode(entry.code), tool: "" })),
    ...Object.values(TOOLS).map((tool) => ({ code: tool.code, tool: tool.app })),
  ];
}

export function load({ params }) {
  throw redirect(308, params.tool ? `/cz/${params.code}/${params.tool}/` : `/cz/${params.code}/`);
}
