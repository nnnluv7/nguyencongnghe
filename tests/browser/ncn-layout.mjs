import {chromium} from 'playwright';
import {readFile,writeFile,mkdir,stat,readdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
import {createLibraryPageHandler,injectCatalog} from '../../netlify/lib/ncn-library-page.mjs';
import {createSitePageHandler} from '../../netlify/lib/ncn-site-page.mjs';
import {publicCatalog} from '../../netlify/lib/ncn-library-api.mjs';
import {mergeNews} from '../../netlify/lib/ncn-news.mjs';
import {optimizePublicResponse} from '../../netlify/lib/ncn-public-assets.mjs';

const built=!!process.env.NCN_BUILT_TEST;
const origin='https://ncn-layout.test',root=resolve(built?'dist':'public'),out=resolve('artifacts/layout'+(built?'-built':''));await mkdir(out,{recursive:true});
const read=path=>readFile(path,'utf8'),seed=JSON.parse(await read('netlify/lib/ncn-library/seed.json')),news=JSON.parse(await read('netlify/lib/ncn-news/genk-seed.json')),pages=JSON.parse(await read('netlify/lib/ncn-shell/pages.json'));
const catalog=mergeNews(publicCatalog(seed),news),now=Date.now(),photo={id:'story-'+'a'.repeat(40),authorKey:'fixture',name:'Thành viên thử nghiệm',caption:'Kiểm tra bố cục Story',createdAt:new Date(now).toISOString(),expiresAt:new Date(now+86400000).toISOString(),width:640,height:480};
const state={catalog,notices:[{id:'fixture',text:'NCN · Thông báo kiểm tra giao diện đồng bộ'}],stories:[photo],now};
const common={production:()=>true,seed,store:()=>({getWithMetadata:async()=>null}),state:async()=>state};
const library=createLibraryPageHandler({...common,homeShell:()=>read('public/index.html'),indexShell:()=>read('public/tin-tuc-cong-nghe/index.html'),articleShell:()=>read('netlify/lib/ncn-library/article-shell.html'),original:path=>read('public/'+path)});
const shell=createSitePageHandler({pages,html:path=>read('public/'+path),state:async({catalog=true}={})=>catalog?state:{...state,catalog:[],catalogDeferred:true},inject:injectCatalog});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf'};
const browser=await chromium.launch(),results=[],controlAudit=[];let page,blocked=false,pending=[];
const logo=await readFile('public/assets/ncn-theme/logo.png');
async function context(){
 const ctx=await browser.newContext({viewport:{width:1280,height:900}});
 await ctx.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.origin!==origin){assert.equal(request.method(),'GET','No real external writes');return /\.(?:jpg|png|webp)(?:\?|$)/i.test(url.pathname)?route.fulfill({contentType:'image/png',body:logo}):route.abort();}
  if(blocked&&(built?/\/assets\/ncn-built\/(?:shared\/|assets\/ncn-(?:theme\/|account))/:/\/assets\/ncn-(?:theme\/(?:theme|catalogue)|account)/).test(url.pathname))await new Promise(resolve=>pending.push(resolve));
  const json=value=>route.fulfill({contentType:'application/json',body:JSON.stringify(value)});
  if(url.pathname.startsWith('/.netlify/functions/')){
   if(url.pathname.endsWith('ncn-library'))return json({items:catalog});
   if(url.pathname.endsWith('ncn-announcements'))return json({items:state.notices});
   if(url.pathname.endsWith('ncn-stories'))return url.searchParams.get('route')==='image'?route.fulfill({contentType:'image/png',body:logo}):json({items:state.stories,serverNow:new Date().toISOString()});
   if(url.pathname.endsWith('ncn-billing'))return json({user:null});
   if(url.pathname.endsWith('ncn-engagement'))return json({reactions:{like:0,dislike:0,love:0,angry:0},mine:null,comments:[],commentCount:0,nextCursor:null});
   if(url.pathname.endsWith('ncn-audio'))return json({ready:false,samples:[]});
   return json({online:1,total:1});
  }
  if(url.pathname.startsWith('/.netlify/identity/'))return json({disable_signup:false,external:{email:true}});
  const req=new Request(request.url()),managed=seed.some(x=>x.managedPage&&x.href===url.pathname);
  if(['/','/index.html','/tin-tuc-cong-nghe/','/tin-tuc-cong-nghe/index.html'].includes(url.pathname)||managed){const response=built?await optimizePublicResponse(await library(req)):await library(req);return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()});}
  if(pages[url.pathname]||pages[decodeURIComponent(url.pathname)]){const response=built?await optimizePublicResponse(await shell(req)):await shell(req);return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()});}
  try{let path=resolve(root,'.'+decodeURIComponent(url.pathname));if(path!==root&&!path.startsWith(root+sep))throw Error('Outside root');if((await stat(path)).isDirectory())path=resolve(path,'index.html');return route.fulfill({contentType:mime[extname(path)]||'application/octet-stream',body:await readFile(path)});}catch{return route.fulfill({status:404,body:'Not found'});}
 });return ctx;
}
async function check(name,fn){try{await fn();results.push({name,ok:true});console.log('PASS '+name);}catch(error){results.push({name,ok:false,error:error.message});await page?.screenshot({path:out+'/failure-'+results.length+'.jpg',type:'jpeg',quality:80}).catch(()=>{});throw error;}}
const paint=p=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
const fits=async p=>{const size=await p.evaluate(()=>({w:innerWidth,actual:document.documentElement.scrollWidth}));assert.ok(size.actual<=size.w+1,JSON.stringify(size));};
// Coordinates taken from the actual artwork sheets. Check unpublished VIP card
// markup as well as the visible tools so the display order never shifts a pair.
const expectedHomeArt={
 audio:'0% 0%',cash:'25% 0%','cash-fund':'0% 0%',insurance:'50% 0%','lucky-wheel':'75% 0%',sticker:'100% 0%',
 'popup-a7':'0% 25%','tet-2027':'25% 25%',sales:'50% 25%','customer-service':'',fifo:'75% 25%',inventory:'100% 25%',
 qr:'0% 50%',decor:'25% 50%','ncn-arcade':'50% 50%','flappy-bird':'75% 50%',event:'100% 50%',
 gvgs:'0% 75%','ran-luot':'25% 75%','ca-lon-nuot-ca-be':'50% 75%',pikachu:'75% 75%','xep-hinh':'100% 75%',
 'ban-bong':'0% 100%','dao-vang':'25% 100%','ghep-khoi':'50% 100%'
};
const homeArt=p=>p.locator('#ncn-tool-grid .ncn-tool-card').evaluateAll(cards=>Object.fromEntries(cards.map(card=>[
 card.querySelector('[data-ncn-pin]').dataset.ncnPin,
 card.querySelector('.ncn-tool-art')?.style.getPropertyValue('--ncn-tool-art-position')
])));
const ctx=await context();
try{
 await check('tool search loads articles once on demand and shows VIP tools to guests',async()=>{
  page=await ctx.newPage();let requests=0;const errors=[];
  page.on('request',request=>{if(new URL(request.url()).pathname==='/.netlify/functions/ncn-library')requests++;});page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/2024/02/kiem-quy.html',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.NCNAccount?.state.ready);
  assert.equal(requests,0);assert.equal(await page.evaluate(()=>window.CG_CATALOG.length),0);
  const search=page.locator('[data-ncn-search-open]').first();await search.click();await page.waitForFunction(()=>window.NCN_LIBRARY_DEFERRED===false);
  for(const href of ['/in-event/','/in-gvgs/'])assert.equal(await page.locator('#ncn-global-results a[href="'+href+'"]').count(),1);
  const title=seed.find(x=>x.managedPage).title;await page.locator('#ncn-global-query').fill(title);
  assert.ok((await page.locator('#ncn-global-results').innerText()).includes(title));assert.equal(requests,1);
  await page.keyboard.press('Escape');await search.click();assert.equal(requests,1);await page.keyboard.press('Escape');assert.deepEqual(errors,[]);await page.close();
 });
 for(const path of ['/','/tin-tuc-cong-nghe/'])await check('complete first paint with delayed modules: '+path,async()=>{
  blocked=true;page=await ctx.newPage();await page.goto(origin+path,{waitUntil:'commit'});await page.locator(path==='/'?'#ncn-tool-grid':'#ncn-library-results').waitFor();await paint(page);
  const ids=path==='/'?['ncn-home-latest','ncn-tools']:['ncn-library-featured','ncn-stories','ncn-library-count'];
  const before=await page.evaluate(ids=>Object.fromEntries(ids.map(id=>[id,document.getElementById(id).getBoundingClientRect().toJSON()])),ids);
  assert.equal(await page.locator(path==='/'?'#ncn-articles a':'#ncn-library-results a').count(),path==='/'?5:15);
  assert.equal(await page.locator('#ncn-announcement').isVisible(),true);
  if(path==='/tin-tuc-cong-nghe/')assert.equal(await page.locator('[data-story-id]').count(),1);
  else{
   const cards=page.locator('#ncn-tool-grid .ncn-tool-card:visible');
   assert.ok(await cards.count()>0);
   assert.equal(await cards.locator('.ncn-tool-art').count(),await cards.count());
   assert.deepEqual(await homeArt(page),expectedHomeArt);
   const customerArt=cards.locator('[href="/phuc-vu/"] .ncn-tool-art-customer');
   assert.equal(await customerArt.locator('img').getAttribute('src'),'/assets/ncn-customer/customer-service.webp');
   assert.equal(await customerArt.evaluate(el=>getComputedStyle(el,'::before').display),'none');
   assert.equal(await customerArt.evaluate(el=>getComputedStyle(el,'::after').display),'none');
   assert.equal(await cards.locator('a[href="/popup-a7/"]').count(),1);
   assert.equal(await cards.locator('a[href="/popup-a4-a5-a6/"]').count(),0);
  }
  blocked=false;pending.splice(0).forEach(resolve=>resolve());await page.waitForFunction(()=>window.NCNAccount?.state.ready);await paint(page);
  const after=await page.evaluate(ids=>Object.fromEntries(ids.map(id=>[id,document.getElementById(id).getBoundingClientRect().toJSON()])),ids);
  for(const id of ids)for(const key of ['x','y','width','height'])assert.ok(Math.abs(before[id][key]-after[id][key])<1.1,id+' '+key+' moved: '+before[id][key]+' → '+after[id][key]);
  await fits(page);await page.screenshot({path:out+(path==='/'?'/home-desktop.jpg':'/library-desktop.jpg'),fullPage:true,type:'jpeg',quality:80});await page.close();
 });
 page=await ctx.newPage();await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
 await check('hover keeps the real tool preview visible while nearby cards keep rotating',async()=>{
  const art=id=>page.locator('#ncn-tool-grid [data-ncn-tool="'+id+'"] .ncn-tool-art');
  const current=art('audio'),neighbor=art('cash');
  await page.locator('#ncn-tool-grid [data-ncn-tool=ghep-khoi]').waitFor();
  assert.deepEqual(await homeArt(page),expectedHomeArt);
  assert.match(await art('cash-fund').evaluate(el=>getComputedStyle(el,'::before').backgroundImage),/home-cash-fund-/);
  await current.scrollIntoViewIfNeeded();
  await page.mouse.move(0,0);
  await page.locator('#ncn-home[data-preview-ready] #ncn-tool-grid [data-ncn-tool=cash][data-card-visible]').waitFor();
  const stableBox=await neighbor.boundingBox();
  const samples=async(id,opacity)=>page.waitForFunction(({id,opacity})=>{
   const el=document.querySelector('#ncn-tool-grid [data-ncn-tool="'+id+'"] .ncn-tool-art');
   const sample=getComputedStyle(el,'::after');
   return sample.opacity===opacity&&(opacity==='0'||sample.backgroundImage.includes('home-tool-previews'));
  },{id,opacity},{timeout:7000});
  await samples('cash','0');
  await current.hover();
  await samples('audio','1');
  assert.equal(await current.evaluate(el=>getComputedStyle(el,'::after').transitionDuration),'0.4s');
  await samples('cash','1');
  assert.equal(await neighbor.evaluate(el=>getComputedStyle(el,'::after').transitionDuration),'1s');
  await samples('cash','0');
  assert.equal(await current.evaluate(el=>getComputedStyle(el,'::after').opacity),'1');
  assert.equal(await neighbor.evaluate(el=>getComputedStyle(el,'::after').opacity),'0');
  assert.deepEqual(await neighbor.boundingBox(),stableBox);
  await page.mouse.move(0,0);
  await samples('audio','0');
  assert.deepEqual(await current.evaluate(el=>{
    const preview=getComputedStyle(el,'::after');
    return {cover:getComputedStyle(el,'::before').opacity,property:preview.transitionProperty,duration:preview.transitionDuration};
  }),{cover:'1',property:'opacity',duration:'0.5s'});
  await page.emulateMedia({reducedMotion:'reduce'});
  await current.hover();
  assert.equal(await current.evaluate(el=>getComputedStyle(el,'::after').transitionDuration),'0s');
  assert.equal(await current.evaluate(el=>getComputedStyle(el,'::after').opacity),'1');
  await page.mouse.move(0,0);
  await page.emulateMedia({reducedMotion:'no-preference'});
 });
 await check('heading sizes and inline search icon, input and card edges align at every breakpoint',async()=>{
  for(const width of [1920,1280,820,640,390,320]){
   await page.setViewportSize({width,height:900});await paint(page);await fits(page);
   const value=await page.evaluate(()=>{const field=document.querySelector('.ncn-inline-search'),input=field.querySelector('input'),icon=field.querySelector('svg'),heading=document.querySelector('#ncn-tools .ncn-section-heading'),grid=document.getElementById('ncn-tool-grid');return {field:field.getBoundingClientRect().toJSON(),input:input.getBoundingClientRect().toJSON(),icon:icon.getBoundingClientRect().toJSON(),heading:heading.getBoundingClientRect().toJSON(),grid:grid.getBoundingClientRect().toJSON(),h1:getComputedStyle(document.getElementById('ncn-latest-title')).fontSize,h2:getComputedStyle(heading.querySelector('h2')).fontSize};});
   assert.equal(value.h1,value.h2,width+' headings');assert.ok(value.field.height>=44&&value.field.height<=48,width+' search height');assert.ok(Math.abs((value.icon.y+value.icon.height/2)-(value.input.y+value.input.height/2))<1,width+' centered icon');assert.ok(Math.abs(value.field.right-value.grid.right)<1,width+' search right edge');
   if(width<=640)assert.ok(Math.abs(value.field.width-value.grid.width)<1,width+' mobile search width');
  }
  await page.evaluate(()=>document.documentElement.dataset.ncnTheme='dark');await page.screenshot({path:out+'/home-phone-dark.jpg',type:'jpeg',quality:85});
 });
 await page.goto(origin+'/tin-tuc-cong-nghe/',{waitUntil:'domcontentloaded'});
 await check('GenK entries participate in library source filters, searching and persistent query URLs',async()=>{
  await page.selectOption('#ncn-library-source','genk');assert.match(await page.locator('#ncn-library-count').innerText(),/^40 nội dung/);assert.equal(await page.locator('#ncn-library-results a[data-ncn-source=genk]').count(),15);
  await page.locator('#ncn-library-next').click();assert.ok(page.url().includes('page=2'));await page.reload({waitUntil:'domcontentloaded'});assert.match(await page.locator('#ncn-library-page').innerText(),/Trang 2/);
  const title=news[0].title;await page.locator('#ncn-library-query').fill(title);assert.equal(await page.locator('#ncn-library-results a').count(),1);assert.equal(await page.locator('#ncn-library-results a').getAttribute('href'),'/tin-tuc-cong-nghe/?bai='+news[0].id);assert.equal(await page.locator('#ncn-library-results a').getAttribute('target'),null);
 });
 await page.setViewportSize({width:1280,height:900});await page.goto(origin+'/tin-tuc-cong-nghe/',{waitUntil:'domcontentloaded'});
 await check('library hover eases in and out instead of jumping and respects reduced motion',async()=>{
  const card=page.locator('#ncn-library-results a').first();await card.scrollIntoViewIfNeeded();await page.mouse.move(0,0);await paint(page);const normal=await card.evaluate(el=>el.getBoundingClientRect().top);
  // Freeze the actual CSS transition when it starts, then sample its own
  // timeline. Runner scheduling can otherwise consume the entire 220ms before
  // a nominal 70ms sleep is inspected, falsely reporting a smooth hover as a jump.
  await card.evaluate(el=>el.addEventListener('transitionrun',e=>{if(e.propertyName==='transform')for(const a of el.getAnimations())if(a.transitionProperty==='transform')a.pause();}));
  const sample=async ms=>{await card.evaluate((el,ms)=>{const a=el.getAnimations().find(a=>a.transitionProperty==='transform');if(!a)throw Error('Missing actual transform transition');a.currentTime=ms;},ms);await paint(page);return card.evaluate(el=>el.getBoundingClientRect().top);};
  const finish=async()=>{await card.evaluate(el=>{for(const a of el.getAnimations())if(a.transitionProperty==='transform')a.finish();});await paint(page);};
  await card.hover();await paint(page);const middle=await sample(70),end=await sample(220);assert.ok(middle<normal&&middle>end+.05);assert.ok(normal-end>2.5&&normal-end<3.5);await finish();
  await page.mouse.move(0,0);await paint(page);const leaving=await sample(70);assert.ok(leaving>end&&leaving<normal);await finish();
  await page.emulateMedia({reducedMotion:'reduce'});await card.hover();await paint(page);assert.equal(await card.evaluate(el=>getComputedStyle(el).transform),'none');await page.emulateMedia({reducedMotion:'no-preference'});
 });
 await page.close();
 async function htmlFiles(dir){const result=[];for(const item of await readdir(dir,{withFileTypes:true})){const path=dir+'/'+item.name;if(item.isDirectory())result.push(...await htmlFiles(path));else if(item.name.endsWith('.html'))result.push(path);}return result;}
 const files=(await htmlFiles('public')).sort();
 for(const [i,file] of [...files.entries()].filter(([i])=>i>=Number(process.env.NCN_LAYOUT_START||0)))await check('shared layout '+(i+1)+'/'+files.length+': '+file.slice(7),async()=>{
  const path=file==='public/tin-tuc-cong-nghe/index.html'?'/tin-tuc-cong-nghe/':'/'+file.slice(7);
  page=await ctx.newPage();const runtimeErrors=[];page.on('pageerror',error=>runtimeErrors.push(error.message));const response=await page.goto(origin+path,{waitUntil:'domcontentloaded'});const initial=await response.text();assert.ok(initial.includes('window.NCN_NOTICE_SNAPSHOT'),file+' server notice snapshot');assert.ok(initial.includes(built?'/assets/ncn-built/styles/':'site.css?v=20261025-sync-1')||file.includes('flappy-bird'),file+' final stylesheet');await page.waitForFunction(()=>window.NCNAccount?.state.ready);await paint(page);
  for(const width of [1280,390]){await page.setViewportSize({width,height:844});await paint(page);await fits(page);
   if(width===1280&&await page.evaluate(()=>document.body.classList.contains('ncn-scroll-ready')&&
    !document.querySelector('dialog[open]')&&document.documentElement.scrollHeight-innerHeight>80&&
    [document.documentElement,document.body].every(el=>!['hidden','clip'].includes(getComputedStyle(el).overflowY)))){
    await page.evaluate(()=>scrollTo(0,0));
    await paint(page);
    await page.mouse.move(4,600);
    await page.mouse.wheel(0,140);
    await page.waitForFunction(()=>scrollY>20&&!document.body.classList.contains('ncn-chrome-hidden'),null,{timeout:4000});
    await page.mouse.wheel(0,-200);
    await page.waitForFunction(()=>scrollY<=8&&!document.body.classList.contains('ncn-chrome-hidden'),null,{timeout:4000});
   }
   const controls=await page.locator('input,select,textarea,button,a,summary,label').evaluateAll(els=>{
    const visible=els.filter(el=>el.getClientRects().length);
    const read=el=>{const s=getComputedStyle(el);return {id:el.id||el.className,tag:el.tagName,radius:parseFloat(s.borderTopLeftRadius),border:parseFloat(s.borderTopWidth),shadow:s.boxShadow};};
    const shaded=visible.filter(el=>getComputedStyle(el).boxShadow.includes('24, 44, 64')).map(read);
    const unshaded=visible.filter(el=>{
     const s=getComputedStyle(el),rgb=s.backgroundColor.match(/[\d.]+/g)?.map(Number);
     return ['BUTTON','A','SUMMARY'].includes(el.tagName)&&parseFloat(s.borderTopWidth)>0&&parseFloat(s.borderTopLeftRadius)>=6&&s.backgroundImage==='none'&&rgb?.length===4&&rgb[3]>0&&rgb[3]<.98&&Math.min(...rgb.slice(0,3))>140&&!s.boxShadow.includes('24, 44, 64')&&!s.boxShadow.includes('40, 80, 109')&&!el.closest('[aria-pressed=true],[aria-selected=true],[aria-current=page],.selected,.active,.is-active,#printMe,.fifo-sheet,.pk-board,.rl-stage,.ff-stage,.pk-play-area,.pk-overlay,.bb-field,.bb-overlay,#gameShell,.xh-hold,.bn-board');
    }).map(el=>({...read(el),html:el.outerHTML.slice(0,240),parent:el.parentElement?.className}));
    return {shaded,unshaded};
   });
   for(const control of controls.shaded)assert.ok(control.radius>=6&&(control.border>0||control.shadow.includes('0px 0px 0px 1px inset')),file+' shaded edge must follow a rounded border or an inset rim: '+JSON.stringify(control));
   assert.deepEqual(controls.unshaded,[],file+' rounded glass actions must share the approved directional edge');
   controlAudit.push({path:file.slice(7),width,...controls});
   const input=page.locator('#ncn-global-query');if(await input.count()){await page.evaluate(()=>document.getElementById('ncn-search-dialog').showModal());await paint(page);const geo=await page.evaluate(()=>{const box=document.getElementById('ncn-search-dialog').getBoundingClientRect(),input=document.getElementById('ncn-global-query').getBoundingClientRect(),icon=document.querySelector('.ncn-search-dialog-head svg').getBoundingClientRect();return {left:box.left,right:box.right,w:innerWidth,delta:Math.abs(input.top+input.height/2-icon.top-icon.height/2)};});assert.ok(geo.left>=0&&geo.right<=geo.w&&geo.delta<2,JSON.stringify(geo));await page.evaluate(()=>document.getElementById('ncn-search-dialog').close());}
  }if(built)assert.deepEqual(runtimeErrors,[],file+' runtime errors');await page.close();
 });
}finally{blocked=false;pending.splice(0).forEach(resolve=>resolve());await writeFile(out+'/results.json',JSON.stringify(results,null,2));await writeFile(out+'/control-audit.json',JSON.stringify(controlAudit,null,2));await ctx.close();await browser.close();}
