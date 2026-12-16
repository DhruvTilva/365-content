import fs from "node:fs";
import { defaults } from "../series.mjs";
import { roster } from "../cast.mjs";
import { record } from "../voice.mjs";

// Fictional order announcement. Each presenter gets one uninterrupted turn.
const lines = [
  [
    "₹100 crore!",
    "मान लो, एक कंपनी को सौ करोड़ का ऑर्डर मिला!",
    "Maan lo, ek company ko ₹100 crore ka order mila!",
    "Reveal",
  ],
  [
    "Profit kitna?",
    "बढ़िया। पर खर्चा कौन गिनेगा, भाई?",
    "Badhiya. Par kharcha kaun ginega, bhai?",
    "Question",
  ],
  [
    "Ek sawaal",
    "तो क्या पूरे सौ करोड़ कंपनी की जेब में आएँगे?",
    "Toh kya poore ₹100 crore company ki jeb mein aayenge?",
    "Question",
  ],
  [
    "Pehla clue",
    "ज़रा खबर की आख़िरी लाइन पढ़ो।",
    "Zara khabar ki aakhri line padho.",
    "Explain",
  ],
  [
    "Dada ki dukaan",
    "बेटा, मिठाई बेची है। दूध भी तो ख़रीदा है!",
    "Beta, mithai bechi hai. Doodh bhi toh khareeda hai!",
    "Aside",
  ],
  [
    "Oops!",
    "और मैंने तो पार्टी भी प्लान कर ली थी!",
    "Aur maine toh party bhi plan kar li thi!",
    "Aside",
  ],
  [
    "Order ki value",
    "सौ करोड़ ऑर्डर की कीमत है। मुनाफ़ा अलग है।",
    "₹100 crore order ki keemat hai. Profit alag hai.",
    "Explain",
  ],
  [
    "Size matters",
    "मेरे लिए बड़ा सवाल है, कंपनी के लिए ये ऑर्डर कितना बड़ा है?",
    "Mere liye bada sawaal hai, company ke liye ye order kitna bada hai?",
    "Question",
  ],
  [
    "Sirf headline?",
    "मैंने तो बस सौ करोड़ वाली लाइन आगे भेजी थी।",
    "Maine toh bas ₹100 crore waali line aage bheji thi.",
    "Aside",
  ],
  [
    "Do saal",
    "पूरी खबर सुनिए। काम दो साल में पूरा होगा।",
    "Poori khabar suniye. Kaam do saal mein poora hoga.",
    "Reveal",
  ],
  [
    "Source check",
    "कंपनी की फाइलिंग खोलो। डिलीवरी की तारीख़ देखो।",
    "Company ki filing kholo. Delivery ki tareekh dekho.",
    "Explain",
  ],
  [
    "Chhota example",
    "मान लो, इसी काम पर नब्बे करोड़ खर्च हुए।",
    "Maan lo, isi kaam par ₹90 crore kharch hue.",
    "Numbers",
  ],
  [
    "₹100 − ₹90",
    "तो इस हिसाब से बचे कितने? दस करोड़!",
    "Toh is hisaab se bache kitne? ₹10 crore!",
    "Reveal",
  ],
  [
    "Ek aur twist",
    "लेकिन अगर कच्चा माल महँगा हो गया तो?",
    "Lekin agar kachcha maal mehenga ho gaya toh?",
    "Question",
  ],
  [
    "Mera hisaab",
    "फिर मेरा मुनाफ़ा घट सकता है। अब समझे, खर्चा क्यों पूछा था?",
    "Phir mera profit ghat sakta hai. Ab samjhe, kharcha kyun poochha tha?",
    "Explain",
  ],
];
const scenes = lines.map(([title, speech, caption, reading], i) => ({
  speech,
  caption,
  title,
  reading,
  badge: String(i + 1).padStart(2, "0") + " / " + lines.length,
  hero: roster[i].name,
  character: roster[i].name,
  intent: i === 13 ? "Concern" : "Auto",
  kind: "dial",
  points: [],
  speaker: i % 2 ? "Host" : "Guest",
  seconds: 1,
}));
const p = {
  ...defaults,
  series: 3,
  format: "Narrator",
  castVoices: true,
  style: "Midnight",
  draft: !process.argv.includes("--full"),
  id: "cast-auditions",
  plan: { scenes },
};
const signal = new AbortController().signal;
if (process.argv.includes("--audio")) {
  const files = await record(p, scenes, signal);
  fs.writeFileSync("data/cast-takes.json", JSON.stringify(files));
} else {
  const { render } = await import("../render.mjs");
  const output = await render(
    p,
    (step, n) => {
      if (n === 0) console.log(step);
    },
    signal,
  );
  fs.mkdirSync("samples/Cast", { recursive: true });
  fs.copyFileSync(
    "data/" + p.id + "/" + output.file,
    "samples/Cast/Meet-the-cast.mp4",
  );
  console.log(
    JSON.stringify({ ...output, names: scenes.map((s) => s.character) }),
  );
}
