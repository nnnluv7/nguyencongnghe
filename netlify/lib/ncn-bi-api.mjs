import {randomUUID} from 'node:crypto';
import schema from '../../public/assets/ncn-bi/snapshot-schema.js';
const {validateSnapshot}=schema;

const key='current',limit=2_000_000;
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store, max-age=0','Netlify-CDN-Cache-Control':'no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff','X-Frame-Options':'SAMEORIGIN'};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
function bounded(value,depth=0){
 if(depth>20)fail(400,'Cấu trúc báo cáo quá sâu.');
 if(typeof value==='string'&&value.length>12000)fail(400,'Có trường văn bản quá dài.');
 if(typeof value==='number'&&!Number.isFinite(value))fail(400,'Số liệu chưa hợp lệ.');
 if(value&&typeof value==='object')for(const [k,v]of Object.entries(value)){if(['__proto__','constructor','prototype'].includes(k))fail(400,'Cấu trúc báo cáo không hợp lệ.');bounded(v,depth+1);}
}
async function input(req){
 if(!(req.headers.get('content-type')||'').startsWith('application/json'))fail(415,'Dữ liệu cần ở định dạng JSON.');
 if(Number(req.headers.get('content-length')||0)>limit)fail(413,'Báo cáo vượt quá 2 MB.');
 const raw=await req.text();if(Buffer.byteLength(raw)>limit)fail(413,'Báo cáo vượt quá 2 MB.');
 let body;try{body=JSON.parse(raw);}catch{fail(400,'File báo cáo không phải JSON hợp lệ.');}
 bounded(body);if(!body||typeof body!=='object'||Array.isArray(body))fail(400,'Dữ liệu không hợp lệ.');
 try{validateSnapshot(body.snapshot);}catch(error){fail(400,error.message);}
 if(body.version!==null&&typeof body.version!=='string')fail(400,'Thiếu phiên bản báo cáo.');
 return body;
}
export function createBIHandler(deps){return async req=>{
 try{
  const route=new URL(req.url).searchParams.get('route')||'snapshot';
  if(!['GET','POST'].includes(req.method))fail(405,'Phương thức không hỗ trợ.');
  if(req.method==='POST'&&req.headers.get('origin')!==new URL(req.url).origin)fail(403,'Yêu cầu phải gửi từ chính website.');
  if(!deps.production())fail(503,'Báo cáo admin chỉ hoạt động trên website chính thức.');
  const user=await deps.verify(req);
  if(!user?.id)fail(401,'Đăng nhập tài khoản ADMIN để xem báo cáo.');
  if(user.admin!==true)fail(403,'Chỉ ADMIN được xem và cập nhật báo cáo kinh doanh.');
  if(route==='access'&&req.method==='GET')return reply({admin:true});
  if(route==='page'&&req.method==='GET')return new Response(await deps.page(),{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"frame-ancestors 'self'"}});
  if(route!=='snapshot')fail(404,'Không tìm thấy chức năng.');
  const store=deps.store(),old=await store.getWithMetadata(key,{type:'json'});
  if(req.method==='GET')return reply({snapshot:old?.data.snapshot||null,version:old?.data.version||null,updatedAt:old?.data.updatedAt||null});
  const body=await input(req);
  if((body.version??null)!==(old?.data.version??null))fail(409,'Báo cáo vừa được cập nhật ở thiết bị khác. Tải bản mới trước khi lưu.');
  const now=(deps.now?.()||new Date()).toISOString(),version=randomUUID(),record={snapshot:body.snapshot,version,updatedAt:now,updatedBy:user.id};
  // Keep the previous report for recovery, then atomically replace current.
  if(old)await store.setJSON('backup-'+old.data.version,old.data,{onlyIfNew:true});
  const written=await store.setJSON(key,record,old?{onlyIfMatch:old.etag}:{onlyIfNew:true});
  if(!written.modified)fail(409,'Có người vừa cập nhật báo cáo. Tải bản mới trước khi lưu.');
  return reply({saved:true,version,updatedAt:now});
 }catch(error){return reply({error:error.status?error.message:'Chưa kết nối được báo cáo. Vui lòng thử lại.'},error.status||503);}
};}
