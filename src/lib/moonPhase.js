const PHASES = [
  { name: "New Moon", image: "/images/moon-new.svg" },
  { name: "Waxing Crescent", image: "/images/moon-waxing-crescent.svg" },
  { name: "First Quarter", image: "/images/moon-first-quarter.svg" },
  { name: "Waxing Gibbous", image: "/images/moon-waxing-gibbous.svg" },
  { name: "Full Moon", image: "/images/moon-full.svg" },
  { name: "Waning Gibbous", image: "/images/moon-waning-gibbous.svg" },
  { name: "Last Quarter", image: "/images/moon-third-quarter.svg" },
  { name: "Waning Crescent", image: "/images/moon-waning-crescent.svg" },
];

const SYNODIC_MONTH = 29.530588853;
const KNOWN_NEW_MOON_UTC = Date.UTC(2000, 0, 6, 18, 14, 0);

export function getMoonData(currentDate) {
  const lunarAge =
    (((currentDate.getTime() - KNOWN_NEW_MOON_UTC) / 86400000) %
      SYNODIC_MONTH +
      SYNODIC_MONTH) %
    SYNODIC_MONTH;

  const phaseIndex = Math.round((lunarAge / SYNODIC_MONTH) * 8) % 8;
  const illumination = ((1 - Math.cos((2 * Math.PI * lunarAge) / SYNODIC_MONTH)) / 2) * 100;
  const isWaxing = lunarAge <= SYNODIC_MONTH / 2;
  const daysUntilNext =
    phaseIndex === 0
      ? SYNODIC_MONTH - lunarAge
      : Math.abs((((phaseIndex * SYNODIC_MONTH) / 8) % SYNODIC_MONTH) - lunarAge);

  return {
    ...PHASES[phaseIndex],
    phaseIndex,
    lunarAge,
    illumination,
    isWaxing,
    daysUntilNext,
  };
}
