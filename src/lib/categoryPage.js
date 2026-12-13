// Data for the single H808 view: the scroll tour of the main areas plus the
// popup content of a 2nd level section / 3rd level topic (routes/[[code=h808]]).
import { marked } from "marked";
import enc from "$lib/store/enc.json";
import {
  buildCategoryHref,
  buildCategorySummary,
  findCategoryEntry,
  getCategoryTheme,
  getChildCategories,
  getMainCategories,
  normalizeCategoryCode,
} from "$lib/h808";
import { buildDataset, getQueryTablesForCode } from "$lib/categoryDatasets";

const NATURE_ELEMENTS = { 410: "Oheň", 420: "Voda", 430: "Vzduch", 440: "Země" };

function slugifyFragment(value = "") {
  return value
    .toString()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/<[^>]*>/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function rewriteMarkdownHref(href = "") {
  if (!href || /^(https?:|mailto:|tel:|#)/i.test(href)) {
    return href;
  }

  const normalized = href
    .trim()
    .replace(/^\.?\//, "")
    .replace(/^static\/assets\//, "")
    .replace(/^assets\//, "")
    .replace(/^\/assets\//, "");

  const markdownMatch = normalized.match(/^(\d{3})\.md(?:#(.+))?$/i);
  if (markdownMatch) {
    const fragment = markdownMatch[2]
      ? `#${slugifyFragment(decodeURIComponent(markdownMatch[2]))}`
      : "";
    return `/${markdownMatch[1]}${fragment}`;
  }

  if (/^640_planet_position_calculator\.htm$/i.test(normalized)) {
    return "/724/planets/";
  }

  return href;
}

function renderMarkdown(markdown) {
  const renderer = new marked.Renderer();

  renderer.link = function ({ href, title, tokens }) {
    const resolvedHref = rewriteMarkdownHref(href);
    const text = this.parser.parseInline(tokens);
    const titleAttribute = title ? ` title="${title}"` : "";

    return `<a href="${resolvedHref}"${titleAttribute}>${text}</a>`;
  };

  renderer.heading = function ({ tokens, depth }) {
    const text = this.parser.parseInline(tokens);
    const id = slugifyFragment(text);
    return `<h${depth} id="${id}">${text}</h${depth}>`;
  };

  return marked.parse(markdown, { renderer });
}

// First prose paragraph of a markdown file, rendered inline (bold/italic kept, links dropped).
function extractIntro(markdown = "") {
  const paragraph = markdown
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .find((block) => block && !/^(#|[-*+] |\d+\. |>|\|)/.test(block));

  if (!paragraph) return "";

  return marked.parseInline(paragraph.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1"));
}

// Codes with an English article (enc.md_en, exported by Script to static/assets/en/).
// Only the file names are read here; the markdown itself is fetched like the Czech one.
const ENGLISH = new Set(
  Object.keys(import.meta.glob("/static/assets/en/*.md")).map((path) => path.match(/(\d{3})\.md$/)[1])
);

/**
 * Markdown of a category in the reader language: English from /assets/en/ when it exists,
 * else the Czech article. `lang` says which one came back.
 */
async function fetchMarkdown(fetch, code, lang = "cz") {
  const english = lang === "en" && ENGLISH.has(code);
  const response = await fetch(english ? `/assets/en/${code}.md` : `/assets/${code}.md`);
  return { text: response.ok ? await response.text() : "", lang: english ? "en" : "cz" };
}

function toLink(entry) {
  return {
    code: entry.code,
    name: entry.area_cz,
    nameEn: entry.area_en,
    href: buildCategoryHref(entry.code),
  };
}

/** The main areas with their sections and topics (the shapes of the tour), intros in `lang`. */
export async function loadAreas(fetch, lang = "cz") {
  return Promise.all(
    getMainCategories(enc).map(async (entry) => {
      const article = await fetchMarkdown(fetch, entry.code, lang);
      return {
        ...toLink(entry),
        intro: extractIntro(article.text),
        introLang: article.lang,
        theme: getCategoryTheme(entry.code),
        sections: getChildCategories(enc, entry.code).map((section) => ({
          ...toLink(section),
          element: NATURE_ELEMENTS[section.code] || "",
          topics: getChildCategories(enc, section.code).map(toLink),
        })),
      };
    })
  );
}

/** Popup content of one category: rendered markdown, child categories, datasets. */
export async function loadCategory(fetch, value, lang = "cz") {
  const code = normalizeCategoryCode(value);
  const entry = findCategoryEntry(enc, code);
  if (!entry) return null;

  const [markdown, datasets] = await Promise.all([
    fetchMarkdown(fetch, code, lang),
    // cards of the tables named by enc.query (static/query/<name>.json, exported by Script)
    Promise.all(
      getQueryTablesForCode(code).map(async (name) => {
        const response = await fetch(`/query/${name}.json`);
        return buildDataset(name, response.ok ? await response.json() : [], code);
      })
    ),
  ]);

  return {
    code,
    entry,
    html: markdown.text ? renderMarkdown(markdown.text) : "",
    /** language of `html`: "cz" when no English article exists yet */
    htmlLang: markdown.lang,
    children: getChildCategories(enc, code).map((child) => ({
      ...child,
      href: buildCategoryHref(child.code),
      summary: buildCategorySummary(child),
    })),
    datasets: datasets.filter((dataset) => dataset.count > 0),
  };
}

export { enc };
