import { useState } from "react";
import {
  ArrowRight,
  TrendingUp,
  BookOpen,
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
      "Choose the trading date in IST. Add research notes. Leave Topic blank for a full wrap, or name a sector.",
    instructions:
      "Cover every important verified update. Explain what changes for people in simple Hinglish. Use a light joke where it helps. Skip routine index levels.",
    setup: ["Midnight", "Narrator", "Auto", "Conversational"],
    roles: [
      "Reports the day’s biggest news",
      "Explains the impact on businesses",
    ],
    why: "Auto uses Market Reporter for a daily wrap. The host announces each story number. In Scenes, check Start new khabar only when the news changes.",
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
    icon: BookOpen,
    aim: "Turn a money mistake into a story.",
    input:
      "Try “First salary, first trade” in Topic. One continuous video follows the story at its natural pace.",
    instructions:
      "Open inside the action. Follow the money through real places, show the cost of a choice and return to the opening detail. Give each person a consistent voice. Label invented scenes as a dramatization. After the payoff, explain the choice, why it felt tempting and what the viewer can check next time. Close with a line that brings back the opening image.",
    setup: ["Midnight", "Auto", "Auto", "Conversational"],
    roles: ["Faces a tempting shortcut", "Asks one honest question"],
    why: "Auto uses illustrations. In Scenes, choose a setting and a voice for each speaker. Choose Narrator for one voice throughout.",
    hook: "Kal rent dena hai. Riya ke paise abhi bhi shares mein hain.",
    figure: (
      <div className="guide-timeline">
        {["First salary", "Rent comes due", "A new habit"].map((v, i) => (
          <div key={v}>
            <b>Beat {i + 1}</b>
            {v}
          </div>
        ))}
      </div>
    ),
    caption:
      "Dramatization · Riya ki kahani se humein kya seekh mili? Usne rent ke paise shares mein laga diye. Socha, thoda profit kama ke nikaal loongi. Pehle poochhiye, agar bhaav gira toh rent kaise bharunga? Makaan maalik ko tareekh di thi. Bazaar ne koi tareekh nahi di thi.",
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
    hook: "Chaliye, aaj Terminal365 mein do stocks compare karna seekhte hain.",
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
      "Ab dono stocks ek hi screen par hain. Farq dekhne ke liye baar-baar tab nahi badalna padega.",
  },
  {
    icon: MessagesSquare,
    aim: "Solve one question with a worked example.",
    input:
      "Write the question in Topic. Add the rule, a reliable source and a small example with units that viewers can check mentally.",
    instructions:
      "Start with a surprising question. Give the guest a believable wrong guess, uncover the missing clue and let them solve it. Mark sample numbers as illustrative. Finish with a playful callback.",
    setup: ["Auto", "Dialogue", "Auto", "Conversational"],
    roles: ["Explains the maths", "Asks what viewers are thinking"],
    why: "Use Dialogue for a playful debate or Narrator to let the viewer solve it. Choose clue under Motion and Reveal under Line delivery to uncover the answer.",
    hook: "Kal ek share tha, aaj do hain. Toh mera paisa bhi double?",
    figure: (
      <div className="guide-split">
        <div>
          10 × ₹100 <ArrowRight /> 20 × ₹50
        </div>
        <strong>₹1,000 on both sides</strong>
      </div>
    ),
    caption:
      "Toh shares double hue, lekin sirf split se aapke paison ki kul keemat nahi badli.",
  },
  {
    icon: Search,
    aim: "Find a detail the headline missed.",
    input:
      "Add research notes. Include the filing page, both periods and matching units. Look for a footnote that could explain the gap.",
    instructions:
      "Contrast the headline with one overlooked figure. Show both periods on the same scale. Explain why the difference matters and give one alternative explanation.",
    setup: ["Paper", "Narrator", "Auto", "Conversational"],
    roles: ["Finds clues in the footnotes", "Compares the figures"],
    why: "Auto chooses Market Detective for clues or The Analyst for earnings. Use one voice for both figures. Keep the chart visible while the speaker explains the gap.",
    hook: "Chaliye, aaj dekhte hain ki profit badhne ke baad bhi cash flow kyun gira.",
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
      "Toh profit badhne ka matlab yeh nahi ki utna cash bhi aa gaya. Isliye cash flow bhi dekhiye.",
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
  const pair =
    selected === 1
      ? ["Story lead", "Supporting voice"]
      : suggestedCast({ series: selected });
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
          ["Add details", "Add notes or screenshots."],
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
              selected === 1 ? "Story voices" : "Character voices",
              ...(selected === 1 ? [] : ["Supporting characters"]),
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
            presenter-free story. Only Market Wrap includes the Bull sign-off.
            All videos end with the Terminal365 logo. The same voice can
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
            const [host] = suggestedCast({ series: 3, topic });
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
