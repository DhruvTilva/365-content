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
  RotateCcw,
  Play,
  Search,
  Check,
  FileText,
} from "lucide-react";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "@fontsource/dm-sans/800.css";
import "./studio.css";
import {
  series,
  defaults,
  weights,
  genders,
  delivery,
  genderOf,
  postCaption,
  disclosure,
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
  return { ...v, voice: genderOf(v.voice), pace: "Conversational" };
}
function VoiceControls({ v, set }) {
  return v.audio ? (
    <p>Using your recording at its original speed.</p>
  ) : (
    <Field v={v} set={set} label="Narrator" k="voice" options={genders} />
  );
}
function Audition({ voice, index }) {
  return (
    <div className="audition">
      <p>
        <strong>Voice preview</strong> · {delivery[index].tone}
      </p>
      <audio
        controls
        preload="metadata"
        key={voice + "-" + index}
        aria-label={series[index] + " · " + voice}
        src={"/voice/" + voice + "-" + index}
      />
    </div>
  );
}
function Listen({ v, s, set }) {
  const [url, U] = state(""),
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
        take,
      });
      if (active.current) {
        set({ ...s, take });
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
        <Button disabled={busy} onClick={() => listen(s.take || 0)}>
          <AudioLines />
          {busy ? "Preparing…" : "Hear this line"}
        </Button>
        {genders.includes(v.voice) && (
          <Button
            disabled={busy}
            onClick={() => listen(((s.take || 0) + 1) % 1000)}
          >
            Another take
          </Button>
        )}
      </div>
      {err && <p>{err}</p>}
      {url && <audio controls autoPlay src={url} />}
      {genders.includes(v.voice) && (
        <p>Take {(s.take || 0) + 1}. Render edits to use this take.</p>
      )}
    </>
  );
}
function Options({ v, set, editor = false }) {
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
        <label>
          Target duration
          <select
            value={v.duration}
            onChange={(e) => set({ ...v, duration: Number(e.target.value) })}
          >
            {[30, 45, 60, 90].map((n) => (
              <option key={n} value={n}>
                {n} seconds
              </option>
            ))}
          </select>
        </label>
        <Field
          {...f}
          label="Visual style"
          k="style"
          options={["Auto", "Midnight", "Paper"]}
        />
        {!editor && <VoiceControls v={v} set={set} />}
      </div>
      {!editor && v.series != null && !v.audio && (
        <Audition voice={v.voice} index={v.series} />
      )}
      <p>
        Timing follows narration. The Terminal365 outro adds 2.7 seconds. Auto
        and Paper end in light mode. Midnight ends in dark mode.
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
  const refresh = () => api("state").then(D);
  effect(() => {
    refresh().catch((e) => M(e.message));
  }, []);
  effect(() => {
    if (db?.busy) {
      const t = setInterval(refresh, 1200);
      return () => clearInterval(t);
    }
  }, [db?.busy]);
  effect(() => {
    if (msg) {
      const t = setTimeout(() => M(""), 7000);
      return () => clearTimeout(t);
    }
  }, [msg]);
  if (!db) return <main>{msg || "Opening Terminal365…"}</main>;
  const projects = db.projects,
    p = projects.find((x) => x.id === id);
  const go = (k) => {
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
    if (q.id) open(q);
    else M("Saved");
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
          <Editor {...ctx} key={id + p.updated} p={p} />
        ) : null}
      </main>
      {msg && (
        <div role="alert" onClick={() => M("")}>
          {msg}
        </div>
      )}
    </>
  );
}
function Home({ projects, open, create, go, home }) {
  const [q, Q] = state(""),
    [filter, S] = state("All");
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
            onChange={(e) => Q(e.target.value)}
          />
          <select value={filter} onChange={(e) => S(e.target.value)}>
            {["All", ...new Set<string>(projects.map((p) => p.status))].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
        </div>
      )}
      <div className="cards">
        {results.slice(0, home ? 4 : undefined).map((p) => (
          <button className="card" key={p.id} onClick={() => open(p)}>
            <div className="poster">
              {p.output ? <img src={media(p)} alt="" /> : <Clapperboard />}
              <em>{p.status}</em>
              <time>{Math.round(p.output?.duration || p.duration)}s</time>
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
  const [text, T] = state(""),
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
  return (
    <>
      <h1>Create Reel</h1>
      <div className="layout">
        <section>
          <label>
            Content series
            <select
              value={v.series}
              onChange={(e) => set({ ...v, series: Number(e.target.value) })}
            >
              {series.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <div className="grid">
            <Field
              {...field}
              k="topic"
              label={v.series === 2 ? "Feature name" : "Topic"}
              placeholder="Choose automatically"
            />
            <Field {...field} k="date" type="date" label="Market date · IST" />
          </div>
          {v.topic &&
            projects.some(
              (p) => p.topic.toLowerCase() === v.topic.toLowerCase(),
            ) && <p>Already covered in the library. Choose a fresh angle.</p>}
          <div className="flex">
            <Button
              onClick={action(async () => T((await api("research", v)).text))}
            >
              <FileText /> Research prompt
            </Button>
            {["Gemini", "ChatGPT", "Perplexity"].map((x, i) => (
              <a
                key={x}
                target="_blank"
                rel="noreferrer"
                href={
                  [
                    "https://gemini.google.com",
                    "https://chatgpt.com",
                    "https://www.perplexity.ai",
                  ][i]
                }
              >
                {x} ↗
              </a>
            ))}
          </div>
          {text && (
            <>
              <textarea readOnly value={text} />
              <Button onClick={action(() => copy(text))}>
                <Copy /> Copy prompt
              </Button>
            </>
          )}
          <Field
            {...field}
            k="research"
            label="Research notes"
            area
            rows={9}
            placeholder="Paste sources, facts, context and questions here…"
          />
          <Field {...field} k="sources" label="Source URLs" area rows={2} />
          <div className="grid">
            {upload("image", "image/png,image/jpeg")}
            {upload("audio", "audio/wav,audio/mpeg")}
          </div>
        </section>
        <section>
          <h2>Production</h2>
          <Options {...field} />
          <details open={v.provider !== "Codex"}>
            <summary>Claude Pro / manual exchange</summary>
            <p>
              Copy the brief to your own session. Attach the same screenshot if
              needed. Paste the returned JSON below.
            </p>
            <Button
              onClick={action(async () =>
                copy((await api("exchange", v)).text),
              )}
            >
              <Copy /> Copy creative brief
            </Button>
            <textarea
              placeholder="Paste storyboard JSON"
              rows={6}
              value={json}
              onChange={(e) => J(e.target.value)}
            />
          </details>
          <p>
            {v.provider === "Codex"
              ? "Sends the brief and attached screenshot to your signed-in Codex account. Research may use public web search."
              : "Rendering uses the imported storyboard."}
          </p>
          <div className="flex">
            <Button
              disabled={pending}
              onClick={action(() => update("projects", { ...v, save: true }))}
            >
              Save draft
            </Button>
            <Button
              primary
              disabled={pending}
              onClick={action(() =>
                update("projects", {
                  ...v,
                  plan: json ? JSON.parse(json) : undefined,
                }),
              )}
            >
              <Play /> Generate Reel
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}
function Settings({ db, action, update }) {
  const [v, set] = state(voiceForm(db.settings)),
    [a, A] = state<any>();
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
          <Button onClick={action(async () => A(await api("account")))}>
            Check Codex login
          </Button>
          {a && (
            <p>
              {a.plan} · {a.allowed ? "Available" : "Paused"} ·{" "}
              {a.windows.map((w) => w.used + "% used").join(" / ")}
            </p>
          )}
          <p>
            Claude Pro uses copy and import. No API key required. Local files
            stay in the data folder. Instagram posting is manual.
          </p>
          <h2>Series previews</h2>
          <p>
            Choose Male or Female in production defaults to hear each series.
            These samples use synthesized speech.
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
  const video = useRef<HTMLVideoElement>(null);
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
                      controls
                      playsInline
                      poster={media(p)}
                      src={media(p, "file")}
                    />
                    <p>
                      {p.output.width}p · 30 fps · AAC · {p.output.report}
                    </p>
                    {p.output.outroStart != null && (
                      <button
                        className="brand-jump"
                        onClick={() => {
                          if (video.current) {
                            video.current.currentTime = p.output.outroStart;
                            video.current.play();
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
                      <VoiceControls v={v} set={V} />
                      {!v.audio && <p>{delivery[v.series].tone}</p>}
                    </div>
                    <div className="grid">
                      <Field label="Headline" v={s} set={set} k="title" />
                      <Field label="Hero" v={s} set={set} k="hero" />
                    </div>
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
                          s.speech,
                          s.caption,
                          s.title,
                          s.hero,
                          s.kind,
                          s.points,
                        ])}
                        v={v}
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
                      <Field
                        label="Seconds · uploaded audio weight"
                        type="number"
                        v={s}
                        set={set}
                        k="seconds"
                      />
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
                    {!p.audio && (
                      <p>
                        Copy caption includes “{disclosure}” Keep this line with
                        the post.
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
