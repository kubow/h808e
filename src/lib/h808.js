const AREA_THEMES = {
  4: {
    label: "Nature",
    primary: "#2f855a",
    secondary: "#38b2ac",
    accent: "#d9f99d",
    surface: "#10251f",
    glow: "rgba(123, 255, 177, 0.28)",
    emblemSides: 5,
  },
  5: {
    label: "Human",
    primary: "#b45309",
    secondary: "#eab308",
    accent: "#fde68a",
    surface: "#24140a",
    glow: "rgba(255, 190, 92, 0.3)",
    emblemSides: 6,
  },
  6: {
    label: "Science",
    primary: "#2563eb",
    secondary: "#0891b2",
    accent: "#bfdbfe",
    surface: "#0b1a2e",
    glow: "rgba(84, 184, 255, 0.28)",
    emblemSides: 3,
  },
  7: {
    label: "Technology",
    primary: "#334155",
    secondary: "#f97316",
    accent: "#fed7aa",
    surface: "#111827",
    glow: "rgba(249, 115, 22, 0.24)",
    emblemSides: 8,
  },
};

const FALLBACK_THEME = {
  label: "Archive",
  primary: "#334155",
  secondary: "#94a3b8",
  accent: "#e2e8f0",
  surface: "#020617",
  glow: "rgba(148, 163, 184, 0.3)",
  emblemSides: 4,
};

export function normalizeCategoryCode(value) {
  const digits = String(value ?? "").replace(/\D/g, "").slice(0, 3);
  return digits.padStart(3, "0");
}

export function parseCategoryCode(value) {
  const code = normalizeCategoryCode(value);

  return {
    code,
    mainArea: Number(code[0]),
    category: Number(code[1]),
    subcategory: Number(code[2]),
  };
}

export function getCategoryTheme(value) {
  const { code, mainArea, category, subcategory } = parseCategoryCode(value);
  const base = AREA_THEMES[mainArea] ?? FALLBACK_THEME;
  const density = 4 + ((category + subcategory) % 5);

  return {
    code,
    ...base,
    mainArea,
    category,
    subcategory,
    density,
    orbitCount: 2 + (category % 3),
    orbitSpread: 18 + subcategory * 4,
    emblemSides: base.emblemSides + (category % 2),
    rotationOffset: category * 12 + subcategory * 7,
    animationSeconds: 42 + ((category + subcategory) % 9) * 2,
    pulseSeconds: 7 + (subcategory % 4),
    gridTilt: -16 + category * 3,
    stripeOffset: 8 + subcategory * 2,
    seed: mainArea * 100 + category * 10 + subcategory,
  };
}

export function buildCategoryHref(code) {
  return `/${normalizeCategoryCode(code)}`;
}

export function getCategoryLevel(value) {
  const code = normalizeCategoryCode(value);

  if (code.endsWith("00")) return "main";
  if (code.endsWith("0")) return "section";
  return "topic";
}

// One level up in the taxonomy: topic -> section -> main -> null.
export function getParentCode(value) {
  const code = normalizeCategoryCode(value);
  const level = getCategoryLevel(code);

  if (level === "main") return null;
  if (level === "section") return `${code[0]}00`;
  return `${code.slice(0, 2)}0`;
}

// Full chain from the main area down to the given code, inclusive.
// e.g. "413" -> ["400", "410", "413"].
export function getAncestorCodes(value) {
  const code = normalizeCategoryCode(value);
  const chain = [code];

  let parent = getParentCode(code);
  while (parent) {
    chain.unshift(parent);
    parent = getParentCode(parent);
  }

  return chain;
}

export function buildCategorySummary(entry) {
  return entry.header || entry.kw_cz || entry.kw_en || entry.folder || "";
}

export function sortCategories(entries) {
  return [...entries].sort((a, b) => Number(a.code) - Number(b.code));
}

export function findCategoryEntry(entries, code) {
  const normalized = normalizeCategoryCode(code);
  return entries.find((entry) => normalizeCategoryCode(entry.code) === normalized);
}

export function getMainCategories(entries) {
  return sortCategories(entries).filter(
    (entry) => getCategoryLevel(entry.code) === "main"
  );
}

export function getChildCategories(entries, code) {
  const normalized = normalizeCategoryCode(code);
  const level = getCategoryLevel(normalized);

  if (level === "main") {
    const prefix = normalized[0];
    return sortCategories(entries).filter(
      (entry) =>
        entry.code[0] === prefix && getCategoryLevel(entry.code) === "section"
    );
  }

  if (level === "section") {
    const prefix = normalized.slice(0, 2);
    return sortCategories(entries).filter(
      (entry) =>
        entry.code.slice(0, 2) === prefix && getCategoryLevel(entry.code) === "topic"
    );
  }

  return [];
}
