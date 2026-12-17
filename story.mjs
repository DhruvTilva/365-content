// Shared by the writer, editor, preview and renderer.
export const settingsForStory = [
  "Auto",
  "Home",
  "Office",
  "Beach",
  "Train",
  "Highway",
  "Factory",
  "Shop",
  "Savings",
  "Calendar",
  "Phone",
  "Receipt",
  "Evidence",
  "City",
];
export const storyPeople = ["Auto", "None", "Man", "Woman", "Pair"];
export const storyVoices = [
  "Auto",
  "Narrator",
  "Young man",
  "Young woman",
  "Mature woman",
  "Mature man",
  "Friend",
];
export const illustrated = (p) =>
  p.series === 1 && (!p.characters || ["Auto", "Off"].includes(p.characters));
export function locationFor(s) {
  if (s.location && s.location !== "Auto") return s.location;
  const text = [s.title, s.caption, s.hero, s.speech, s.direction].join(" ");
  return (
    [
      ["Calendar", /calendar|कैलेंडर|तारीख|deadline/i],
      [
        "Beach",
        /samund|samand|समुं|समुद्र|waves|beach|coast|seaside|photo|किनारे|फोटो/i,
      ],
      ["Train", /railway|train|ticket|ट्रेन|टिकट/i],
      ["Office", /office|coworker|ऑफिस|दफ़्तर/i],
      ["Highway", /truck|diesel|highway|ट्रक|डीज़ल|toll/i],
      ["Factory", /factory|mill\b|manufactur|plant\b/i],
      ["Shop", /store\b|shop\b|retail|दुकान/i],
      ["Receipt", /budget|bill\b|fee\b|खर्च|बजट|बिल\b/i],
      ["Savings", /save|saving|bachat|salary|बचाए|बचत|सैलरी|goal/i],
      ["Phone", /phone|portfolio|फ़ोन|फोन|mobile|शेयर|invest|stock/i],
      ["Evidence", /report|filing|audit|fraud|evidence|रिपोर्ट/i],
      ["Home", /maa\b|mother|माँ|family|घर|home/i],
    ].find(([, re]) => re.test(text))?.[0] ?? "City"
  );
}
export function storyDirection(p) {
  if (p.series === 1)
    return `Direct one illustrated documentary. Start inside the action or with a striking contrast. Mark scene one intro true. Let a warm narrator trace one real-world process or personal choice, follow the money step by step, use a receipt or comparison for the breakdown, and return to the opening object for an earned ending. Keep names, roles and the supplied emotional beats consistent. Never invent people for documented events. Show places and actions instead of repeating titles. Choose kind illustration for locations and props, demo for supplied pictures, or verified charts. Set location on illustrations to one of ${settingsForStory.slice(1).join(", ")}. For Home, Office, Beach and City, set people to None, Man, Woman or Pair (man and woman) as the story requires. Vary shots when the idea changes. Use hero for the key amount or short object label. Use Calendar for a date being erased, Beach for a shoreline, Highway for a moving truck. Avoid decorative charts. ${illustrated(p) ? "No market mascots or stock presenters. Set character Hide." : "Keep the selected presenter to brief dial shots only."} ${p.audio ? "Match each action to the recording." : `Set storyVoice per line from ${storyVoices.slice(1).join(", ")}. Narrator handles exposition. ${p.format === "Narrator" || !p.castVoices ? "Narrator only, paraphrase quotes." : "Reserve direct speech for meaningful moments. Give each story person a consistent age and gender appropriate voice, e.g. Mature woman for Maa, Young man for Rohan. Never change role mid-line."} Use pauseAfter in seconds from 0 to 1.5 for deliberate beats only. Keep the result in natural spoken Hindi, spell numbers and names for the ear. Leave room for reactions.`}`;
  return (
    [
      "Show the selected presenter when enabled for the numbered headline, then switch to charts or an illustrated setting when useful.",
      "",
      "Use a concise orientation with the chosen host if enabled. Use demo for each visible step, target the exact control with focus and describe the result before moving on.",
      "Use a short playful misunderstanding, then cut away from the hosts to a worked example. Return to the opening question for the payoff.",
      "When enabled use the chosen host to highlight the clue or comparison. Show the evidence and its limits in charts, screenshots or illustrated documents.",
    ][p.series] +
    " Use kind illustration for relevant cutaways with location from " +
    settingsForStory.slice(1).join(", ") +
    ". Never force a face on every line."
  );
}
