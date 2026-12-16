// Only check explicit binary equations. Text and source values still require editorial verification.
export function calculations(plan) {
  const texts = [
    ...plan.claims.flatMap((c) => [c.text, c.evidence]),
    ...plan.scenes.flatMap((s) => [s.caption, s.hero]),
    plan.caption,
  ];
  const found = new Map();
  for (let s of texts) {
    for (let m of s
      .replace(/[₹,]/g, "")
      .matchAll(
        /(-?\d+(?:\.\d+)?)\s*([×*x+÷/−-])\s*(-?\d+(?:\.\d+)?)\s*=\s*(-?\d+(?:\.\d+)?)(%?)/g,
      )) {
      const [, a, op, b, out, pct] = m;
      const n =
        op === "+"
          ? Number(a) + Number(b)
          : ["-", "−"].includes(op)
            ? a - b
            : ["/", "÷"].includes(op)
              ? a / b
              : a * b;
      const calculated = n * (pct ? 100 : 1),
        decimals = out.split(".")[1]?.length || 0;
      found.set(m[0], {
        expression: m[0],
        calculated,
        ok:
          Number.isFinite(calculated) &&
          Math.abs(calculated - Number(out)) < 0.5 * 10 ** -decimals,
      });
    }
  }
  return [...found.values()];
}
