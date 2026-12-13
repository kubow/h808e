/** Prerendered files declare their language: <html lang="cs"> under /cz/, "en" under /en/. */
export async function handle({ event, resolve }) {
  const lang = event.params.lang === "en" ? "en" : "cs";
  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace("%lang%", lang),
  });
}
