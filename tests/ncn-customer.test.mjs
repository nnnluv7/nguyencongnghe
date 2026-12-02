import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {createCustomerHandler,prepareManualImage,MAX_MANUAL_BYTES} from '../netlify/lib/ncn-customer-api.mjs';
import {memoryStories} from './fixtures/ncn-stories.mjs';
import {albumZIP,crc32,zipName,withCustomerTool} from '../public/assets/ncn-customer/shared.js';
import {preparePublicTools,publicToolConfig} from '../netlify/lib/ncn-public-copy.mjs';

const origin='https://nguyencongnghe.com';
const prepared={photo:new Uint8Array([1,2,3,4]),thumb:new Uint8Array([5,6]),width:1200,height:1600};
function setup(){
 const store=memoryStories();
 const handler=createCustomerHandler({production:()=>true,store:()=>store,verify:async req=>req.headers.get('x-test-role')==='admin'?{id:'admin-1',admin:true}:req.headers.get('x-test-role')==='member'?{id:'member-1',admin:false}:null,prepareImage:async()=>prepared,now:()=>Date.parse('2026-12-02T15:00:00Z')});
 async function call(route,{data,role='admin',query={},from=origin}={}){
  const url=new URL('/.netlify/functions/ncn-customer',origin);url.searchParams.set('route',route);for(const [key,value]of Object.entries(query))url.searchParams.set(key,value);
  const req=new Request(url,{method:data===undefined?'GET':'POST',headers:{'x-test-role':role,...(data===undefined?{}:{'Content-Type':'application/json',...(from?{Origin:from}:{})})},...(data===undefined?{}:{body:JSON.stringify(data)})});
  const response=await handler(req);return {response,status:response.status,value:response.headers.get('content-type')?.includes('json')?await response.json():new Uint8Array(await response.arrayBuffer())};
 }
 const create=async(title='Hướng dẫn máy giặt',requestId=randomUUID())=>(await call('save-album',{data:{title,description:'Album công khai',requestId}})).value.album;
 const upload=async(album,requestId=randomUUID())=>call('upload',{data:{albumId:album.id,filename:'Trang 01.png',image:'dGVzdA==',requestId}});
 return {store,call,create,upload};
}
test('guests read public albums and images; only a verified Admin can mutate',async()=>{
 const {store,call,create,upload}=setup();
 for(const role of ['guest','member'])for(const route of ['save-album','upload','delete-photo','delete-album']){
  const res=await call(route,{role,data:{}});assert.equal(res.status,role==='guest'?401:403);
 }
 assert.equal(store.entries.size,0);
 const album=await create(),photo=(await upload(album)).value.photo;
 assert.equal((await call('list',{role:'guest'})).value.albums[0].count,1);
 const publicView=await call('album',{role:'guest',query:{id:album.id}});
 assert.equal(publicView.status,200);assert.equal(publicView.value.photos[0].id,photo.id);
 assert.equal(JSON.stringify(publicView.value).includes('imageKey'),false);
 assert.equal((await call('album',{role:'member',query:{id:album.id,manage:1}})).status,403);
 const image=await call('photo',{role:'guest',query:{id:photo.id,download:1}});
 assert.equal(image.status,200);assert.equal(image.response.headers.get('content-type'),'image/webp');
 assert.match(image.response.headers.get('content-disposition'),/^attachment;/);assert.deepEqual(image.value,prepared.photo);
 assert.equal((await call('me',{role:'member'})).value.admin,false);assert.equal((await call('me')).value.admin,true);
});
test('writes reject a foreign or absent Origin before touching storage',async()=>{
 const {store,call}=setup();for(const from of ['https://example.com',null])assert.equal((await call('save-album',{data:{},from})).status,403);
 assert.equal(store.entries.size,0);
});
test('previews never access or mutate production albums',async()=>{
 const handler=createCustomerHandler({production:()=>false,store:()=>{throw Error('production store touched');},verify:()=>{throw Error('identity touched');}});
 for(const route of ['list','me']){const response=await handler(new Request(origin+'/?route='+route));assert.equal(response.status,200);}
 const response=await handler(new Request(origin+'/?route=save-album',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'}));assert.equal(response.status,503);
});
test('album creation and uploads are idempotent under simultaneous retries',async()=>{
 const {call,create,upload,store}=setup(),requestId=randomUUID();
 const albums=await Promise.all([create('Album',requestId),create('Album',requestId)]);assert.equal(albums[0].id,albums[1].id);
 const imageRequest=randomUUID(),results=await Promise.all([upload(albums[0],imageRequest),upload(albums[0],imageRequest)]);
 assert.ok(results.every(r=>r.status===201||r.status===200));assert.equal(results[0].value.photo.id,results[1].value.photo.id);
 assert.equal((await call('album',{query:{id:albums[0].id}})).value.photos.length,1);
 assert.equal([...store.entries.keys()].filter(key=>key.startsWith('image-')).length,2);
});
test('concurrent different uploads are not overwritten',async()=>{
 const {call,create,upload}=setup(),album=await create();const results=await Promise.all([upload(album),upload(album),upload(album)]);assert.ok(results.every(r=>r.status===201));
 assert.equal((await call('album',{role:'guest',query:{id:album.id}})).value.photos.length,3);
});
test('album edits require the current version, even in the same millisecond',async()=>{
 const {call,create}=setup(),album=await create();
 const saved=await call('save-album',{data:{id:album.id,title:'Tên mới',description:'',version:album.version}});assert.equal(saved.status,200);assert.notEqual(saved.value.album.version,album.version);
 assert.equal((await call('save-album',{data:{id:album.id,title:'Tên cũ',description:'',version:album.version}})).status,409);
 assert.equal((await call('album',{query:{id:album.id}})).value.album.title,'Tên mới');
});
test('deleting a photo immediately hides it and blocks old upload retries',async()=>{
 const {call,create,upload,store}=setup(),album=await create(),requestId=randomUUID(),photo=(await upload(album,requestId)).value.photo;
 assert.equal((await call('delete-photo',{data:{id:photo.id}})).status,200);
 assert.equal((await call('photo',{role:'guest',query:{id:photo.id}})).status,404);
 assert.equal((await call('album',{role:'guest',query:{id:album.id}})).value.photos.length,0);
 assert.equal((await upload(album,requestId)).status,409);
 assert.equal([...store.entries.keys()].filter(k=>k.startsWith('image-')).length,0);
 assert.equal((await call('delete-photo',{data:{id:photo.id}})).status,200);
});
test('interrupted deletion stays hidden publicly and an Admin can finish it',async()=>{
 const {call,create,upload,store}=setup(),album=await create(),photo=(await upload(album)).value.photo;store.failDelete=true;
 assert.equal((await call('delete-photo',{data:{id:photo.id}})).status,503);
 assert.equal((await call('album',{role:'guest',query:{id:album.id}})).value.photos.length,0);
 const pending=(await call('album',{query:{id:album.id,manage:1}})).value.photos;assert.equal(pending[0].deleting,true);
 assert.equal((await call('delete-photo',{data:{id:photo.id}})).status,200);
 assert.equal((await call('album',{query:{id:album.id,manage:1}})).value.photos.length,0);
});
test('an empty album can be deleted but a delayed create cannot restore it',async()=>{
 const {call,create}=setup(),request=randomUUID(),album=await create('Album trống',request);
 assert.equal((await call('delete-album',{data:{id:album.id}})).status,200);
 assert.equal((await call('album',{query:{id:album.id}})).status,404);
 assert.equal((await call('save-album',{data:{title:'Album trống',description:'',requestId:request}})).status,409);
 assert.equal((await call('list',{role:'guest'})).value.albums.length,0);
});
test('deleting an album cannot discard an upload that wins a concurrent update',async()=>{
 const {store,call,create,upload}=setup(),album=await create();
 store.beforeWrite=async key=>{assert.equal(key,'index');assert.equal((await upload(album)).status,201);};
 assert.equal((await call('delete-album',{data:{id:album.id}})).status,409);
 const view=(await call('album',{query:{id:album.id}})).value;assert.equal(view.photos.length,1);assert.equal(view.album.count,1);
 const changed=await call('save-album',{data:{id:album.id,title:'Vẫn sửa được',description:'',version:view.album.version}});assert.equal(changed.status,200);
});
test('a non-empty album and unknown photo identifiers cannot be deleted or downloaded',async()=>{
 const {call,create,upload}=setup(),album=await create();await upload(album);
 assert.equal((await call('delete-album',{data:{id:album.id}})).status,409);
 for(const id of ['../index','image-private','photo-abc'])assert.equal((await call('photo',{query:{id}})).status,404);
 assert.equal((await call('upload',{data:{albumId:'album-'+'a'.repeat(24),requestId:randomUUID(),filename:'x.png',image:'x'}})).status,404);
});
test('image decoding strips EXIF, respects orientation, and rejects active or invalid files',async()=>{
 const original=await sharp({create:{width:12,height:20,channels:3,background:'#468ad5'}}).jpeg().withMetadata({orientation:6,exif:{IFD0:{Artist:'PRIVATE'}}}).toBuffer();
 const image=await prepareManualImage(original.toString('base64')),metadata=await sharp(image.photo).metadata();
 assert.equal(metadata.format,'webp');assert.equal(image.width,20);assert.equal(image.height,12);assert.equal(metadata.exif,undefined);
 for(const source of ['bad-base64','<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>']){
  await assert.rejects(prepareManualImage(source==='bad-base64'?source:Buffer.from(source).toString('base64')),e=>e.status===400);
 }
 await assert.rejects(prepareManualImage(Buffer.alloc(MAX_MANUAL_BYTES+1).toString('base64')),e=>e.status===400||e.status===413);
});
test('album ZIP opens with independent ZIP tooling and preserves Vietnamese names and bytes',async()=>{
 const bytes=new TextEncoder().encode('123456789');assert.equal(crc32(bytes),0xcbf43926);
 const zip=await albumZIP([{name:'Hướng dẫn.webp',bytes},{name:'Trang 02.webp',bytes:new Uint8Array([0,1,255])}]).arrayBuffer();
 const result=JSON.parse(execFileSync('python3',['-c','import sys,io,zipfile,json;z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()));print(json.dumps({"names":z.namelist(),"bad":z.testzip(),"data":[list(z.read(n)) for n in z.namelist()]}))'],{input:Buffer.from(zip),encoding:'utf8'}));
 assert.deepEqual(result.names,['001-Hướng dẫn.webp','002-Trang 02.webp']);assert.equal(result.bad,null);assert.deepEqual(result.data[1],[0,1,255]);
 assert.ok(zipName('a'.repeat(200)+'.webp').endsWith('.webp'));assert.ok(!zipName('../bad\\name').includes('/'));
});
test('the portal and the first HTML paint include one customer service card and illustration',()=>{
 const cfg=JSON.parse(readFileSync(new URL('../public/assets/ncn-theme/config.json',import.meta.url),'utf8'));
 const tools=publicToolConfig(cfg).tools;assert.equal(tools.filter(t=>t.id==='customer-service').length,1);
 assert.equal(tools.findIndex(t=>t.id==='customer-service'),tools.findIndex(t=>t.id==='sales')+1);
 assert.equal(withCustomerTool(withCustomerTool(tools)).filter(t=>t.id==='customer-service').length,1);
 const html=preparePublicTools(readFileSync(new URL('../public/index.html',import.meta.url),'utf8'));
 assert.equal((html.match(/data-ncn-pin="customer-service"/g)||[]).length,1);assert.ok(html.includes('/assets/ncn-customer/customer-service.webp'));
 const page=readFileSync(new URL('../public/phuc-vu/index.html',import.meta.url),'utf8');assert.ok(page.includes('href="/phuc-vu/hdsd/"'));assert.ok(page.includes('/assets/ncn-customer/user-manuals.webp'));
});
