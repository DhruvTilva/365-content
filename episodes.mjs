import { lessonSteps } from "./research.mjs";
import { randomUUID } from "node:crypto";
import { brief, checkSteps, plan, validate } from "./creative.mjs";

// Check generated scripts only. Never append speech to a supplied recording.
export function hasClosingLesson(scenes) {
  if (!Array.isArray(scenes)) return false;
  const start = scenes.findIndex((s) => s?.lessonStart === true);
  if (start < 1 || !/सीख|सबक/.test(scenes[start].speech)) return false;
  if (scenes.slice(0, start + 1).some((s) => s?.lessonStep)) return false;
  let current = -1;
  for (const scene of scenes.slice(start + 1)) {
    if (
      scene?.lessonStart ||
      typeof scene?.speech !== "string" ||
      !scene.speech.trim()
    )
      return false;
    const step = lessonSteps.indexOf(scene.lessonStep);
    if (
      step < 0 ||
      step < current ||
      step > current + 1 ||
      current === lessonSteps.length - 1
    )
      return false;
    current = step;
  }
  return current === lessonSteps.length - 1;
}

export async function generateDraft(request, write, signal, progress, project) {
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
    const missingLesson =
      project?.series === 1 &&
      !project.audio &&
      parts.some((part) => !hasClosingLesson(part?.scenes));
    if (missingLesson)
      errors.unshift(
        "Missing closing lesson. After the story, mark one spoken question about the सीख or सबक with lessonStart:true. After the question, include all four lessonStep values in order: decision, psychology, practice, closing. Use one final closing line specific to the story.",
      );
    if (!errors.length) return result;
    if (feedback)
      throw Error(
        "The storyboard is incomplete after one automatic retry. " +
          errors[0] +
          ". Check the supporting details in the research notes, then retry.",
      );
    progress(
      missingLesson ? "Rechecking the closing lesson" : "Rechecking claims",
    );
    feedback =
      "Regenerate the complete storyboard. The last draft failed these checks: " +
      errors.slice(0, 12).join(" | ") +
      ". Check the claims against the research notes. Keep fictional examples separate from real claims. If evidence is unavailable, return a specific needs message. Do not request links.\n";
  }
}

export function checkOpening(first, i, series) {
  if (
    series === 3 &&
    first?.intro === true &&
    ["Guest", "Host"].includes(first.speaker) &&
    ["dial", "clue"].includes(first.kind)
  )
    return;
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
    if (![0, 1].includes(p.series) && !p.audio)
      checkOpening(first, i, p.series);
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
