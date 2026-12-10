'use strict';
(function(){
const A=window.NCNApp,P=window.NCNPhotoParser,$=s=>document.querySelector(s),esc=A.esc;
const R=window.NCNOCRRuntime,assets=R.resources(document.baseURI);
const previewURLs=new Map();
let worker=null,loader=null,reading=null,busy=false,cancelled=false,files=[],results=[],urls=new Map(),lastError='',refining=false;
const dialog=document.createElement('dialog');dialog.id='ocr-dialog';dialog.className='ocr-dialog';document.body.append(dialog);
const dbPromise=new Promise((resolve,reject)=>{if(!window.indexedDB){reject(Error('Trình duyệt không hỗ trợ lưu ảnh.'));return;}const req=indexedDB.open('ncn-photo-sources-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('photos');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});dbPromise.catch(()=>{});
async function putBlob(key,blob){const db=await dbPromise;return new Promise((resolve,reject)=>{const tx=db.transaction('photos','readwrite');tx.objectStore('photos').put(blob,key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
async function sourceURL(key){if(urls.has(key))return urls.get(key);try{const db=await dbPromise,blob=await new Promise((resolve,reject)=>{const req=db.transaction('photos').objectStore('photos').get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});if(!blob)return null;const url=URL.createObjectURL(blob);urls.set(key,url);return url;}catch{return null;}}
async function resolveSources(){for(const img of document.querySelectorAll('img[data-local-source="true"]')){const url=await sourceURL(img.getAttribute('src'));if(url)img.src=url;else{img.removeAttribute('src');img.alt='Ảnh gốc được lưu trên thiết bị đã tải lên';}}}
function storeOptions(value){return `<option value="">Chọn siêu thị</option>${A.getData().stores.map(s=>`<option value="${s.id}" ${s.id===value?'selected':''}>${esc(s.name)} · ${s.id}</option>`).join('')}`;}
function dateNow(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
function open(){if(busy){dialog.showModal();return;}render();dialog.showModal();}
function render(){const current=A.getData();dialog.innerHTML=`<div class="modal-head"><div><span class="eyebrow">ẢNH BÁO CÁO THÀNH DỮ LIỆU</span><h2>Tải ảnh & lên bảng</h2></div><button class="icon-btn close-dialog" aria-label="Đóng">${A.icon('close')}</button></div><div class="modal-content"><div class="notice info"><strong>Chọn ảnh, đọc số, rà lại rồi áp dụng</strong><p>Hỗ trợ các mẫu Nguyên đã gửi. Ảnh được đọc trên thiết bị; ảnh mờ, bị cắt hoặc có watermark cần kiểm tra kỹ.</p></div><div class="ocr-date-row"><label>Ngày ảnh báo cáo<input id="ocr-snapshot-date" type="date" value="${dateNow()}"></label><label>Sức khỏe đến hết ngày<input id="ocr-health-date" type="date" value="${current.healthAsOf}"></label><label>Siêu thị mặc định<select id="ocr-default-store"><option value="">Tự nhận dạng nếu có tên/mã</option>${storeOptions('').replace('<option value="">Chọn siêu thị</option>','')}</select></label></div><label class="photo-drop" id="photo-drop" for="photo-files">${A.icon('upload')}<strong>Chọn ảnh chụp báo cáo</strong><span>PNG, JPG, WebP · Có thể chọn nhiều ảnh · Tối đa 30 ảnh</span><input id="photo-files" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden></label><div id="photo-file-list"></div><div id="ocr-progress-box" hidden><div class="ocr-progress-label"><strong id="ocr-progress-text">Đang chuẩn bị</strong><span id="ocr-progress-percent">0%</span></div><div class="progress"><i id="ocr-progress-bar" style="width:0%"></i></div><p class="muted small">Xử lý từng ảnh để giảm bộ nhớ trên điện thoại. Màn hình được giữ sáng tự động khi trình duyệt cho phép.</p><p id="ocr-awake-status" class="muted small" role="status" aria-live="polite"></p></div><div class="ocr-start-row"><button class="btn primary" id="start-ocr" disabled>${A.icon('image')}Đọc ảnh đã chọn</button><button class="btn secondary" id="cancel-ocr" hidden>Dừng đọc</button><button class="text-btn" id="backup-data">Tải bản dữ liệu hiện tại</button></div><div id="ocr-error" class="error-text" role="status"></div><div id="ocr-review"></div></div>`;$('#photo-files').addEventListener('change',e=>selectFiles(e.target.files));$('#start-ocr').addEventListener('click',run);$('#cancel-ocr').addEventListener('click',cancel);$('#backup-data').addEventListener('click',A.exportSnapshot);const drop=$('#photo-drop');drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('dragover');});drop.addEventListener('dragleave',()=>drop.classList.remove('dragover'));drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('dragover');selectFiles(e.dataTransfer.files);});if(files.length)showFiles();if(results.length)renderReview();}
function selectFiles(list){if(busy)return;for(const url of previewURLs.values())URL.revokeObjectURL(url);previewURLs.clear();files=Array.from(list).filter(f=>/^image\/(png|jpeg|webp)$/.test(f.type));if(files.length>30){files=files.slice(0,30);A.toast('Đã chọn 30 ảnh đầu. Hãy đọc các ảnh còn lại ở lượt tiếp theo.');}const tooBig=files.some(f=>f.size>12e6);if(tooBig){files=files.filter(f=>f.size<=12e6);A.toast('Bỏ qua ảnh lớn hơn 12 MB.');}results=[];$('#ocr-review').innerHTML='';showFiles();}
function showFiles(){$('#photo-file-list').innerHTML=files.length?`<div class="photo-file-list">${files.map(f=>`<span>${esc(f.name)} <small>${(f.size/1e6).toFixed(1)} MB</small></span>`).join('')}</div>`:'';$('#start-ocr').disabled=!files.length;}
function progress(text,ratio){$('#ocr-progress-text').textContent=text;$('#ocr-progress-percent').textContent=`${Math.round(ratio*100)}%`;$('#ocr-progress-bar').style.width=`${Math.min(100,Math.max(0,ratio*100))}%`;}
function loadOCR(){
 if(window.Tesseract)return Promise.resolve();
 if(loader)return loader;
 const script=document.createElement('script');script.src=assets.script;
 const loaded=new Promise((resolve,reject)=>{script.onload=()=>window.Tesseract?resolve():reject(Error('Bộ đọc chưa sẵn sàng. Hãy bấm đọc lại.'));script.onerror=()=>reject(Error('Không tải được bộ đọc chữ. Kiểm tra mạng rồi bấm đọc lại.'));document.head.append(script);});
 loader=R.wait(loaded,{timeout:45000,message:'Tải bộ đọc quá lâu. Kiểm tra mạng rồi bấm đọc lại.'}).catch(error=>{script.remove();loader=null;throw error;});
 return loader;
}
async function prepare(file){const url=URL.createObjectURL(file);try{const img=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Không mở được ảnh. Hãy dùng PNG, JPG hoặc WebP.'));im.src=url;});if(img.naturalWidth<500||img.naturalHeight<500)throw Error('Ảnh quá nhỏ. Chụp lại rõ chữ, rộng ít nhất 500 pixel.');if(img.naturalWidth*img.naturalHeight>22e6)throw Error('Ảnh quá lớn. Chia ảnh thành phần vừa phải trước khi đọc.');const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),a=pixels.data;for(let i=0;i<a.length;i+=4){const min=Math.min(a[i],a[i+1],a[i+2]),max=Math.max(a[i],a[i+1],a[i+2]),black=min<170||(max-min>50&&min<210);a[i]=a[i+1]=a[i+2]=black?0:255;a[i+3]=255;}ctx.putImageData(pixels,0,0);return {canvas,width:canvas.width,height:canvas.height};}finally{URL.revokeObjectURL(url);}}
async function run(){
 if(busy||!files.length)return;
 busy=true;cancelled=false;lastError='';refining=false;results=[];
 $('#ocr-review').innerHTML='';$('#ocr-error').textContent='';$('#ocr-progress-box').hidden=false;$('#start-ocr').disabled=true;$('#cancel-ocr').hidden=false;$('#photo-files').disabled=true;
 const awake=R.screenAwake({onStatus:(state,message)=>{const el=$('#ocr-awake-status');if(el){el.dataset.state=state;el.textContent=message;}}});
 const job=R.session({awake});reading=job;job.start();
 let index=0,initializing=true,workerError=null;
 const imageRatio=part=>.08+.9*(index+part)/files.length;
 const stages={
  'loading tesseract core':['Đang tải lõi đọc chữ',.01,.025],
  'initializing tesseract':['Đang khởi động lõi đọc chữ',.035,.01],
  'loading language traineddata':['Đang tải nhận dạng tiếng Việt và chữ số',.045,.025],
  'initializing api':['Đang chuẩn bị bộ đọc ảnh',.07,.01]
 };
 try{
  progress('Đang tải bộ đọc chữ',0);
  await job.wait(loadOCR(),50000,'Tải bộ đọc quá lâu. Kiểm tra mạng rồi bấm đọc lại.');job.check();
  const options={workerPath:assets.workerPath,corePath:assets.corePath,langPath:assets.langPath,workerBlobURL:false,
   errorHandler:error=>{workerError=Error(String(error));},
   logger:m=>{if(cancelled)return;const stage=stages[m.status];if(initializing&&stage)progress(stage[0],stage[1]+stage[2]*(m.progress||0));else if(m.status==='recognizing text'&&!initializing&&!refining)progress(`Đang đọc ${index+1}/${files.length}: ${files[index]?.name||''}`,imageRatio(.8*(m.progress||0)));}
  };
  // Tesseract can report an initialization failure without rejecting createWorker.
  let rejectStartup;
  const failed=new Promise((_,reject)=>{rejectStartup=reject;});
  options.errorHandler=error=>{workerError=Error(String(error));rejectStartup(workerError);};
  const starting=window.Tesseract.createWorker(R.startupLanguages,1,options);
  worker=await Promise.race([job.adopt(starting),failed]);
  initializing=false;await job.wait(worker.reinitialize(R.layoutLanguages,1));await job.wait(worker.setParameters({tessedit_pageseg_mode:'11',preserve_interword_spaces:'1'}));
  for(index=0;index<files.length;index++){
   job.check();const file=files[index];let p=null;
   try{
    progress(`Đang chuẩn bị ảnh ${index+1}/${files.length}: ${file.name}`,imageRatio(0));
    p=await job.wait(prepare(file));job.check();
    const {data}=await job.wait(worker.recognize(p.canvas,{}, {text:true,blocks:true}),180000,'Ảnh '+file.name+' đọc quá lâu. Hãy thử lại ảnh này.');job.check();
    const parsed=window.NCNRealtimeParser?.parse(data,p.width,p.height,A.getData(),P)||P.parse(data,p.width,p.height,A.getData());
    await refineUnits(file,parsed,job,ratio=>progress(`Đang kiểm tra số ${index+1}/${files.length}: ${file.name}`,imageRatio(.8+.2*ratio)));job.check();
    if(!parsed.store)parsed.store=$('#ocr-default-store').value;
    for(const e of parsed.employees||[])e.store=parsed.store;for(const x of parsed.programs||[])x.store=parsed.store;
    results.push({...parsed,file,sourceKey:`local-source:${crypto.randomUUID()}`,keep:parsed.type!=='unknown'});
   }catch(error){
    if(error.name==='AbortError'||error.name==='TimeoutError'||workerError)throw error;
    results.push({type:'unknown',store:'',file,sourceKey:`local-source:${crypto.randomUUID()}`,warnings:[error.message],keep:false,text:''});
   }finally{if(p)p.canvas.width=p.canvas.height=1;}
  }
  progress(`Đã đọc ${files.length} ảnh. Rà lại số liệu bên dưới.`,1);
 }catch(error){
  if(!cancelled){lastError=error.message;progress('Chưa hoàn tất đọc ảnh. Có thể bấm đọc lại.',.08+.9*results.length/files.length);$('#ocr-error').textContent='Không hoàn tất đọc ảnh: '+error.message;}
 }finally{
  await job.dispose();worker=null;reading=null;busy=false;refining=false;
  $('#start-ocr').disabled=!files.length;$('#cancel-ocr').hidden=true;$('#photo-files').disabled=false;
  if(cancelled)progress('Đã dừng đọc. Các ảnh đã đọc vẫn có thể rà lại.',results.length/Math.max(files.length,1));P.reconcileNames(results,A.getData());renderReview();
 }
}
function cancel(){if(!busy)return;cancelled=true;void reading?.cancel();}
window.addEventListener('pagehide',cancel);
async function refineUnits(file,result,job,onProgress){
 const regions=[...(result.textRegions||[]),...(result.idRegions||[]),...(result.numericRegions||[]),...(result.unitRegions||[]).map(r=>({...r,path:`employees.0.units.${r.index}`}))];
 if(!regions.length||cancelled)return;
 refining=true;let original,numeric=false;
 try{
  if(typeof createImageBitmap==='function')original=await job.wait(createImageBitmap(file));
  else{const url=URL.createObjectURL(file);try{original=await job.wait(new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url;}));}finally{URL.revokeObjectURL(url);}}
  job.check();if(result.textRegions?.length)await job.wait(worker.reinitialize(R.textLanguages,1));await job.wait(worker.setParameters({tessedit_pageseg_mode:'6'}));let completed=0;
  for(const r of regions){
   job.check();
   if(!r.text&&!numeric){numeric=true;await job.wait(worker.reinitialize(R.numericLanguages,1));await job.wait(worker.setParameters({tessedit_pageseg_mode:'7'}));}
   const crop=document.createElement('canvas');crop.width=Math.ceil(r.width*4);crop.height=Math.ceil(r.height*4);
   const ctx=crop.getContext('2d',{willReadFrequently:true});ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);ctx.drawImage(original,r.x,r.y,r.width,r.height,0,0,crop.width,crop.height);
   // Keep the small marks above/below Vietnamese letters, including on blue names.
   if(r.text){const pixels=ctx.getImageData(0,0,crop.width,crop.height),a=pixels.data;for(let i=0;i<a.length;i+=4){const gray=Math.min(a[i],a[i+1],a[i+2]);a[i]=a[i+1]=a[i+2]=gray>240?255:gray;}ctx.putImageData(pixels,0,0);}
   let data;
   try{({data}=await job.wait(worker.recognize(crop),45000,'Đọc kỹ '+(r.text?'tên':'số')+' trong ảnh '+file.name+' quá lâu. Hãy thử lại.'));}finally{crop.width=crop.height=1;}
   job.check();
   const parts=r.path.split('.'),key=parts.pop();let obj=result;for(const part of parts)obj=obj?.[part];
   if(obj){
    if(r.text){
     const name=data.text.normalize('NFC').replace(/[^\p{L}\p{M}\s'.-]/gu,' ').replace(/\s+/g,' ').replace(/^[^\p{L}]+|[^\p{L}]+$/gu,'').trim();
     if(name.length>=3&&name.length<=100&&name.includes(' ')){const suggestion=P.nameSuggestion(name);obj[key]=suggestion.name;if(suggestion.changed){result.reviewFields||=[];result.reviewFields.push(r.path);}}
     if(data.confidence<75){result.reviewFields||=[];result.reviewFields.push(r.path);}
    }else if(r.identifier){
     const id=data.text.replace(/[^0-9]/g,''),old=String(obj[key]||'');if(/^\d{5,8}$/.test(id)){if(id!==old){result.identityCandidates||=[];result.identityCandidates.push({path:r.path,values:[old,id]});result.reviewFields||=[];result.reviewFields.push(r.path);}if(id.length===old.length||!old)obj[key]=id;}else{result.reviewFields||=[];result.reviewFields.push(r.path);}
    }else{
     const raw=data.text.trim().replace(/^[oO](?=[%xX])/,'0'),m=raw.match(/-?\d+(?:[.,]\d+)?/),value=m?P.number(m[0]):null,old=obj[key];
     if(value!==null){const od=String(old??'').replace(/[^0-9]/g,''),nd=String(value).replace(/[^0-9]/g,'');const missingDigit=od&&nd.length>od.length&&nd.includes(od),decimalRecovered=Number.isInteger(old)&&!Number.isInteger(value)&&od===nd,signed=old>0&&value===-old;if(old===null||old===value||missingDigit||decimalRecovered||signed)obj[key]=value;else{result.reviewFields||=[];result.reviewFields.push(r.path);}}
    }
   }
   onProgress(++completed/regions.length);
  }
  job.check();if(result.textRegions?.length)await job.wait(worker.reinitialize(R.layoutLanguages,1));await job.wait(worker.setParameters({tessedit_pageseg_mode:'11',preserve_interword_spaces:'1'}));
 }finally{original?.close?.();refining=false;}
}

function field(label,value,path,type='number',required=false){return `<label>${esc(label)}<input type="${type}" ${type==='number'?'step="any"':''} value="${esc(value??'')}" data-path="${path}" ${required?'required':''} placeholder="Chưa đọc rõ"></label>`;}
function healthReview(r){const e=r.employees[0];return `<div class="ocr-fields">${field('Mã nhân viên',e.id,'employees.0.id','text',true)}${field('Họ tên',e.name,'employees.0.name','text',true)}${field('DTQĐ · triệu',e.revenue,'employees.0.revenue')}${field('Lượt bill',e.bills,'employees.0.bills')}${field('% target hiển thị',e.targetProjection,'employees.0.targetProjection')}${field('Bán kèm · %',e.attach,'employees.0.attach')}${field('DTQĐ / giờ',e.revenuePerHour,'employees.0.revenuePerHour')}${field('Điểm thưởng ERP',e.erp,'employees.0.erp')}${field('Điểm thưởng / giờ',e.erpPerHour,'employees.0.erpPerHour')}</div><h4>Số chỉ số đạt · bắt buộc kiểm tra</h4><div class="ocr-fields category-inputs">${A.getData().categoryLabels.map((x,i)=>field(`${x} /${A.getData().categoryTotals[i]}`,e.categories[i],`employees.0.categories.${i}`,'number',true)).join('')}</div><details class="ocr-more"><summary>Hiệu quả, đơn giá và dữ liệu khác</summary><div class="ocr-fields">${A.getData().efficiencyLabels.map((x,i)=>field(`% ${x}`,e.efficiency[i],`employees.0.efficiency.${i}`)).join('')}${A.getData().unitLabels.map((x,i)=>field(`${x} · triệu`,e.units[i],`employees.0.units.${i}`)).join('')}${field('Quy đổi · %',e.conversion,'employees.0.conversion')}${field('Trả chậm · %',e.installment,'employees.0.installment')}</div></details>`;}
function competitionReview(r){return `<p class="muted small">Đọc được ${r.programs.length} chương trình. Ô trống là chưa đọc rõ; kiểm tra từng dòng trước khi áp dụng.</p><div class="table-wrap ocr-table"><table><thead><tr><th>Chương trình</th><th>Thực hiện</th><th>Target tháng</th><th>Dự kiến</th><th>% dự kiến</th></tr></thead><tbody>${r.programs.map((p,i)=>`<tr><td class="ocr-comp-title">${esc(p.name)}</td>${['actual','target','forecast','completion'].map(k=>`<td><input type="number" step="any" value="${esc(p[k]??'')}" data-path="programs.${i}.${k}" placeholder="–" aria-label="${esc(p.name+' '+k)}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
function revenueReview(r){return `<p class="muted small">Cột số lượng theo ảnh nguồn. Không đổi thành lượt bill bán hàng.</p><div class="table-wrap ocr-table"><table><thead><tr><th>Mã NV</th><th>Họ tên</th><th>Số lượng</th><th>DTQĐ</th><th>% tỷ trọng</th></tr></thead><tbody>${r.revenueRows.map((row,i)=>`<tr>${row.map((v,j)=>`<td><input type="${j>=2?'number':'text'}" ${j>=2?'step="any"':''} value="${esc(v??'')}" data-path="revenueRows.${i}.${j}" ${j===1?'class="ocr-name-input"':''} aria-label="${esc(['Mã nhân viên','Tên','Số lượng','DTQĐ','Tỷ trọng'][j])}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
const realtimeLabels={revenueConverted:'DT quy đổi · triệu',forecastDay:'Dự kiến ngày · triệu',targetDay:'Target ngày · triệu',completionDay:'% HT target ngày',compared3Months:'TT vs TB 3 tháng · %',baseline3Months:'TB 3 tháng · triệu',ssg:'SSG · %',priorYearDay:'Cùng ngày năm trước · triệu',serviceRate:'PVTC · %',installmentRate:'Trả chậm · %',profitActual:'LNQĐ thực hiện',profitTarget:'LNQĐ target',profitCompletion:'% HT LNQĐ',workProgress:'Tiến độ thời gian · %',loans:'DTQĐ khoản vay · triệu'};
function realtimeReview(r){
 if(r.type==='realtime-summary')return '<div class="ocr-fields">'+Object.entries(realtimeLabels).map(([k,label])=>field(label,r.summary[k],'summary.'+k)).join('')+'</div>';
 if(r.type==='realtime-competition')return competitionReview(r).replace('Target tháng','Target ngày').replace('Dự kiến</th>','Dự kiến ngày</th>');
 return '<div class="ocr-fields">'+field('Tổng số lượng',r.sales.totalQuantity,'sales.totalQuantity','number',true)+field('Tổng DT thực · triệu',r.sales.totalRevenue,'sales.totalRevenue')+'</div>'+r.sales.employees.map((e,i)=>'<details open class="ocr-more"><summary>'+esc(e.name)+'</summary><div class="ocr-fields">'+field('Mã nhân viên',e.id,`sales.employees.${i}.id`,'text')+field('Tên nhân viên',e.name,`sales.employees.${i}.name`,'text')+field('Số lượng',e.quantity,`sales.employees.${i}.quantity`,'number',true)+field('DT thực · triệu',e.revenue,`sales.employees.${i}.revenue`)+'</div><div class="ocr-fields">'+e.groups.map((g,j)=>field('Nhóm hàng',g.name,`sales.employees.${i}.groups.${j}.name`,'text')+field('Số lượng',g.quantity,`sales.employees.${i}.groups.${j}.quantity`,'number',true)+field('DT thực · triệu',g.revenue,`sales.employees.${i}.groups.${j}.revenue`)).join('')+'</div></details>').join('');
}
function previewURL(file){if(!previewURLs.has(file))previewURLs.set(file,URL.createObjectURL(file));return previewURLs.get(file);}
function renderReview(){const target=$('#ocr-review');if(!target)return;if(!results.length){target.innerHTML='';return;}for(const r of results)if(r.reviewFields?.length&&!r.warnings.includes('Một số ô cần đối chiếu ảnh gốc, được tô vàng để rà lại.'))r.warnings.push('Một số ô cần đối chiếu ảnh gốc, được tô vàng để rà lại.');const labels={'realtime-summary':'Realtime · tổng quan DTQĐ','realtime-sales':'Realtime · DT thực nhân viên','realtime-competition':'Realtime · thi đua ngày',health:'Hồ sơ sức khỏe',competition:'Thẻ thi đua',revenue:'Tỷ trọng doanh thu',unknown:'Chưa nhận dạng'};target.innerHTML=`<div class="section-title"><div><h2>Rà lại trước khi lên bảng</h2><p>Những ô trống chưa được đọc rõ. Có thể sửa trực tiếp.</p></div></div>${results.map((r,i)=>`<section class="ocr-result" data-result="${i}"><div class="ocr-result-head"><label class="ocr-keep"><input type="checkbox" data-keep="${i}" ${r.keep?'checked':''} ${r.type==='unknown'?'disabled':''}><span><strong>${esc(r.file.name)}</strong><small>${labels[r.type]}${r.confidence?` · Điểm OCR ${Math.round(r.confidence)}%`:''}</small></span></label><select data-result-store="${i}" aria-label="Siêu thị cho ${esc(r.file.name)}">${storeOptions(r.store)}</select></div>${r.type.startsWith('realtime-')?`<div class="ocr-date-row"><label>Ngày số liệu trong ảnh<input type="date" value="${esc(r.sourceDay||'')}" data-path="sourceDay"></label><label>Giờ cập nhật trong ảnh<input type="time" step="1" value="${esc(r.sourceTime||'')}" data-path="sourceTime"></label></div>`:''}${r.warnings?.length?`<div class="ocr-warnings">${r.warnings.map(x=>esc(x)).join(' · ')}</div>`:''}<div class="ocr-result-content">${r.type.startsWith('realtime-')?realtimeReview(r):r.type==='health'?healthReview(r):r.type==='competition'?competitionReview(r):r.type==='revenue'?revenueReview(r):'<p class="muted small">Ảnh này chưa có dữ liệu để áp dụng. Hãy chọn ảnh chụp đúng mẫu và rõ chữ hơn.</p>'}<details class="ocr-more"><summary>Xem ảnh và chữ đã nhận dạng</summary><img class="ocr-original" src="${previewURL(r.file)}" alt="Ảnh ${esc(r.file.name)}"><pre>${esc(r.text||'Chưa đọc được chữ.')}</pre></details></div></section>`).join('')}<div class="notice warning"><strong>Kiểm tra số liệu trước khi lưu</strong><p>Bộ đọc có thể nhầm dấu tiếng Việt, mã nhân viên và dấu thập phân. Ô vàng cần được đối chiếu ảnh gốc. Nếu đổi ngày sức khỏe, bảng chỉ giữ hồ sơ nhân viên được nhập cho ngày mới; không gộp với hồ sơ cũ.</p></div><label class="ocr-confirm"><input type="checkbox" id="review-confirm">Đã đối chiếu các số liệu đã chọn với ảnh gốc.</label><div class="ocr-apply-row"><button class="btn primary" id="apply-ocr" disabled>Áp dụng lên bảng</button><span id="ocr-apply-status" role="status"></span></div>`;for(const [i,r] of results.entries())for(const path of r.reviewFields||[]){const input=target.querySelector(`[data-result="${i}"] [data-path="${path}"]`);if(input){input.classList.add('ocr-uncertain');input.title='Kết quả đọc chưa chắc chắn. Cần đối chiếu ảnh gốc.';}}$('#review-confirm').addEventListener('change',e=>$('#apply-ocr').disabled=!e.target.checked);$('#apply-ocr').addEventListener('click',apply);}
dialog.addEventListener('input',e=>{const row=e.target.closest('[data-result]');if(!row||!e.target.dataset.path)return;const r=results[+row.dataset.result],parts=e.target.dataset.path.split('.'),key=parts.pop();let obj=r;for(const part of parts)obj=obj[part];let value=e.target.value.trim();if(e.target.type==='number')value=value===''?null:Number(value);else if(key==='id'||parts[0]==='revenueRows'&&key==='0')value=value||null;obj[key]=value;const confirm=$('#review-confirm');if(confirm){confirm.checked=false;$('#apply-ocr').disabled=true;}});
dialog.addEventListener('change',e=>{if(e.target.dataset.keep!==undefined)results[+e.target.dataset.keep].keep=e.target.checked;if(e.target.dataset.resultStore!==undefined)results[+e.target.dataset.resultStore].store=e.target.value;});
async function apply(){const chosen=results.filter(r=>r.keep&&r.type!=='unknown');const status=$('#ocr-apply-status');status.className='error-text';status.textContent='';if(!chosen.length){status.textContent='Chọn ít nhất một ảnh có dữ liệu.';return;}const snapshotDate=$('#ocr-snapshot-date').value,healthDate=$('#ocr-health-date').value;if(!snapshotDate||!healthDate){status.textContent='Chọn ngày ảnh báo cáo và ngày sức khỏe.';return;}if(healthDate>snapshotDate){status.textContent='Ngày sức khỏe không được sau ngày ảnh báo cáo.';return;}if(chosen.some(r=>!r.store)){status.textContent='Chọn siêu thị cho tất cả ảnh được áp dụng.';return;}if(chosen.some(r=>r.type==='revenue'&&!r.revenueRows.length||r.type==='competition'&&!r.programs.length)){status.textContent='Có ảnh chưa nhận được dòng dữ liệu. Bỏ chọn ảnh đó hoặc đọc lại.';return;}
 const next=JSON.parse(JSON.stringify(A.getData())),oldCompetitionDate=next.competitionAsOf||next.snapshotDate,health=chosen.filter(r=>r.type==='health');next.competitionAsOf=oldCompetitionDate;const newHealthDay=health.length&&healthDate!==next.healthAsOf;if(newHealthDay){next.employees=[];for(const s of next.stores)for(const k of Object.keys(s.benchmarks))s.benchmarks[k]=null;}const seen=new Set();
 try{for(const r of chosen){if(r.type.startsWith('realtime-')){if(!/^\d{4}-\d{2}-\d{2}$/.test(r.sourceDay)||!/^\d{2}:\d{2}(?::\d{2})?$/.test(r.sourceTime))throw Error('Nhập đúng ngày và giờ trong từng ảnh Realtime.');const asOf=r.sourceDay+'T'+r.sourceTime+(r.sourceTime.length===5?':00':'')+'+07:00',kind=r.type.slice('realtime-'.length),section=kind==='competition'?{asOf,rows:r.programs.map(p=>({key:p.key,name:p.name,unit:p.unit,actual:p.actual,target:p.target,completion:p.completion,forecast:null}))}:{...structuredClone(r[kind]),asOf};window.NCNRealtimeModel.mergeSection(next,r.store,kind,section);}
 else if(r.type==='health'){const e=JSON.parse(JSON.stringify(r.employees[0]));e.store=r.store;if(seen.has(e.id))throw Error(`Trùng mã ${e.id} trong lượt nhập. Chỉ chọn một ảnh cho mỗi nhân viên.`);seen.add(e.id);const old=A.getData().employees.find(x=>x.id===e.id);e.history=old?[...old.history]:[null,null,null,null,null,null];e.history[5]=e.revenue;const index=next.employees.findIndex(x=>x.id===e.id);if(index<0)next.employees.push(e);else next.employees[index]=e;next.healthAsOf=healthDate;next.elapsedDays=Number(healthDate.slice(-2));}
 else if(r.type==='competition'){if(oldCompetitionDate!==snapshotDate&&!chosen.some(x=>x!==r&&x.type==='competition'&&x.store===r.store)){next.programs=next.programs.filter(p=>p.store!==r.store);}for(const p0 of r.programs){const p={...p0,store:r.store,id:`${r.store}-${p0.key}`};if(p.target===null)p.completion=null;const ix=next.programs.findIndex(x=>x.id===p.id);if(ix<0)next.programs.push(p);else next.programs[ix]=p;}next.competitionAsOf=snapshotDate;const s=next.stores.find(x=>x.id===r.store);s.priorities=['Đối chiếu các chương trình vừa đọc, ưu tiên nhóm chưa đạt và nhóm cận đích.'];}
 else if(r.type==='revenue'){next.revenueRows[r.store]=JSON.parse(JSON.stringify(r.revenueRows));next.revenueAsOf=snapshotDate;}
 next.sources.push({file:r.sourceKey,name:`${r.type==='health'?'Sức khỏe · '+r.employees[0].name:r.type.startsWith('realtime-')?'Realtime · '+(r.type==='realtime-sales'?'DT thực':r.type==='realtime-summary'?'DT quy đổi':'Thi đua ngày'):r.type==='competition'?'Thi đua':'Doanh thu'} · ${next.stores.find(s=>s.id===r.store).name}`,store:r.store,employee:r.type==='health'?r.employees[0].id:null,asOf:r.type==='health'?`Đến hết ${healthDate}`:r.type.startsWith('realtime-')?`${r.sourceDay} ${r.sourceTime}`:`Ảnh ngày ${snapshotDate}`});}
 next.snapshotDate=chosen.some(r=>!r.type.startsWith('realtime-'))?snapshotDate:[next.snapshotDate,...chosen.map(r=>r.sourceDay)].filter(Boolean).sort().at(-1);next.notes=['Dữ liệu đã đọc từ ảnh và được người dùng rà lại trước khi áp dụng.','Các bảng có thể khác thời điểm: xem ngày sức khỏe và ngày thi đua ở từng phần.','Doanh thu nhóm hồ sơ chỉ gồm nhân viên có ảnh sức khỏe, không phải tổng siêu thị.','Dấu – được giữ là chưa có số liệu. Ảnh gốc mới chỉ lưu trên trình duyệt đã tải lên.'];A.validateSnapshot(next);$('#apply-ocr').disabled=true;status.className='muted small';status.textContent='Đang lưu ảnh và cập nhật bảng…';let imageSaved=true;for(const r of chosen){try{await putBlob(r.sourceKey,r.file);}catch{imageSaved=false;}}const saved=A.saveSnapshot(next);dialog.close();A.toast(saved&&imageSaved?'Đã cập nhật bảng từ các ảnh đã rà lại.':`Đã cập nhật bảng. ${!saved?'Chưa lưu được số liệu, hãy xuất bản dữ liệu. ':''}${!imageSaved?'Chưa lưu được ảnh gốc trên thiết bị.':''}`);}catch(err){status.className='error-text';status.textContent=err.message;$('#apply-ocr').disabled=false;}
}
dialog.addEventListener('close',()=>{if(busy)cancel();});
$('#open-photo-btn').addEventListener('click',()=>{$('#update-dialog').close();open();});
window.NCNOCR={open,sourceURL,resolveSources,prepare};
})();
