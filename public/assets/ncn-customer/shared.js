export const CUSTOMER_TOOL={
 id:'customer-service',title:'Phục vụ khách hàng',href:'/phuc-vu/',group:'ban-hang',icon:'help',tone:'teal',
 description:'Album hướng dẫn sử dụng sản phẩm. Xem ảnh và tải về.'
};
export function withCustomerTool(tools=[]){
 const list=tools.filter(t=>t?.id!==CUSTOMER_TOOL.id),position=list.findIndex(t=>t?.id==='sales');
 list.splice(position<0?list.length:position+1,0,CUSTOMER_TOOL);return list;
}
export const CUSTOMER_IMAGE='/assets/ncn-customer/customer-service.webp';
export const MANUAL_IMAGE='/assets/ncn-customer/user-manuals.webp';
export const MANUAL_ENDPOINT='/.netlify/functions/ncn-customer';
export const MANUAL_ORIGINAL_LIMIT=20_000_000;
export const MANUAL_CHUNK_BYTES=2*1024*1024;
export const MANUAL_INLINE_BYTES=3*1024*1024;
export function photoURL(id,{thumb=false,download=false,original=false}={}){
 return MANUAL_ENDPOINT+'?route=photo&id='+encodeURIComponent(id)+(original?'&size=original':thumb?'&size=thumb':'')+(download?'&download=1':'');
}
export const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
export function zipName(value){const clean=String(value||'huong-dan').normalize('NFC').replace(/[\u0000-\u001f\u007f\\/:*?"<>|]/g,'-').replace(/^[.\s]+|[.\s]+$/g,'')||'huong-dan';if(clean.length<=140)return clean;const ext=clean.match(/\.[a-z0-9]{1,8}$/i)?.[0]||'';return clean.slice(0,140-ext.length)+ext;}

// Store already-compressed images without another compression pass. UTF-8
// filenames and CRC32 make the album readable by Windows, macOS and phones.
const crcTable=/* @__PURE__ */Array.from({length:256},(_,i)=>{let c=i;for(let n=0;n<8;n++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
export function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
export function albumZIP(files){
 const chunks=[],central=[];let offset=0,total=0;
 if(!files.length||files.length>300)throw Error('Album cần từ 1 đến 300 ảnh.');
 const header=(size)=>{const bytes=new Uint8Array(size);return {bytes,view:new DataView(bytes.buffer)};};
 for(const [index,file] of files.entries()){
  const data=file.bytes instanceof Uint8Array?file.bytes:new Uint8Array(file.bytes);
  total+=data.byteLength;if(total>250*1024*1024)throw Error('Album quá lớn để tải một lần. Hãy tải riêng từng ảnh.');
  const name=new TextEncoder().encode(String(index+1).padStart(3,'0')+'-'+zipName(file.name)),crc=crc32(data);
  const local=header(30);local.view.setUint32(0,0x04034b50,true);local.view.setUint16(4,20,true);local.view.setUint16(6,0x800,true);local.view.setUint16(12,0x21,true);local.view.setUint32(14,crc,true);local.view.setUint32(18,data.length,true);local.view.setUint32(22,data.length,true);local.view.setUint16(26,name.length,true);
  chunks.push(local.bytes,name,data);
  const entry=header(46);entry.view.setUint32(0,0x02014b50,true);entry.view.setUint16(4,20,true);entry.view.setUint16(6,20,true);entry.view.setUint16(8,0x800,true);entry.view.setUint16(14,0x21,true);entry.view.setUint32(16,crc,true);entry.view.setUint32(20,data.length,true);entry.view.setUint32(24,data.length,true);entry.view.setUint16(28,name.length,true);entry.view.setUint32(42,offset,true);
  central.push(entry.bytes,name);offset+=30+name.length+data.length;
 }
 const centralSize=central.reduce((sum,part)=>sum+part.length,0),end=header(22);
 end.view.setUint32(0,0x06054b50,true);end.view.setUint16(8,files.length,true);end.view.setUint16(10,files.length,true);end.view.setUint32(12,centralSize,true);end.view.setUint32(16,offset,true);
 return new Blob([...chunks,...central,end.bytes],{type:'application/zip'});
}
