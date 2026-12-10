import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';

// Local, synthetic inputs only. Export a PDF without opening a printer dialog.
const root=resolve('dist'),out=resolve('artifacts/tet-popup');
const documents=new Map();
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1');
    if(documents.has(url.pathname)){res.writeHead(200,{'Content-Type':mime['.html']});res.end(documents.get(url.pathname));return;}
    if(url.pathname.startsWith('/.netlify/')){res.writeHead(200,{'Content-Type':mime['.json']});res.end(JSON.stringify({items:[],total:0,online:0,user:null,profile:null}));return;}
    let file=resolve(root,'.'+decodeURIComponent(url.pathname));
    assert.ok(file.startsWith(root+sep));
    if((await stat(file)).isDirectory())file+='/index.html';
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(await readFile(file));
  }catch{res.writeHead(404);res.end('Not found');}
});
await mkdir(out,{recursive:true});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch(process.env.NCN_CHROMIUM_PATH?{executablePath:process.env.NCN_CHROMIUM_PATH}:{});
try{
  for(const width of [1280,390]){
    const context=await browser.newContext({viewport:{width,height:1000},acceptDownloads:true,reducedMotion:'reduce'});
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
    await page.goto(base+'/popup-a7/?mau=sam-tet-som');
    await page.locator('#ncn-popup-app[data-ready=true]').waitFor();
    const frame=page.frameLocator('#st-preview');
    await frame.locator('.ncn-tet-label').first().waitFor();
    assert.equal(await frame.locator('.ncn-tet-label').count(),6);
    assert.equal(await page.locator('#st-paper').inputValue(),'A4');
    assert.equal(await page.locator('#st-paper').isDisabled(),true);
    assert.ok((await page.locator('#st-summary').innerText()).includes('6 popup · 1 tờ A4'));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);

    const samples=['TIVI SAMSUNG 55 INCH','MÁY GIẶT TOSHIBA','TỦ LẠNH PANASONIC','MÁY LẠNH DAIKIN','NỒI CƠM ĐIỆN','MÁY LỌC NƯỚC'];
    for(let i=0;i<6;i++){
      await frame.locator(`[data-ncn-copy="${i}"][data-field="0"]`).fill(samples[i]);
      await frame.locator(`[data-ncn-copy="${i}"][data-field="1"]`).fill(i===0?'99.990.000đ':`${i+1}.990.000đ`);
    }
    await frame.locator('[data-ncn-copy="5"][data-field="1"]').press('Tab');
    if(width<960)await page.getByRole('button',{name:'Nhập nội dung',exact:true}).click();
    let download;
    try{[download]=await Promise.all([page.waitForEvent('download',{timeout:10000}),page.locator('#st-download').click()]);}
    catch(error){
      console.error(JSON.stringify({errors,status:await page.locator('[role=status]').allTextContents(),body:(await page.locator('body').innerText()).slice(-2500)}));
      throw error;
    }
    const html=await readFile(await download.path(),'utf8');
    assert.equal((html.match(/<article class="ncn-tet-label">/g)||[]).length,6);
    assert.ok(html.includes('value="99.990.000đ"'));
    for(const name of samples)assert.ok(html.includes(`value="${name}"`));
    assert.doesNotMatch(html,/data-ncn-copy=|<script\b/);
    assert.doesNotMatch(html,/url\(['"]?\/assets/);
    await writeFile(out+`/tet-${width}.html`,html);
    documents.set(`/__tet-${width}.html`,html);

    const print=await context.newPage();
    await print.goto(base+`/__tet-${width}.html`);
    await print.evaluate(()=>document.fonts.ready);
    const geometry=await print.evaluate(()=>{
      const sheet=document.querySelector('.ncn-sheet').getBoundingClientRect();
      const cells=[...document.querySelectorAll('.ncn-tet-label')].map(el=>{const r=el.getBoundingClientRect();return {x:r.x-sheet.x,y:r.y-sheet.y,width:r.width,height:r.height};});
      const fits=[...document.querySelectorAll('.tet-price')].map(input=>{const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),style=getComputedStyle(input);ctx.font=style.font;return {value:input.value,width:ctx.measureText(input.value).width,available:input.clientWidth};});
      return {width:sheet.width,height:sheet.height,cells,fits,prices:[...document.querySelectorAll('.tet-price')].map(input=>getComputedStyle(input).fontSize),headings:[...document.querySelectorAll('.tet-heading strong')].map(el=>getComputedStyle(el).fontSize),nameAlign:[...document.querySelectorAll('.tet-product')].map(el=>getComputedStyle(el).textAlign),visibleCuts:[...document.querySelectorAll('.tet-cut-guides')].filter(el=>getComputedStyle(el).display!=='none').length};
    });
    const pxPerMM=96/25.4;
    for(const [i,cell] of geometry.cells.entries()){
      assert.ok(Math.abs(cell.width/pxPerMM-105)<.03);
      assert.ok(Math.abs(cell.height/pxPerMM-99)<.03);
      assert.ok(Math.abs(cell.x/pxPerMM-(i%2)*105)<.03);
      assert.ok(Math.abs(cell.y/pxPerMM-Math.floor(i/2)*99)<.03);
    }
    assert(geometry.fits.every(item=>item.width<=item.available),JSON.stringify(geometry.fits));
    assert(geometry.prices.every((price,i)=>parseFloat(price)>parseFloat(geometry.headings[i])*2));
    assert(geometry.nameAlign.every(value=>value==='right'));
    assert.equal(geometry.visibleCuts,1);
    await print.screenshot({path:out+`/tet-${width}.png`,fullPage:true});
    if(width===1280)await print.pdf({path:out+'/tet-a4-six.pdf',preferCSSPageSize:true,printBackground:false});
    await page.screenshot({path:out+`/editor-${width}.png`,fullPage:true});
    await writeFile(out+`/geometry-${width}.json`,JSON.stringify(geometry,null,2));
    assert.deepEqual(errors,[]);
    await context.close();
  }
  console.log('PASS: compiled desktop/mobile editor, six independent names and prices, exact 105 × 99 mm cells, complete passive offline export, unclipped prices, right-aligned names and cut lines.');
}finally{await browser.close();await new Promise(done=>server.close(done));}
