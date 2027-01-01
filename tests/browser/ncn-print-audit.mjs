import {chromium,webkit} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
import * as Tet from '../../public/assets/ncn-tet/core.js';

const engine=process.env.NCN_PRINT_BROWSER||'chromium',root=resolve('dist'),documents=new Map();
const fontCSS=await readFile('public/assets/ncn-tet/fonts.css','utf8');
for(const model of Tet.models)for(const variant of model.variants)for(const mode of ['color','bw']){
 const layout=Tet.layoutFor(model.id,variant.id),row=Tet.defaultRow(layout);
 if(layout.use==='rows')row.values=['QUẠT LỬNG ASIA','12.990.000','9.990.000','TRẢ CHẬM 0%'];
 documents.set('/audit/'+variant.id+'-'+mode+'.html',{html:Tet.renderDocument(layout,[row],{fontCSS,settings:{mode}}),layout});
}
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1');
  if(documents.has(url.pathname)){res.writeHead(200,{'Content-Type':mime['.html']});res.end(documents.get(url.pathname).html);return;}
  if(url.pathname.startsWith('/.netlify/')){res.writeHead(200,{'Content-Type':mime['.json']});res.end(JSON.stringify({items:[],total:0,online:0,user:null,profile:null}));return;}
  let file=resolve(root,'.'+decodeURIComponent(url.pathname));assert.ok(file.startsWith(root+sep));
  if((await stat(file)).isDirectory())file+='/index.html';
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const base='http://127.0.0.1:'+server.address().port,browser=await({chromium,webkit}[engine].launch());
const out=resolve('artifacts/print-audit-'+engine);await mkdir(out,{recursive:true});
try{
 const gallery=await browser.newPage({viewport:{width:1280,height:900}});
 await gallery.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
 for(const [url,{layout}]of documents){
  await gallery.goto(base+url);await gallery.evaluate(()=>document.fonts.ready);
  const boxes=await gallery.locator('.ncn-sheet').evaluateAll(sheets=>sheets.map(sheet=>{
   const rect=sheet.getBoundingClientRect();return {w:rect.width,h:rect.height,inside:[...sheet.querySelectorAll('.tet-cell')].every(cell=>{const b=cell.getBoundingClientRect();return b.left>=rect.left-.1&&b.top>=rect.top-.1&&b.right<=rect.right+.1&&b.bottom<=rect.bottom+.1;})};
  }));
  const size=Tet.paperSize(layout);assert(boxes.every(b=>b.inside&&Math.abs(b.w-size.w*96/25.4)<.1&&Math.abs(b.h-size.h*96/25.4)<.1),url);
 }
 await gallery.close();console.log('PASS all 51 Tet sizes in color and black/white on physical A4 sheets');
 for(const width of [1280,390]){
  const context=await browser.newContext({viewport:{width,height:900},hasTouch:width<960,isMobile:width<960,acceptDownloads:true,reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  const pane=async name=>{if(width<960)await page.getByRole('button',{name,exact:true}).click();};
  const settings=async()=>{
   await pane('Nhập nội dung');const details=page.locator('details.ncn-print-settings');
   if(!await details.evaluate(el=>el.open))await details.locator('summary').first().click();
  };
  const downloadHTML=async()=>{
   await pane('Nhập nội dung');
   const pending=page.waitForEvent('download',{timeout:15000});await page.locator('#st-download').click();
   return readFile(await(await pending).path(),'utf8');
  };
  const fit=async()=>{
   await pane('Bản in');await page.getByRole('button',{name:'Xem vừa trang',exact:true}).click();
   await page.waitForFunction(()=>{const stage=document.querySelector('#st-preview-stage');return stage.scrollWidth<=stage.clientWidth+1;});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.getByRole('button',{name:'Phóng to',exact:true}).click();
   await page.waitForFunction(()=>{const stage=document.querySelector('#st-preview-stage');return stage.scrollWidth>stage.clientWidth;});
   await page.getByRole('button',{name:'Xem vừa trang',exact:true}).click();
  };
  await page.goto(base+'/popup-a7/?mau=quat-gio');await page.locator('[data-ready=true]').waitFor();
  let frame=page.frameLocator('#st-preview');
  for(const [name,value]of [['Tên sản phẩm','QUẠT LỬNG ASIA'],['Model','VY628890'],['Giá gốc','900.000'],['Giá bán','490.000']])await frame.getByRole('textbox',{name,exact:true}).fill(value);
  await page.locator('#st-model-title').click();
  assert.equal(await frame.locator('.fan-label').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
  assert.equal(await frame.locator('.fan-price-leading').textContent(),'490');
  const fanHTML=await downloadHTML();assert.match(fanHTML,/@page\{size:A4 landscape/);assert.match(fanHTML,/>490<\/span>/);assert.doesNotMatch(fanHTML,/background:#fff000/);
  await fit();await page.screenshot({path:out+'/fan-'+width+'.png'});

  await page.goto(base+'/tet/?mau=gp_a7');await page.locator('[data-ready=true]').waitFor();await settings();
  await page.getByText('Ngày áp dụng, chương trình & tùy chọn',{exact:true}).click();
  await page.getByLabel('Hiện mức giảm tự tính từ giá gốc và giá còn',{exact:true}).check();await pane('Bản in');
  frame=page.frameLocator('#st-preview');
  for(const [name,value]of [['Tên sản phẩm','TIVI THỬ NGHIỆM'],['Giá gốc','12.990.000'],['Giá còn','9.990.000']])await frame.getByRole('textbox',{name,exact:true}).first().fill(value);
  assert.match(await frame.locator('[data-tet-savings]').first().textContent(),/3\.000\.000/);
  await frame.getByRole('textbox',{name:'Giá còn',exact:true}).first().fill('8.990.000');
  assert.match(await frame.locator('[data-tet-savings]').first().textContent(),/4\.000\.000/);
  const tetHTML=await downloadHTML();assert.match(tetHTML,/>4\.000\.000</);assert.equal((tetHTML.match(/data:font\/woff2/g)||[]).length,10);
  assert.doesNotMatch(tetHTML,/data-ncn-copy=|<script\b/);
  await page.reload();await page.locator('[data-ready=true]').waitFor();frame=page.frameLocator('#st-preview');
  assert.equal(await frame.getByRole('textbox',{name:'Giá còn',exact:true}).first().inputValue(),'8.990.000');
  await fit();await page.screenshot({path:out+'/tet-'+width+'.png'});

  await page.goto(base+'/tet/?mau=c_dai');await page.locator('[data-ready=true]').waitFor();frame=page.frameLocator('#st-preview');
  await frame.getByRole('textbox',{name:'Giá còn',exact:true}).first().fill('12990000');await page.locator('#st-model-title').click();
  assert.equal(await frame.locator('[data-tet-field="2"] .tet-formatted-price').first().textContent(),'12.990');
  assert.equal(await frame.getByRole('textbox',{name:'Giá còn',exact:true}).first().inputValue(),'12990000');
  const stripHTML=await downloadHTML();assert.match(stripHTML,/>12\.990<\/span>/);assert.match(stripHTML,/>K<\/span>/);
  assert.deepEqual(errors,[]);await context.close();console.log('PASS fan white board, native mobile download, zoom, Tet live savings, drafts and K-format at '+width+'px');
 }
}finally{await browser.close();await new Promise(done=>server.close(done));}
