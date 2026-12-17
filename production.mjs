import { wrapScenes } from "./market-wrap.mjs";
import { castFor } from "./series.mjs";

// Expose only known lifecycle events. Writer output can contain private notes.
export function writerEvent({ type, item }) {
  if (type === "thread.started") return "Codex session opened";
  if (type === "turn.started") return "Codex started working on the script";
  if (item?.type === "web_search") {
    if (type === "item.started") return "Searching the web";
    if (type === "item.completed") return "Web search finished";
  }
  if (type === "item.completed" && item?.type === "agent_message")
    return "Received a writer response";
}

export function productionRun(action) {
  const startedAt = Date.now(),
    events = [];
  let phase = action === "render" ? 1 : 0,
    preview,
    scenes,
    lastStage,
    lastJob,
    sequence = 0;
  function add(source, text) {
    events.push({ seq: ++sequence, at: Date.now(), source, text });
    if (events.length > 80) events.shift();
  }
  add(
    "Studio",
    action === "render"
      ? "Queued saved storyboard"
      : action === "scene"
        ? "Queued scene rewrite"
        : "Reel brief received",
  );
  function update(p, stage) {
    if (stage === lastStage && p.id === lastJob) return;
    lastStage = stage;
    lastJob = p.id;
    const shot = /^Rendering shot (\d+)$/.exec(stage);
    if (stage === "Narration") {
      phase = 1;
      scenes = wrapScenes(p);
      preview = {
        title: p.topic || scenes[0].title,
        count: scenes.length,
        stories: p.series === 0 ? scenes.filter((s) => s.storyStart).length : 0,
      };
      add(
        "Studio",
        [
          preview.title.slice(0, 80),
          preview.stories
            ? preview.stories +
              " " +
              (preview.stories === 1 ? "story" : "stories")
            : "",
          scenes.length + (scenes.length === 1 ? " scene" : " scenes"),
        ]
          .filter(Boolean)
          .join(" · "),
      );
      add(
        "Voice",
        p.audio ? "Measuring recorded voiceover" : "Preparing voice clips",
      );
    } else if (shot) {
      phase = 2;
      add(
        "Render",
        stage + " · " + scenes[Number(shot[1]) - 1].title.slice(0, 80),
      );
    } else if (
      [
        "Bull sign-off",
        "Terminal365 outro",
        "Mixing audio",
        "Inspecting export",
      ].includes(stage)
    ) {
      phase = stage === "Mixing audio" || stage === "Inspecting export" ? 3 : 2;
      if (preview) preview.scene = null;
      add(phase === 3 ? "Export" : "Render", stage);
      return;
    } else {
      phase = 0;
      preview = undefined;
      add("Studio", stage);
      return;
    }
    const index = shot ? Number(shot[1]) - 1 : 0;
    const s = scenes[index],
      cast = castFor(p, s, index);
    preview.scene = {
      number: index + 1,
      title: s.title,
      caption: s.caption,
      badge: s.badge,
      cast:
        cast === "Bull & Bear"
          ? ["Bull Bhai", "Bear Bhai"]
          : cast
            ? [cast]
            : [],
    };
  }
  const history = () => ({ startedAt, events });
  return {
    add,
    update,
    history,
    snapshot: () => ({ ...history(), phase, preview }),
  };
}
