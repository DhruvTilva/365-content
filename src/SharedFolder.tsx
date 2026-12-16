import React, { useEffect, useState, useRef } from "react";
import { FolderOpen, Copy } from "lucide-react";

export default function SharedFolder({
  api,
  info,
  reels,
  visible,
  choosing,
  choose,
  changed,
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [folder, setFolder] = useState(""),
    [auto, setAuto] = useState(true),
    [selected, pick] = useState(""),
    [error, fail] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    if (choosing) {
      fail("");
      setFolder(info.folder);
      setAuto(info.folder ? info.auto : true);
      dialog.current.showModal();
    } else dialog.current.close();
  }, [choosing]);
  async function run(action, body = {}) {
    lock(true);
    fail("");
    try {
      const result = await api("shared/" + action, body);
      if (action === "pick") {
        if (result.folder) setFolder(result.folder);
        return;
      }
      choose(false);
      pick("");
      changed(!!result.folder);
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <dialog
        ref={dialog}
        className="shared-picker"
        aria-label="Select Shared Folder"
        onCancel={() => choose(false)}
      >
        <h2>Select Shared Folder</h2>
        <p>
          Choose the same synced folder on each PC. For Google Drive, sign in to{" "}
          <a
            href="https://www.google.com/drive/download/"
            target="_blank"
            rel="noreferrer"
          >
            Drive for desktop
          </a>{" "}
          and select the folder in File Explorer.
        </p>
        <label>
          Folder path
          <input
            placeholder="Paste a folder path or browse"
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
          />
        </label>
        <div className="flex">
          <button disabled={busy} onClick={() => run("pick")}>
            <FolderOpen /> Browse…
          </button>
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={auto}
            onChange={(e) => setAuto(e.target.checked)}
          />
          Copy new full-resolution reels here, including review drafts
        </label>
        <p>
          Existing reels stay on this PC. Anyone with folder access can see
          copied videos.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="flex">
          <button
            className="primary"
            disabled={busy || !folder.trim()}
            onClick={() =>
              run("select", {
                folder: folder.trim().replace(/^"|"$/g, ""),
                auto,
              })
            }
          >
            Use folder
          </button>
          <button disabled={busy} onClick={() => choose(false)}>
            Cancel
          </button>
        </div>
      </dialog>
      {visible && info.folder && (
        <section className="shared-files">
          <div className="flex">
            <strong>{info.folder}</strong>
            <button disabled={busy} onClick={() => choose(true)}>
              Change folder
            </button>
            <button disabled={busy} onClick={() => run("disconnect")}>
              Disconnect
            </button>
          </div>
          <label className="check">
            <input
              type="checkbox"
              disabled={busy}
              checked={info.auto}
              onChange={(e) => run("auto", { auto: e.target.checked })}
            />
            Copy new full-resolution reels here, including review drafts
          </label>
          {info.offline ? (
            <p role="alert">
              Shared folder unavailable. Check Drive for desktop and click
              Refresh. Local reels are safe.
            </p>
          ) : (
            <>
              <details>
                <summary>Share existing reel</summary>
                <div className="flex">
                  <select
                    aria-label="Choose a local reel"
                    value={selected}
                    onChange={(e) => pick(e.target.value)}
                  >
                    <option value="">Choose a local reel</option>
                    {reels.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label} · {p.topic || p.plan?.angle || p.id}
                      </option>
                    ))}
                  </select>
                  <button
                    disabled={!selected || busy}
                    onClick={() =>
                      run("copy", {
                        id: selected,
                        local: !!reels.find((p) => p.id === selected)?.local,
                      })
                    }
                  >
                    <Copy /> Copy to shared folder
                  </button>
                </div>
              </details>
            </>
          )}
          {!choosing && error ? (
            <p role="alert">{error}</p>
          ) : (
            info.notice && <p role="status">{info.notice}</p>
          )}
        </section>
      )}
    </>
  );
}
