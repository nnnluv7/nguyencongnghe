(async function(){
'use strict';
const endpoint='/.netlify/functions/ncn-bi',status=document.querySelector('#bi-cloud-status');
let version=null,pending=null,saving=false,conflict=false,portal=null,requestId=null;
const show=message=>{status.textContent=message;};
async function api(route,body){const res=await fetch(endpoint+'?route='+route,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},...(body?{body:JSON.stringify(body)}:{})});const value=await res.json();if(!res.ok){if([401,403].includes(res.status)){document.querySelector('main').hidden=true;document.querySelector('.sidebar').hidden=true;show(value.error);parent.postMessage({type:'NCN_BI_ACCESS_EXPIRED'},location.origin);}throw Object.assign(Error(value.error||'Chưa kết nối được báo cáo.'),{status:res.status});}return value;}
async function loadScript(name){await new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=name+'?v=20261210-viet4';el.onload=resolve;el.onerror=()=>reject(Error('Chưa tải được giao diện báo cáo.'));document.body.append(el);});}
async function save(){if(saving||!pending||conflict)return;saving=true;show('Đang lưu số liệu lên tài khoản Admin…');const snapshot=pending;pending=null;let failed=false;
 try{const result=await api('snapshot',{snapshot,version});version=result.version;show('Đã lưu trên web · '+new Date(result.updatedAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}));}
 catch(error){failed=true;pending||=snapshot;if(error.status===409)conflict=true;show(error.message+' Dữ liệu đang xem vẫn còn; tải file sao lưu trước khi tải lại.');}
 finally{saving=false;if(pending&&!conflict&&!failed)setTimeout(save,1000);}
}
try{
 const record=await api('snapshot');version=record.version;const empty=await (await fetch('empty-snapshot.json',{cache:'no-store'})).json();
 window.INITIAL_SNAPSHOT=record.snapshot||empty;window.NCN_REPORT_RUNTIME={server:true};
 for(const script of ['realtime-model.js','snapshot-schema.js','app.js','dashboard-model.js','dashboard.js','realtime.js','capture.js','ocr-parser.js','realtime-parser.js','ocr-runtime.js','ocr.js'])await loadScript(script);
 document.querySelector('#bi-loading').remove();document.querySelector('main').hidden=false;document.querySelector('.sidebar').hidden=false;
 const importButton=document.createElement('button');importButton.type='button';importButton.className='btn secondary';importButton.textContent='Nhập file dữ liệu';importButton.addEventListener('click',()=>document.querySelector('#update-dialog').showModal());status.before(importButton);
 show(record.snapshot?'Đã tải dữ liệu riêng của Admin.':'Chưa có dữ liệu. Chọn “Nhận dữ liệu bản riêng” hoặc tải ảnh báo cáo.');
 window.addEventListener('ncn-report-snapshot',event=>{pending=structuredClone(event.detail);if(!saving&&!conflict)save();});
 document.querySelector('#bi-cloud-save').addEventListener('click',()=>{pending=structuredClone(window.NCNApp.getData());if(conflict){show('Có bản mới trên web. Tải file dữ liệu đang xem, rồi tải lại trang để đối chiếu.');return;}save();});
 document.querySelector('#bi-transfer').addEventListener('click',()=>{requestId=crypto.randomUUID();const url=new URL('https://ncn-bao-cao-tu-anh-0512.nnn-luv7.chatgpt.site/');url.searchParams.set('transfer',location.origin);url.searchParams.set('request',requestId);portal=window.open(url.href,'ncn-bi-transfer');show('Mở bản riêng, đăng nhập ChatGPT nếu được yêu cầu rồi bấm “Chuyển sang NCN”. Có thể dùng file dữ liệu nếu trình duyệt chặn cửa sổ.');});
 window.addEventListener('message',event=>{
  if(event.origin!=='https://ncn-bao-cao-tu-anh-0512.nnn-luv7.chatgpt.site'||event.source!==portal||!requestId||event.data?.type!=='NCN_BI_TRANSFER'||event.data.request!==requestId)return;
  try{if(window.NCNApp.getData().employees.length>0&&!confirm('Thay báo cáo đang xem bằng dữ liệu từ bản riêng? Bản web trước đó được giữ để khôi phục.'))return;window.NCNApp.validateSnapshot(event.data.snapshot);window.NCNApp.saveSnapshot(event.data.snapshot);requestId=null;show('Đã nhận dữ liệu từ bản riêng. Đang lưu lên web…');}catch(error){show(error.message);}
 });
 const theme=()=>{try{document.documentElement.dataset.theme=localStorage.getItem('ncn-theme')==='dark'?'dark':'light';}catch{}};theme();window.addEventListener('storage',event=>{if(event.key==='ncn-theme')theme();});
 setInterval(()=>api('access').catch(error=>show(error.message)),60000);
 window.addEventListener('beforeunload',event=>{if(pending||saving){event.preventDefault();event.returnValue='';}});
}catch(error){show(error.message);}
})();
