import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { calendarMessages } from "../src/lib/calendar.js";

const entries = JSON.parse(readFileSync(new URL("../src/lib/store/calendarEntries.json", import.meta.url)));

test("movable Czech holidays follow their year", () => {
  for (const [year, month, day, name] of [
    [2024, 3, 29, "Velký pátek"],
    [2024, 4, 1, "Velikonoční pondělí"],
    [2026, 4, 3, "Velký pátek"],
    [2026, 4, 6, "Velikonoční pondělí"],
  ]) {
    assert.ok(calendarMessages(entries, year, month, day).includes(name));
  }
  assert.ok(!calendarMessages(entries, 2026, 3, 30).includes("Velký pátek"));
  assert.ok(!calendarMessages(entries, 2026, 4, 2).includes("Velikonoční pondělí"));
});

test("fixed dates and namedays still use the SQLite records", () => {
  assert.ok(calendarMessages(entries, 2026, 12, 24).includes("Štědrý den"));
  const [entry] = entries.filter((row) => row.calendar === "cz_jmena" && row.n_month === 12 && row.n_day === 24);
  assert.ok(calendarMessages(entries, 2026, 12, 24).includes(`Dnes má svátek ${entry.day_name}`));
});
