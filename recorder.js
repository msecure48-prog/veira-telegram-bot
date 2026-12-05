/* Content-side structure recorder. Never reads field values, cookies, storage or request bodies. */
(() => {
"use strict";
if (window.__BASEER_EXPLORER_100__) return;
window.__BASEER_EXPLORER_100__ = true;

const send = event => {
  try { browser.runtime.sendMessage({type:"BX_EVENT", event}).catch(()=>{}); } catch (_) {}
};
const stamp = () => new Date().toISOString();
const compact = (v, n=140) => String(v || "").replace(/\s+/g," ").trim().slice(0,n);
const safePath = raw => {
  try { const u = new URL(raw, location.href); return {origin:u.origin, path:u.pathname}; }
  catch (_) { return {origin:location.origin, path:location.pathname}; }
};
const cssEscape = s => (window.CSS && CSS.escape) ? CSS.escape(s) : String(s).replace(/[^a-zA-Z0-9_-]/g, "\\$&");
function selector(el) {
  if (!el || !el.tagName) return "";
  if (el.id) return "#" + cssEscape(el.id);
  const parts=[]; let node=el;
  while (node && node.nodeType===1 && parts.length<5) {
    let p=node.tagName.toLowerCase();
    const useful=[...node.classList].filter(c=>c.length<40).slice(0,2);
    if (useful.length) p += "." + useful.map(cssEscape).join(".");
    const parent=node.parentElement;
    if (parent) {
      const siblings=[...parent.children].filter(x=>x.tagName===node.tagName);
      if (siblings.length>1) p += `:nth-of-type(${siblings.indexOf(node)+1})`;
    }
    parts.unshift(p); node=parent;
  }
  return parts.join(" > ");
}
function label(el) {
  if (!el) return "";
  const aria=el.getAttribute("aria-label"), title=el.getAttribute("title");
  const labelled=el.getAttribute("aria-labelledby");
  let byId="";
  if (labelled) byId=labelled.split(/\s+/).map(id=>document.getElementById(id)?.innerText||"").join(" ");
  let associated="";
  if (el.id) associated=document.querySelector(`label[for="${cssEscape(el.id)}"]`)?.innerText || "";
  const text=(el.tagName==="INPUT" ? (el.getAttribute("placeholder") || "") : (el.innerText || el.textContent || ""));
  return compact(aria || title || byId || associated || text || el.getAttribute("name") || el.id);
}
function fieldInfo(el) {
  return {tag:el.tagName.toLowerCase(), type:compact(el.getAttribute("type"),40),
    name:compact(el.getAttribute("name"),80), id:compact(el.id,80), label:label(el),
    selector:selector(el), required:!!el.required, disabled:!!el.disabled,
    multiple:!!el.multiple, valueCaptured:false};
}
function pageSnapshot(reason) {
  const u=safePath(location.href);
  const controls=[...document.querySelectorAll("input,textarea,select,button,[role=button],[role=tab],[role=menuitem]")].slice(0,350);
  const forms=[...document.forms].slice(0,60).map(f=>({
    selector:selector(f), method:compact(f.method||"GET",10).toUpperCase(),
    action:safePath(f.action).path,
    fields:[...f.querySelectorAll("input,textarea,select,button")].slice(0,100).map(fieldInfo)
  }));
  const tables=[...document.querySelectorAll("table")].slice(0,30).map(t=>({
    selector:selector(t), caption:compact(t.caption?.innerText),
    headers:[...t.querySelectorAll("thead th")].slice(0,40).map(x=>compact(x.innerText)),
    rowCount:t.rows?.length || 0, columnCount:t.rows?.[0]?.cells?.length || 0
  }));
  const navs=[...document.querySelectorAll("nav,[role=navigation],[role=menu]")].slice(0,30).map(n=>({
    selector:selector(n), label:label(n),
    items:[...n.querySelectorAll("a,button,[role=menuitem]")].slice(0,80).map(x=>({
      label:label(x), tag:x.tagName.toLowerCase(), selector:selector(x),
      hrefPath:x.href?safePath(x.href).path:""
    }))
  }));
  send({type:"page_snapshot", at:stamp(), origin:u.origin, path:u.path, title:compact(document.title,160),
    reason, snapshot:{readyState:document.readyState, viewport:{width:innerWidth,height:innerHeight},
      headings:[...document.querySelectorAll("h1,h2,h3,h4")].slice(0,80).map(x=>compact(x.innerText)),
      controls:controls.map(fieldInfo), forms, tables, navigation:navs}});
}
document.addEventListener("click", ev=>{
  const el=ev.target?.closest?.("button,a,input[type=button],input[type=submit],[role=button],[role=tab],[role=menuitem]");
  if (!el) return;
  const u=safePath(location.href);
  send({type:"click",at:stamp(),origin:u.origin,path:u.path,tag:el.tagName.toLowerCase(),
    label:label(el),selector:selector(el),role:compact(el.getAttribute("role"),40),
    hrefPath:el.href?safePath(el.href).path:"", target:compact(el.getAttribute("target"),30),
    frameworkAction:compact(el.getAttribute("ng-click") || el.getAttribute("data-action") || el.getAttribute("onclick"),160)});
},true);
document.addEventListener("change",ev=>{
  const el=ev.target;
  if (!el || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
  const u=safePath(location.href);
  send({type:"field_change",at:stamp(),origin:u.origin,path:u.path,field:fieldInfo(el)});
},true);
document.addEventListener("submit",ev=>{
  const f=ev.target; if (!f || f.tagName!=="FORM") return;
  const u=safePath(location.href);
  send({type:"form_submit",at:stamp(),origin:u.origin,path:u.path,selector:selector(f),
    method:compact(f.method||"GET",10).toUpperCase(), actionPath:safePath(f.action).path,
    fields:[...f.querySelectorAll("input,textarea,select")].slice(0,100).map(fieldInfo)});
},true);

let mutationTimer=null;
function scanDynamic() {
  const boxes=[...document.querySelectorAll('[role="dialog"],dialog,[aria-modal="true"],.modal,.dropdown-menu,[role="listbox"],[role="menu"]')].slice(0,50);
  for (const el of boxes) {
    if (el.__bxCaptured) continue;
    el.__bxCaptured=true;
    send({type:"dynamic_ui",at:stamp(),origin:location.origin,path:location.pathname,
      selector:selector(el),role:compact(el.getAttribute("role"),40),label:label(el),
      controls:[...el.querySelectorAll("button,a,input,textarea,select,[role=option]")].slice(0,80).map(fieldInfo)});
  }
}
try {
  new MutationObserver(()=>{
    if (mutationTimer) clearTimeout(mutationTimer);
    mutationTimer=setTimeout(scanDynamic,500);
  }).observe(document.documentElement,{childList:true,subtree:true});
} catch (_) {}
// Detect SPA navigation without collecting query strings or fragments.
let lastUrl=location.href;
const checkRoute=()=>{
  if (location.href!==lastUrl) {
    lastUrl=location.href;
    const u=safePath(location.href);
    send({type:"route_change",at:stamp(),origin:u.origin,path:u.path,method:"history_or_hash"});
    setTimeout(()=>pageSnapshot("route_change"),350);
  }
};
for (const method of ["pushState","replaceState"]) {
  try {
    const original=history[method];
    history[method]=function(){const result=original.apply(this,arguments);setTimeout(checkRoute,0);return result;};
  } catch (_) {}
}
addEventListener("popstate",checkRoute);
addEventListener("hashchange",checkRoute);
pageSnapshot("initial_load");
setTimeout(scanDynamic,800);
})();