import { pilots } from "../pilots.mjs";
import { defaults, series } from "../series.mjs";
import { render } from "../render.mjs";
import fs from "node:fs";
const lines = [
  [
    "एक बात बताओ, शेयर का भाव आधा हो गया। तो क्या तुम्हारे पैसे भी आधे हो गए?",
    "Share ka bhaav aadha. Toh paise bhi aadhe?",
    "Paise bhi aadhe?",
    "1 : 2",
  ],
  [
    "मान लो तुम्हारे पास दस शेयर्स हैं। और हर शेयर की कीमत है सौ रुपये।",
    "Maan lo, 10 shares hain, 100 rupaye ke.",
  ],
  ["तो टोटल कितने हुए? पूरे एक हज़ार रुपये।", "Total kitna hua? Poore 1,000 rupaye."],
  [
    "अब हुआ स्टॉक स्प्लिट। हर एक शेयर की जगह तुम्हें दो शेयर मिल गए।",
    "Stock split hua. Har share ki jagah do shares mile.",
  ],
  [
    "अब बीस शेयर हैं, पचास रुपये के। ज़रा हिसाब लगाओ।",
    "Ab 20 shares, 50 rupaye ke. Hisaab lagao.",
  ],
  [
    "वही एक हज़ार! तो बदला क्या? बस शेयरों की गिनती और उनका भाव।",
    "Wahi 1,000! Badli sirf ginti aur keemat.",
  ],
  [
    "हाँ, इसके बाद मार्केट में भाव ऊपर नीचे हो सकता है। वो अलग बात है।",
    "Baad mein market price badal sakta hai. Woh alag baat hai.",
    "Aur uske baad?",
    "MARKET PRICE",
  ],
];
for (const voice of process.argv.slice(2)) {
  const pilot = structuredClone(pilots[2]);
  const p = {
    ...defaults,
    ...pilot,
    id: "narrator-" + voice,
    topic: "Stock split · " + voice,
    voice,
    duration: 30,
    label: series[3],
  };
  const shots = p.plan.scenes;
  shots.push({ ...shots[0] });
  lines.forEach(([speech, caption, title, hero], i) => {
    Object.assign(shots[i], { speech, caption });
    if (title) Object.assign(shots[i], { title, hero });
  });
  shots[0].hero = "2 : 1";
  shots[6].direction =
    "Ease out on the distinction between a split and later price moves.";
  p.output = await render(
    p,
    (s, n, t) => {
      if (n === 0 || n === t) console.log(s, n, t);
    },
    new AbortController().signal,
  );
  const folder = "samples/Voice comparison/" + voice;
  fs.mkdirSync(folder, { recursive: true });
  for (let file of [p.output.file, p.output.cover, p.output.subs])
    fs.copyFileSync(
      "data/" + p.id + "/" + file,
      folder + "/Terminal365." + file.split(".").pop(),
    );
  fs.writeFileSync("data/" + p.id + ".json", JSON.stringify(p));
  console.log(voice, p.output);
}
