const market =
  "https://indianexpress.com/article/business/market/sensex-nifty-plunge-6-after-election-trends-suggest-weaker-mandate-for-bjp-led-nda-9371625/lite/";
const nse =
  "https://nsearchives.nseindia.com/web/sites/default/files/inline-files/NSE_Integrated_Annual_Report_for_FY_2024-25.pdf#page=13";
const split =
  "https://www.investor.gov/introduction-investing/investing-basics/glossary/stock-split";
export const pilots = [
  [
    0,
    "2024-06-04",
    "Election day sell-off",
    market,
    "June 4 close. Nifty 21884.50, down 1379.40. Sensex 72079.05, down 4389.73. Election results and partial recovery.",
    [
      [
        "Result day ka jhatka",
        "04 JUN",
        "चार जून, दो हज़ार चौबीस। चुनाव के नतीजे आए, मार्केट हिल गया।",
        "4 June 2024. Chunav ke nateeje aaye, market hil gaya.",
      ],
      [
        "Kitni girawat?",
        "-5.93%",
        "निफ़्टी एक ही दिन में करीब छह परसेंट गिर गया।",
        "Nifty ek hi din mein kareeb 6% gir gaya.",
      ],
      [
        "Dono index laal",
        "Change (%)",
        "सेंसेक्स भी लगभग उतना ही गिरा। दोनों लाल निशान में बंद हुए।",
        "Sensex bhi lagbhag utna hi gira. Dono laal band hue.",
        "bars",
        [
          ["NIFTY", -5.93],
          ["SENSEX", -5.74],
        ],
      ],
      [
        "Nifty ka close",
        "21,884.50",
        "बाज़ार बंद हुआ तो निफ़्टी इक्कीस हज़ार नौ सौ के भी नीचे था।",
        "Close par Nifty 21,900 ke bhi neeche tha.",
      ],
      [
        "Kyun gira bazaar?",
        "MANDATE",
        "एक वजह थी, उम्मीद से कमज़ोर बहुमत के संकेत।",
        "Ek wajah thi, ummeed se kamzor bahumat ke sanket.",
      ],
      [
        "Close hi poori story?",
        "RECOVERY",
        "दोपहर में थोड़ी रिकवरी भी हुई। इसलिए क्लोज़ से पूरी कहानी नहीं दिखती।",
        "Dopahar mein recovery bhi hui. Close poori kahani nahi batata.",
      ],
    ],
  ],
  [
    1,
    "1994-04-01",
    "Trading moved to a screen",
    nse,
    "NSE FY 2024–25 annual report p.13. 1994–95 screen based NEAT system, equity and wholesale debt.",
    [
      [
        "Ek screen ne kya badla?",
        "1994–95",
        "सोचो, एक पूरी मार्केट को कंप्यूटर स्क्रीन पर कैसे लाए होंगे?",
        "Socho, ek poori market ko screen par kaise laaye honge?",
      ],
      [
        "Exchange ka naya daur",
        "NSE",
        "कहानी है, एन एस ई के शुरुआती दिनों की।",
        "Kahani hai NSE ke shuruaati dinon ki.",
      ],
      [
        "Screen par trading",
        "NEAT",
        "चौरानवे, पचानवे के वित्तीय साल में इलेक्ट्रॉनिक ट्रेडिंग शुरू हुई।",
        "1994–95 ke financial year mein electronic trading shuru hui.",
        "timeline",
        [
          ["Electronic trading", 1994],
          ["Financial year ends", 1995],
        ],
      ],
      [
        "Naam mein kya hai?",
        "NEAT",
        "इस सिस्टम का नाम था नीट। नाम छोटा, काम बड़ा।",
        "Is system ka naam tha NEAT. Naam chhota, kaam bada.",
      ],
      [
        "Shares se aage",
        "2 MARKETS",
        "दिलचस्प बात ये है कि कहानी सिर्फ़ शेयरों की नहीं थी।",
        "Dilchasp baat? Kahani sirf shares ki nahi thi.",
      ],
      [
        "Do alag bazaar",
        "EQUITY + DEBT",
        "इक्विटी और होलसेल डेट, दोनों में स्क्रीन पर ट्रेडिंग। ये था असली बदलाव।",
        "Equity aur wholesale debt, dono mein screen par trading.",
      ],
    ],
  ],
  [
    3,
    "2026-12-15",
    "Double shares, double paisa?",
    split,
    "Investor.gov stock split definition. Hypothetical INR example: 10 × 100 = 20 × 50.",
    [
      [
        "Shares double!",
        "2 : 1",
        "सुबह दस शेयर थे, अब बीस हैं। क्या पैसे डबल हो गए?",
        "Subah 10 shares the, ab 20 hain. Paise double ho gaye?",
      ],
      [
        "Pehle ka hisaab",
        "10 × 100",
        "मान लो आपके पास दस शेयर हैं, हर एक सौ रुपये का।",
        "Maan lo 10 shares hain, har ek 100 rupaye ka.",
      ],
      [
        "Total kitna?",
        "1,000",
        "तो आपके शेयरों की कुल कीमत हुई, एक हज़ार रुपये।",
        "Toh shares ki kul keemat hui 1,000 rupaye.",
      ],
      [
        "Ek ka do",
        "₹100 → ₹50 + ₹50",
        "अब एक शेयर दो में बँटा। दोनों पचास पचास रुपये के।",
        "Ab ek share do mein bata. Dono 50 rupaye ke.",
        "split",
        [
          ["PART A", 50],
          ["PART B", 50],
        ],
      ],
      [
        "Share count",
        "Shares",
        "अब शेयर हैं बीस। बीस गुना पचास करके देखो।",
        "Ab shares hain 20. Bees guna pachaas karke dekho.",
        "bars",
        [
          ["BEFORE", 10],
          ["AFTER", 20],
        ],
      ],
      [
        "Wahi total",
        "1,000",
        "वही एक हज़ार। स्प्लिट से गिनती बदली, आपकी कुल दौलत नहीं।",
        "Wahi 1,000. Split se ginti badli, kul daulat nahi.",
      ],
    ],
  ],
  [
    4,
    "2024-06-04",
    "The points trap",
    market,
    "Nifty and Sensex June 4 close. Reconstruct previous close from point changes, then divide: 1379.4/23263.9 and 4389.73/76468.78.",
    [
      [
        "Kaun zyada gira?",
        "4 JUN 2024",
        "चार जून को सेंसेक्स ज़्यादा गिरा, या निफ़्टी? ध्यान से देखना।",
        "4 June ko Sensex zyada gira ya Nifty? Dhyan se dekhna.",
      ],
      [
        "Points ka jaal",
        "Points lost",
        "सेंसेक्स करीब चवालीस सौ पॉइंट गिरा। निफ़्टी करीब चौदह सौ।",
        "Sensex kareeb 4,400 points gira. Nifty kareeb 1,400.",
        "bars",
        [
          ["SENSEX", 4389.73],
          ["NIFTY", 1379.4],
        ],
      ],
      [
        "Seedha jawab?",
        "WAIT",
        "तो सेंसेक्स ज़्यादा गिरा? रुकिए। दोनों का शुरुआती लेवल अलग था।",
        "Toh Sensex zyada gira? Rukiye. Dono ka base alag tha.",
      ],
      [
        "Pichhla close",
        "Index level",
        "गिरावट को पिछले क्लोज़ से डिवाइड करो। अब तस्वीर बदलती है।",
        "Girawat ko pichhle close se divide karo. Tasveer badalti hai.",
        "split",
        [
          ["SENSEX", 76468.78],
          ["NIFTY", 23263.9],
        ],
      ],
      [
        "Percentage change",
        "Change (%)",
        "परसेंट में देखें, तो निफ़्टी थोड़ा ज़्यादा गिरा।",
        "Percent mein dekhein toh Nifty thoda zyada gira.",
        "tiles",
        [
          ["SENSEX", -5.74],
          ["NIFTY", -5.93],
        ],
      ],
      [
        "Same scale, please",
        "%",
        "यही है पॉइंट्स का जाल। अगली बार पहले परसेंट चेक करना।",
        "Yahi hai points ka jaal. Agli baar pehle percent check karna.",
      ],
    ],
  ],
].map(([series, date, topic, url, evidence, shots]) => ({
  series,
  date,
  topic,
  research: evidence,
  sources: url,
  plan: {
    hooks: shots.slice(0, 3).map((x) => x[0]),
    angle: topic,
    caption:
      topic +
      " · " +
      (series === 3 ? "Illustrative example" : "Historical example") +
      ". Save this explainer. #Terminal365 #MarketBasics",
    claims: [
      {
        text: evidence,
        url,
        event:
          series === 1 ? "FY 1994–95" : series === 3 ? "Illustration" : date,
        published:
          series === 1 ? "FY 2024–25" : series === 3 ? "Undated" : date,
        evidence,
        limits:
          "Historical or illustrative. Check publication date, rights and original source before sharing.",
        type: "fact",
      },
    ],
    scenes: shots.map(
      ([title, hero, speech, caption, kind = "dial", pairs = []]) => ({
        title,
        hero,
        speech,
        caption,
        kind,
        points: pairs.map(([label, value]) => ({ label, value })),
        seconds: 5,
        focus: [0.5, 0.5],
        direction: "Reveal " + hero + " in sync with the spoken line.",
      }),
    ),
  },
}));
