/* Baseer Explorer 1.0.0 - Firefox MV2 */
"use strict";
const STORAGE_KEY = "bx_session_v1";
const MAX_EVENTS = 8000;
let writeQueue = Promise.resolve();

const emptySession = () => ({
  schemaVersion: 1, tool: "Baseer Explorer", version: "1.0.0",
  sessionId: null, sessionName: "", status: "idle",
  startedAt: null, stoppedAt: null, updatedAt: null,
  pages: [], tabs: [], events: [], notes: [],
  counters: {events: 0, pages: 0, tabs: 0, droppedEvents: 0}
});

async function readSession() {
  const data = await browser.storage.local.get(STORAGE_KEY);
  return data[STORAGE_KEY] || emptySession();
}
function saveSession(session) {
  writeQueue = writeQueue.then(() =>
    browser.storage.local.set({[STORAGE_KEY]: session})
  );
  return writeQueue;
}
function safeUrl(raw) {
  try {
    const u = new URL(raw);
    // URL paths are retained for UI mapping; query and fragment can contain tokens/IDs.
    return {origin: u.origin, path: u.pathname};
  } catch (_) { return {origin:"", path:""}; }
}
function summarizeTab(tab) {
  const u = safeUrl(tab.url || "");
  return {tabId: tab.id, windowId: tab.windowId, title: String(tab.title || "").slice(0,160),
    origin:u.origin, path:u.path, active:!!tab.active};
}
async function updateTab(tab) {
  if (!tab || tab.id == null) return;
  const s = await readSession();
  if (s.status === "idle") return;
  const row = summarizeTab(tab);
  const i = s.tabs.findIndex(x => x.tabId === tab.id);
  if (i >= 0) s.tabs[i] = {...s.tabs[i], ...row};
  else s.tabs.push(row);
  s.counters.tabs = s.tabs.length;
  s.updatedAt = new Date().toISOString();
  await saveSession(s);
}
browser.tabs.onCreated.addListener(tab => { updateTab(tab).catch(()=>{}); });
browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" || changeInfo.url || changeInfo.title) updateTab(tab).catch(()=>{});
});
browser.tabs.onRemoved.addListener(async tabId => {
  const s = await readSession();
  if (s.status === "idle") return;
  const t = s.tabs.find(x => x.tabId === tabId);
  if (t) { t.closedAt = new Date().toISOString(); s.updatedAt = t.closedAt; await saveSession(s); }
});

browser.runtime.onMessage.addListener((message, sender) => {
  return (async () => {
    if (!message || !message.type) return {ok:false, error:"invalid_message"};
    let s = await readSession();

    if (message.type === "BX_GET_STATE") return s;

    if (message.type === "BX_START") {
      if (s.status === "recording") return {ok:true, session:s};
      if (s.status === "idle" || !s.sessionId) {
        s = emptySession();
        s.sessionId = "BX-" + new Date().toISOString().replace(/[-:.TZ]/g,"").slice(0,14);
        s.startedAt = new Date().toISOString();
        s.sessionName = String(message.name || "مستندسازی سامانه").slice(0,100);
      } else {
        s.resumedAt = new Date().toISOString();
      }
      s.status = "recording";
      s.updatedAt = new Date().toISOString();
      const tabs = await browser.tabs.query({});
      for (const tab of tabs) {
        const row = summarizeTab(tab);
        const i = s.tabs.findIndex(x => x.tabId === tab.id);
        if (i >= 0) s.tabs[i] = {...s.tabs[i], ...row}; else s.tabs.push(row);
      }
      s.counters.tabs = s.tabs.length;
      await saveSession(s);
      // Inject into already-open tabs as well as tabs opened later.
      for (const tab of tabs) {
        if (!tab.id || !/^https?:/.test(tab.url || "")) continue;
        try { await browser.tabs.executeScript(tab.id, {file:"recorder.js", allFrames:true}); } catch (_) {}
      }
      return {ok:true, session:s};
    }

    if (message.type === "BX_PAUSE" || message.type === "BX_STOP") {
      if (s.status !== "idle") {
        s.status = "paused";
        s.stoppedAt = new Date().toISOString();
        s.updatedAt = s.stoppedAt;
        await saveSession(s);
      }
      return {ok:true, session:s};
    }

    if (message.type === "BX_CLEAR") {
      s = emptySession();
      await saveSession(s);
      return {ok:true};
    }

    if (message.type === "BX_NOTE") {
      if (!message.text || !String(message.text).trim()) return {ok:false};
      s.notes.push({at:new Date().toISOString(), text:String(message.text).slice(0,500),
        tabId: sender.tab ? sender.tab.id : null});
      s.updatedAt = new Date().toISOString();
      await saveSession(s);
      return {ok:true};
    }

    if (message.type === "BX_EVENT") {
      if (s.status !== "recording") return {ok:false, paused:true};
      const e = message.event || {};
      const tabId = sender.tab ? sender.tab.id : null;
      e.receivedAt = new Date().toISOString();
      e.tabId = tabId;
      if (sender.url) {
        const u = safeUrl(sender.url);
        e.frameOrigin = u.origin;
        e.framePath = u.path;
      }
      // De-duplicate repeated page snapshots for the same URL in short succession.
      if (e.type === "page_snapshot") {
        const key = `${tabId}|${e.origin}|${e.path}`;
        const prior = s.pages.find(p => p.key === key);
        if (prior) {
          prior.lastSeenAt = e.at || e.receivedAt;
          prior.snapshot = e.snapshot;
        } else if (s.pages.length < 250) {
          s.pages.push({key, tabId, origin:e.origin, path:e.path, title:e.title || "",
            firstSeenAt:e.at || e.receivedAt, lastSeenAt:e.at || e.receivedAt, snapshot:e.snapshot});
        }
        s.counters.pages = s.pages.length;
        // Snapshots live only in pages[]; do not duplicate large structures in events[].
      } else {
        s.events.push(e);
      }
      if (s.events.length > MAX_EVENTS) {
        const excess = s.events.length - MAX_EVENTS;
        s.events.splice(0, excess);
        s.counters.droppedEvents += excess;
      }
      s.counters.events = s.events.length;
      s.updatedAt = e.receivedAt;
      await saveSession(s);
      return {ok:true};
    }
    return {ok:false, error:"unknown_message"};
  })();
});