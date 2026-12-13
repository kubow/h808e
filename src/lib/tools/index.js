// Interactive tools of the reader. Where each one sits (its 72x topic) and its
// Czech name come from Script: n720_tools.app -> queryIndex.json "tools".
import queryIndex from "$lib/store/queryIndex.json";

// the icon of each tool is drawn by Icon.svelte under the app id
const COMPONENTS = {
  time: () => import("./Time.svelte"),
  calc: () => import("./Calc.svelte"),
  planets: () => import("./Planets.svelte"),
  astro: () => import("./Astro.svelte"),
  map: () => import("./Map.svelte"),
  "qr-code": () => import("./QrCode.svelte"),
  color: () => import("./Color.svelte"),
  whiteboard: () => import("./Whiteboard.svelte"),
};

/** app -> { app, code, name, key, load } for every tool placed in the database */
export const TOOLS = Object.fromEntries(
  Object.entries(queryIndex.tools ?? {})
    .filter(([app]) => COMPONENTS[app])
    // `key`: the tool's row in the `language` table (its translated name)
    .map(([app, place]) => [app, { app, ...place, key: `tool_${app.replace(/-/g, "_")}`, load: COMPONENTS[app] }])
);

/** Address of a tool, e.g. toolHref("planets") -> "/724/planets/" */
export function toolHref(app) {
  return TOOLS[app] ? `/${TOOLS[app].code}/${app}/` : "/720/";
}

export function toolsForCode(code) {
  return Object.values(TOOLS).filter((tool) => tool.code === code);
}
