import {createTetRenderer} from './templates.js';
import {copyAt} from '../ncn-direct/preview.js';
export {parseCSV} from '../ncn-popup/core.js';

export const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().trim();
const engine=createTetRenderer(),MM=96/25.4;
export const programmes=engine.programmes;
export const presets=engine.presets;
export const presetNames=engine.presetNames;
export const defaults={mode:'color',cut:true,from:'',to:'',hdr:'red',showStrip:true,giamNgay:false,stripTxt:engine.defaults.stripTxt,daiFmt:'k',chain:'tgdd',kind:'pct',pmhChain:'dmx'};
export const groups=[{id:'gia',name:'Tem & bảng giá'},{id:'khac',name:'Chương trình'},{id:'tt',name:'Trang trí Tết'}];
const variants={
 st_oct:[['93','9,3 cm · 6 tem/A4',{octSize:'93'}],['140','14 cm · 2 tem/A4',{octSize:'140'}],['190','19 cm · 1 tem/A4',{octSize:'190'}]],
 c_ce:[['a4','A4 ngang',{ceSize:'a4'}],['a5','A5 ngang · 2 mẫu/A4',{ceSize:'a5'}]],
 c_dai:[['a4','Cho Popup A4 · 2 dải/A4',{daiSize:'a4'}],['a5','Cho Popup A5 · 5 dải/A4',{daiSize:'a5'}]],
 p_pmh:[['a4','A4 ngang',{pmhSize:'a4'}],['a5','A5 ngang · 2 mẫu/A4',{pmhSize:'a5'}],['a6','A6 dọc · 4 mẫu/A4',{pmhSize:'a6'}],['a7','A7 ngang · 8 mẫu/A4',{pmhSize:'a7'}]],
 tt_tet:[['10','10 cm · 6 hình/A4',{tetSize:'10'}],['14','14 cm · 2 hình/A4',{tetSize:'14'}],['19','19 cm · 1 hình/A4',{tetSize:'19'}]]
};
const field=(key,label,initial='',extra={})=>({key,label,initial,example:initial,fontSize:16,maxLength:160,...extra});
function fieldsFor(model){
 if(model.use==='rows')return [
  field('ten','Tên sản phẩm','',{example:'TÊN SẢN PHẨM',required:!model.noProgramme,hidden:model.noProgramme}),
  field('goc','Giá gốc','',{example:'12.990.000',inputMode:'numeric',hidden:model.noProgramme}),
  field('ban','Giá còn','',{example:'9.990.000',inputMode:'numeric',required:true}),
  field('kem','Ưu đãi riêng','',{example:'Để trống để dùng ưu đãi chung',hidden:model.noProgramme})
 ];
 if(model.use==='form')return [field('form.cat','Ngành hàng',presets.dt.cat,{multiline:true,hidden:model.id==='f_hex'}),field('form.label','Dòng trên mức giảm',presets.dt.label),field('form.num','Mức giảm',presets.dt.num,{required:true,inputMode:'decimal'}),field('form.foot','Điều kiện áp dụng',presets.dt.foot,{hidden:model.id==='f_hex'})];
 if(model.use==='mua')return [field('mua','Dòng chính','MUA 2'),field('muaPct','Giảm (%)','10',{inputMode:'decimal',required:true})];
 if(model.use==='pmh')return [field('pmhVal','Trị giá phiếu mua hàng','',{example:'500.000 hoặc 1 TRIỆU'}),field('pmhItem','Mua sản phẩm','',{example:'Để trống để ghi tay'})];
 if(model.use==='ce')return [field('ce','Nhóm hàng','MÁY GIẶT',{options:engine.ceGroups}),field('ceTxt','Dòng ưu đãi',engine.defaults.ceTxt,{maxLength:500,multiline:true})];
 const specific={
  tt_tet:[field('tetWord','Chữ trên mẫu','Tết',{options:['Tết','Xuân','Lộc','Phúc','Tài']})],
  tt_goc:[field('gocKind','Loại hoa','mai',{options:[['mai','Hoa mai'],['dao','Hoa đào']]})],
  tt_thuphap:[field('tpWord','Chữ thư pháp','Phúc',{options:engine.words})],
  tt_thiep:[field('cardTxt','Lời chúc',engine.cardGreeting,{multiline:true,maxLength:1000}),field('cardFrom','Ký tên','')],
  tt_lixiloc:[field('luckStart','Số bắt đầu','1',{inputMode:'numeric'})],
  tt_co:[field('flagTxt','Chữ trên dây cờ','CHÚC MỪNG NĂM MỚI',{maxLength:160})],
  tt_vienke:[field('shelfTxt','Chữ trên viền kệ','CHÚC MỪNG NĂM MỚI 2027')]
 };
 return specific[model.id]||[];
}

