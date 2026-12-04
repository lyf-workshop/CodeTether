const { chromium }=require('playwright')
const fs=require('node:fs/promises'), path=require('node:path')
const out=path.join(process.env.CODETETHER_AUDIT_DIR || path.join(require('node:os').tmpdir(), 'codetether-audit-1120'), 'evidence', 'stress')
;(async()=>{
await fs.mkdir(out,{recursive:true})
const browser=await chromium.launch({headless:true})
const runs=[]
try{
for(let run=0;run<3;run++){
const ctx=await browser.newContext({viewport:{width:1366,height:900},locale:'zh-CN'})
const p=await ctx.newPage();p.setDefaultTimeout(5000)
const rows=p.getByRole('main').getByRole('article'), results=p.getByRole('region',{name:'搜索结果 · 本地电脑'}).getByRole('article')
const times={}, pages=[], issues=[]
p.on('pageerror',error=>issues.push(error.message));p.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+new URL(r.url()).pathname)})
const timed=async(name,act)=>{const start=performance.now();await act();await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));times[name]=Math.round(performance.now()-start)}
const take=async(name)=>{if(!run)await p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'})}
const metrics=async()=>p.locator('#main-content').evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,height:el.clientHeight,scrollHeight:el.scrollHeight,top:Math.round(el.scrollTop)}))
await timed('openDevices',async()=>{await p.goto('http://127.0.0.1:5211/devices',{waitUntil:'domcontentloaded'});await p.getByRole('link',{name:'查看电脑：本地电脑'}).waitFor()})
await timed('openDeviceDetail',async()=>{await p.getByRole('link',{name:'查看电脑：本地电脑'}).click();await p.getByText('100+ 个会话',{exact:true}).waitFor()})
await take('01-device-137')
await timed('openProject100',async()=>{await p.getByRole('link',{name:'打开项目：阅读器 · 本地电脑'}).click();await rows.nth(99).waitFor()})
const maxTitle=Math.max(...(await rows.getByRole('heading').allTextContents()).map(t=>Array.from(t).length))
const first=await metrics();await take('02-project-top-long')
const lastRow=rows.last();await timed('scrollToOlderRows',async()=>{await p.locator('#main-content').focus();await p.keyboard.press('End');await p.waitForFunction(()=>{const el=document.querySelector('#main-content');return el.scrollTop+el.clientHeight>=el.scrollHeight-5})})
const bottom=await metrics();await take('03-project-bottom-limit')
const oldest=await lastRow.getByRole('heading').textContent()
const q=p.getByRole('searchbox');await q.fill('批量审查')
await timed('searchFirst',async()=>{await q.press('Enter');await results.first().waitFor()})
pages.push(await results.count())
await take('04-search-page1')
let prev=0
while(await p.getByRole('button',{name:'加载更多'}).count()){
const before=await results.count();if(pages.length>16)throw Error('Pagination not ending')
await timed('searchMore'+pages.length,async()=>{await p.getByRole('button',{name:'加载更多'}).click();await results.nth(before).waitFor()})
const after=await results.count();if(after<=before)throw Error('Row count did not increase')
pages.push(after)
}
const ids=await results.getByRole('link').evaluateAll(els=>els.map(x=>x.getAttribute('href')))
if(ids.length!==137||new Set(ids).size!==137)throw Error('Expected 137 unique search results, got '+ids.length)
await results.last().scrollIntoViewIfNeeded();await take('05-search-last-page')
const last=await results.last().getByRole('heading').textContent(),end=await metrics()
runs.push({timesMs:times,project:{rows:100,maxTitleChars:maxTitle,oldest,top:first,bottom},search:{pages,unique:new Set(ids).size,last,scroller:end},issues})
await ctx.close()
}
await fs.writeFile(path.join(out,'observations.json'),JSON.stringify(runs,null,2)+'\n')
console.log(JSON.stringify(runs.map(x=>[x.timesMs,x.search.pages,x.issues])))
} finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
