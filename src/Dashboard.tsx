import React, { useState, useEffect } from "react";
import {
  ArrowUpRight,
  Camera,
  Check,
  Eye,
  Film,
  Heart,
  MessageCircle,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import "./dashboard.css";

type Video = {
  code: string;
  caption: string;
  photo?: string;
  views: number | null;
  likes: number | null;
  comments: number | null;
};
type Account = {
  username: string;
  profile?: {
    name: string;
    photo?: string;
    updated: string;
    followers: number | null;
    posts: number | null;
    videos: Video[];
  };
};
const format = (n: number) => n.toLocaleString("en-IN");

export default function Dashboard({ api, create }) {
  const [account, update] = useState<Account>({ username: "" });
  const [input, edit] = useState("");
  const [pending, busy] = useState("load");
  const [error, fail] = useState("");
  const [changing, change] = useState(false);
  const { username, profile } = account;
  const url = "https://www.instagram.com/" + username + "/";
  useEffect(() => {
    let active = true;
    api("dashboard")
      .then((data) => {
        if (active) {
          update(data);
          edit(data.username);
        }
      })
      .catch((e) => {
        if (active) fail(e.message);
      })
      .finally(() => {
        if (active) busy("");
      });
    return () => {
      active = false;
    };
  }, []);
  async function run(action: string) {
    if (pending) return;
    busy(action);
    fail("");
    try {
      const data = await api("dashboard", {
        action,
        username: action === "save" ? input : username,
      });
      update(data);
      edit(data.username);
      change(false);
    } catch (e) {
      fail(e.message);
    } finally {
      busy("");
    }
  }
  const shown = profile?.videos.filter((v) => v.views !== null) ?? [];
  const external = { target: "_blank", rel: "noopener noreferrer" };
  return (
    <div className="dashboard">
      <section className="title">
        <div>
          <small>INSTAGRAM</small>
          <h1>Dashboard</h1>
        </div>
        <button className="primary" onClick={() => create()}>
          <Plus /> New Reel
        </button>
      </section>
      <section className="ig-account">
        {pending === "load" ? (
          <p>Opening Dashboard…</p>
        ) : !username || changing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run("save");
            }}
          >
            <div className="ig-heading">
              <span className="ig-icon">
                <Camera />
              </span>
              <div>
                <h2>
                  {username ? "Change account" : "Add your Instagram account"}
                </h2>
                <p>
                  Save a public username here, then click Refresh to load its
                  public profile and videos.
                </p>
              </div>
            </div>
            <div className="ig-form">
              <label>
                Instagram username
                <input
                  value={input}
                  placeholder="@yourusername"
                  autoComplete="off"
                  spellCheck={false}
                  disabled={!!pending}
                  onChange={(e) => edit(e.target.value)}
                />
              </label>
              <button className="primary" disabled={!!pending || !input.trim()}>
                <Check /> Save username
              </button>
              {username && (
                <button
                  type="button"
                  disabled={!!pending}
                  onClick={() => {
                    change(false);
                    edit(username);
                    fail("");
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
            {username ? (
              <p>
                Changing accounts replaces the saved preview.{" "}
                <button
                  className="ig-remove"
                  type="button"
                  disabled={!!pending}
                  onClick={() => run("clear")}
                >
                  <Trash2 /> Remove account
                </button>
              </p>
            ) : (
              <p>Saved on this computer. No Instagram password required.</p>
            )}
          </form>
        ) : (
          <>
            <div className="ig-top">
              <div className="ig-heading">
                {profile?.photo ? (
                  <img className="ig-icon" src={profile.photo} alt="" />
                ) : (
                  <span className="ig-icon">
                    <Camera />
                  </span>
                )}
                <div>
                  <h2>{profile?.name || "@" + username}</h2>
                  <a href={url} {...external}>
                    {profile?.name ? "@" + username : "Open profile"}
                    <ArrowUpRight />
                  </a>
                </div>
              </div>
              <div className="flex">
                <button
                  disabled={!!pending}
                  onClick={() => {
                    change(true);
                    fail("");
                  }}
                >
                  Change account
                </button>
                <button
                  className="primary"
                  disabled={!!pending}
                  onClick={() => run("refresh")}
                >
                  <RotateCcw />
                  {pending ? "Refreshing…" : "Refresh"}
                </button>
              </div>
            </div>
            <p role="status">
              {profile
                ? "Last refreshed " +
                  new Date(profile.updated).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }) +
                  " · Manual refresh only"
                : "Username saved. Click Refresh to load public posts from Instagram."}
            </p>
            {profile && (
              <div className="ig-counts">
                {profile.followers != null && (
                  <div>
                    Followers<strong>{format(profile.followers)}</strong>
                  </div>
                )}
                {profile.posts != null && (
                  <div>
                    Total posts<strong>{format(profile.posts)}</strong>
                  </div>
                )}
                <div>
                  Videos shown<strong>{profile.videos.length}</strong>
                </div>
                {shown.length > 0 && (
                  <div>
                    Views on {shown.length}{" "}
                    {shown.length === 1 ? "video" : "videos"}
                    <strong>
                      {format(shown.reduce((sum, v) => sum + v.views, 0))}
                    </strong>
                  </div>
                )}
              </div>
            )}
          </>
        )}
        {error && (
          <p className="ig-error" aria-live="assertive">
            {error}
            {profile && !changing ? " Showing the last saved preview." : ""}
          </p>
        )}
      </section>
      {username && !changing && (
        <div className="ig-feed">
          <div className="ig-top">
            <h2>Public Reels &amp; videos</h2>
            <a href={url + "reels/"} {...external}>
              All Reels on Instagram <ArrowUpRight />
            </a>
          </div>
          {profile && (
            <p>
              Instagram shows a selection of posts. View counts cover only the
              videos with public numbers.
            </p>
          )}
          {profile?.videos.length ? (
            <div className="ig-grid">
              {profile.videos.map((v, i) => (
                <a
                  key={v.code}
                  href={"https://www.instagram.com/p/" + v.code + "/"}
                  {...external}
                  className="ig-card"
                >
                  <div className="ig-cover">
                    {v.photo ? (
                      <img
                        src={v.photo}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <Film />
                    )}
                    <span>
                      <ArrowUpRight />
                    </span>
                  </div>
                  <div className="ig-caption">
                    {v.caption || "Instagram video " + (i + 1)}
                  </div>
                  <div className="ig-metrics">
                    {v.views != null && (
                      <span>
                        <Eye />
                        {format(v.views)} views
                      </span>
                    )}
                    {v.likes != null && (
                      <span>
                        <Heart />
                        {format(v.likes)} likes
                      </span>
                    )}
                    {v.comments != null && (
                      <span>
                        <MessageCircle />
                        {format(v.comments)} comments
                      </span>
                    )}
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="ig-empty">
              <Film />
              <p>
                {pending
                  ? "Checking Instagram…"
                  : profile
                    ? "Instagram returned no videos in this public preview."
                    : "Your public videos will appear here after you refresh."}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