export const models=engine.models.sort((a,b)=>groups.findIndex(g=>g.id===a.group)-groups.findIndex(g=>g.id===b.group)).map(model=>({...model,thumbnail:'/assets/ncn-tet/thumbnails/'+model.id+'.webp',variants:(variants[model.id]||[['default',model.size,{}]]).map(([id,size,options])=>({id:model.id+'-'+id,size,options}))}));
export function layoutFor(modelId,variantId){
 const model=models.find(m=>m.id===modelId);if(!model)throw Error('Mẫu Tết không tồn tại.');
 const variant=model.variants.find(v=>v.id===variantId)||model.variants[0],dimensions=engine.describe(modelId,variant.options);
 const layout={...model,id:variant.id,modelId:model.id,variant,fields:fieldsFor(model),dimensions,perPage:dimensions.grid[0]*dimensions.grid[1]};
 layout.syncPreview=(doc,rows)=>syncPricePreview(doc,rows,layout);return layout;
}
export function paperSize(layout){return layout.dimensions.page==='L'?{w:297,h:210,orientation:'landscape'}:{w:210,h:297,orientation:'portrait'};}
export function defaultRow(layout,id='row-1'){return {id,qty:layout.letterItems?1:layout.perPage,values:layout.fields.map(f=>f.initial),scales:layout.fields.map(()=>100)};}
export function normalizeRows(layout,rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>1500)throw Error('Cần có ít nhất một nội dung để in.');
 const normalized=rows.map((row,i)=>{
  const qty=Number(row.qty);if(!Number.isSafeInteger(qty)||qty<1||qty>1500)throw Error('Nội dung '+(i+1)+': số lượng phải từ 1 đến 1500.');
  return {id:String(row.id||'row-'+(i+1)),qty,values:layout.fields.map((f,k)=>{
   const value=String(row.values?.[k]??f.initial??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,f.maxLength||160);
   if(f.options&&!f.options.some(option=>(Array.isArray(option)?option[0]:option)===value))throw Error(f.label+': lựa chọn chưa hợp lệ.');
   if(f.key==='luckStart'&&!/^\d{1,8}$/.test(value))throw Error('Số bắt đầu: nhập từ 1 đến 8 chữ số.');
   return value;
  }),scales:layout.fields.map((_,k)=>{
   const scale=Number(row.scales?.[k]??100);if(!Number.isFinite(scale)||scale<20||scale>200)throw Error('Cỡ chữ phải từ 20% đến 200%.');return scale;
  })};
 });
 if(normalized.reduce((n,row)=>n+row.qty,0)>1500)throw Error('Mỗi lượt in tối đa 1500 mẫu.');
 return normalized;
}
export function validateRows(layout,rows){
 const checked=normalizeRows(layout,rows);
 for(const [r,row]of checked.entries())for(const [i,f]of layout.fields.entries())if(f.required&&!row.values[i].trim())throw Error('Nội dung '+(r+1)+': anh chưa nhập “'+f.label+'”.');
 if(layout.use==='rows')for(const row of checked)for(const i of [1,2]){
  const value=row.values[i].trim();if(!value)continue;
  const digits=value.replace(/[.,\sđd₫]/gi,'');
  if(!/^\d{1,15}$/.test(digits)||!Number.isSafeInteger(Number(digits)))throw Error(layout.fields[i].label+': nhập giá bằng số, ví dụ 9.990.000.');
 }
 return checked;
}
function stateFor(layout,row,settings={}){
 const clean={...engine.defaults,...defaults,mode:settings.mode==='bw'?'bw':'color',cut:settings.cut!==false,showStrip:settings.showStrip!==false,giamNgay:settings.giamNgay===true,
  from:/^\d{4}-\d{2}-\d{2}$/.test(settings.from||'')?settings.from:'',to:/^\d{4}-\d{2}-\d{2}$/.test(settings.to||'')?settings.to:'',
  hdr:settings.hdr==='gold'?'gold':'red',stripTxt:String(settings.stripTxt??defaults.stripTxt).slice(0,500),nhan:String(settings.nhan||'').slice(0,160),daiFmt:settings.daiFmt==='d'?'d':'k',pmhChain:settings.pmhChain==='tgdd'?'tgdd':'dmx',
  form:{...engine.defaults.form,chain:settings.chain==='dmx'?'dmx':'tgdd',kind:settings.kind==='trieu'?'trieu':'pct'},...layout.variant.options};
 for(const [i,f]of layout.fields.entries()){
  if(f.key.startsWith('form.'))clean.form[f.key.slice(5)]=row.values[i];else if(layout.use!=='rows')clean[f.key]=row.values[i];
 }
 return clean;
}
export function expandedCopies(layout,rows,settings={}){
 const checked=normalizeRows(layout,rows),copies=[];
 for(const row of checked){
  const state=stateFor(layout,row,settings),letters=layout.letterItems?engine.letters(state):null;
  for(let repeat=0;repeat<row.qty;repeat++){
   if(letters)for(const letter of letters)copies.push({row,state,data:letter});
   else copies.push({row,state,data:layout.use==='rows'?{ten:row.values[0],goc:row.values[1],ban:row.values[2],kem:row.values[3]}:{i:repeat}});
   if(copies.length>1500)throw Error('Mỗi lượt in tối đa 1500 mẫu.');
  }
 }
 if(Math.ceil(copies.length/layout.perPage)>300)throw Error('Mỗi lượt in tối đa 300 tờ.');
 return copies;
}
function scopeSVG(html,index){
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 for(const id of new Set(ids))html=html.replaceAll('id="'+id+'"','id="tet-'+index+'-'+id+'"').replaceAll('url(#'+id+')','url(#tet-'+index+'-'+id+')').replaceAll('href="#'+id+'"','href="#tet-'+index+'-'+id+'"');
 return html;
}
function scaleFields(html,row){
 return html.replace(/<span data-tet-field="(\d)">/g,(tag,index)=>tag.replace('>',` style="font-size:${row.scales[Number(index)]??100}%">`));
}
export function renderCell(layout,row,{settings={},index=0}={}){
 const state=stateFor(layout,row,settings),letters=layout.letterItems?engine.letters(state):null;
 const data=letters?(letters[index%letters.length]||{ch:'',i:index}):layout.use==='rows'?{ten:row.values[0],goc:row.values[1],ban:row.values[2],kem:row.values[3]}:{i:index};
 return scopeSVG(scaleFields(engine.render(layout.modelId,state,data,index),row),index);
}

