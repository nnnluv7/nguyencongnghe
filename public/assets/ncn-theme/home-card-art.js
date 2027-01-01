export const HOME_TOOL_PREVIEWS='/assets/ncn-theme/home-tool-previews-67f26e949a2a.webp';

// Reuse the former second Popup illustration for the seasonal print shortcut.
// These slots belong to tool IDs, independent of menu order and VIP visibility.
const slots={
  audio:0,cash:1,insurance:2,'lucky-wheel':3,sticker:4,
  'popup-a7':5,'tet-2027':6,sales:7,fifo:8,inventory:9,qr:10,
  decor:11,'ncn-arcade':12,'flappy-bird':13,event:14,gvgs:15,
  'ran-luot':16,'ca-lon-nuot-ca-be':17,pikachu:18,'xep-hinh':19,'ban-bong':20,
  'dao-vang':21,'ghep-khoi':22
};

export function homeCardArt(id){
  if(id==='customer-service')return '<div class="ncn-tool-art ncn-tool-art-customer" aria-hidden="true"><img src="/assets/ncn-customer/customer-service.webp" alt="" width="512" height="512" loading="lazy" decoding="async"></div>';
  if(id==='cash-fund')return '<div class="ncn-tool-art ncn-tool-art-cash-fund" aria-hidden="true" style="--ncn-tool-art-position:0% 0%"></div>';
  if(!Object.hasOwn(slots,id))return '';
  const slot=slots[id],column=slot%5,row=Math.floor(slot/5);
  return '<div class="ncn-tool-art" aria-hidden="true" style="--ncn-tool-art-position:'+
    (column*25)+'% '+(row*25)+'%"></div>';
}
