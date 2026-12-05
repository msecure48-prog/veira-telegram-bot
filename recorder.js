/* Baseer Explorer 1.5.1 - visible UI structure only; never reads entered values or network data. */
(()=>{"use strict";
if(window.__BASEER_EXPLORER_151__)return;
window.__BASEER_EXPLORER_151__=true;

/* Cross-origin frames are intentionally excluded to avoid collecting third-party trackers. */
try{if(window!==window.top&&location.origin!==window.top.location.origin)return;}catch(_){return;}

const send=event=>{try{browser.runtime.sendMessage({type:"BX_EVENT",event}).catch(()=>{});}catch(_){}};
const stamp=()=>new Date().toISOString();
const compact=(v,n=180)=>String(v||"").replace(/\s+/g," ").trim().slice(0,n);
const pathOf=raw=>{try{const u=new URL(raw,location.href);return {origin:u.origin,path:u.pathname};}catch(_){return {origin:location.origin,path:location.pathname};}};
const esc=s=>(window.CSS&&CSS.escape)?CSS.escape(s):String(s).replace(/[^a-zA-Z0-9_-]/g,"\\$&");
function selector(el){
 if(!el||!el.tagName)return "";
 if(el.id)return "#"+esc(el.id);
 const a=[];let n=el;
 while(n&&n.nodeType===1&&a.length<7){
  let p=n.tagName.toLowerCase();
  const c=[...n.classList].filter(x=>x.length<36).slice(0,2);
  if(c.length)p+="."+c.map(esc).join(".");
  const par=n.parentElement;
  if(par){const sib=[...par.children].filter(x=>x.tagName===n.tagName);if(sib.length>1)p+=":nth-of-type("+(sib.indexOf(n)+1)+")";}
  a.unshift(p);n=par;
 }
 return a.join(" > ");
}
function textLabel(el){
 if(!el)return "";
 const aria=el.getAttribute("aria-label"),title=el.getAttribute("title"),ids=el.getAttribute("aria-labelledby");
 let labelled="";
 if(ids)labelled=ids.split(/\s+/).map(id=>document.getElementById(id)?.innerText||"").join(" ");
 let associated="";
 if(el.id){try{associated=document.querySelector('label[for="'+esc(el.id)+'"]')?.innerText||"";}catch(_){}}
 const wrapping=el.closest("label")?.innerText||"";
 let parentText="";
 if(/^(checkbox|radio)$/i.test(el.type||""))parentText=el.parentElement?.innerText||"";
 const raw=aria||title||labelled||associated||wrapping||parentText||
  el.getAttribute("placeholder")||
  ((el.tagName==="INPUT"||el.tagName==="TEXTAREA"||el.tagName==="SELECT"||el.isContentEditable||el.getAttribute("role")==="textbox")?"":el.innerText||el.textContent)||
  el.getAttribute("name")||el.id;
 return compact(raw,180);
}
function options(el){
 if(el.tagName!=="SELECT")return undefined;
 return [...el.options].slice(0,150).map(o=>({text:compact(o.text,120),value:compact(o.value,120),disabled:!!o.disabled,group:compact(o.parentElement?.tagName==="OPTGROUP"?o.parentElement.label:"",80)}));
}
const CONTROL_SELECTOR='input,textarea,select,button,a[href],[role=button],[role=tab],[role=menuitem],[role=option],[role=combobox],[role=textbox],[contenteditable="true"]';
function rawControls(root=document){
 const found=[],seen=new Set();
 const walk=node=>{
  if(!node||!node.querySelectorAll||found.length>=600)return;
  for(const el of node.querySelectorAll(CONTROL_SELECTOR)){
   if(!seen.has(el)){seen.add(el);found.push(el);if(found.length>=600)return;}
  }
  for(const el of node.querySelectorAll("*")){
   if(found.length>=600)break;
   if(el.shadowRoot)walk(el.shadowRoot);
  }
 };
 walk(root);return found;
}
function isSensitiveField(el){
 if(!el)return false;
 const tag=el.tagName||"",type=(el.getAttribute?.("type")||"").toLowerCase();
 const editable=/^(INPUT|TEXTAREA|SELECT)$/.test(tag)||el.isContentEditable||["textbox","combobox"].includes(el.getAttribute?.("role"));
 if(!editable)return false;
 const name=el.getAttribute?.("name")||"",id=el.id||"",placeholder=el.getAttribute?.("placeholder")||"";
 const autocomplete=el.getAttribute?.("autocomplete")||"",aria=el.getAttribute?.("aria-label")||"";
 const label=textLabel(el);
 const signature=[type,name,id,placeholder,autocomplete,aria,label].join(" ").toLowerCase();
 const sensitivePattern=/(pass(word)?|رمز|گذرواژه|otp|one.?time|verification.?code|کد.?تایید|کد.?تأیید|captcha|کد.?امنیتی|national.?((id)|(code))|national[_ -]?code|کد\s*ملی|کدملی|شناسه.?ملی|شماره.?ملی|card.?number|شماره.?کارت|cvv|cvc|security.?code|mobile|phone|telephone|(^|\W)tel(\W|$)|موبایل|تلفن|شماره.?همراه|postal.?code|zip.?code|کد.?پستی|birth.?date|date.?of.?birth|تاریخ.?تولد|address|نشانی|آدرس|email|ایمیل|first.?name|last.?name|full.?name|نام.?خانوادگی|نام|username|user.?id|personnel|پرسنلی|شماره.?کارمند|استان|شهر|محل.?سکونت)/i;
 if(sensitivePattern.test(signature))return true;
 if(/^(checkbox|radio)$/i.test(type))return true;
 const generic=/^(input|field|text|number|email|password|select|textarea|_r_[a-z0-9]+_?|vpd-\\d+|[0-9]+)$/i;
 const meaningful=[name,id,aria,autocomplete,label].some(v=>String(v).trim()&&!generic.test(String(v).trim()));
 const usefulPlaceholder=String(placeholder).trim()&&!/^(مثال|example|وارد کنید|enter|انتخاب کنید)[:： ]*([0-9۰-۹]*)$/i.test(String(placeholder).trim());
 /* An empty label/aria-labelledby reference is not sufficient evidence that a field is safe. */
 if(!meaningful&&!usefulPlaceholder)return true;
 return false;
}
function hasFieldIdentity(el){
 if(!el)return false;
 const name=el.getAttribute?.("name")||"",id=el.id||"";
 const aria=el.getAttribute?.("aria-label")||"",autocomplete=el.getAttribute?.("autocomplete")||"";
 const placeholder=el.getAttribute?.("placeholder")||"",label=textLabel(el);
 const generic=/^(input|field|text|number|email|password|select|textarea|_r_[a-z0-9]+_?|vpd-\\d+|[0-9]+)$/i;
 const meaningful=[name,id,aria,autocomplete,label].some(v=>String(v).trim()&&!generic.test(String(v).trim()));
 const usefulPlaceholder=String(placeholder).trim()&&!/^(مثال|example|وارد کنید|enter|انتخاب کنید)[:： ]*([0-9۰-۹]*)$/i.test(String(placeholder).trim());
 return meaningful||!!usefulPlaceholder;
}
function info(el){
 const x={tag:el.tagName.toLowerCase(),type:compact(el.getAttribute("type"),40),name:compact(el.getAttribute("name"),100),
 id:compact(el.id,100),label:textLabel(el),selector:selector(el),placeholder:compact(el.getAttribute("placeholder"),120),
 role:compact(el.getAttribute("role"),50),required:!!el.required,disabled:!!el.disabled,multiple:!!el.multiple,
 sensitive:isSensitiveField(el),valueCaptured:false};
 const o=options(el);if(o)x.options=o;
 const native=el.form||el.closest?.("form");if(native)x.formSelector=selector(native);
 return x;
}
function controls(root=document){return rawControls(root).slice(0,500).map(info);}
function formLabel(root){
 const direct=root.getAttribute?.("aria-label")||root.getAttribute?.("title");
 if(direct)return compact(direct,160);
 const heading=root.querySelector?.("legend,h1,h2,h3,h4,[role=heading],label");
 return compact(heading?.innerText||heading?.textContent||"",160);
}
function fieldControls(root){
 return rawControls(root).filter(el=>/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)||["combobox","textbox"].includes(el.getAttribute("role"))||el.isContentEditable).slice(0,120);
}
function submitControls(root){
 return rawControls(root).filter(isSubmitter).slice(0,30).map(info);
}
function isSubmitter(el){
 if(!el||!el.tagName)return false;
 if(el.closest("nav,header,[role=navigation],[role=menu],[role=menubar],[role=tablist],footer"))return false;
 const type=(el.getAttribute("type")||"").toLowerCase();
 if(type==="submit")return true;
 if(!/^(BUTTON|INPUT)$/.test(el.tagName)&&el.getAttribute("role")!=="button")return false;
 const label=compact([textLabel(el),el.getAttribute("aria-label"),el.getAttribute("title")].filter(Boolean).join(" "),100).toLowerCase();
 if(!/(^|\\s)(ثبت|ثبت نام|ثبت‌نام|ارسال|ذخیره|ادامه|تأیید|تایید|پرداخت|تکمیل|نهایی|ورود|جستجو|submit|continue|confirm|save|send|checkout|login|search)(\\s|$)/i.test(label))return false;
 const region=el.closest("form,[role=form],fieldset,[data-form],[data-testid*=form i],[class*=form i]");
 if(!region)return false;
 const fields=fieldControls(region);
 return fields.length>=1&&fields.length<=30;
}
function describeForm(root,kind){
 const fields=fieldControls(root);
 return {kind,selector:selector(root),label:formLabel(root),fieldCount:fields.length,fields:fields.map(info),controls:controls(root),submitters:submitControls(root)};
}
function nearestCustomForm(el){
 let n=el;
 for(let depth=0;n&&n.parentElement&&depth<9;depth++,n=n.parentElement){
  if(/^(BODY|HTML)$/.test(n.tagName))break;
  if(n.closest("nav,header,[role=navigation],[role=menu],footer"))continue;
  const fields=fieldControls(n),all=rawControls(n);
  if(fields.length>=2&&fields.length<=20&&all.length<=50&&fields.length/all.length>=0.25)return n;
 }
 return null;
}
function formContext(el){
 const native=el?.form||el?.closest?.("form");
 if(native)return describeForm(native,"html_form");
 const explicit=el?.closest?.('[role="form"],fieldset,[data-form],[data-testid*="form" i],[class*="form" i]');
 if(explicit&&fieldControls(explicit).length>=2&&fieldControls(explicit).length<=80)return describeForm(explicit,"custom_form");
 const inferred=nearestCustomForm(el);
 if(inferred)return describeForm(inferred,"inferred_form_container");
 return {kind:"unresolved",selector:selector(el),label:"",fieldCount:0,fields:[],controls:[],submitters:[info(el)]};
}
function customFormGroups(){
 const candidates=[...document.querySelectorAll('[role="form"],fieldset,[data-form],[data-testid*="form" i],[class*="form" i]')].filter(n=>!n.closest("nav,header,[role=navigation],[role=menu],footer")).slice(0,160);
 const result=[],signatures=new Set();
 for(const root of candidates){
  if(/^(BODY|HTML)$/.test(root.tagName))continue;
  const fields=fieldControls(root);
  if(fields.length<2||fields.length>20||rawControls(root).length>50||fields.length/rawControls(root).length<0.25)continue;
  const signature=fields.map(selector).sort().join("|");
  if(!signature||signatures.has(signature))continue;
  signatures.add(signature);
  result.push(describeForm(root,"possible_custom_form"));
 }
 return result.slice(0,80);
}
function inferredSubmitGroups(){
 const result=[],seen=new Set();
 for(const el of rawControls(document).filter(isSubmitter).slice(0,80)){
  if(el.form)continue;
  const ctx=formContext(el);
  if(ctx.kind==="unresolved"||ctx.fieldCount<2)continue;
  const key=ctx.selector+"|"+ctx.fields.map(f=>f.selector).join("|");
  if(seen.has(key))continue;seen.add(key);result.push(ctx);
 }
 return result.slice(0,50);
}
function snapshot(reason){
 const u=pathOf(location.href);
 const forms=[...document.forms].slice(0,80).map(f=>describeForm(f,"html_form"));
 const custom=customFormGroups(),inferredRaw=inferredSubmitGroups();
 const formSignature=f=>(f.fields||[]).map(x=>x.selector).sort().join("|");
 const inferred=inferredRaw.filter(f=>!custom.some(c=>c.selector===f.selector||(formSignature(c)&&formSignature(c)===formSignature(f))));
 const nav=[...document.querySelectorAll("nav,[role=navigation],[role=menu],header")].slice(0,40).map(n=>({
  selector:selector(n),label:formLabel(n)||textLabel(n),
  items:[...n.querySelectorAll("a,button,[role=menuitem],[role=tab]")].slice(0,120).map(x=>({
   label:textLabel(x),selector:selector(x),tag:x.tagName.toLowerCase(),hrefPath:x.href?pathOf(x.href).path:""
  }))
 }));
 const tables=[...document.querySelectorAll("table")].slice(0,40).map(t=>({
  selector:selector(t),caption:compact(t.caption?.innerText),headers:[...t.querySelectorAll("thead th")].slice(0,50).map(x=>compact(x.innerText)),
  rowCount:t.rows?.length||0,columnCount:t.rows?.[0]?.cells?.length||0
 }));
 send({type:"page_snapshot",at:stamp(),...u,title:compact(document.title,180),reason,snapshot:{
  readyState:document.readyState,viewport:{width:innerWidth,height:innerHeight},
  headings:[...document.querySelectorAll("h1,h2,h3,h4")].slice(0,100).map(x=>compact(x.innerText)),
  controls:controls(),forms,possibleCustomForms:custom, inferredForms:inferred,
  navigation:nav,tables
 }});
}
browser.runtime.onMessage.addListener(m=>{
 if(m?.type==="BX_CAPTURE_NOW"){snapshot("manual_start_or_resume");setTimeout(()=>{scan();snapshot("settled_after_start");},1200);return Promise.resolve({ok:true});}
});
document.addEventListener("click",ev=>{
 const el=ev.target?.closest?.("button,a,input[type=button],input[type=submit],[role=button],[role=tab],[role=menuitem]");
 if(!el)return;
 const submitIntent=isSubmitter(el),event={type:"click",at:stamp(),...pathOf(location.href),tag:el.tagName.toLowerCase(),
  label:textLabel(el),selector:selector(el),role:compact(el.getAttribute("role"),50),hrefPath:el.href?pathOf(el.href).path:"",
  target:compact(el.getAttribute("target"),30),actionHint:compact(el.getAttribute("data-action")||el.getAttribute("ng-click"),120)};
 if(submitIntent){event.type="submit_attempt";event.submitter=info(el);event.form=formContext(el);}
 send(event);
 /* Some menus render after the click handler's first paint; inspect both settled states. */
 setTimeout(scan,180);setTimeout(scan,650);
},true);

/* One logical field-change event per interaction, even when input is followed by change. */
const pendingInputs=new WeakMap(),lastFieldEvent=new WeakMap();
function sendFieldChange(el,source){
 lastFieldEvent.set(el,Date.now());
 send({type:"field_change",at:stamp(),source,...pathOf(location.href),field:info(el)});
}
document.addEventListener("input",ev=>{
 const el=ev.target;if(!el||(!/^(INPUT|TEXTAREA)$/.test(el.tagName)&&!el.isContentEditable&&el.getAttribute("role")!=="textbox")||ev.isComposing)return;
 const type=(el.getAttribute("type")||"text").toLowerCase();
 if(["hidden","file","button","submit","reset","password"].includes(type)||isSensitiveField(el)||!hasFieldIdentity(el))return;
 const old=pendingInputs.get(el);if(old)clearTimeout(old);
 const timer=setTimeout(()=>{pendingInputs.delete(el);sendFieldChange(el,"input");},1000);
 pendingInputs.set(el,timer);
},true);
document.addEventListener("change",ev=>{
 const el=ev.target;if(!el||!/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)||isSensitiveField(el)||!hasFieldIdentity(el))return;
 const pending=pendingInputs.get(el);
 if(pending){clearTimeout(pending);pendingInputs.delete(el);sendFieldChange(el,"input+change");return;}
 if(Date.now()-(lastFieldEvent.get(el)||0)<1300)return;
 sendFieldChange(el,"change");
},true);
document.addEventListener("keydown",ev=>{
 if(ev.key!=="Enter"||ev.repeat)return;
 const el=ev.target;if(!el||el.tagName!=="INPUT")return;
 const type=(el.getAttribute("type")||"text").toLowerCase();
 if(["hidden","file","button","submit","reset","password","checkbox","radio"].includes(type)||isSensitiveField(el))return;
 const form=formContext(el);if(form.kind==="unresolved")return;
 send({type:"submit_attempt",source:"keyboard_enter",at:stamp(),...pathOf(location.href),
  selector:selector(el),label:"ارسال با کلید Enter",submitter:null,form});
},true);
document.addEventListener("submit",ev=>{
 const f=ev.target;if(f?.tagName!=="FORM")return;
 const submitter=ev.submitter||null;
 send({type:"form_submit",at:stamp(),...pathOf(location.href),selector:selector(f),
  method:compact(f.method||"GET",10).toUpperCase(),actionPath:pathOf(f.action).path,
  submitter:submitter?info(submitter):null,form:describeForm(f,"html_form")});
},true);

