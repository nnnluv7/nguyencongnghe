import {chromium,webkit} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';

const engine=process.env.NCN_PRINT_BROWSER||'chromium',root=resolve('dist');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname.startsWith('/.netlify/')){res.writeHead(200,{'Content-Type':mime['.json']});res.end(JSON.stringify({items:[{text:'Nguyên Công Nghệ · Kiểm tra phóng to và thu nhỏ'}],total:0,online:0,user:null,profile:null}));return;}
  let file=resolve(root,'.'+decodeURIComponent(url.pathname));assert.ok(file.startsWith(root+sep));
  if((await stat(file)).isDirectory())file+='/index.html';
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const base='http://127.0.0.1:'+server.address().port;
const browser=await({chromium,webkit}[engine].launch(engine==='chromium'?{args:['--disable-features=OverlayScrollbar']}:{}));
const out=resolve('artifacts/print-zoom-'+engine),results=[];await mkdir(out,{recursive:true});
let page;
async function stable(label){
 const samples=await page.evaluate(async()=>{
  await document.fonts.ready;
  const stage=document.querySelector('#st-preview-stage'),frame=document.querySelector('#st-preview');
  const canvas=stage?.querySelector('.ncn-direct-canvas'),samples=[];
  for(let i=0;i<48;i++){
   await new Promise(requestAnimationFrame);
   const rect=stage?.getBoundingClientRect();
   samples.push({w:rect?.width,h:rect?.height,cw:stage?.clientWidth,ch:stage?.clientHeight,sw:stage?.scrollWidth,sh:stage?.scrollHeight,scale:frame?.style.transform,canvas:canvas?.style.cssText,zoom:stage?.dataset.ncnZoomed,root:document.documentElement.scrollWidth,viewport:innerWidth});
  }
  return samples;
 });
 const tail=samples.slice(-16),states=[...new Set(tail.map(s=>JSON.stringify(s)))];
 results.push({label,states,samples});
 assert.equal(states.length,1,label+': preview must stop resizing '+JSON.stringify(tail));
 const last=tail.at(-1);
 assert(last.root<=last.viewport+1,label+': page must fit horizontally '+JSON.stringify(last));
 if(last.zoom==='false')assert(last.sw<=last.cw+1,label+': fitted paper must stay inside preview');
 console.log('PASS '+label);
}
try{
 const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
 page=await context.newPage();const errors=[];
 await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>window.addEventListener('error',event=>{if(/ResizeObserver/i.test(event.message))window.__zoomResizeErrors=(window.__zoomResizeErrors||[]).concat(event.message);}));
 for(const path of ['/tet/?mau=gp_a7','/popup-a7/?mau=quat-gio','/sticker/?mau=ptg&co=1']){
  await page.goto(base+path);await page.locator('[data-ready=true]').waitFor();
  const field=page.frameLocator('#st-preview').locator('input[data-ncn-copy][data-field]').first();
  await field.fill('KIỂM TRA ZOOM');await page.locator('#st-model-title').click();
  for(const zoom of [1,.67,.8,1.1,1.25,1.5,1.75,2,1]){
   // CSS zoom exercises fractional layout units. Viewport resizing below
   // exercises browser zoom's layout/breakpoint changes independently.
   await page.evaluate(zoom=>document.documentElement.style.zoom=String(zoom),zoom);
   await stable(path+' page zoom '+zoom);
   await page.getByRole('button',{name:'Phóng to',exact:true}).click();
   await stable(path+' paper zoom at '+zoom);
   await page.getByRole('button',{name:'Thu nhỏ',exact:true}).click();
   await stable(path+' paper fit at '+zoom);
  }
  for(const width of [1440,1100,961,960,959,900,768,390,320,959,960,1280]){
   await page.setViewportSize({width,height:900});
   await stable(path+' viewport '+width);
  }
  if(engine==='chromium'){
   const cdp=await context.newCDPSession(page);
   const original=await page.locator('#st-preview').getAttribute('style');
   for(const scale of [1.25,2,1]){
    await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:scale});
    await stable(path+' pinch '+scale);
    assert.equal(await page.locator('#st-preview').getAttribute('style'),original,'pinch zoom must not trigger compensating paper scaling');
   }
   await cdp.detach();
  }
  // A resize event with unchanged dimensions must not keep rewriting the
  // preview. In particular, its own height changes cannot start another fit.
  const mutations=await page.evaluate(async()=>{
   const stage=document.querySelector('#st-preview-stage');let writes=0;
   const observer=new MutationObserver(records=>writes+=records.length);
   observer.observe(stage,{attributes:true,subtree:true,attributeFilter:['style','data-ncn-zoomed']});
   for(let i=0;i<5;i++){dispatchEvent(new Event('resize'));await new Promise(requestAnimationFrame);}
   await new Promise(requestAnimationFrame);observer.disconnect();return writes;
  });
  assert.equal(mutations,0,path+': unchanged resize should not rewrite paper styles');
  assert.equal(await field.inputValue(),'KIỂM TRA ZOOM',path+': resizing must preserve edits');
  assert.deepEqual(await page.evaluate(()=>window.__zoomResizeErrors||[]),[],path+': no resize feedback errors');
  await page.screenshot({path:out+'/'+(path.startsWith('/tet')?'tet':path.startsWith('/popup')?'fan':'sticker')+'.png'});
 }
 assert.deepEqual(errors,[]);await context.close();
}finally{
 await writeFile(out+'/results.json',JSON.stringify(results,null,2));
 await browser.close();await new Promise(done=>server.close(done));
}
