// Runs on reddit.com. Reads only; never clicks. Sends confirmed state changes to background.js.
// Facts from Reddit's saved page (2026-12-26): comment vote rows carry vote-state="NONE",
// the signed-in user is shreddit-app's logged-in-username, join buttons gain a `subscribed` attribute once joined, comments carry thingid="t1_..", posts id="t3_..".
// What "upvoted" looks like (vote-state value) is not confirmed yet, so every change also sends `raw`.

const me = () => {
  const app = document.querySelector("shreddit-app");
  return app?.getAttribute("logged-in-username") || null; // seen on shreddit-app in the saved page
};

function send(action) {
  const username = me();
  if (!username) return;
  chrome.runtime.sendMessage({ type: "action", action: { ...action, username } });
}

const thingOf = (el) => {
  const c = el.closest("shreddit-comment");
  if (c) return { target: c.getAttribute("thingid"), link: c.getAttribute("permalink"), subreddit: document.querySelector("shreddit-post")?.getAttribute("subreddit-name") };
  const p = el.closest("shreddit-post");
  if (p) return { target: p.getAttribute("id"), link: p.getAttribute("permalink"), subreddit: p.getAttribute("subreddit-name") };
  return null;
};

const abs = (path) => (path ? new URL(path, "https://www.reddit.com").href : null);

new MutationObserver((records) => {
  for (const r of records) {
    const el = r.target;
    if (r.attributeName === "vote-state") {
      const now = el.getAttribute("vote-state") || "";
      const thing = thingOf(el);
      if (!thing?.target || now === r.oldValue) continue;
      const up = /^up/i.test(now);
      const wasUp = /^up/i.test(r.oldValue || "");
      if (!up && !wasUp) continue; // downvotes are not logged
      send({ kind: "upvote", target: thing.target, subreddit: thing.subreddit, link: abs(thing.link), undo: !up, raw: `vote-state ${r.oldValue} -> ${now}` });
    }
    if (r.attributeName === "subscribed" && el.tagName === "SHREDDIT-JOIN-BUTTON") {
      const joined = el.hasAttribute("subscribed");
      if (joined === (r.oldValue !== null)) continue;
      const name = el.getAttribute("name");
      if (name) send({ kind: "join", target: name, subreddit: name, link: `https://www.reddit.com/r/${name}/`, undo: !joined, raw: `subscribed ${r.oldValue !== null} -> ${joined}` });
    }
  }
}).observe(document.documentElement, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ["vote-state", "subscribed"] });

// Post upvote buttons sit inside shadow roots the observer above can't see. On a click we look at the
// clicked element's path, then check a second later whether its state actually changed before logging.
document.addEventListener("click", (e) => {
  const path = e.composedPath().filter((n) => n instanceof Element);
  const btn = path.find((n) => n.tagName === "BUTTON");
  const post = path.find((n) => n.tagName === "SHREDDIT-POST");
  if (!btn) return;
  const label = `${btn.getAttribute("aria-label") || ""} ${btn.textContent || ""}`.trim();
  const thing = post ? thingOf(post) : null;

  if (/copy link|share/i.test(label) && /copy/i.test(label)) {
    const where = thing || thingOf(path.find((n) => n.tagName === "SHREDDIT-COMMENT") || document.body);
    if (where?.target) send({ kind: "share", target: where.target, subreddit: where.subreddit, link: abs(where.link), raw: `clicked: ${label.slice(0, 60)}` });
    return;
  }
  if (!post || path.some((n) => n.tagName === "SHREDDIT-COMMENT") || !btn.hasAttribute("upvote") && !/upvote/i.test(label)) return;
  const before = btn.getAttribute("aria-pressed");
  setTimeout(() => {
    const after = btn.getAttribute("aria-pressed");
    if (after === before) return; // no confirmed change, nothing logged
    send({ kind: "upvote", target: thing.target, subreddit: thing.subreddit, link: abs(thing.link), undo: after !== "true", raw: `post aria-pressed ${before} -> ${after}` });
  }, 1000);
}, true);

// Popup asks which account is signed in.
chrome.runtime.onMessage.addListener((msg, _s, reply) => {
  if (msg?.type === "whoami") reply({ username: me() });
});
