const $=id=>document.getElementById(id);
let current=null;
async function refresh(){
  current=await browser.runtime.sendMessage({type:"BX_GET_STATE"});
  $("status").textContent=({idle:"جلسه‌ای فعال نیست",recording:"● ثبت مستندات فعال است",paused:"■ ثبت متوقف شده؛ گزارش محفوظ است"})[current.status]||current.status;
  $("pages").textContent=current.counters?.pages||current.pages?.length||0;
  $("events").textContent=current.counters?.events||current.events?.length||0;
  $("tabs").textContent=current.counters?.tabs||current.tabs?.length||0;
  $("sessionName").value=current.sessionName||$("sessionName").value;
}
function download(name,content,type){
  const blob=new Blob([content],{type}); const url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
$("start").onclick=async()=>{await browser.runtime.sendMessage({type:"BX_START",name:$("sessionName").value});await refresh();};
$("pause").onclick=async()=>{await browser.runtime.sendMessage({type:"BX_PAUSE"});await refresh();};
$("addNote").onclick=async()=>{const v=$("note").value.trim();if(!v)return;await browser.runtime.sendMessage({type:"BX_NOTE",text:v});$("note").value="";await refresh();};
$("clear").onclick=async()=>{if(confirm("تمام صفحات، رویدادها و یادداشت‌های این جلسه پاک شوند؟")){await browser.runtime.sendMessage({type:"BX_CLEAR"});await refresh();}};
$("json").onclick=async()=>{await refresh();download("BaseerExplorer-session.json",JSON.stringify(current,null,2),"application/json;charset=utf-8");};
$("txt").onclick=async()=>{
 await refresh();
 const lines=["گزارش Baseer Explorer 1.0.0","نام جلسه: "+current.sessionName,"شناسه: "+current.sessionId,
 "وضعیت: "+current.status,"شروع: "+current.startedAt,"توقف: "+(current.stoppedAt||"—"),
 `صفحه‌ها: ${current.pages.length} | رویدادها: ${current.events.length} | تب‌ها: ${current.tabs.length}`,"",
 "فهرست صفحات:",...current.pages.map((p,i)=>`${i+1}. ${p.title} | ${p.origin}${p.path}`),
 "","یادداشت‌ها:",...current.notes.map(n=>"- "+n.text),"","رویدادها:",
 ...current.events.map((e,i)=>`${i+1}. ${e.type} | ${e.origin||""}${e.path||""} | ${e.label||e.selector||e.reason||""}`)];
 download("BaseerExplorer-session.txt",lines.join("\n"),"text/plain;charset=utf-8");
};
$("html").onclick=async()=>{
 await refresh();
 const pageRows=current.pages.map((p,i)=>`<tr><td>${i+1}</td><td>${esc(p.title)}</td><td>${esc(p.origin+p.path)}</td><td>${esc(p.snapshot?.controls?.length||0)}</td></tr>`).join("");
 const eventRows=current.events.map((e,i)=>`<tr><td>${i+1}</td><td>${esc(e.type)}</td><td>${esc((e.origin||"")+(e.path||""))}</td><td>${esc(e.label||e.selector||e.reason||"")}</td></tr>`).join("");
 const noteRows=current.notes.map(n=>`<li>${esc(n.text)}</li>`).join("");
 const html=`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>گزارش Baseer Explorer</title>
 <style>body{font:13px Tahoma;line-height:2;margin:28px;color:#20364b}table{border-collapse:collapse;width:100%;margin-bottom:24px}td,th{border:1px solid #ccd5df;padding:7px;text-align:right;vertical-align:top}th{background:#e9f0f7}h1,h2{color:#1d527e}</style>
 <h1>گزارش مستندسازی Baseer Explorer</h1><p>جلسه: ${esc(current.sessionName)} | شناسه: ${esc(current.sessionId)}</p>
 <p>آغاز: ${esc(current.startedAt)} | پایان/توقف: ${esc(current.stoppedAt||"—")}</p>
 <h2>صفحه‌های شناسایی‌شده</h2><table><tr><th>#</th><th>عنوان</th><th>مسیر</th><th>تعداد کنترل‌ها</th></tr>${pageRows}</table>
 <h2>یادداشت‌ها</h2><ul>${noteRows}</ul>
 <h2>رویدادها</h2><table><tr><th>#</th><th>نوع</th><th>مسیر</th><th>عنصر / توضیح</th></tr>${eventRows}</table></html>`;
 download("BaseerExplorer-session.html",html,"text/html;charset=utf-8");
};
refresh();