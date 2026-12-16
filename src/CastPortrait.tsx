import castSheet from "../assets/market-cast.png?url";
import { roster } from "../cast.mjs";

export default function CastPortrait({ name }: { name: string }) {
  const portrait = roster.find((c) => c.name === name);
  if (!portrait) return null;
  const { width, height, x, y } = portrait;
  return (
    <span
      style={{
        aspectRatio: width + "/" + height,
        backgroundImage: "url(" + castSheet + ")",
        backgroundSize: 153600 / width + "% " + 102400 / height + "%",
        backgroundPosition:
          (100 * x) / (1536 - width) + "% " + (100 * y) / (1024 - height) + "%",
      }}
    />
  );
}
