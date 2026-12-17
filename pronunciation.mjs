const terms = {
  निफ्टी: "निफ़्टी",
  Portfolio: "पोर्टफ़ोलियो",
  Investment: "इन्वेस्टमेंट",
  Investing: "इन्वेस्टिंग",
  "long-term": "लॉन्ग टर्म",
  Equity: "इक्विटी",
  Dividend: "डिविडेंड",
  Revenue: "रेवेन्यू",
  "Cash flow": "कैश फ़्लो",
  Profit: "प्रॉफ़िट",
  EMI: "ई एम आई",
  CAGR: "सी ए जी आर",
  "mutual fund": "म्यूचुअल फ़ंड",
  Terminal365: "टर्मिनल थ्री सिक्स्टी फ़ाइव",
  Nifty: "निफ़्टी",
  Sensex: "सेंसेक्स",
  NSE: "एन एस ई",
  SEBI: "सेबी",
  IPO: "आई पी ओ",
  RBI: "आर बी आई",
  BSE: "बी एस ई",
  ETF: "ई टी एफ",
  SIP: "एस आई पी",
  GST: "जी एस टी",
  FII: "एफ आई आई",
  DII: "डी आई आई",
  GDP: "जी डी पी",
  LNG: "एल एन जी",
  GAIL: "गेल",
  Petronet: "पेट्रोनेट",
  EBITDA: "एबिट्डा",
  QIP: "क्यू आई पी",
  HDFC: "एच डी एफ सी",
  ICICI: "आई सी आई सी आई",
  SBI: "एस बी आई",
  Bank: "बैंक",
  EPS: "ई पी एस",
  एनएसई: "एन एस ई",
  बीएसई: "बी एस ई",
  आईपीओ: "आई पी ओ",
  आरबीआई: "आर बी आई",
};
const small = `शून्य एक दो तीन चार पाँच छह सात आठ नौ
दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस
बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस
तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस
चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास
पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ
साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर
सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्नासी
अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी
नब्बे इक्यानवे बानवे तिरानवे चौरानवे पंचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे`.split(/\s+/);
export function count(n) {
  if (n < 100) return small[n];
  for (const [unit, label] of [
    [1e7, "करोड़"],
    [1e5, "लाख"],
    [1e3, "हज़ार"],
    [100, "सौ"],
  ])
    if (n >= unit)
      return (
        count(Math.floor(n / unit)) +
        " " +
        label +
        (n % unit ? " " + count(n % unit) : "")
      );
}

export function pronunciation(speech, dictionary = {}) {
  const entries = new Map(
    Object.entries({ ...terms, ...dictionary }).map(([key, value]) => [
      key.trim().toLowerCase(),
      value,
    ]),
  );
  const names = [...entries.keys()]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  const boundary = String.raw`[\p{L}\p{M}\p{N}_]`;
  const words = new RegExp(
    `(?<!${boundary})(?:${names})(?!${boundary})`,
    "giu",
  );
  const text = speech
    .trim()
    .replace(/\s+/g, " ")
    .replace(words, (k) => entries.get(k.toLowerCase()))
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966))
    .replace(/^(अरे|अच्छा|हाँ|तो|यानी),\s+(?=[\u0900-\u097f])/u, "$1 ")
    .replace(
      /(?<![\d.:])1\s*:\s*1\s+(?:का\s+)?(?:बोनस|bonus)(?![\p{L}\p{M}\d])/giu,
      "एक पर एक बोनस",
    )
    // Handle counted units without interpreting a date, time or ticker as a quantity.
    .replace(
      /(?<![\p{L}\p{M}\d.,:/₹-])(\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+|\d+)\s+(शेयर(?:ों|्स)?|shares?|रुपये|रुपए|रुपया|पैसे|दिन|साल|महीने|मिनट|गुना|फीसदी|प्रतिशत|परसेंट)(?![\p{L}\p{M}\d])/giu,
      (raw, digits, unit, offset, line) => {
        const n = Number(digits.replaceAll(",", ""));
        if (n >= 1e14 || /₹\s*$/.test(line.slice(0, offset))) return raw;
        const spoken = /^shares?$/i.test(unit) ? "शेयर" : unit;
        return count(n) + " " + spoken;
      },
    )
    // Expand explicit amounts and percentages only. Leave dates and ticker codes alone.
    .replace(
      /(?<![\d.,])([+−-]?)(₹\s*)?(\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(?:\s*(हज़?ार|लाख|करोड़))?(\s*%)?(?!\d|[.,]\d)/gu,
      (raw, sign, rupee, integer, fraction, scale, percent) => {
        const n = Number(integer.replaceAll(",", ""));
        if ((!rupee && !percent && !scale) || n >= 1e14) return raw;
        if (rupee && !scale && !percent && fraction && fraction.length <= 2) {
          const paise = Number(fraction.padEnd(2, "0"));
          const whole =
            n || !paise ? count(n) + (n === 1 ? " रुपया" : " रुपये") : "";
          const change = paise
            ? count(paise) + (paise === 1 ? " पैसा" : " पैसे")
            : "";
          const prefix = sign ? (sign === "+" ? "प्लस " : "माइनस ") : "";
          return prefix + [whole, change].filter(Boolean).join(" ");
        }
        return (
          (sign ? (sign === "+" ? "प्लस " : "माइनस ") : "") +
          count(n) +
          (fraction
            ? " दशमलव " + [...fraction].map((d) => small[d]).join(" ")
            : "") +
          (scale ? " " + scale : "") +
          (rupee ? (n === 1 && !scale && !fraction ? " रुपया" : " रुपये") : "") +
          (percent ? " परसेंट" : "")
        );
      },
    );
  if (text.length > 600)
    throw Error("Shorten the spoken line or pronunciation substitutions");
  return text;
}
