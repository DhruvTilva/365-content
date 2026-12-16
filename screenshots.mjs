// Older briefs used a single image. Scene numbers match the visible list, starting at 1.
export function screenshots(p) {
  return p.images ?? (p.image ? [p.image] : []);
}

export function demoImage(p, scene) {
  if (scene.kind !== "demo") return null;
  const files = screenshots(p);
  if (!files.length) throw Error("Upload an authentic product screenshot.");
  const number = scene.screenshot ?? (files.length === 1 ? 1 : undefined);
  if (!Number.isInteger(number) || number < 1 || number > files.length)
    throw Error("Choose a valid screenshot for " + scene.title + ".");
  return files[number - 1];
}
