// Row order and pixel bounds match the approved 1536 × 1024 contact sheet.
// Exclude the separators and baked-in nameplates in both preview and export.
export const roster = [
  ["Bull Bhai", "Optimism and rallies"],
  ["Bear Bhai", "Risk and skepticism"],
  ["Aam Investor", "Everyday investor questions"],
  ["Market Detective", "Hidden connections and investigations"],
  ["Dalal Street Dada", "Market history and patient explanations"],
  ["Gen-Z Trader", "FOMO and trading mistakes"],
  ["The Analyst", "Earnings and evidence"],
  ["Big Whale", "Large institutional flows and block deals"],
  ["Operator", "Fictional manipulation examples only"],
  ["Market Reporter", "Session updates and breaking news"],
  ["T365 Assistant", "AI Master for Terminal365 tools and demos"],
  ["Professor Owl", "Concepts and worked examples"],
  ["Rupee Man", "Inflation, rates and currency"],
  ["Market Shark", "Competition and business strategy"],
  ["Mr. Company", "Company results, costs and debt"],
].map(([name, role], i) => ({
  name,
  role,
  x: [4, 313, 619, 927, 1232][i % 5],
  y: [4, 343, 674][Math.floor(i / 5)],
  width: 299,
  height: 285,
}));
export const portraitNames = roster.map((c) => c.name);
export const sceneCasts = ["Auto", "Show", "Hide", ...portraitNames];
export const casts = ["Auto", "Off", "Bull & Bear", ...portraitNames];

export function suggestedCast(p) {
  const subject = p.topic || "";
  const host = [
    [/inflation|rupee|currency|repo rate|महँगाई|महंगाई|रुपया/i, "Rupee Man"],
    [/\b(?:fii|dii|fpi)s?\b|block deal|institutional flows/i, "Big Whale"],
    [/competition|market share|price war/i, "Market Shark"],
    [/earnings|quarterly results|profit margin|मुनाफ़ा/i, "The Analyst"],
    [/fomo|overtrading/i, "Dalal Street Dada"],
  ].find(([pattern]) => pattern.test(subject))?.[1];
  const pair = [
    ["Market Reporter", "The Analyst"],
    ["Market Detective", "Dalal Street Dada"],
    ["T365 Assistant", "Gen-Z Trader"],
    ["Professor Owl", "Aam Investor"],
    ["The Analyst", "Market Detective"],
  ][p.series ?? 0];
  if (p.series === 2 || !host) return pair;
  return [
    host,
    /fomo|overtrading/i.test(subject)
      ? "Gen-Z Trader"
      : host === pair[1]
        ? "Aam Investor"
        : pair[1],
  ];
}

export function castDirection(p) {
  if (p.characters === "Off") return "Use character Hide on every scene.";
  if (p.characters && p.characters !== "Auto")
    return (
      "Use character Auto for the chosen cast (" +
      p.characters +
      "). Use Hide to let a visual stand alone. " +
      (acting[p.characters]?.direction ??
        acting["Bull Bhai"].direction + " " + acting["Bear Bhai"].direction)
    );
  return (
    "Choose a character only for a dial shot where a presenter helps. Set character to Hide on charts, demos or shots needing no presenter. Choose exact names from this list. " +
    roster
      .map((c) => c.name + " (" + c.role + "). " + acting[c.name].direction)
      .join(", ") +
    ". Suggested host and guest are " +
    suggestedCast(p).join(" and ") +
    ". Choose by the actual topic and scene. Keep one consistent host and at most one recurring guest. These are fictional visual roles. Never imply a real person or company committed wrongdoing through casting. Keep names out of narration and captions."
  );
}

// Base speaker, secondary speaker, blend, pace, pause and acting direction.
const performances = [
  [
    "M1",
    null,
    0,
    0.94,
    0.14,
    "Confident, upbeat. Challenge the listener with one bold question.",
  ],
  [
    "M2",
    "M5",
    0.34,
    0.98,
    0.19,
    "Dry, skeptical. Pause before pointing out the catch.",
  ],
  [
    "M3",
    null,
    0,
    0.97,
    0.15,
    "Curious, candid. Ask what changes in your own pocket.",
  ],
  [
    "F3",
    "F1",
    0.33,
    0.95,
    0.23,
    "Quiet investigator. Follow one clue at a time.",
  ],
  ["M5", "M4", 0.27, 0.93, 0.22, "Patient elder. Use a warm everyday analogy."],
  [
    "M4",
    "M1",
    0.38,
    1.055,
    0.1,
    "Quick and excitable. Catch yourself jumping to conclusions.",
  ],
  [
    "F1",
    null,
    0,
    0.96,
    0.16,
    "Calm and precise. Compare the result with the expectation.",
  ],
  [
    "M5",
    null,
    0,
    1,
    0.2,
    "Measured and understated. Explain scale with a comparison.",
  ],
  [
    "M2",
    null,
    0,
    0.92,
    0.24,
    "Restrained, oblique. Keep it fictional and brief.",
  ],
  [
    "F2",
    null,
    0,
    1.01,
    0.13,
    "Bright and direct. Lead with what just changed.",
  ],
  [
    "M4",
    null,
    0,
    0.96,
    0.17,
    "Assured mentor. Give one action and a clear outcome.",
  ],
  [
    "M3",
    "M5",
    0.38,
    0.93,
    0.18,
    "Playful teacher. Offer a clue before the answer.",
  ],
  [
    "F5",
    null,
    0,
    1.04,
    0.12,
    "Lively and practical. Translate percentages into everyday costs.",
  ],
  [
    "M1",
    "M2",
    0.42,
    1.02,
    0.11,
    "Decisive strategist. Contrast two competing moves.",
  ],
  [
    "M3",
    "M4",
    0.45,
    1.01,
    0.16,
    "Matter of fact. Explain a business through its costs and sales.",
  ],
];
export const acting = Object.fromEntries(
  roster.map(({ name }, i) => {
    const [voice, secondary, blend, speed, beat, direction] = performances[i];
    return [name, { voice, secondary, blend, speed, beat, direction }];
  }),
);
