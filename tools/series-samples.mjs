import fs from "node:fs";
import { postCaption } from "../series.mjs";
import { validate } from "../creative.mjs";
import { record } from "../voice.mjs";
import { render, inspect } from "../render.mjs";

const takes = [
  [
    "चुनाव के नतीजों वाला दिन याद है? नतीजे आ रहे थे और बाज़ार गिरता जा रहा था।",
    "उस एक दिन में निफ़्टी कितना गिरा, पता है? करीब छह परसेंट।",
    "अब सेंसेक्स को देखो। वो भी लगभग उतना ही गिरा था।",
    "बाज़ार बंद हुआ तो निफ़्टी इक्कीस हज़ार नौ सौ से भी नीचे था।",
    "उस वक़्त बहुमत उम्मीद से कमज़ोर रहने के संकेत मिल रहे थे।",
    "पर बीच में थोड़ी रिकवरी भी हुई थी। बस क्लोज़ देखोगे, तो ये बात छूट जाएगी।",
  ],
  [
    "आज स्क्रीन पर शेयर खरीदना कितना आसान लगता है, है ना?",
    "चलो, थोड़ा पीछे चलते हैं। ये बात है एन एस ई के शुरुआती दिनों की।",
    "उन्नीस सौ चौरानवे से पचानवे वाले साल में वहाँ इलेक्ट्रॉनिक ट्रेडिंग शुरू हुई।",
    "जिस सिस्टम पर ये सब हो रहा था, उसका नाम था नीट।",
    "अब इसमें एक बात है, जो अक्सर छूट जाती है। ये सिर्फ़ शेयरों के लिए नहीं था।",
    "इक्विटी के साथ होलसेल डेट की ट्रेडिंग भी स्क्रीन पर हो रही थी।",
  ],
  [
    "निफ़्टी हरा है। पर क्या ज़्यादातर शेयर भी ऊपर गए हैं?",
    "चलो, साथ में देखते हैं। टर्मिनल थ्री सिक्स्टी फ़ाइव का डैशबोर्ड खोलो।",
    "दाईं तरफ़ मार्केट ओवरव्यू दिखा? उसी में थोड़ा नीचे देखो।",
    "ये रहा मार्केट ब्रेड्थ। यहाँ दिखता है कितने शेयर ऊपर गए, कितने नीचे।",
    "अब दोनों को साथ देखो। इंडेक्स बढ़ा, पर उस बढ़त में कितने शेयर शामिल थे?",
    "अगली बार निफ़्टी हरा दिखे, तो एक नज़र यहाँ भी डाल लेना।",
  ],
  [
    "मान लो, सुबह उठे और देखा कि तुम्हारे शेयर का भाव आधा हो गया।",
    "कल तुम्हारे पास दस शेयर थे। हर शेयर सौ रुपये का था।",
    "यानी कुल मिलाकर तुम्हारे पास थे एक हज़ार रुपये।",
    "अब एक स्टॉक स्प्लिट हुआ। हर शेयर की जगह दो शेयर मिल गए।",
    "गिन कर देखो। बीस शेयर हैं, और एक की कीमत पचास रुपये।",
    "तो हुए कितने? वही एक हज़ार रुपये।",
    "बाद में बाज़ार में भाव ऊपर नीचे हो सकता है। वो अलग बात है।",
  ],
  [
    "चुनाव के नतीजों वाले दिन ज़्यादा कौन गिरा था, सेंसेक्स या निफ़्टी?",
    "सेंसेक्स करीब चवालीस सौ पॉइंट गिरा था। निफ़्टी करीब चौदह सौ।",
    "सुनकर लगता है सेंसेक्स, है ना? पर दोनों की शुरुआत अलग लेवल से हुई थी।",
    "अब दोनों की गिरावट को उनके पिछले क्लोज़ से डिवाइड करके देखो।",
    "परसेंट में देखोगे, तो निफ़्टी की गिरावट थोड़ी ज़्यादा थी।",
    "तो अगली बार दो इंडेक्स की तुलना करो, तो परसेंट भी देख लेना।",
  ],
];
const captions = [
  [
    "Nateeje aa rahe the. Bazaar gir raha tha.",
    "Nifty ek din mein kareeb 6% gira.",
  ],
  [
    "Screen par shares khareedna kitna aasaan lagta hai.",
    "Chalo, NSE ke shuruaati dinon mein chalte hain.",
    null,
    "Is system ka naam tha NEAT.",
  ],
  [
    null,
    "Saath mein Terminal365 ka dashboard kholo.",
    "Right par Market overview mein neeche dekho.",
    "Market breadth mein dekho kitne upar, kitne neeche.",
  ],
  [
    "Socho, subah dekha ki share ka bhaav aadha ho gaya.",
    "Kal 10 shares the, har ek 100 rupaye ka.",
    "Yaani kul 1,000 rupaye.",
    null,
    "Ab 20 shares hain, har ek 50 rupaye ka.",
    "Total kitna hua? Wahi 1,000 rupaye.",
  ],
  ["Nateejon ke din Sensex zyada gira ya Nifty?"],
];
for (const i of [3, 2, 0, 1, 4]) {
  if (
    process.argv[2] &&
    process.argv[2] !== "--speech" &&
    !process.argv.slice(2).includes(String(i))
  )
    continue;
  const p = JSON.parse(fs.readFileSync("data/brand-" + i + ".json"));
  p.voice = ["Male", "Female", "Female", "Male", "Female"][i];
  p.id = "studio-" + i;
  p.topic = p.topic.split(" · ")[0] + " · " + p.voice;
  const shots = p.plan.scenes;
  shots[0].hero = ["-5.93%", "Screen", "Sab green?", "2 : 1", "Points?"][i];
  if (i === 0) shots[0].title = "Result day ka jhatka";
  if (i === 1) shots[0].title = "Trading kaise badli?";
  if (i === 2) {
    shots[2].hero = "Market overview";
    shots[3].hero = "Market breadth";
  }
  if (i === 3) {
    shots[0].title = "Paisa bhi aadha?";
    Object.assign(shots[1], {
      kind: "split",
      hero: "10 × ₹100",
      points: [
        { label: "Shares", value: 10 },
        { label: "Price (₹)", value: 100 },
      ],
    });
    shots[2].hero = "₹1,000";
    shots[5].hero = "₹1,000";
    shots[3].points[0].label = "Share 1 (₹)";
    shots[3].points[1].label = "Share 2 (₹)";
  }
  if ([0, 4].includes(i))
    p.plan.caption = "Historical session · 4 June 2024. " + p.plan.caption;
  shots.forEach((s, j) => {
    s.speech = takes[i][j];
    s.caption = captions[i][j] || s.caption;
  });
  p.plan = validate(p, p.plan);
  const signal = new AbortController().signal;
  if (process.argv.includes("--speech")) {
    const lines = await record(p, shots, signal, (label, x) =>
      console.log(i, label, x),
    );
    console.log(
      i,
      lines.map((a) => Number(inspect(a.file).format.duration).toFixed(1)),
    );
    continue;
  }
  p.output = await render(
    p,
    (label, x) => {
      if (!x) console.log(i, label);
    },
    signal,
  );
  const dir = "samples/Series/" + p.label + "/";
  fs.mkdirSync(dir, { recursive: true });
  for (const f of [p.output.file, p.output.subs, p.output.cover])
    fs.copyFileSync(
      "data/" + p.id + "/" + f,
      dir + "Terminal365." + f.split(".").pop(),
    );
  fs.writeFileSync(dir + "Caption.txt", postCaption(p, p.plan.caption));
  fs.writeFileSync("data/" + p.id + ".json", JSON.stringify(p));
  console.log("Complete", i, p.output.duration);
}
