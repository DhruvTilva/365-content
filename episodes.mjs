import { randomUUID } from "node:crypto";
import { brief, checkSteps, plan, validate } from "./creative.mjs";

export async function generateDraft(request, write, signal, progress) {
  let feedback = "";
  for (;;) {
    signal.throwIfAborted();
    const result = await write(feedback + request);
    signal.throwIfAborted();
    progress("Validating storyboard");
    const parts = Array.isArray(result?.parts) ? result.parts : [result];
    const errors = parts.flatMap((part, i) => {
      const check = plan.shape.claims.safeParse(part?.claims);
      if (check.success) return [];
      return check.error.issues.map(
        ({ path }) =>
          "Part " +
          (i + 1) +
          ", claim " +
          ((path[0] ?? 0) + 1) +
          ", field " +
          (path[1] ?? "claims"),
      );
    });
    if (!errors.length) return result;
    if (feedback)
      throw Error(
        "The writer still returned incomplete claim details after one automatic retry. " +
          errors[0] +
          ". Check the supporting details in the research notes, then retry.",
      );
    progress("Rechecking claims");
    feedback =
      "Regenerate the complete storyboard. The last draft failed these checks: " +
      errors.slice(0, 12).join(" | ") +
      ". Check the claims against the research notes. Keep fictional examples separate from real claims. If evidence is unavailable, return a specific needs message. Do not request links.\n";
  }
}

export function checkOpening(first, i) {
  if (
    first?.intro !== true ||
    first.speaker !== "Host" ||
    first.kind !== "dial"
  )
    throw Error(
      "Missing spoken topic introduction in part " +
        (i + 1) +
        ". Retry generation.",
    );
}

// Validate the whole set before saving or exporting the first video.
export function episodes(p, result, requireSplit = false) {
  const multiple = result?.parts !== undefined;
  const plans = multiple ? result.parts : [result];
  if (requireSplit && !multiple)
    throw Error("The writer did not split the long story. Retry generation.");
  if (
    multiple &&
    (p.series === 0 ||
      p.audio ||
      p.batchId ||
      !Array.isArray(plans) ||
      plans.length < 2 ||
      plans.length > 12)
  )
    throw Error("Expected 2–12 parts for a new narrated story.");
  const ids = plans.map((_, i) => (i ? randomUUID() : p.id));
  const jobs = plans.map((input, i) => {
    const first = input?.scenes?.[0];
    if (p.series !== 0 && !p.audio) checkOpening(first, i);
    const plan = validate(p, input, { generated: !multiple });
    if (!multiple) {
      if (p.partIds) {
        const number = p.partIds.indexOf(p.id) + 1;
        plan.scenes[0].badge = "Part " + number + " of " + p.partIds.length;
      }
      return { ...p, plan };
    }
    const label = "Part " + (i + 1) + " of " + plans.length;
    const title = p.topic.trim() || plans[0].scenes[0].title;
    plan.scenes[0].badge = label;
    plan.caption = label + " · " + plan.caption;
    return {
      ...brief.parse(p),
      id: ids[i],
      batchId: ids[0],
      partIds: ids,
      label: p.label,
      topic: title.slice(0, 220) + " · " + label,
      plan: validate(p, plan),
      action: "render",
      status: "Queued",
      checked: [],
      approved: false,
      output: null,
      review: null,
    };
  });
  if (multiple)
    checkSteps(
      p,
      jobs.flatMap((job) => job.plan.scenes),
    );
  return jobs;
}
