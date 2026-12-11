// Cards for the query tables of enc. Script exports every table named by
// enc.query (n<code>_<token>) to static/query/<name>.json and lists the tables of
// each code in queryIndex.json; here each table gets its card formatter.
import queryIndex from "$lib/store/queryIndex.json";

const FIELD_LABELS = {
  ID: "ID",
  AN: "Atomic number",
  CZ: "Czech name",
  EN: "English name",
  ZN: "Symbol",
  Vaha: "Atomic weight",
  Stav: "State",
  name_cz: "Czech name",
  name_en: "English name",
  src_cz: "Czech source",
  src_en: "English source",
  desc_cz: "Czech description",
  desc_en: "English description",
  common: "Common",
  hard: "Hardness",
  hard_tol: "Hardness tolerance",
  spgrav: "Specific gravity",
  spgrav_tol: "Specific gravity tolerance",
  color: "Color",
  group_id: "Group",
  formula: "Formula",
  Nazev_cz: "Czech name",
  Nazev_lat: "Latin name",
  Nazev_lidovy: "Common names",
  Celed: "Family",
  Czech: "Family Czech",
  Kvety: "Family flowers",
  Listy: "Family leaves",
  Plod: "Family fruit",
  Popis: "Description",
  Uziti: "Use",
  source_name: "Name",
  source_address: "Address",
  source_type: "Type",
  stream_url: "Radio stream",
  ename: "Name",
  developer: "Developer",
  language: "Language",
  website: "Website",
  point: "Note",
  open_source: "Open source",
  free: "Free",
  security: "Security",
  openness: "Openness",
  kategorie: "Category",
  nakladatelstvi: "Publisher",
  rok_vydani: "Year published",
  p_stran: "Pages",
  introduced: "Introduced",
  latest_ver: "Latest version in the catalogue",
  os_company: "Developer",
  firma: "Developer",
  verze: "Version in the catalogue",
  licence: "License",
  country_id: "Country code",
  area: "Area",
  residents: "Population",
  residents_capital: "Capital population",
  density: "Population density",
  ZRIZENI: "Government",
  money: "Currency",
  SVETADIL: "Continent",
  c_lang: "Language",
  c_lang_orig: "Original language",
  c_date: "Date",
  metric_type: "Type",
  metric_desc: "Description",
  metric_area: "Area",
  Def_en: "English name",
  Princip: "Principle",
  Latky_analyza: "Analytes",
  Detekce: "Detection",
};

