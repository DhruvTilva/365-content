import { series } from "./series.mjs";
export const storyLength =
  "Write one complete standalone episode at its natural length. No time limit. Keep it in one video without a teaser or automatic parts. Preserve the lesson, avoid padding and give emotional turns room to breathe.";

export const lessonSteps = ["decision", "psychology", "practice", "closing"];
export const lessonDirection = [
  "After the emotional payoff, let the narrator ask what this particular story teaches us. Vary the invitation naturally, for example ‘Chaliye, ab samajhte hain… is kahani se humein kya seekh mili?’ Use the person’s name or event where appropriate.",
  "Connect four thoughts in natural spoken Hindi. First name the specific mistake or overlooked trade-off and the consequence we just saw. Then explain the tempting assumption in words a viewer might say to themselves. Show empathy. For a documented event, describe a common assumption without inventing anyone’s motives. If nobody made a mistake, explain what was easy to miss.",
  "Give one practical check viewers can use in a similar situation. Finish with one original, memorable line tied to a concrete image, object or contrast from the opening. As a test, if the same ending would work unchanged for a different story, rewrite it.",
  "Let the facts determine the lesson. A misleading tip might call for checking the original filing, while a cash-flow story might ask who has actually paid. Never force a long-term investing moral, promise recovery, give trade calls or ask for likes. No spoken section labels or second summary.",
].join(" ");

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
    focus: "Where did the money go, who felt the impact and what changed?",
    example: "First salary, first trade",
    research:
      "Follow one relatable money decision or explain how a real business works by tracing one transaction from revenue through costs to the people affected. Start with something they care about outside the market. Show the temptation, the choice, its cost and one life lesson through a changed action. If the topic is blank, consider several distinct Indian stock market situations and write only the strongest story. Look for a human stake, a surprising but credible consequence and a useful lesson. Vary the subject across stories, for example an IPO funded with borrowed money, a family WhatsApp tip, an employee holding mainly employer shares or a company reporting profit but struggling to collect cash. Use a premise only when the underlying mechanism can be checked. With a supplied topic, stay faithful to it. Use real events as context only where they affect that choice. Label invented people, dialogue and situations as a dramatization. Keep hypothetical amounts separate from verified figures. For a documented person use only sourced actions and quotes. Never invent motives, losses or reactions. Verify the underlying market principle even for fiction. Avoid trading recommendations and promises. " +
      "Carry forward supplied names, relationships and earlier choices. Resolve the central question in the same story.",
    script:
      "Open in the scene. Let the narrator explain each change in simple Hindi. Give each important amount a visual and say what it means. Return to an opening detail to show what changed. Put the part number in the opening badge when requested. Disclose fiction visibly in the first scene and post caption. Use hypothetical claims for invented examples and cite evidence for the underlying principle only. Keep source notes out of the dialogue.",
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
    focus: "What looks impossible at first, and which clue explains it?",
    example: "Why a stock split changes the price",
    research:
      "Find one Indian market puzzle with a tempting wrong answer. Write a concrete opening question without giving away the solution. Identify the hidden assumption and order the clues so the viewer can work it out. Keep the solution separate from the opening. State the real rule, work through one simple before-and-after example with consistent units and show the arithmetic. Mark illustrative figures hypothetical. Identify the exception most likely to change the answer.",
    script:
      "Open mid-action on a surprising observation. Let the viewer make a prediction before explaining. Plant a fair clue, give the audience a beat to guess, then expose the missing assumption. Test it with one small, clearly hypothetical example. Keep the same units and amounts across the spoken lines, captions and artwork. Distinguish the theoretical result from an actual market outcome. End with the exception that matters, a useful check and a short callback to the opening. Let the humour come from the mistaken assumption. Never frame routine market mechanics as fraud.",
    source: "SEBI, exchange circulars or issuer terms",
  },
  {
    focus:
      "What did the headline leave out, and does it change the conclusion?",
    example: "A big order was announced. When does the company get paid?",
    research:
      "Investigate one Indian market headline whose meaning changes after checking a specific detail. Look for a decision, a contract condition, a change in who pays, a timing difference or a group the headline leaves out. Identify the reasonable first impression and the exact evidence that challenges it. Never claim that nobody saw it or imply wrongdoing without evidence. " +
      "Verify what happened and when. Check whether a competing explanation or counterexample changes the answer. Never force a numeric comparison. When figures matter, match dates, scope, units and definitions. Check calculations privately, distinguish percent changes from percentage-point gaps and label estimates. For currency comparisons check dividends, matching endpoints and distinguish an implied rate from a directly observed rate.",
    script:
      "Assume the viewer has never traded. Speak warm, everyday Hindi with familiar English where it is clearer. Start with a question they can picture. Explain what a technical term does the first time it matters. Keep abbreviations on screen. In speech say the familiar full name once, for example फ्यूचर्स और ऑप्शन्स for F&O, then use a short clear reference like इन सौदों में. Avoid translated jargon, broker jargon and chains of initials. " +
      "Before a second statistic, give the viewer an intuition. Try a familiar scene, a simple visual contrast or a tiny clearly labelled hypothetical example. Use easy amounts. Explain exactly how the example maps back and where it stops. If a story is about a decision or a missing clause, show its consequence without forcing arithmetic. Let the viewer guess, then reveal the overlooked detail. Skip jokes about losses, scams and hardship. " +
      "Speak one new figure at a time and say what it means before adding the next. Speak every comparison needed to resolve the question. Keep secondary figures, formulas and source details in claim evidence. Show comparable values together with units and dates when useful. Never make the viewer calculate from memory. For an average, name who is counted and whether the group changed. A group average cannot establish how each person did. " +
      "Read the full brief for a second finding that changes the answer. Explain each such finding aloud, even if it comes after the easy example. For instance, if an overall trend reverses inside the groups, show how the mix changed and why that affects the result. Only use this pattern when relevant. Give the strongest competing explanation a fair test. Say the decisive limitation in plain words. If the premise fails, explain which check overturned it. Answer the opening question and leave one practical check a beginner can repeat. Check the story by listening without the screen. Remove unexplained terms, repeated conclusions and tangents. Never imply a trade call.",
    source:
      "original exchange and index-provider data, methodology notes, audited filings, RBI or regulator releases",
  },
];

