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

async function fetchMarkdown(fetch, code) {
  const response = await fetch(`/assets/${code}.md`);
  return response.ok ? response.text() : "";
}

function toLink(entry) {
  return {
    code: entry.code,
    name: entry.area_cz,
    nameEn: entry.area_en,
    href: buildCategoryHref(entry.code),
  };
}

/** The main areas with their sections and topics (the shapes of the tour). */
export async function loadAreas(fetch) {
  return Promise.all(
    getMainCategories(enc).map(async (entry) => ({
      ...toLink(entry),
      intro: extractIntro(await fetchMarkdown(fetch, entry.code)),
      theme: getCategoryTheme(entry.code),
      sections: getChildCategories(enc, entry.code).map((section) => ({
        ...toLink(section),
        element: NATURE_ELEMENTS[section.code] || "",
        topics: getChildCategories(enc, section.code).map(toLink),
      })),
    }))
  );
}

/** Popup content of one category: rendered markdown, child categories, datasets. */
export async function loadCategory(fetch, value) {
  const code = normalizeCategoryCode(value);
  const entry = findCategoryEntry(enc, code);
  if (!entry) return null;

  const [markdown, datasets] = await Promise.all([
    fetchMarkdown(fetch, code),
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
    html: markdown ? renderMarkdown(markdown) : "",
    children: getChildCategories(enc, code).map((child) => ({
      ...child,
      href: buildCategoryHref(child.code),
      summary: buildCategorySummary(child),
    })),
    datasets: datasets.filter((dataset) => dataset.count > 0),
  };
}

export { enc };