function hasDetailValue(value) {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

function formatFieldLabel(key) {
  return (
    FIELD_LABELS[key] ||
    key
      .replace(/_/g, " ")
      .replace(/\b\w/g, (character) => character.toUpperCase())
  );
}

function makeDetails(record = {}, omit = []) {
  const omitted = new Set(omit);

  return Object.entries(record)
    .filter(([key, value]) => !omitted.has(key) && hasDetailValue(value))
    .map(([key, value]) => ({
      key,
      label: formatFieldLabel(key),
      value: String(value),
    }));
}

function makeCard(item) {
  return {
    key:
      item.key ||
      [item.raw?.ID, item.title, item.href].filter(Boolean).join("::"),
    title: item.title,
    summary: item.summary,
    content: item.content || item.summary || "",
    image: item.image || "",
    href: item.href || "",
    ref: item.href || "",
    app: item.app || "",
    details: item.details || makeDetails(item.raw, item.omitDetails),
  };
}

const CALENDAR_GROUPS = {
  cz_jmena: "Jmeniny",
  cz_important: "Významný den",
  cz_holiday: "Svátky",
  cz_other: "Ostatní",
};

function sourceCard(item) {
  return makeCard({
    raw: item,
    key: `source:${item.ID}`,
    title: item.source_name,
    summary: [item.active === 1 ? "" : "Archivní zdroj", item.source_address || item.stream_url]
      .filter(Boolean).join(" • "),
    href: item.source_address || item.stream_url,
    omitDetails: ["active", "source_name"],
  });
}

function constantCard(item) {
  const magnitude = item.value == null
    ? ""
    : [item.value, item.exponent == null ? "" : `× 10^${item.exponent}`, item.units]
        .filter(hasDetailValue).join(" ");
  return makeCard({
    raw: item,
    key: `constant:${item.ID}`,
    title: item.cname_cz || item.cname || item.cname_sk || item.symbol || `Konstanta ${item.ID}`,
    summary: [item.symbol, magnitude].filter(Boolean).join(" • "),
    href: item.link_cz || item.link,
  });
}

function plainCard(item, title, summary = []) {
  return makeCard({ raw: item, title, summary: summary.filter(Boolean).join(" • ") });
}

/** Generic cards for tables without a formatter: first text column is the title. */
function genericCard(item) {
  const title = Object.entries(item).find(([key, value]) => key !== "ID" && typeof value === "string" && value.trim())?.[1];
  return makeCard({ raw: item, title: title || `#${item.ID ?? ""}` });
}

function toolCard(item) {
  return makeCard({
    raw: item,
    key: `tool:${item.ID}`,
    title: item.tool_name_cz,
    summary: item.app ? "Interaktivní nástroj" : "",
    app: item.app || "",
    href: item.app ? `/${item.category}/${item.app}/` : "",
    omitDetails: ["ID", "tool_name_cz", "category", "app"],
  });
}

const CONSTANT_AREAS = { "630": (item) => item.area === "chem", "640": (item) => item.area === "astro" };

/** name -> { title, card(item), prepare?(rows, code) } */
const FORMATTERS = {
  n415_flora: {
    title: "Herbář",
    card: (item) =>
      makeCard({
        raw: item,
        title: item.Nazev_cz,
        summary: [item.Celed, item.Nazev_lat].filter(Boolean).join(" • "),
        image: item.Obrazek ? `/images/ROS/${item.Obrazek}` : "",
        omitDetails: ["Obrazek"],
      }),
  },
  n441_periodic: {
    title: "Periodická tabulka",
    prepare: (rows) => rows.toSorted((a, b) => a.AN - b.AN),
    card: (item) => plainCard(item, `${item.ZN} · ${item.CZ}`, [`Z=${item.AN}`, item.Vaha ? `${item.Vaha} u` : "", item.Stav]),
  },
  n443_mineral: {
    title: "Nerosty",
    card: (item) =>
      makeCard({
        raw: item,
        title: item.name_cz,
        summary: [item.formula, item.color].filter(Boolean).join(" • "),
        href: item.src_cz || item.src_en || "",
      }),
  },
  n526_rest: { title: "Restaurace", card: sourceCard },
  n534_music_radio: { title: "Rádia", card: sourceCard },
  n544_rss: { title: "RSS zdroje", card: sourceCard },
  n532_book: {
    title: "Knihy",
    card: (item) => {
      const authors = [1, 2, 3]
        .map((n) => [item[`Auth${n}_jmeno`], item[`Auth${n}_prijm`]].filter(Boolean).join(" "))
        .filter(Boolean)
        .join(", ");
      return makeCard({
        raw: item,
        title: item.Titul,
        summary: [authors, item.rok_vydani].filter(Boolean).join(" • "),
        omitDetails: ["Titul", "Auth1_jmeno", "Auth1_prijm", "Auth2_jmeno", "Auth2_prijm", "Auth3_jmeno", "Auth3_prijm"],
      });
    },
  },
  n534_music: {
    title: "Hudba",
    card: (item) =>
      makeCard({
        raw: item,
        key: `music:${item.ID}`,
        title: item.Nazev || item.Album || item.Kapela,
        summary: [item.Kapela, item.Album, item.Rok].filter(Boolean).join(" • "),
        omitDetails: ["Nazev"],
      }),
  },
  n537_citat: {
    title: "Citáty",
    card: (item) =>
      makeCard({
        raw: item,
        title: item.c_pers,
        summary: [item.c_date, item.c_lang].filter(Boolean).join(" • "),
        content: item.desc_cz || item.desc_en,
        href: item.src_cz || item.src_en,
        omitDetails: ["c_pers", "desc_cz"],
      }),
  },
  n539_calendar_day: {
    title: "Kalendář",
    prepare: (rows) =>
      rows.toSorted((a, b) => ((a.n_month ?? 13) - (b.n_month ?? 13)) || ((a.n_day ?? 32) - (b.n_day ?? 32))),
    card: (item) =>
      makeCard({
        raw: item,
        title: item.day_name,
        summary: [
          item.n_month && item.n_day ? `${item.n_day}. ${item.n_month}.` : "Bez pevného data",
          CALENDAR_GROUPS[item.calendar] || item.calendar,
          item.day_memo,
        ].filter(Boolean).join(" • "),
        omitDetails: ["day_name", "n_month", "n_day", "calendar", "day_memo"],
      }),
  },
  n547_country: {
    title: "Státy",
    prepare: (rows) => rows.toSorted((a, b) => a.country_name.localeCompare(b.country_name, "cs")),
    card: (item) =>
      makeCard({
        raw: item,
        title: item.country_name,
        summary: [item.capital, item.SVETADIL].filter(Boolean).join(" • "),
        omitDetails: ["country_name"],
      }),
  },
  n620_constants: {
    title: "Konstanty",
    // 620 shows the general and physical constants, 630 the chemical, 640 the astronomical
    prepare: (rows, code) =>
      rows.filter(CONSTANT_AREAS[code] ?? ((item) => item.area !== "astro" && item.area !== "chem")),
    card: constantCard,
  },
  n630_methods: {
    title: "Analytické metody",
    card: (item) =>
      makeCard({
        raw: item,
        key: `method:${item.ID}`,
        title: item.Abb ? `${item.Abb} · ${item.Def_cz}` : item.Def_cz,
        summary: [item.Skupina, item.Typ].filter(Boolean).join(" • "),
        omitDetails: ["Abb", "Def_cz"],
      }),
  },
  n740_metric: {
    title: "Datové metriky",
    card: (item) =>
      makeCard({
        raw: item,
        title: item.metric_name,
        summary: [item.metric_type, item.metric_desc].filter(Boolean).join(" • "),
        omitDetails: ["metric_name", "metric_type", "metric_desc"],
      }),
  },
  n741_data: {
    title: "Databázové systémy",
    card: (item) =>
      makeCard({ raw: item, title: item.ename, summary: [item.language, item.point].filter(Boolean).join(" • "), href: item.website }),
  },
  n742_os: {
    title: "Operační systémy",
    card: (item) =>
      makeCard({
        raw: item,
        title: item.os_name,
        summary: [item.os_company, item.introduced].filter(Boolean).join(" • "),
        content: item.desc,
        href: item.wiki_cz || item.wiki_en,
        omitDetails: ["os_name", "desc"],
      }),
  },
  n743_sw: {
    title: "Aplikace",
    card: (item) =>
      makeCard({
        raw: item,
        title: item.aplikace,
        summary: [item.firma, item.platform, item.kategorie].filter(Boolean).join(" • "),
        content: item.popis,
        href: item.web,
        omitDetails: ["aplikace", "popis"],
      }),
  },
  n512_ingredient: { title: "Suroviny", card: (item) => plainCard(item, item.nazev, [item.nazev_en, item.typ]) },
  n521_game: { title: "Hry", card: (item) => plainCard(item, item.nazev, [item.zanr, item.vydani]) },
  n552_symbol: { title: "Symbolické analogie", card: (item) => plainCard(item, `${item.Znak ?? ""} ${item.Prepis ?? ""}`.trim(), [item.Vyznam]) },
  n554_zodiac: {
    title: "Zvěrokruh",
    card: (item) =>
      plainCard(item, item.sign_cz, [item.sign_la, `${item.from_day}. ${item.from_month}. – ${item.to_day}. ${item.to_month}.`]),
  },
};

// 72x topics: rows of n720_tools, interactive web tools carry `app`
for (const name of Object.keys(queryIndex.tables)) {
  if (/^n72[1-9]_/.test(name)) FORMATTERS[name] = { title: "Nástroje", card: toolCard };
}

// Shown elsewhere: the Czech municipalities have their own directory view at 547.
const OWN_VIEW = new Set(["n547_cz_location"]);

/** Names of the query tables a code shows (its enc.query table first). */
export function getQueryTablesForCode(code) {
  return (queryIndex.codes[code] ?? []).filter((name) => !OWN_VIEW.has(name));
}

/** Cards of one exported table, as shown for `code`. */
export function buildDataset(name, rows, code) {
  const format = FORMATTERS[name] ?? { title: name, card: genericCard };
  const items = (format.prepare ? format.prepare(rows, code) : rows).map(format.card);
  return { table: name, title: format.title, items, count: items.length };
}
