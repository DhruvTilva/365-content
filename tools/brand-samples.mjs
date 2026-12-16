import fs from "node:fs";
import { render } from "../render.mjs";
import { series, defaults } from "../series.mjs";
import { validate } from "../creative.mjs";

function dashboard() {
  const label = series[2];
  const evidence =
    "Terminal365 homepage, Inside the terminal → Dashboard. Index levels, Nifty 500 breadth, sector moves and a ranked news feed are shown together. Captured with permission from localhost:3000. Screenshot is illustrative, not current prices.";
  const rows = [
    [
      "Index green hai…",
      "Sab green?",
      "निफ़्टी हरा दिख रहा है। तो क्या ज़्यादातर शेयर भी ऊपर गए होंगे?",
      "Nifty green hai. Kya zyada shares bhi upar hain?",
      "dial",
    ],
    [
      "Ek baar ye dekho",
      "Demo · Dashboard",
      "टर्मिनल थ्री सिक्स्टी फ़ाइव का डैशबोर्ड खोलो। दाईं तरफ़ मार्केट ओवरव्यू है।",
      "Terminal365 dashboard kholo. Right par Market overview hai.",
      "demo",
      [0.88, 0.25],
    ],
    [
      "Thoda neeche dekho",
      "Demo · Market breadth",
      "अब थोड़ा नीचे देखो। यहाँ एक छोटा सा सेक्शन है, मार्केट ब्रेड्थ।",
      "Thoda neeche dekho. Yahan hai Market breadth.",
      "demo",
      [0.89, 0.64],
    ],
    [
      "Kitne upar, kitne neeche?",
      "Demo · Advances",
      "यहाँ दिखता है कितने शेयर ऊपर गए, और कितने नीचे आए।",
      "Yahan dikhta hai kitne shares upar gaye aur kitne neeche.",
      "demo",
      [0.89, 0.8],
    ],
    [
      "Dono kya batate hain?",
      "Index vs breadth",
      "इंडेक्स की चाल एक बात है। कितने शेयर उस चाल में शामिल थे, ये दूसरा सवाल है।",
      "Index ki chaal alag hai. Kitne shares saath chale?",
      "dial",
    ],
    [
      "Agli baar",
      "Breadth",
      "तो अगली बार इंडेक्स का रंग देखो, तो साथ में मार्केट ब्रेड्थ भी देख लेना।",
      "Agli baar index ke saath market breadth bhi dekhna.",
      "dial",
    ],
  ];
  return {
    ...defaults,
    id: "brand-2",
    series: 2,
    label,
    topic: "Market breadth · Dashboard tour",
    date: "2026-12-16",
    duration: 30,
    style: "Midnight",
    voice: "F5",
    image: "c70ea98c-c740-4754-a684-3b54f147ec73.png",
    research: evidence,
    sources: "https://terminal365.in/",
    plan: {
      hooks: [
        "Index green hai. Sab green?",
        "Kitne shares saath chale?",
        "Index ke neeche kya hai?",
      ],
      angle: "Find market breadth alongside the index on our dashboard.",
      claims: [
        {
          text: "The Terminal365 dashboard displays market breadth alongside market overview.",
          url: "https://terminal365.in/",
          event: "2026-12-16",
          published: "Local preview, 16 December 2026",
          type: "fact",
          evidence,
          limits: "Check deployed UI and data display rights before release.",
        },
      ],
      caption:
        "Our Terminal365 dashboard tour. Index ke saath market breadth bhi dekho. Save this for later. Demo screen, not live prices. #Terminal365 #MarketBreadth",
      scenes: rows.map(([title, hero, speech, caption, kind, focus]) => ({
        title,
        hero,
        speech,
        caption,
        kind,
        focus: focus || [0.5, 0.5],
        seconds: 5,
        points: [],
        direction:
          "Use the approved dashboard capture to explain market breadth. Displayed data is illustrative.",
      })),
    },
  };
}
for (const n of process.argv.slice(2).map(Number)) {
  const p =
    n === 2
      ? dashboard()
      : JSON.parse(
          fs.readFileSync(
            "data/" + (n === 3 ? "narrator-inaya" : "read-" + n) + ".json",
          ),
        );
  p.id = "brand-" + n;
  p.topic = p.topic.split(" · ")[0] + " · Terminal365";
  p.color = defaults.color;
  p.style = ["Midnight", "Paper", "Midnight", "Auto", "Midnight"][n];
  try {
    p.plan = validate(p, p.plan);
    p.output = await render(
      p,
      (s, x) => {
        if (!x) console.log(n, s);
      },
      new AbortController().signal,
    );
    const dir = "samples/Terminal365/" + p.label;
    fs.mkdirSync(dir, { recursive: true });
    for (let f of [p.output.file, p.output.subs, p.output.cover])
      fs.copyFileSync(
        "data/" + p.id + "/" + f,
        dir + "/Terminal365." + f.split(".").pop(),
      );
    fs.writeFileSync(dir + "/storyboard.json", JSON.stringify(p, null, 2));
    fs.writeFileSync("data/" + p.id + ".json", JSON.stringify(p));
    console.log("Complete", n, p.output.duration);
  } catch (e) {
    console.error(n, e);
    process.exitCode = 1;
  }
}