let timer=null;
function scan(){
 const boxes=[...document.querySelectorAll('[role=dialog],dialog,[aria-modal=true],.modal,[role=listbox],[role=menu],[role=tree],[role=menubar],[role=tablist],[aria-expanded=true],[data-state=open],.dropdown-menu,.dropdown,.submenu,.user-menu-bar,.responsive-menu,.menu-content,[class*="dropdown"],[class*="submenu"],[class*="user-menu"],[class*="responsive-menu"],[role=alertdialog],nav')].filter(el=>{
  const style=getComputedStyle(el);
  return style.display!=="none"&&style.visibility!=="hidden"&&el.getClientRects().length>0;
 }).slice(0,120);
 for(const el of boxes){
  const found=controls(el);
  const items=[...el.querySelectorAll('a[href],button,[role=menuitem],[role=option],[role=tab],[role=button]')].slice(0,150).map(x=>({
   label:textLabel(x),tag:x.tagName.toLowerCase(),role:compact(x.getAttribute("role"),40),selector:selector(x),
   hrefPath:x.href?pathOf(x.href).path:"",disabled:!!x.disabled
  }));
  const signature=JSON.stringify({label:formLabel(el)||textLabel(el),controls:found,items});
  if(el.__bx140Sig===signature)continue;
  el.__bx140Sig=signature;
  send({type:"dynamic_ui",at:stamp(),...pathOf(location.href),selector:selector(el),role:compact(el.getAttribute("role"),50),
   label:formLabel(el)||textLabel(el),controls:found,items,
   forms:fieldControls(el).length>=2?[describeForm(el,"dialog_form_group")]:[]});
 }
}
try{
 const observer=new MutationObserver(()=>{
  clearTimeout(timer);
  timer=setTimeout(()=>{observeOpenShadows();scan();snapshot("dom_updated");},1000);
 });
 const observedRoots=new WeakSet();
 function observeOpenShadows(root=document){
  if(!root||!root.querySelectorAll)return;
  for(const el of root.querySelectorAll("*")){
   if(el.shadowRoot&&!observedRoots.has(el.shadowRoot)){
    observedRoots.add(el.shadowRoot);
    observer.observe(el.shadowRoot,{childList:true,subtree:true,attributes:true,attributeFilter:["aria-expanded","aria-hidden","class","open","hidden"]});
    observeOpenShadows(el.shadowRoot);
   }
  }
 }
 observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["aria-expanded","aria-hidden","class","open","hidden"]});
 observeOpenShadows();
}catch(_){}
let last=location.href;
const route=()=>{if(last!==location.href){last=location.href;send({type:"route_change",at:stamp(),...pathOf(location.href)});setTimeout(()=>snapshot("route_change"),500);}};
for(const m of ["pushState","replaceState"]){try{const old=history[m];history[m]=function(){const r=old.apply(this,arguments);setTimeout(route,0);return r;};}catch(_){}}
addEventListener("popstate",route);addEventListener("hashchange",route);
snapshot("initial_load");setTimeout(()=>{scan();snapshot("settled_after_load");},1800);setTimeout(()=>{scan();snapshot("late_dynamic_content");},4500);
})();