import { useState, useEffect, useRef } from "react";
import {
  Pause,
  Check,
  Clapperboard,
  PenLine,
  AudioLines,
  Film,
  PackageCheck,
  Terminal,
} from "lucide-react";
import CastPortrait from "./CastPortrait";
import "./production.css";

const steps = [
  ["Script", PenLine],
  ["Voice", AudioLines],
  ["Render", Film],
  ["Export", PackageCheck],
] as const;
function clock(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
function Elapsed({ start }) {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) set(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  return <time>{clock(now - start)} elapsed</time>;
}
export function RunHistory({ run }) {
  if (!run?.events?.length) return null;
  return (
    <details className="run-history">
      <summary>Production log · {run.events.length} events</summary>
      <div>
        {run.events.map((e) => (
          <div key={e.seq}>
            #{e.seq} · {new Date(e.at).toLocaleTimeString()} · {e.source} ·{" "}
            {e.text}
          </div>
        ))}
      </div>
    </details>
  );
}
export default function ProductionConsole({ p, onStop, pending }) {
  const { events = [], startedAt, phase = 0, preview, total, current } = p;
  const feed = useRef<HTMLDivElement>(null),
    follow = useRef(true);
  const latest = events.at(-1),
    scene = preview?.scene;
  useEffect(() => {
    const el = feed.current;
    if (el && follow.current) el.scrollTop = el.scrollHeight;
  }, [latest?.seq]);
  const measured = total > 0 && (phase === 1 || phase === 2);
  const percent = measured ? Math.floor((100 * current) / total) : 0;
  return (
    <section className="production-live">
      <div className="run-head">
        <h2>
          <i />
          Live production
        </h2>
        {startedAt && <Elapsed start={startedAt} />}
        <button disabled={pending} onClick={onStop}>
          <Pause /> Stop and save
        </button>
      </div>
      <div className="run-steps">
        {steps.map(([label, Icon], i) => (
          <div
            key={label}
            aria-current={i === phase ? "step" : undefined}
            className={i <= phase ? "active" : ""}
          >
            {i < phase ? <Check /> : <Icon />}
            {label}
          </div>
        ))}
      </div>
      <div className="run-status">
        <strong>{p.stage || "Queued"}</strong>
        {measured && (
          <span>
            {current.toLocaleString()} / {total.toLocaleString()}{" "}
            {phase === 1 ? "clips" : "frames"} · {percent}%
          </span>
        )}
      </div>
      <div
        className="run-meter"
        role="progressbar"
        aria-label={p.stage || "Queued"}
        aria-valuenow={measured ? percent : undefined}
      >
        <div style={measured ? { width: percent + "%" } : undefined} />
      </div>
      <div className="run-body">
        <div className="run-activity">
          <b>
            <Terminal />
            Activity
          </b>
          <div
            className="run-feed"
            role="log"
            aria-label="Production activity"
            ref={feed}
            onScroll={(e) => {
              const el = e.currentTarget;
              follow.current =
                el.scrollHeight - el.scrollTop - el.clientHeight < 24;
            }}
          >
            {events.map((e) => (
              <div key={e.seq}>
                <time>{clock(e.at - startedAt)}</time>
                <span>
                  <em>{e.source}</em> {e.text}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="run-preview">
          {scene ? (
            <>
              <small>
                {phase === 1
                  ? "Opening scene"
                  : "Scene " + scene.number + " of " + preview.count}{" "}
                {scene.badge && " · " + scene.badge}
              </small>
              <h2>{scene.title}</h2>
              <p>{scene.caption}</p>
              <div className="run-cast">
                {scene.cast.map((name) => (
                  <span key={name}>
                    <CastPortrait name={name} />
                    {name}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <>
              <Clapperboard />
              <small>{preview ? "Final sequence" : "Story preview"}</small>
              <h2>{preview?.title || p.topic || p.label}</h2>
              <p>
                {preview
                  ? preview.count +
                    (preview.count === 1 ? " scene ready" : " scenes ready")
                  : "The opening scene will appear here once the storyboard passes review."}
              </p>
            </>
          )}
        </div>
      </div>
      <RunHistory run={p} />
    </section>
  );
}
