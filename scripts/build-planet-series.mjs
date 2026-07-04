import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const sourceDir = path.join(root, "static/data/planets");

const SOURCE_FILES = ["planets_BC2.json", "planets_BC1.json", "planets_AD1.json", "planets_AD2.json"];

// Longitude only: that's all the Dygraphs chart plots. Latitude/AU columns
// stay in the source JSON, untouched, in case a future view needs them.
const SERIES_FIELDS = [
  ["jup_lon", "Jupiter"],
  ["sat_lon", "Saturn"],
  ["urn_lon", "Uranus"],
  ["npt_lon", "Neptune"],
  ["plt_lon", "Pluto"],
];

function toDecimalYear(dateString) {
  const match = /^(-?\d+)-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match) throw new Error(`Unexpected date format: ${dateString}`);

  const [, year, month, day] = match;
  return Number(year) + (Number(month) - 1) / 12 + (Number(day) - 1) / 365.25;
}

for (const sourceFile of SOURCE_FILES) {
  const sourcePath = path.join(sourceDir, sourceFile);
  const rows = JSON.parse(fs.readFileSync(sourcePath, "utf8"));

  const header = ["Year", ...SERIES_FIELDS.map(([, label]) => label)].join(",");
  const previousValues = SERIES_FIELDS.map(() => undefined);

  // Longitude wraps from 360 back to 0 every orbit. Left as-is, Dygraphs
  // would draw a full-height line straight across the chart at every wrap.
  // Blanking the cell right after a wrap opens a one-point gap there instead,
  // which Dygraphs renders as a break in that series' line only.
  const lines = rows.map((row) => {
    const year = toDecimalYear(row.date).toFixed(4);
    const values = SERIES_FIELDS.map(([field], index) => {
      const value = Number(row[field]);
      const wrapped = previousValues[index] !== undefined && Math.abs(value - previousValues[index]) > 180;
      previousValues[index] = value;
      return wrapped ? "" : value.toFixed(2);
    });
    return [year, ...values].join(",");
  });

  const targetPath = sourcePath.replace(/\.json$/, ".csv");
  fs.writeFileSync(targetPath, `${[header, ...lines].join("\n")}\n`);

  console.log(
    `${path.relative(root, targetPath)}: ${rows.length} rows, ` +
      `${(fs.statSync(targetPath).size / 1024 / 1024).toFixed(1)}MB ` +
      `(from ${(fs.statSync(sourcePath).size / 1024 / 1024).toFixed(1)}MB source)`
  );
}
