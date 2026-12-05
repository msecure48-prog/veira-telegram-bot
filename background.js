/* Baseer Explorer 1.5.1 - serialized storage transactions */
"use strict";
const KEY="bx_session_v1", MAX_EVENTS=10000, MAX_PAGES=500;
let queue=Promise.resolve();
const empty=()=>({schemaVersion:3,tool:"Baseer Explorer",version:"1.5.1",sessionId:null,sessionName:"",status:"idle",startedAt:null,stoppedAt:null,updatedAt:null,pages:[],tabs:[],events:[],notes:[],counters:{events:0,pages:0,tabs:0,droppedEvents:0}});
async function read(){const d=await browser.storage.local.get(KEY);return d[KEY]||empty();}
function transact(fn){const job=queue.then(async()=>{const s=await read();const result=await fn(s);s.updatedAt=new Date().toISOString();await browser.storage.local.set({[KEY]:s});return result;});queue=job.catch(()=>{});return job;}
function urlParts(raw){try{const u=new URL(raw);if(!/^https?:$/.test(u.protocol))return null;return {origin:u.origin,path:u.pathname};}catch(_){return null;}}
function tabRow(t){const u=urlParts(t.url||"");if(!u)return null;return {tabId:t.id,windowId:t.windowId,title:String(t.title||"").slice(0,180),...u,active:!!t.active};}
async function trackTab(t){const row=tabRow(t);if(!row)return;await transact(s=>{if(s.status==="idle")return;const i=s.tabs.findIndex(x=>x.tabId===row.tabId);if(i<0)s.tabs.push(row);else s.tabs[i]={...s.tabs[i],...row};s.counters.tabs=s.tabs.length;});}
browser.tabs.onCreated.addListener(t=>trackTab(t).catch(()=>{}));
browser.tabs.onUpdated.addListener((id,change,t)=>{if(change.status==="complete"||change.url||change.title)trackTab(t).catch(()=>{});});
browser.tabs.onRemoved.addListener(id=>transact(s=>{const t=s.tabs.find(x=>x.tabId===id);if(t)t.closedAt=new Date().toISOString();}).catch(()=>{}));
browser.runtime.onMessage.addListener((m,sender)=>{
 if(!m||!m.type)return Promise.resolve({ok:false,error:"invalid_message"});
 if(m.type==="BX_GET_STATE")return read();
 if(m.type==="BX_START")return (async()=>{
  const result=await transact(s=>{
   if(s.status==="idle"||!s.sessionId){const fresh=empty();Object.assign(s,fresh);s.sessionId="BX-"+new Date().toISOString().replace(/[-:.TZ]/g,"").slice(0,14);s.startedAt=new Date().toISOString();s.sessionName=String(m.name||"مستندسازی سامانه").slice(0,100);}
   s.status="recording";s.resumedAt=new Date().toISOString();return true;
  });
  const tabs=await browser.tabs.query({});
  await transact(s=>{for(const t of tabs){const row=tabRow(t);if(!row)continue;const i=s.tabs.findIndex(x=>x.tabId===row.tabId);if(i<0)s.tabs.push(row);else s.tabs[i]={...s.tabs[i],...row};}s.counters.tabs=s.tabs.length;});
  // Ask already-loaded content scripts for a fresh snapshot; reinjection alone is not sufficient.
  for(const t of tabs){if(!tabRow(t))continue;try{await browser.tabs.sendMessage(t.id,{type:"BX_CAPTURE_NOW"});}catch(_){try{await browser.tabs.executeScript(t.id,{file:"recorder.js",allFrames:true});await browser.tabs.sendMessage(t.id,{type:"BX_CAPTURE_NOW"});}catch(__){}}}
  return {ok:result};
 })();
 if(m.type==="BX_PAUSE"||m.type==="BX_STOP")return transact(s=>{if(s.status!=="idle"){s.status="paused";s.stoppedAt=new Date().toISOString();}return {ok:true};});
 if(m.type==="BX_CLEAR")return transact(s=>{Object.assign(s,empty());return {ok:true};});
 if(m.type==="BX_NOTE")return transact(s=>{const value=String(m.text||"").trim();if(value)s.notes.push({at:new Date().toISOString(),text:value.slice(0,500),tabId:sender.tab?.id??null});return {ok:!!value};});
 if(m.type==="BX_EVENT"){
  /* Ignore cross-origin iframe events by default; same-origin application frames remain supported. */
  if(Number.isInteger(sender.frameId)&&sender.frameId>0){
   const tabUrl=urlParts(sender.tab?.url||""),frameUrl=urlParts(sender.url||"");
   if(tabUrl&&frameUrl&&tabUrl.origin!==frameUrl.origin)return Promise.resolve({ok:false,ignored:"cross_origin_frame"});
  }
  return transact(s=>{
  if(s.status!=="recording")return {ok:false,paused:true};
  const e={...(m.event||{}),receivedAt:new Date().toISOString(),tabId:sender.tab?.id??null,frameId:Number.isInteger(sender.frameId)?sender.frameId:0};
  const frame=urlParts(sender.url||"");if(frame){e.frameOrigin=frame.origin;e.framePath=frame.path;}
  if(e.type==="page_snapshot"){
   const key=(e.tabId??"")+"|"+(e.frameId??0)+"|"+(e.origin||"")+"|"+(e.path||"");
   let p=s.pages.find(x=>x.key===key);
   if(p){p.lastSeenAt=e.at||e.receivedAt;p.snapshot=e.snapshot;p.title=e.title||p.title;}
   else if(s.pages.length<MAX_PAGES)s.pages.push({key,tabId:e.tabId,frameId:e.frameId??0,origin:e.origin,path:e.path,title:e.title||"",firstSeenAt:e.at||e.receivedAt,lastSeenAt:e.at||e.receivedAt,snapshot:e.snapshot});
   s.counters.pages=s.pages.length;
  }else{s.events.push(e);if(s.events.length>MAX_EVENTS){const n=s.events.length-MAX_EVENTS;s.events.splice(0,n);s.counters.droppedEvents+=n;}}
  s.counters.events=s.events.length;return {ok:true};
  });
 }
 return Promise.resolve({ok:false,error:"unknown_message"});
});