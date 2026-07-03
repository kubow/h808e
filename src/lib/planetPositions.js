// Low-precision Keplerian orbital elements (NASA JPL / Standish & Williams,
// "Keplerian Elements for Approximate Positions of the Major Planets"),
// accurate to roughly 1 arcminute over 1800-2050 AD. Good for "where is it
// right now" - not for the BC/AD long-range data, which comes from the
// precomputed datasets in static/data/planets/ instead, since no cheap
// analytical formula holds up over millennia.
//
// Each entry is [value at J2000.0, rate per Julian century].
const ELEMENTS = {
  mercury: {
    a: [0.38709927, 0.00000037], e: [0.20563593, 0.00001906], i: [7.00497902, -0.00594749],
    L: [252.2503235, 149472.67411175], peri: [77.45779628, 0.16047689], node: [48.33076593, -0.12534081],
  },
  venus: {
    a: [0.72333566, 0.0000039], e: [0.00677672, -0.00004107], i: [3.39467605, -0.0007889],
    L: [181.9790995, 58517.81538729], peri: [131.60246718, 0.00268329], node: [76.67984255, -0.27769418],
  },
  earth: {
    a: [1.00000261, 0.00000562], e: [0.01671123, -0.00004392], i: [-0.00001531, -0.01294668],
    L: [100.46457166, 35999.37244981], peri: [102.93768193, 0.32327364], node: [0, 0],
  },
  mars: {
    a: [1.52371034, 0.00001847], e: [0.0933941, 0.00007882], i: [1.84969142, -0.00813131],
    L: [-4.55343205, 19140.30268499], peri: [-23.94362959, 0.44441088], node: [49.55953891, -0.29257343],
  },
  jupiter: {
    a: [5.202887, -0.00011607], e: [0.04838624, -0.00013253], i: [1.30439695, -0.00183714],
    L: [34.39644051, 3034.74612775], peri: [14.72847983, 0.21252668], node: [100.47390909, 0.20469106],
  },
  saturn: {
    a: [9.53667594, -0.0012506], e: [0.05386179, -0.00050991], i: [2.48599187, 0.00193609],
    L: [49.95424423, 1222.49362201], peri: [92.59887831, -0.41897216], node: [113.66242448, -0.28867794],
  },
  uranus: {
    a: [19.18916464, -0.00196176], e: [0.04725744, -0.00004397], i: [0.77263783, -0.00242939],
    L: [313.23810451, 428.48202785], peri: [170.9542763, 0.40805281], node: [74.01692503, 0.04240589],
  },
  neptune: {
    a: [30.06992276, 0.00026291], e: [0.00859048, 0.00005105], i: [1.77004347, 0.00035372],
    L: [-55.12002969, 218.45945325], peri: [44.96476227, -0.32241464], node: [131.78422574, -0.00508664],
  },
  pluto: {
    a: [39.48211675, -0.00031596], e: [0.2488273, 0.0000517], i: [17.14001206, 0.00004818],
    L: [238.92903833, 145.20780515], peri: [224.06891629, -0.04062942], node: [110.30393684, -0.01183482],
  },
};

export const TRACKED_PLANETS = [
  { id: "mercury", label: "Mercury" },
  { id: "venus", label: "Venus" },
  { id: "mars", label: "Mars" },
  { id: "jupiter", label: "Jupiter" },
  { id: "saturn", label: "Saturn" },
  { id: "uranus", label: "Uranus" },
  { id: "neptune", label: "Neptune" },
  { id: "pluto", label: "Pluto" },
];

const ZODIAC_SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function wrap360(deg) {
  return ((deg % 360) + 360) % 360;
}

function wrap180(deg) {
  const w = wrap360(deg);
  return w > 180 ? w - 360 : w;
}

function julianCenturiesSinceJ2000(date) {
  const julianDate = date.getTime() / 86400000 + 2440587.5;
  return (julianDate - 2451545.0) / 36525;
}

function elementsAt(planet, centuries) {
  const el = ELEMENTS[planet];
  return {
    a: el.a[0] + el.a[1] * centuries,
    e: el.e[0] + el.e[1] * centuries,
    i: el.i[0] + el.i[1] * centuries,
    L: el.L[0] + el.L[1] * centuries,
    peri: el.peri[0] + el.peri[1] * centuries,
    node: el.node[0] + el.node[1] * centuries,
  };
}

// Iteratively solves Kepler's equation E - e*sin(E) = M for eccentric anomaly E (degrees).
function solveKepler(meanAnomaly, eccentricity) {
  const eStar = RAD2DEG * eccentricity;
  let E = meanAnomaly + eStar * Math.sin(meanAnomaly * DEG2RAD);

  for (let iteration = 0; iteration < 10; iteration++) {
    const deltaM = meanAnomaly - (E - eStar * Math.sin(E * DEG2RAD));
    const deltaE = deltaM / (1 - eccentricity * Math.cos(E * DEG2RAD));
    E += deltaE;
    if (Math.abs(deltaE) < 1e-7) break;
  }

  return E;
}

function heliocentricEcliptic(planet, centuries) {
  const { a, e, i, L, peri, node } = elementsAt(planet, centuries);
  const meanAnomaly = wrap180(L - peri);
  const eccentricAnomaly = solveKepler(meanAnomaly, e);

  const xOrbital = a * (Math.cos(eccentricAnomaly * DEG2RAD) - e);
  const yOrbital = a * Math.sqrt(1 - e * e) * Math.sin(eccentricAnomaly * DEG2RAD);

  const argPeri = (peri - node) * DEG2RAD;
  const ascNode = node * DEG2RAD;
  const inclination = i * DEG2RAD;

  const cosW = Math.cos(argPeri), sinW = Math.sin(argPeri);
  const cosO = Math.cos(ascNode), sinO = Math.sin(ascNode);
  const cosI = Math.cos(inclination), sinI = Math.sin(inclination);

  return {
    x: (cosW * cosO - sinW * sinO * cosI) * xOrbital + (-sinW * cosO - cosW * sinO * cosI) * yOrbital,
    y: (cosW * sinO + sinW * cosO * cosI) * xOrbital + (-sinW * sinO + cosW * cosO * cosI) * yOrbital,
  };
}

export function getZodiacSign(longitude) {
  return ZODIAC_SIGNS[Math.floor(wrap360(longitude) / 30) % 12];
}

export function getGeocentricLongitude(planetId, date = new Date()) {
  const centuries = julianCenturiesSinceJ2000(date);
  const earth = heliocentricEcliptic("earth", centuries);
  const body = heliocentricEcliptic(planetId, centuries);

  return wrap360(Math.atan2(body.y - earth.y, body.x - earth.x) * RAD2DEG);
}

export function getAllGeocentricLongitudes(date = new Date()) {
  return TRACKED_PLANETS.map((planet) => {
    const longitude = getGeocentricLongitude(planet.id, date);
    return {
      ...planet,
      longitude,
      sign: getZodiacSign(longitude),
    };
  });
}
