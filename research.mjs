import { endingFrames, maxReelSeconds, storySeconds } from "./runtime.mjs";
import { series } from "./series.mjs";

export const storyLength = `Estimate the full story at a natural conversational pace, including the spoken introduction, pauses and takeaway. Reserve ${endingFrames / 30} seconds for the automatic branded ending of each video. If the finished story fits within ${maxReelSeconds / 60} minutes (including exactly ${maxReelSeconds / 60} minutes), return one complete standalone episode without part numbers or a teaser. If it runs longer, divide it at natural story beats and return ALL parts together in order in this response. Write the full script for every part, never just an outline or Part 1. Keep each part within ${storySeconds} seconds of narration including pauses. Preserve the story without rushing, padding or dropping the lesson.`;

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
    focus:
      "What did a young investor want, what went wrong, and what did they do differently?",
    example: "First salary, first trade",
    research:
      "Follow one young Indian investor through one relatable money decision. Start with something they care about outside the market. Show the temptation, the choice, its cost and one life lesson through a changed action. If no topic is supplied, choose an everyday first-investor dilemma. Use real events as context only where they affect that choice. Label invented people, dialogue and situations as a dramatization. Keep hypothetical amounts separate from verified figures. For a documented person use only sourced actions and quotes. Never invent motives, losses or reactions. Verify the underlying market principle even for fiction. Avoid trading recommendations and promises. " +
      "Carry forward supplied names, relationships and earlier choices. Give each episode its own payoff. End a non-final part with a concrete unresolved choice as a cliffhanger. Resolve the main conflict in the finale.",
    script:
      "After the spoken introduction, move into the scene in natural Hinglish. Let the viewer hear hesitation and a change of mind. In dialogue mode keep the same Host and Guest roles. In narrator mode tell it as a friend would. Return to an opening detail to show what changed. Put the part number in the opening badge when requested. Disclose fiction visibly in the first scene and post caption. Use hypothetical claims for invented examples and cite evidence for the underlying principle only. Keep source notes out of the dialogue.",
    source: "SEBI investor education, exchange guidance and original records",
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

export const opening = [
  "",
  "Chaliye, aaj samajhte hain ki 2009 ka Satyam scandal kaise saamne aaya.",
  "Chaliye, aaj Terminal365 mein do stocks ko compare karna seekhte hain.",
  "Chaliye, aaj samajhte hain ki stock split se aapke paison par kya asar padta hai.",
  "Chaliye, aaj dekhte hain ki Nifty ki tezi mein kitne shares ka saath tha.",
];
export const takeaway = [
  "",
  "Toh isse humein kya seekh milti hai? Bade numbers dekhkar poochhiye, inki pushti kaise hui?",
  "Ab dono stocks ek hi screen par hain, toh farq dekhne ke liye baar-baar tab nahi badalna padega.",
  "Toh yaad rakhiye, sirf split se shares ki ginti badalti hai, aapke paison ki kul keemat nahi.",
  "Isliye index ke saath yeh bhi dekhiye ki kitne shares badhe. Tab pata chalega ki tezi kitni phaili thi.",
];
export function storyFrame(series) {
  return [
    "Start each video with a friendly ‘Chaliye, aaj…’ invitation naming the specific subject and what we will learn. For a historical event include its verified year when it helps orient viewers. For a demo name Terminal365 and the task.",
    opening[series],
    "After the explanation, give the host one or two short spoken Hinglish lines answering the opening question and explaining why it matters to the viewer. Tie the lesson to a specific consequence or changed action. Give this takeaway before any next-part teaser. Avoid reading headings like Fact Brief, Key Takeaway or Why It Matters aloud.",
    takeaway[series],
    "These are style examples only. Adapt both lines to the supplied topic and verified evidence. Vary the phrasing naturally.",
  ].join(" ");
}

export function research(p) {
  const guide = guides[p.series];
  if (p.series === 1)
    return [
      "Write the complete story for Terminal365’s " +
        series[1] +
        " for young Indian investors. Research cutoff " +
        p.date +
        " (Asia/Kolkata).",
      p.topic?.trim() &&
        "Topic and episode context: " + JSON.stringify(p.topic.trim()),
      guide.research,
      storyLength,
      storyFrame(1),
      "Lead with a short title and identify the story as documented or a dramatization. Then write the scene in natural Roman Hinglish. Open with a line someone might actually say. Use short exchanges, specific visual actions and a quiet reaction. Show the consequence before voicing the lesson. Skip report headings, bullet points and moral lectures.",
      "For multiple episodes, label each Part X of Y and give each a brief opening, a complete scene and its own takeaway. Add a separate continuity note with the cast, what changed and the next unresolved choice if any.",
      "Finish with separate fact-check notes in English. Summarize the evidence for real claims in plain text. Prefer " +
        guide.source +
        ". Leave out links. Flag missing evidence and omit unsupported claims.",
    ]
      .filter(Boolean)
      .join("\n");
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
        ". Check dates and calculations.",
      "Cover all material, verifiable developments in order of importance. No fixed story count. Return fewer on a quiet day. No preamble, tables, script or filler.",
      "Number each independent news item in a separate paragraph, even for two companies in one sector. Give a specific headline and two short sentences in everyday language. Name the change and the affected company or sector. Explain the effect on costs, revenue, demand, risk or operations. Explain technical terms, include a meaningful baseline and the key uncertainty. Separate confirmed facts from possible effects.",
      "Leave out links and citation lists. Omit unverifiable items. If nothing qualifies, say what evidence is missing. Never offer trades.",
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
    storyFrame(p.series),
    "Return only these short bullets in plain language. Skip the report, tables, full script, alternate angles and repetition.",
    "• Opening — a spoken Hinglish invitation naming the subject.",
    "• Evidence — up to three decisive facts, with relevant dates and units.",
    "• Takeaway and why it matters — the spoken Hinglish closing lines.",
    "• Caveat — only a material exception, uncertainty or contradiction.",
    "Leave out links and citation lists. Flag unverifiable facts.",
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
