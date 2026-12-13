const DAY_MS = 86_400_000;
const EASTER_OFFSETS = new Map([
  ["Velký pátek", -2],
  ["Velikonoční pondělí", 1],
]);

function gregorianEaster(year) {
  // J.-M. Oudin's Gregorian computation, published by the U.S. Naval Observatory.
  // https://aa.usno.navy.mil/faq/easter
  const century = Math.floor(year / 100);
  const lunarCycle = year % 19;
  const lunarCorrection = Math.floor((century - 17) / 25);
  const epact = (century - Math.floor(century / 4) -
    Math.floor((century - lunarCorrection) / 3) + 19 * lunarCycle + 15) % 30;
  const lateEpact = Math.floor(epact / 28);
  const correctedEpact = epact - lateEpact * (1 - lateEpact *
    Math.floor(29 / (epact + 1)) * Math.floor((21 - lunarCycle) / 11));
  const weekday = (year + Math.floor(year / 4) + correctedEpact + 2 -
    century + Math.floor(century / 4)) % 7;
  const offset = correctedEpact - weekday;
  const month = 3 + Math.floor((offset + 40) / 44);
  const day = offset + 28 - 31 * Math.floor(month / 4);
  return Date.UTC(year, month - 1, day);
}

function occursOn(entry, month, day, date, easter) {
  if (entry.n_month != null && entry.n_day != null) {
    return entry.n_month === month && entry.n_day === day;
  }
  const offset = entry.calendar === "cz_holiday" && EASTER_OFFSETS.get(entry.day_name);
  return typeof offset === "number" && date === easter + offset * DAY_MS;
}

/**
 * Messages of one day. `nameDay` words the name-day line (Czech by default);
 * holiday names are SQLite data and stay as stored.
 */
export function calendarMessages(entries, year, month, day, { nameDay = (name) => `Dnes má svátek ${name}` } = {}) {
  const easter = gregorianEaster(year);
  const date = Date.UTC(year, month - 1, day);
  return entries
    .filter((entry) => occursOn(entry, month, day, date, easter))
    .map((entry) => {
      if (entry.calendar === "cz_jmena") return nameDay(entry.day_name);
      if (entry.calendar === "cz_other" && entry.day_memo) {
        return `${entry.day_name} (${entry.day_memo})`;
      }
      return entry.day_name;
    });
}
