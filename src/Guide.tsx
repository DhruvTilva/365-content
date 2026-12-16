import { useState } from "react";
import {
  ArrowRight,
  TrendingUp,
  History,
  MousePointerClick,
  MessagesSquare,
  Search,
  CircleCheck,
} from "lucide-react";
import { series } from "../series.mjs";
import CastPortrait from "./CastPortrait";
import { suggestedCast } from "../cast.mjs";
import "./guide.css";

const lessons = [
  {
    icon: TrendingUp,
    aim: "Show what changed for businesses today.",
    input:
      "Choose the trading date in IST. Add research notes or a source link. Leave Topic blank for a full wrap, or name a sector.",
    instructions:
      "Cover every important verified update. Explain what changes for people in simple Hinglish. Use a light joke where it helps. Skip routine index levels.",
    setup: ["Midnight", "Narrator", "Auto", "Conversational"],
    roles: [
      "Reports the day’s biggest news",
      "Explains the impact on businesses",
    ],
    why: "Pick Market Reporter for a daily wrap. The host announces each story number. In Scenes, check Start new khabar only when the news changes.",
    hook: "Aaj ki khabar number 1. Fuel mehenga hua. Ab bill kaun bharega?",
    figure: (
      <div className="guide-chain">
        <div>Fuel price ↑</div>
        <ArrowRight />
        <div>Flight costs may rise</div>
        <ArrowRight />
        <div>Can fares cover it?</div>
      </div>
    ),
    caption:
      "“Plane bhale hi hawa mein ho, fuel ka bill toh zameen par hi aata hai! Agar kharcha badha aur kiraya wahi raha, toh airline ka munafa ghat sakta hai.”",
  },
  {
    icon: History,
    aim: "Tell the story behind one turning point.",
    input:
      "Name the event and set the as-of date. Add a dated order or filing and a follow-up source that confirms the outcome.",
    instructions:
      "Open at the turning point. Rewind briefly, then reveal the documented outcome in simple Hinglish. Put dates on screen. Avoid invented dialogue.",
    setup: ["Midnight", "Narrator", "Auto", "Relaxed"],
    roles: ["Follows clues in the documents", "Puts past decisions in context"],
    why: "Use one storyteller. Pause before the reveal and show the document that proves it.",
    hook: "Deal announce hui thi. Phir ruk kaise gayi?",
    figure: (
      <div className="guide-timeline">
        {["Deal announced", "Vote delayed", "Deal withdrawn"].map((v, i) => (
          <div key={v}>
            <b>Day {[1, 12, 30][i]}</b>
            {v}
          </div>
        ))}
      </div>
    ),
    caption:
      "Match each date to a document. A delay alone doesn’t explain why the deal fell through.",
  },
  {
    icon: MousePointerClick,
    aim: "Teach one task with real product screens.",
    input:
      "Enter the feature name. Attach PNG or JPG screenshots in click order, from the starting screen to the result. Hide private details first.",
    instructions:
      "Say this is our Terminal365 feature. Use the exact labels in my screenshots. Explain one action per screen and finish on the result.",
    setup: ["Paper", "Narrator", "Auto", "Relaxed"],
    roles: ["Walks through each step", "Asks a first-time user’s question"],
    why: "Let the assistant speak over the screenshots. Switch to Dialogue if a beginner’s question helps.",
    hook: "Do stocks ko side by side kaise dekhein?",
    figure: (
      <div className="guide-chain guide-screens">
        {["Open tool", "Pick A + B", "Compare"].map((s, i) => (
          <div key={s}>
            <b>0{i + 1}</b>
            {s}
          </div>
        ))}
      </div>
    ),
    caption:
      "Example screenshot order. Use your actual screens and check that each spoken step matches the image.",
  },
  {
    icon: MessagesSquare,
    aim: "Solve one question with a worked example.",
    input:
      "Write the question in Topic. Add the rule, a reliable source and a small example with units that viewers can check mentally.",
    instructions:
      "Let the guest ask a beginner’s question and the host answer in friendly Hinglish. Show the maths before the punchline. Label sample numbers as illustrative.",
    setup: ["Auto", "Dialogue", "Auto", "Conversational"],
    roles: ["Explains the maths", "Asks what viewers are thinking"],
    why: "Use Dialogue for a question and answer. For a playful debate, pick Bull Bhai as host and Bear Bhai as support.",
    hook: "Share price aadha hua. Paisa bhi aadha?",
    figure: (
      <div className="guide-split">
        <div>
          10 × ₹100 <ArrowRight /> 20 × ₹50
        </div>
        <strong>₹1,000 on both sides</strong>
      </div>
    ),
    caption:
      "A 2-for-1 split doubles the share count. The split itself leaves the total value unchanged.",
  },
  {
    icon: Search,
    aim: "Find a detail the headline missed.",
    input:
      "Add research notes or a source link. Include the filing page, both periods and matching units. Look for a footnote that could explain the gap.",
    instructions:
      "Contrast the headline with one overlooked figure. Show both periods on the same scale. Explain why the difference matters and give one alternative explanation.",
    setup: ["Paper", "Narrator", "Auto", "Conversational"],
    roles: ["Compares the figures", "Finds clues in the footnotes"],
    why: "Use one voice for both figures. Keep the chart visible while the speaker explains the gap.",
    hook: "Profit badha, par cash flow kyun gira?",
    figure: (
      <div className="guide-bars">
        {[
          ["Profit", 40, 60],
          ["Operating cash flow", 50, 30],
        ].map(([label, a, b]) => (
          <div key={label}>
            <b>{label}</b>
            {[a, b].map((v, i) => (
              <div key={v}>
                {i ? "Q2" : "Q1"}
                <i style={{ width: Number(v) + "%" }} />₹{v} cr
              </div>
            ))}
          </div>
        ))}
      </div>
    ),
    caption:
      "Check receivables and payment timing before suggesting a cause. Use comparable quarters.",
  },
];

