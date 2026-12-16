import fs from "node:fs";
import { defaults, series } from "../series.mjs";
import { pilots } from "../pilots.mjs";
import { validate } from "../creative.mjs";
import { execFileSync } from "node:child_process";
import { render, ff } from "../render.mjs";

const project = {
  ...defaults,
  ...structuredClone(pilots[2]),
  id: "dialogue-demo",
  label: series[3],
  topic: "Bull & Bear · Stock split",
  voice: "Male",
  format: "Dialogue",
  characters: "Bull & Bear",
  castVoices: true,
  style: "Midnight",
  duration: 30,
  draft: process.argv.includes("--draft"),
};
const lines = [
  [
    "Guest",
    "अरे, कल तो ये शेयर सौ रुपये का था। आज पचास?",
    "Kal 100 rupaye ka tha. Aaj 50?",
    "Aadha paisa gaya?",
    "₹100 → ₹50",
  ],
  [
    "Host",
    "रुको, पहले ये बताओ। कल तुम्हारे पास कितने शेयर थे?",
    "Ruko. Kal kitne shares the?",
    "Ek baar gino",
    "Kal kitne?",
  ],
  [
    "Guest",
    "दस थे। सौ रुपये के दस शेयर, यानी पूरे हज़ार रुपये।",
    "10 shares, 100 rupaye ke. Total 1,000.",
    "Kal ka hisaab",
    "10 × ₹100",
  ],
  [
    "Host",
    "अब मान लो, एक शेयर दो में बँट गया। इसे कहते हैं स्टॉक स्प्लिट।",
    "Ek ke badle do shares. Stock split.",
    "Stock split",
    "₹100 → ₹50 + ₹50",
  ],
  [
    "Guest",
    "अच्छा, तो अब मेरे पास बीस शेयर हैं?",
    "Achha, ab 20 shares hain?",
    "Shares kitne?",
    "Shares",
  ],
  [
    "Host",
    "हाँ। बीस को पचास से गुणा करो। कितने हुए?",
    "20 ko 50 se guna karo. Kitne hue?",
    "Ab ka hisaab",
    "20 × ₹50",
  ],
  [
    "Guest",
    "अरे, वही हज़ार रुपये! तो पार्टी कैंसल?",
    "Wahi 1,000 rupaye! Toh party cancel?",
    "Total wahi hai",
    "₹1,000",
  ],
  [
    "Host",
    "समोसा एक ही है, बस टुकड़े दो हो गए!",
    "Ek hi samosa, bas tukde do!",
    "Party cancel?",
    "1 → 2",
  ],
  [
    "Host",
    "यानी शेयर बढ़े, कुल कीमत वही रही। बाद में भाव बदल सकता है।",
    "Shares badhe, total wahi raha. Baad mein bhaav badal sakta hai.",
    "Aur uske baad?",
    "Market price",
  ],
];
const shots = project.plan.scenes;
project.plan.scenes = lines.map(
  ([speaker, speech, caption, title, hero], i) => ({
    ...(shots[i] ?? shots[0]),
    speaker,
    reading: i === 7 ? "Aside" : i === 6 ? "Reveal" : "Auto",
    speech,
    caption,
    title,
    hero,
    direction: "Reveal " + hero + " with the spoken example.",
  }),
);
project.plan = validate(project, project.plan);
project.output = await render(
  project,
  (step, n) => {
    if (!n) console.log(step);
  },
  new AbortController().signal,
);
const folder = "samples/Dialogue";
fs.mkdirSync(folder, { recursive: true });
for (const k of ["file", "cover", "subs"]) {
  const name = project.output[k];
  fs.copyFileSync(
    "data/" + project.id + "/" + name,
    folder +
      "/Stock-split" +
      (project.draft ? "-draft" : "") +
      "." +
      name.split(".").pop(),
  );
}
console.log(project.output);

if (!project.draft) {
  execFileSync(ff, [
    "-loglevel",
    "error",
    "-y",
    "-i",
    folder + "/Stock-split.mp4",
    "-vn",
    "-ac",
    "1",
    "-ar",
    "24000",
    "-t",
    String(project.output.logoStart),
    "-metadata",
    "comment=Narration is AI-generated.",
    folder + "/Stock-split.wav",
  ]);
  fs.writeFileSync(folder + "/project.json", JSON.stringify(project, null, 2));
}
