import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { localLibrary, reelExports } from "./library.mjs";

export async function pickDirectory() {
  const script = String.raw`
 Add-Type -AssemblyName System.Windows.Forms
 [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
 $owner = New-Object System.Windows.Forms.Form
 $owner.TopMost = $true
 $owner.ShowInTaskbar = $false
 $owner.Opacity = 0
 $dialog = New-Object System.Windows.Forms.FolderBrowserDialog
 $dialog.Description = 'Select the shared reel folder in Google Drive or another synced location'
 try {
   $owner.Show()
   if ($dialog.ShowDialog($owner) -eq [Windows.Forms.DialogResult]::OK) {
     [Console]::Write($dialog.SelectedPath)
   }
 } finally { $dialog.Dispose(); $owner.Dispose() }
 `;
  try {
    const { stdout } = await promisify(execFile)(
      "powershell.exe",
      ["-NoProfile", "-Sta", "-Command", script],
      { windowsHide: true, timeout: 180000 },
    );
    return stdout.trim();
  } catch {
    throw Error(
      "Could not open the Windows folder picker. Paste the folder path instead.",
    );
  }
}

export function sharedLibrary(settings = "data/shared-folder.json", ff) {
  let active,
    notice = "",
    picking = false;
  function bind(folder, auto) {
    return {
      folder,
      auto,
      library: localLibrary(folder, null, null, { create: false, ff }),
      writer: reelExports(folder, { create: false }),
    };
  }
  function save(next) {
    fs.writeFileSync(
      settings + ".tmp",
      JSON.stringify(next ? { folder: next.folder, auto: next.auto } : {}),
    );
    fs.renameSync(settings + ".tmp", settings);
    active = next;
    notice = "";
  }
  if (fs.existsSync(settings)) {
    try {
      const { folder, auto } = JSON.parse(fs.readFileSync(settings, "utf8"));
      if (folder && path.isAbsolute(folder))
        active = bind(folder, auto === true);
    } catch {
      notice = "Select the shared folder again to restore the connection.";
    }
  }
  function status() {
    return { folder: active?.folder || "", auto: !!active?.auto, notice };
  }
  function select(folder, auto) {
    if (
      typeof folder !== "string" ||
      !path.isAbsolute(folder) ||
      folder.includes("\0")
    )
      throw Error("Choose an existing folder in File Explorer.");
    const root = path.resolve(folder);
    if (
      root === path.parse(root).root ||
      [process.cwd(), path.resolve("reels"), path.resolve("data")].includes(
        root,
      )
    )
      throw Error("Select a dedicated shared folder.");
    try {
      if (!fs.statSync(root).isDirectory()) throw Error();
      fs.accessSync(root, fs.constants.R_OK);
    } catch {
      throw Error(
        "Folder unavailable. Check that your sync app is running and that you can open the folder.",
      );
    }
    save(bind(root, auto === true));
    return status();
  }
  function copy(item) {
    if (!active || !item)
      throw Error("Select a shared folder and an available reel.");
    try {
      const dest = active.writer.save(
        item.path,
        item.title,
        item.key,
        item.bytes,
      );
      if (!dest) throw Error();
      notice = "Saved in the shared folder · " + path.basename(dest);
      return status();
    } catch {
      notice =
        "Copy failed. The original is still local. Check folder access and retry with Share existing reel.";
      throw Error(notice);
    }
  }
  return {
    status,
    select,
    copy,
    async pick() {
      if (picking) throw Error("A folder picker is already open.");
      picking = true;
      try {
        return { folder: await pickDirectory() };
      } finally {
        picking = false;
      }
    },
    disconnect() {
      save(null);
      return status();
    },
    auto(value) {
      if (!active || typeof value !== "boolean")
        throw Error("Choose a folder first.");
      save({ ...active, auto: value });
      return status();
    },
    capture: () => (active?.auto ? active : null),
    finished(target, item) {
      if (target && target === active) {
        try {
          copy(item);
        } catch (e) {
          notice = e.message;
        }
      }
    },
    async list() {
      const current = active;
      if (!current) return { ...status(), videos: [], skipped: [] };
      try {
        const result = await current.library.list();
        if (active !== current) return { ...status(), videos: [], skipped: [] };
        return {
          ...status(),
          ...result,
          videos: result.videos.map((v) => ({
            ...v,
            status: v.audioIssue || "Shared",
            label: "Shared folder",
          })),
        };
      } catch {
        return { ...status(), offline: true, videos: [], skipped: [] };
      }
    },
    resolve(id) {
      return active?.library.resolve(id);
    },
  };
}
