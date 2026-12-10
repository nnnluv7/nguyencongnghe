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
  for(const model of [
    {slug:'sam-tet-som',tag:'tet',count:6,columns:2,cellWidth:105,cellHeight:99,heading:47,qr:20,left:3,price:'0.000.000'},
    {slug:'sam-tet-som-a5',tag:'tet-a5',count:2,columns:1,cellWidth:210,cellHeight:148.5,heading:94,qr:30,left:6,price:'00.000.000'}
  ])for(const width of [1280,390]){
    const {count,tag}=model;
    const context=await browser.newContext({viewport:{width,height:1000},acceptDownloads:true,reducedMotion:'reduce'});
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
    await page.goto(base+'/popup-a7/?mau='+model.slug);
    await page.locator('#ncn-popup-app[data-ready=true]').waitFor();
    const frame=page.frameLocator('#st-preview');
    await frame.locator('.ncn-tet-label').first().waitFor();
    assert.equal(await frame.locator('.ncn-tet-label').count(),count);
    assert.equal(await frame.locator('.tet-price').first().inputValue(),model.price);
    assert.equal(await frame.locator('.tet-qr-svg').count(),0);
    assert.equal(await frame.locator('.tet-qr-number').first().getAttribute('inputmode'),'numeric');
    assert.equal(await page.locator('#st-paper').inputValue(),'A4');
    assert.equal(await page.locator('#st-paper').isDisabled(),true);
    assert.ok((await page.locator('#st-summary').innerText()).includes(`${count} popup · 1 tờ A4`));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);

    const samples=['TIVI SAMSUNG 55 INCH','MÁY GIẶT TOSHIBA','TỦ LẠNH PANASONIC','MÁY LẠNH DAIKIN','NỒI CƠM ĐIỆN','MÁY LỌC NƯỚC'].slice(0,count);
    for(let i=0;i<count;i++){
      await frame.locator(`[data-ncn-copy="${i}"][data-field="0"]`).fill(samples[i]);
      await frame.locator(`[data-ncn-copy="${i}"][data-field="1"]`).fill(i===0?'99.990.000đ':`${i+1}.990.000đ`);
    }
    const qrInput=frame.locator('[data-ncn-copy="0"][data-field="2"]');
    await qrInput.fill('000123456789');
    assert.equal(await frame.locator('.tet-qr-svg').count(),1);
    await qrInput.fill('000222333444');
    assert.equal(await frame.locator('.tet-qr-svg').first().getAttribute('aria-label'),'Mã QR 000222333444');
    await qrInput.fill('');
    assert.equal(await frame.locator('.tet-qr-svg').count(),0);
    await qrInput.fill('12a34');
    assert.equal(await frame.locator('.tet-qr-svg').count(),0);
    assert.equal(await qrInput.getAttribute('aria-invalid'),'true');
    const codes=['000123456789','024540000002','079020000003','000000004','001234567890123456789012345678901234567890123456','0357545757'].slice(0,count);
    for(let i=0;i<count;i++)await frame.locator(`[data-ncn-copy="${i}"][data-field="2"]`).fill(codes[i]);
    for(let i=0;i<count;i++)assert.equal(await frame.locator('.ncn-tet-label').nth(i).locator('.tet-qr-svg').getAttribute('aria-label'),'Mã QR '+codes[i]);
    await frame.locator(`[data-ncn-copy="${count-1}"][data-field="2"]`).press('Tab');
    if(width<960)await page.getByRole('button',{name:'Nhập nội dung',exact:true}).click();
    let download;
    try{[download]=await Promise.all([page.waitForEvent('download',{timeout:10000}),page.locator('#st-download').click()]);}
    catch(error){
      console.error(JSON.stringify({errors,status:await page.locator('[role=status]').allTextContents(),body:(await page.locator('body').innerText()).slice(-2500)}));
      throw error;
    }
    const html=await readFile(await download.path(),'utf8');
    assert.equal((html.match(/<article class="ncn-tet-label">/g)||[]).length,count);
    assert.ok(html.includes('value="99.990.000đ"'));
    assert.equal((html.match(/class="tet-qr-svg"/g)||[]).length,count);
    for(const code of codes)assert.ok(html.includes(`aria-label="Mã QR ${code}"`));
    for(const name of samples)assert.ok(html.includes(`value="${name}"`));
    assert.doesNotMatch(html,/data-ncn-copy=|<script\b/);
    assert.doesNotMatch(html,/url\(['"]?\/assets/);
    await writeFile(out+`/${tag}-${width}.html`,html);
    documents.set(`/__${tag}-${width}.html`,html);

    const print=await context.newPage();
    await print.goto(base+`/__${tag}-${width}.html`);
    await print.evaluate(()=>document.fonts.ready);
    const geometry=await print.evaluate(()=>{
      const sheet=document.querySelector('.ncn-sheet').getBoundingClientRect();
      const cells=[...document.querySelectorAll('.ncn-tet-label')].map(el=>{const r=el.getBoundingClientRect();return {x:r.x-sheet.x,y:r.y-sheet.y,width:r.width,height:r.height};});
      const fits=[...document.querySelectorAll('.tet-price')].map(input=>{const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),style=getComputedStyle(input);ctx.font=style.font;return {value:input.value,width:ctx.measureText(input.value).width,available:input.clientWidth};});
      const headings=[...document.querySelectorAll('.tet-heading strong')].map(el=>({fontSize:getComputedStyle(el).fontSize,width:el.getBoundingClientRect().width,available:el.parentElement.clientWidth,decorations:[...el.parentElement.querySelectorAll('svg')].reduce((sum,svg)=>sum+svg.getBoundingClientRect().width,0)+parseFloat(getComputedStyle(el.parentElement).gap)*2}));
      const qr=[...document.querySelectorAll('.tet-qr-svg')].map(el=>{const r=el.getBoundingClientRect(),cell=el.closest('article').getBoundingClientRect(),price=el.closest('article').querySelector('.tet-price').getBoundingClientRect();return {x:r.left-cell.left,y:r.top-cell.top,width:r.width,height:r.height,belowPrice:r.top>=price.bottom};});
      return {width:sheet.width,height:sheet.height,cells,fits,prices:[...document.querySelectorAll('.tet-price')].map(input=>({fontSize:getComputedStyle(input).fontSize,weight:getComputedStyle(input).fontWeight})),headings,qr,nameAlign:[...document.querySelectorAll('.tet-product')].map(el=>getComputedStyle(el).textAlign),visibleCuts:[...document.querySelectorAll('.tet-cut-guides')].filter(el=>getComputedStyle(el).display!=='none').length};
    });
    const pxPerMM=96/25.4;
    for(const [i,cell] of geometry.cells.entries()){
      assert.ok(Math.abs(cell.width/pxPerMM-model.cellWidth)<.03);
      assert.ok(Math.abs(cell.height/pxPerMM-model.cellHeight)<.03);
      assert.ok(Math.abs(cell.x/pxPerMM-(i%model.columns)*model.cellWidth)<.03);
      assert.ok(Math.abs(cell.y/pxPerMM-Math.floor(i/model.columns)*model.cellHeight)<.03);
    }
    assert(geometry.fits.every(item=>item.width<=item.available),JSON.stringify(geometry.fits));
    assert(geometry.headings.every(heading=>parseFloat(heading.fontSize)===model.heading&&heading.width+heading.decorations<=heading.available));
    assert(geometry.prices.every((price,i)=>parseFloat(price.fontSize)>parseFloat(geometry.headings[i].fontSize)*1.8&&Number(price.weight)>=800));
    assert(geometry.qr.every(code=>Math.abs(code.x/pxPerMM-model.left)<.03&&Math.abs(code.width/pxPerMM-model.qr)<.03&&code.belowPrice));
    assert(geometry.nameAlign.every(value=>value==='right'));
    assert.equal(geometry.visibleCuts,1);
    await print.screenshot({path:out+`/${tag}-${width}.png`,fullPage:true});
    for(let i=0;i<count;i++)await print.locator('.tet-qr-svg').nth(i).screenshot({path:out+`/${tag}-qr-${width}-${i}.png`,scale:'css'});
    if(width===1280)await print.pdf({path:out+`/${tag}-a4.pdf`,preferCSSPageSize:true,printBackground:false});
    await page.screenshot({path:out+`/${tag}-editor-${width}.png`,fullPage:true});
    await writeFile(out+`/${tag}-geometry-${width}.json`,JSON.stringify(geometry,null,2));
    assert.deepEqual(errors,[]);
    await context.close();
  }
  console.log('PASS: both Tet templates on desktop/mobile; six 105 × 99 mm cells or two 210 × 148.5 mm halves; independent QR, names and prices; passive offline exports, bold unclipped prices and equal cut guides.');
}finally{await browser.close();await new Promise(done=>server.close(done));}
