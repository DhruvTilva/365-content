// A sealed evidence card. Only the supplied hero is shown as evidence.
export function evidenceCard(c, s, t, cover) {
  const reveal = s.reading === "Reveal",
    question = s.reading === "Question";
  const accent = reveal ? "#65edc4" : question ? "#ffc86b" : "#88b5ff";
  const ease = (x) => 1 - (1 - Math.max(0, Math.min(x, 1))) ** 3;
  const open = reveal ? (cover ? 0 : ease((t - 0.19) / 0.34)) : 1;
  function box(x, y, w, h, r, color) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
  }
  function text(str, y, size, color, max) {
    c.fillStyle = color;
    c.font = size + "px Display";
    c.textAlign = "center";
    c.fillText(str, 0, y, max);
  }
  c.save();
  c.translate(501, 952 + 32 * (1 - ease(t * 5)));
  const halo = c.createRadialGradient(0, 0, 55, 0, 0, 555);
  halo.addColorStop(0, accent + "42");
  halo.addColorStop(1, accent + "00");
  box(-550, -550, 1100, 1100, 0, halo);
  for (let j = 0; j < 3; j++) {
    c.save();
    c.rotate(0.09 * Math.cos(t * 3 + j * 3));
    c.strokeStyle = accent + "46";
    c.lineWidth = 2;
    c.setLineDash([11, 22]);
    c.beginPath();
    c.arc(0, 0, 313 + j * 61, 0, 2 * Math.PI);
    c.stroke();
    c.restore();
  }
  c.rotate(-0.046 + 0.04 * ease(t * 4));
  box(-390, -264, 780, 550, 32, "#060c18");
  box(-386, -272, 772, 542, 30, "#25375b");
  box(-384, -270, 768, 538, 28, "#101c31");
  box(-148, -300, 296, 75, 15, accent);
  text(
    reveal
      ? open > 0.4
        ? "SOLVED"
        : "SEALED"
      : question
        ? "YOUR GUESS"
        : "CLUE",
    -246,
    39,
    "#0f1d31",
    258,
  );
  c.save();
  c.beginPath();
  c.roundRect(-336, -164, 672, 298, 17);
  c.clip();
  box(-336, -164, 672, 298, 17, "#f8f3e7");
  for (let y = -135; y < 134; y += 40) box(-336, y, 672, 2, 0, "#ddd8cb");
  text(
    s.hero,
    29,
    Math.min(138, 1050 / Math.max(1, s.hero.length)),
    "#10223a",
    604,
  );
  if (open < 1) {
    c.translate(-open * 680, 0);
    box(-337, -165, 675, 300, 0, "#293b5b");
    for (let j = -340; j < 380; j += 54) box(j, -165, 22, 300, 0, "#304466");
    text("?", 35, 152, accent, 220);
  }
  c.restore();
  for (let j = 0; j < 25; j++)
    box(-326 + 27 * j, 177, 12, 22, 3, j / 25 < t ? accent : "#31425f");
  c.restore();
}
