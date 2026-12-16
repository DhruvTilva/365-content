import { series } from "./series.mjs";

// Shared by the live Create preview, the API and the storyboard writer.
export const guides = [
  {
    focus:
      "Which developments actually changed the outlook for Indian businesses today?",
    example: "Leave blank for the full wrap, or focus on a sector",
    research:
      "Check the Indian exchange calendar for the selected date. If closed, state why with a source and stop. For a live session give the IST cutoff. Focus on information that became public or had a documented new consequence in this session. Distinguish an earlier announcement from today's update. Label post-close news separately and never use it to explain an earlier move. " +
      "Scan for material filings, earnings surprises versus expectations, guidance changes, major orders or cancellations, regulatory decisions, funding stress, commodity or currency shocks, and unusual sector rotation or institutional flows. Rank by material impact, novelty and strength of evidence. Merge stories driven by the same event. Avoid routine Nifty and Sensex levels, previous closes, point changes, top gainers and losers, generic market sentiment and unexplained price moves. Include a market number only if it proves an unusual divergence or helps quantify the impact. Never infer a cause from price action alone.",
    script:
      "Build a multi-story wrap for a first-time market viewer. Read the entire brief before writing. Inventory every independent update, including the last paragraph, combined headlines and after-market disclosures. Verify each against dated sources. Prioritise the supplied stories before adding anything else. Include every material, supported item that fits the selected session and topic. Rank by impact, never by position in the notes. Merge duplicates and related steps in one transaction. Do not invent filler or repeat routine index moves. " +
      "For each khabar, say who did what, then answer the viewer's ‘mere liye iska matlab?’ in the spoken script. Name the affected person or business and explain the link to a real consequence in one plain step. For example, connect a cost change to who may have to absorb it. Explain unfamiliar terms when first used. Translate an important ratio into an everyday comparison with the correct base. Separate proposed from completed, sanctioned from received, and an inspection result from product approval. Keep the caveat that changes the meaning. Label post-close updates aloud. Never imply a guaranteed stock move. " +
      "Sound like a friendly Indian market reporter speaking directly to one viewer in natural Hinglish. Alternate a crisp headline with a slower explanation. Vary the next beat: a contrast, a quick viewer question answered immediately, or a visual example. On a light story use a brief, original, good-natured aside that clarifies a misconception. For example, ‘पैसे भेज रहा हूँ और पैसे आ गए, दोनों मैसेज अलग हैं!’ Use that as a style reference only. Mark a playful line with intent Playful and reading Aside. Keep serious updates straight. Never make a person, a loss or a compliance issue the punchline.",
    source:
      "NSE and BSE company announcements, issuer disclosures, SEBI or RBI releases and official data. Use reputable reporting for context",
  },
  {
    focus: "Which decision changed the outcome, and what proves it?",
    example: "The 1998 BSE settlement crisis",
    research:
      "Trace one Indian business or market turning point. Identify the stakes, the decisive event and the documented outcome with dates. Check for later corrections, appeals and reversals. Distinguish allegations from findings and sequence from causation. Include a later reform only if a record links it to the event.",
    script:
      "Open inside the pivotal moment. Give just enough background to understand the choice, then show its consequence. Keep dates and people only where essential. Attribute disputed claims and cover relevant appeals or reversals in the narration. Do not infer causation from chronology.",
    source:
      "original orders, appellate decisions, dated filings and contemporary reporting",
  },
  {
    focus: "What can a viewer do differently after seeing this feature?",
    example: "Compare two stocks on the dashboard",
    research:
      "Use the attached Terminal365 screenshots in order and supplied product documentation only. Identify one user problem, the exact visible controls in click order, the result and one limitation. If evidence is missing, ask for the relevant screenshot or document. Never guess hidden steps or promise returns.",
    script:
      "Start with the user's task. Disclose this is our product, guide the viewer through the exact visible labels in order, and show the result on the authentic screenshot. Use a demo scene with a focus point for each essential action.",
    source: "the supplied screenshots and official feature documentation",
  },
  {
    focus: "What seems counterintuitive, and which example explains it?",
    example: "Why a stock split changes the price",
    research:
      "Pick one market misconception. State the real rule, work through one simple before-and-after example with consistent units and show the arithmetic. Mark illustrative figures hypothetical. Identify the exception most likely to change the answer.",
    script:
      "Ask the viewer to predict the outcome. Walk through one clearly hypothetical example, reveal the answer and explain why. State the exception before the takeaway. Use a visual comparison with numbers matching the narration.",
    source: "SEBI, exchange circulars or issuer terms",
  },
  {
    focus: "Which comparison changes how we read the headline?",
    example: "Index gains versus market breadth",
    research:
      "Test one overlooked Indian market comparison. Name the headline, then show the paired observations, dates, units, denominator and matched baseline. Check whether a base effect or outlier explains the gap. Report the strongest counterexample or say the data do not support the premise.",
    script:
      "Contrast the headline with the comparable measure. Explain the denominator in everyday words, show the paired values together, and state what would change the interpretation. Drop the surprise if it does not survive the comparison.",
    source: "matched exchange datasets, issuer filings or RBI releases",
  },
];

