import db from "$lib/store/db.json";
import herbar from "$lib/store/herbar.json";
import mineral from "$lib/store/mineral.json";
import perio from "$lib/store/perio.json";
import sources from "$lib/store/sources.json";

const TECHNICAL_DETAIL_KEYS = new Set([
  "_sdc_source_file",
  "_sdc_source_file_mtime",
  "_sdc_source_lineno",
]);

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
  Kvety: "Flowers",
  Listy: "Leaves",
  Plod: "Fruit",
  Popis: "Description",
  Uziti: "Use",
  source_name: "Name",
  source_address: "Address",
  source_type: "Type",
  ename: "Name",
  developer: "Developer",
  language: "Language",
  website: "Website",
  point: "Note",
  open_source: "Open source",
  free: "Free",
  security: "Security",
  openness: "Openness",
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
  const omitted = new Set([...TECHNICAL_DETAIL_KEYS, ...omit]);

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
    details: item.details || makeDetails(item.raw, item.omitDetails),
  };
}

const DATASET_BUILDERS = {
  "411": () => ({
    title: "Periodic table of elements",
    description: "Structured records generated from the H808E database, table n41_prvky.",
    items: perio
      .sort((a, b) => a.AN - b.AN)
      .map((item) =>
        makeCard({
          raw: item,
          title: `${item.ZN} · ${item.CZ}`,
          summary: [
            `Z=${item.AN}`,
            item.Vaha ? `${item.Vaha} u` : "",
            item.Stav,
          ]
            .filter(Boolean)
            .join(" • "),
        })
      ),
  }),
  "413": () => ({
    title: "Mineral dataset",
    description: "Structured records generated from backup/n41_min.csv.",
    items: mineral.map((item) =>
      makeCard({
        raw: item,
        title: item.name_cz,
        summary: [item.formula, item.color].filter(Boolean).join(" • "),
        href: item.src_cz || item.src_en || "",
      })
    ),
  }),
  "425": () => ({
    title: "Plant dataset",
    description: "Structured records generated from the herbarium source.",
    items: herbar.map((item) =>
      makeCard({
        raw: item,
        title: item.Nazev_cz,
        summary: [item.Celed, item.Nazev_lat].filter(Boolean).join(" • "),
        image: item.Obrazek ? `/images/ROS/${item.Obrazek}` : "",
        omitDetails: ["Obrazek"],
      })
    ),
  }),
  "526": () => ({
    title: "Restaurant sources",
    description: "Structured source list filtered from sources.json.",
    items: sources
      .filter((item) => item.source_type === "restaurant")
      .map((item) =>
        makeCard({
          raw: item,
          title: item.source_name,
          summary: item.source_address,
          href: item.source_address,
        })
      ),
  }),
  "534": () => ({
    title: "Radio sources",
    description: "Structured source list filtered from sources.json.",
    items: sources
      .filter((item) => item.source_type === "radio")
      .map((item) =>
        makeCard({
          raw: item,
          title: item.source_name,
          summary: item.source_address,
          href: item.source_address,
        })
      ),
  }),
  "544": () => ({
    title: "RSS sources",
    description: "Structured source list filtered from sources.json.",
    items: sources
      .filter((item) => item.source_type === "rss_feed")
      .map((item) =>
        makeCard({
          raw: item,
          title: item.source_name,
          summary: item.source_address,
          href: item.source_address,
        })
      ),
  }),
  "742": () => ({
    title: "Database engines",
    description: "Structured records generated from backup/n74_db_engines.csv.",
    items: db.map((item) =>
      makeCard({
        raw: item,
        title: item.ename,
        summary: [item.language, item.point].filter(Boolean).join(" • "),
        href: item.website,
      })
    ),
  }),
  "744": () => ({
    title: "Application sources",
    description: "Structured application/source list filtered from sources.json.",
    items: sources
      .filter((item) => item.source_type === "app")
      .map((item) =>
        makeCard({
          raw: item,
          title: item.source_name,
          summary: item.source_address,
          href: item.source_address,
        })
      ),
  }),
};

export function getStructuredDatasetsForCode(code) {
  const build = DATASET_BUILDERS[code];
  if (!build) return [];

  const dataset = build();
  return [
    {
      ...dataset,
      count: dataset.items.length,
      items: dataset.items,
    },
  ];
}
