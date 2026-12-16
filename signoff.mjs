import { createCanvas } from "@napi-rs/canvas";
import { exchange, mouthTrack, puppet } from "./presenters.mjs";

// A fixed M1 read keeps the delivery independent of the story voice and pace.
export const signoffVoice = "assets/bull-signoff.wav";
import { signoffFrames } from "./runtime.mjs";
export { signoffFrames };
export const signoffCues = [
  [0, "Aur ab aap ho…"],
  [36, "kal se thode aur"],
  [78, "SMART!"],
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
    const t = j / signoffFrames;
    c.save();
    c.scale(width / 1080, width / 1080);
    c.drawImage(background, -85 - 30 * t, 0, 1280, 1920);

    const [opening, setup, punchline] = signoffCues;
    const accent = "#69f6c9";
    puppet(c, "Bull Bhai", 512, 1188, 758 + 51 * t, j / 30, t, levels[j], {
      intent: "Encourage",
      peak: punchline[0] + 5,
    });
    const floor = c.createLinearGradient(0, 1090, 0, 1210);
    floor.addColorStop(0, "#060b1700");
    floor.addColorStop(1, "#060b17");
    c.fillStyle = floor;
    c.fillRect(0, 1090, 1080, 510);
    text(
      j < setup[0] ? opening[1] : setup[1],
      500,
      1318,
      94,
      "#ffffff",
      825,
      "Display",
      "center",
    );
    if (j >= punchline[0]) {
      const punch = Math.min(1, (j - punchline[0] + 1) / 6);
      c.globalAlpha = punch;
      text(
        punchline[1],
        498,
        1520 + 24 * (1 - punch),
        158 + 12 * Math.sin(Math.PI * punch),
        accent,
        820,
        "Display",
        "center",
      );
    }
    c.restore();
    return canvas;
  };
}
