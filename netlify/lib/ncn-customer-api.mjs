import {createHash,randomUUID} from 'node:crypto';
import {prepareManualImage,MAX_MANUAL_BYTES,MAX_INLINE_BYTES,saveManualPart,readManualUpload} from './ncn-customer-originals.mjs';
export {prepareManualImage,MAX_MANUAL_BYTES} from './ncn-customer-originals.mjs';

const MAX_BODY=Math.ceil(MAX_INLINE_BYTES*4/3)+8192;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const albumID=/^album-[a-f0-9]{24}$/,photoID=/^photo-[a-f0-9]{40}$/;
const headers={'Cache-Control':'private, no-store','Netlify-CDN-Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie'};
const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const hash=value=>createHash('sha256').update(value).digest('hex');
const active=item=>item.state==='active';
const publicPhoto=({id,albumId,title,filename,width,height,bytes,createdAt,state,originalKey,originalWidth,originalHeight,originalBytes,sha256,version})=>({id,albumId,title,filename,width,height,bytes:originalBytes||bytes,createdAt,version:version||id,hasOriginal:!!originalKey,...(originalKey?{originalWidth,originalHeight,sha256}:{}),...(state==='deleting'?{deleting:true}:{})});
const publicAlbum=(album,photos)=>{const items=photos.filter(p=>p.albumId===album.id&&active(p));return {id:album.id,title:album.title,description:album.description,version:album.version,createdAt:album.createdAt,updatedAt:album.updatedAt,count:items.length,cover:items[0]?.id||null};};
async function read(store){
 const result=await store.getWithMetadata('index',{type:'json'});
 if(result&&(!Array.isArray(result.data?.albums)||!Array.isArray(result.data?.photos)))fail(503,'Album đang được cập nhật. Vui lòng thử lại.');
 return result;
}
async function mutate(store,change){
 for(let attempt=0;attempt<8;attempt++){
  const old=await read(store),data=old?.data||{albums:[],photos:[]};
  const result=await change(data);if(result?.unchanged)return result.value;
  const written=await store.setJSON('index',data,old?{onlyIfMatch:old.etag}:{onlyIfNew:true});
  if(written.modified)return result?.value;
 }
 fail(409,'Album vừa có cập nhật khác. Vui lòng thử lại.');
}
async function body(req){
 if(!(req.headers.get('content-type')||'').startsWith('application/json'))fail(415,'Dữ liệu không hợp lệ.');
 if(Number(req.headers.get('content-length')||0)>MAX_BODY)fail(413,'Ảnh gửi lên quá lớn. Vui lòng chọn ảnh khác.');
 const reader=req.body?.getReader();if(!reader)fail(400,'Chưa có dữ liệu.');
 const chunks=[];let length=0;
 for(;;){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>MAX_BODY){await reader.cancel();fail(413,'Ảnh gửi lên quá lớn.');}chunks.push(value);}
 let value;try{value=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{fail(400,'Dữ liệu không hợp lệ.');}
 if(!value||typeof value!=='object'||Array.isArray(value))fail(400,'Dữ liệu không hợp lệ.');return value;
}
function text(value,max,{required=false}={}){
 if(typeof value!=='string')fail(400,'Nội dung không hợp lệ.');
 const clean=value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim();
 if(clean.length>max||required&&!clean)fail(400,`Nội dung cần ${required?'từ 1 đến':'không quá'} ${max} ký tự.`);return clean;
}
function photoFilename(value,extension){
 const clean=text(value||'huong-dan',160).replace(/[\\/:*?"<>|]/g,'-').replace(/^[. ]+|[. ]+$/g,'');
 if(new RegExp('\\.'+(extension==='jpg'?'jpe?g':extension)+'$','i').test(clean))return clean;
 const name=clean.replace(/\.[a-z0-9]{2,5}$/i,'').trim();return (name||'huong-dan')+'.'+extension;
}
const imageKeys=item=>[...new Set([item.imageKey,item.thumbKey,item.originalKey,...(item.retiredKeys||[])].filter(Boolean))];
async function finishDelete(store,item){
 await store.setJSON('gone-'+item.id,{deleted:true},{onlyIfNew:true});
 await Promise.all(imageKeys(item).map(key=>store.delete(key)));
 await mutate(store,data=>{data.photos=data.photos.filter(p=>p.id!==item.id);});
}
export function createCustomerHandler(deps){return async req=>{
 try{
  const url=new URL(req.url),route=url.searchParams.get('route')||'list';
  if(!['GET','POST'].includes(req.method))fail(405,'Phương thức không hỗ trợ.');
  if(req.method==='POST'&&req.headers.get('origin')!==url.origin)fail(403,'Yêu cầu phải gửi từ chính website.');
  if(!deps.production()){
   if(req.method==='GET'&&route==='list')return reply({albums:[]});
   if(req.method==='GET'&&route==='me')return reply({admin:false});
   fail(503,'Quản lý album hoạt động trên website chính thức.');
  }
  if(req.method==='GET'&&route==='me'){const user=await deps.verify(req);return reply({admin:!!(user?.id&&user.admin===true)});}
  const store=deps.store();
  if(req.method==='GET'&&['list','album','photo'].includes(route)){
   let managing=false;
   if(url.searchParams.get('manage')==='1'){const user=await deps.verify(req);if(!user?.id||user.admin!==true)fail(403,'Chỉ Admin được quản lý ảnh.');managing=true;}
   const index=(await read(store))?.data||{albums:[],photos:[]};
   if(route==='list')return reply({albums:index.albums.filter(a=>!a.deleted).map(a=>publicAlbum(a,index.photos)).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)||a.id.localeCompare(b.id))});
   const id=url.searchParams.get('id')||'';
   if(route==='album'){
    if(!albumID.test(id))fail(404,'Không tìm thấy album.');
    const album=index.albums.find(a=>a.id===id&&!a.deleted);if(!album)fail(404,'Không tìm thấy album.');
    return reply({album:publicAlbum(album,index.photos),photos:index.photos.filter(p=>p.albumId===id&&(active(p)||managing&&p.state==='deleting')).map(publicPhoto)});
   }
   if(!photoID.test(id))fail(404,'Ảnh không còn trong album.');
   const item=index.photos.find(p=>p.id===id&&active(p));if(!item)fail(404,'Ảnh không còn trong album.');
   const downloading=url.searchParams.get('download')==='1',wantsOriginal=downloading||url.searchParams.get('size')==='original';
   const original=wantsOriginal&&!!item.originalKey,key=original?item.originalKey:!wantsOriginal&&url.searchParams.get('size')==='thumb'?item.thumbKey:item.imageKey;
   const content=await store.get(key,{type:wantsOriginal?'stream':'arrayBuffer'});
   if(!content)fail(404,'Ảnh không còn trong album.');
   const filename=original?item.filename:photoFilename(item.filename,'webp'),extension=filename.split('.').pop().toLowerCase();
   const encoded=encodeURIComponent(filename).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
   const disposition=downloading?'attachment':'inline';
   return new Response(content,{headers:{...headers,'Content-Type':original?item.originalMime:'image/webp','Content-Disposition':`${disposition}; filename="huong-dan-${id.slice(-8)}.${extension}"; filename*=UTF-8''${encoded}`,'Cross-Origin-Resource-Policy':'same-origin','X-NCN-Original-Available':item.originalKey?'1':'0',...(wantsOriginal?{'Content-Length':String(original?item.originalBytes:item.bytes)}:{}),...(original?{'X-NCN-SHA256':item.sha256}:{})}});
  }
  if(req.method!=='POST'||!['save-album','upload','upload-part','delete-photo','delete-album'].includes(route))fail(404,'Không tìm thấy chức năng.');
  const user=await deps.verify(req);
  if(!user?.id)fail(401,'Đăng nhập tài khoản Admin để quản lý album.');
  if(user.admin!==true)fail(403,'Chỉ Admin được quản lý album và ảnh.');
  const input=await body(req),now=new Date(deps.now?.()??Date.now()).toISOString();
  if(route==='save-album'){
   const title=text(input.title,120,{required:true}),description=text(input.description||'',400);
   const existing=typeof input.id==='string'&&input.id;
   if(existing&&!albumID.test(existing))fail(400,'Mã album không hợp lệ.');
   if(!existing&&!uuid.test(input.requestId||''))fail(400,'Yêu cầu tạo album không hợp lệ.');
   const id=existing||'album-'+hash(user.id+':'+input.requestId.toLowerCase()).slice(0,24);
   const album=await mutate(store,async data=>{
    let album=data.albums.find(a=>a.id===id);
    if(album?.deleted)fail(409,'Album này đã được xoá. Hãy tạo album mới.');
    if(existing&&!album)fail(404,'Album không còn tồn tại.');
    if(!album){if(data.albums.filter(a=>!a.deleted).length>=200)fail(409,'Danh sách đã đủ 200 album.');album={id,title,description,version:randomUUID(),createdAt:now,updatedAt:now};data.albums.push(album);}
    else if(existing){if(input.version!==album.version)fail(409,'Album đã được sửa ở nơi khác. Tải lại trước khi lưu.');Object.assign(album,{title,description,version:randomUUID(),updatedAt:now});}
    return {value:publicAlbum(album,data.photos)};
   });return reply({album},existing?200:201);
  }
  if(route==='delete-album'){
   if(!albumID.test(input.id||''))fail(400,'Mã album không hợp lệ.');
   await mutate(store,async data=>{
    const album=data.albums.find(a=>a.id===input.id);if(!album||album.deleted)return {unchanged:true};
    if(data.photos.some(p=>p.albumId===input.id))fail(409,'Xoá các ảnh trong album trước khi xoá album.');
    // The tombstone shares the atomic index with uploads. A delayed creation
    // retry cannot restore the album, and a simultaneous upload cannot be lost.
    data.albums=data.albums.map(a=>a.id===input.id?{id:a.id,deleted:true}:a);
   });return reply({deleted:true});
  }
  if(route==='delete-photo'){
   if(!photoID.test(input.id||''))fail(400,'Mã ảnh không hợp lệ.');
   const item=await mutate(store,data=>{const item=data.photos.find(p=>p.id===input.id);if(!item)return {unchanged:true,value:null};item.state='deleting';const album=data.albums.find(a=>a.id===item.albumId);if(album)album.updatedAt=now;return {value:{...item}};});
   if(item){try{await finishDelete(store,item);}catch{fail(503,'Ảnh đã được ẩn. Bấm “Hoàn tất xoá” để xoá hết tệp ảnh.');}}
   return reply({deleted:true});
  }
  if(!albumID.test(input.albumId||'')||!uuid.test(input.requestId||''))fail(400,'Chọn album trước khi tải ảnh lên.');
  const replaceId=input.replaceId||null;
  if(replaceId&&!photoID.test(replaceId))fail(400,'Mã ảnh cần thay không hợp lệ.');
  const requestHash=hash(user.id+':'+input.albumId+':'+input.requestId.toLowerCase()),id=replaceId||'photo-'+requestHash.slice(0,40);
  const check=data=>{
   if(!data.albums.some(a=>a.id===input.albumId&&!a.deleted))fail(404,'Album không còn tồn tại.');
   if(replaceId){const old=data.photos.find(p=>p.id===replaceId&&p.albumId===input.albumId&&active(p));if(!old)fail(404,'Ảnh cần thay không còn trong album.');if((old.version||old.id)!==input.version)fail(409,'Ảnh đã được thay ở nơi khác. Tải lại album trước khi thay.');}
   else if(data.photos.filter(p=>p.albumId===input.albumId).length>=300||data.photos.length>=5000)fail(409,'Album đã đủ ảnh. Mỗi album tối đa 300 ảnh.');
  };
  const before=(await read(store))?.data||{albums:[],photos:[]},duplicate=before.photos.find(p=>p.id===id);
  if(duplicate&&(!replaceId||duplicate.uploadRequest===requestHash)){if(!active(duplicate))fail(409,'Ảnh này đã được xoá. Chọn ảnh để tải lại.');if(duplicate.sha256&&input.sha256!==duplicate.sha256)fail(409,'File gốc đã thay đổi. Vui lòng chọn lại ảnh.');return reply({photo:publicPhoto(duplicate)});}
  if(await store.get('gone-'+id,{type:'json'}))fail(409,'Ảnh này đã được xoá. Chọn ảnh để tải lại.');
  check(before);
  if(route==='upload-part')return reply(await saveManualPart(store,input,user.id,now));
  let source;
  try{source=await readManualUpload(store,input,user.id);}catch(error){
   // A simultaneous successful retry may already have removed temporary parts.
   const saved=(await read(store))?.data.photos.find(p=>p.id===id&&active(p)&&p.uploadRequest===requestHash&&p.sha256===input.sha256);
   if(saved)return reply({photo:publicPhoto(saved)});throw error;
  }
  const {original,keys:uploadKeys}=source;
  const image=await (deps.prepareImage||prepareManualImage)(original),prefix='image-'+id+'-'+randomUUID();
  const filename=photoFilename(input.filename,image.originalExtension),title=replaceId?duplicate.title:text(input.title||filename.replace(/\.[^.]+$/,''),160);
  const item={id,albumId:input.albumId,title,filename,width:image.width,height:image.height,bytes:image.photo.byteLength,originalWidth:image.originalWidth,originalHeight:image.originalHeight,originalBytes:original.byteLength,originalMime:image.originalMime,sha256:input.sha256,version:randomUUID(),uploadRequest:requestHash,createdAt:duplicate?.createdAt||now,state:'active',imageKey:prefix+'-full',thumbKey:prefix+'-thumb',originalKey:prefix+'-original'};
  let published=false;
  try{
   await store.set(item.originalKey,original,{onlyIfNew:true});await store.set(item.imageKey,image.photo,{onlyIfNew:true});await store.set(item.thumbKey,image.thumb,{onlyIfNew:true});
   const result=await mutate(store,async data=>{
    const duplicate=data.photos.find(p=>p.id===id);
    if(duplicate&&(!replaceId||duplicate.uploadRequest===requestHash)){if(!active(duplicate))fail(409,'Ảnh này đã được xoá.');if(duplicate.sha256!==input.sha256)fail(409,'File gốc đã thay đổi. Vui lòng chọn lại ảnh.');return {unchanged:true,value:publicPhoto(duplicate)};}
    if(await store.get('gone-'+id,{type:'json'}))fail(409,'Ảnh này đã được xoá.');
    check(data);
    if(replaceId){item.retiredKeys=imageKeys(duplicate);data.photos=data.photos.map(p=>p.id===id?item:p);}else data.photos.push(item);
    data.albums.find(a=>a.id===input.albumId).updatedAt=now;return {value:publicPhoto(item)};
   });
   published=(await read(store))?.data.photos.some(p=>p.originalKey===item.originalKey)||false;
   await Promise.allSettled(uploadKeys.map(key=>store.delete(key)));
   if(published&&item.retiredKeys?.length){try{await Promise.all(item.retiredKeys.map(key=>store.delete(key)));await mutate(store,data=>{const photo=data.photos.find(p=>p.id===id);if(photo)photo.retiredKeys=(photo.retiredKeys||[]).filter(key=>!item.retiredKeys.includes(key));});}catch{/* A later deletion also removes retired files. */}}
   return reply({photo:result},201);
  }finally{
   if(!published){let referenced;try{referenced=(await read(store))?.data.photos.some(p=>p.imageKey===item.imageKey)||false;}catch{referenced=true;}
    if(!referenced)await Promise.allSettled([item.imageKey,item.thumbKey,item.originalKey].map(key=>store.delete(key)));
   }
  }
 }catch(error){return reply({error:error.status?error.message:'Chưa kết nối được album. Vui lòng thử lại.'},error.status||503);}
};}