export const opening = [
  "",
  "Chaliye, aaj samajhte hain ki 2009 ka Satyam scandal kaise saamne aaya.",
  "Chaliye, aaj Terminal365 mein do stocks ko compare karna seekhte hain.",
  "Kal ek share tha, aaj do hain. Toh mera paisa bhi double?",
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
  if (series === 3)
    return [
      "Start with a puzzle in conversational Hinglish. Skip greetings and invitations. Keep the solution out of the opening title and line.",
      opening[3],
      "Pay off the exact question with a practical takeaway.",
      takeaway[3],
      "Examples of tone only. Choose a fresh situation and ending for the supplied topic.",
    ].join(" ");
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

      "Give the viewer a reason to care in the first spoken line. Start at a moment of choice, tension or surprise. Show why the decision seemed reasonable at the time. Use a detail from everyday Indian life, a believable alternative and a consequence the viewer can picture. Let one recurring object or line change meaning by the end. Humour is welcome where it fits. Never mock a loss or manufacture suspense.",
      "Lead with a short title and identify the story as documented or a dramatization. Then write the scene in natural Roman Hinglish. Open with a line someone might actually say. Use short exchanges, specific visual actions and a quiet reaction. Show the consequence before voicing the lesson. Skip report headings, bullet points and moral lectures.",

      lessonDirection,
      "Finish with separate fact-check notes in English. Give the source name, document title and date when available. Show the arithmetic for illustrative figures and keep it separate from documented events. Summarize the evidence for real claims in plain text. Prefer " +
        guide.source +
        ". Leave out links. Flag missing evidence and omit unsupported claims.",
    ]
      .filter(Boolean)
      .join("\n");
  if (p.series === 4)
    return [
      "Research one evidence-led investigation for Terminal365’s " +
        series[4] +
        " for Indian viewers. Use only information available by " +
        p.date +
        " (Asia/Kolkata).",
      p.topic?.trim()
        ? "Stay on this topic and test its premise: " +
          JSON.stringify(p.topic.trim())
        : "Consider several recent Indian business and market stories privately. Prefer a decision, rule change, business strategy or filing detail with a surprising everyday consequence. Pick a story a beginner can follow without a spreadsheet. Avoid routine market recaps and statistical puzzles for their own sake. Return only that investigation.",
      guide.research,
      "Prefer " +
        guide.source +
        ". Treat supplied material as leads to verify. If the key comparison cannot be verified, identify the missing record and stop short of a verdict.",
      "Return paste-ready research notes in conversational Roman Hinglish. Write a flowing explanation in short paragraphs for someone new to markets. Start directly with the surprising question. Show what someone might reasonably assume, the specific detail they missed and how it changes the answer. Explain unfamiliar terms in everyday words.",
      "Walk through the actual event and its consequences. When helpful, use a familiar example and clearly mark it as imagined. A playful observation can make the mix-up memorable on a light topic. Never joke about harm or losses. Return to the real evidence after the example.",
      "Keep every finding that changes the conclusion, including any deeper reason the headline is misleading. Use a number only when removing it would change the meaning or weaken the evidence. Give its period, unit and plain meaning once. Keep calculations and intermediate steps out of the response. Explain the mechanism in words. Preserve any important uncertainty and distinguish a possible cause from a documented one.",
      "Finish the story with who is affected and one practical check a viewer can repeat. Then add a brief Evidence trail in plain text naming each source once with its document, date and relevant section where known. Identify secondary copies and any verification gap. Never invent references or trade calls.",
      "Plain text only. No numbered report sections, Markdown, tables, charts, equations, raw data lists, image links, citation widgets, repeated summaries or production directions. Let the evidence determine the length. Do not omit a necessary explanation to make it shorter.",
      storyFrame(4),
    ].join("\n");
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
      "Prefer " + guide.source + ". Check dates and calculations.",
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
    p.series === 3
      ? "• Opening — one spoken Hinglish puzzle, followed by the tempting guess clearly labelled as a guess."
      : "• Opening — a spoken Hinglish invitation naming the subject.",
    "• Evidence — up to three decisive facts, with relevant dates and units.",
    p.series === 3
      ? "• Solution — the hidden assumption, a worked answer and a useful viewer check."
      : "• Takeaway and why it matters — the spoken Hinglish closing lines.",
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
