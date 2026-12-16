/// <reference types="vite/client" />
import { calculations } from "../arithmetic.mjs";
import React, { useState as state, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Sun,
  Moon,
  LayoutDashboard,
  Clapperboard,
  Plus,
  Library,
  Settings2,
  ArrowUpRight,
  ArrowRight,
  Copy,
  ChevronRight,
  CircleCheck,
  Activity,
  Download,
  Pause,
  AudioLines,
  Volume2,
  X,
  RotateCcw,
  Play,
  Search,
  Check,
  FileText,
  Timer,
  Save,
  Lightbulb,
  ChevronDown,
} from "lucide-react";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "@fontsource/dm-sans/800.css";
import "./studio.css";
import { guides, research, historicalMismatch } from "../research.mjs";
import {
  clockLabel,
  endingFrames,
  signoffFrames,
  outroFrames,
} from "../runtime.mjs";
import { intentions, intentFor, direction } from "../performance.mjs";
import castDemo from "../samples/Cast/Meet-the-cast.mp4?url";
import castSheet from "../assets/market-cast.png?url";
import { roster, sceneCasts, suggestedCast, acting } from "../cast.mjs";
import sampleProject from "../samples/Dialogue/project.json";
import sampleFilm from "../samples/Dialogue/Stock-split.mp4?url";
const sampleCover = "/sample-cover.jpg";
import sampleVoice from "../samples/Dialogue/Stock-split.wav?url";
import {
  series,
  defaults,
  weights,
  genders,
  formats,
  casts,
  actorFor,
  castFor,
  dialogue,
  guestLine,
  delivery,
  readings,
  genderOf,
  postCaption,
  disclosure,
  outroDisclosure,
} from "../series.mjs";
const descriptions = [
  "Follow the session",
  "Revisit a turning point",
  "Show a real feature",
  "Explain a concept",
  "Connect the evidence",
];
const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
async function api(url, body?) {
  const upload = body instanceof FormData;
  const r = await fetch(
    "/api/" + url,
    body
      ? {
          method: "POST",
          headers: {
            "x-studio": "1",
            ...(upload ? {} : { "content-type": "application/json" }),
          },
          body: upload ? body : JSON.stringify(body),
        }
      : {},
  );
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Request failed");
  return data;
}
const media = (p, k = "cover") => "/media/" + p.id + "/" + p.output[k];
const Button = ({ children, onClick, primary = false, ...props }: any) => (
  <button className={primary ? "primary" : ""} onClick={onClick} {...props}>
    {children}
  </button>
);
function Field({
  label,
  v,
  k,
  set,
  options = null,
  area = false,
  type = "text",
  ...props
}: any) {
  const attrs = {
    value: v[k] ?? "",
    onChange: (e) =>
      set({
        ...v,
        [k]: type === "number" ? Number(e.target.value) : e.target.value,
      }),
    ...props,
  };
  return (
    <label>
      {label}
      {options ? (
        <select {...attrs}>
          {options.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      ) : area ? (
        <textarea {...attrs} />
      ) : (
        <input type={type} {...attrs} />
      )}
    </label>
  );
}
function CheckBox({ children, value, set }) {
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={!!value}
        onChange={(e) => set(e.target.checked)}
      />
      {children}
    </label>
  );
}
function voiceForm(v) {
  return {
    ...v,
    voice: genderOf(v.voice),
    characters: v.characters ?? "Auto",
    castVoices: v.castVoices ?? false,
    format: v.format ?? "Auto",
    pace: v.pace ?? "Conversational",
  };
}
function VoiceControls({ v, set }) {
  return v.audio ? (
    <p>Using your recording at its original speed.</p>
  ) : (
    <Field v={v} set={set} label="Narrator" k="voice" options={genders} />
  );
}
// Release buffered video/audio on navigation, including paused previews.
function releaseMedia(el: HTMLMediaElement) {
  el.pause();
  el.removeAttribute("src");
  el.load();
}
function releaseOnDetach(el: HTMLMediaElement | null) {
  if (el) return () => releaseMedia(el);
}
function usePlayer<T extends HTMLMediaElement>() {
  const ref = useRef<T>(null);
  React.useLayoutEffect(() => {
    const player = ref.current;
    if (player) return () => releaseMedia(player);
  }, []);
  return ref;
}
function Audition({ voice, index }) {
  return (
    <div className="audition">
      <p>
        <strong>Voice preview</strong> · {delivery[index].tone}
      </p>
      <audio
        ref={releaseOnDetach}
        controls
        preload="none"
        key={voice + "-" + index}
        aria-label={series[index] + " · " + voice}
        src={"/voice/" + voice + "-" + index}
      />
    </div>
  );
}
function TryVoice({ v }) {
  const [line, update] = state({
    speech: delivery[v.series].sample,
    speaker: "Host",
    reading: "Auto",
    take: 0,
  });
  return (
    <details>
      <summary>Try your own line</summary>
      <p>
        Hear your selected pace and pronunciation dictionary. This test stays
        out of the script.
      </p>
      <Field
        label="Test line"
        v={line}
        k="speech"
        set={update}
        area
        maxLength={220}
      />
      {dialogue(v) && (
        <Field
          label="Test speaker"
          v={line}
          k="speaker"
          set={update}
          options={["Host", "Guest"]}
        />
      )}
      <Field
        label="Line delivery"
        v={line}
        k="reading"
        set={update}
        options={readings}
      />
      <Listen
        key={JSON.stringify([
          v.series,
          v.voice,
          v.format,
          v.pace,
          v.dictionary,
          v.castVoices,
          v.characters,
          actorFor(v, line),
          line.speaker,
          line.speech,
          line.reading,
        ])}
        v={v}
        s={line}
        set={update}
        testing
      />
    </details>
  );
}
function Listen({ v, s, set, testing = false }) {
  const [url, U] = state(""),
    [spoken, pronounced] = state(""),
    [busy, B] = state(false),
    [err, E] = state("");
  const active = useRef(true);
  effect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function listen(take) {
    B(true);
    U("");
    E("");
    try {
      const x = await api("voice-preview", {
        ...Object.fromEntries(Object.keys(defaults).map((k) => [k, v[k]])),
        series: v.series,
        speech: s.speech,
        speaker: s.speaker,
        character: actorFor(v, s) ?? "Auto",
        reading: s.reading,
        take,
      });
      if (active.current) {
        set({ ...s, take });
        pronounced(x.spoken);
        U(x.url);
      }
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <>
      <div className="flex">
        <Button
          disabled={busy || !s.speech.trim()}
          onClick={() => listen(s.take || 0)}
        >
          <AudioLines />
          {busy ? "Preparing…" : "Hear this line"}
        </Button>
        {genders.includes(v.voice) && (
          <Button
            disabled={busy || !s.speech.trim()}
            onClick={() => listen(((s.take || 0) + 1) % 1000)}
          >
            Another take
          </Button>
        )}
      </div>
      {v.castVoices && v.characters !== "Off" && (
        <p>
          Voice · {actorFor(v, s)} · {acting[actorFor(v, s)]?.direction}
        </p>
      )}
      {err && <p>{err}</p>}
      {url && spoken !== s.speech && <p>Spoken as · {spoken}</p>}
      {url && <audio ref={releaseOnDetach} controls autoPlay src={url} />}
      {genders.includes(v.voice) && (
        <p>
          Take {(s.take || 0) + 1}.
          {!testing && " Render edits to use this take."}
        </p>
      )}
    </>
  );
}
function CastPicker({ v, set }) {
  const [showCastVideo, show] = state(false);
  const auto = v.characters === "Auto";
  const suggested =
    auto && v.series != null
      ? suggestedCast(v).slice(0, dialogue(v) ? 2 : 1)
      : [];
  return (
    <details
      className="cast-picker"
      onToggle={(e) => show(e.currentTarget.open)}
    >
      <summary>Character pool · {roster.length} characters</summary>
      {showCastVideo && (
        <video
          ref={releaseOnDetach}
          controls
          playsInline
          preload="none"
          aria-label="Meet the animated cast"
          src={castDemo}
          style={{
            display: "block",
            margin: "12px auto",
            width: "min(100%,240px)",
            aspectRatio: "9 / 16",
            borderRadius: 12,
            background: "#070d1d",
          }}
        />
      )}
      <p>
        {auto
          ? "Auto chooses by topic, series and speaker."
          : v.characters === "Off"
            ? "Story characters are off."
            : v.characters === "Bull & Bear"
              ? "The pair appears on presenter shots."
              : "Selected host · " + v.characters}
        {suggested.length > 0 && " Suggested · " + suggested.join(" and ")}
      </p>
      <div className="cast-grid">
        {roster.map(({ name, role, x, y, width, height }) => (
          <button
            key={name}
            type="button"
            title={role}
            aria-label={name}
            aria-pressed={v.characters === name}
            onClick={() => set({ ...v, characters: name })}
          >
            <span
              style={{
                aspectRatio: width + "/" + height,
                backgroundImage: "url(" + castSheet + ")",
                backgroundSize: 153600 / width + "% " + 102400 / height + "%",
                backgroundPosition:
                  (100 * x) / (1536 - width) +
                  "% " +
                  (100 * y) / (1024 - height) +
                  "%",
              }}
            />
            {name}
          </button>
        ))}
      </div>
      <p>
        Choose a host or assign a character in Scenes. Reels animate the
        approved artwork in 2D with speech-driven facial reactions. Charts and
        product demos stay clear. The Bull still closes every Reel.
      </p>
    </details>
  );
}
function Options({ v, set, editor = false, creating = false }) {
  const f = { v, set };
  return (
    <>
      <div className="grid">
        <Field
          {...f}
          label="Creative workflow"
          k="provider"
          options={["Codex", "Claude Pro", "Manual"]}
        />
        <Field
          {...f}
          label="Visual style"
          k="style"
          options={["Auto", "Midnight", "Paper"]}
        />
        {!v.audio && (
          <Field {...f} label="Story format" k="format" options={formats} />
        )}
        {!v.audio && (
          <Field
            {...f}
            label="Speaking pace"
            k="pace"
            options={["Relaxed", "Conversational", "Brisk"]}
          />
        )}
        <Field
          {...f}
          label="Market characters"
          k="characters"
          options={casts}
        />
        {!editor && !v.audio && (!v.castVoices || v.characters === "Off") && (
          <VoiceControls v={v} set={set} />
        )}
      </div>
      {v.characters !== "Off" && !v.audio && (
        <CheckBox
          value={v.castVoices}
          set={(castVoices) => set({ ...v, castVoices })}
        >
          Use character voices
        </CheckBox>
      )}
      <CastPicker v={v} set={set} />
      {!editor && v.series != null && !v.audio && (
        <>
          {(!v.castVoices || v.characters === "Off") && (
            <Audition voice={v.voice} index={v.series} />
          )}
          <TryVoice key={v.series} v={v} />
        </>
      )}
      <details open={!creating}>
        <summary>Playback &amp; voice options</summary>
        {!v.audio && v.format !== "Narrator" && (
          <p>
            {v.format === "Dialogue"
              ? "Dialogue uses two voices."
              : "Auto uses dialogue for Market Mysteries and a single narrator for other series."}{" "}
            You can assign each line in Scenes.
          </p>
        )}
        <p>
          Every Reel ends with the Bull’s {signoffFrames / 30}-second sign-off
          and the {outroFrames / 30}-second Terminal365 animation, even when
          story characters are off. Auto and Paper end in light mode. Midnight
          ends in dark mode.
        </p>
        <CheckBox value={v.music} set={(music) => set({ ...v, music })}>
          Original background audio
        </CheckBox>
        <CheckBox value={v.draft} set={(draft) => set({ ...v, draft })}>
          Fast preview at 540p
        </CheckBox>
        <details>
          <summary>Pronunciation dictionary</summary>
          <Dictionary v={v} set={set} />
        </details>
      </details>
    </>
  );
}
function Dictionary({ v, set }) {
  const [a, A] = state(""),
    [b, B] = state("");
  return (
    <>
      {Object.entries(v.dictionary).map(([key, val]) => (
        <button
          key={key}
          onClick={() => {
            const d = { ...v.dictionary };
            delete d[key];
            set({ ...v, dictionary: d });
          }}
        >
          {key} → {String(val)} ×
        </button>
      ))}
      <div className="flex">
        <input
          placeholder="Term"
          value={a}
          onChange={(e) => A(e.target.value)}
        />
        <input
          placeholder="Pronunciation"
          value={b}
          onChange={(e) => B(e.target.value)}
        />
        <Button
          onClick={() => {
            if (a && b) set({ ...v, dictionary: { ...v.dictionary, [a]: b } });
            A("");
            B("");
          }}
        >
          Add
        </Button>
      </div>
    </>
  );
}
function App() {
  const [theme, setTheme] = state(() =>
    localStorage.getItem("studio-theme") === "light" ? "light" : "dark",
  );
  effect(() => {
    document.body.dataset.theme = theme;
    localStorage.setItem("studio-theme", theme);
  }, [theme]);
  const [db, D] = state<any>(null),
    [page, P] = state("Studio"),
    [id, I] = state(""),
    [msg, M] = state(""),
    [form, F] = state<any>({}),
    [pending, B] = state(false);
  const [detail, setDetail] = state<any>(null);
  const refresh = () => api("state?cards=1").then(D);
  const selected =
    page === "Project" ? db?.projects.find((x) => x.id === id) : null;
  const editing = selected && selected.id !== db.busy ? selected.updated : null;
  effect(() => {
    setDetail(null);
    if (!editing) return;
    let stale = false;
    api("projects/" + id)
      .then((value) => {
        if (!stale) setDetail({ value, revision: editing });
      })
      .catch((e) => {
        if (!stale) M(e.message);
      });
    return () => {
      stale = true;
    };
  }, [id, editing]);
  effect(() => {
    refresh().catch((e) => M(e.message));
  }, []);
  effect(() => {
    if (!db?.busy) return;
    let stopped = false,
      timer;
    async function poll() {
      try {
        if (document.hidden) return;
        const status = await api("progress");
        if (stopped) return;
        if (status.id !== db.busy) await refresh();
        else
          D((prev) =>
            prev.busy === status.id ? { ...prev, progress: status } : prev,
          );
      } catch (e) {
        if (!stopped) M(e.message);
      } finally {
        if (!stopped) timer = setTimeout(poll, 1200);
      }
    }
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [db?.busy]);
  effect(() => {
    if (msg) {
      const t = setTimeout(() => M(""), 7000);
      return () => clearTimeout(t);
    }
  }, [msg]);
  if (!db) return <main>{msg || "Opening Terminal365…"}</main>;
  const projects = db.projects,
    p =
      selected && db.busy === id
        ? { ...selected, ...db.progress, plan: null }
        : detail?.value.id === id && detail.revision === editing
          ? detail.value
          : null;
  const go = (k) => {
    if (page === "Create" && k !== "Create") F({});
    P(k);
    window.scrollTo(0, 0);
  };
  const open = (q) => {
    I(q.id);
    go("Project");
  };
  const create = (series = 0, q: any = {}) => {
    F(
      voiceForm({
        ...db.settings,
        series,
        topic: "",
        instructions: "",
        date: today(),
        research: "",
        sources: "",
        ...q,
        id: undefined,
        plan: undefined,
      }),
    );
    go("Create");
  };
  const action = (fn) => async () => {
    B(true);
    try {
      await fn();
    } catch (e) {
      M(e.message);
    } finally {
      B(false);
    }
  };
  const copy = async (t) => {
    await navigator.clipboard.writeText(t);
    M("Copied to clipboard");
  };
  const update = async (url, b) => {
    const q = await api(url, b);
    await refresh();
    if (q.id) {
      open(q);
    } else M("Saved");
  };
  const ctx = { db, projects, create, open, update, action, copy, pending, go };
  return (
    <>
      <aside>
        <div className="logo">
          <i />
          Terminal<span>365</span>
        </div>
        <div className="tag">MEDIA STUDIO</div>
        <nav>
          {[
            ["Studio", LayoutDashboard],
            ["Create", Clapperboard],
            ["Library", Library],
            ["Settings", Settings2],
          ].map(([name, Icon]: any) => (
            <button
              className={page === name ? "selected" : ""}
              key={name}
              onClick={() => (name === "Create" ? create() : go(name))}
            >
              <Icon />
              {name}
            </button>
          ))}
        </nav>
        <div className="local">
          <b /> Local workspace
          <br />
          <small>
            {db.settings.provider} · {genderOf(db.settings.voice)}
          </small>
        </div>
      </aside>
      <main>
        <header>
          <div>
            Workspace <ChevronRight />
            {page}
          </div>
          {db.busy && (
            <button
              onClick={() => open(projects.find((x) => x.id === db.busy))}
            >
              <Activity /> In progress
            </button>
          )}
          <div>
            <button
              className="theme"
              aria-label="Switch studio theme"
              title="Switch studio theme"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            >
              {theme === "dark" ? <Sun /> : <Moon />}
            </button>
          </div>
        </header>
        {page === "Studio" || page === "Library" ? (
          <Home {...ctx} key={page} home={page === "Studio"} />
        ) : page === "Settings" ? (
          <Settings {...ctx} />
        ) : page === "Create" ? (
          <Create {...ctx} v={form} set={F} />
        ) : p ? (
          <Editor
            {...ctx}
            key={id + p.updated + (db.busy === id ? "busy" : "")}
            p={p}
          />
        ) : (
          <p>Opening project…</p>
        )}
      </main>
      {msg && (
        <div role="alert" onClick={() => M("")}>
          {msg}
        </div>
      )}
    </>
  );
}
async function playAudibly(player: HTMLMediaElement) {
  player.muted = false;
  player.volume = 1;
  await player.play();
}

function MarketSample({ compact = false }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const film = usePlayer<HTMLVideoElement>();
  const track = usePlayer<HTMLAudioElement>();
  const [error, setError] = state("");
  const [listening, setListening] = state(false);
  async function watch(start = 0) {
    track.current.pause();
    setError("");
    dialog.current.showModal();
    try {
      film.current.src = sampleFilm;
      film.current.currentTime = start;
      await playAudibly(film.current);
    } catch {
      setError(
        "Use the video controls to play, or close this window and choose Listen to narration.",
      );
    }
  }
  async function listen() {
    setError("");
    if (!track.current.paused) {
      track.current.pause();
      return;
    }
    try {
      await playAudibly(track.current);
    } catch {
      setError("Playback failed. Download the WAV to play the voice track.");
    }
  }
  return (
    <>
      <div className={"market-sample" + (compact ? " compact" : "")}>
        <img
          src={sampleCover}
          alt="A bear in a red suit and a bull at their trading desk"
        />
        <div>
          <small>MARKET MYSTERIES · SAMPLE REEL</small>
          <h2>Bull &amp; Bear explain a stock split</h2>
          <p>
            {Math.round(sampleProject.output.duration)} seconds · Hindi dialogue
            · AI-generated voices
          </p>
          <div className="flex">
            <Button primary onClick={() => watch()}>
              <Volume2 /> Play with sound
            </Button>
            <Button onClick={() => watch(sampleProject.output.outroStart)}>
              <Play />
              Preview outro
            </Button>
            <Button onClick={listen}>
              {listening ? <Pause /> : <AudioLines />}
              {listening ? "Pause narration" : "Listen to narration"}
            </Button>
          </div>
          <audio
            ref={track}
            src={sampleVoice}
            preload="none"
            onPlay={() => setListening(true)}
            onPause={() => setListening(false)}
          />
          {error && (
            <p>
              {error}{" "}
              <a download href={sampleVoice}>
                Download WAV
              </a>
            </p>
          )}
        </div>
      </div>
      <dialog
        className="reel-player"
        ref={dialog}
        aria-label="Bull and Bear sample"
        onClose={() => {
          if (film.current && !dialog.current?.open) releaseMedia(film.current);
        }}
      >
        <div className="title">
          <strong>Bull &amp; Bear</strong>
          <button
            aria-label="Close sample"
            onClick={() => dialog.current.close()}
          >
            <X />
          </button>
        </div>
        <video
          aria-label="Stock split dialogue sample"
          ref={film}
          controls
          playsInline
          preload="none"
          poster={sampleCover}
        />
        {error && <p>{error}</p>}
        <div className="flex">
          <a download="Stock-split.mp4" href={sampleFilm}>
            <Download /> Video
          </a>
          <a download="Stock-split.wav" href={sampleVoice}>
            <Download /> Narration
          </a>
        </div>
      </dialog>
    </>
  );
}

function Home({ projects, open, create, go, home }) {
  const [q, Q] = state(""),
    [filter, S] = state("All");
  const [pageIndex, jump] = state(0);
  const pageSize = 12;
  const results = projects.filter(
    (p) =>
      [p.topic, p.label, p.plan?.angle, p.plan?.caption]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()) &&
      (filter === "All" || p.status === filter),
  );
  return (
    <>
      <section className="title">
        <div>
          <small>{home ? "PRODUCTION DESK" : "ARCHIVE"}</small>
          <h1>{home ? "Reel studio" : "Content library"}</h1>
        </div>
        <Button primary onClick={() => create()}>
          <Plus /> New Reel
        </Button>
      </section>
      {home ? (
        <>
          <div className="stats">
            {[
              ["Projects", projects.length],
              [
                "In review",
                projects.filter((p) => p.status === "Review").length,
              ],
              ["Published", projects.filter((p) => p.post).length],
              [
                "Views",
                projects.some((p) => p.metrics?.Views != null)
                  ? projects
                      .reduce((n, p) => n + (p.metrics?.Views || 0), 0)
                      .toLocaleString("en-IN")
                  : "—",
              ],
            ].map(([k, v]) => (
              <div key={k}>
                {k}
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <MarketSample />
          <div className="title">
            <h2>Recent projects</h2>
            <button onClick={() => go("Library")}>
              View all <ArrowRight />
            </button>
          </div>
        </>
      ) : (
        <div className="flex">
          <Search />
          <input
            placeholder="Search titles, series, captions"
            value={q}
            onChange={(e) => {
              Q(e.target.value);
              jump(0);
            }}
          />
          <select
            value={filter}
            onChange={(e) => {
              S(e.target.value);
              jump(0);
            }}
          >
            {["All", ...new Set<string>(projects.map((p) => p.status))].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
        </div>
      )}
      <div className="cards">
        {results
          .slice(pageIndex * pageSize, home ? 4 : (pageIndex + 1) * pageSize)
          .map((p) => (
            <button className="card" key={p.id} onClick={() => open(p)}>
              <div className="poster">
                {p.output ? (
                  <img
                    loading="lazy"
                    decoding="async"
                    src={media(p) + "?thumb=1"}
                    alt=""
                  />
                ) : (
                  <Clapperboard />
                )}
                <em>{p.status}</em>
                <time>{p.output ? clockLabel(p.output.duration) : "Auto"}</time>
              </div>
              <small>{p.label}</small>
              <strong>{p.topic || p.plan?.angle || "Untitled"}</strong>
              <span>
                {p.pilot ? "Pilot · " : ""}
                {p.date}
              </span>
            </button>
          ))}
      </div>
      {!home && results.length > pageSize && (
        <div className="flex">
          <Button disabled={!pageIndex} onClick={() => jump(pageIndex - 1)}>
            Previous
          </Button>
          <span>
            Page {pageIndex + 1} of {Math.ceil(results.length / pageSize)}
          </span>
          <Button
            disabled={(pageIndex + 1) * pageSize >= results.length}
            onClick={() => jump(pageIndex + 1)}
          >
            Next
          </Button>
        </div>
      )}
      {!results.length && (
        <p>
          No projects here yet. Start with a series below or create a new Reel.
        </p>
      )}
      {home && (
        <>
          <h2>Start a series</h2>
          {series.map((s, i) => (
            <button className="row" key={s} onClick={() => create(i)}>
              <small>0{i + 1}</small>
              {s}
              <span>{descriptions[i]}</span>
              <ArrowUpRight />
            </button>
          ))}
        </>
      )}
    </>
  );
}
function Create({ v, set, projects, update, action, copy, pending }) {
  const [expanded, expand] = state(false),
    [json, J] = state("");
  const field = { v, set };
  const upload = (key, accept) => (
    <label>
      {key === "audio" ? "Voiceover · WAV or MP3" : "Screenshot · PNG or JPG"}
      <input
        type="file"
        accept={accept}
        onChange={(e) => {
          const file = e.target.files[0];
          if (!file) return;
          action(async () => {
            const f = new FormData();
            f.append("file", file);
            const r = await api("upload", f);
            if (r.visual !== (key === "image")) throw Error("Wrong media type");
            set({ ...v, [key]: r.id });
          })();
        }}
      />
      {v[key] && (
        <button onClick={() => set({ ...v, [key]: undefined })}>
          Remove upload ×
        </button>
      )}
    </label>
  );
  const guide = guides[v.series];
  const prompt = research(v);
  const words = v.research.trim().split(/\s+/).filter(Boolean).length;
  const links = new Set(
    (v.research + " " + v.sources).match(/https?:\/\/[^\s)\]]+/g) ?? [],
  ).size;
  const imported = Boolean(json.trim());
  const mismatch = historicalMismatch(v);
  const needEvidence =
    [0, 4].includes(v.series) && !words && !v.sources.trim() && !imported;
  const needFeature = v.series === 2 && (!v.topic.trim() || !v.image);
  const missing = needFeature
    ? "Add the feature name and screenshot."
    : needEvidence
      ? "Add research notes or a source link for this series."
      : v.provider !== "Codex" && !imported
        ? "Paste a storyboard to render it."
        : "";
  return (
    <div className="create-page">
      <div className="title">
        <div>
          <small>PRODUCTION DESK</small>
          <h1>Create Reel</h1>
        </div>
        <Button
          disabled={pending}
          onClick={action(() => update("projects", { ...v, save: true }))}
        >
          <Save /> Save draft
        </Button>
      </div>
      <div className="layout">
        <div className="brief-stack">
          <section>
            <h2>
              <span>01</span> Story
            </h2>
            <div className="grid">
              <label>
                Content series
                <select
                  value={v.series}
                  onChange={(e) =>
                    set({ ...v, series: Number(e.target.value) })
                  }
                >
                  {series.map((name, i) => (
                    <option key={name} value={i}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <Field
                {...field}
                k="date"
                type="date"
                label={v.series === 0 ? "Trading date · IST" : "As of · IST"}
              />
            </div>
            <Field
              {...field}
              k="topic"
              label={v.series === 2 ? "Feature name" : "Topic · optional"}
              maxLength={240}
              placeholder={
                v.series === 0 ? guide.example : "e.g. " + guide.example
              }
            />
            <div className="angle">
              <Lightbulb /> {guide.focus}
            </div>
            <Field
              {...field}
              k="instructions"
              label="Reel instructions · optional"
              area
              rows={2}
              maxLength={2000}
              placeholder="Show Episode 1 on the opening shot. Keep the visuals minimal and explain it in simple Hinglish."
            />
            {v.topic &&
              projects.some(
                (p) => p.topic?.toLowerCase() === v.topic.toLowerCase(),
              ) && <p>Already covered in the library. Choose a fresh angle.</p>}
          </section>
          <section>
            <h2>
              <span>02</span> Research
            </h2>
            <div className="prompt-tools">
              <Button
                aria-expanded={expanded}
                onClick={() => expand(!expanded)}
              >
                <FileText /> Research prompt <ChevronDown />
              </Button>
              <Button
                disabled={!v.date || pending}
                onClick={action(() => copy(prompt))}
              >
                <Copy /> Copy prompt
              </Button>
            </div>
            {expanded && (
              <textarea
                aria-label="Research prompt preview"
                rows={9}
                readOnly
                value={prompt}
              />
            )}
            <div className="assistants">
              Ask{" "}
              {["Gemini", "ChatGPT", "Perplexity"].map((x, i) => (
                <a
                  key={x}
                  href={
                    [
                      "https://gemini.google.com",
                      "https://chatgpt.com",
                      "https://www.perplexity.ai",
                    ][i]
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {x} <ArrowUpRight />
                </a>
              ))}
            </div>
            {v.series === 2 && (
              <p>Attach the same screenshot when asking for research.</p>
            )}
            <Field
              {...field}
              k="research"
              label="Research notes"
              area
              rows={6}
              placeholder={
                v.series === 0
                  ? "Paste the day’s developments and sources. Studio will prioritise material news and skip routine index recaps."
                  : "Paste a short brief or a full report. The writer will pick one angle, check the evidence and keep the caveats that matter."
              }
            />
            {words > 0 && (
              <div className="notes-info" aria-live="polite">
                {words.toLocaleString("en-IN")} words · {links} unique links
                {words > 600 && " · Long report received"}
              </div>
            )}
            {mismatch && (
              <div className="mismatch">
                <strong>These notes look historical.</strong>
                <p>
                  Market Wrap covers {v.date}. For a past event, keep these
                  notes and change series.
                </p>
                <Button onClick={() => set({ ...v, series: 1 })}>
                  Switch to The Hidden Story <ArrowRight />
                </Button>
              </div>
            )}
            <Field
              {...field}
              k="sources"
              label="Source URLs"
              area
              rows={2}
              placeholder="One link per line. Links already in the notes are fine."
            />
            <details open={v.series === 2 || Boolean(v.audio || v.image)}>
              <summary>Screenshot &amp; recorded voiceover</summary>
              <div className="grid">
                {upload("image", "image/png,image/jpeg")}
                {upload("audio", "audio/wav,audio/mpeg")}
              </div>
              <p>
                Recordings play at their original pace. Leave{" "}
                {endingFrames / 30} seconds for the ending within the
                five-minute maximum.
              </p>
            </details>
          </section>
        </div>
        <section className="production">
          <h2>
            <span>03</span> Production
          </h2>
          <div className="runtime">
            <div>
              <Timer />
              <strong>Automatic length</strong>
              <b>5 min max</b>
            </div>
            <p>
              {v.audio
                ? "Your recording sets the timing."
                : "The script sets the length. Each shot follows the spoken line."}{" "}
              The maximum includes the {endingFrames / 30}-second Bull and logo
              ending.
            </p>
          </div>
          <Options {...field} creating />
          <details open={v.provider !== "Codex" || imported}>
            <summary>Import a storyboard</summary>
            <p>
              Copy the creative brief into your writing assistant. Include the
              screenshot if needed, then paste the returned JSON.
            </p>
            <Button
              onClick={action(async () =>
                copy((await api("exchange", v)).text),
              )}
            >
              <Copy /> Copy creative brief
            </Button>
            <textarea
              aria-label="Storyboard JSON"
              placeholder="Paste storyboard JSON"
              rows={5}
              value={json}
              onChange={(e) => J(e.target.value)}
            />
          </details>
          <p className="generate-note">
            {missing ||
              (imported
                ? "Studio will render your imported storyboard as written."
                : "Codex will use your notes and any screenshot to write the script. It may check public sources.")}
          </p>
          <Button
            primary
            disabled={pending || Boolean(missing) || !v.date}
            onClick={action(() =>
              update("projects", {
                ...v,
                plan: imported ? JSON.parse(json) : undefined,
              }),
            )}
          >
            <Play /> Generate Reel
          </Button>
        </section>
      </div>
    </div>
  );
}
function AccountPanel() {
  const [user, setUser] = state<any>(),
    [loading, setLoading] = state(true),
    [error, setError] = state(""),
    [url, setUrl] = state("");
  const pending = user?.pending;
  async function refresh() {
    setLoading(true);
    setError("");
    try {
      setUser(await api("account"));
    } catch (e) {
      setUser(null);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  effect(() => {
    void refresh();
  }, []);
  effect(() => {
    if (!pending) return;
    let stopped = false,
      timer;
    async function poll() {
      try {
        const status = await api("account/login");
        if (stopped) return;
        if (status.pending) {
          timer = setTimeout(poll, 1500);
          return;
        }
        setUrl("");
        await refresh();
        if (!status.success && !stopped)
          setError("Sign-in didn’t finish. Please try again.");
      } catch (e) {
        if (!stopped) {
          setError(e.message);
          timer = setTimeout(poll, 3000);
        }
      }
    }
    timer = setTimeout(poll, 1500);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [pending]);
  async function change(action) {
    if (
      action === "logout" &&
      !window.confirm(
        "Sign out of Codex on this computer? This also affects other tools sharing this login.",
      )
    )
      return;
    const tab =
      action === "login" ? window.open("about:blank", "_blank") : null;
    if (tab) tab.opener = null;
    setLoading(true);
    setError("");
    try {
      const result = await api("account/" + action, {});
      if (action === "login") {
        setUrl(result.authUrl);
        setUser({ pending: true });
        if (tab) tab.location.replace(result.authUrl);
      } else {
        setUrl("");
        await refresh();
      }
    } catch (e) {
      tab?.close();
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="account-panel" aria-live="polite">
      {pending ? (
        <>
          <strong>Finish signing in with ChatGPT</strong>
          <p>
            Choose your account in the browser. Studio will update
            automatically.
          </p>
          <div className="flex">
            {url && (
              <a href={url} target="_blank" rel="noopener noreferrer">
                Open sign-in page <ArrowUpRight />
              </a>
            )}
            <Button disabled={loading} onClick={() => change("cancel")}>
              Cancel
            </Button>
          </div>
        </>
      ) : (
        <>
          {user?.connected ? (
            <>
              <strong className="flex">
                <CircleCheck /> {user.email || "ChatGPT connected"}
              </strong>
              <p>
                ChatGPT {user.plan} {user.workspace && " · " + user.workspace} ·{" "}
                {user.allowed ? "Generation available" : "Generation paused"}
              </p>
              {user.windows.map((w, i) => (
                <div className="quota" key={i}>
                  <div>
                    {w.minutes === 10080
                      ? "Weekly"
                      : w.minutes && w.minutes % 60 === 0
                        ? w.minutes / 60 + "h"
                        : w.minutes
                          ? w.minutes + " min"
                          : "Limit " + (i + 1)}{" "}
                    · <b>{100 - w.used}% left</b>
                  </div>
                  {w.reset && (
                    <small>
                      Resets{" "}
                      {new Date(w.reset * 1000).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </small>
                  )}
                </div>
              ))}
              {!user.allowed && (
                <p>
                  {user.windows.some((w) => w.used >= 100)
                    ? "Wait for your usage limit to reset."
                    : "Studio couldn’t verify that generation would use only your included allowance."}
                </p>
              )}
            </>
          ) : (
            <strong>
              {loading
                ? "Checking Codex…"
                : user
                  ? "Signed out of ChatGPT"
                  : "Codex unavailable"}
            </strong>
          )}
          <p>
            Studio shares the local Codex login. Account changes also affect
            other tools using this login.
          </p>
          <div className="flex">
            {user && (
              <Button
                primary={!user.connected}
                disabled={loading}
                onClick={() => change("login")}
              >
                {user.connected ? "Switch account" : "Sign in with ChatGPT"}
              </Button>
            )}
            {user?.connected && (
              <Button disabled={loading} onClick={() => change("logout")}>
                Sign out
              </Button>
            )}
            <Button disabled={loading} onClick={refresh}>
              <RotateCcw /> Refresh
            </Button>
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

function Settings({ db, action, update }) {
  const [v, set] = state(voiceForm(db.settings));
  return (
    <>
      <h1>Studio settings</h1>
      <div className="layout">
        <section>
          <h2>Production defaults</h2>
          <Options v={v} set={set} />
          <Field v={v} set={set} type="color" label="Brand accent" k="color" />
          <Button primary onClick={action(() => update("settings", v))}>
            Save settings
          </Button>
        </section>
        <section>
          <h2>AI connection</h2>
          <AccountPanel />
          <p>
            Claude Pro uses copy and import. No API key required. Local files
            stay in the data folder. Instagram posting is manual.
          </p>
          <MarketSample compact />
          <h2>Series previews</h2>
          <p>
            These are the series narrators. Turn off character voices to choose
            Male or Female. These host samples use the conversational pace.
            Preview individual lines in Scenes to hear your chosen pace and
            speaker.
          </p>
          {series.map((name, index) => (
            <div key={name}>
              <strong>{name}</strong>
              <Audition voice={v.voice} index={index} />
            </div>
          ))}
          <div className="flex">
            <a
              href="https://huggingface.co/Indus-Labs/indus-pocket-tts/blob/main/LICENSE.md"
              target="_blank"
              rel="noreferrer"
            >
              Indus Labs · CC BY 4.0
            </a>
            <a
              href="https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE"
              target="_blank"
              rel="noreferrer"
            >
              Supertone · OpenRAIL-M
            </a>
          </div>
        </section>
      </div>
    </>
  );
}

function Editor({ p, create, update, action, pending, copy, db }) {
  const [v, V] = state(voiceForm(p)),
    [plan, S] = state(p.plan),
    [i, I] = state(0),
    [tab, T] = state("Scenes"),
    [checked, C] = state(p.checked || []),
    [review, R] = state(
      p.review || {
        rights: false,
        inspection: false,
        scores: Object.fromEntries(Object.keys(weights).map((k) => [k, 0])),
      },
    ),
    [metrics, A] = state(p.metrics || {}),
    [feedback, F] = state(p.feedback || ""),
    [post, H] = state(p.post || "");
  const video = usePlayer<HTMLVideoElement>();
  const act = (name, b = {}) =>
    action(() => update("projects/" + p.id, { ...b, action: name }));
  const s = plan?.scenes[i],
    set = (n) =>
      S({ ...plan, scenes: plan.scenes.map((x, j) => (i === j ? n : x)) });
  return (
    <>
      <div className="title">
        <div>
          <small>
            {p.label} / {p.status}
          </small>
          <h1>{p.topic || plan?.scenes[0]?.title || "Untitled Reel"}</h1>
        </div>
        <Button onClick={() => create(p.series, p)}>Reuse brief</Button>
      </div>
      {db.busy === p.id ? (
        <section>
          <h2>{p.stage}</h2>
          <progress
            value={p.total ? p.current : undefined}
            max={p.total || 1}
          />
          <p>
            {p.total
              ? p.current + " of " + p.total
              : "Waiting for a validated result…"}
          </p>
          <Button onClick={act("cancel")}>
            <Pause /> Stop and save
          </Button>
        </section>
      ) : (
        <>
          {p.error && (
            <section className="alert">
              {p.error} <Button onClick={act("resume")}>Retry / resume</Button>
            </section>
          )}
          {!plan ? (
            <Button primary onClick={() => create(p.series, p)}>
              Edit brief
            </Button>
          ) : (
            <div className="edit">
              <section className="screen">
                {p.output ? (
                  <>
                    <video
                      ref={video}
                      preload="none"
                      controls
                      playsInline
                      poster={media(p) + "?thumb=1"}
                      src={media(p, "file")}
                    />
                    <Button onClick={action(() => playAudibly(video.current))}>
                      <Volume2 /> Play with sound
                    </Button>
                    <p>
                      {p.output.width}p · 30 fps · AAC · {p.output.report}
                    </p>
                    {p.output.outroStart != null && (
                      <button
                        className="brand-jump"
                        onClick={() => {
                          if (video.current) {
                            video.current.currentTime = p.output.outroStart;
                            void playAudibly(video.current).catch((e) =>
                              alert(e.message),
                            );
                          }
                        }}
                      >
                        <Play /> Preview Terminal365 outro
                      </button>
                    )}
                    <div className="flex">
                      {["file", "cover", "subs"].map((k, j) => (
                        <a key={k} download href={media(p, k) + "?download=1"}>
                          <Download />
                          {["MP4", "Cover", "SRT"][j]}
                        </a>
                      ))}
                    </div>
                  </>
                ) : (
                  <p>Render the storyboard to preview.</p>
                )}
              </section>
              <section>
                <div className="tabs">
                  {["Scenes", "Evidence", "Review", "Publish"].map((x) => (
                    <button
                      className={tab === x ? "selected" : ""}
                      key={x}
                      onClick={() => T(x)}
                    >
                      {x}
                    </button>
                  ))}
                </div>
                {tab === "Scenes" && (
                  <>
                    <div className="timeline">
                      {plan.scenes.map((scene, j) => (
                        <button
                          key={j}
                          className={i === j ? "selected" : ""}
                          onClick={() => {
                            I(j);
                            if (video.current)
                              video.current.currentTime =
                                p.output.times[j].start;
                          }}
                        >
                          {j + 1} ·{" "}
                          {p.output
                            ? p.output.times[j].start.toFixed(1) + "s"
                            : scene.kind}
                        </button>
                      ))}
                    </div>
                    <p>{s.direction}</p>
                    <div className="grid">
                      {(!v.castVoices || v.characters === "Off" || v.audio) && (
                        <VoiceControls v={v} set={V} />
                      )}
                      {!v.audio && <p>{delivery[v.series].tone}</p>}
                    </div>
                    <div className="grid">
                      <Field label="Headline" v={s} set={set} k="title" />
                      <Field label="Hero" v={s} set={set} k="hero" />
                    </div>
                    <Field
                      v={s}
                      set={set}
                      k="badge"
                      label="On-screen label · optional"
                      placeholder="Episode 1"
                      maxLength={20}
                    />
                    {s.kind === "dial" && v.characters !== "Off" && (
                      <>
                        <Field
                          v={{ ...s, character: s.character ?? "Auto" }}
                          set={set}
                          label="Character in this scene"
                          k="character"
                          options={sceneCasts}
                        />
                        <Field
                          v={{ ...s, intent: direction(s.intent) ?? "Auto" }}
                          set={set}
                          label="Acting direction"
                          k="intent"
                          options={intentions}
                        />
                        <p>
                          On screen ·{" "}
                          {castFor({ ...v, plan }, s, i)
                            ? actorFor({ ...v, plan }, s) + " · " + intentFor(s)
                            : "No character"}
                        </p>
                      </>
                    )}
                    {dialogue(v) && (
                      <Field
                        v={{ ...s, speaker: s.speaker ?? "Auto" }}
                        set={set}
                        label={
                          "Speaker · " + (guestLine(v, s) ? "Guest" : "Host")
                        }
                        k="speaker"
                        options={["Auto", "Host", "Guest"]}
                      />
                    )}
                    {!v.audio && (
                      <Field
                        label="Line delivery"
                        v={{ ...s, reading: s.reading ?? "Auto" }}
                        set={set}
                        k="reading"
                        options={readings}
                      />
                    )}
                    <Field
                      label="Narration · Devanagari"
                      v={s}
                      set={set}
                      k="speech"
                      area
                    />
                    {!v.audio && (
                      <Listen
                        key={JSON.stringify([
                          i,
                          v.voice,
                          v.dictionary,
                          v.pace,
                          v.format,
                          v.characters,
                          v.castVoices,
                          actorFor({ ...v, plan }, s),
                          s.speaker,
                          s.reading,
                          s.speech,
                          s.caption,
                          s.title,
                          s.hero,
                          s.kind,
                          s.points,
                        ])}
                        v={{ ...v, plan }}
                        s={s}
                        set={set}
                      />
                    )}

                    <Field
                      label="Caption · Roman Hinglish"
                      v={s}
                      set={set}
                      k="caption"
                      area
                    />
                    <div className="grid">
                      <Field
                        label="Motion"
                        v={s}
                        set={set}
                        k="kind"
                        options={[
                          "dial",
                          "bars",
                          "timeline",
                          "split",
                          "tiles",
                          "demo",
                          "line",
                          "candles",
                        ]}
                      />
                      {v.audio && (
                        <Field
                          label="Relative shot length"
                          type="number"
                          v={s}
                          set={set}
                          k="seconds"
                        />
                      )}
                    </div>
                    {s.points.map((point, j) => (
                      <div className="flex" key={j}>
                        {(s.kind === "candles"
                          ? ["label", "open", "high", "low", "value"]
                          : ["label", "value"]
                        ).map((k) => (
                          <Field
                            key={k}
                            label={k}
                            k={k}
                            type={k === "label" ? "text" : "number"}
                            v={point}
                            set={(x) =>
                              set({
                                ...s,
                                points: s.points.map((a, b) =>
                                  b === j ? x : a,
                                ),
                              })
                            }
                          />
                        ))}
                        <Button
                          onClick={() =>
                            set({
                              ...s,
                              points: s.points.filter((_, b) => b !== j),
                            })
                          }
                        >
                          ×
                        </Button>
                      </div>
                    ))}
                    <Button
                      onClick={() =>
                        set({
                          ...s,
                          points: [...s.points, { label: "Item", value: 0 }],
                        })
                      }
                    >
                      + Data point
                    </Button>
                    <details>
                      <summary>Production and pronunciation</summary>
                      <Options v={v} set={V} editor />
                    </details>
                    {!p.post && (
                      <>
                        <div className="flex">
                          <Button
                            disabled={pending}
                            onClick={act("edit", { ...v, plan })}
                          >
                            Save edits
                          </Button>
                          <Button
                            primary
                            disabled={pending}
                            onClick={act("render", { ...v, plan })}
                          >
                            <Play /> Render edits
                          </Button>
                        </div>
                        {p.provider === "Codex" && (
                          <>
                            <p>
                              Regeneration uses saved work and replaces unsaved
                              edits.
                            </p>
                            <div className="flex">
                              <Button onClick={act("scene", { index: i })}>
                                <RotateCcw /> This shot
                              </Button>
                              <Button onClick={act("generate")}>
                                Entire story
                              </Button>
                            </div>
                          </>
                        )}
                      </>
                    )}
                  </>
                )}
                {tab === "Evidence" && (
                  <>
                    <p>{plan.angle}</p>
                    <h3>Arithmetic checks</h3>
                    {calculations(plan).map((c) => (
                      <p key={c.expression}>
                        {c.expression} ·{" "}
                        {c.ok
                          ? "Matches"
                          : "Mismatch, calculated " + c.calculated}
                      </p>
                    ))}
                    <p>
                      Only explicit equations are checked here. Verify all
                      numbers, dates and interpretations independently.
                    </p>
                    <details>
                      <summary>Research and hooks</summary>
                      <p>{p.research}</p>
                      {plan.hooks.map((x) => (
                        <p key={x}>{x}</p>
                      ))}
                    </details>
                    {plan.claims.map((c, j) => (
                      <article key={j}>
                        <small>
                          {c.type} / {c.event}
                        </small>
                        <h3>{c.text}</h3>
                        <p>{c.evidence}</p>
                        <a target="_blank" rel="noreferrer" href={c.url}>
                          Open source · {c.published} ↗
                        </a>
                        <p>{c.limits}</p>
                        <CheckBox
                          value={checked.includes(j)}
                          set={(b) =>
                            C(
                              b
                                ? [...checked, j]
                                : checked.filter((x) => x !== j),
                            )
                          }
                        >
                          I checked the original evidence and calculations
                        </CheckBox>
                      </article>
                    ))}
                    <Button onClick={act("review", { review, checked })}>
                      Save checks
                    </Button>
                  </>
                )}
                {tab === "Review" && (
                  <>
                    <h2>Editorial review</h2>
                    {p.issues.map((x) => (
                      <p key={x}>• {x}</p>
                    ))}
                    <div className="grid">
                      {Object.entries(weights).map(([k, max]) => (
                        <Field
                          key={k}
                          label={k + " / " + max}
                          k={k}
                          type="number"
                          min={0}
                          max={max}
                          v={review.scores}
                          set={(scores) => R({ ...review, scores })}
                        />
                      ))}
                    </div>
                    <CheckBox
                      value={review.inspection}
                      set={(inspection) => R({ ...review, inspection })}
                    >
                      Playback, sync, pronunciation, visuals and demos checked
                    </CheckBox>
                    <CheckBox
                      value={review.rights}
                      set={(rights) => R({ ...review, rights })}
                    >
                      Rights, financial rules and disclosures cleared
                    </CheckBox>
                    <div className="flex">
                      <Button onClick={act("review", { review, checked })}>
                        Save review
                      </Button>
                      <Button
                        primary
                        onClick={act("review", {
                          review,
                          checked,
                          approve: true,
                        })}
                      >
                        <Check /> Approve for manual posting
                      </Button>
                    </div>
                  </>
                )}
                {tab === "Publish" && (
                  <>
                    <Field
                      v={plan}
                      set={S}
                      k="caption"
                      area
                      label="Instagram caption"
                      rows={5}
                    />
                    {(!p.audio || p.output?.logoStart != null) && (
                      <p>
                        Copy caption includes “
                        {p.audio ? outroDisclosure : disclosure}” Keep this line
                        with the post.
                      </p>
                    )}
                    <Button onClick={act("caption", { caption: plan.caption })}>
                      Save caption and reset review
                    </Button>
                    <Button
                      onClick={action(() =>
                        copy(JSON.stringify(plan, null, 2)),
                      )}
                    >
                      Copy storyboard JSON
                    </Button>
                    <Button
                      onClick={action(() => copy(postCaption(p, plan.caption)))}
                    >
                      <Copy /> Copy caption
                    </Button>
                    <p>
                      {p.approved
                        ? "Approved. Upload the downloaded Reel in Instagram."
                        : "Complete evidence and review checks before posting. No automatic publishing."}
                    </p>
                    {p.approved && (
                      <label>
                        Published Instagram URL
                        <input
                          value={post}
                          onChange={(e) => H(e.target.value)}
                        />
                      </label>
                    )}
                    <div className="grid">
                      {[
                        "Views",
                        "Reach",
                        "Likes",
                        "Saves",
                        "Shares",
                        "Comments",
                        "Watch seconds",
                        "Followers",
                      ].map((k) => (
                        <Field
                          key={k}
                          label={k}
                          k={k}
                          type="number"
                          v={metrics}
                          set={A}
                        />
                      ))}
                    </div>
                    <label>
                      Creative feedback
                      <textarea
                        value={feedback}
                        onChange={(e) => F(e.target.value)}
                      />
                    </label>
                    <Button
                      onClick={act("metrics", { post, metrics, feedback })}
                    >
                      Save performance
                    </Button>
                  </>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
