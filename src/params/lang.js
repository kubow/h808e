/** /cz/… and /en/…: every reader page carries its language (see LOCALES in $lib/i18n) */
export function match(param) {
  return param === "cz" || param === "en";
}
