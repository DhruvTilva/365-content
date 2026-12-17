import { evidenceCard } from "./mystery.mjs";
import { illustrate } from "./illustrations.mjs";
import { demoImage } from "./screenshots.mjs";
import { castPanel, exchange } from "./presenters.mjs";
import { castFor, guestLine, dialogue } from "./series.mjs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { blue, dark, light, backdrop, wordmark } from "./brand.mjs";

const clamp = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => 1 - (1 - clamp(x)) ** 4;
export async function stage(p, s, i, w) {
  const cv = createCanvas(w, (w * 16) / 9),
    c = cv.getContext("2d");
  const file = demoImage(p, s);
  const img = file ? await loadImage("data/" + file) : null;
  const art = s.kind === "illustration";
  const bright =
    s.kind !== "clue" &&
    !art &&
    (p.style === "Paper" ||
      (p.style === "Auto" && [1, 3].includes(p.series) && i % 2 === 1));
  const cast = castFor(p, s, i);
  const theme = bright && !cast ? light : dark,
    { bg, ink, mid, link } = theme;
  const accent =
    !p.color || p.color.toLowerCase() === "#65edc4" ? blue : p.color;
  const red = bright ? "#B92326" : "#FF736A";

  const bear = dialogue(p) ? guestLine(p, s) : /[?？]$/.test(s.speech.trim());
  const plate = art ? null : cast ? exchange(w, bear) : backdrop(w, bright);
  const box = (x, y, a, b, col) => {
    c.fillStyle = col;
    c.fillRect(x, y, a, b);
  };
  function line(x, y, u, v, col, width = 2) {
    c.strokeStyle = col;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function dot(x, y, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function type(
    str,
    x,
    y,
    size,
    color = ink,
    max = 845,
    font = "Body",
    align = "left",
  ) {
    c.font = size + "px " + font;
    if (c.measureText(str).width > max) {
      size *= max / c.measureText(str).width;
      c.font = size + "px " + font;
    }
    if (size < 23)
      throw Error("Shorten scene " + (i + 1) + " text: " + str.slice(0, 30));
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(str, x, y, max);
  }
  function wrap(str, size, width) {
    c.font = size + "px Display";
    const out = [""];
    for (const word of str.split(" ")) {
      let v = (out.at(-1) + " " + word).trim();
      if (c.measureText(v).width > width && out.at(-1)) out.push(word);
      else out[out.length - 1] = v;
    }
    return out;
  }
  const D = s.points,
    n = D.length,
    lo = Math.min(0, ...D.map((d) => d.value)),
    hi = Math.max(0, ...D.map((d) => d.value)),
    span = hi - lo || 1;
  return (
    t,
    caption = s.caption,
    cover = false,
    cueAge = 12,
    seconds = t * s.seconds,
    open = 0,
    round = 0,
    peak,
  ) => {
    c.save();
    c.scale(w / 1080, w / 1080);
    if (art) illustrate(c, s, i, t, seconds);
    else if (cast)
      c.drawImage(
        plate,
        -100 + (bear ? 1 : -1) * 80 * (t - 0.5),
        0,
        1280,
        1920,
      );
    else c.drawImage(plate, 0, 0, 1080, 1920);
    const a = ease(t * 4),
      b = ease((t - 0.045) * 2.7),
      pulse = Math.sin(t * 5),
      cx = 494;
    wordmark(c, 84, 230, 44, theme, 0.5 + 0.5 * pulse);
    if (s.badge?.trim()) {
      c.save();
      c.font = "34px Brand";
      const width = Math.min(460, Math.ceil(c.measureText(s.badge).width) + 52);
      c.fillStyle = theme === light ? "#dbeafe" : "#172b52";
      c.beginPath();
      c.roundRect(920 - width, 181, width, 64, 32);
      c.fill();
      c.fillStyle = theme === light ? "#153c94" : "#b9d6ff";
      c.textAlign = "center";
      c.fillText(s.badge, 920 - width / 2, 225, width - 48);
      c.restore();
    }
    let size = i === 0 ? 124 : 108,
      words = wrap(s.title, size, 840);
    while (words.length > 2 && size > 46) {
      size -= 4;
      words = wrap(s.title, size, 840);
    }
    if (words.length > 2) throw Error("Headline too long");
    words.forEach((v, k) => {
      const y = words.length === 1 ? 474 : 416 + k * size;
      const enter = cover ? 1 : 0.54 + 0.46 * ease((t - k * 0.025) * 6);
      c.save();
      c.beginPath();
      c.rect(68, y - size, 880, size * 1.23);
      c.clip();
      type(
        v,
        80,
        y + (1 - enter) * size * 0.64,
        size,
        k === 1 ? link : ink,
        840,
        "Display",
      );
      c.restore();
    });
    // A quick ink stroke settles below the headline.
    const markY = words.length === 1 ? 520 : 456 + size;
    line(86, markY, 86 + 158 * a, markY, accent, 10);
    c.save();
    c.translate(cx, 965 + (1 - a) * 28);
    let zoom = 0.918 + 0.06 * b + 0.044 * t;
    c.scale(zoom, zoom);
    c.translate(-cx, -965);
    if (art) {
      /* painted beneath titles */
    } else if (s.kind === "clue") {
      evidenceCard(c, s, t, cover);
    } else if (cast) {
      castPanel(c, p, s, i, cover, t, seconds, open, type, round, peak);
    } else if (i === 0 && s.kind === "dial" && p.series === 3) {
      for (let j of [-1, 1]) {
        let x = cx + j * (36 + 151 * b),
          y = 945 + 55 * j * Math.sin(t * 5);
        // The two faces turn away from each other as they separate.
        c.save();
        c.translate(x, y);
        c.scale(0.38 + 0.61 * b + 0.04 * pulse, 1);
        c.rotate(j * (0.36 * (1 - b) + 0.075 * Math.cos(6 * t)));
        x = 0;
        y = 0;
        for (let depth = 18; depth > 0; depth -= 3)
          dot(-j * depth, depth / 2, 214, j > 0 ? "#153BA5" : "#A87522");
        dot(x, y, 222, bg);
        dot(x, y, 215, j > 0 ? accent : "#eac36c");
        dot(x, y, 198, bg);
        dot(x, y, 191, j > 0 ? accent : "#eac36c");
        type(
          "₹",
          x,
          y + 75,
          229,
          j > 0 ? "#ffffff" : bg,
          250,
          "Body",
          "center",
        );
        c.restore();
      }
      type(s.hero, cx, 1330, 100, ink, 730, "Display", "center");
    } else if (i === 0 && s.kind === "dial" && p.series === 4) {
      // A moving lens enlarges the clue without inventing market data.
      const x = cx + 145 * Math.sin(5 * t) * (1 - b * 0.7),
        y = 946 + 22 * pulse;
      for (let j = -3; j <= 3; j++)
        type(
          s.hero,
          cx,
          980 + 98 * j,
          100,
          mid + "36",
          800,
          "Display",
          "center",
        );
      line(x + 163, y + 166, x + 310, y + 310, accent, 78);
      dot(x, y, 260, accent);
      dot(x, y, 243, bg);
      c.save();
      c.beginPath();
      c.arc(x, y, 237, 0, Math.PI * 2);
      c.clip();
      type(s.hero, cx, y + 49, 160, ink, 432, "Display", "center");
      c.restore();
    } else if (i === 0 && s.kind === "dial" && p.series === 2) {
      // Expanding focus brackets lead into the live product walkthrough.
      for (let j = 3; j >= 0; j--) {
        const r = 212 + j * 43 + 16 * Math.sin(t * 6 - j * 0.6);
        c.strokeStyle = accent + (j ? "45" : "ed");
        c.lineWidth = j ? 3 : 8;
        c.beginPath();
        c.arc(cx, 941, r, t * 2 + j, t * 2 + j + Math.PI * (0.3 + b * 1.55));
        c.stroke();
      }
      type(s.hero, cx, 984, 115, ink, 536, "Display", "center");
      c.save();
      c.translate(805 - 135 * b, 1250 - 142 * b + 12 * pulse);
      c.rotate(-0.21);
      c.fillStyle = ink;
      c.strokeStyle = bg;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(20, 145);
      c.lineTo(57, 103);
      c.lineTo(102, 166);
      c.lineTo(134, 143);
      c.lineTo(90, 83);
      c.lineTo(141, 66);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    } else if (img && p.series === 1) {
      // Uploaded artwork stays inside the portrait safe area. Follow the focal point.
      const [fx, fy] = s.focus,
        scale = Math.min(879 / img.width, 727 / img.height);
      const width = img.width * scale,
        height = img.height * scale,
        push = 0.09 * t;
      c.save();
      c.translate(cx - width / 2, 947 - height / 2);
      c.beginPath();
      c.roundRect(0, 0, width, height, 24);
      c.clip();
      c.drawImage(
        img,
        -fx * width * push,
        -fy * height * push,
        width * (1 + push),
        height * (1 + push),
      );
      c.restore();
    } else if (img) {
      const [fx, fy] = s.focus,
        zoom = 1 + 1.4 * ease(t * 0.95);
      const size = Math.min(866 / img.width, 585 / img.height);
      const W = img.width * size,
        H = img.height * size;
      const dx = (W - W * zoom) * fx,
        dy = (H - H * zoom) * fy;
      c.save();
      c.translate(cx - W / 2, 932 - H / 2);
      c.beginPath();
      c.roundRect(0, 0, W, H, 18);
      c.clip();
      c.drawImage(img, dx, dy, W * zoom, H * zoom);
      const x = W * fx,
        y = H * fy;
      c.strokeStyle = "#6396ff";
      c.lineWidth = 6;
      c.beginPath();
      c.arc(x, y, 56 + 7 * pulse, 0, Math.PI * 2);
      c.stroke();
      if (p.series === 2) {
        c.translate(
          x + 98 * (1 - ease(t * 1.7)),
          y + 110 * (1 - ease(t * 1.7)),
        );
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(21, 74);
        c.lineTo(36, 49);
        c.lineTo(65, 48);
        c.closePath();
        c.fillStyle = "white";
        c.strokeStyle = "#153778";
        c.stroke();
        c.fill();
      }
      c.restore();
      type(s.hero, cx, 1310, 53, link, 820, "Display", "center");
    } else if ((s.kind === "line" || s.kind === "candles") && n) {
      const high = Math.max(...D.map((d) => d.high ?? d.value)),
        low = Math.min(...D.map((d) => d.low ?? d.value));
      const y = (v) => 1150 - (320 * (v - low)) / (high - low || 1);
      type(s.hero, 84, 721, 85, accent, 810, "Display");
      for (let k = 0; k <= 4; k++)
        line(84, 830 + k * 80, 923, 830 + k * 80, mid + "60");
      const step = 790 / n,
        x = (j) => 104 + step * (j + 0.5);
      D.forEach((d, j) => {
        let z = ease((t - (0.42 * j) / n) * 4),
          col = d.value >= d.open ? accent : red;
        if (s.kind === "candles") {
          line(
            x(j),
            y(d.low),
            x(j),
            y(d.low) + (y(d.high) - y(d.low)) * z,
            col,
            5,
          );
          box(
            x(j) - step * 0.2,
            y(d.open),
            step * 0.4,
            (y(d.value) - y(d.open)) * z || 3,
            col,
          );
        } else {
          if (j)
            line(
              x(j - 1),
              y(D[j - 1].value),
              x(j - 1) + step * z,
              y(D[j - 1].value) * (1 - z) + y(d.value) * z,
              accent,
              7,
            );
          dot(x(j), y(d.value), 12 * z, accent);
        }
        type(d.label, x(j), 1280, 32, mid, step - 10, "Body", "center");
        type(
          String(d.value),
          x(j),
          1220,
          40,
          ink,
          step - 8,
          "Display",
          "center",
        );
      });
    } else if (
      s.kind === "split" &&
      p.series === 3 &&
      s.hero.includes("₹") &&
      n === 2 &&
      D.every(
        (d) => Number.isInteger(d.value) && d.value > 0 && d.value < 1000000,
      ) &&
      s.hero.replace(/\s/g, "") ===
        "₹" +
          (D[0].value + D[1].value) +
          "→₹" +
          D[0].value +
          "+₹" +
          D[1].value &&
      /split/i.test(s.title)
    ) {
      // A single face separates into two. Use only the supplied amounts.
      const split = ease((t - 0.245) * 2.55);
      const spin = Math.abs(Math.cos(Math.PI * split));
      for (const j of [-1, 1]) {
        if (j === 1 && split === 0) continue;
        c.save();
        c.translate(
          cx + j * 213 * split,
          944 -
            Math.sin(Math.PI * split) * 105 +
            42 * Math.sin(3 * Math.PI * split) * (1 - split),
        );
        c.rotate(j * (0.14 * split + 0.06 * Math.sin(6 * t)));
        c.scale((1 - 0.28 * split) * (0.1 + 0.9 * spin), 1 - 0.28 * split);
        for (let y = 20; y > 0; y -= 2)
          dot(0, y, 260, y % 4 ? "#a95919" : "#874316");
        const foil = c.createLinearGradient(-200, -240, 180, 260);
        for (const [v, col] of [
          [0, "#fff6aa"],
          [0.27, "#ffc442"],
          [0.45, "#fff2ad"],
          [0.79, "#eda026"],
          [1, "#ffd878"],
        ])
          foil.addColorStop(v, col);
        dot(0, 0, 260, foil);
        dot(0, 0, 242, "#984409");
        dot(0, 0, 235, foil);
        for (let k = 0; k < 64; k++) {
          const angle = (k * Math.PI) / 32;
          dot(217 * Math.cos(angle), 217 * Math.sin(angle), 5, "#ab5c13");
        }
        const value =
          split < 0.5 ? D[0].value + D[1].value : D[j === -1 ? 0 : 1].value;
        type("₹" + value, 0, 50, 142, "#532911", 385, "Display", "center");
        c.restore();
      }
      type(s.hero, cx, 1300, 70, ink, 825, "Display", "center");
    } else if (
      s.kind === "bars" &&
      n === 2 &&
      /^shares$/i.test(s.hero) &&
      D.every((d) => Number.isInteger(d.value) && d.value > 0 && d.value <= 25)
    ) {
      D.forEach(({ value, label }, j) => {
        const x = 287 + j * 428;
        type(label, x, 728, 42, mid, 366, "Brand", "center");
        type(
          String(value),
          x,
          859,
          132,
          j ? "#24b88e" : link,
          367,
          "Display",
          "center",
        );
        for (let k = 0; k < value; k++) {
          const reveal = ease((t - j * 0.21 - k * 0.016) * 6);
          if (reveal === 0) continue;
          c.save();
          c.translate(
            x + ((k % 5) - 2) * 73,
            1226 - 72 * Math.floor(k / 5) - 260 * (1 - reveal) ** 2,
          );
          c.scale(reveal, reveal);
          dot(0, 4, 30, "#985319");
          dot(0, 0, 30, "#ffcd59");
          dot(0, 0, 24, "#bf711a");
          dot(0, 0, 22, "#ffdb78");
          type("₹", 0, 10, 29, "#723d0e", 40, "Brand", "center");
          c.restore();
        }
      });
      type(s.hero, cx, 1343, 52, ink, 800, "Display", "center");
    } else if (s.kind === "bars" && n) {
      type(s.hero, 82, 736, 104, accent, 830, "Display");
      const width = 820 / n,
        base = 850 + (310 * hi) / span;
      line(85, base, 925, base, mid);
      D.forEach(({ value: v, label }, j) => {
        let x = 92 + j * width,
          ht = ((310 * v) / span) * ease((t - j * 0.035) * 2.5),
          col = v < 0 ? red : accent;
        box(x, base, width - 24, -ht, col);
        type(
          String(v),
          x,
          base - ht + (v < 0 ? 50 : -18),
          45,
          ink,
          width - 24,
          "Display",
        );
        type(label, x, 1280, 34, mid, width - 18);
      });
    } else if (s.kind === "timeline" && n) {
      line(125, 660, 125, 1250, mid + "60", 3);
      line(125, 660, 125, 660 + 590 * b, accent, 5);
      D.forEach(({ label, value }, j) => {
        let y = 705 + j * (520 / Math.max(n - 1, 1)),
          z = ease((t - j * 0.06) * 3);
        dot(125, y, 13, accent);
        type(String(value), 170, y + 15, 60, accent, 190, "Display");
        type(label, 400 + 70 * (1 - z), y + 12, 42, ink, 505);
      });
    } else if (s.kind === "tiles" && n) {
      D.forEach(({ value, label }, j) => {
        let x = 84 + (j % 2) * 430,
          y = 663 + Math.floor(j / 2) * 200,
          col = value < 0 ? red : accent;
        box(x, y, 413 * ease((t - j * 0.04) * 3), 182, col + "26");
        box(x, y, 6, 182, col);
        type(label, x + 24, y + 54, 34, ink, 365);
        type(String(value), x + 24, y + 146, 78, col, 356, "Display");
      });
    } else if (s.kind === "split") {
      for (let j = 0; j < 2; j++) {
        c.save();
        c.translate(cx + (j ? 1 : -1) * 212 * b, 951);
        c.rotate((j ? 1 : -1) * (0.04 + 0.16 * (1 - b) + 0.02 * pulse));
        box(-183, -219, 366, 438, j ? accent : ink);
        const cardText = j ? "#FFFFFF" : bg;
        box(-149, -180, 70, 10, cardText);
        type(D[j]?.label || "PART " + (j + 1), -150, -74, 42, cardText, 305);
        type(
          String(D[j]?.value ?? ""),
          -150,
          105,
          126,
          cardText,
          303,
          "Display",
        );
        c.restore();
      }
      type(s.hero, cx, 1295, 62, ink, 820, "Display", "center");
    } else if (i === p.plan.scenes.length - 1 || i % 4 === 3) {
      for (let j = 0; j < 26; j++) {
        c.beginPath();
        for (let x = -20; x < 1120; x += 12) {
          let y =
            1105 +
            j * 9 +
            Math.sin(x * 0.007 + 4 * t + j * 0.08) * 60 +
            Math.sin(x * 0.011 - 5 * t) * 28;
          if (x < 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.strokeStyle = accent + (j % 4 ? "65" : "bd");
        c.lineWidth = 2;
        c.stroke();
      }
      type(s.hero, cx, 975, 192, ink, 810, "Display", "center");
      line(95, 712, 95 + 825 * b, 712, accent, 5);
    } else if (i % 4 === 0) {
      c.save();
      c.translate(cx, 955);
      c.rotate(-0.14 + 0.05 * t);
      for (let j = -3; j <= 3; j++) {
        if (j === 0) continue;
        type(
          s.hero,
          Math.sign(j) * ((1 - a) * 200 + Math.sin(t * 3 + j) * 46),
          j * 100 + 32,
          110,
          ink + (Math.abs(j) > 1 ? "18" : "30"),
          745,
          "Display",
          "center",
        );
      }
      box(-434, -82, 868 * b, 172, accent);
      type(s.hero, 0, 51, 146, "#ffffff", 786, "Display", "center");
      c.restore();
    } else {
      const R = 320 + 14 * pulse;
      for (let k = 0; k < 120; k++) {
        let ang = (k * Math.PI) / 60 + t * (i % 2 ? -0.22 : 0.22),
          r = R + (k % 5 ? 14 : 36);
        line(
          cx + R * Math.cos(ang),
          955 + R * Math.sin(ang),
          cx + r * Math.cos(ang),
          955 + r * Math.sin(ang),
          k / 120 < b ? accent : mid + "66",
          k % 5 ? 2 : 5,
        );
      }
      const num = s.hero.match(/^(-?[0-9]+(?:\.\d+)?)(%?)$/);
      let v =
        num && t < 0.5
          ? (+num[1] * ease(2 * t)).toFixed(num[1].split(".")[1]?.length || 0) +
            num[2]
          : s.hero;
      type(
        v,
        cx,
        1010,
        180 + 15 * b,
        s.hero.startsWith("-") ? red : ink,
        594,
        "Display",
        "center",
      );
    }
    c.restore();
    if (!cover) {
      // Keep the announcement number with its label when wrapping the first caption.
      if (s.announcement)
        caption = caption.replace(/number (\d+)/, "number\u00a0$1");
      let cap = 74,
        lines = wrap(caption, cap, 810);
      while (lines.length > 2 && cap > 42) lines = wrap(caption, --cap, 810);
      if (lines.length > 3) throw Error("Shorten caption in scene " + (i + 1));
      const reveal = ease(cueAge / 5);
      c.save();
      c.translate(cx, 1490 + (1 - reveal) * 20);
      const scale = 0.966 + 0.034 * reveal;
      c.scale(scale, scale);
      lines.forEach((v, k) => {
        const y = (k - (lines.length - 1) / 2) * cap * 1.1 + cap * 0.34;
        type(
          v,
          0,
          y,
          cap,
          k === lines.length - 1 && lines.length > 1 ? link : ink,
          810,
          "Display",
          "center",
        );
      });
      c.restore();
    }
    // Cut on the voice. Use a short diagonal sweep only at major changes.
    const transition = p.series === 0 ? s.storyEnd : i % 3 === 2;
    if (!cover && transition && i + 1 < p.plan.scenes.length && t > 0.96) {
      c.save();
      c.translate(-380 + 1950 * ((t - 0.96) / 0.04), 960);
      c.rotate(0.17);
      box(-220, -1100, 270, 2200, accent);
      box(72, -1100, 12, 2200, ink);
      c.restore();
    }
    c.restore();
    return cv;
  };
}
