// Checks that Monid's answers (shapes copied from real runs on 25 Dec 2026) turn into the rows WarmX stores.
import assert from "node:assert/strict";
import { parseMonidRun } from "../src/lib/reddit-parse.ts";

const comments = parseMonidRun(JSON.stringify({
  status: "COMPLETED",
  output: { rows: [
    { comments: null, created: "2026-11-06T11:17:11Z", id: "19s83cyflg5fm", kind: "comment", score: -5, subreddit: "aww", text: "Its a Street Cat, she stays here.", title: "The Family is getting bigger in my backyard ❤️", url: "https://www.reddit.com/r/aww/comments/1xoomyx/comment/19s83cyflg5fm/" },
    { comments: null, created: "2026-12-25T03:29:12Z", id: "19umxniyigy81", kind: "comment", score: 1, subreddit: "IndianEntrepreneur", text: "x", title: "Founders, what's the one thing...", url: "https://www.reddit.com/r/IndianEntrepreneur/comments/1yshc3d/comment/19umxniyigy81/" },
    { id: "broken", kind: "comment" },
  ] },
}));
assert.equal(comments.comments.length, 2);
assert.deepEqual(comments.comments[0], {
  redditId: "t1_19s83cyflg5fm", subreddit: "aww", commentedAt: "2026-11-06T11:17:11.000Z", parentPostId: "t3_1xoomyx",
  parentTitle: "The Family is getting bigger in my backyard ❤️",
  permalink: "https://www.reddit.com/r/aww/comments/1xoomyx/comment/19s83cyflg5fm/", score: -5, replyCount: null,
});
assert.equal(comments.karma, null);

const posts = parseMonidRun({ status: "COMPLETED", output: { rows: [
  { comments: 31, created: "2026-11-05T10:22:49Z", id: "1xof7s5", kind: "post", score: 739, subreddit: "IndiaTech", text: "", title: "Same Same but Different", url: "https://www.reddit.com/r/IndiaTech/comments/1xof7s5/same_same_but_different/" },
] } });
assert.deepEqual(posts.posts[0], { redditId: "t3_1xof7s5", subreddit: "IndiaTech", postedAt: "2026-11-05T10:22:49.000Z", title: "Same Same but Different", permalink: "https://www.reddit.com/r/IndiaTech/comments/1xof7s5/same_same_but_different/", score: 739, commentCount: 31 });

const profile = parseMonidRun({ status: "COMPLETED", output: { found: true, data: { commentKarma: 92, karma: 1000, postKarma: 908, username: "Careful-Assistant481" } } });
assert.equal(profile.karma, 1000);
assert.equal(parseMonidRun({ output: { data: { postKarma: 908, commentKarma: 92 } } }).karma, 1000);

// The 25-row run from 25 Dec: Reddit timed out on page 2 and Monid only said so in its notes.
const short = parseMonidRun({ status: "COMPLETED", output: { rows: [], data: { meta: { partial: false, warnings: [
  "module: reddit-user: page 2 of u/Careful-Assistant481's profile_comments-more-posts in this call did not come; the next page starts there",
] } } } });
assert.match(short.incomplete, /did not come/);
assert.equal(comments.incomplete, null);
assert.equal(parseMonidRun({ status: "COMPLETED", output: { rows: [], data: { meta: { partial: true } } } }).incomplete, "Monid marked the run partial.");

assert.throws(() => parseMonidRun({ status: "FAILED", output: {} }), /did not complete/);
assert.throws(() => parseMonidRun("not json"), /not a Monid run/);
console.log("ingest check: all cases passed");
