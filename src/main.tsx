import {
  illustrated,
  locationFor,
  storyPeople,
  storyVoices,
  settingsForStory,
} from "../story.mjs";
import ProductionConsole, { RunHistory } from "./ProductionConsole";
import Guide from "./Guide";
import SharedFolder from "./SharedFolder";
import { wrapScenes } from "../market-wrap.mjs";
import Dashboard from "./Dashboard";
import { screenshots } from "../screenshots.mjs";
/// <reference types="vite/client" />
import { calculations } from "../arithmetic.mjs";
import React, { useState as state, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Sun,
  Moon,
  LayoutDashboard,
  BookOpen,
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
  endingFor,
  signoffFrames,
  outroFrames,
} from "../runtime.mjs";
import { intentions, intentFor, direction } from "../performance.mjs";
import castDemo from "../samples/Cast/Meet-the-cast.mp4?url";
import CastPortrait from "./CastPortrait";
import {
  roster,
  portraitNames,
  suggestedRoles,
  supportFor,
  acting,
} from "../cast.mjs";
import {
  series,
  defaults,
  weights,
  genders,
  formats,
  sceneChoices,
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
const media = (p, k = "cover") =>
  p.local
    ? "/local-video/" + p.id
    : "/media/" + p.id + "/" + (p.output[k] ?? p.output.file);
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
function CheckBox({ children, value, set, disabled = false }) {
  return (
    <label className="check">
      <input
        type="checkbox"
        disabled={disabled}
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
    characters:
      v.characters === "Bull & Bear" ? "Bull Bhai" : (v.characters ?? "Auto"),
    supporting:
      v.characters === "Bull & Bear" ? ["Bear Bhai"] : (v.supporting ?? "Auto"),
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
function Listen({ v, s, set }) {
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
        storyVoice: s.storyVoice,
        lessonStart: s.lessonStart,
        speaker: s.speaker,
        // Preview the already resolved speaker, including Auto hosts from the full plan.
        characters: actorFor(v, s) ?? "Off",
        supporting: "Auto",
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
      {illustrated(v) && (
        <p>
          Voice ·{" "}
          {v.castVoices &&
          v.format !== "Narrator" &&
          s.storyVoice &&
          s.storyVoice !== "Auto"
            ? s.storyVoice
            : v.voice + " narrator"}
        </p>
      )}
      {v.castVoices && actorFor(v, s) && (
        <p>
          Voice · {actorFor(v, s)} · {acting[actorFor(v, s)]?.direction}
        </p>
      )}
      {err && <p>{err}</p>}
      {url && spoken !== s.speech && <p>Spoken as · {spoken}</p>}
      {url && <audio ref={releaseOnDetach} controls autoPlay src={url} />}
      {genders.includes(v.voice) && (
        <p>Take {(s.take || 0) + 1}. Render edits to use this take.</p>
      )}
    </>
  );
}
function chooseHost(v, characters) {
  const remaining = Array.isArray(v.supporting)
    ? v.supporting.filter((name) => name !== characters)
    : v.supporting;
  return {
    ...v,
    characters,
    supporting:
      Array.isArray(remaining) && !remaining.length
        ? "Off"
        : (remaining ?? "Auto"),
  };
}

function SupportingPicker({ v, set }) {
  const support = supportFor(v);
  const selected = Array.isArray(support) ? support : [];
  const change = (supporting) => set({ ...v, supporting });
  return (
    <details className="support-picker">
      <summary>
        Supporting characters{" "}
        <span>
          {selected.length ? selected.join(", ") : support}
          <ChevronDown />
        </span>
      </summary>
      <div className="support-options">
        {["Auto", "Off"].map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={support === mode}
            onClick={() => change(mode)}
          >
            {mode}
          </button>
        ))}
      </div>
      <p>
        Auto picks guests when useful. Choose names to limit the cast, or Off
        for the host alone.
      </p>
      {selected.length === portraitNames.length - 1 &&
        v.characters === "Auto" && (
          <p>One character stays available to host.</p>
        )}
      <div className="support-list">
        {portraitNames
          .filter((name) => name !== v.characters)
          .map((name) => (
            <CheckBox
              key={name}
              disabled={
                selected.length === portraitNames.length - 1 &&
                !selected.includes(name)
              }
              value={selected.includes(name)}
              set={(on) => {
                const next = on
                  ? [...selected, name]
                  : selected.filter((n) => n !== name);
                change(next.length ? next : "Off");
              }}
            >
              {name}
            </CheckBox>
          ))}
      </div>
    </details>
  );
}

