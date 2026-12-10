import {create as createQR} from './qr-engine.js';
import {copyAt} from '../ncn-direct/preview.js?v=20261015-direct-1';

// One A4 sheet, six equal 105 × 99 mm labels.
const flower = `<svg class="tet-blossom" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><g fill="#fff" stroke="#000" stroke-width="1.25" stroke-linejoin="round">${[0,72,144,216,288].map(angle=>`<path d="M20 20C11 18 11 8 16 4C18 2 22 2 24 4C29 8 29 18 20 20Z" transform="rotate(${angle} 20 20)"/>`).join('')}<circle cx="20" cy="20" r="3.2"/></g><g fill="#000">${[0,72,144,216,288].map(angle=>`<circle cx="20" cy="15" r=".85" transform="rotate(${angle} 20 20)"/>`).join('')}</g></svg>`;
const cuts = '<svg class="tet-cut-guides" viewBox="0 0 210 297" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M105 0V297M0 99H210M0 198H210" fill="none" stroke="#000" stroke-width=".18" stroke-dasharray="1.4 1.1"/></svg>';
const qrCache=new Map();

function qrMarkup(value,{strict=true}={}) {
  const number=String(value??'');
  if(!number)return '';
  if(!/^\d{1,48}$/.test(number)){
    if(strict)throw new Error('Mã QR: anh chỉ nhập số, tối đa 48 chữ số.');
    return '<span class="tet-qr-error" role="status">Chỉ nhập số<br>(tối đa 48 số)</span>';
  }
  if(qrCache.has(number))return qrCache.get(number);
  // Numeric strings stay strings, including every leading zero. Four clear
  // modules around the symbol keep printed codes easy to scan after cutting.
  const {modules}=createQR(number,{errorCorrectionLevel:'M'}),size=modules.size;
  let path='';
  for(let y=0;y<size;y++){
    for(let x=0;x<size;){
      if(!modules.get(y,x)){x++;continue;}
      const start=x;
      while(x<size&&modules.get(y,x))x++;
      path+=`M${start+4} ${y+4}h${x-start}v1H${start+4}z`;
    }
  }
  const svg=`<svg class="tet-qr-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size+8} ${size+8}" shape-rendering="crispEdges" role="img" aria-label="Mã QR ${number}"><rect width="100%" height="100%" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
  if(qrCache.size>=128)qrCache.delete(qrCache.keys().next().value);
  qrCache.set(number,svg);return svg;
}

// Advance widths from the bundled mt2-mincap font. Leave room for bold strokes;
// longer actual prices shrink to fit instead of losing their last digits.
const advances=[.405762,.258789,.39502,.37207,.398926,.383789,.405762,.316895,.37207,.405762];
function priceSize(value,scale=100,{fontSize=112,available=368}={}) {
  let width=0;
  for(const ch of String(value??''))width+=/\d/.test(ch)?advances[Number(ch)]:ch==='.'||ch===','?.214844:ch==='đ'||ch==='d'?.361817:ch==='Đ'||ch==='D'?.434083:ch===' '?.203125:.8;
  return Math.min(fontSize*scale/100,width?available/width:fontSize*scale/100).toFixed(2);
}

function decorateFrame(html,row,{examples,editable,copyIndex},typography) {
  const number=row.values[2]||(!editable&&examples?tetPriceLayout.fields[2].example:'');
  html=html.replace('<!--tet-qr-->',qrMarkup(number,{strict:!editable}));
  html=html.replace(/<input\b[^>]*class="tet-price"[^>]*>/,tag=>tag.replace(/\sstyle="[^"]*"/g,'').replace(/>$/,` style="font-size:${priceSize(row.values[1],row.scales[1],typography)}px">`));
  return editable?html.replace('<article class="ncn-tet-label">',`<article class="ncn-tet-label" data-tet-copy="${copyIndex}">`):html;
}

function syncPreview(document,rows,typography) {
  document.querySelectorAll('[data-tet-copy]').forEach(label=>{
    const {row}=copyAt(rows,Number(label.dataset.tetCopy)),value=String(row.values[2]??'');
    const qr=label.querySelector('.tet-qr-code');
    if(qr.dataset.value!==value){qr.innerHTML=qrMarkup(value,{strict:false});qr.dataset.value=value;}
    label.querySelector('.tet-qr-number').setAttribute('aria-invalid',String(Boolean(value&&!/^\d{1,48}$/.test(value))));
    label.querySelector('.tet-price').style.fontSize=priceSize(row.values[1],row.scales[1],typography)+'px';
  });
}

export const tetPriceLayout = {
  id:'sam-tet-som-a4',model:'sam-tet-som',size:'A4 · 6 ô bằng nhau',
  defaultPaper:'A4',defaultOrientation:'portrait',papers:['A4'],perPage:6,
  contentClass:'ncn-tet-grid',staticPage:false,
  fields:[
    {label:'Tên sản phẩm',example:'TÊN SẢN PHẨM',initial:'',required:true,fontSize:18},
    {label:'Giá bán',example:'0.000.000',initial:'0.000.000',placeholder:'',required:true,fontSize:112},
    {label:'Số tạo mã QR',example:'000123456789',initial:'',placeholder:'Nhập số QR',inputMode:'numeric',maxLength:48,required:false,fontSize:9}
  ],
  decorateFrame,syncPreview,
  prototype:`<article class="ncn-tet-label">${cuts}<header class="tet-heading">${flower}<strong>SẮM TẾT SỚM</strong>${flower}</header><div class="tet-price-wrap"><input type="text" class="tet-price" data-field="1" readonly aria-label="Giá bán"></div><footer class="tet-footer"><div class="tet-qr-wrap"><div class="tet-qr-code"><!--tet-qr--></div><input type="text" class="tet-qr-number" data-field="2" inputmode="numeric" readonly aria-label="Số tạo mã QR"></div><div class="tet-product-wrap"><input type="text" class="tet-product" data-field="0" readonly aria-label="Tên sản phẩm"></div></footer></article>`,
  css:`
  .ncn-sheet > .paper{inset:0;left:0;top:0;margin:0;width:100%;height:100%;transform:none}
  .ncn-tet-grid{position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));width:100%;height:100%;padding:0;margin:0;background:#fff;color:#000}
  .ncn-tet-label{display:flex;flex-direction:column;min-width:0;min-height:0;padding:5.5mm 3mm 5mm;overflow:hidden;color:#000;background:#fff}
  .tet-heading{display:flex;align-items:center;justify-content:center;gap:1.25mm;min-height:15mm;flex:none;white-space:nowrap}
  .tet-heading strong{font-family:'UTM-Colossalis',Arial,sans-serif;font-size:47px;font-weight:400;line-height:1.1;white-space:nowrap;color:#000}
  .tet-blossom{display:block;flex:0 0 6.4mm;width:6.4mm;height:6.4mm;overflow:visible}
  .tet-price-wrap{display:flex;align-items:center;justify-content:center;flex:1;min-height:0;padding:2mm 0}
  .ncn-tet-label input[type=text]{display:block;min-width:0;width:100%;padding:0;margin:0;border:0;background:transparent;color:#000;box-shadow:none;outline:0;border-radius:0}
  .ncn-tet-label input.tet-price{height:39mm;font-family:'mt2-mincap','Arial Narrow',Arial,sans-serif;font-size:112px;font-weight:900;line-height:1;text-align:center;letter-spacing:-.4px;-webkit-text-stroke:.7px #000}
  .tet-footer{display:flex;align-items:flex-end;gap:4mm;min-height:23.5mm;flex:none}
  .tet-qr-wrap{display:flex;flex-direction:column;align-items:center;flex:0 0 20mm;width:20mm}
  .tet-qr-code{display:flex;align-items:center;justify-content:center;width:20mm;height:20mm}
  .tet-qr-svg{display:block;width:20mm;height:20mm}
  .ncn-tet-label input.tet-qr-number{height:3.5mm;font-family:Arial,sans-serif;font-size:9px;font-weight:400;line-height:1;text-align:center}
  .tet-product-wrap{display:flex;align-items:flex-end;justify-content:flex-end;min-width:0;min-height:9mm;flex:1}
  .ncn-tet-label input.tet-product{height:9mm;font-family:'Bai Jamjuree',Arial,sans-serif;font-size:18px;font-weight:600;line-height:1.5;text-align:right}
  .tet-cut-guides{position:absolute;inset:0;z-index:1;display:block;width:100%;height:100%;pointer-events:none}
  .ncn-tet-label:not(:first-child) .tet-cut-guides{display:none}
  @media screen{[data-tet-copy] .tet-qr-code:empty::before{content:'QR';font:12px Arial,sans-serif;color:#757b88;outline:1px dashed #3e55fa38;outline-offset:5mm}.tet-qr-error{font:9px/1.4 Arial,sans-serif;text-align:center;color:#b42318}}
  `
};

const halfTypography={fontSize:200,available:744};
const halfCuts='<svg class="tet-cut-guides" viewBox="0 0 210 297" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 148.5H210" fill="none" stroke="#000" stroke-width=".18" stroke-dasharray="1.4 1.1"/></svg>';

export const tetA5Layout = {
  ...tetPriceLayout,
  id:'sam-tet-som-a4-2-a5',model:'sam-tet-som-a5',size:'A4 · 2 ô A5 bằng nhau',perPage:2,
  contentClass:'ncn-tet-grid ncn-tet-grid--a5',
  fields:tetPriceLayout.fields.map((field,i)=>({...field,...(i===0?{fontSize:28}:i===1?{example:'00.000.000',initial:'00.000.000',fontSize:200}:{fontSize:11})})),
  decorateFrame:(html,row,options)=>decorateFrame(html,row,options,halfTypography),
  syncPreview:(document,rows)=>syncPreview(document,rows,halfTypography),
  prototype:tetPriceLayout.prototype.replace(cuts,halfCuts),
  css:tetPriceLayout.css+`
  .ncn-tet-grid--a5{grid-template-columns:minmax(0,1fr);grid-template-rows:repeat(2,minmax(0,1fr))}
  .ncn-tet-grid--a5 .ncn-tet-label{padding:7mm 6mm 6mm}
  .ncn-tet-grid--a5 .tet-heading{gap:2.5mm;min-height:28mm}
  .ncn-tet-grid--a5 .tet-heading strong{font-size:94px}
  .ncn-tet-grid--a5 .tet-blossom{flex-basis:12.8mm;width:12.8mm;height:12.8mm}
  .ncn-tet-grid--a5 input.tet-price{height:64mm;font-size:200px;letter-spacing:-.6px;-webkit-text-stroke:1px #000}
  .ncn-tet-grid--a5 .tet-footer{gap:5mm;min-height:34.5mm}
  .ncn-tet-grid--a5 .tet-qr-wrap{flex-basis:30mm;width:30mm}
  .ncn-tet-grid--a5 .tet-qr-code,.ncn-tet-grid--a5 .tet-qr-svg{width:30mm;height:30mm}
  .ncn-tet-grid--a5 input.tet-qr-number{height:4.5mm;font-size:11px}
  .ncn-tet-grid--a5 .tet-product-wrap{min-height:12mm}
  .ncn-tet-grid--a5 input.tet-product{height:12mm;font-size:28px}
  `
};

export function withTetPriceTemplate(data) {
  const model={
    id:'sam-tet-som',name:'SẮM TẾT SỚM · A4 ĐEN TRẮNG',group:'giam-gia',industry:'CHUNG',
    size:'A4',small:true,note:'6 ô bằng nhau, giá lớn, mã QR nhập riêng từng ô.',
    thumbnail:'/assets/ncn-popup/media/sam-tet-som.svg',
    variants:[{layout:tetPriceLayout.id,size:tetPriceLayout.size}]
  };
  const halfModel={
    ...model,id:'sam-tet-som-a5',name:'SẮM TẾT SỚM · A5 (2 Ô/A4)',
    note:'2 ô A5 nằm ngang, cắt đôi chính giữa tờ A4; QR riêng từng ô.',
    thumbnail:'/assets/ncn-popup/media/sam-tet-som-a5.svg',
    variants:[{layout:tetA5Layout.id,size:tetA5Layout.size}]
  };
  const models=[model,halfModel].filter(item=>!data.models.some(existing=>existing.id===item.id));
  const layouts=[tetPriceLayout,tetA5Layout].filter(item=>!data.layouts.some(existing=>existing.id===item.id));
  if(!models.length&&!layouts.length)return data;
  return {...data,models:[...models,...data.models],layouts:[...layouts,...data.layouts]};
}
