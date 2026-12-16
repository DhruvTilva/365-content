import { createCanvas } from "@napi-rs/canvas";
import { exchange, mouthTrack, presenters } from "./presenters.mjs";
import { dark, wordmark } from "./brand.mjs";

// A fixed M3 read keeps the delivery independent of the story voice and pace.
export const signoffVoice = "assets/bull-signoff.wav";
import { signoffFrames } from "./runtime.mjs";
export {signoffFrames};
export const signoffCues = [
  [0, "Aur ab aap ho…"],
  [39, "kal se thode aur smart!"],
  [93, "Terminal365"],
];
export function bullSignoff(width) {
  const canvas = createCanvas(width, (width * 16) / 9),
    c = canvas.getContext("2d");
  const background = exchange(width, false);
  const levels = mouthTrack(signoffVoice, signoffFrames);
  const text = (str, x, y, size, color, max, font, alignment) => {
    c.font = size + "px " + font;
    c.fillStyle = color;
    c.textAlign = alignment;
    c.fillText(str, x, y, max);
  };
  return (j) => {
    const seconds = j / 30,
      t = j / signoffFrames;
    c.save();
    c.scale(width / 1080, width / 1080);
    c.drawImage(background, -85 - 30 * t, 0, 1280, 1920);

    wordmark(c, 525, 314, 61, dark, 0.5 + 0.5 * Math.sin(seconds * 5), true);
    presenters(c, {
      signoff: true,
      guest: false,
      question: false,
      t,
      seconds,
      open: levels[j],
      hero:
        j < 39
          ? signoffCues[0][1]
          : j < 93
            ? "kal se thode aur"
            : signoffCues[2][1],
      type: text,
    });
    if (j >= 39 && j < 93) {
      const punch = Math.min(1, Math.max(0, (j - 63) / 6));
      c.globalAlpha = punch;
      text(
        "SMART!",
        498,
        1520 + 24 * (1 - punch),
        158 + 12 * Math.sin(Math.PI * punch),
        "#69f6c9",
        820,
        "Display",
        "center",
      );
    }
    c.restore();
    return canvas;
  };
}
