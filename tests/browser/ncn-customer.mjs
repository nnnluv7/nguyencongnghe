import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {randomUUID,randomBytes} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {createCustomerHandler} from '../../netlify/lib/ncn-customer-api.mjs';
import {imageHash} from '../../netlify/lib/ncn-customer-originals.mjs';
import {memoryStories} from '../fixtures/ncn-stories.mjs';

// The complete UI talks to the real handler and an isolated in-memory store.
// All uploaded images are generated fixtures; production is never contacted.
const root=resolve('dist'),out=resolve('artifacts/customer');await mkdir(out,{recursive:true});
const manifest=JSON.parse(await readFile('netlify/lib/ncn-shell/assets.generated.json','utf8'));
const entry=manifest.modules['/assets/ncn-customer/app.js'];assert.ok(entry);
const store=memoryStories();let uploadPartRequests=0;
const handler=createCustomerHandler({production:()=>true,store:()=>store,verify:async request=>/(?:^|;\s*)qa_admin=1(?:;|$)/.test(request.headers.get('cookie')||'')?{id:'fixture-admin',admin:true}:null});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.ttf':'font/ttf','.woff2':'font/woff2','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname==='/.netlify/functions/ncn-customer'){
   if(url.searchParams.get('route')==='upload-part')uploadPartRequests++;
   const chunks=[];for await(const chunk of req)chunks.push(chunk);
   const response=await handler(new Request(base+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})}));
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
  }
  if(url.pathname.startsWith('/.netlify/')){res.writeHead(200,{'Content-Type':mime['.json']});res.end(JSON.stringify({user:null,allowed:false,items:[],notices:[],total:0,online:0,profile:null}));return;}
  let path=resolve(root,'.'+decodeURIComponent(url.pathname));assert.ok(path===root||path.startsWith(root+sep));
  if((await stat(path)).isDirectory())path+='/index.html';
  let bytes=await readFile(path);
  if(url.pathname.startsWith('/phuc-vu/hdsd')){
   const setup='<script>window.NCN_CUSTOMER_TEST=true;</script>';
   const mount=`<script type="module">import {mountManuals} from '${entry}';window.customerQA=mountManuals({identity:{ensureSession:async()=>null,onAuthChange:fn=>{window.customerAuthChange=fn;return ()=>{};}}});</script>`;
   bytes=Buffer.from(bytes.toString().replace('</head>',setup+'</head>').replace('</body>',mount+'</body>'));
  }
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'});res.end(bytes);
 }catch(error){res.writeHead(404);res.end('Not found');}
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const base='http://127.0.0.1:'+server.address().port;
const fixtureFiles=[];
for(const [index,color]of ['#d7ebfb','#c1e8db'].entries()){
 const image=await sharp({create:{width:index?500:2800,height:index?700:4200,channels:3,background:color}}).png().withMetadata().toBuffer();
 const path=resolve(out,'Trang-'+(index+1)+'.png');await writeFile(path,image);fixtureFiles.push(path);
}
const largeOriginal=await sharp(randomBytes(1700*1400*3),{raw:{width:1700,height:1400,channels:3}}).png().withMetadata().toBuffer(),largeFile=resolve(out,'Ảnh gốc lớn.PNG');await writeFile(largeFile,largeOriginal);assert.ok(largeOriginal.length>6*1024*1024);
const originalHashes=await Promise.all(fixtureFiles.map(async path=>imageHash(await readFile(path))));
async function seed(route,data){
 const response=await handler(new Request(base+'/.netlify/functions/ncn-customer?route='+route,{method:'POST',headers:{Origin:base,'Content-Type':'application/json',cookie:'qa_admin=1'},body:JSON.stringify(data)}));assert.ok(response.ok,await response.clone().text());return response.json();
}
const {album:seedAlbum}=await seed('save-album',{requestId:randomUUID(),title:'Máy giặt Samsung',description:'Hai trang hướng dẫn thử nghiệm'});
for(const [index,path]of fixtureFiles.entries()){const bytes=await readFile(path);await seed('upload',{albumId:seedAlbum.id,requestId:randomUUID(),filename:'Hướng dẫn '+(index+1)+'.png',image:bytes.toString('base64'),preserveOriginal:true,byteLength:bytes.length,sha256:imageHash(bytes)});}
const browser=await chromium.launch(),errors=[];
async function pageFor(context){const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());return page;}
try{
 for(const width of [1280,390]){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width<600,hasTouch:width<600,acceptDownloads:true}),page=await pageFor(context);
  await page.goto(base+'/');await page.locator('#ncn-tool-grid [data-ncn-pin="customer-service"]').waitFor();
  assert.equal(await page.locator('#ncn-tool-grid [data-ncn-pin="customer-service"]').count(),1);
  await page.goto(base+'/phuc-vu/');await page.getByRole('link',{name:/Hướng dẫn sử dụng/}).click();
  await page.locator('#ncn-manuals-app[data-ready=true]').waitFor();
  assert.equal(await page.locator('#cs-create').isVisible(),false);
  await page.getByRole('searchbox',{name:'Tìm album'}).fill('may giat');assert.equal(await page.locator('#cs-albums .cs-card').count(),1);
  await page.getByRole('searchbox',{name:'Tìm album'}).fill('khong-co');assert.equal(await page.locator('#cs-albums .cs-card').count(),0);
  await page.getByRole('searchbox',{name:'Tìm album'}).fill('');await page.locator('#cs-albums .cs-album-link').click();
  await page.getByRole('heading',{name:seedAlbum.title,exact:true,level:1}).waitFor();assert.equal(await page.locator('#cs-photos .cs-card').count(),2);
  assert.equal(await page.locator('#cs-photos .cs-danger').count(),0);
  await page.locator('.cs-photo-preview').first().click();await page.locator('#cs-viewer[open]').waitFor();
  await page.waitForFunction(()=>{const i=document.getElementById('cs-viewer-image');return i.complete&&i.naturalWidth>0;});
  await page.getByRole('button',{name:'Ảnh tiếp theo',exact:true}).click();assert.equal(await page.locator('#cs-viewer-count').innerText(),'2 / 2');
  await page.getByRole('button',{name:'Phóng to',exact:true}).click();assert.equal(await page.locator('#cs-zoom').getAttribute('aria-pressed'),'true');
  assert.match(await page.locator('#cs-viewer-image').getAttribute('src'),/size=original/);
  const imageDownload=page.waitForEvent('download');await page.locator('#cs-viewer-download').click();const image=await imageDownload;
  assert.equal(image.suggestedFilename(),'Hướng dẫn 2.png');assert.equal((await sharp(await image.path()).metadata()).format,'png');assert.equal(imageHash(await readFile(await image.path())),originalHashes[1]);
  const viewer=await page.locator('#cs-viewer').boundingBox();assert.ok(viewer.x>=0&&viewer.x+viewer.width<=width);
  await page.screenshot({path:out+'/viewer-'+width+'.png'});await page.getByRole('button',{name:'Đóng ảnh'}).click();
  const zipDownload=page.waitForEvent('download');await page.getByRole('button',{name:'Tải album ZIP',exact:true}).click();const archive=await zipDownload;
  assert.equal(archive.suggestedFilename(),'Máy giặt Samsung.zip');
  const zip=JSON.parse(execFileSync('python3',['-c','import sys,zipfile,json,hashlib;z=zipfile.ZipFile(sys.argv[1]);print(json.dumps({"count":len(z.namelist()),"bad":z.testzip(),"hashes":[hashlib.sha256(z.read(n)).hexdigest() for n in z.namelist()]}))',await archive.path()],{encoding:'utf8'}));assert.equal(zip.count,2);assert.equal(zip.bad,null);assert.deepEqual(zip.hashes,originalHashes);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:out+'/guest-'+width+'.png'});await context.close();
 }
 const context=await browser.newContext({viewport:{width:1280,height:900},acceptDownloads:true});await context.addCookies([{name:'qa_admin',value:'1',url:base}]);const admin=await pageFor(context);
 await admin.goto(base+'/phuc-vu/hdsd/');await admin.getByRole('button',{name:'Tạo album',exact:true}).waitFor();await admin.getByRole('button',{name:'Tạo album',exact:true}).click();
 await admin.getByLabel('Tên album',{exact:true}).fill('Album Admin QA');await admin.getByLabel('Mô tả ngắn',{exact:true}).fill('Ảnh thử nghiệm trong bộ nhớ riêng');await admin.getByRole('button',{name:'Lưu album',exact:true}).click();
 await admin.getByRole('heading',{name:'Album Admin QA',exact:true,level:1}).waitFor();
 await admin.locator('#cs-files').setInputFiles(fixtureFiles);await admin.getByText('Đã thêm 2/2 ảnh.',{exact:true}).waitFor();assert.equal(await admin.locator('#cs-photos .cs-card').count(),2);
 const albumId=new URL(admin.url()).searchParams.get('album'),view=await handler(new Request(base+'/.netlify/functions/ncn-customer?route=album&id='+albumId)),before=(await view.json()).photos;
 const chooser=admin.waitForEvent('filechooser');await admin.getByRole('button',{name:'Thay bằng ảnh gốc',exact:true}).first().click();await (await chooser).setFiles(largeFile);
 await admin.getByText('Đã thay bằng file gốc. Vị trí và tên ảnh trong album được giữ nguyên.',{exact:true}).waitFor();assert.equal(await admin.locator('#cs-photos .cs-card').count(),2);assert.ok(uploadPartRequests>=4);
 const replaced=await handler(new Request(base+'/.netlify/functions/ncn-customer?route=album&id='+albumId)),after=(await replaced.json()).photos;assert.equal(after[0].id,before[0].id);assert.equal(after[0].title,before[0].title);assert.equal(after[0].sha256,imageHash(largeOriginal));
 const originalDownload=admin.waitForEvent('download');await admin.locator('#cs-photos .cs-card').first().getByRole('link',{name:'Tải ảnh gốc',exact:true}).click();const source=await originalDownload;assert.equal(source.suggestedFilename(),'Ảnh gốc lớn.PNG');assert.equal(imageHash(await readFile(await source.path())),imageHash(largeOriginal));
 const largeZip=admin.waitForEvent('download');await admin.getByRole('button',{name:'Tải album ZIP',exact:true}).click();const largeArchive=await largeZip;
 const largeHashes=JSON.parse(execFileSync('python3',['-c','import sys,zipfile,json,hashlib;z=zipfile.ZipFile(sys.argv[1]);print(json.dumps([hashlib.sha256(z.read(n)).hexdigest() for n in z.namelist()]))',await largeArchive.path()],{encoding:'utf8'}));assert.deepEqual(largeHashes,[imageHash(largeOriginal),originalHashes[1]]);
 assert.ok(await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await admin.screenshot({path:out+'/admin-originals.png'});
 await admin.getByRole('button',{name:'Sửa album',exact:true}).click();const newTitle='<img src=x onerror=alert(1)> Album đã sửa';await admin.getByLabel('Tên album',{exact:true}).fill(newTitle);await admin.getByRole('button',{name:'Lưu album',exact:true}).click();
 await admin.getByRole('heading',{name:newTitle,exact:true,level:1}).waitFor();assert.equal(await admin.locator('.cs-album-title img').count(),0);
 await admin.locator('#cs-photos').getByRole('button',{name:'Xoá ảnh',exact:true}).first().click();await admin.getByRole('button',{name:'Huỷ',exact:true}).last().click();assert.equal(await admin.locator('#cs-photos .cs-card').count(),2);
 for(let remaining=2;remaining>0;remaining--){await admin.locator('#cs-photos').getByRole('button',{name:'Xoá ảnh',exact:true}).first().click();await admin.getByRole('button',{name:'Xác nhận xoá',exact:true}).click();await admin.waitForFunction(n=>document.querySelectorAll('#cs-photos .cs-card').length===n,remaining-1);}
 await admin.getByRole('button',{name:'Xoá album trống',exact:true}).click();await admin.getByRole('button',{name:'Xác nhận xoá',exact:true}).click();await admin.locator('#cs-listing:not([hidden])').waitFor();assert.equal(await admin.locator('#cs-albums .cs-card').count(),1);
 await context.clearCookies();await admin.evaluate(()=>window.customerAuthChange());await admin.waitForFunction(()=>document.getElementById('cs-create').hidden);
 assert.equal(await admin.locator('#cs-create').isVisible(),false);
 const denied=await admin.request.post(base+'/.netlify/functions/ncn-customer?route=save-album',{headers:{Origin:base},data:{title:'No access',description:'',requestId:randomUUID()}});assert.equal(denied.status(),401);
 await context.close();assert.deepEqual(errors,[]);
 await writeFile(out+'/results.json',JSON.stringify({passed:true,guestWidths:[1280,390],publicImages:true,originalDownloadSHA256:true,originalZIPHashes:true,chunkedSourceOver6MiB:true,replacePreservesPhotoID:true,adminCreateUploadEditDelete:true,logoutHidesManagement:true},null,2));
 console.log('PASS customer service: byte-exact original and ZIP downloads, chunked upload over 6 MiB, replacement without changing photo ID, Admin CRUD, logout, mobile layout and safe text rendering');
}finally{await browser.close();await new Promise(done=>server.close(done));}
