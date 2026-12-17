export const signoffFrames = 102;
export const outroFrames = 81;
export const endingFrames = signoffFrames + outroFrames;
export const maxReelSeconds = 300;
export const storySeconds = maxReelSeconds - endingFrames / 30;

export const endingFor = (series) =>
  series === 0 ? endingFrames : outroFrames;
export const budgetFor = (series = 0) =>
  series === 1 ? Infinity : maxReelSeconds - endingFor(series) / 30;
export function clockLabel(seconds) {
  const total = Math.round(seconds);
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
}
export class StoryTooLong extends Error {
  constructor(duration, series = 0) {
    super(
      "The full Reel would run " +
        clockLabel(Math.ceil(duration + endingFor(series) / 30)) +
        ". Shorten the story by at least " +
        Math.ceil(duration - budgetFor(series)) +
        " seconds to fit the five-minute maximum. No audio was cut.",
    );
    this.duration = duration;
  }
}
