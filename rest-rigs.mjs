// Coordinates in the neutral atlas. Neck seam, mouth, eye centres and lid colour.
// Isolate each head on the collar line so the jacket stays put when nodding.
import { createCanvas, loadImage, Path2D } from "@napi-rs/canvas";
import { expressionAmount } from "./performance.mjs";
const atlas = await loadImage("assets/cast-rest.png");
// Local coordinates in the approved reporter portrait, including the grip.
const portraits = await loadImage("assets/market-cast.png");
const microphone = new Path2D(
  "M49 284 L71 254 Q76 239 84 239 L100 235 L84 226 L79 226 L92 189 L101 190 C102 135 173 139 148 196 L142 202 L147 208 L135 249 L123 246 L119 254 Q132 260 123 268 Q128 276 120 284 Z",
);
const specs = [
  [161, 185, 171, 166, 29, 137, 193, 111, 14, "#49466a"],
  [452, 192, 459, 166, 29, 423, 489, 114, 18, "#9a532f"],
  [759, 183, 761, 160, 18, 740, 780, 116, 10, "#bd7544"],
  [1067, 189, 1072, 166, 20, 1046, 1096, 125, 15, "#d58653"],
  [1378, 188, 1384, 155, 18, 1358, 1411, 107, 11, "#cd8456"],
  [160, 504, 166, 493, 20, 145, 188, 454, 12, "#cc754e"],
  [452, 503, 465, 483, 18, 438, 487, 443, 11, "#ba6940"],
  [755, 509, 783, 451, 66, 741, 823, 417, 15, "#4386dc"],
  [1075, 510, 1079, 500, 0, 0, 0, 0, 0, "#171723"],
  [1383, 514, 1384, 493, 21, 1359, 1412, 452, 13, "#cc7547"],
  [156, 840, 166, 815, 22, 139, 191, 771, 11, "#474765"],
  [452, 838, 460, 797, 11, 422, 494, 765, 21, "#b4794b"],
  [761, 925, 760, 812, 29, 733, 790, 769, 19, "#ffc737"],
  [1076, 834, 1098, 795, 54, 1056, 1140, 740, 11, "#586791"],
  [1376, 857, 1368, 826, 30, 1338, 1397, 790, 17, "#2463b9"],
];
const layers = new Map();
function parts(id) {
  if (layers.has(id)) return layers.get(id);
  const [cx, neck] = specs[id],
    col = id % 5,
    row = Math.floor(id / 5);
  const left = [
    4, 311, 615, 926, 1231, 5, 319, 582, 926, 1233, 5, 308, 610, 903, 1240,
  ][id];
  const right = [
    309, 611, 924, 1230, 1534, 301, 581, 924, 1230, 1517, 305, 605, 902, 1237,
    1520,
  ][id];
  const top = [3, 334, 665][row],
    bottom = [329, 659, 994][row];
  const w = right - left,
    h = bottom - top;
  const head = createCanvas(w, h),
    body = createCanvas(w, h);
  const ctx = head.getContext("2d");
  ctx.drawImage(atlas, left, top, w, h, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  for (let k = 3; k < data.data.length; k += 4) {
    const a = data.data[k];
    data.data[k] = Math.max(0, Math.min(255, (a - 100) * 3.1));
  }
  ctx.putImageData(data, 0, 0);
  const base = body.getContext("2d"),
    y = neck - top;
  base.drawImage(head, 0, 0);
  base.clearRect(0, 0, w, y - 7);
  ctx.clearRect(0, y + 6, w, h);
  if ([4, 5, 7, 8, 10, 13].includes(id)) {
    // Tuck the neck into the jacket. Keep wide collars fixed to the torso.
    const span = [0, 0, 0, 0, 40, 36, 0, 82, 52, 0, 42, 0, 0, 70, 0][id];
    ctx.clearRect(0, y - 7, cx - left - span, 16);
    ctx.clearRect(cx - left + span, y - 7, w, 16);
  }
  if (id === 14) base.clearRect(0, 0, 7, h);

  // Lower the Bull’s smile at the corners for a risk or caution line.
  // Keep the ring, muzzle centre and jacket fixed.
  let serious;
  if (id === 0) {
    serious = createCanvas(w, h);
    const g = serious.getContext("2d"),
      pixels = ctx.getImageData(0, 0, w, h);
    const src = pixels.data.slice();
    for (let y = 129; y < 186; y++)
      for (let x = 115; x < 225; x++) {
        const d = Math.abs(x - 169);
        const weight =
          Math.max(0, 1 - ((d - 42) / 20) ** 2) *
          Math.max(0, 1 - ((y - 149) / 19) ** 2);
        const offset = 4 * ((y - top) * w + x - left);
        const shift = weight * 8,
          mix = shift % 1;
        const read = offset - 4 * w * Math.floor(shift);
        for (let k = 0; k < 3; k++)
          pixels.data[offset + k] =
            src[read + k] * (1 - mix) + src[read + k - 4 * w] * mix;
      }
    g.putImageData(pixels, 0, 0);
  }
  const result = { head, serious, body, left, top, cx, neck, bottom };
  layers.set(id, result);
  return result;
}
function face(c, id, spec, energy, round, blink, lift, intent) {
  const [, , mx, my, width, ex, ex2, ey, r, lid] = spec;
  if (id === 8) {
    c.fillStyle = "#53ffdc";
    c.globalAlpha = 0.28 + 0.7 * energy;
    for (let j = 0; j < 6; j++)
      c.fillRect(
        1097 + j * 4,
        470,
        2,
        -(4 + energy * (4 + 4 * Math.sin(j * 2))),
      );
    return;
  }
  for (const x of [ex, ex2]) {
    if (blink > 0.06) {
      c.save();
      c.translate(x, ey);
      c.beginPath();
      c.ellipse(0, 0, r * 1.16, r, 0, 0, Math.PI * 2);
      c.clip();
      const y = r * (blink * 2.2 - 1.1);
      c.fillStyle = lid;
      c.fillRect(-2 * r, -r, 4 * r, r + y);
      c.beginPath();
      c.moveTo(-r, Math.min(y, 0));
      c.quadraticCurveTo(0, Math.min(y, 0) + r * 0.6, r, Math.min(y, 0));
      c.strokeStyle = "#221822";
      c.lineWidth = 1.6;
      c.stroke();
      c.restore();
    }
  }
  const v = Math.min(1, energy * 1.28);
  if (id === 11) {
    c.beginPath();
    c.moveTo(mx - 9, my);
    c.lineTo(mx + 12, my - 1);
    c.lineTo(mx + 1, my + 4 + v * 12);
    c.fillStyle = "#542019";
    c.fill();
    c.beginPath();
    c.moveTo(mx - 11, my - 2);
    c.lineTo(mx + 14, my - 3);
    c.lineTo(mx + 2, my + 5);
    c.fillStyle = "#eaa11c";
    c.fill();
    return;
  }

  if (v < 0.035) return;
  const concern = intent === "Concern",
    surprise = intent === "Question";
  const w = width * (1 - round * 0.42) * (surprise ? 0.79 : concern ? 0.71 : 1);
  const h = v * Math.min(14, width * 0.68) * (surprise ? 1.12 : 1);
  c.save();
  c.translate(mx, my);
  const corners = concern
    ? 1
    : id === 0
      ? -5
      : id === 7
        ? -6
        : id === 13
          ? -9
          : -1 - lift * 2;
  c.beginPath();
  c.moveTo(-w, corners);
  c.quadraticCurveTo(0, -h * 0.52 - corners, w, corners);
  c.quadraticCurveTo(0, 2 * h - corners, -w, corners);
  const fill = c.createLinearGradient(0, -4, 0, 14);
  fill.addColorStop(0, "#20101a");
  fill.addColorStop(1, "#873047");
  c.fillStyle = fill;
  c.fill();
  c.clip();
  c.fillStyle = "#ffecdd";
  c.beginPath();
  c.moveTo(-w, corners);
  c.quadraticCurveTo(0, h * 0.15 - corners, w, corners);
  c.lineTo(w, -20);
  c.lineTo(-w, -20);
  c.fill();
  c.fillStyle = "#df6a79";
  c.beginPath();
  c.ellipse(0, h * 0.97, w * 0.68, h * 0.33, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
export function restPose(
  c,
  id,
  x,
  floor,
  width,
  time,
  t,
  energy,
  {
    active = true,
    cover = false,
    round = 0,
    intent = "Relaxed",
    peak,
    side = 0,
  } = {},
) {
  const spec = specs[id],
    { head, serious, body, left, top, cx, neck, bottom } = parts(id);
  const phase = time * (3.1 + (id % 4) * 0.35) + id * 1.4;
  const lift = cover ? 0 : expressionAmount(t, time, peak);
  const angle =
    {
      Question: -0.095,
      Concern: 0.055,
      Playful: 0.08,
      Explain: -0.036,
      Reveal: -0.055,
      Encourage: 0.04,
    }[intent] || 0;
  const nod = active
    ? 0.023 * Math.sin(phase * 1.7) + energy * 0.024
    : Math.sin(phase * 1.8) * 0.026;
  const scale = width / 328;
  c.save();
  c.translate(x, floor);
  c.scale(scale, scale);
  // Keep the sleeve behind the desk or outro fade even as the torso leans.
  // The desk itself only covers a narrow strip above the subtitles.
  c.beginPath();
  c.rect(-328, -656, 656, 656);
  c.clip();
  c.rotate(0.014 * Math.sin(phase * 0.76) - side * 0.028);
  c.translate(-cx, -bottom + 2 * Math.sin(phase));
  c.drawImage(body, left, top);
  c.save();
  c.translate(cx, neck);
  c.rotate(
    (nod + angle * lift - side * 0.042) *
      ([7, 8, 13, 14].includes(id) ? 0.54 : 1),
  );
  c.translate(-cx, -neck + (intent === "Reveal" ? -3 : 1) * lift);
  c.drawImage(serious && intent === "Concern" ? serious : head, left, top);
  if (id === 0) {
    // Lift the Bull's inner brow on a question and both brows on a reveal.
    const amount =
      intent === "Question"
        ? 9
        : intent === "Reveal"
          ? 6
          : intent === "Concern"
            ? 4
            : intent === "Playful"
              ? 7
              : 2;
    for (const right of [false, true]) {
      const dy = (right || intent !== "Question" ? amount : 1.5) * lift;
      if (dy < 0.3) continue;
      c.save();
      const mask = new Path2D(
        right
          ? "M162 83 Q213 49 221 91 Q212 79 197 88 L167 102Z"
          : "M108 89 Q113 51 159 84 L157 102 Q125 80 108 89Z",
      );
      c.fillStyle = "#423d5a";
      c.fill(mask);
      c.translate(0, -dy);
      c.clip(mask);
      c.drawImage(head, left, top);
      c.restore();
    }
  }
  const cycle = (time + 0.287 * id) % 2.6;
  face(
    c,
    id,
    spec,
    active && !cover ? energy : 0,
    round,
    cover ? 0 : Math.exp(-1 * ((cycle - 0.68) / 0.067) ** 2),
    lift,
    intent,
  );
  c.restore();
  // Follow the torso, independent of head turns and speech animation.
  if (id === 9) {
    c.save();
    c.translate(cx - 165, bottom - 326);
    c.scale(1, 1.1);
    // Continue the sleeve below the portrait edge to the base of the jacket.
    c.drawImage(portraits, 1282, 622, 69, 2, 50, 283, 69, 14);
    c.clip(microphone);
    c.drawImage(portraits, 1232, 340, 304, 286, 0, 0, 304, 286);
    c.restore();
  }
  c.restore();
}
