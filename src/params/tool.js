import queryIndex from "$lib/store/queryIndex.json";

/** /724/planets/: an interactive tool placed in n720_tools */
export function match(param) {
  return Object.hasOwn(queryIndex.tools ?? {}, param);
}
