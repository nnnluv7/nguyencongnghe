import {copyAt} from '../ncn-direct/preview.js';
import {escapeHTML} from './core.js';

// Keep full dong amounts in the shared editor/CSV. Only the printed typography
// separates the final three digits, as on the user's yellow fan price boards.
export function fanPriceParts(value){
  const text=String(value??'').trim();
  if(!text)return {leading:'',suffix:''};
  if(!/^[\d.,\sđd₫]+$/i.test(text))return {leading:text,suffix:''};
  const digits=text.replace(/\D/g,'').replace(/^0+(?=\d)/,'');
  if(!digits)return {leading:text,suffix:''};
  const amount=digits.replace(/\B(?=(\d{3})+(?!\d))/g,'.');
  return digits.length>3?{leading:amount.slice(0,-4),suffix:amount.slice(-4)+'đ'}:{leading:amount,suffix:'đ'};
}

function priceTypography(value,scale=100){
  const parts=fanPriceParts(value),available=1030;
  const units=text=>[...text].reduce((width,ch)=>width+(/[.,]/.test(ch)?.25:/\d/.test(ch)?.52:.65),0);
  const suffix=82*scale/100,tailWidth=units(parts.suffix)*suffix+12;
  const large=Math.min(390*scale/100,(available-tailWidth)/Math.max(1,units(parts.leading)));
  const input=Math.min(240*scale/100,available/Math.max(1,units(String(value||''))));
  return {parts,large:Math.max(1,large).toFixed(2),suffix:suffix.toFixed(2),input:Math.max(1,input).toFixed(2)};
}
const textSize=(value,base,scale=100)=>Math.min(base*scale/100,1030/Math.max(1,String(value||'').length*.64));
function priceMarkup(value,scale,{placeholder=false}={}){
  const {parts,large,suffix}=priceTypography(value,scale);
  return `<span class="fan-price-display${placeholder?' fan-placeholder':''}" aria-hidden="true"><span class="fan-price-leading" style="font-size:${large}px">${escapeHTML(parts.leading|| (placeholder?'000':''))}</span><span class="fan-price-suffix" style="font-size:${suffix}px">${escapeHTML(parts.suffix|| (placeholder?'.000đ':''))}</span></span>`;
}
function decorateFrame(html,row,{examples,editable,copyIndex}){
  const value=row.values[3]||(!editable&&examples?fanA4Layout.fields[3].example:''),scale=row.scales[3]??100;
  html=html.replace('<!--fan-price-->',priceMarkup(value,scale,{placeholder:editable&&!value}));
  html=html.replace(/<input\b[^>]*class="fan-price-input"[^>]*>/,tag=>tag.replace(/\sstyle="[^"]*"/g,'').replace(/>$/,` style="font-size:${priceTypography(value,scale).input}px">`));
  for(const [index,name,base]of [[0,'fan-product',56],[1,'fan-model',52],[2,'fan-old-price',54]])html=html.replace(new RegExp('<input\\b[^>]*class="'+name+'"[^>]*>'),tag=>tag.replace(/\sstyle="[^"]*"/g,'').replace(/>$/,` style="font-size:${textSize(row.values[index],base,row.scales[index])}px">`));
  return editable?html.replace('<article class="fan-label">',`<article class="fan-label" data-fan-copy="${copyIndex}">`):html;
}
function syncPreview(doc,rows){
  for(const label of doc.querySelectorAll('[data-fan-copy]')){
    const {row}=copyAt(rows,Number(label.dataset.fanCopy)),value=row.values[3]||'',scale=row.scales[3]??100;
    const signature=JSON.stringify([value,scale]),display=label.querySelector('.fan-price-display');
    if(label.dataset.price!==signature){display.outerHTML=priceMarkup(value,scale,{placeholder:!value});label.dataset.price=signature;}
    label.querySelector('.fan-price-input').style.fontSize=priceTypography(value,scale).input+'px';
    // Long names/models remain inside the sheet while retaining the shared
    // per-field font controls and the exact input text.
    for(const [index,selector,base]of [[0,'.fan-product',56],[1,'.fan-model',52],[2,'.fan-old-price',54]]){
      const input=label.querySelector(selector);
      input.style.fontSize=textSize(row.values[index],base,row.scales[index])+'px';
    }
  }
}

export const fanA4Layout={
  id:'quat-gio-a4-vang',model:'quat-gio',size:'A4 ngang · 1 bảng giá/tờ',
  defaultPaper:'A4',defaultOrientation:'landscape',paperOrientations:{A4:'landscape'},papers:['A4'],perPage:1,
  contentClass:'fan-sheet',staticPage:false,titleSlot:null,titleURL:null,
  fields:[
    {label:'Tên sản phẩm',example:'QUẠT LỬNG ASIA',initial:'',required:true,fontSize:56},
    {label:'Model',example:'VY628890',initial:'',required:false,fontSize:52},
    {label:'Giá gốc',example:'900.000',initial:'',required:false,fontSize:54,inputMode:'numeric'},
    {label:'Giá bán',example:'490.000',initial:'',required:true,fontSize:240,inputMode:'numeric'}
  ],
  decorateFrame,syncPreview,
  prototype:`<article class="fan-label"><header class="fan-heading"><input type="text" class="fan-product" data-field="0" readonly aria-label="Tên sản phẩm"><input type="text" class="fan-model" data-field="1" readonly aria-label="Model"></header><input type="text" class="fan-old-price" data-field="2" readonly aria-label="Giá gốc"><div class="fan-price-wrap"><input type="text" class="fan-price-input" data-field="3" readonly aria-label="Giá bán"><!--fan-price--></div></article>`,
  css:`
  .ncn-sheet > .paper{inset:0;margin:0;width:100%;height:100%;transform:none}
  .fan-sheet{width:100%;height:100%;margin:0;padding:0;background:#fff000;color:#000}
  .fan-label{display:flex;flex-direction:column;align-items:stretch;width:100%;height:100%;padding:10mm 12mm 8mm;overflow:hidden;background:#fff000;color:#000;font-family:'Times New Roman',Times,serif;font-weight:700;text-align:center}
  .fan-label input[type=text]{display:block;width:100%;min-width:0;flex-shrink:0;margin:0;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;color:#000;font-family:inherit;font-weight:700;text-align:center;line-height:1.15}
  .fan-heading{display:flex;flex-direction:column;align-items:stretch;justify-content:center;min-height:42mm;flex:0 0 42mm}
  .fan-label input.fan-product{height:21mm;font-size:56px;text-transform:uppercase}
  .fan-label input.fan-model{height:20mm;font-size:52px;text-transform:uppercase}
  .fan-label input.fan-old-price{height:21mm;font-size:54px;text-decoration:line-through;text-decoration-thickness:2px}
  .fan-price-wrap{position:relative;display:flex;align-items:center;justify-content:center;flex:1;min-width:0;min-height:0}
  .fan-price-display{display:flex;align-items:baseline;justify-content:center;gap:1mm;width:100%;max-width:100%;white-space:nowrap;line-height:1;font-weight:700;letter-spacing:-.025em}
  .fan-price-leading{font-size:390px}.fan-price-suffix{font-size:82px;letter-spacing:-.03em}
  .fan-label input.fan-price-input{display:none;position:absolute;inset:0;z-index:2;width:100%;height:100%;font-size:240px}
  @media screen{
    [data-fan-copy] input.fan-price-input{display:block;color:transparent;caret-color:transparent}
    [data-fan-copy] input.fan-price-input[data-ncn-active]:not(:focus){background-color:transparent!important}
    [data-fan-copy] .fan-price-input::placeholder{color:transparent!important;opacity:0!important}
    [data-fan-copy] .fan-price-input:focus{color:#000;caret-color:#000}
    [data-fan-copy] .fan-price-wrap:focus-within .fan-price-display{visibility:hidden}
    .fan-placeholder{opacity:.45}
  }
  @media print{.fan-label input.fan-price-input{display:none!important}.fan-price-display{visibility:visible!important}}
  `
};

export function withFanPriceTemplate(data){
  const model={id:'quat-gio',name:'QUẠT GIÓ · BẢNG GIÁ VÀNG',group:'giam-gia',industry:'QG',size:'A4 ngang',small:false,
    note:'Nền vàng, giá gốc gạch ngang, giá bán lớn. Nhập giá đầy đủ, ví dụ 490.000.',
    thumbnail:'/assets/ncn-popup/media/quat-gio-a4-vang.svg',cover:'/assets/ncn-popup/media/quat-gio-a4-vang.svg',
    variants:[{layout:fanA4Layout.id,size:fanA4Layout.size}]};
  const industries=data.industries.some(item=>item.id==='QG')?data.industries:[...data.industries.slice(0,-1),{id:'QG',name:'Quạt Gió'},...data.industries.slice(-1)];
  const models=data.models.some(item=>item.id===model.id)?data.models:[...data.models,model];
  const layouts=data.layouts.some(item=>item.id===fanA4Layout.id)?data.layouts:[...data.layouts,fanA4Layout];
  return industries===data.industries&&models===data.models&&layouts===data.layouts?data:{...data,industries,models,layouts};
}