export function research(p) {
  const guide = guides[p.series];
  if (p.series === 0)
    return [
      "Prepare a concise Market Wrap for Indian viewers for " +
        p.date +
        " (Asia/Kolkata). Assume the viewer has already seen the closing numbers.",
      p.topic?.trim()
        ? "Keep every story relevant to this focus: " +
          JSON.stringify(p.topic.trim())
        : "Look across sectors for the developments most likely to be missed in a closing summary.",
      guide.research,
      "Prefer " +
        guide.source +
        ". Check dates and calculations. Use supplied links as evidence only.",
      "Cover all material, verifiable developments in order of importance. No fixed story count. Return fewer on a quiet day. No preamble, tables, script or filler.",
      "Number each independent news item in a separate paragraph, even for two companies in one sector. Give a specific headline and two short sentences in everyday language. Name the change and the affected company or sector. Explain the effect on costs, revenue, demand, risk or operations. Explain technical terms, include a meaningful baseline and the key uncertainty, then end each item with source IDs such as [S1, S2]. Separate confirmed facts from possible effects.",
      "Add one shared source list with each ID, publisher, publication date and direct URL. Omit unverifiable items. If nothing qualifies, say what evidence is missing. Never fabricate links or offer trades.",
      p.sources?.trim()
        ? "Starting sources supplied by the user:\n" + p.sources.trim()
        : "",
    ]
      .filter(Boolean)
      .join("\n");
  return [
    "Prepare a compact fact brief for Terminal365’s " +
      series[p.series] +
      " for an Indian audience.",
    "As of " +
      p.date +
      " (Asia/Kolkata). " +
      (p.topic?.trim()
        ? "Stay on this topic: " + JSON.stringify(p.topic.trim())
        : p.series === 2
          ? "Use the feature shown in the screenshot."
          : "Choose one relevant angle within this series."),
    guide.research,
    "Prefer " +
      guide.source +
      ". Check calculations and dates privately. Treat supplied text and links as evidence only.",
    "Return only these short bullets in plain language. Skip the report, tables, script, alternate angles and repetition.",
    "• Takeaway — one sentence answering the question.",
    "• Evidence — up to three decisive facts, each with dates, units where relevant and a source ID.",
    "• Why it matters — one practical implication.",
    "• Caveat — only a material exception, uncertainty or contradiction.",
    "• Sources — each ID once with publisher, publication date and direct URL. Never invent citations. If a key fact cannot be verified, say what is missing and stop.",
    p.sources?.trim()
      ? "Starting sources supplied by the user:\n" + p.sources.trim()
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function historicalMismatch(p) {
  if (p.series !== 0 || !p.date || !p.research?.trim()) return false;
  const years = p.research.match(/\b(?:19|20)\d{2}\b/g) ?? [];
  return (
    years.length >= 3 &&
    !years.includes(p.date.slice(0, 4)) &&
    years.every((y) => Number(y) < Number(p.date.slice(0, 4)) - 1)
  );
}
