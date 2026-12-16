import { count } from "./pronunciation.mjs";
import { castPair } from "./series.mjs";

// A hand-written announcement must not play twice when a story is renumbered.
const hindiIntro =
  /^(?:आज की )?ख़?बर (?:नंबर|नम्बर) (?:[०-९0-9]+|[\p{L}\p{M}]+)[।.!,:…—-]*\s+/u;
const romanIntro = /^(?:aaj ki )?khabar (?:number |no\.? |#)\d+[.!,:…—-]*\s+/i;

// Keep the editable script clean. Recompute numbers after a story is split or merged.
export function wrapScenes(p) {
  const scenes = p.plan.scenes;
  if (p.series !== 0) return scenes;
  const [host] = castPair(p);
  let number = 0;
  return scenes.map((scene, i) => {
    const storyStart = i === 0 || scene.storyStart === true;
    if (storyStart) number++;
    const label = "Khabar " + number;
    const opening = storyStart && !p.audio;
    const announcement = opening
      ? (number === 1 ? "आज की " : "") + "खबर नंबर " + count(number) + "।"
      : "";
    const caption =
      (number === 1 ? "Aaj ki khabar" : "Khabar") + " number " + number + ".";
    const shot = {
      ...scene,
      storyStart,
      storyNumber: number,
      storyEnd: scenes[i + 1]?.storyStart === true,
      badge: scene.badge ? label + " · " + scene.badge : label,
      announcement,
    };
    if (!opening) return shot;
    // The host introduces each item, including questions in Dialogue mode.
    shot.speaker = "Host";
    if (host && scene.character !== "Hide") shot.character = host;
    shot.speech = announcement + " " + scene.speech.replace(hindiIntro, "");
    shot.caption = caption + " " + scene.caption.replace(romanIntro, "");
    return shot;
  });
}

// Clipboard exports sometimes flatten the headlines and paragraphs into one line.
// Citations are reading aids, not a story count. A group can support several updates.
export function wrapNotes(text) {
  return text.replace(
    /(\[S\d+(?:\s*[,;]\s*S\d+)*\])[ \t]*(?=[^\s\[])/gi,
    "$1\n\n",
  );
}

export const wrapWritingRules = [
  "Before drafting, budget space for the whole bulletin. No target duration or story quota. Give complex items more room and simple updates a short explanation. Reserve time for Studio's automatic spoken numbers and pauses.",
  "Before returning, check every supplied item against the numbered stories. Read through the final source marker even when the notes run together. A paragraph can contain two unrelated bank updates. A headline, caption or source link alone does not count as covering an item. Each story needs an audible explanation of why the news matters.",
  "If space is tight, cut repeated context, decorative questions, jokes and secondary figures before dropping a verified story. Keep the core fact, practical effect and material caveat together. Never speed up delivery to squeeze stories in.",
  "For each distinct supplied update left out, append an object with keys topic (short headline) and reason (one specific sentence) to wrapOmissions. Examples of reasons include conflicting figures, missing evidence, wrong session or insufficient room after compression. Return [] when nothing was skipped. This list is for editorial review only. Do not narrate it or treat excluded material as evidence. If one item fails verification, use the other supported items. If none qualify, return needs.",
].join(" ");
