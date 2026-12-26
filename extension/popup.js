const $ = (id) => document.getElementById(id);
chrome.storage.local.get(["key", "log"]).then(({ key, log = [] }) => {
  if (key) $("saved").textContent = "key saved";
  $("log").innerHTML = "";
  for (const a of log) {
    const li = document.createElement("li");
    li.textContent = `${a.undo ? "undo " : ""}${a.kind} ${a.target} · u/${a.username} · ${a.status}`;
    $("log").append(li);
  }
  if (!log.length) $("log").textContent = "Nothing logged yet.";
});
$("save").onclick = async () => {
  await chrome.storage.local.set({ key: $("key").value.trim() });
  $("key").value = "";
  $("saved").textContent = "key saved";
};
chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
  if (!tab?.url?.startsWith("https://www.reddit.com/")) return ($("who").textContent = "open a Reddit tab");
  chrome.tabs.sendMessage(tab.id, { type: "whoami" }).then((r) => ($("who").textContent = r?.username ? `u/${r.username}` : "not signed in")).catch(() => ($("who").textContent = "reload the Reddit tab"));
});