function CastPicker({ v, set }) {
  const [showCastVideo, show] = state(false);
  const [host, guest] = suggestedRoles(v);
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
        {host
          ? (v.characters === "Auto"
              ? "Suggested host · "
              : "Primary host · ") + host
          : "Story characters are off."}
        {guest && " · Possible guest · " + guest}
      </p>
      <div className="cast-grid">
        {roster.map(({ name, role }) => (
          <button
            key={name}
            type="button"
            title={role}
            aria-label={name}
            aria-pressed={v.characters === name}
            onClick={() => set(chooseHost(v, name))}
          >
            <CastPortrait name={name} />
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
function studioDefaults({ music, draft, dictionary, color }) {
  return { ...defaults, castVoices: true, music, draft, dictionary, color };
}
function PlaybackOptions({ v, set }) {
  return (
    <>
      <CheckBox value={v.music} set={(music) => set({ ...v, music })}>
        {[1, 3].includes(v.series)
          ? "Background music and scene sounds"
          : "Original background audio"}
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
function Options({ v, set, editor = false, creating = false }) {
  const f = { v, set };
  return (
    <>
      <div className="grid">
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
          v={v}
          set={(next) => set(chooseHost(v, next.characters))}
          label="Primary host"
          k="characters"
          options={["Auto", "Off", ...portraitNames]}
        />
        {!illustrated(v) && v.characters !== "Off" && (
          <SupportingPicker v={v} set={set} />
        )}
        {!editor &&
          !v.audio &&
          (illustrated(v) || !v.castVoices || v.characters === "Off") && (
            <VoiceControls v={v} set={set} />
          )}
      </div>
      {illustrated(v) ? (
        <p>
          Illustrations replace market presenters. Choose the narrator above and
          adjust individual story voices in Scenes.
        </p>
      ) : v.characters === "Off" ? (
        <p>
          No market presenters.
          {v.series === 0 ? " Market Wrap keeps the Bull sign-off." : ""}
        </p>
      ) : (
        v.supporting === "Off" && (
          <p>
            Only the host appears.{!v.audio && " Studio uses solo narration."}
          </p>
        )
      )}
      {(v.characters !== "Off" || illustrated(v)) && !v.audio && (
        <CheckBox
          value={v.castVoices}
          set={(castVoices) => set({ ...v, castVoices })}
        >
          {illustrated(v) ? "Use story voices" : "Use character voices"}
        </CheckBox>
      )}
      {!illustrated(v) && v.characters !== "Off" && (
        <CastPicker v={v} set={set} />
      )}
      {creating &&
        v.series != null &&
        !v.audio &&
        (!v.castVoices || v.characters === "Off") && (
          <Audition voice={v.voice} index={v.series} />
        )}
      {!creating && (
        <details open>
          <summary>Playback &amp; voice options</summary>
          {editor &&
            !v.audio &&
            !illustrated(v) &&
            v.format !== "Narrator" &&
            v.supporting !== "Off" && (
              <p>
                {v.format === "Dialogue"
                  ? "Dialogue uses two voices."
                  : "Auto uses dialogue for Market Mysteries and a single narrator for other series."}{" "}
                You can assign each line in Scenes.
              </p>
            )}
          {editor && (
            <p>
              Only Market Wrap includes the Bull’s {signoffFrames / 30}-second
              sign-off. Every video closes with the {outroFrames / 30}-second
              Terminal365 animation. Auto and Paper end in light mode. Midnight
              ends in dark mode.
            </p>
          )}
          <PlaybackOptions v={v} set={set} />
        </details>
      )}
    </>
  );
}
function Dictionary({ v, set }) {
  const [a, A] = state(""),
    [b, B] = state("");
  return (
    <>
      <p className="muted">What Nobody Noticed has built-in market pronunciations. Add a spelling here to override how Studio reads it. Your entries apply across series.</p>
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
    [page, P] = state("Dashboard"),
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
        ...studioDefaults(db.settings),
        series,
        topic: "",
        instructions: "",
        date: today(),
        research: "",
        ...q,
        provider: "Codex",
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
  const ctx = {
    db,
    refresh,
    projects,
    create,
    open,
    update,
    action,
    copy,
    pending,
    go,
  };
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
            ["Dashboard", LayoutDashboard],
            ["Create", Clapperboard],
            ["Library", Library],
            ["Settings", Settings2],
            ["Guide", BookOpen],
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
          <small>Codex</small>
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
        {page === "Dashboard" ? (
          <Dashboard api={api} create={create} />
        ) : page === "Library" ? (
          <ContentLibrary {...ctx} />
        ) : page === "Settings" ? (
          <Settings {...ctx} />
        ) : page === "Guide" ? (
          <Guide create={create} />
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

function LocalPlayer({ reel, close }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = usePlayer<HTMLVideoElement>();
  const [error, failed] = state(false);
  effect(() => {
    dialog.current.showModal();
    void playAudibly(video.current).catch(() => {});
  }, []);
  return (
    <dialog
      className="reel-player"
      ref={dialog}
      aria-label="Local Reel"
      onClose={close}
    >
      <div className="title">
        <strong>{reel.topic}</strong>
        <button aria-label="Close Reel" onClick={() => dialog.current.close()}>
          <X />
        </button>
      </div>
      <video
        playsInline
        controls
        ref={video}
        src={media(reel, "file")}
        onError={() => failed(true)}
      />
      {reel.audioIssue && (
        <p role="alert">
          {reel.audioIssue}. Check the original before uploading.
        </p>
      )}
      {error && <p>Playback failed. Check the MP4 and refresh the Library.</p>}
      <div className="flex">
        <a href={media(reel, "file")} download={reel.topic + ".mp4"}>
          <Download /> Download MP4
        </a>
      </div>
    </dialog>
  );
}
function ContentLibrary({ projects, open, create, refresh }) {
  const [shared, showShared] = state(false);
  const [saved, showSaved] = state(false);
  const [folder, setFolder] = state<any>({
    folder: "",
    videos: [],
    skipped: [],
  });
  const [choosing, choose] = state(false);
  const [q, Q] = state(""),
    [filter, S] = state("All"),
    [work, showWork] = state(false);
  const [pageIndex, jump] = state(0);
  const [disk, setDisk] = state<any>({ videos: [], skipped: [] });
  const [playing, play] = state<any>(null);
  const [revision, rescan] = state(0);
  const [loading, setLoading] = state(true);
  const [notice, setNotice] = state("");
  effect(() => {
    let stale = false;
    setLoading(true);
    setNotice("");
    Promise.all([
      api("library"),
      refresh(),
      api(shared ? "shared/videos" : "shared"),
    ])
      .then(([data, _, info]) => {
        if (!stale) {
          setDisk(data);
          setFolder({ videos: [], skipped: [], ...info });
          if (shared && !info.folder) showShared(false);
        }
      })
      .catch(() => {
        if (!stale)
          setNotice("Could not refresh local files. Please try again.");
      })
      .finally(() => {
        if (!stale) setLoading(false);
      });
    return () => {
      stale = true;
    };
  }, [revision, shared]);
  const pageSize = 12;
  const unfinished = projects.filter((p) => !p.output || p.missingVideo);
  const reels = disk.videos;
  const completed = projects.filter((p) => p.output && !p.missingVideo);
  const entries = shared
    ? folder.videos
    : work
      ? unfinished
      : saved
        ? completed
        : reels;
  const results = entries.filter(
    (p) =>
      [p.topic, p.label, p.plan?.angle, p.plan?.caption]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()) &&
      (filter === "All" || p.status === filter),
  );
  const current = Math.min(
    pageIndex,
    Math.max(0, Math.ceil(results.length / pageSize) - 1),
  );
  const visible = results.slice(current * pageSize, (current + 1) * pageSize);
  const switchList = (flag, remote = false, archive = false) => {
    showSaved(archive);
    showShared(remote);
    showWork(flag);
    S("All");
    jump(0);
    Q("");
  };
  return (
    <>
      {playing && <LocalPlayer reel={playing} close={() => play(null)} />}
      <section className="title">
        <div>
          <small>ARCHIVE</small>
          <h1>Content library</h1>
        </div>
        <Button primary onClick={() => create()}>
          <Plus /> New Reel
        </Button>
      </section>
      <div className="library-modes">
        <button
          aria-pressed={!shared && !work && !saved}
          onClick={() => switchList(false)}
        >
          Reels ({reels.length})
        </button>
        <button
          aria-pressed={shared}
          onClick={() =>
            folder.folder ? switchList(false, true) : choose(true)
          }
        >
          {folder.folder ? "Shared folder" : "Select Shared Folder"}
        </button>
        <button
          aria-pressed={saved}
          onClick={() => switchList(false, false, true)}
        >
          Saved projects
        </button>
        <button aria-pressed={!shared && work} onClick={() => switchList(true)}>
          Unfinished ({unfinished.length})
        </button>
        <button disabled={loading} onClick={() => rescan(revision + 1)}>
          <RotateCcw />
          {loading ? "Checking…" : "Refresh"}
        </button>
      </div>
      <SharedFolder
        api={api}
        info={folder}
        reels={reels.filter((p) => !p.audioIssue)}
        visible={shared}
        choosing={choosing}
        choose={choose}
        changed={(connected) => {
          switchList(false, connected);
          rescan((r) => r + 1);
        }}
      />
      <>
        {notice && <p>{notice}</p>}
        {!saved && !work && (shared ? folder : disk).skipped.length > 0 && (
          <p>
            Could not read {(shared ? folder : disk).skipped.join(", ")}. Check
            the files and refresh.
          </p>
        )}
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
            aria-label="Filter by status"
            value={filter}
            onChange={(e) => {
              S(e.target.value);
              jump(0);
            }}
          >
            {["All", ...new Set<string>(entries.map((p) => p.status))].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
        </div>
        {work ? (
          visible.map((p) => (
            <button
              className="unfinished-project"
              key={p.id}
              onClick={() => open(p)}
            >
              <div>
                <strong>{p.topic || p.plan?.angle || p.label}</strong>
                <span>
                  {p.date} ·{" "}
                  {p.missingVideo
                    ? "Video file missing · Render again"
                    : p.status === "Blocked"
                      ? "Generation stopped · Open to review or retry"
                      : p.status}
                </span>
              </div>
              <small>{p.missingVideo ? "Missing file" : p.status}</small>
              <ArrowUpRight />
            </button>
          ))
        ) : (
          <div className="cards">
            {visible.map((p) => (
              <button
                className="card"
                key={p.id}
                onClick={() => (p.local ? play(p) : open(p))}
              >
                <div className="poster">
                  <img
                    loading="lazy"
                    decoding="async"
                    src={media(p) + "?thumb=1"}
                    onError={(e) => {
                      e.currentTarget.hidden = true;
                    }}
                    alt=""
                  />
                  <Play />
                  <em>{p.status}</em>
                  <time>{clockLabel(p.output.duration)}</time>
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
        )}
        {results.length > pageSize && (
          <div className="flex">
            <Button disabled={!current} onClick={() => jump(current - 1)}>
              Previous
            </Button>
            <span>
              Page {current + 1} of {Math.ceil(results.length / pageSize)}
            </span>
            <Button
              disabled={(current + 1) * pageSize >= results.length}
              onClick={() => jump(current + 1)}
            >
              Next
            </Button>
          </div>
        )}
        {!loading && !results.length && (
          <p>
            {q || filter !== "All"
              ? "No matches. Try a different search or filter."
              : work
                ? "No unfinished projects."
                : "No finished Reels here yet."}
          </p>
        )}
      </>
    </>
  );
}
const restartStudio =
  "Double-click START-STUDIO.cmd to update the running Studio server. It will wait for active jobs to finish.";

function Create({ db, v, set, projects, update, action, copy, pending }) {
  const [expanded, expand] = state(false);
  const field = { v, set };
  const pictures: string[] = screenshots(v);
  const [uploading, reportUpload] = state("");
  const move = (from: number, to: number) => {
    const images = [...pictures];
    images.splice(to, 0, ...images.splice(from, 1));
    set({ ...v, image: undefined, images });
  };
  const upload = (visual: boolean) => (
    <label>
      {visual
        ? v.series === 1
          ? "Story pictures · PNG or JPG"
          : "Screenshots · PNG or JPG"
        : "Voiceover · WAV or MP3"}
      <input
        type="file"
        multiple={visual}
        disabled={pending}
        accept={visual ? "image/png,image/jpeg" : "audio/wav,audio/mpeg"}
        onChange={(e) => {
          const files = Array.from(e.target.files);
          e.target.value = "";
          if (!files.length) return;
          action(async () => {
            if (visual && pictures.length + files.length > 120)
              throw Error("Choose up to 120 images.");
            try {
              for (const [i, file] of files.entries()) {
                reportUpload(
                  visual
                    ? "Uploading screenshot " + (i + 1) + " of " + files.length
                    : "Uploading voiceover…",
                );
                const f = new FormData();
                f.append("file", file);
                const r = await api("upload?series=" + v.series, f);
                if (r.visual !== visual)
                  throw Error("Wrong media type for " + file.name);
                set((current) =>
                  visual
                    ? {
                        ...current,
                        image: undefined,
                        images: [...screenshots(current), r.id],
                      }
                    : { ...current, audio: r.id },
                );
              }
            } finally {
              reportUpload("");
            }
          })();
        }}
      />
      {!visual && v.audio && (
        <button
          disabled={pending}
          onClick={() => set({ ...v, audio: undefined })}
        >
          Remove recording ×
        </button>
      )}
    </label>
  );
  const guide = guides[v.series];
  const prompt = research(v);
  const words = v.research.trim().split(/\s+/).filter(Boolean).length;
  const mismatch = historicalMismatch(v);
  const needEvidence = [0, 4].includes(v.series) && !words;
  const needFeature = v.series === 2 && (!v.topic.trim() || !pictures.length);
  const missing = !db.studioVersion
    ? restartStudio
    : needFeature
      ? "Add the feature name and screenshot."
      : needEvidence
        ? "Add research notes for this series."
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
              {v.series === 1 &&
                " Tell one complete story at its natural length."}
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
              <p>
                Attach the same screenshots in step order when asking for
                research.
              </p>
            )}
            <Field
              {...field}
              k="research"
              label="Research notes"
              area
              rows={6}
              placeholder={
                v.series === 0
                  ? "Paste the day’s developments. Studio will prioritise material news and skip routine index recaps."
                  : v.series === 1
                    ? "Paste the scene and continuity note. Include any earlier choices the characters need to remember."
                    : v.series === 4
                      ? "Paste the headline, overlooked detail, figures, calculation and source notes. Include any evidence against the claim."
                      : "Paste a short brief or a full report. The writer will pick one angle, check the evidence and keep the caveats that matter."
              }
            />
            {words > 0 && (
              <div className="notes-info" aria-live="polite">
                {words.toLocaleString("en-IN")} words
                {words > 600 && " · Long report received"}
              </div>
            )}
            {mismatch && (
              <div className="mismatch">
                <strong>These notes look historical.</strong>
                <p>
                  Market Wrap covers {v.date}. To explore how a past event
                  affected a young investor, keep these notes and switch series.
                </p>
                <Button onClick={() => set({ ...v, series: 1 })}>
                  Switch to {series[1]} <ArrowRight />
                </Button>
              </div>
            )}
            <details
              open={v.series === 2 || Boolean(v.audio || pictures.length)}
            >
              <summary>
                {v.series === 1 ? "Story pictures" : "Screenshots"} &amp;
                recorded voiceover
              </summary>
              <div className="grid">
                {upload(true)}
                {upload(false)}
              </div>
              {uploading && <p role="status">{uploading}</p>}
              {(v.series === 2 || pictures.length > 0) && (
                <p>
                  Select multiple screenshots or add more later. Arrange them in
                  the order you want to explain the feature.
                </p>
              )}
              {pictures.length > 0 && (
                <ol className="demo-steps">
                  {pictures.map((file, i) => (
                    <li key={file}>
                      <img
                        loading="lazy"
                        decoding="async"
                        alt={"Screenshot " + (i + 1)}
                        src={"/api/screenshots/" + file}
                      />
                      <div>
                        <strong>Step {i + 1}</strong>
                        <button
                          aria-label={"Move screenshot " + (i + 1) + " earlier"}
                          disabled={pending || i === 0}
                          onClick={() => move(i, i - 1)}
                        >
                          ↑
                        </button>
                        <button
                          aria-label={"Move screenshot " + (i + 1) + " later"}
                          disabled={pending || i === pictures.length - 1}
                          onClick={() => move(i, i + 1)}
                        >
                          ↓
                        </button>
                        <button
                          aria-label={"Remove screenshot " + (i + 1)}
                          disabled={pending}
                          onClick={() =>
                            set({
                              ...v,
                              image: undefined,
                              images: pictures.filter((_, j) => j !== i),
                            })
                          }
                        >
                          ×
                        </button>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
              <p>
                Recordings play at their original pace. Studio adds{" "}
                {endingFor(v.series) / 30} seconds for the ending.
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
              <b>{v.series === 1 ? "No time limit" : "5 min max"}</b>
            </div>
            <p>
              {v.series === 1
                ? "One complete story, timed to the narration. Auto uses illustrated scenes and story voices."
                : v.audio
                  ? "Your recording sets the timing."
                  : v.series === 4
                    ? "The explanation sets the length. Five minutes is the maximum, including the ending."
                    : "Each shot follows the spoken line."}{" "}
              {v.series === 0
                ? "Includes the Bull sign-off and Terminal365 animation (6.1s)."
                : "Ends with the Terminal365 animation (2.7s)."}
            </p>
          </div>
          <Options {...field} creating />
          {[1, 3].includes(v.series) && (
            <CheckBox value={v.music} set={(music) => set({ ...v, music })}>
              Background music and scene sounds
            </CheckBox>
          )}
          <p className="generate-note">
            {missing ||
              "Codex will use your notes and attached screenshots to write the script. It may check public sources."}
          </p>
          <Button
            primary
            disabled={pending || Boolean(missing) || !v.date}
            onClick={action(() =>
              update("projects", { ...v, save: false, plan: undefined }),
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
  const [v, set] = state(studioDefaults(db.settings));
  return (
    <>
      <h1>Studio settings</h1>
      <div className="layout">
        <section>
          <h2>Production defaults</h2>
          <PlaybackOptions v={v} set={set} />
          <Field v={v} set={set} type="color" label="Brand accent" k="color" />
          <Button primary onClick={action(() => update("settings", v))}>
            Save settings
          </Button>
        </section>
        <section>
          <h2>AI connection</h2>
          <AccountPanel />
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

function projectError(error: string) {
  if (error.startsWith("Codex unavailable"))
    return "Codex was unavailable. Check your sign-in in Settings before retrying.";
  if (/claims\.\d+\.(url|published|event)\b/.test(error))
    return "An earlier attempt stopped during a citation check. Choose Retry / resume to use your research notes. No links are required.";
  return error;
}
function Editor({ p, open, create, update, action, pending, copy, db }) {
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
  const choices = ["Auto", "Show", "Hide", ...sceneChoices({ ...v, plan })];
  const shots = plan ? wrapScenes({ ...v, plan }) : [];
  const shot = shots[i];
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
          <h1>
            {p.preview?.title ||
              p.topic ||
              plan?.scenes[0]?.title ||
              (db.busy === p.id ? "Creating your Reel" : "Untitled Reel")}
          </h1>
        </div>
        <Button onClick={() => create(p.series, p)}>Reuse brief</Button>
      </div>
      {p.partIds && (
        <div className="prompt-tools">
          {p.partIds.map((id, i) => (
            <Button
              key={id}
              disabled={id === p.id}
              onClick={() => open({ id })}
            >
              Part {i + 1}
            </Button>
          ))}
        </div>
      )}
      {db.busy === p.id ? (
        <ProductionConsole p={p} onStop={act("cancel")} pending={pending} />
      ) : (
        <>
          <RunHistory run={p.productionLog} />
          {p.missingVideo && (
            <p className="alert">
              Video file missing. Use Render edits to recreate it from the saved
              scenes.
            </p>
          )}
          {p.batchWarning && <p className="alert">{p.batchWarning}</p>}
          {p.error && (
            <section className="alert">
              {db.studioVersion ? projectError(p.error) : restartStudio}{" "}
              {db.studioVersion && (
                <Button onClick={act("resume")}>Retry / resume</Button>
              )}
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
                      {shots.map((scene, j) => (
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
                          {v.series === 1 && scene.lessonStart && (
                            <b className="khabar-index">Lesson</b>
                          )}
                          {v.series === 0 && scene.storyStart && (
                            <b className="khabar-index">
                              Khabar {scene.storyNumber}
                            </b>
                          )}
                          {j + 1} ·{" "}
                          {p.output
                            ? p.output.times[j].start.toFixed(1) + "s"
                            : scene.kind}
                        </button>
                      ))}
                    </div>
                    {v.series === 0 && (
                      <div className="khabar-panel">
                        <b>Khabar {shot.storyNumber}</b>
                        {i > 0 && (
                          <CheckBox
                            value={shot.storyStart}
                            set={(storyStart) => set({ ...s, storyStart })}
                          >
                            Start new khabar
                          </CheckBox>
                        )}
                        <div>
                          {shot.announcement ? (
                            <>
                              Host opens with{" "}
                              <span lang="hi">{shot.announcement}</span>
                            </>
                          ) : v.audio ? (
                            "Numbers appear on screen. Your recording stays unchanged."
                          ) : (
                            "Continues the current story."
                          )}
                        </div>
                      </div>
                    )}
                    <p>{s.direction}</p>
                    <div className="grid">
                      {(illustrated(v) ||
                        !v.castVoices ||
                        v.characters === "Off" ||
                        v.audio) && <VoiceControls v={v} set={V} />}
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
                    {!illustrated(v) &&
                      s.kind === "dial" &&
                      v.characters !== "Off" && (
                        <>
                          <Field
                            v={{
                              ...s,
                              character:
                                shot.announcement && s.character !== "Hide"
                                  ? "Auto"
                                  : choices.includes(s.character)
                                    ? portraitNames.includes(s.character)
                                      ? actorFor({ ...v, plan }, s)
                                      : s.character
                                    : "Auto",
                            }}
                            set={(next) =>
                              set(
                                portraitNames.includes(v.characters) &&
                                  portraitNames.includes(next.character)
                                  ? {
                                      ...next,
                                      speaker:
                                        next.character === v.characters
                                          ? "Host"
                                          : "Guest",
                                    }
                                  : next,
                              )
                            }
                            label="Character in this scene"
                            k="character"
                            options={
                              shot.announcement ? ["Auto", "Hide"] : choices
                            }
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
                            {castFor({ ...v, plan }, shot, i)
                              ? actorFor({ ...v, plan }, shot) +
                                " · " +
                                intentFor(shot)
                              : "No character"}
                          </p>
                        </>
                      )}
                    {!illustrated(v) && dialogue(v) && !shot.announcement && (
                      <Field
                        v={{ ...s, speaker: s.speaker ?? "Auto" }}
                        set={(next) =>
                          set({
                            ...next,
                            character: portraitNames.includes(s.character)
                              ? "Auto"
                              : s.character,
                          })
                        }
                        label={
                          "Speaker · " + (guestLine(v, s) ? "Guest" : "Host")
                        }
                        k="speaker"
                        options={["Auto", "Host", "Guest"]}
                      />
                    )}
                    {v.series === 1 &&
                      !v.audio &&
                      v.castVoices &&
                      v.format !== "Narrator" && (
                        <Field
                          label="Story voice"
                          v={{ ...s, storyVoice: s.storyVoice ?? "Auto" }}
                          set={set}
                          k="storyVoice"
                          options={storyVoices}
                        />
                      )}
                    {s.kind === "illustration" &&
                      ["Home", "Beach", "Office", "City"].includes(
                        locationFor(s),
                      ) && (
                        <Field
                          label="People in the illustration"
                          v={{ ...s, people: s.people ?? "Auto" }}
                          set={set}
                          k="people"
                          options={storyPeople}
                        />
                      )}
                    {s.kind === "illustration" && (
                      <Field
                        label="Illustrated setting"
                        v={{ ...s, location: s.location ?? "Auto" }}
                        set={set}
                        k="location"
                        options={settingsForStory}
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
                          actorFor({ ...v, plan }, shot),
                          shot.announcement,
                          s.speaker,
                          s.storyVoice,
                          s.lessonStart,
                          s.reading,
                          s.speech,
                          s.caption,
                          s.title,
                          s.hero,
                          s.kind,
                          s.points,
                        ])}
                        v={{ ...v, plan }}
                        s={shot}
                        set={({ take }) => set({ ...s, take })}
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
                        set={(next) =>
                          set({
                            ...next,
                            screenshot:
                              next.kind === "demo"
                                ? (next.screenshot ?? 1)
                                : undefined,
                          })
                        }
                        k="kind"
                        options={[
                          "dial",
                          ...(v.series === 3 ? ["clue"] : []),
                          "illustration",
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
                    {s.kind === "demo" && screenshots(p).length > 0 && (
                      <div className="demo-choice">
                        <label>
                          {v.series === 1
                            ? "Picture for this scene"
                            : "Screenshot for this scene"}
                          <select
                            value={s.screenshot ?? 1}
                            onChange={(e) =>
                              set({ ...s, screenshot: Number(e.target.value) })
                            }
                          >
                            {screenshots(p).map((file, j) => (
                              <option value={j + 1} key={file}>
                                Step {j + 1}
                              </option>
                            ))}
                          </select>
                        </label>
                        <img
                          alt="Selected screenshot"
                          src={
                            "/api/screenshots/" +
                            screenshots(p)[(s.screenshot ?? 1) - 1]
                          }
                        />
                      </div>
                    )}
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
                    {v.series === 0 && plan.wrapOmissions?.length > 0 && (
                      <details open>
                        <summary>
                          Stories the writer left out (
                          {plan.wrapOmissions.length})
                        </summary>
                        {plan.wrapOmissions.map(({ topic, reason }, j) => (
                          <p key={j}>
                            <b>{topic}</b> — {reason}
                          </p>
                        ))}
                      </details>
                    )}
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
                          {c.type}
                          {c.event && " / " + c.event}
                        </small>
                        <h3>{c.text}</h3>
                        <p>{c.evidence}</p>
                        {c.url ? (
                          <a target="_blank" rel="noreferrer" href={c.url}>
                            Open source{c.published && " · " + c.published} ↗
                          </a>
                        ) : null}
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
                          {c.type === "hypothetical"
                            ? "I checked the assumptions and calculations"
                            : "I checked the evidence and calculations"}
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
                    {(!p.audio ||
                      (p.output?.logoStart != null &&
                        p.output.bull !== false)) && (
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
