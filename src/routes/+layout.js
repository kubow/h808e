export const prerender = true;
export const trailingSlash = "always";

/** The reader language of the page: /cz/… or /en/…; pages without one (the chooser, redirects) use Czech. */
export function load({ params }) {
  return { lang: params.lang ?? "cz" };
}
