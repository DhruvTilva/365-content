import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import fs from "node:fs";

for (const [name, weight] of [
  ["Body", 500],
  ["Brand", 700],
  ["Display", 800],
]) {
  if (
    !GlobalFonts.registerFromPath(
      "node_modules/@fontsource/dm-sans/files/dm-sans-latin-" +
        weight +
        "-normal.woff",
      name,
    )
  )
    throw Error("Missing DM Sans " + weight);
}
export const blue = "#2563EB",
  green = "#22C55E";
import {outroFrames} from "./runtime.mjs";
export {outroFrames};
export const light = {
  bg: "#F9F7EF",
  ink: "#080D19",
  mid: "#334155",
  link: "#1D4ED8",
};
export const dark = {
  bg: "#08090E",
  ink: "#F1F5F9",
  mid: "#A8B8CC",
  link: "#6798FF",
};
const clamp = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => 1 - (1 - clamp(x)) ** 4;
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function backdrop(w, bright) {
  const base = createCanvas(w, (w * 16) / 9),
    c = base.getContext("2d");
  c.scale(w / 1080, w / 1080);
  c.fillStyle = bright ? light.bg : dark.bg;
  c.fillRect(0, 0, 1080, 1920);
  glow(c, 540, 900, 835, bright ? "#2563EB15" : "#2563EB27");
  c.fillStyle = bright ? "#33415529" : "#6798FF30";
  c.beginPath();
  for (let x = 12; x < 1080; x += 48)
    for (let y = 10; y < 1920; y += 48) {
      c.moveTo(x + 1.8, y);
      c.arc(x, y, 1.8, 0, Math.PI * 2);
    }
  c.fill();
  return base;
}
export function wordmark(c, x, y, size, theme, pulse = 0, center = false) {
  c.save();
  c.font = size + "px Brand";
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  const first = c.measureText("Terminal").width - 0.025 * size;
  const width = first + c.measureText("365").width + 0.52 * size;
  if (center) x -= width / 2;
  const dot = x + 0.12 * size,
    base = y - 0.34 * size;
  glow(c, dot, base, size * (0.32 + 0.12 * pulse), "#22C55E66");
  c.fillStyle = green;
  c.beginPath();
  c.arc(dot, base, size * (0.105 + 0.012 * pulse), 0, Math.PI * 2);
  c.fill();
  c.fillStyle = theme.ink;
  c.fillText("Terminal", x + 0.52 * size, y);
  c.fillStyle = blue;
  c.fillText("365", x + 0.52 * size + first, y);
  c.restore();
}
// Vertical version of the tour's rush through the dashboard and luminous logo reveal.
export function closing(w, bright, panels) {
  const cv = createCanvas(w, (w * 16) / 9),
    c = cv.getContext("2d");
  const theme = bright ? light : dark;
  const plate = createCanvas(w, (w * 16) / 9),
    b = plate.getContext("2d");
  b.scale(w / 1080, w / 1080);
  b.fillStyle = theme.bg;
  b.fillRect(0, 0, 1080, 1920);
  glow(b, 540, 820, 760, bright ? "#2563EB1D" : "#2563EB29");
  const floor = b.createLinearGradient(0, 1130, 0, 1860);
  floor.addColorStop(0, theme.bg);
  floor.addColorStop(0.13, bright ? "#F9F7EF88" : "#08090E66");
  floor.addColorStop(1, theme.bg);
  b.strokeStyle = bright ? "#47556924" : "#5080FB38";
  b.lineWidth = 1.5;
  b.beginPath();
  for (let j = -22; j <= 22; j++) {
    b.moveTo(540 + 12 * j, 1130);
    b.lineTo(540 + j * 270, 1920);
  }
  for (let j = 1; j <= 25; j++) {
    let y = 1130 + 1.45 * j * j;
    b.moveTo(0, y);
    b.lineTo(1080, y);
  }
  b.stroke();
  b.fillStyle = floor;
  b.fillRect(0, 1130, 1080, 790);
  return (f) => {
    const t = f / 30,
      burst = Math.exp(-(((t - 0.56) / 0.144) ** 2)),
      reveal = ease((t - 0.48) / 0.49);
    c.save();
    c.scale(w / 1080, w / 1080);
    c.drawImage(plate, 0, 0, 1080, 1920);
    if (t < 0.68) {
      const rush = clamp(t / 0.68) ** 4;
      c.save();
      c.globalAlpha = (1 - clamp((t - 0.32) / 0.32)) * 0.96;
      c.translate(540, 925);
      c.scale(1 + 2.7 * rush, 1 + 2.7 * rush);
      for (let i = 0; i < panels.length; i++) {
        let x = ((i % 2) - 0.5) * 461,
          y = (Math.floor(i / 2) - 1) * 396;
        c.save();
        c.translate(x, y);
        c.rotate((i % 2 ? 1 : -1) * (0.024 + 0.085 * rush));
        c.fillStyle = bright ? "#FFFDF8" : "#0F1117";
        c.shadowColor = "#060D2C39";
        c.shadowBlur = 22;
        c.shadowOffsetY = 12;
        c.beginPath();
        c.roundRect(-220, -182, 440, 364, 20);
        c.fill();
        c.shadowBlur = 0;
        c.shadowColor = "transparent";
        c.clip();
        const a = panels[i];
        c.drawImage(
          a,
          0,
          a.height * 0.3,
          a.width,
          (a.width * 364) / 440,
          -220,
          -182,
          440,
          364,
        );
        c.restore();
      }
      c.restore();
    }
    c.save();
    c.globalAlpha = burst;
    glow(c, 540, 882, 905, bright ? "#FFFFFFFA" : "#5B95FFBF");
    c.translate(540, 890);
    c.scale(1, 0.052);
    glow(c, 0, 0, 630, "#96BAFFEF");
    c.restore();
    c.save();
    c.globalAlpha = reveal;
    c.translate(530, 899 + 32 * (1 - reveal));
    const scale = 0.81 + 0.18 * reveal + 0.018 * t;
    c.scale(scale, scale);
    wordmark(c, 0, 0, 132, theme, 0.5 + 0.5 * Math.cos(t * 5.8), true);
    c.restore();
    const trace = Math.sin(Math.PI * clamp((t - 0.53) / 0.79));
    c.fillStyle = blue;
    c.fillRect(540 - 270 * trace, 927, 540 * trace, 4);
    c.textAlign = "center";
    for (const [str, start, y, size, color, font] of [
      [
        "Everything the market is trying to tell you.",
        0.86,
        1011,
        41,
        theme.mid,
        "Body",
      ],
      ["terminal365.in", 1.15, 1086, 39, theme.link, "Brand"],
    ]) {
      const a = ease((t - start) / 0.48);
      c.globalAlpha = a;
      c.fillStyle = color;
      c.font = size + "px " + font;
      c.fillText(str, 530, y + (1 - a) * 30, 878);
    }
    c.globalAlpha = clamp((t - 2.46) / 0.28) * 0.93;
    c.fillStyle = theme.bg;
    c.fillRect(0, 0, 1080, 1920);
    c.restore();
    return cv;
  };
}
// Original short two-note signature. No music or audio copied from the product tour.
export function chime(file) {
  const hz = 48000,
    frames = Math.round((outroFrames * hz) / 30),
    buf = Buffer.alloc(frames * 2 + 44);
  buf.write("RIFF");
  buf.writeUInt32LE(buf.length - 8, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(hz, 24);
  buf.writeUInt32LE(hz * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(frames * 2, 40);
  let seed = 21,
    noise = 0;
  for (let i = 0; i < frames; i++) {
    const t = i / hz,
      s = t - 0.52;
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    noise = 0.92 * noise + 0.08 * (seed / 2147483648 - 1);
    let a = noise * 0.22 * Math.exp(-(((t - 0.45) / 0.184) ** 2));
    if (s > 0)
      a +=
        0.21 *
        Math.sin(2 * Math.PI * (66 * s + 2.1 * (1 - Math.exp(-28 * s)))) *
        Math.exp(-7 * s) *
        clamp(s * 170);
    for (const [start, f, g] of [
      [0.56, 329.63, 0.085],
      [0.56, 493.88, 0.065],
      [0.82, 659.25, 0.092],
      [1.12, 987.77, 0.043],
    ]) {
      const u = t - start;
      if (u > 0)
        a +=
          g *
          clamp(u * 90) *
          Math.exp(-3 * u) *
          (Math.sin(2 * Math.PI * f * u) +
            0.24 * Math.sin(4.01 * Math.PI * f * u));
    }
    buf.writeInt16LE(
      Math.round(32767 * a * clamp((frames - i) / 8000)),
      44 + 2 * i,
    );
  }
  fs.writeFileSync(file, buf);
}
