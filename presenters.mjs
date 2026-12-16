import { createCanvas, Path2D } from "@napi-rs/canvas";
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

export function presenters(
  c,
  {
    guest,
    question,
    t,
    seconds,
    open,
    hero,
    type,
    accent,
    index,
    finale,
    signoff = false,
    cover,
  },
) {
  const ink = "#100f20",
    cream = "#fff6db",
    gold = "#ffbc37",
    teal = "#65e6cc";
  const pi = Math.PI,
    sin = Math.sin;
  function fill(color, stroke = 0, edge = ink) {
    c.fillStyle = color;
    c.fill();
    if (stroke) {
      c.strokeStyle = edge;
      c.lineWidth = stroke;
      c.stroke();
    }
  }
  function oval(x, y, w, h, color, stroke = 0, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, 2 * pi);
    fill(color, stroke);
  }
  function rect(x, y, w, h, r, color, stroke = 0) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    fill(color, stroke);
  }
  function curve(points, color, width) {
    c.beginPath();
    c.moveTo(...points[0]);
    for (const p of points.slice(1)) c.quadraticCurveTo(...p);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function gradient(a, b, y1, y2) {
    const g = c.createLinearGradient(0, y1, 0, y2);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  function path(d, color, width = 0, edge = ink) {
    const outline = new Path2D(d);
    c.fillStyle = color;
    c.fill(outline);
    if (width) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke(outline);
    }
  }
  const ease = (x) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 4;
  const lift = sin(seconds * 3.3),
    turn = ease((t - 0.22) * 4) - ease((t - 0.78) * 6);
  const both = cover || finale;
  function trader(bear, x, y, scale, active) {
    const side = bear ? 1 : -1;
    const breathe = sin(seconds * 3.9 + side);
    const speaking = active ? open : 0;
    const surprise = active && question ? ease((t - 0.5) * 6) : 0;
    const gesture =
      sin(pi * ease((t - 0.1) * 1.5)) + 0.65 * sin(pi * ease((t - 0.62) * 3));
    const brow = signoff
      ? ease((seconds - 0.78) * 4) - ease((seconds - 1.49) * 2.4)
      : 0;
    const look = signoff ? 0 : both ? side : side * (0.9 - 1.5 * turn);
    const fur = bear ? "#b75936" : "#474566",
      shade = bear ? "#78302c" : "#26243e",
      light = bear ? "#f5a15a" : "#8788a9",
      trim = bear ? "#ff7658" : "#48edc1";
    const fabric = gradient(
      bear ? "#d43646" : "#255e67",
      bear ? "#651733" : "#092837",
      115,
      420,
    );
    c.save();
    c.translate(x, y + breathe * 7 - surprise * 20);
    c.scale(scale, scale);
    c.rotate(0.022 * lift * side);
    // Broad jackets, silk lapels, contrasting collar and enamel pin.
    path(
      "M-283 430 L-251 238 Q-243 184 -134 150 L-96 112 H96 L134 150 Q243 184 251 238 L283 430Z",
      fabric,
      10,
    );
    path("M-108 158 L3 385 L122 149Z", cream, 6);
    path(
      "M-35 207 L0 199 L35 207 L14 244 L46 352 L0 386 L-46 352 L-14 244Z",
      bear ? "#393051" : "#e4942e",
      5,
    );
    for (const d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      path(
        "M7 403 L96 137 L188 180 L150 222 L182 234Z",
        bear ? "#9e2038" : "#17404c",
        6,
      );
      path("M15 376 L95 151 L114 154Z", trim);
      path("M183 192 Q237 214 246 250 L262 340 L229 264Z", trim);
      c.restore();
    }
    oval(-138, 261, 25, 25, gold, 4);
    type("₹", -138, 273, 32, ink, 44, "Brand", "center");
    // Near arm swings from the shoulder. The bear checks a phone and the bull counts.
    if (!both && !signoff) {
      c.save();
      c.scale(side, 1);
      c.translate(198, 256);
      c.rotate(-0.31 + 0.35 * gesture - 0.12 * turn);
      rect(-46, -22, 128, 190, 60, fabric, 9);
      c.translate(27, 55);
      c.rotate(0.22 * gesture + 0.15);
      const handY = -95 - gesture * 79 - turn * 45;
      curve(
        [
          [0, 64],
          [138, 32, 103, handY],
        ],
        ink,
        123,
      );
      curve(
        [
          [0, 64],
          [138, 32, 103, handY],
        ],
        bear ? "#a42136" : "#165461",
        105,
      );
      c.translate(102, handY);
      rect(-57, -6, 114, 38, 14, cream, 7);
      oval(0, -53, 66, 64, fur, 8);
      if (bear && index < 4) {
        c.rotate(-0.18 - 0.18 * gesture);
        rect(-58, -221, 129, 226, 22, ink, 7);
        rect(
          -52,
          -215,
          117,
          212,
          18,
          gradient("#7194c4", "#21243b", -215, 0),
          4,
        );
        rect(-42, -201, 65, 66, 13, "#132036", 3);
        for (const [a, b] of [
          [-24, -182],
          [5, -164],
          [-24, -151],
        ]) {
          oval(a, b, 13, 13, "#557499");
          oval(a, b, 9, 9, ink);
        }
        oval(6, -187, 6, 6, cream);
        path("M-45 -68 L64 -126 V-92 L-45 -37Z", "#ffffff25");
      } else {
        rect(-28, -168, 59, 142, 28, fur, 8);
        oval(0, -132, 17, 18, light);
        if (index === 5) rect(28, -157, 54, 127, 25, fur, 7);
      }
      for (let k = 0; k < 3; k++) oval(51, -92 + k * 30, 34, 19, fur, 6, -0.1);
      oval(-50, -67, 25, 47, fur, 7, -0.45);
      c.restore();
    }
    c.save();
    c.rotate(
      side * (0.045 * lift - 0.1 * surprise + 0.07 * turn) +
        0.02 * sin(seconds * 8),
    );
    c.translate(look * 14, 5 * speaking + breathe * 4);
    for (const d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      c.translate(0, sin(seconds * 6 + d) * 5);
      if (bear) {
        oval(151, -141, 82, 86, fur, 9);
        oval(151, -141, 59, 61, "#53202b", 5);
        oval(149, -132, 46, 43, "#e58059");
      } else {
        path(
          "M117 -103 Q255 -63 262 -243 Q349 -80 174 -11Z",
          gradient("#fff4c3", "#ed9b39", -181, -55),
          10,
        );
        path("M174 -79 Q248 -100 262 -194 Q270 -91 174 -50Z", "#fffddd");
        path("M140 -19 Q226 -40 273 6 Q249 99 152 48Z", shade, 9);
        path("M167 11 Q224 -7 247 11 Q222 49 172 32Z", "#d07675");
      }
      c.restore();
    }
    const head = bear
      ? "M-203 22 Q-207 -181 -56 -187 Q-14 -213 42 -197 Q203 -178 203 23 L220 57 L199 58 L208 88 Q170 179 0 180 Q-176 180 -208 88 L-199 58 L-220 57Z"
      : "M-197 -62 Q-198 -185 0 -181 Q198 -185 197 -62 L165 59 L142 127 Q88 184 0 184 Q-103 184 -142 127Z";
    path(head, gradient(fur, shade, -41, 124), 10);
    path(
      bear
        ? "M-185 -33 Q-182 -183 -30 -175 Q-89 -146 -68 -98 Q-160 -124 -185 -33Z"
        : "M-180 -70 Q-162 -171 -4 -169 Q-46 -156 -77 -106Z",
      light,
    );
    path(
      "M-93 -156 Q-68 -217 -7 -223 L-23 -188 Q24 -225 95 -197 L57 -174 Q107 -172 116 -117 Q65 -150 23 -129 L41 -149 Q-2 -109 -79 -126 L-53 -157Z",
      shade,
      7,
    );
    path("M-59 -173 L-23 -205 L-39 -176 L39 -199 L-14 -171Z", light);
    const blink = cover
      ? 1
      : Math.min(
          1,
          Math.abs(((seconds + (bear ? 0.82 : 1.43)) % 2.45) - 1.86) * 13,
        );
    // Brows, eyelids and pupils move independently of the jaw.
    for (const d of [-1, 1]) {
      c.save();
      c.translate(83 * d + look * 9, -12);
      c.rotate(d * (bear ? 0.09 : -0.08));
      c.save();
      // Eyelids close over the iris without changing its shape.
      if (blink < 1) {
        c.beginPath();
        c.ellipse(
          0,
          5 * (1 - blink),
          62,
          Math.max(1, 65 * blink),
          0,
          0,
          2 * pi,
        );
        c.clip();
      }
      oval(0, 0, 57, 54 + surprise * 7, "#fff6e2", 6);
      const px = look * 18,
        py = signoff ? 0 : 5 + 10 * gesture;
      oval(px, py, 28, 35, bear ? "#9f441e" : "#118580", 5);
      oval(px, py, 19, 27, ink);
      oval(px - 9, py - 13, 9, 10, "white");
      oval(px + 10, py + 6, 4, 4, cream);
      c.restore();
      if (blink < 0.9)
        curve(
          [
            [-55, 0],
            [0, 12 - 115 * blink, 55, 0],
          ],
          ink,
          7,
        );
      if (bear) {
        oval(0, 1, 72, 72, "#ffbf9020", 9);
        curve(
          [
            [-57, -35],
            [-42, -62, -13, -62],
          ],
          "#fff3ce",
          5,
        );
      }
      c.translate(
        0,
        -80 -
          (d === 1 ? 38 * brow : 0) -
          15 * surprise -
          12 * speaking -
          (d === side && question ? 16 : 0),
      );
      c.scale(d, 1);
      c.rotate(
        signoff ? 0.08 + (d === 1 ? 0.22 * brow : 0) : bear ? 0.18 : -0.21,
      );
      path(
        "M-61 2 Q-4 -35 64 1 Q23 -6 -39 18 Q-55 20 -61 2Z",
        ink,
        signoff ? 3 : 0,
        "#999cbd",
      );
      c.restore();
    }
    if (bear)
      curve(
        [
          [-17, 0],
          [7, -11, 25, 0],
        ],
        ink,
        10,
      );
    c.translate(look * 19, 0);
    const jaw = speaking * 37;
    oval(
      0,
      100 + jaw * 0.43,
      bear ? 107 : 139,
      79 + jaw * 0.46,
      gradient(
        bear ? "#ffda98" : "#e6c3af",
        bear ? "#e99657" : "#ba8587",
        70,
        162,
      ),
      7,
    );
    if (bear) {
      path(
        "M-49 56 Q-43 30 0 34 Q47 31 49 56 Q46 78 0 91 Q-42 80 -49 56Z",
        ink,
      );
      oval(-14, 49, 17, 6, "#756071");
    } else {
      for (const d of [-1, 1]) oval(70 * d, 76, 20, 12, ink, 0, -d * 0.59);
    }
    if (signoff) {
      const drop = 151 + speaking * 64;
      path("M-66 113 Q0 136 66 113 Q0 " + drop + " -66 113Z", ink, 6);
      path(
        "M-53 119 Q0 135 53 119 Q0 " + (143 + speaking * 8) + " -53 119Z",
        cream,
      );
      curve(
        [
          [-72, 121],
          [-73, 113, -60, 108],
        ],
        ink,
        5,
      );
      curve(
        [
          [72, 121],
          [73, 113, 60, 108],
        ],
        ink,
        5,
      );
    } else if (speaking > 0.05) {
      c.save();
      c.beginPath();
      c.ellipse(
        0,
        127 + jaw * 0.36,
        50 - 11 * speaking,
        8 + jaw * 0.67,
        0,
        0,
        2 * pi,
      );
      c.fillStyle = ink;
      c.fill();
      c.clip();
      oval(0, 164, 43, 18, "#ff7268");
      rect(-41, 88, 82, 32, 8, "#ffffff");
      c.restore();
    } else
      curve(
        [
          [-49, 115],
          [1, question ? 109 : 147, 49, 115],
        ],
        ink,
        8,
      );
    if (!bear) {
      c.beginPath();
      c.arc(0, 79, 27, -0.44, pi + 0.44);
      c.strokeStyle = ink;
      c.lineWidth = 17;
      c.stroke();
      c.strokeStyle = gold;
      c.lineWidth = 10;
      c.stroke();
    }
    c.restore();
    c.restore();
  }
  c.save();
  c.translate(494, 948);
  c.lineJoin = "round";
  c.lineCap = "round";
  c.save();
  c.beginPath();
  c.rect(-770, signoff ? -540 : -340, 1540, signoff ? 850 : 650);
  c.clip();
  const zoom = 1 + 0.072 * t + 0.035 * ease((t - 0.54) * 7);
  if (signoff) trader(false, 22, -68, 1.43 + 0.09 * ease(t * 2.4), true);
  else if (both) {
    for (const d of [-1, 1])
      trader(
        d === -1,
        d * (244 + 7 * lift),
        -46 + (guest === (d === -1) ? -16 : 24),
        0.84 * zoom,
        guest === (d === -1),
      );
  } else {
    const scale = (index === 6 ? 1.2 : index === 2 ? 1 : 1.065) * zoom;
    trader(
      guest,
      (guest ? -1 : 1) * (104 + 28 * sin(t * pi)),
      -38,
      scale,
      true,
    );
  }
  c.restore();
  // Brushed metal trading desk with a mechanical quote display.
  rect(-700, 263, 1400, 205, 0, gradient("#344461", "#0a1023", 260, 406), 8);
  rect(-680, 264, 1360, 8, 0, "#9bacc6");
  c.translate(0, 293 + 66 * (1 - ease(t * 6)));
  const color = guest ? "#ff947c" : "#69f6c9";
  rect(-406, -77, 812, 163, 27, gradient("#425977", "#152641", -77, 30), 9);
  rect(-395, -65, 790, 138, 21, "#060f1d", 4);
  for (const d of [-1, 1])
    for (let j = 0; j < 3; j++)
      rect(
        d * 363 - 5,
        -23 + j * 22,
        10,
        12,
        3,
        j === Math.floor(seconds * 4) % 3 ? cream : color,
      );
  type(hero, 0, 34, 91, color, 672, "Display", "center");
  c.restore();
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
