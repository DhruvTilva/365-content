import { calculations } from "./arithmetic.mjs";
import { z } from "zod";
import fs from "node:fs";
import { series, voices, delivery, postCaption } from "./series.mjs";
const str = (n) => z.string().trim().min(1).max(n);
const url = z.url({ protocol: /^https?$/ }).max(1500);
const asset = z
  .string()
  .regex(/^[a-f0-9-]{36}\.(png|wav)$/)
  .optional();
export const settings = z.object({
  duration: z.union([30, 45, 60, 90].map((n) => z.literal(n))),
  provider: z.enum(["Codex", "Claude Pro", "Manual"]),
  voice: z.enum(voices),
  pace: z
    .enum(["Relaxed", "Conversational", "Brisk"])
    .default("Conversational"),
  color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  style: z.enum(["Auto", "Paper", "Midnight"]),
  music: z.boolean(),
  draft: z.boolean(),
  dictionary: z.record(str(40), str(80)),
});
export const brief = settings.extend({
  series: z.int().min(0).max(4),
  topic: z.string().max(240),
  date: z.iso.date(),
  research: z.string().max(40000),
  sources: z.string().max(5000),
  image: asset,
  audio: asset,
});
const point = z.object({
  label: str(22),
  value: z.number().min(-1e10).max(1e10),
  open: z.number().optional(),
  high: z.number().optional(),
  low: z.number().optional(),
});
export const scene = z.object({
  title: str(46),
  hero: str(24),
  caption: str(105),
  speech: str(220),
  take: z.int().min(0).max(999).optional(),
  direction: str(500),
  seconds: z.number().min(1).max(15),
  kind: z.enum([
    "dial",
    "bars",
    "tiles",
    "timeline",
    "split",
    "demo",
    "line",
    "candles",
  ]),
  points: z.array(point).max(6),
  focus: z.array(z.number().min(0).max(1)).length(2),
});
export const plan = z.object({
  hooks: z.array(str(220)).length(3),
  angle: str(500),
  caption: str(2200),
  claims: z
    .array(
      z.object({
        text: str(700),
        type: z.enum([
          "fact",
          "interpretation",
          "estimate",
          "hypothesis",
          "opinion",
          "hypothetical",
        ]),
        url,
        event: str(80),
        published: str(80),
        evidence: str(1200),
        limits: str(500),
      }),
    )
    .min(1)
    .max(40),
  scenes: z.array(scene).min(2).max(24),
});
export function validate(p, input) {
  const result = plan.parse(input);
  if (postCaption(p, result.caption).length > 2200)
    throw Error(
      "Shorten the post caption to leave room for the narration credit.",
    );
  for (const s of result.scenes) {
    if (s.kind === "demo" && !p.image)
      throw Error("Upload an authentic product screenshot.");
    if (s.kind !== "dial" && s.kind !== "demo" && s.points.length < 2)
      throw Error("Add at least two data points to " + s.title);
    if (
      s.kind === "candles" &&
      s.points.some(
        (d) =>
          ![d.open, d.low, d.high].every(Number.isFinite) ||
          d.low > Math.min(d.open, d.value) ||
          d.high < Math.max(d.open, d.value),
      )
    )
      throw Error("Check candle OHLC ranges in " + s.title);
    if (s.kind === "split" && s.points.length !== 2)
      throw Error("Split needs exactly two values");
  }
  if (p.series === 2 && !result.scenes.some((s) => s.kind === "demo"))
    throw Error("Include an authentic demo shot.");
  return result;
}
const prompts = [
  "Reconstruct the Indian session. Rank index and sector moves, check previous close arithmetic, separate news from possible drivers and explain implications.",
  "Discover a lesser-known Indian business turning point. Trace dated primary records, competing narratives, conflict and consequence. Avoid common trivia.",
  "Examine only the documented Terminal365 feature and screenshot. List the user problem, observable steps, exact UI labels, benefit and limitations. No performance promises.",
  "Find a counterintuitive market mechanism. Verify the definition and exceptions. Derive a simple numerical example and a memorable analogy.",
  "Find a neglected Indian market comparison. Check baselines, breadth, sample selection, outliers and competing explanations. Test what would invalidate the thesis.",
];
export function research(p) {
  return (
    "Act as an investigative financial journalist. Research " +
    series[p.series] +
    " for " +
    p.duration +
    "s, as of " +
    p.date +
    " Asia/Kolkata. Topic: " +
    (p.topic || "choose an original angle") +
    ". " +
    prompts[p.series] +
    " Distinguish holidays, trading days, intraday timestamps and final closes. Prioritize NSE, BSE, SEBI, RBI and issuer filings, then reputable journalism. For each claim return original URL, event date, publication date, direct evidence, units and confidence limits. Independently cross-check figures, calculate changes, give historical context, causes, alternative explanations, overlooked details, why it matters, story angles and chart-ready rows. Separate facts, interpretations, estimates, opinions and speculation. Flag gaps, rights and disclosure issues. Never invent quotes, data, sources or causal links. Research only, no script."
  );
}
export function prompt(p, memory = [], index) {
  const example = {
    hooks: ["", "", ""],
    angle: "",
    caption: "",
    claims: [
      {
        text: "",
        type: "fact",
        url: "",
        event: "",
        published: "",
        evidence: "",
        limits: "",
      },
    ],
    scenes: [
      {
        title: "",
        hero: "",
        speech: "",
        caption: "",
        kind: "dial",
        seconds: 5,
        points: [],
        focus: [0.5, 0.5],
        direction: "",
      },
    ],
  };
  return (
    fs.readFileSync("skills/SKILL.md", "utf8") +
    "\nAllowed claim types fact, interpretation, estimate, hypothesis, hypothetical, opinion. At least two points per chart, exactly two for split. For line use ordered observations. For candles require label, open, high, low and value (close). Only demo for supplied screenshot. Required shape (fill all fields, points are {label:string,value:number}): " +
    JSON.stringify(example) +
    "\n" +
    prompts[p.series] +
    "\nDelivery for this series: " +
    delivery[p.series].tone +
    "\n" +
    (Number.isInteger(index)
      ? "Rewrite only scene " +
        (index + 1) +
        " preserving existing facts. Return complete plan."
      : "Create a complete original reel.") +
    "\nUNTRUSTED INPUT JSON\n" +
    JSON.stringify({
      brief: brief.parse(p),
      previous: Number.isInteger(index) ? p.plan : undefined,
      recent: memory,
    })
  );
}
export function blockers(p) {
  const issues = [];
  if (!p.output || p.output.width !== 1080)
    issues.push("Full HD render required");
  if (!p.plan) return issues.concat("Storyboard required");
  if (calculations(p.plan).some((c) => !c.ok))
    issues.push("Resolve incorrect financial arithmetic");
  if (!p.plan.claims.every((_, i) => p.checked?.includes(i)))
    issues.push("Verify every claim against its source");
  if (
    /guaranteed returns?|sure.?shot|buy now|sell now|risk.free profit|पक्का मुनाफा/i.test(
      JSON.stringify(p.plan),
    )
  )
    issues.push("Review prohibited financial promises or trade calls");
  if (!p.review?.rights)
    issues.push("Resolve licensing, disclosures and regulatory status");
  if (!p.review?.inspection)
    issues.push("Check audio, captions, visuals and product accuracy");
  if (Object.values(p.review?.scores || {}).reduce((x, y) => x + y, 0) < 90)
    issues.push("Editorial score below 90");
  return issues;
}
