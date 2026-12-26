// Sends actions to orca. Queues them in storage when orca can't be reached and retries every minute.
const ORCA = "https://warmx.gohook.workers.dev/api/actions";

async function flush() {
  const { queue = [], key = "" } = await chrome.storage.local.get(["queue", "key"]);
  if (!key || queue.length === 0) return;
  const left = [];
  for (const a of queue) {
    try {
      const res = await fetch(ORCA, { method: "POST", headers: { "content-type": "application/json", "x-orca-key": key }, body: JSON.stringify(a) });
      const body = await res.json().catch(() => ({}));
      a.status = res.ok ? (body.ignored ? "ignored: not tracked" : "saved") : `error ${res.status}: ${body.error || ""}`;
      if (res.status >= 500 || res.status === 401) left.push(a); // retry later; 400s are dropped
    } catch {
      a.status = "offline, will retry";
      left.push(a);
    }
    await remember(a);
  }
  await chrome.storage.local.set({ queue: left });
}

async function remember(a) {
  const { log = [] } = await chrome.storage.local.get("log");
  const rest = log.filter((x) => x.at !== a.at);
  await chrome.storage.local.set({ log: [a, ...rest].slice(0, 10) });
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type !== "action") return;
  (async () => {
    const a = { ...msg.action, at: new Date().toISOString(), status: "queued" };
    const { queue = [] } = await chrome.storage.local.get("queue");
    await chrome.storage.local.set({ queue: [...queue, a] });
    await remember(a);
    await flush();
  })();
});

chrome.alarms.create("flush", { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(flush);
