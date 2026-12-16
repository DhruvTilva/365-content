// The public embed is a limited preview. It does not enumerate the account's
// entire Reel history. Never infer account totals from a handful of posts.
import { createCanvas, loadImage } from "@napi-rs/canvas";

export function username(value) {
  const name =
    typeof value === "string"
      ? value.trim().replace(/^@/, "").toLowerCase()
      : "";
  if (
    !/^[a-z0-9_](?:[a-z0-9_.]{0,28}[a-z0-9_])?$/.test(name) ||
    name.includes("..")
  )
    throw Error("Enter a username such as @terminal365, without a URL.");
  return name;
}
const count = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : null);
export function parseProfile(html, name) {
  const raw = html.match(
    /"isProfileEmbed"\s*:\s*true[^{}]{0,256}?"contextJSON"\s*:\s*("(?:[^"\\]|\\.)*")/,
  );
  if (!raw) return null;
  const profile = JSON.parse(JSON.parse(raw[1])).context;
  if (profile?.username?.toLowerCase() !== name || profile.is_private)
    return null;
  const videos = [];
  for (const item of profile.graphql_media ?? []) {
    const m = item?.shortcode_media;
    if (
      !m?.is_video ||
      m.owner?.is_private ||
      m.media_overlay_info ||
      !/^[-\w]{1,32}$/.test(m.shortcode)
    )
      continue;
    videos.push({
      code: m.shortcode,
      caption: String(
        m.edge_media_to_caption?.edges?.[0]?.node?.text ?? "",
      ).slice(0, 300),
      likes: m.like_and_view_counts_disabled
        ? null
        : count(m.edge_liked_by?.count),
      comments: m.comments_disabled
        ? null
        : count(m.edge_media_to_comment?.count),
      views: m.like_and_view_counts_disabled ? null : count(m.video_view_count),
      hidden: !!m.like_and_view_counts_disabled,
      photo: m.display_resources?.[0]?.src ?? m.display_url,
    });
    if (videos.length === 6) break;
  }
  return {
    name: profile.full_name || name,
    photo: profile.profile_pic_url,
    followers: count(profile.followers_count),
    posts: count(profile.posts_count),
    videos,
  };
}

async function read(url, limit, signal) {
  const res = await fetch(url, {
    redirect: "error",
    credentials: "omit",
    signal: AbortSignal.any([signal, AbortSignal.timeout(7000)]),
  });
  if (!res.ok) {
    await res.body?.cancel();
    throw Error(String(res.status));
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of res.body) {
    size += chunk.byteLength;
    if (size > limit) throw Error("Preview too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function photo(url, width, signal) {
  try {
    const src = new URL(url);
    if (
      src.protocol !== "https:" ||
      src.port ||
      src.username ||
      src.password ||
      !/(^|\.)(cdninstagram\.com|fbcdn\.net)$/.test(src.hostname)
    )
      return null;
    const bytes = await read(src, 2500000, signal);
    if (bytes[0] !== 255 || bytes[1] !== 216) return null;
    const img = await loadImage(bytes);
    const canvas = createCanvas(
      width,
      Math.max(1, Math.min(720, Math.round((width * img.height) / img.width))),
    );
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.84);
  } catch {
    return null;
  }
}

// Read only a count attached to the requested public video, if available.
export function publicViews(html, code) {
  for (const match of html.matchAll(
    /"contextJSON"\s*:\s*("(?:[^"\\]|\\.)*")/g,
  )) {
    const data = JSON.parse(JSON.parse(match[1]));
    const media = data.gql_data?.shortcode_media;
    if (
      data.context?.shortcode === code &&
      media?.shortcode === code &&
      !media.like_and_view_counts_disabled &&
      !media.owner?.is_private
    )
      return count(media.video_view_count);
  }
  return null;
}

export async function publicProfile(name) {
  name = username(name);
  const signal = AbortSignal.timeout(22000);
  let profile;
  try {
    const html = await read(
      "https://www.instagram.com/" + name + "/embed/",
      3000000,
      signal,
    );
    profile = parseProfile(html.toString(), name);
  } catch {}
  if (!profile)
    throw Error(
      "Instagram did not return a public preview. Check the username, connection and profile embedding settings, or try again later.",
    );
  profile.photo = await photo(profile.photo, 112, signal);
  let allowDetails = true;
  const videos = profile.videos.slice();
  async function worker() {
    while (videos.length) {
      const video = videos.shift();
      video.photo = await photo(video.photo, 360, signal);
      if (
        allowDetails &&
        !video.hidden &&
        video.views === null &&
        !signal.aborted
      ) {
        try {
          const html = await read(
            "https://www.instagram.com/reel/" + video.code + "/embed/",
            3000000,
            signal,
          );
          video.views = publicViews(html.toString(), video.code);
        } catch {
          allowDetails = false;
        }
      }
    }
  }
  await Promise.all([worker(), worker()]);
  return { ...profile, updated: new Date().toISOString() };
}
