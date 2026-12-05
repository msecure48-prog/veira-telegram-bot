/* Baseer Explorer 1.2.0: structure only; never reads entered values or network data. */
(()=>{"use strict";
if(window.__BASEER_EXPLORER_120__)return;window.__BASEER_EXPLORER_120__=true;
const send=event=>{try{browser.runtime.sendMessage({type:"BX_EVENT",event}).catch(()=>{});}catch(_){}};
const stamp=()=>new Date().toISOString(), compact=(v,n=180)=>String(v||"").replace(/\s+/g," ").trim().slice(0,n);
const pathOf=raw=>{try{const u=new URL(raw,location.href);return {origin:u.origin,path:u.pathname};}catch(_){return {origin:location.origin,path:location.pathname};}};
const esc=s=>(window.CSS&&CSS.escape)?CSS.escape(s):String(s).replace(/[^a-zA-Z0-9_-]/g,"\\$&");
function selector(el){if(!el||!el.tagName)return "";if(el.id)return "#"+esc(el.id);const a=[];let n=el;while(n&&n.nodeType===1&&a.length<6){let p=n.tagName.toLowerCase();const c=[...n.classList].filter(x=>x.length<36).slice(0,2);if(c.length)p+="."+c.map(esc).join(".");const par=n.parentElement;if(par){const sib=[...par.children].filter(x=>x.tagName===n.tagName);if(sib.length>1)p+=":nth-of-type("+(sib.indexOf(n)+1)+")";}a.unshift(p);n=par;}return a.join(" > ");}
function textLabel(el){if(!el)return "";const aria=el.getAttribute("aria-label"),title=el.getAttribute("title"),ids=el.getAttribute("aria-labelledby");let labelled="";if(ids)labelled=ids.split(/\s+/).map(id=>document.getElementById(id)?.innerText||"").join(" ");let associated="";if(el.id){try{associated=document.querySelector('label[for="'+esc(el.id)+'"]')?.innerText||"";}catch(_){}}
let wrapping=el.closest("label")?.innerText||"";let parentText="";if(/^(checkbox|radio)$/i.test(el.type||""))parentText=el.parentElement?.innerText||"";
const raw=aria||title||labelled||associated||wrapping||parentText||el.getAttribute("placeholder")||((el.tagName==="INPUT")?"":el.innerText||el.textContent)||el.getAttribute("name")||el.id;
return compact(raw,180);}
function options(el){if(el.tagName!=="SELECT")return undefined;return [...el.options].slice(0,150).map(o=>({text:compact(o.text,120),value:compact(o.value,120),disabled:!!o.disabled,group:compact(o.parentElement?.tagName==="OPTGROUP"?o.parentElement.label:"",80)}));}
function info(el){const x={tag:el.tagName.toLowerCase(),type:compact(el.getAttribute("type"),40),name:compact(el.getAttribute("name"),100),id:compact(el.id,100),label:textLabel(el),selector:selector(el),placeholder:compact(el.getAttribute("placeholder"),120),role:compact(el.getAttribute("role"),50),required:!!el.required,disabled:!!el.disabled,multiple:!!el.multiple,valueCaptured:false};const o=options(el);if(o)x.options=o;return x;}
function controls(root=document){
 const selectorText="input,textarea,select,button,[role=button],[role=tab],[role=menuitem],[role=option]";
 const found=[],seen=new Set(),walk=node=>{
  if(!node||!node.querySelectorAll)return;
  for(const el of node.querySelectorAll(selectorText)){if(!seen.has(el)){seen.add(el);found.push(el);if(found.length>=500)return;}}
  for(const el of node.querySelectorAll("*")){if(found.length>=500)break;if(el.shadowRoot)walk(el.shadowRoot);}
 };
 walk(root);return found.slice(0,500).map(info);
}
function snapshot(reason){const u=pathOf(location.href);const forms=[...document.forms].slice(0,80).map(f=>({kind:"html_form",selector:selector(f),method:compact(f.method||"GET",10).toUpperCase(),actionPath:pathOf(f.action).path,fields:controls(f)}));
const known=new Set(forms.map(f=>f.selector));const groups=[...document.querySelectorAll('[role="form"],fieldset,[class*="form"],[class*="Form"],[data-testid*="form"]')].slice(0,100).map(g=>({kind:"possible_custom_form",selector:selector(g),label:textLabel(g),fields:controls(g)})).filter(g=>g.fields.length>=2&&!known.has(g.selector));
const nav=[...document.querySelectorAll("nav,[role=navigation],[role=menu],header")].slice(0,40).map(n=>({selector:selector(n),label:textLabel(n),items:[...n.querySelectorAll("a,button,[role=menuitem],[role=tab]")].slice(0,120).map(x=>({label:textLabel(x),selector:selector(x),tag:x.tagName.toLowerCase(),hrefPath:x.href?pathOf(x.href).path:""}))}));
const tables=[...document.querySelectorAll("table")].slice(0,40).map(t=>({selector:selector(t),caption:compact(t.caption?.innerText),headers:[...t.querySelectorAll("thead th")].slice(0,50).map(x=>compact(x.innerText)),rowCount:t.rows?.length||0,columnCount:t.rows?.[0]?.cells?.length||0}));
send({type:"page_snapshot",at:stamp(),...u,title:compact(document.title,180),reason,snapshot:{readyState:document.readyState,viewport:{width:innerWidth,height:innerHeight},headings:[...document.querySelectorAll("h1,h2,h3,h4")].slice(0,100).map(x=>compact(x.innerText)),controls:controls(),forms,possibleCustomForms:groups,navigation:nav,tables}});}
browser.runtime.onMessage.addListener(m=>{if(m?.type==="BX_CAPTURE_NOW"){snapshot("manual_start_or_resume");setTimeout(()=>snapshot("settled_after_start"),1200);return Promise.resolve({ok:true});}});
document.addEventListener("click",ev=>{const el=ev.target?.closest?.("button,a,input[type=button],input[type=submit],[role=button],[role=tab],[role=menuitem]");if(!el)return;send({type:"click",at:stamp(),...pathOf(location.href),tag:el.tagName.toLowerCase(),label:textLabel(el),selector:selector(el),role:compact(el.getAttribute("role"),50),hrefPath:el.href?pathOf(el.href).path:"",target:compact(el.getAttribute("target"),30),actionHint:compact(el.getAttribute("data-action")||el.getAttribute("ng-click"),120)});},true);
const recentInput=new WeakMap();
document.addEventListener("input",ev=>{
 const el=ev.target;if(!el||!/^(INPUT|TEXTAREA)$/.test(el.tagName))return;
 const type=(el.getAttribute("type")||"text").toLowerCase();if(["hidden","file","button","submit","reset"].includes(type))return;
 clearTimeout(el.__bx120InputTimer);
 el.__bx120InputTimer=setTimeout(()=>{recentInput.set(el,Date.now());send({type:"field_change",at:stamp(),source:"input",...pathOf(location.href),field:info(el)});},450);
},true);
document.addEventListener("change",ev=>{
 const el=ev.target;if(!el||!/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))return;
 if(Date.now()-(recentInput.get(el)||0)<1000)return;
 send({type:"field_change",at:stamp(),source:"change",...pathOf(location.href),field:info(el)});
},true);
document.addEventListener("submit",ev=>{const f=ev.target;if(f?.tagName!=="FORM")return;send({type:"form_submit",at:stamp(),...pathOf(location.href),selector:selector(f),method:compact(f.method||"GET",10).toUpperCase(),actionPath:pathOf(f.action).path,fields:controls(f)});},true);
let timer=null;function scan(){
 const boxes=[...document.querySelectorAll('[role=dialog],dialog,[aria-modal=true],.modal,[role=listbox],[role=menu],[role=tree],.dropdown-menu')].slice(0,60);
 for(const el of boxes){const found=controls(el),signature=JSON.stringify({label:textLabel(el),controls:found});if(el.__bx120Sig===signature)continue;el.__bx120Sig=signature;send({type:"dynamic_ui",at:stamp(),...pathOf(location.href),selector:selector(el),role:compact(el.getAttribute("role"),50),label:textLabel(el),controls:found});}
}
try{
 const observer=new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>{observeOpenShadows();scan();snapshot("dom_updated");},1200);});
 const observedRoots=new WeakSet();
 function observeOpenShadows(root=document){
  if(!root||!root.querySelectorAll)return;
  for(const el of root.querySelectorAll("*")){
   if(el.shadowRoot&&!observedRoots.has(el.shadowRoot)){
    observedRoots.add(el.shadowRoot);
    observer.observe(el.shadowRoot,{childList:true,subtree:true});
    observeOpenShadows(el.shadowRoot);
   }
  }
 }
 observer.observe(document.documentElement,{childList:true,subtree:true});
 observeOpenShadows();
}catch(_){}
let last=location.href;const route=()=>{if(last!==location.href){last=location.href;send({type:"route_change",at:stamp(),...pathOf(location.href)});setTimeout(()=>snapshot("route_change"),500);}};for(const m of ["pushState","replaceState"]){try{const old=history[m];history[m]=function(){const r=old.apply(this,arguments);setTimeout(route,0);return r;};}catch(_){}}
addEventListener("popstate",route);addEventListener("hashchange",route);
snapshot("initial_load");setTimeout(()=>{scan();snapshot("settled_after_load");},1300);
})();