export default function Guide({
  create,
}: {
  create: (series: number, options: object) => void;
}) {
  const [selected, select] = useState(0);
  const lesson = lessons[selected];
  const [style, format, characters, pace] = lesson.setup;
  const castVoices = true;
  const pair = suggestedCast({ series: selected });
  return (
    <div className="guide">
      <div className="title">
        <div>
          <small>Creator guide</small>
          <h1>Create a Reel</h1>
        </div>
      </div>
      <ol className="guide-steps">
        {[
          ["Choose a series", "Pick one that fits your topic."],
          ["Add details", "Add notes, links or screenshots."],
          ["Generate Reel", "Check your settings and click Generate Reel."],
          ["Review & post", "Watch, approve and post on Instagram."],
        ].map(([title, text], i) => (
          <li key={title}>
            <span>0{i + 1}</span>
            <div>
              <b>{title}</b>
              {text}
            </div>
          </li>
        ))}
      </ol>
      <h2>Choose a content series</h2>
      <div className="guide-series" role="group" aria-label="Content series">
        {lessons.map(({ icon: Icon }, i) => (
          <button
            key={series[i]}
            aria-pressed={selected === i}
            onClick={() => select(i)}
          >
            <Icon />
            {series[i]}
          </button>
        ))}
      </div>
      <section className="guide-lesson">
        <div>
          <h2>{lesson.aim}</h2>
          <p>{lesson.input}</p>
          <b>Suggested cast</b>
          <div className="guide-pair">
            {pair.map((name, i) => (
              <div key={name}>
                <CastPortrait name={name} />
                <div>
                  <b>{name}</b>
                  {lesson.roles[i]}
                </div>
              </div>
            ))}
          </div>
          <p>{lesson.why}</p>
          <b>Reel instructions</b>
          <p>{lesson.instructions}</p>
          <dl>
            {[
              "Visual style",
              "Story format",
              "Primary host",
              "Speaking pace",
              "Character voices",
              "Supporting characters",
            ].map((label, i) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {[...lesson.setup, castVoices ? "On" : "Off", "Auto"][i]}
                </dd>
              </div>
            ))}
          </dl>
          <button
            className="primary"
            onClick={() =>
              create(selected, {
                style,
                format,
                characters,
                supporting: "Auto",
                pace,
                castVoices,
                instructions: lesson.instructions,
              })
            }
          >
            Use settings & instructions <ArrowRight />
          </button>
        </div>
        <figure>
          <small>Illustrative example · {series[selected]}</small>
          <h3>{lesson.hook}</h3>
          {lesson.figure}
          <figcaption>{lesson.caption}</figcaption>
        </figure>
      </section>
      <h2>How Studio picks a voice</h2>
      <div className="guide-voices">
        <div>
          <b>Auto follows your topic</b>
          <p>
            Leave both roles on Auto, or pick Market Reporter as Primary host.
            With supporting characters on Auto, Rupee Man can join for
            inflation. Select names to limit guests to your list.
          </p>
        </div>
        <div>
          <b>Narrator or Dialogue?</b>
          <p>
            Narrator lets the host lead. Dialogue gives guests a turn. Both can
            use character voices. Turn off Use character voices to choose a
            regular narrator.
          </p>
        </div>
        <div>
          <b>When should a face appear?</b>
          <p>
            Set support to Off for a solo host. Set the host to Off for a
            character-free story. The Bull sign-off stays. The same voice can
            continue over charts and screenshots. In Scenes, choose Hide to
            clear the shot.
          </p>
        </div>
      </div>
      <details className="guide-topics">
        <summary>Which character fits my topic?</summary>
        <p>
          These are starting points for Auto. Terminal365 Hacks keeps the
          product team for walkthroughs.
        </p>
        <div>
          {[
            "Inflation or currency",
            "FII flows or a block deal",
            "Competition or a price war",
            "Earnings or quarterly results",
            "FOMO or overtrading",
          ].map((topic) => {
            const [host] = suggestedCast({ series: 0, topic });
            return (
              <div key={topic}>
                <CastPortrait name={host} />
                <div>
                  <b>{host}</b>
                  {topic}
                </div>
              </div>
            );
          })}
        </div>
      </details>
      <h2>Before you approve</h2>
      <div className="guide-checks">
        {[
          "In Evidence, verify dates, figures and claims against the original sources.",
          "In Scenes, listen for mispronounced names. Use Another take or edit the line, then Render edits.",
          "Watch at phone size with sound. Check captions, timing, rights and disclosures. Use 1080p for final review.",
        ].map((text) => (
          <div key={text}>
            <CircleCheck />
            {text}
          </div>
        ))}
      </div>
    </div>
  );
}