export function renderDocument(layout,rows,{settings={},fontCSS='',preview=false,editable=false,pageIndex=0,pageLimit=300,title='Tết Giảm Sốc 2027 · nguyencongnghe.com',assets={}}={}){
 const copies=expandedCopies(layout,rows,settings),pages=Math.ceil(copies.length/layout.perPage),size=paperSize(layout),D=layout.dimensions;
 if(!copies.length)throw Error('Chưa có nội dung để in.');
 const start=preview?Math.max(0,Math.min(Number(pageIndex)||0,pages-1)):0,limit=Math.min(preview?pageLimit:300,pages-start);
 const pw=size.w*MM,ph=size.h*MM,[cols,countRows]=D.grid,scale=Math.min(1,pw/(cols*D.w),ph/(countRows*D.h));
 const cw=D.w*scale,ch=D.h*scale,left=(pw-cols*cw)/2,top=(ph-countRows*ch)/2;
 let body='';
 for(let p=start;p<start+limit;p++){
  let cells='';
  for(let k=0;k<layout.perPage;k++){
   const index=p*layout.perPage+k,copy=copies[index];
   const emptyPrice=copy&&layout.use==='rows'&&!copy.row.values.some(value=>value.trim());
   const content=copy&&(!emptyPrice||preview)?scopeSVG(scaleFields(engine.render(layout.modelId,copy.state,copy.data,index),copy.row),index):'';
   cells+='<div class="tet-cell'+(settings.cut!==false&&!D.noCut?' tet-cut':'')+'"'+(copy&&editable&&layout.use==='rows'?' data-tet-copy="'+index+'"':'')+' style="width:'+cw+'px;height:'+ch+'px"><div class="tet-art" style="transform:scale('+(scale*D.k)+')">'+content+'</div></div>';
  }
  body+='<section class="ncn-sheet" aria-label="Tờ '+(p+1)+'"><div class="tet-grid" style="left:'+left+'px;top:'+top+'px;grid-template-columns:repeat('+cols+','+cw+'px);grid-template-rows:repeat('+countRows+','+ch+'px)">'+cells+'</div></section>';
 }
 let fonts=fontCSS;for(const [url,data]of Object.entries(assets))fonts=fonts.replaceAll(url,data);
 if(/<\/style/i.test(fonts))throw Error('Phông chữ bản in chưa hợp lệ.');
 return '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHTML(title)+'</title><style>'+fonts+`
html{box-sizing:border-box;color-scheme:light}*,*::before,*::after{box-sizing:inherit}body{margin:0;background:#eef2f6;color:#000}
.ncn-sheet{width:${size.w}mm;height:${size.h}mm;background:#fff;position:relative;overflow:hidden;margin:0 auto 18px;break-after:page;page-break-after:always}.ncn-sheet:last-child{break-after:auto;page-break-after:auto}
.tet-grid{position:absolute;display:grid}.tet-cell{position:relative;overflow:hidden}.tet-cut{outline:1px dashed #9a9a9a;outline-offset:-.5px}.tet-art{position:absolute;left:0;top:0;transform-origin:0 0}
.tet-inline-input{font:inherit;color:inherit;line-height:inherit;letter-spacing:inherit;text-shadow:inherit;text-align:inherit;vertical-align:baseline;border:0;border-radius:0;background:transparent;padding:0;margin:0;outline:1px dashed #2869c655;max-width:100%;min-width:0;appearance:none;-webkit-appearance:none}.tet-inline-input:focus{outline:2px solid #2869c6;background:#eaf0ff}.tet-inline-input::placeholder{color:inherit;opacity:.5}
.tet-formatted-slot{position:relative;display:inline-block}.tet-formatted-slot .tet-inline-input{position:absolute;inset:0;width:100%!important;height:100%;color:transparent;caret-color:transparent;text-shadow:none}.tet-formatted-slot .tet-inline-input:focus{color:inherit;caret-color:#243dce}.tet-formatted-slot .tet-inline-input[data-ncn-active]:not(:focus){background:transparent!important}.tet-formatted-slot:focus-within .tet-formatted-price,.tet-formatted-slot:focus-within+span{visibility:hidden}.tet-formatted-price.is-empty{opacity:.45}
@page{size:A4 ${size.orientation};margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}@media print{body{background:#fff}.ncn-sheet{margin:0}.tet-inline-input{outline:0}.tet-inline-input::placeholder{color:transparent}}
</style></head><body>`+body+'</body></html>';
}
const previewCells=new WeakMap();
function syncPricePreview(doc,rows,layout){
 for(const cell of doc.querySelectorAll('[data-tet-copy]')){
  const index=Number(cell.dataset.tetCopy);let row;try{row=copyAt(rows,index).row;}catch{continue;}
  const signature=JSON.stringify([row.values,row.scales,layout.previewSettings]),changed=previewCells.get(cell)!==signature;
  let fresh;
  if(changed){fresh=doc.createElement('template');fresh.innerHTML=renderCell(layout,row,{settings:layout.previewSettings,index});previewCells.set(cell,signature);}
  if(fresh){
   const savings=cell.querySelector('[data-tet-savings]'),source=fresh.content.querySelector('[data-tet-savings]');
   if(savings&&source){savings.innerHTML=source.innerHTML;savings.setAttribute('style',source.getAttribute('style')||'');}
  }
  for(const slot of cell.querySelectorAll('[data-tet-field]')){
   const field=Number(slot.dataset.tetField);if(field>3)continue;
   slot.style.fontSize=(row.scales[field]??100)+'%';
   if(fresh){
    let source=fresh.content.querySelector('[data-tet-field="'+field+'"]')?.parentElement,target=slot.parentElement;
    while(source&&target){if(source.style.fontSize){target.style.fontSize=source.style.fontSize;break;}source=source.parentElement;target=target.parentElement;}
   }
   let input=slot.querySelector('input');
   if(!input){
    input=doc.createElement('input');input.type='text';input.className='tet-inline-input';input.dataset.ncnCopy=String(index);input.dataset.field=String(field);input.maxLength=160;input.autocomplete='off';input.setAttribute('aria-label',['Tên sản phẩm','Giá gốc','Giá còn','Ưu đãi riêng'][field]);
    input.placeholder=['TÊN SẢN PHẨM','000.000','000.000','Ưu đãi'][field];if(field===1||field===2)input.inputMode='numeric';slot.replaceChildren(input);
   }
   const value=row.values[field]||'';if(input.value!==value)input.value=value;
   const numeric=input.value||'000.000',width=[...numeric].reduce((n,ch)=>n+(/[.,\s]/.test(ch)?.3:.68),.1);
   input.style.width=(field===0||field===3)?'100%':Math.max(1,width)+'em';
   if(field===1||field===2){
    slot.classList.add('tet-formatted-slot');let mirror=slot.querySelector('.tet-formatted-price');
    if(!mirror){mirror=doc.createElement('span');mirror.className='tet-formatted-price';mirror.setAttribute('aria-hidden','true');slot.prepend(mirror);}
    if(fresh)mirror.textContent=fresh.content.querySelector('[data-tet-field="'+field+'"]')?.textContent||'';
    mirror.classList.toggle('is-empty',!value);
    const formatted=mirror.textContent||'',units=[...formatted].reduce((n,ch)=>n+(/\d/.test(ch)?.68:.3),0);
    input.style.fontSize=Math.min(1,units/Math.max(1,width))+'em';
   }
  }
 }
}
export function sampleCSV(layout){
 const indices=layout.fields.map((f,i)=>f.hidden?-1:i).filter(i=>i>=0),quote=value=>'"'+String(value).replace(/"/g,'""')+'"';
 return '\ufeff'+[indices.map(i=>layout.fields[i].label).concat('Số lượng'),indices.map(i=>layout.fields[i].example).concat('1')].map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n';
}
export function importTable(layout,table){
 if(!Array.isArray(table)||table.length<2)throw Error('Tệp cần có tiêu đề cột và ít nhất một nội dung.');
 const header=table[0].map(fold),aliases={'Tên sản phẩm':['ten san pham','model','san pham'],'Giá gốc':['gia goc','gia cu','gia niem yet'],'Giá còn':['gia con','gia ban','gia moi','gia khuyen mai'],'Ưu đãi riêng':['uu dai rieng','uu dai']};
 const index=layout.fields.map(f=>header.findIndex(h=>(aliases[f.label]||[fold(f.label)]).includes(h))),qtyIndex=header.findIndex(h=>['so luong','sl','so tem','so to'].includes(h));
 if(index.some((n,i)=>n<0&&layout.fields[i].required))throw Error('Thiếu cột bắt buộc. Anh tải tệp mẫu của mẫu đang chọn rồi nhập lại.');
 return validateRows(layout,table.slice(1).filter(row=>row.some(cell=>String(cell??'').trim())).map((row,i)=>({id:'import-'+i,qty:qtyIndex<0?1:Number(row[qtyIndex]||1),values:index.map((n,i)=>n<0?layout.fields[i].initial:String(row[n]??'')),scales:layout.fields.map(()=>100)})));
}
