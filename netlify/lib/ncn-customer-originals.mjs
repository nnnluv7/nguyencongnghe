import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {MANUAL_ORIGINAL_LIMIT,MANUAL_CHUNK_BYTES,MANUAL_INLINE_BYTES} from '../../public/assets/ncn-customer/shared.js';

// Keep each request below Netlify's buffered payload limit. Original downloads
// use a ReadableStream, whose platform limit is 20 MB.
export const MAX_MANUAL_BYTES=MANUAL_ORIGINAL_LIMIT;
export const MANUAL_PART_BYTES=MANUAL_CHUNK_BYTES;
export const MAX_INLINE_BYTES=MANUAL_INLINE_BYTES;
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
export const imageHash=bytes=>createHash('sha256').update(bytes).digest('hex');
export function decodeManualBytes(encoded,limit=MAX_INLINE_BYTES){
 if(typeof encoded!=='string'||!encoded.length||encoded.length>Math.ceil(limit/3)*4||encoded.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))fail(400,'Chọn ảnh JPG, PNG hoặc WebP hợp lệ.');
 const bytes=Buffer.from(encoded,'base64');if(!bytes.length||bytes.length>limit)fail(413,'Ảnh gửi lên quá lớn.');return bytes;
}
export async function prepareManualImage(value){
 const original=typeof value==='string'?decodeManualBytes(value,MAX_MANUAL_BYTES):Buffer.from(value);
 if(!original.length||original.length>MAX_MANUAL_BYTES)fail(413,'Chọn ảnh không quá 20 MB.');
 try{
  const source=sharp(original,{limitInputPixels:100_000_000,failOn:'warning'}),meta=await source.metadata();
  if(!['jpeg','png','webp'].includes(meta.format)||meta.pages>1||!meta.width||!meta.height)fail(400,'Chọn ảnh tĩnh JPG, PNG hoặc WebP.');
  const {data:photo,info}=await source.rotate().resize({width:2400,height:2400,fit:'inside',withoutEnlargement:true}).webp({quality:92}).toBuffer({resolveWithObject:true});
  const thumb=await sharp(photo).resize({width:800,height:800,fit:'inside',withoutEnlargement:true}).webp({quality:86}).toBuffer();
  return {original,photo,thumb,width:info.width,height:info.height,originalWidth:meta.width,originalHeight:meta.height,originalMime:'image/'+meta.format,originalExtension:meta.format==='jpeg'?'jpg':meta.format,sha256:imageHash(original)};
 }catch(error){if(error.status)throw error;fail(400,'Không đọc được ảnh. Hãy chọn ảnh JPG, PNG hoặc WebP khác.');}
}
function descriptor(input,userId){
 if(input.preserveOriginal!==true)fail(409,'Vui lòng tải lại trang trước khi thêm ảnh để giữ nguyên file gốc.');
 if(!Number.isInteger(input.byteLength)||input.byteLength<1||input.byteLength>MAX_MANUAL_BYTES||!/^[a-f0-9]{64}$/.test(input.sha256||''))fail(400,'Thông tin file gốc không hợp lệ.');
 const count=Math.ceil(input.byteLength/MANUAL_PART_BYTES);
 return {count,prefix:'upload-'+imageHash(userId+':'+input.albumId+':'+input.requestId.toLowerCase()+':'+input.byteLength+':'+input.sha256)};
}
const partKey=(prefix,index,digest)=>prefix+'-'+index+'-'+digest;
export async function saveManualPart(store,input,userId,now){
 const {prefix,count}=descriptor(input,userId),index=input.partIndex;
 if(!Number.isInteger(index)||index<0||index>=count||!/^[a-f0-9]{64}$/.test(input.chunkSha256||''))fail(400,'Phần ảnh không hợp lệ.');
 const bytes=decodeManualBytes(input.image,MANUAL_PART_BYTES),expected=Math.min(MANUAL_PART_BYTES,input.byteLength-index*MANUAL_PART_BYTES);
 if(bytes.length!==expected||imageHash(bytes)!==input.chunkSha256)fail(400,'Phần ảnh chưa tải đủ. Vui lòng thử lại.');
 await store.set(partKey(prefix,index,input.chunkSha256),bytes,{onlyIfNew:true,metadata:{createdAt:now}});
 return {received:true,partIndex:index};
}
export async function readManualUpload(store,input,userId){
 const {prefix,count}=descriptor(input,userId);let original,keys=[];
 if(input.image!==undefined){
  if(input.chunks!==undefined)fail(400,'Dữ liệu ảnh không hợp lệ.');
  original=decodeManualBytes(input.image);
 }else{
  if(!Array.isArray(input.chunks)||input.chunks.length!==count||!input.chunks.every(s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)))fail(400,'File gốc chưa tải đủ. Vui lòng thử lại.');
  keys=input.chunks.map((digest,index)=>partKey(prefix,index,digest));
  const parts=[];
  for(const [index,key]of keys.entries()){
   const value=await store.get(key,{type:'arrayBuffer'});if(!value)fail(409,'File gốc chưa tải đủ. Vui lòng tải lại ảnh.');
   const bytes=Buffer.from(value),expected=Math.min(MANUAL_PART_BYTES,input.byteLength-index*MANUAL_PART_BYTES);
   if(bytes.length!==expected||imageHash(bytes)!==input.chunks[index])fail(400,'File gốc chưa tải đủ. Vui lòng tải lại ảnh.');parts.push(bytes);
  }
  original=Buffer.concat(parts);
 }
 if(original.length!==input.byteLength||imageHash(original)!==input.sha256)fail(400,'File gốc chưa tải đủ. Vui lòng tải lại ảnh.');
 return {original,keys};
}
export async function cleanupManualParts(store,{now=Date.now(),max=500,deadline=Date.now()+20_000}={}){
 let removed=0;const cutoff=now-24*60*60*1000;
 for await(const page of store.list({prefix:'upload-',paginate:true}))for(const {key}of page.blobs){
  if(removed>=max||Date.now()>deadline)return {removed};
  const meta=await store.getMetadata(key),created=Date.parse(meta?.metadata?.createdAt);
  if(Number.isFinite(created)&&created<cutoff){await store.delete(key);removed++;}
 }
 return {removed};
}
