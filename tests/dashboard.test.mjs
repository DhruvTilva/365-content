import test from "node:test";
import assert from "node:assert/strict";
import { username, parseProfile, publicViews } from "../dashboard.mjs";

test("Dashboard accepts usernames, never arbitrary addresses", () => {
  assert.equal(username(" @Sample.123_ "), "sample.123_");
  for (const name of [
    "",
    "instagram.com/test",
    "http://localhost/",
    "a..b",
    ".",
    "x".repeat(31),
  ])
    assert.throws(() => username(name));
});
const embed = (context, gql_data) =>
  JSON.stringify({
    isProfileEmbed: true,
    contextJSON: JSON.stringify({ context, gql_data }),
  });
test("Public video preview excludes private posts, photos and hidden counts", () => {
  const m = {
    is_video: true,
    shortcode: "A-1",
    edge_liked_by: { count: 5 },
    video_view_count: 8,
  };
  const profile = {
    username: "studio",
    posts_count: 10,
    graphql_media: [
      m,
      { ...m, shortcode: "b", like_and_view_counts_disabled: true },
      { ...m, owner: { is_private: true } },
      { ...m, is_video: false },
    ].map((shortcode_media) => ({ shortcode_media })),
  };
  const p = parseProfile(embed(profile), "studio");
  assert.equal(p.videos.length, 2);
  assert.equal(p.posts, 10);
  assert.equal(p.followers, null);
  assert.equal(p.videos[0].likes, 5);
  assert.equal(p.videos[1].likes, null);
  assert.equal(p.videos[1].views, null);
  assert.equal(parseProfile(embed(profile), "another"), null);
  assert.equal(parseProfile("unavailable", "studio"), null);
  const post = embed({ shortcode: "A-1" }, { shortcode_media: m });
  assert.equal(publicViews(post, "A-1"), 8);
  assert.equal(publicViews(post, "B"), null);
});
