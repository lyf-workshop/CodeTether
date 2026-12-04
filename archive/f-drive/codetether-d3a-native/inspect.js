const pause = ms => new Promise(r=>setTimeout(r,ms));
let pending=false;
function rect(el) { const r=el.getBoundingClientRect(); return {x:Math.round(r.x*10)/10,y:Math.round(r.y*10)/10,w:Math.round(r.width),h:Math.round(r.height)}; }
function lineLengths(el) {
 const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);const rows=new Map();
 for(let n=tw.nextNode();n;n=tw.nextNode()){for(let i=0;i<n.length;i++){
   if(!n.data[i].trim()) continue;
   const range=document.createRange();range.setStart(n,i);range.setEnd(n,i+1);const r=range.getBoundingClientRect();
   if(r.width>0&&r.height>0) rows.set(Math.round(r.bottom),(rows.get(Math.round(r.bottom))||'')+n.data[i]);
 }}
 return [...rows.values()].map(s=>s.length);
}
function stats(s){
 const headings=[...document.querySelectorAll('h1,h2,h3')].filter(e=>rect(e).w>2&&rect(e).h>2).slice(0,18).map(e=>({name:e.innerText.slice(0,45),level:e.tagName,...rect(e),size:getComputedStyle(e).fontSize}));
 const scope=document.querySelector('[role=dialog]')||document.querySelector('main')||document.body;
 const card=[...document.querySelectorAll('article')].find(e=>e.querySelector('a[href*="/devices/"]'));
 const lines=[...scope.querySelectorAll('p,div.mt-1.text-sm.text-text-secondary,[data-slot=notice] div.text-text-secondary,span.block.text-sm.text-text-secondary')].filter(e=>rect(e).w>3&&e.innerText.length>12&&e.innerText.length<230).slice(0,26).map(e=>({s:e.innerText.slice(0,12),lengths:lineLengths(e)})).filter(v=>v.lengths.length>0);
 const pageHeader=[...document.querySelectorAll('[data-slot="page-header"]')].filter(e=>rect(e).w>3).map(e=>rect(e));
 const dialogs=[...document.querySelectorAll('[role=dialog] [role=alert],[role=dialog] [role=status],[role=dialog] [data-slot=notice]')].map(e=>e.innerText.slice(0,130));
 const breadcrumb=[...document.querySelectorAll('[data-slot="desktop-breadcrumbs"]')].map(e=>e.innerText);
 return {route:location.pathname+location.search,theme:document.documentElement.dataset.theme,width:innerWidth,height:innerHeight,dpr:devicePixelRatio,native:!!window.__TAURI_INTERNALS__,headings,pageHeader,cardOnline:card?((card.innerText.match(/在线/g)||[]).length):null,phoneGroup:document.body.innerText.includes('手机和平板'),dialogs,breadcrumb,modelHeader:document.querySelector('[aria-label="会话模型设置"] [title]')?.textContent?.trim(),modelButton:document.querySelector('[aria-label^="切换模型"]')?.getAttribute('aria-label'),dialogTools:[...document.querySelectorAll('[role="dialog"] label')].filter(e=>e.querySelector('input[type="radio"]')).map(e=>e.innerText.trim().split("\n").slice(0,2)),cardSummary:card?.innerText.split("\n").filter(v=>v.includes("可用")||v.includes("未安装")||v.includes("未登录")||v.includes("需要更新")),wrap:lines,buttons:[...scope.querySelectorAll('button')].filter(b=>rect(b).w>1).map(b=>b.innerText.trim()).filter(v=>v.length).slice(0,20),dialog:!!document.querySelector('[role=dialog]')};
}
async function run(){
 if(pending)return; pending=true;
 try{
 const s=await (await fetch('/qa-state.json',{cache:'no-store'})).json();
 if(!s.id||sessionStorage.getItem('d3a-last')===String(s.id))return;
 sessionStorage.setItem('d3a-last',String(s.id));
 let report;
 if(s.op==='go'){
   if(s.theme)localStorage.setItem('ct-theme',s.theme);
   location.assign(s.path); return;
 }
 if(s.op==='click'){
   const el=[...document.querySelectorAll('button,a')].filter(e=>rect(e).w>1&&e.textContent.trim()===s.name).at(s.last?-1:0);
   if(!el) throw Error('Missing button '+s.name);el.click();
 }
 if(s.op==='top'){document.querySelectorAll('main,section,div').forEach(e=>{if(e.scrollTop)e.scrollTop=0;});}
 if(s.op==='doctor'){const e=[...document.querySelectorAll('h2,h3')].find(e=>e.textContent==='状态检查');if(!e)throw Error('No doctor heading');e.scrollIntoView({block:'start'});}
 if(s.op==='providers'){const e=[...document.querySelectorAll('h2,h3')].find(e=>e.textContent?.trim()==='AI 工具');if(!e)throw Error('No provider heading');e.scrollIntoView({block:'start'});}
 if(s.op==='inspect'||s.op==='click'||s.op==='doctor'||s.op==='providers'||s.op==='top') {await pause(s.delay||200);report=stats(s);}
 if(report) await send(s.id,report);
 }catch(err){const id=sessionStorage.getItem('d3a-last');if(id)await send(id,{error:String(err).slice(0,110)});}
 finally{pending=false;}
}
async function send(id,r){const data=btoa(unescape(encodeURIComponent(JSON.stringify(r))));await fetch('/__d3a_result.js?id='+encodeURIComponent(id)+'&d='+encodeURIComponent(data),{cache:'no-store'}).catch(()=>{});}
setInterval(run,270);
