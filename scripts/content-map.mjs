import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const enc = JSON.parse(
  fs.readFileSync(path.join(root, "src/lib/store/enc.json"), "utf8")
);

const markdownCodes = new Set(
  fs
    .readdirSync(path.join(root, "static/assets"))
    .filter((file) => /^\d{3}\.md$/i.test(file))
    .map((file) => file.replace(/\.md$/i, ""))
);

// Tables of each code, exported by Script from enc.query (static/query/<name>.json).
const queryIndex = JSON.parse(
  fs.readFileSync(path.join(root, "src/lib/store/queryIndex.json"), "utf8")
);
const datasetMap = Object.fromEntries(
  Object.entries(queryIndex.codes).map(([code, names]) => [
    code,
    names.map((name) => `${name} (${queryIndex.tables[name]})`).join(" + "),
  ])
);
const planned = new Set(queryIndex.missing);

const rows = enc
  .filter((entry) => markdownCodes.has(entry.code) || datasetMap[entry.code] || entry.query)
  .sort((a, b) => a.code.localeCompare(b.code))
  .map((entry) => ({
    code: entry.code,
    area: entry.area_cz,
    markdown: markdownCodes.has(entry.code) ? `static/assets/${entry.code}.md` : "",
    dataset: datasetMap[entry.code] || (planned.has(entry.query) ? `${entry.query} (planned, no table)` : ""),
  }));

console.table(rows);
