const {chromium}=require('playwright')
const fs=require('node:fs/promises'), path=require('node:path'), readline=require('node:readline')
const out=path.join(process.env.CODETETHER_AUDIT_DIR || path.join(require('node:os').tmpdir(), 'codetether-audit-1120'), 'evidence'), evidence=[], errors=[], responses=[], events=[]
;(async()=>{
 await Promise.all(['light', 'dark'].map(theme => fs.mkdir(path.join(out, theme), {recursive:true})))
 const base='http://127.0.0.1:5197', ids=JSON.parse(await fs.readFile(path.join((process.env.CODETETHER_AUDIT_DIR || path.join(require('node:os').tmpdir(), 'codetether-audit-1120')), 'session.json'),'utf8'))
 const browser=await chromium.launch({headless:true})
 const ctx=await browser.newContext({viewport:{width:1366,height:900},locale:'zh-CN',colorScheme:'light'})
 const p=await ctx.newPage()
 p.setDefaultTimeout(2000)
 p.on('pageerror',e=>errors.push(['pageerror',e.message]))
 p.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push([m.type(),m.text().substring(0,260)])})
 p.on('response',r=>{if(r.status()>=400)responses.push([r.status(),new URL(r.url()).pathname])})
 const sleep=ms=>p.waitForTimeout(ms), go=async(route)=>{await p.goto(base+route,{waitUntil:'domcontentloaded'});await p.getByRole('main').first().waitFor({timeout:15000}).catch(()=>{});await sleep(370)}
 const role=(r,n)=>p.getByRole(r,{name:n,exact:true}), b=n=>role('button',n), txt=n=>p.getByText(n,{exact:true}), click=async l=>{await l.click();await sleep(200)}, snap=async()=>console.log((await p.locator('body').ariaSnapshot()).substring(0,14000))
 const cap=async(slug,title)=>{await p.evaluate(()=>document.fonts.ready); await sleep(200);const theme=await p.locator('html').getAttribute('data-theme')||'light';const filename=theme+'/'+slug+'.png';await p.screenshot({path:path.join(out,filename),animations:'disabled'});evidence.push({file:filename,title,route:new URL(p.url()).pathname,theme,viewport:p.viewportSize()});await fs.writeFile(path.join(out,'captures.json'),JSON.stringify(evidence,null,2)+'\n');console.log('SHOT',filename)}
 const key=async k=>{await p.keyboard.press(k);await sleep(200)}
 const dump=async()=>{await fs.writeFile(path.join(out,'browser-observations.json'),JSON.stringify({errors,responses,events},null,2)+'\n');console.log(JSON.stringify({errors,responses},null,2).slice(-4500))}
 const record=async()=>{const vctx=await browser.newContext({viewport:{width:1366,height:900},locale:'zh-CN',recordVideo:{dir:(process.env.CODETETHER_AUDIT_DIR || path.join(require('node:os').tmpdir(), 'codetether-audit-1120')),size:{width:1024,height:674}}});const v=await vctx.newPage();await v.goto(base+'/devices');await v.getByRole('main').getByText('阅读器',{exact:true}).click();await v.waitForTimeout(650);await v.getByRole('main').getByText('检查阅读器的行距，并运行相关测试。',{exact:true}).click();await v.waitForTimeout(500);await v.getByRole('tab',{name:'变更'}).click();await v.waitForTimeout(1200);const video=v.video();await vctx.close();await video.saveAs(path.join(out,'project-to-diff.webm'));await video.delete()}
 await go('/devices');await snap();console.log('READY')
 for await(const line of readline.createInterface({input:process.stdin})){try{await eval('(async()=>{'+line+'})()')}catch(e){console.log('ACTION FAILED',e.message)}console.log('NEXT')}
 await browser.close()
})().catch(e=>{console.error(e);process.exitCode=1})
