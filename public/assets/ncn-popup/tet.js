// One A4 sheet, six equal 105 × 99 mm labels. Existing popup layouts are untouched.
const flower = `<svg class="tet-blossom" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><g fill="#fff" stroke="#000" stroke-width="1.25" stroke-linejoin="round">${[0,72,144,216,288].map(angle=>`<path d="M20 20C11 18 11 8 16 4C18 2 22 2 24 4C29 8 29 18 20 20Z" transform="rotate(${angle} 20 20)"/>`).join('')}<circle cx="20" cy="20" r="3.2"/></g><g fill="#000">${[0,72,144,216,288].map(angle=>`<circle cx="20" cy="15" r=".85" transform="rotate(${angle} 20 20)"/>`).join('')}</g></svg>`;
const cuts = '<svg class="tet-cut-guides" viewBox="0 0 210 297" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M105 0V297M0 99H210M0 198H210" fill="none" stroke="#000" stroke-width=".18" stroke-dasharray="1.4 1.1"/></svg>';

export const tetPriceLayout = {
  id:'sam-tet-som-a4',model:'sam-tet-som',size:'A4 · 6 ô bằng nhau',
  defaultPaper:'A4',defaultOrientation:'portrait',papers:['A4'],perPage:6,
  contentClass:'ncn-tet-grid',staticPage:false,
  fields:[
    {label:'Tên sản phẩm',example:'TÊN SẢN PHẨM',initial:'',required:true,fontSize:18},
    {label:'Giá bán',example:'00.000.000đ',initial:'00.000.000đ',placeholder:'',required:true,fontSize:88}
  ],
  prototype:`<article class="ncn-tet-label">${cuts}<header class="tet-heading">${flower}<strong>SẮM TẾT SỚM</strong>${flower}</header><div class="tet-price-wrap"><input type="text" class="tet-price" data-field="1" readonly aria-label="Giá bán"></div><footer class="tet-product-wrap"><input type="text" class="tet-product" data-field="0" readonly aria-label="Tên sản phẩm"></footer></article>`,
  css:`
  .ncn-sheet > .paper{inset:0;left:0;top:0;margin:0;width:100%;height:100%;transform:none}
  .ncn-tet-grid{position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));width:100%;height:100%;padding:0;margin:0;background:#fff;color:#000}
  .ncn-tet-label{display:flex;flex-direction:column;min-width:0;min-height:0;padding:7mm 5mm 6mm;overflow:hidden;color:#000;background:#fff}
  .tet-heading{display:flex;align-items:center;justify-content:center;gap:2.5mm;min-height:11mm;flex:none;white-space:nowrap}
  .tet-heading strong{font-family:'UTM-Colossalis',Arial,sans-serif;font-size:29px;font-weight:400;line-height:1.3;white-space:nowrap;color:#000}
  .tet-blossom{display:block;flex:0 0 8mm;width:8mm;height:8mm;overflow:visible}
  .tet-price-wrap{display:flex;align-items:center;justify-content:center;flex:1;min-height:0;padding:2mm 0}
  .ncn-tet-label input[type=text]{display:block;min-width:0;width:100%;padding:0;margin:0;border:0;background:transparent;color:#000;box-shadow:none;outline:0;border-radius:0}
  .ncn-tet-label input.tet-price{height:30mm;font-family:'mt2-mincap','Arial Narrow',Arial,sans-serif;font-size:88px;font-weight:400;line-height:1;text-align:center;letter-spacing:-.4px}
  .tet-product-wrap{display:flex;align-items:flex-end;justify-content:flex-end;min-height:9mm;flex:none}
  .ncn-tet-label input.tet-product{height:9mm;font-family:'Bai Jamjuree',Arial,sans-serif;font-size:18px;font-weight:600;line-height:1.5;text-align:right}
  .tet-cut-guides{position:absolute;inset:0;z-index:1;display:block;width:100%;height:100%;pointer-events:none}
  .ncn-tet-label:not(:first-child) .tet-cut-guides{display:none}
  `
};

export function withTetPriceTemplate(data) {
  if(data.models.some(model=>model.id==='sam-tet-som'))return data;
  const model={
    id:'sam-tet-som',name:'SẮM TẾT SỚM · A4 ĐEN TRẮNG',group:'giam-gia',industry:'CHUNG',
    size:'A4',small:true,note:'6 ô bằng nhau, giá lớn và tên sản phẩm căn phải.',
    thumbnail:'/assets/ncn-popup/media/sam-tet-som.svg',
    variants:[{layout:tetPriceLayout.id,size:tetPriceLayout.size}]
  };
  return {...data,models:[model,...data.models],layouts:[tetPriceLayout,...data.layouts]};
}
