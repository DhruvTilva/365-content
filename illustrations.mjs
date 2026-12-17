import { locationFor } from "./story.mjs";

// Full-bleed 1080 × 1920 stage. All movement is computed at the shot's local time.
export function illustrate(c, s, i, t, seconds) {
  const place = locationFor(s),
    navy = "#101930",
    gold = "#ffca68",
    ivory = "#fff1d9",
    teal = "#44d4bd",
    coral = "#ff765f";
  const phase = seconds * 2,
    progress = t * t * (3 - 2 * t),
    sin = Math.sin;
  const shape = (color) => {
    c.fillStyle = color;
    c.fill();
  };
  function box(x, y, w, h, color, r = 0) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    shape(color);
  }
  function oval(x, y, w, h, color) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    shape(color);
  }
  function stroke(x, y, u, v, w, col) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
  function label(text, x, y, size, col, max = 670) {
    c.font = size + "px Display";
    c.textAlign = "center";
    c.fillStyle = col;
    c.fillText(text, x, y, max);
  }
  function gradient(a, b, ...colors) {
    const g = c.createLinearGradient(0, a, 0, b);
    colors.forEach((v, j) => g.addColorStop(j / (colors.length - 1), v));
    return g;
  }
  function skyline(y, scale, col) {
    for (let j = -3; j < 24; j++) {
      const h = (105 + Math.abs(sin(j * 43)) * 245) * scale,
        x = 67 * j;
      box(x, y - h, 66, h, col);
      if (j % 3 === 0) stroke(x + 28, y - h - 35, x + 28, y - h, 3, col);
      for (let k = 1; k < h / 30; k++)
        for (let l = 0; l < 3; l++)
          if (sin(k * 15 + l + j * 8) > 0.2)
            box(x + 9 + l * 17, y - h + k * 27, 8, 12, "#ffdc906b");
    }
  }
  function person(x, y, size, woman) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    const coat = woman ? "#b34252" : "#24426a";
    box(-40, -173, 33, 174, navy, 14);
    box(7, -173, 33, 174, navy, 14);
    c.rotate(0.016 * sin(phase + x));
    box(-58, -300, 116, 171, coat, [54, 54, 12, 12]);
    if (woman) {
      c.beginPath();
      c.moveTo(-49, -255);
      c.lineTo(43, -255);
      c.lineTo(81, -22);
      c.lineTo(-73, -22);
      shape("#ce524b");
      stroke(-70, -35, 75, -35, 8, gold);
      stroke(-42, -274, 58, -130, 27, gold);
    }
    box(-21, -330, 42, 57, "#e28b61", 20);
    oval(0, -342, 51, 57, "#efaa77");
    oval(0, -359, 53, 52, navy);
    if (woman) {
      oval(-42, -349, 28, 26, navy);
      oval(35, -321, 7, 10, gold);
    } else {
      oval(28, -392, 32, 19, navy);
      box(-53, -374, 98, 39, navy, 15);
    }
    stroke(-48, -256, -65, -139, 31, coat);
    stroke(46, -252, 60, -146, 30, coat);
    oval(-65, -134, 13, 18, "#d98960");
    oval(60, -142, 13, 18, "#d98960");
    c.restore();
  }
  const people = s.people ?? "Auto";
  const woman =
    people === "Woman" ||
    (people === "Auto" && /woman/.test(s.storyVoice || ""));
  const pair =
    people === "Pair" ||
    (people === "Auto" && ["Home", "Beach"].includes(place));
  const visible = people !== "None";
  c.save();
  c.translate(540, 940);
  c.scale(1 + 0.065 * progress, 1 + 0.065 * progress);
  c.translate(-540, -940);
  box(
    -100,
    -100,
    1300,
    2100,
    ["Office", "Train", "Factory", "Savings"].includes(place)
      ? gradient(0, 1160, navy, "#244e75", "#509298", "#f9d694")
      : ["Phone", "Evidence", "Receipt", "Calendar", "City"].includes(place)
        ? gradient(0, 1160, navy, "#252b59", "#585185", "#b56b87")
        : gradient(0, 1160, navy, "#35446c", "#ce766c", "#ffcc81"),
  );
  const sunX = (i % 2 ? 300 : 720) - 42 * progress;
  for (let j = 5; j > 0; j--)
    oval(sunX, 767, 80 + 40 * j, 80 + 40 * j, "#ffbd6715");
  oval(sunX, 767, 112, 112, "#fff1b3");
  for (let j = 0; j < 9; j++) {
    const x = ((j * 277 + seconds * 15) % 1300) - 120,
      y = 460 + j * 48;
    oval(x, y, 130, 6, "#ffd8a338");
    oval(x + 90, y - 16, 96, 4, "#ffd8a33a");
  }
  if (place === "Beach") {
    skyline(934, 0.26, "#704966");
    box(
      -100,
      930,
      1280,
      1000,
      gradient(930, 1510, "#e68d71", "#387589", "#172b50"),
    );
    for (let j = 0; j < 80; j++) {
      const x = ((j * 271) % 1200) - 60,
        y = 936 + ((j * 41) % 419);
      stroke(
        x + sin(phase + j) * 24,
        y,
        x + 66 + 32 * sin(j + phase),
        y,
        4,
        j % 3 ? "#ffe4bd55" : "#ffe4bdaa",
      );
    }
    for (let j = 0; j < 24; j++)
      oval(
        sunX + sin(j * 55 + phase) * 30,
        937 + j * 8,
        32 + 21 * sin(phase + j),
        3,
        "#ffdb92bc",
      );
    for (let j = 0; j < 3; j++) {
      const x = 134 + j * 105 + seconds * 20,
        y = 671 + sin(j) * 42;
      stroke(x - 19, y - 9 * sin(phase * 2 + j), x, y, 5, navy);
      stroke(x, y, x + 19, y - 9 * sin(phase * 2 + j), 5, navy);
    }
    box(-100, 1310, 1280, 650, navy);
    if (visible) person(496, 1314, 0.94, pair || woman);
    if (!/photo|tasveer|फोटो/i.test(s.caption + s.speech)) {
      if (pair) person(326, 1314, 1.07, false);
    } else {
      c.save();
      c.translate(500, 1070 - 55 * progress);
      c.rotate(-0.06 + 0.06 * progress);
      c.strokeStyle = navy;
      c.lineWidth = 30;
      c.beginPath();
      c.roundRect(-244, -240, 488, 550, 54);
      c.stroke();
      oval(0, 244, 25, 25, ivory);
      c.restore();
      if (t > 0.72 && t < 0.82)
        box(
          0,
          0,
          1080,
          1920,
          "rgba(255,255,255," + (0.85 * (0.82 - t)) / 0.1 + ")",
        );
    }
  } else {
    skyline(1060, 0.7, "#814f63");
    skyline(1140, 1.05, "#323453");
    box(-100, 1140, 1300, 900, navy);
    if (["Train", "Highway", "Factory", "City"].includes(place)) {
      if (place === "Factory") {
        for (let j = 0; j < 3; j++) {
          const x = 188 + j * 244;
          for (let k = 0; k < 7; k++) {
            let z = (k + seconds * 1.6) % 7;
            oval(x + z * 26, 690 - z * 38, 18 + z * 7, 16 + z * 4, "#f2d9be33");
          }
          box(x - 31, 690, 62, 410, "#773545");
          for (let k = 0; k < 3; k++)
            box(x - 31, 710 + k * 97, 62, 43, "#f2d9be");
          box(x - 162, 915, 261, 302, "#212e4d");
          for (let k = 0; k < 4; k++) box(x - 119 + k * 47, 966, 24, 104, gold);
        }
      }
      if (place === "Train" || place === "Highway") {
        const train = place === "Train";
        box(-100, 1180, 1300, 60, "#384161");
        for (let j = 0; j < 10; j++)
          box(((j * 165 + seconds * 285) % 1650) - 250, 1200, 106, 7, ivory);
        c.save();
        c.translate(
          train ? 200 + ((seconds * 195) % 590) : 520 - 150 * progress,
          1100 + 2 * sin(phase * 9),
        );
        for (let j = train ? -2 : 0; j <= (train ? 2 : 0); j++) {
          const x = j * 590;
          for (let dx of [-184, 178]) {
            oval(x + dx, 39, 53, 53, navy);
            oval(x + dx, 39, 29, 29, ivory);
            stroke(
              x + dx - 24 * Math.cos(phase * 4),
              39 + 24 * sin(phase * 4),
              x + dx + 24 * Math.cos(phase * 4),
              39 - 24 * sin(phase * 4),
              8,
              navy,
            );
          }
          box(x - 290, -212, 580, 251, train ? "#177897" : coral, 22);
          box(x - 290, -57, 580, 36, ivory);
          if (train)
            for (let k = 0; k < 6; k++)
              box(x - 262 + k * 90, -167, 66, 85, gold, 9);
          else {
            box(-388, -147, 171, 182, "#158782", 18);
            box(-368, -131, 116, 76, navy, 9);
            box(-396, -28, 28, 26, gold);
            label("TRANSPORT", 26, -106, 48, ivory, 360);
          }
        }
        c.restore();
      } else if (place === "City" && visible) {
        person(491, 1302, 1.02, woman);
        if (pair) person(690, 1302, 0.96, true);
      }
    } else if (["Home", "Office", "Shop"].includes(place)) {
      const home = place === "Home";
      for (let x of [65, 362, 659, 956]) box(x, 0, 23, 1180, navy);
      box(-20, 1105, 1150, 62, navy);
      box(-20, 500, 1150, 34, navy);
      for (let x of [193, 830]) {
        stroke(x, 0, x, 572, 6, navy);
        oval(x, 594, 57, 34, gold);
        box(x - 72, 551, 144, 44, navy, [45, 45, 4, 4]);
        oval(x, 604, 117, 121, "#ffbe5119");
      }
      if (place === "Shop") {
        for (let row = 0; row < 3; row++) {
          for (let j = 0; j < 9; j++) {
            let x = 83 + 103 * j,
              y = 707 + 139 * row;
            box(x, y, 73, 110, [gold, teal, coral][(j + row) % 3], 6);
            box(x, y + 24, 73, 33, ivory);
          }
          box(0, 816 + 139 * row, 1080, 26, navy);
        }
      } else {
        if (visible) person(home ? 347 : 594, 1260, 1.21, woman && !pair);
        if (pair) person(home ? 560 : 820, 1260, 1.07, true);
        if (!home) {
          box(113, 836, 365, 228, navy, 22);
          box(130, 850, 332, 189, "#245065", 9);
          for (let j = 0; j < 10; j++) {
            let h = 23 + j * 10 + 24 * sin(j * 2 + phase);
            box(151 + j * 30, 1022 - h, 17, h, teal);
          }
          box(268, 1060, 41, 85, navy);
        }
      }
      box(-50, 1148, 1200, 125, "#532f40");
      box(-50, 1148, 1200, 18, "#dc8559");
      oval(803, 1144, 70, 11, navy);
      box(759, 1065, 83, 83, ivory, 16);
      for (let j = 0; j < 3; j++)
        oval(
          797 + 9 * sin(phase + j),
          1040 - ((seconds * 40 + j * 29) % 95),
          9,
          14,
          "#ffffff55",
        );
    } else {
      c.save();
      c.translate(509, 943 + 8 * sin(phase));
      c.rotate(-0.046 + 0.055 * progress);
      if (place === "Phone") {
        box(-241, -351, 482, 706, navy, 62);
        box(-221, -326, 442, 654, "#e5f3f0", 50);
        box(-80, -317, 160, 32, navy, 24);
        label("PORTFOLIO", 0, -191, 31, "#47617a");
        label(s.hero, 0, -71, 82, navy, 387);
        for (let j = 0; j < 5; j++) box(-178, 21 + j * 35, 355, 2, "#c6dcd9");
        box(-181, 207, 362, 55, "#c6dcd9", 24);
        box(-181, 207, 362 * progress, 55, teal, 24);
      } else if (place === "Savings") {
        for (let j = 0; j < 2; j++) {
          const x = j * 352 - 175;
          box(x - 146, -110, 292, 329, "#1e394e", 32);
          box(x - 146, -110, 292, 41, teal, 15);
          for (let k = 0; k < 9; k++)
            box(x - 92, 179 - k * 23, 184, 21, k % 2 ? "#fb9d40" : gold, 10);
          oval(x, -252 + 282 * ((t * 2 + j / 2) % 1), 53, 53, gold);
          label("₹", x, -232 + 282 * ((t * 2 + j / 2) % 1), 55, navy);
        }
        label(s.hero, 0, 320, 72, ivory);
      } else if (place === "Calendar") {
        box(-356, -269, 712, 543, ivory, 38);
        box(-356, -269, 712, 116, coral, [38, 38, 0, 0]);
        label(s.hero, 0, -188, 62, navy);
        for (let x of [-250, 250]) box(x - 12, -309, 24, 76, navy, 10);
        for (let j = 0; j < 30; j++)
          label(
            String(j + 1),
            -273 + (j % 7) * 91,
            -78 + Math.floor(j / 7) * 74,
            38,
            navy,
          );
        c.strokeStyle = "#d94339";
        c.lineWidth = 9;
        c.beginPath();
        c.arc(0, 56, 42, -1.57, -1.57 + 6.28 * (1 - progress));
        c.stroke();
      } else {
        box(-323, -323, 646, 650, ivory, 16);
        label(place === "Evidence" ? "EVIDENCE" : "TOTAL", 0, -221, 42, navy);
        for (let j = 0; j < 5; j++) {
          box(-247, -146 + j * 54, 191 + 67 * sin(j), 18, "#cdbca6", 8);
          box(109, -146 + j * 54, 124, 18, "#a39686", 8);
        }
        box(-241, 149, 486, 4, navy);
        label(s.hero, 0, 257, 84, navy, 528);
        if (place === "Evidence") {
          const x = 170 - 350 * progress;
          stroke(x, 32, x + 98, 156, 31, navy);
          oval(x, -34, 117, 117, navy);
          oval(x, -34, 99, 99, "#b3dbdd");
          box(x - 77, -44, 154, 22, "#256973", 9);
        }
      }
      c.restore();
    }
  }
  c.restore();
  box(0, 0, 1080, 690, gradient(0, 689, "#080f24fa", "#080f24bd", "#080f2400"));
  box(0, 1170, 1080, 750, gradient(1170, 1770, "#08102500", "#081025eb", navy));
}
