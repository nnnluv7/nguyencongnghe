import {models,groups,programmes,presets,presetNames,defaults,layoutFor,defaultRow,normalizeRows,validateRows,expandedCopies,paperSize,renderDocument,escapeHTML,fold,parseCSV,sampleCSV,importTable} from './core.js';
import {createDirectEditor} from '../ncn-direct/editor.js';
import {createCatalogueNavigation} from '../ncn-direct/catalogue-navigation.js';
import {printDocument} from '../ncn-direct/print.js';
import {loadSpreadsheet} from '../ncn-tool-resources.js';

const STORAGE='ncn-tet-workspace-v1',esc=escapeHTML;
export function createTetApp({app,doc=document,win=window,fetcher=fetch,fontCSS=''}){
 const $=id=>doc.getElementById(id),listeners=[],drafts=new Map(),fontCache=new Map();
 let model=null,layout=null,rows=[],selected=0,group='all',query='',previewIndex=0,serial=0,timer=null,saveTimer=null,printing=false,settings={...defaults};
 const listen=(node,event,fn)=>{node.addEventListener(event,fn);listeners.push(()=>node.removeEventListener(event,fn));};
 const status=(message='',error=false)=>{const node=$('st-status');node.textContent=message;node.hidden=!message;node.classList.toggle('st-error',error);};
 const attempt=fn=>event=>{try{fn(event);}catch(error){status(error.message,true);}};
 try{
  const saved=JSON.parse(win.localStorage.getItem(STORAGE)||'null');
  if(saved?.version===1){settings={...defaults,...saved.settings};for(const [id,draft]of Object.entries(saved.drafts||{}))if(models.some(m=>m.id===id))drafts.set(id,draft);}
 }catch{/* Storage is optional. Printing works in private browsing too. */}
 function snapshot(){if(model&&layout)drafts.set(model.id,{variant:layout.id,rows:structuredClone(rows),selected,previewIndex});}
 function save(){
  snapshot();win.clearTimeout(saveTimer);saveTimer=win.setTimeout(()=>{
   try{win.localStorage.setItem(STORAGE,JSON.stringify({version:1,settings,drafts:Object.fromEntries(drafts)}));}catch{}
  },200);
 }
 const selectedRow=()=>rows[selected];
 function catalogue(){
  const words=fold(query).split(/\s+/).filter(Boolean),matches=models.filter(m=>(group==='all'||m.group===group)&&words.every(word=>fold(m.name+' '+m.size+' '+groups.find(g=>g.id===m.group)?.name).includes(word)));
  $('st-result-count').textContent=matches.length+' / '+models.length+' mẫu';
  for(const button of $('st-groups').children)button.setAttribute('aria-pressed',String(button.dataset.group===group));
  $('st-cards').innerHTML=matches.map(m=>`<article class="st-card" data-card-model="${esc(m.id)}"><button type="button" class="st-card-preview" data-model="${esc(m.id)}" aria-label="Chọn mẫu ${esc(m.name)}"><span class="tet-card-image"><img src="${esc(m.thumbnail)}" alt="Mẫu ${esc(m.name)}" width="320" height="240" loading="lazy" decoding="async"></span><strong>${esc(m.name)}</strong><span class="tet-card-note">${esc(m.size)}</span></button><div class="st-card-sizes">${m.variants.map((v,i)=>`<button type="button" data-model="${esc(m.id)}" data-variant="${i}" aria-label="${esc(m.name)}: ${esc(v.size)}">${m.variants.length===1?'Chọn mẫu':esc(v.size)}</button>`).join('')}</div></article>`).join('')||'<p class="st-note">Không tìm thấy mẫu. Anh thử từ khóa khác hoặc chọn Tất cả.</p>';
 }
 function rowList(){
  $('st-row-list').innerHTML=rows.map((row,i)=>`<button type="button" data-row="${i}" aria-pressed="${i===selected}">${esc((row.values[0]||'Nội dung '+(i+1)).slice(0,30))} · ${row.qty} ${layout.letterItems?'bộ':'bản'}</button>`).join('');
  $('st-delete-row').disabled=rows.length===1;
 }
 function showFields(){
  if(!layout||!selectedRow())return;rowList();
  $('st-fields').innerHTML=layout.fields.map((field,i)=>{
   if(field.hidden)return '';
   const attrs=`id="st-field-${i}" data-field-index="${i}"`,value=selectedRow().values[i];
   let control;
   if(field.options)control=`<select ${attrs}>${field.options.map(o=>{const [key,label]=Array.isArray(o)?o:[o,o];return `<option value="${esc(key)}"${value===key?' selected':''}>${esc(label)}</option>`;}).join('')}</select>`;
   else if(field.multiline)control=`<textarea ${attrs} rows="3" maxlength="${field.maxLength}">${esc(value)}</textarea>`;
   else control=`<input ${attrs} type="text" value="${esc(value)}" placeholder="${esc(field.example||'')}" maxlength="${field.maxLength}"${field.inputMode?` inputmode="${field.inputMode}"`:''} autocomplete="off">`;
   const scale=layout.use==='rows'?`<span class="st-scale"><input type="number" min="20" max="200" step="5" value="${selectedRow().scales[i]}" data-scale-index="${i}" aria-label="Cỡ chữ ${esc(field.label)}, phần trăm">%</span>`:'';
   return `<label class="st-field" for="st-field-${i}">${esc(field.label)}${field.required?' *':''}<span class="st-input-pair">${control}${scale}</span></label>`;
  }).join('');
  for(const toggle of app.querySelectorAll('.ncn-font-toggle'))toggle.hidden=layout.use!=='rows';
  $('st-static-note').hidden=layout.fields.some(f=>!f.hidden);
  $('st-quantity').value=selectedRow().qty;
  $('tet-quantity-label').textContent=layout.letterItems?'Số bộ dây cờ':'Số bản của nội dung này';
 }
 function optionControl(key,label,values){return `<label class="st-field">${label}<select data-setting="${key}">${values.map(([value,text])=>`<option value="${esc(value)}"${String(settings[key])===value?' selected':''}>${esc(text)}</option>`).join('')}</select></label>`;}
 function options(){
  $('st-size').innerHTML=model.variants.map(v=>`<option value="${v.id}"${layout.id===v.id?' selected':''}>${esc(v.size)}</option>`).join('');$('st-size').disabled=model.variants.length===1;
  $('tet-mode').value=settings.mode;
  $('tet-paper').textContent='Giấy A4 '+(paperSize(layout).orientation==='landscape'?'ngang':'dọc')+' · '+layout.perPage+' mẫu/tờ';
  let html='';
  if(!model.deco&&!model.noProgramme)html+=`<div class="tet-option-grid"><label class="st-field">Từ ngày<input type="date" data-setting="from" value="${esc(settings.from||'')}"></label><label class="st-field">Đến ngày<input type="date" data-setting="to" value="${esc(settings.to||'')}"></label></div>`;
  if((model.use==='rows'&&!model.noProgramme)||model.use==='ce'){
   html+=`<label class="st-field">Chương trình gợi ý<select id="tet-programme"><option value="">Tự nhập nội dung</option>${[...new Set(programmes.map(p=>p.g))].map(name=>`<optgroup label="${esc(name)}">${programmes.filter(p=>p.g===name).map(p=>`<option value="${p.id}"${settings.programme===p.id?' selected':''}>${esc(p.name)}</option>`).join('')}</optgroup>`).join('')}</select></label><div id="tet-programme-lines"></div>`;
   if(model.use==='rows')html+=`<label class="tet-check"><input type="checkbox" data-setting="showStrip"${settings.showStrip?' checked':''}>Hiện dòng ưu đãi</label><label class="st-field">Ưu đãi chung<textarea rows="3" data-setting="stripTxt" maxlength="500">${esc(settings.stripTxt)}</textarea></label>`;
  }
  if(model.header){html+=optionControl('hdr','Nền tiêu đề',[['red','Đỏ'],['gold','Vàng']]);html+=`<label class="tet-check"><input type="checkbox" data-setting="giamNgay"${settings.giamNgay?' checked':''}>Hiện mức giảm tự tính từ giá gốc và giá còn</label>`;}
  if(model.category)html+=`<label class="st-field">Nhãn ngành hàng<input data-setting="nhan" value="${esc(settings.nhan||'')}" maxlength="160" placeholder="Ví dụ: TỦ LẠNH, QUẠT"></label>`;
  if(model.use==='form'){
   html+=`<label class="st-field">Chương trình có sẵn<select id="tet-preset"><option value="">Tự nhập</option>${Object.entries(presetNames).map(([key,name])=>`<option value="${key}">${esc(name)}</option>`).join('')}</select></label>`;
   html+=optionControl('chain','Chuỗi',[['tgdd','Thế Giới Di Động'],['dmx','Điện Máy Xanh']])+optionControl('kind','Đơn vị mức giảm',[['pct','%'],['trieu','TRIỆU']]);
  }
  if(model.use==='pmh')html+=optionControl('pmhChain','Chuỗi',[['dmx','Điện Máy Xanh'],['tgdd','Thế Giới Di Động']]);
  if(model.noProgramme)html+=optionControl('daiFmt','Kiểu giá',[['k','Dùng K (ví dụ 12.990K)'],['d','Dùng đồng (ví dụ 12.990.000Đ)']]);
  html+=`<label class="tet-check"><input type="checkbox" data-setting="cut"${settings.cut?' checked':''}>In đường cắt</label>`;
  $('tet-options').innerHTML=html;programmeLines();
  $('tet-import').hidden=layout.fields.filter(f=>!f.hidden).length===0;
 }
 function programmeLines(){
  const host=$('tet-programme-lines');if(!host)return;
  const programme=programmes.find(p=>p.id===settings.programme);
  host.innerHTML=programme?`<div class="tet-programme-lines">${programme.lines.map((line,i)=>`<label class="tet-check"><input type="checkbox" data-programme-line="${i}"${(settings.programmeLines||[]).includes(i)?' checked':''}><span>${esc(line.t)}${line.h?`<small>${esc(line.h)}</small>`:''}</span></label>`).join('')}${programme.note?`<p class="st-note">${esc(programme.note)}</p>`:''}</div>`:'';
 }
 function updatePreview(){
  if(!layout)return;
  try{
   rows=normalizeRows(layout,rows);const total=expandedCopies(layout,rows,settings).length,pages=Math.max(1,Math.ceil(total/layout.perPage));previewIndex=Math.max(0,Math.min(previewIndex,pages-1));
   const size=paperSize(layout),html=renderDocument(layout,rows,{settings,fontCSS,preview:true,editable:true,pageIndex:previewIndex,pageLimit:1,title:model.name+' · NCN'});
   layout.previewSettings={...settings};
   direct.render(html,{paperSize:size,pageIndex:previewIndex,pages,editable:layout.use==='rows',editHint:layout.use==='rows'?'Bấm vào tên hoặc giá trên mẫu để sửa riêng từng ô.':'Chỉnh nội dung ở bảng bên cạnh, sau đó bấm In ngay.'});
   $('st-summary').textContent=total+' mẫu · '+pages+' tờ A4 '+(size.orientation==='landscape'?'ngang':'dọc');
   $('st-preview-size').textContent='A4 '+(size.orientation==='landscape'?'ngang':'dọc')+' · '+layout.perPage+' mẫu/tờ';
   $('st-preview-note').textContent=layout.use==='rows'?'Ô chưa nhập là gợi ý, không in nội dung minh họa.':'Bản in giữ đúng kích thước mẫu; chỉnh nội dung ở phần Chỉnh nội dung.';
   if($('st-status').classList.contains('st-error'))status();save();
  }catch(error){status(error.message,true);}
 }
 function urlFor(source){const url=new URL(win.location.href);url.searchParams.set('mau',model.id);url.searchParams.set('co',layout.id);navigation.select(url,source);}
 function chooseModel(id,variantIndex=null,{scroll=true,source=null}={}){
  const next=models.find(m=>m.id===id);if(!next)throw Error('Mẫu Tết không tồn tại.');
  direct.flush();snapshot();model=next;const draft=drafts.get(id),variant=variantIndex===null?draft?.variant:model.variants[variantIndex]?.id;
  layout=layoutFor(id,variant);selected=0;previewIndex=0;
  try{rows=draft?normalizeRows(layout,draft.rows):[defaultRow(layout,'row-'+(++serial))];selected=Math.min(draft?.selected||0,rows.length-1);previewIndex=draft?.previewIndex||0;}catch{rows=[defaultRow(layout,'row-'+(++serial))];}
  $('st-model-title').textContent=model.name;$('st-model-group').textContent=groups.find(g=>g.id===model.group).name;
  urlFor(source);options();showFields();direct.open({scroll});updatePreview();status();
 }
 function download(contents,type,name){const url=win.URL.createObjectURL(new Blob([contents],{type})),link=doc.createElement('a');link.href=url;link.download=name;doc.body.append(link);link.click();link.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),30000);}
 async function inlineFonts(){
  const urls=[...new Set([...fontCSS.matchAll(/url\((\/assets\/ncn-tet\/fonts\/[^)]+)\)/g)].map(m=>m[1]))];
  return Object.fromEntries(await Promise.all(urls.map(async url=>{
   if(!fontCache.has(url))fontCache.set(url,(async()=>{const response=await fetcher(url);if(!response.ok)throw Error('Chưa tải được phông chữ bản in. Anh thử lại nhé.');const bytes=new Uint8Array(await response.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return 'data:font/woff2;base64,'+win.btoa(binary);})().catch(error=>{fontCache.delete(url);throw error;}));
   return [url,await fontCache.get(url)];
  })));
 }
 async function output({print=false}={}){
  if(printing||!layout)return;
  try{
   direct.flush();const jobLayout=layout,jobSettings={...settings},jobName=model.name,checked=normalizeRows(jobLayout,rows),filled=jobLayout.use==='rows'?checked.filter(row=>row.values.some(value=>value.trim())):checked;
   if(!filled.length)throw Error('Anh nhập tên sản phẩm và giá trước khi in.');validateRows(jobLayout,filled);
   if(jobSettings.from&&jobSettings.to&&jobSettings.from>jobSettings.to)throw Error('Ngày bắt đầu phải trước hoặc trùng ngày kết thúc.');
   printing=true;$('st-print').disabled=true;$('st-download').disabled=true;status('Đang chuẩn bị bản in…');
   const assets=await inlineFonts(),html=renderDocument(jobLayout,checked,{settings:jobSettings,fontCSS,assets,title:jobName+' · nguyencongnghe.com'});
   if(print){await printDocument(html,{title:jobName,doc,win});status('Chọn A4, lề Không, tỷ lệ 100% và bật Đồ họa nền.');}
   else{download(html,'text/html;charset=utf-8','tet-'+jobLayout.id+'.html');status('Đã tải bản in kèm phông chữ. Anh mở tệp và chọn In hoặc Lưu PDF.');}
   return html;
  }catch(error){status(error.message,true);return null;}
  finally{printing=false;$('st-print').disabled=false;$('st-download').disabled=false;}
 }
 const direct=createDirectEditor({app,frame:$('st-preview'),stage:$('st-preview-stage'),doc,win,getState:()=>({layout,rows}),onChange:(next,index)=>{rows=normalizeRows(layout,next);selected=index;showFields();save();},onSelect:index=>{selected=index;showFields();},onPage:index=>{previewIndex=index;updatePreview();},onPrint:()=>output({print:true}),onError:message=>status(message,true)});
 const navigation=createCatalogueNavigation({app,win,cards:$('st-cards'),workspace:$('st-workspace'),change:$('st-change-model'),search:$('st-search'),filters:()=>({group,query}),restoreFilters:state=>{group=state.group||'all';query=state.query||'';$('st-search').value=query;},renderCatalogue:catalogue,
  openFromURL:(url,options)=>{const chosen=models.find(m=>m.id===url.searchParams.get('mau'));if(!chosen)return false;const index=chosen.variants.findIndex(v=>v.id===url.searchParams.get('co'));chooseModel(chosen.id,index<0?null:index,options);return true;},
  closeModel:()=>{direct.flush();snapshot();save();win.clearTimeout(timer);model=null;layout=null;status();}
 });
 $('st-groups').innerHTML=[{id:'all',name:'Tất cả'},...groups].map(g=>`<button type="button" data-group="${g.id}" aria-pressed="${group===g.id}">${g.name}</button>`).join('');
 listen($('st-groups'),'click',event=>{const button=event.target.closest('[data-group]');if(button){group=button.dataset.group;catalogue();}});
 listen($('st-search'),'input',event=>{query=event.target.value;catalogue();});
 listen($('st-cards'),'click',attempt(event=>{const button=event.target.closest('[data-model]');if(button)chooseModel(button.dataset.model,button.dataset.variant===undefined?null:Number(button.dataset.variant),{source:button});}));
 listen($('st-row-list'),'click',attempt(event=>{const button=event.target.closest('[data-row]');if(button){selected=Number(button.dataset.row);previewIndex=Math.floor(rows.slice(0,selected).reduce((n,r)=>n+r.qty,0)/layout.perPage);showFields();updatePreview();}}));
 listen($('st-fields'),'input',attempt(event=>{const input=event.target;if(input.dataset.scaleIndex!==undefined)selectedRow().scales[Number(input.dataset.scaleIndex)]=Number(input.value);else{const index=Number(input.dataset.fieldIndex);if(!Number.isInteger(index))return;selectedRow().values[index]=input.value;}rowList();win.clearTimeout(timer);timer=win.setTimeout(updatePreview,160);save();}));
 listen($('st-quantity'),'input',attempt(()=>{selectedRow().qty=Number($('st-quantity').value);rowList();updatePreview();}));
 listen($('st-size'),'change',attempt(()=>{direct.flush();const previous=layout;layout=layoutFor(model.id,$('st-size').value);if(rows.length===1&&rows[0].qty===previous.perPage&&rows[0].values.every((value,i)=>value===previous.fields[i].initial))rows[0].qty=layout.perPage;previewIndex=0;options();showFields();urlFor();updatePreview();}));
 listen($('tet-mode'),'change',()=>{settings.mode=$('tet-mode').value;updatePreview();});
 listen($('tet-options'),'input',attempt(event=>{
  const input=event.target,key=input.dataset.setting;
  if(key){settings[key]=input.type==='checkbox'?input.checked:input.value;updatePreview();return;}
  if(input.id==='tet-programme'){
   settings.programme=input.value;const programme=programmes.find(p=>p.id===input.value);settings.programmeLines=programme?[...programme.sel]:[];
   if(programme){settings.from=programme.from;settings.to=programme.to;settings.stripTxt=programme.sel.map(i=>programme.lines[i].t).join(' · ');settings.showStrip=true;if(model.use==='ce'){if(layout.fields[0].options.includes(programme.nhan))selectedRow().values[0]=programme.nhan;selectedRow().values[1]=settings.stripTxt;}}
   options();showFields();updatePreview();return;
  }
  if(input.dataset.programmeLine!==undefined){
   const programme=programmes.find(p=>p.id===settings.programme);if(!programme)return;
   settings.programmeLines=[...$('tet-options').querySelectorAll('[data-programme-line]:checked')].map(el=>Number(el.dataset.programmeLine));settings.stripTxt=settings.programmeLines.map(i=>programme.lines[i].t).join(' · ');const common=$('tet-options').querySelector('[data-setting="stripTxt"]');if(common)common.value=settings.stripTxt;if(model.use==='ce'){selectedRow().values[1]=settings.stripTxt;showFields();}updatePreview();return;
  }
  if(input.id==='tet-preset'&&presets[input.value]){const preset=presets[input.value];settings.chain=preset.chain;settings.kind=preset.kind;layout.fields.forEach((f,i)=>{if(f.key.startsWith('form.'))selectedRow().values[i]=preset[f.key.slice(5)]??f.initial;});options();showFields();updatePreview();}
 }));
 listen($('st-add-row'),'click',attempt(()=>{const row=defaultRow(layout,'row-'+(++serial));row.qty=1;rows.push(row);selected=rows.length-1;showFields();updatePreview();}));
 listen($('st-duplicate'),'click',attempt(()=>{rows.push({...structuredClone(selectedRow()),id:'row-'+(++serial)});selected=rows.length-1;showFields();updatePreview();}));
 listen($('st-delete-row'),'click',attempt(()=>{if(rows.length>1){rows.splice(selected,1);selected=Math.min(selected,rows.length-1);showFields();updatePreview();}}));
 listen($('st-print'),'click',()=>output({print:true}));listen($('st-download'),'click',()=>output());
 listen($('st-sample'),'click',()=>download(sampleCSV(layout),'text/csv;charset=utf-8','mau-tet-'+model.id+'.csv'));
 listen($('st-file'),'change',async event=>{
  const file=event.target.files?.[0];if(!file)return;const target=layout;
  try{
   if(file.size>8*1024*1024)throw Error('Tệp tối đa 8 MB.');status('Đang đọc danh sách…');let table;
   if(/\.(xlsx|xls)$/i.test(file.name)){await loadSpreadsheet({doc,win});const workbook=win.XLSX.read(await file.arrayBuffer(),{type:'array'});table=win.XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]],{header:1,defval:'',raw:false});}
   else if(/\.tsv$/i.test(file.name))table=(await file.text()).replace(/^\ufeff/,'').split(/\r?\n/).filter(Boolean).map(line=>line.split('\t'));
   else table=parseCSV(await file.text());
   const imported=importTable(target,table);if(target!==layout)throw Error('Anh đã đổi mẫu trong lúc đọc file. Anh chọn lại file cho mẫu hiện tại.');
   rows=imported;selected=0;previewIndex=0;showFields();updatePreview();status('Đã nhập '+rows.length+' nội dung. Anh kiểm tra trước khi in.');
  }catch(error){status(error.message,true);}finally{event.target.value='';}
 });
 listen(win,'pagehide',()=>{snapshot();try{win.localStorage.setItem(STORAGE,JSON.stringify({version:1,settings,drafts:Object.fromEntries(drafts)}));}catch{}});
 navigation.start();app.dataset.ready='true';
 return {chooseModel,output,direct,getState:()=>({model,layout,rows,settings,previewIndex}),setRows:next=>{rows=normalizeRows(layout,next);selected=0;previewIndex=0;showFields();updatePreview();},destroy(){snapshot();navigation.destroy();direct.destroy();win.clearTimeout(timer);win.clearTimeout(saveTimer);listeners.forEach(remove=>remove());}};
}
if(typeof document!=='undefined'&&document.querySelector('[data-ncn-tet-app]')){
 const app=document.querySelector('[data-ncn-tet-app]');
 fetch('/assets/ncn-tet/fonts.css').then(response=>{if(!response.ok)throw Error('Chưa tải được phông chữ in.');return response.text();}).then(fontCSS=>{window.NCNTet=createTetApp({app,fontCSS});}).catch(error=>{const node=document.getElementById('st-status');node.hidden=false;node.textContent=error.message+' Anh tải lại trang rồi thử nhé.';});
}
