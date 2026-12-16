import { restPose } from "./rest-rigs.mjs";
import { intentFor } from "./performance.mjs";
import { createCanvas } from "@napi-rs/canvas";
import { roster } from "./cast.mjs";
import { actorFor, castPair, dialogue } from "./series.mjs";
import fs from "node:fs";

// PCM16 mono from the speech engines. Match 30 fps animation to playback,
// including the extra time at the end of a line when the speaker rests.
export function mouthTrack(path, frames) {
  const wav = fs.readFileSync(path);
  const start = wav.indexOf("data", 12) + 8;
  const stride = (wav.length - start) / 2 / frames;
  let prev = 0;
  return Array.from({ length: Math.ceil(frames) }, (_, i) => {
    let sum = 0;
    const end = Math.min(wav.length, start + 2 * Math.floor((i + 1) * stride));
    for (let j = start + 2 * Math.floor(i * stride); j < end; j += 2)
      sum += (wav.readInt16LE(j) / 32768) ** 2;
    const level = Math.max(
      0,
      Math.min(1, (Math.sqrt(sum / stride) - 0.008) * 6),
    );
    prev = level * 0.68 + prev * 0.32;
    return Math.round(prev * 100) / 100;
  });
}

export function puppet(
  c,
  name,
  cx,
  floor,
  width,
  time,
  t,
  energy,
  options = {},
) {
  const id = roster.findIndex((item) => item.name === name);
  const intent =
    options.active === false ? "Relaxed" : (options.intent ?? "Relaxed");
  return restPose(c, id, cx, floor, width, time, t, energy, {
    ...options,
    intent,
  });
}
export function castPanel(
  c,
  p,
  s,
  i,
  cover,
  t,
  seconds,
  energy,
  type,
  round = 0,
  peak,
) {
  const name = actorFor(p, s);
  const [host, guestName] = castPair(p);
  const guest = name !== host;
  const partner = guest ? host : guestName;
  const wide =
    dialogue(p) &&
    partner !== name &&
    (cover || i === 0 || i % 3 === 1 || i === p.plan.scenes.length - 1) &&
    Boolean(partner);
  const floor = 1218,
    cx = 494;
  const side = guest ? -1 : 1;
  if (wide)
    puppet(c, partner, cx - side * 230, floor, 492, seconds, t, 0, {
      active: false,
      side: -side,
      peak,
      cover,
    });
  puppet(
    c,
    name,
    cx + (wide ? side * 218 : 0),
    floor,
    (wide ? 545 : 620) + 16 * t,
    seconds,
    t,
    energy,
    {
      intent: intentFor(s),
      peak,
      side: wide ? side : 0,
      cover,
      round,
    },
  );
  const light = guest ? "#ff947c" : "#69f6c9";
  const g = c.createLinearGradient(0, 1180, 0, 1350);
  g.addColorStop(0, "#344461");
  g.addColorStop(1, "#080e21");
  c.fillStyle = g;
  c.fillRect(-100, 1180, 1320, 175);
  c.fillStyle = "#97aaca";
  c.fillRect(-100, 1180, 1320, 8);
  c.beginPath();
  c.roundRect(cx - 407, 1148, 814, 175, 31);
  c.fillStyle = "#071020";
  c.fill();
  c.strokeStyle = "#405275";
  c.lineWidth = 10;
  c.stroke();
  type(s.hero, cx, 1275, 111, light, 695, "Display", "center");
  for (const d of [-1, 1])
    for (let j = -1; j <= 1; j++) {
      c.fillStyle = light;
      c.fillRect(cx + d * 374, 1232 + j * 17, 6, 8);
    }
}
// Cache the trading floor per shot. The camera moves across it behind the cast.
export function exchange(width, bear) {
  const plate = createCanvas(
      Math.ceil((width * 1280) / 1080),
      (width * 16) / 9,
    ),
    c = plate.getContext("2d");
  c.scale(width / 1080, width / 1080);
  const box = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const g = c.createLinearGradient(0, 0, 0, 1920);
  [
    [0, "#070d20"],
    [0.32, "#172c51"],
    [0.49, bear ? "#cf6950" : "#429e98"],
    [0.73, "#0b1328"],
    [1, "#060b18"],
  ].forEach(([n, color]) => g.addColorStop(n, color));
  box(0, 0, 1280, 1920, g);
  for (let i = 0; i < 25; i++) {
    let y = 860 + Math.sin(i * 3.91) * 105;
    box(i * 59, y, 58, 435, "#15233d99");
    for (let j = 0; j < 42; j++)
      if ((i * 3 + j) % 5 < 2)
        box(
          i * 59 + (j % 4) * 13 + 4,
          y + 16 + Math.floor(j / 4) * 16,
          6,
          8,
          "#ffe3a675",
        );
  }
  for (let x = 0; x < 1280; x += 258) box(x, 310, 9, 930, "#0d19364f");
  for (let x = 0; x < 1280; x += 27) {
    const y = 586 + Math.cos(x * 0.018) * 28 + Math.sin(x * 0.073) * 20;
    const color = Math.sin(x * 0.077) > 0 ? "#ff987b55" : "#75efd855";
    box(x, y, 15, 45, color);
    box(x + 7, y - 19, 2, 89, color);
  }
  for (let i = 0; i < 2; i++) {
    c.save();
    c.translate(i ? 1120 : 103, 1080);
    c.rotate(i ? -0.11 : 0.11);
    box(-192, -116, 384, 261, "#060c19");
    box(-182, -106, 364, 232, "#15283c");
    for (let j = 0; j < 15; j++) {
      box(-167 + j * 23, -84, 15, 6, "#67c4fe");
      for (let k = 0; k < 8; k++)
        box(
          -166 + j * 23,
          -60 + k * 21,
          7 + ((k + j) % 8),
          5,
          (k + j) % 3 ? "#51e4ae91" : "#ff707090",
        );
    }
    c.restore();
  }
  const shade = c.createLinearGradient(0, 0, 0, 1920);
  [
    [0, "#050919"],
    [0.23, "#0509198f"],
    [0.4, "#05091900"],
    [0.63, "#05091900"],
    [0.75, "#070e20"],
    [1, "#060b17"],
  ].forEach(([n, v]) => shade.addColorStop(n, v));
  box(0, 0, 1280, 1920, shade);
  return plate;
}

// Approximate the speech position in voiced frames. Quiet frames leave the
// jaw at rest and do not advance through the Hindi consonants and vowels.
export function lipTrack(levels, text) {
  const sounds = Array.from(text.normalize("NFC")).filter((x) =>
    /[\u0904-\u0939\u093e-\u094cA-Za-z]/.test(x),
  );
  const weights = levels.map((v) => (v > 0.035 ? Math.sqrt(v) : 0));
  const total = weights.reduce((a, b) => a + b, 0);
  let elapsed = 0;
  return levels.map((v, i) => {
    const sound =
      sounds[
        Math.floor(((elapsed + weights[i] / 2) * sounds.length) / (total || 1))
      ] || "";
    elapsed += weights[i];
    const volume = weights[i] ? v : 0;
    return [
      /[पफबभमmbp]/i.test(sound) ? volume * 0.12 : volume,
      /[ऊउओऔूुोौou]/i.test(sound) ? volume : 0,
    ];
  });
}
