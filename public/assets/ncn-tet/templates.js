/* Tet print artwork and programme copy adapted from ntb-thietke.pages.dev/tet.
 * Original artwork: 27791 – NGUYỄN QUỐC DŨNG. Retrieved 01/01/2027.
 * Only print templates are retained; NCN owns the interface, drafts and print lifecycle.
 */
export function createTetRenderer(){

/* ======================= dữ liệu ======================= */
const PRESET={
  dt:{chain:'tgdd',cat:'ĐIỆN THOẠI, TABLET ANDROID,\nMÁY ĐỌC SÁCH',label:'GIẢM THÊM ĐẾN',kind:'pct',num:'10',foot:'ÁP DỤNG TRÊN GIÁ NIÊM YẾT'},
  lt:{chain:'tgdd',cat:'TOÀN BỘ LAPTOP WINDOWS,\nMÀN HÌNH, MÁY IN',label:'GIẢM THÊM TỪ 110.000 ĐẾN',kind:'trieu',num:'2.2',foot:'ÁP DỤNG KÈM KHUYẾN MÃI KHÁC'},
  pk:{chain:'tgdd',cat:'PHỤ KIỆN, ĐỒNG HỒ',label:'GIẢM THÊM ĐẾN',kind:'pct',num:'20',foot:'ÁP DỤNG KÈM KHUYẾN MÃI KHÁC'},
  dl:{chain:'dmx',cat:'ĐIỆN TỬ - ĐIỆN LẠNH',label:'GIẢM THÊM',kind:'pct',num:'10',foot:'TRÊN GIÁ SAU KHUYẾN MÃI, TRỪ SẢN PHẨM GIÁ SỐC'},
  gd:{chain:'dmx',cat:'GIA DỤNG',label:'GIẢM THÊM',kind:'pct',num:'10',foot:'TRÊN GIÁ SAU KHUYẾN MÃI, TRỪ SẢN PHẨM GIÁ SỐC'}
};
const PRESET_NAME={dt:'Điện thoại, tablet Android 10%',lt:'Laptop, màn hình, máy in 2.2 triệu',pk:'Phụ kiện, đồng hồ 20%',dl:'ĐMX điện tử – điện lạnh 10%',gd:'ĐMX gia dụng 10%'};
const PROGS=[{"g":"Thế Giới Di Động","id":"dt","name":"Điện thoại, tablet Android, máy đọc sách","nhan":"ĐIỆN THOẠI","from":"2027-01-01","to":"2027-02-08","ap":"15/12/2026 – 08/02/2027","note":"","sel":[0,1],"lines":[{"t":"TRẢ CHẬM 0% | TRẢ TRƯỚC 0Đ","h":""},{"t":"THU CŨ ĐỔI MỚI TRỢ GIÁ ĐẾN 5 TRIỆU","h":""},{"t":"SINH VIÊN GIẢM THÊM 8% KHI ĐĂNG KÝ UNI PASS","h":""}]},{"g":"Thế Giới Di Động","id":"lt","name":"Laptop","nhan":"LAPTOP","from":"2027-01-01","to":"2027-02-08","ap":"15/12/2026 – 08/02/2027","note":"2 ưu đãi học sinh – sinh viên không áp dụng đồng thời.","sel":[0,1],"lines":[{"t":"TẶNG KÈM MICROSOFT OFFICE","h":""},{"t":"TRẢ CHẬM 0% | TRẢ TRƯỚC 0Đ","h":""},{"t":"THU CŨ ĐỔI MỚI TRỢ GIÁ ĐẾN 3 TRIỆU","h":""},{"t":"SINH VIÊN ĐĂNG KÝ UNI PASS GIẢM THÊM 10% (TỐI ĐA 2 TRIỆU)","h":""},{"t":"HSSV, GIÁO VIÊN GIẢM THÊM 500K – 1 TRIỆU","h":""}]},{"g":"Thế Giới Di Động","id":"mh","name":"Màn hình, máy in, máy tính bộ","nhan":"MÀN HÌNH","from":"2027-01-01","to":"2027-02-08","ap":"15/12/2026 – 08/02/2027","note":"","sel":[0],"lines":[{"t":"THU CŨ ĐỔI MỚI MÀN HÌNH TRỢ GIÁ ĐẾN 500.000Đ","h":""},{"t":"MÁY TÍNH BỘ TẶNG KÈM MÀN HÌNH (TÙY MODEL)","h":""}]},{"g":"Thế Giới Di Động","id":"ap","name":"Apple: iPhone, iPad, MacBook, Watch, AirPods","nhan":"APPLE","from":"2027-01-01","to":"2027-02-08","ap":"15/12/2026 – 08/02/2027","note":"","sel":[0,1],"lines":[{"t":"TRẢ CHẬM 0% LÃI SUẤT","h":""},{"t":"THU CŨ ĐỔI MỚI TRỢ GIÁ ĐẾN 2 TRIỆU","h":"iPhone, iPad"},{"t":"SINH VIÊN GIẢM THÊM 3% QUA UNIPASS TRÊN APP QTV","h":""},{"t":"MUA IPHONE TẶNG PMH ĐẾN 1,5 TRIỆU MUA APPLE WATCH","h":""},{"t":"MUA IPHONE TẶNG PMH 1 TRIỆU MUA MACBOOK","h":""},{"t":"MUA IPHONE TẶNG PMH 500K MUA AIRPODS","h":""},{"t":"TẶNG OFFICE 365 HOẶC GIẢM 300K","h":"MacBook"},{"t":"TẶNG PMH 500K MUA CHUỘT, BÀN PHÍM APPLE","h":"MacBook"}]},{"g":"Thế Giới Di Động","id":"pk","name":"Phụ kiện, đồng hồ","nhan":"PHỤ KIỆN","from":"2027-01-01","to":"2027-02-08","ap":"15/12/2026 – 08/02/2027","note":"Mỗi dòng đi theo một nhóm hàng: chọn đúng dòng của nhóm đang in.","sel":[],"lines":[{"t":"HỌC SINH – SINH VIÊN GIẢM THÊM ĐẾN 10%","h":"Tai nghe"},{"t":"TRẢ CHẬM 0%","h":"Loa"},{"t":"TẶNG PMH ĐẾN 1 TRIỆU","h":"Đồng hồ thời trang"},{"t":"TẶNG PMH ĐẾN 500.000Đ","h":"Smartwatch"}]},{"g":"Thế Giới Di Động","id":"bh","name":"Bảo hành mở rộng, bảo hành rơi vỡ","nhan":"BẢO HÀNH","from":"2027-01-01","to":"2027-02-08","ap":"15/12/2026 – 08/02/2027","note":"","sel":[0],"lines":[{"t":"MUA KÈM BẢO HÀNH MỞ RỘNG GIẢM 20%","h":"Tivi, tủ lạnh, tủ đông, tủ mát"},{"t":"MUA KÈM BẢO HÀNH MỞ RỘNG GIẢM 15%","h":"Điện thoại, laptop, máy lạnh, máy lọc nước, máy giặt, máy sấy, máy rửa chén"},{"t":"BẢO HÀNH MỞ RỘNG IPHONE 18 PRO / PRO MAX GIẢM 25%","h":""},{"t":"BẢO HÀNH RƠI VỠ GIẢM 15%","h":""}]},{"g":"Điện Máy Xanh","id":"tv","name":"Tivi","nhan":"TIVI","from":"2027-01-01","to":"2027-02-08","ap":"15/12/2026 – 08/02/2027","note":"","sel":[0,1],"lines":[{"t":"TRẢ CHẬM 0% LÃI SUẤT – TRẢ TRƯỚC 0Đ","h":""},{"t":"100% TẶNG QUÀ (MÁY HÚT BỤI / BÌNH ĐUN / CHẢO)","h":""},{"t":"HÀNG ĐẶC QUYỀN TRẢ CHẬM 0% KỲ HẠN ĐẾN 18 THÁNG","h":""},{"t":"COMBO NHÀ MỚI: MUA TỪ 3 SẢN PHẨM GIẢM THÊM 10%","h":""}]},{"g":"Điện Máy Xanh","id":"tl","name":"Tủ lạnh, tủ đông","nhan":"TỦ LẠNH","from":"2027-01-01","to":"2027-02-05","ap":"15/12/2026 – 05/02/2027","note":"Quà bộ nồi áp dụng từ 04/01.","sel":[0,1],"lines":[{"t":"TRẢ CHẬM 0Đ – 0% 12 THÁNG","h":""},{"t":"TẶNG BỘ HỘP / BÌNH ĐUN / NỒI INOX / BỘ NỒI","h":""},{"t":"COMBO TIẾT KIỆM: MUA TỪ 3 SẢN PHẨM GIẢM THÊM 10%","h":""},{"t":"ĐỔI TRẢ MIỄN PHÍ 30 NGÀY","h":""}]},{"g":"Điện Máy Xanh","id":"mg","name":"Máy giặt, máy sấy, máy rửa chén","nhan":"MÁY GIẶT","from":"2027-01-01","to":"2027-02-08","ap":"15/12/2026 – 08/02/2027","note":"","sel":[0,1],"lines":[{"t":"TRẢ CHẬM 0% LÃI SUẤT – TRẢ TRƯỚC 0Đ","h":""},{"t":"100% QUÀ TẶNG HOẶC PHIẾU MUA HÀNG","h":""},{"t":"HÀNG ĐẶC QUYỀN: 4 NĂM BẢO HÀNH, 1 ĐỔI 1 TRONG 90 NGÀY (TÙY SẢN PHẨM)","h":""},{"t":"MÁY SẤY GIẢM ĐẾN 3 TRIỆU KHI MUA KÈM","h":""},{"t":"TẶNG PMH 1 – 2 TRIỆU MUA MÁY RỬA CHÉN KHI MUA KÈM CE + BẾP","h":""},{"t":"COMBO NHÀ MỚI: MUA TỪ 3 SẢN PHẨM GIẢM THÊM 10%","h":""}]},{"g":"Điện Máy Xanh","id":"tt","name":"Tiễn Táo – máy giặt, máy sấy, máy rửa chén (27/01 – 31/01)","nhan":"MÁY GIẶT","from":"2027-01-27","to":"2027-01-31","ap":"27/01 – 31/01/2027, tại cửa hàng","note":"","sel":[0],"lines":[{"t":"TIỄN TÁO GIẢM THÊM 10%","h":""}]},{"g":"Điện Máy Xanh","id":"ln","name":"Máy lọc nước","nhan":"MÁY LỌC NƯỚC","from":"2027-01-01","to":"2027-02-08","ap":"Ưu đãi Tết 2027, quà tặng tháng 1 – 2","note":"","sel":[0,1],"lines":[{"t":"BỎ MÁY CŨ GIẢM THÊM 1 – 3 TRIỆU","h":""},{"t":"TRẢ CHẬM 0% LÃI SUẤT, TRẢ TRƯỚC 0Đ, ĐẾN 12 THÁNG","h":""},{"t":"TẶNG CHẢO / TỦ LẠNH KHI MUA MÁY LỌC NƯỚC DỊP TẾT","h":""},{"t":"BẢO HÀNH 4 NĂM","h":""}]},{"g":"Điện Máy Xanh","id":"nc","name":"Nồi cơm","nhan":"NỒI CƠM","from":"2027-01-01","to":"2027-02-28","ap":"15/12/2026 – 28/02/2027","note":"","sel":[0],"lines":[{"t":"100% TẶNG QUÀ · TRẢ CHẬM 0%","h":""},{"t":"MUA TỪ 2 SẢN PHẨM GIẢM THÊM 15%","h":"Nồi cơm điện tử, cao tần"},{"t":"GIẢM THÊM 300K QUA APP QUÀ TẶNG VIP","h":"12 model chủ lực"},{"t":"TRỢ GIÁ ĐẾN 1,5 TRIỆU","h":""}]},{"g":"Điện Máy Xanh","id":"hb","name":"Hút bụi, robot hút bụi","nhan":"HÚT BỤI","from":"2027-01-01","to":"2027-02-28","ap":"15/12/2026 – 28/02/2027","note":"","sel":[0],"lines":[{"t":"TRẢ CHẬM 0%","h":""},{"t":"TẶNG PMH 500.000Đ MUA PHỤ KIỆN HÚT BỤI & NƯỚC LAU SÀN (TÙY MODEL)","h":""}]},{"g":"Điện Máy Xanh","id":"kk","name":"Máy lọc không khí","nhan":"LỌC KHÔNG KHÍ","from":"2027-01-01","to":"2027-02-28","ap":"15/12/2026 – 28/02/2027","note":"","sel":[0],"lines":[{"t":"TRẢ CHẬM 0%","h":""}]},{"g":"Điện Máy Xanh","id":"ha","name":"Máy hút ẩm, tủ sấy quần áo, quạt sưởi","nhan":"HÚT ẨM","from":"2027-01-01","to":"2027-02-28","ap":"15/12/2026 – 28/02/2027","note":"","sel":[0,1],"lines":[{"t":"BỘ ĐÔI HÚT ẨM + TỦ SẤY GIẢM THÊM 20%","h":""},{"t":"TRẢ CHẬM 0%","h":""}]},{"g":"Điện Máy Xanh","id":"bep","name":"Bếp, hút mùi (gia dụng lắp đặt)","nhan":"BẾP","from":"2027-01-01","to":"2027-02-28","ap":"15/12/2026 – 28/02/2027","note":"","sel":[0,1],"lines":[{"t":"BẾP ĐIỆN ÂM GIẢM THÊM 1 TRIỆU QUA APP QUÀ TẶNG VIP","h":""},{"t":"100% TẶNG BỘ NỒI · TRẢ CHẬM 0% ĐẾN 18 THÁNG","h":"Bếp điện âm"},{"t":"BẾP GA ÂM & HÚT MÙI: 100% TẶNG CHẢO · TRẢ CHẬM 0%","h":""},{"t":"COMBO NHÀ MỚI: MUA TỪ 3 SẢN PHẨM GIẢM THÊM 10%","h":""}]},{"g":"Điện Máy Xanh","id":"loa","name":"Loa","nhan":"LOA","from":"2027-01-01","to":"2027-02-08","ap":"15/12/2026 – 08/02/2027","note":"","sel":[0,1],"lines":[{"t":"TRẢ CHẬM 0% LÃI SUẤT – TRẢ TRƯỚC 0Đ","h":""},{"t":"TẶNG QUÀ MÁY HÚT BỤI, BÌNH ĐUN","h":""}]}];
const S={
  tpl:'st_oct',octSize:'93',ceSize:'a4',hdr:'red',nhan:'',giamNgay:false,showStrip:true,mode:'color',cut:true,copies:0,logo:null,logoMode:'text',from:'',to:'',stripTxt:'TRẢ CHẬM 0% | TRẢ TRƯỚC 0Đ',prog:'',progSel:[],
  form:{preset:'dt',...PRESET.dt},
  rows:[{ten:'TÊN SẢN PHẨM',goc:'',ban:'',sl:6,kem:''}],
  daiSize:'a4',tetSize:'10',tetWord:'Tết',gocKind:'mai',tpWord:'Phúc',cardFrom:'',luckStart:1,flagTxt:'CHÚC MỪNG NĂM MỚI',shelfTxt:'CHÚC MỪNG NĂM MỚI 2027',ce:'MÁY GIẶT',ceTxt:'TRẢ CHẬM 0% | TRẢ TRƯỚC 0Đ',quat:'QUẠT',amount:'5 TRIỆU',mua:'MUA 2',muaPct:'10',daiFmt:'k',pmhSize:'a5',pmhChain:'dmx',pmhVal:'',pmhItem:''
};

/* ======================= bảng màu ======================= */
const PC={bgRed:'#C8102E',bgGold:'#FFD54A',bgCream:'#FFF8E4',frame:'#C8102E',line:'#F6C343',txtRed:'#C8102E',onRed:'#FFD54A',onRedSoft:'#FFE9B0',onRedWhite:'#FFF6DC',
  ink:'#2B1A10',muted:'#6B5646',muted2:'#5A4636',price2:'#B0001A',sh:'#FFC72C',shW:'#FFFFFF',shDark:'#6B000F',sep:'transparent',edge:'transparent',
  pillR:'#C8102E',pillRt:'#FFD54A',pillG:'#FFD54A',pillGt:'#C8102E',box:'#C8102E',xanh:'#1565C0',tkBg:'#D0142C',tkRim:'#FFD54A',tkLab:'#FFFFFF',tkPrice:'#FFE14D',tkSh:'#6B000F'};
const PB={bgRed:'#FFFFFF',bgGold:'#FFFFFF',bgCream:'#FFFFFF',frame:'#000',line:'#000',txtRed:'#000',onRed:'#000',onRedSoft:'#000',onRedWhite:'#000',
  ink:'#000',muted:'#333',muted2:'#333',price2:'#000',sh:'#C4C4C4',shW:'#D6D6D6',shDark:'#C4C4C4',sep:'#000',edge:'#000',
  pillR:'#000',pillRt:'#FFF',pillG:'#FFF',pillGt:'#000',box:'#000',xanh:'#000',tkBg:'#FFFFFF',tkRim:'#000',tkLab:'#000',tkPrice:'#000',tkSh:'#C4C4C4'};
const LKC={
  A:{pt:'#B3001C',pm:'#8E0016',pb:'#62000D',rim:'#FFD23F',out:'#FFF3C4',dep:'#3D0008',ex:'#4A0009',orim:'#FFF3B0',ol:'#8E0016',g:['#FFF6B8','#FFE54F','#FFC400','#FF8A00'],
     r1:'#9E0018',r2:'#5C000C',rs:'#FFD23F',rsh:'#3D0008',rt:['#FFFFFF','#FFE8A0'],gb:['#FFF6B8','#FFE54F','#FF9A00'],bs:'#6B000F',
     mai:['#FFB300','#FFD84A','#FFF08A'],ms:'#E08A00',mc:'#E8590C',st:'#B22200',dao:['#F06292','#F8A5C2','#FFE3EE'],ds:'#D9487A',dc:'#FFD23F',br:'#7A3B12',sp:'#FFFFFF',sp2:'#FFE54F',shine:1},
  B:null,
  BW:{pt:'#FFFFFF',pm:'#FFFFFF',pb:'#F2F2F2',rim:'#FFFFFF',out:'#000000',dep:'#9E9E9E',ex:'#6F6F6F',orim:'#FFFFFF',ol:'#000000',g:['#FFFFFF','#F7F7F7','#E8E8E8','#D2D2D2'],
     r1:'#1A1A1A',r2:'#000000',rs:'#000000',rsh:'#9E9E9E',rt:['#FFFFFF','#FFFFFF'],gb:['#FFFFFF','#F2F2F2','#DDDDDD'],bs:'#000000',
     mai:['#FFFFFF','#FFFFFF','#FFFFFF'],ms:'#000000',mc:'#000000',st:'#000000',dao:['#FFFFFF','#FFFFFF','#FFFFFF'],ds:'#000000',dc:'#000000',br:'#000000',sp:'#000000',sp2:'#000000',shine:0}
};
LKC.B={...LKC.A,pt:'#FF3D2E',pm:'#E0101E',pb:'#B0001A',out:'#FFFFFF',dep:'#6E000E'};

/* ======================= tiêu đề TẾT GIẢM SỐC (SVG) ======================= */
let UID=0;
const f1=n=>Math.round(n*100)/100;
function petal(L,W){return `M0 0 C${f1(-W)} ${f1(-L*.28)} ${f1(-W*.85)} ${f1(-L)} 0 ${f1(-L)} C${f1(W*.85)} ${f1(-L)} ${f1(W)} ${f1(-L*.28)} 0 0 Z`}
function mai(cx,cy,r,rot,u,c,pink){
  const g=`url(#${pink?'d':'m'}${u})`,s=pink?c.ds:c.ms;let o='';
  for(let i=0;i<5;i++)o+=`<path d="${petal(r,r*.62)}" transform="rotate(${rot+i*72})" fill="${g}" stroke="${s}" stroke-width="${f1(Math.max(.6,r*.06))}"/>`;
  o+=`<circle r="${f1(r*.24)}" fill="${pink?c.dc:c.mc}"/>`;
  for(let i=0;i<5;i++){const a=(rot+36+i*72)*Math.PI/180;o+=`<circle cx="${f1(r*.38*Math.cos(a))}" cy="${f1(r*.38*Math.sin(a))}" r="${f1(r*.07)}" fill="${c.st}"/>`}
  return `<g transform="translate(${cx} ${cy})">${o}</g>`;
}
function spark(cx,cy,s,f){const k=s*.16;return `<path d="M${cx} ${cy-s} C${cx+k} ${cy-k} ${cx+k} ${cy-k} ${cx+s} ${cy} C${cx+k} ${cy+k} ${cx+k} ${cy+k} ${cx} ${cy+s} C${cx-k} ${cy+k} ${cx-k} ${cy+k} ${cx-s} ${cy} C${cx-k} ${cy-k} ${cx-k} ${cy-k} ${cx} ${cy-s} Z" fill="${f}"/>`}
function lkDefs(u,c,gy0,gy1,ry0,ry1,py0,py1){
  const s0=(gy0-4)/gy1,s1=gy0/gy1,s2=(gy0+.3*(gy1-gy0))/gy1,s3=s2+.015,op=c.shine?.75:0,op2=c.shine?.22:0,op3=c.shine?.55:0;
  const rad=(id,a)=>`<radialGradient id="${id}" cx=".5" cy=".9" r=".9"><stop offset="0" stop-color="${a[0]}"/><stop offset=".55" stop-color="${a[1]}"/><stop offset="1" stop-color="${a[2]}"/></radialGradient>`;
  return `<defs>
<linearGradient id="p${u}" gradientUnits="userSpaceOnUse" x1="0" y1="${py0}" x2="0" y2="${py1}"><stop offset="0" stop-color="${c.pt}"/><stop offset=".55" stop-color="${c.pm}"/><stop offset="1" stop-color="${c.pb}"/></linearGradient>
<linearGradient id="g${u}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${gy1}"><stop offset="0" stop-color="${c.g[0]}"/><stop offset=".4" stop-color="${c.g[1]}"/><stop offset=".62" stop-color="${c.g[2]}"/><stop offset="1" stop-color="${c.g[3]}"/></linearGradient>
<linearGradient id="s${u}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${gy1}"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="${f1(s0*1000)/1000}" stop-color="#fff" stop-opacity="0"/><stop offset="${f1(s1*1000)/1000}" stop-color="#fff" stop-opacity="${op}"/><stop offset="${f1(s2*1000)/1000}" stop-color="#fff" stop-opacity="${op2}"/><stop offset="${f1(s3*1000)/1000}" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="r${u}" gradientUnits="userSpaceOnUse" x1="0" y1="${ry0}" x2="0" y2="${ry1}"><stop offset="0" stop-color="${c.r1}"/><stop offset="1" stop-color="${c.r2}"/></linearGradient>
<linearGradient id="t${u}" gradientUnits="userSpaceOnUse" x1="0" y1="${ry0-14}" x2="0" y2="${ry1}"><stop offset=".2" stop-color="${c.rt[0]}"/><stop offset="1" stop-color="${c.rt[1]}"/></linearGradient>
<linearGradient id="b${u}" gradientUnits="userSpaceOnUse" x1="0" y1="${ry0-14}" x2="0" y2="${ry1}"><stop offset="0" stop-color="${c.gb[0]}"/><stop offset=".45" stop-color="${c.gb[1]}"/><stop offset="1" stop-color="${c.gb[2]}"/></linearGradient>
<linearGradient id="h${u}" gradientUnits="userSpaceOnUse" x1="0" y1="${ry0-14}" x2="0" y2="${ry1}"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".32" stop-color="#fff" stop-opacity="${op3}"/><stop offset=".5" stop-color="#fff" stop-opacity="${c.shine?.12:0}"/><stop offset=".52" stop-color="#fff" stop-opacity="0"/></linearGradient>
${rad('m'+u,c.mai)}${rad('d'+u,c.dao)}</defs>`;
}
function tetText(u,c,x,y,fs,tl){
  const a=`x="${x}" y="${y}" font-size="${fs}" textLength="${tl}" lengthAdjust="spacing" text-anchor="middle" font-family="'Baloo 2','Be Vietnam Pro',sans-serif" font-weight="800" rotate="-7 0 7" dy="4 -10 6" stroke-linejoin="round"`;
  return `<text ${a} fill="${c.ex}" stroke="${c.ex}" stroke-width="17" transform="translate(4 10)">TẾT</text><text ${a} fill="${c.orim}" stroke="${c.orim}" stroke-width="17">TẾT</text><text ${a} fill="${c.ol}" stroke="${c.ol}" stroke-width="9">TẾT</text><text ${a} fill="url(#g${u})">TẾT</text><text ${a} fill="url(#s${u})">TẾT</text>`;
}
function ribbon(u,c,x0,y0,x1,y1,n){const m=(y0+y1)/2,d=`M${x0} ${y0} L${x1} ${y0} L${x1-n} ${m} L${x1} ${y1} L${x0} ${y1} L${x0+n} ${m} Z`;
  return `<path d="${d}" transform="translate(3 6)" fill="${c.rsh}"/><path d="${d}" fill="url(#r${u})" stroke="${c.rs}" stroke-width="4" stroke-linejoin="round"/><path d="M${x0+n+6} ${y0+6} L${x1-n-6} ${y0+6}" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>`}
function ribText(u,c,x,y,fs){
  const a=`x="${x}" y="${y}" font-size="${fs}" text-anchor="middle" font-family="'Paytone One','Be Vietnam Pro',sans-serif" rotate="-5 3 -4 5 0 -4 5 -3" dy="2 -4 3 -3 2 2 -5 4" dx="0 0 0 0 0 ${Math.round(fs*.2)} 0 0" stroke-linejoin="round"`;
  return `<text ${a} fill="${c.rsh}" stroke="${c.rsh}" stroke-width="13" transform="translate(3 7)">GIẢM SỐC</text><text ${a} fill="${c.rs==='#000000'?'#FFFFFF':'#FFD23F'}" stroke="${c.rs==='#000000'?'#FFFFFF':'#FFD23F'}" stroke-width="13">GIẢM SỐC</text><text ${a} fill="${c.ol}" stroke="${c.ol}" stroke-width="6.5">GIẢM SỐC</text><text ${a}><tspan fill="url(#t${u})">GIẢM </tspan><tspan fill="url(#b${u})">SỐC</tspan></text><text ${a} fill="url(#h${u})">GIẢM SỐC</text>`;
}
function bolt(u,c,x,y,s){const k=f1(s/48),p='M18 0 L2 26 L13 26 L8 48 L28 18 L16 18 L22 0 Z';
  return `<g transform="translate(${x} ${y}) rotate(12) scale(${k})"><path d="${p}" transform="translate(2 4)" fill="${c.rsh}"/><path d="${p}" fill="url(#b${u})" stroke="${c.bs}" stroke-width="2.5" stroke-linejoin="round"/></g>`}
function lockup(width,scheme,kind){
  const bw=S.mode==='bw',c=bw?LKC.BW:LKC[scheme||'A'],u='k'+(++UID);let vw,vh,body,defs;
  const rects=(px0,py0,pw,ph,dy)=>`<rect x="${px0}" y="${py0}" width="${pw}" height="${ph}" rx="${ph/2}" transform="translate(0 ${dy})" fill="${c.dep}"/><rect x="${px0}" y="${py0}" width="${pw}" height="${ph}" rx="${ph/2}" fill="url(#p${u})" stroke="${c.out}" stroke-width="12"/><rect x="${px0}" y="${py0}" width="${pw}" height="${ph}" rx="${ph/2}" fill="none" stroke="${bw?'#FFFFFF':c.rim}" stroke-width="6"/><rect x="${px0+12}" y="${py0+12}" width="${pw-24}" height="${ph-24}" rx="${(ph-24)/2}" fill="none" stroke="${bw?'#000':'#fff'}" stroke-opacity=".35" stroke-width="1.6"/>`;
  if(kind!=='inline'){
    vw=400;vh=300;defs=lkDefs(u,c,74,186,222,276,52,202);
    body=rects(14,52,372,150,12)+(c.shine?`<path d="M54 74 Q200 56 346 74" stroke="#fff" stroke-opacity=".25" stroke-width="6" fill="none" stroke-linecap="round"/>`:'')
      +tetText(u,c,200,186,164,286)+ribbon(u,c,40,214,360,274,18)+ribText(u,c,198,264,56)+bolt(u,c,352,186,46)
      +`<path d="M2 30 C18 36 30 44 40 56 M22 38 C20 26 22 16 30 8" stroke="${c.br}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`
      +mai(42,58,16,10,u,c)+mai(30,10,10,30,u,c)+mai(12,38,8,0,u,c)+mai(384,150,14,20,u,c,1)+mai(396,124,8,0,u,c,1)
      +spark(330,30,11,c.sp)+spark(352,52,6,c.sp2)+spark(26,214,8,c.sp);
  }else{
    vw=640;vh=200;defs=lkDefs(u,c,62,160,78,142,40,172);
    body=rects(14,40,612,132,11)+tetText(u,c,168,160,146,256)+ribbon(u,c,306,78,636,142,18)+ribText(u,c,474,133,58)+bolt(u,c,612,30,40)
      +`<path d="M2 18 C16 24 26 32 34 44" stroke="${c.br}" stroke-width="3" fill="none" stroke-linecap="round"/>`
      +mai(36,46,15,10,u,c)+mai(14,22,9,30,u,c)+mai(596,178,12,20,u,c,1)+spark(300,36,10,c.sp)+spark(560,50,6,c.sp2);
  }
  const h=f1(width*vh/vw);
  return `<svg role="img" aria-label="Tết giảm sốc" width="${width}" height="${h}" viewBox="0 0 ${vw} ${vh}" style="display:block;overflow:visible;flex-shrink:0">${defs}${body}</svg>`;
}

/* ======================= mảnh ghép dùng chung ======================= */
const FF="font-family:'Be Vietnam Pro',sans-serif";
const esc=s=>String(s??'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const money=v=>{const d=String(v??'').replace(/\D/g,'');return d?Number(d).toLocaleString('vi-VN').replace(/,/g,'.')+'Đ':'000.000Đ'};
const ddmm=v=>{if(!v)return '00.00';const p=v.split('-');return p.length===3?`${p[2]}.${p[1]}`:v};
const DATE=()=>`TỪ ${ddmm(S.from)} ĐẾN ${ddmm(S.to)}`;
const DATE2=()=>`${ddmm(S.from)} - ${ddmm(S.to)}`;
const fitFs=(txt,base,baseLen,max)=>Math.min(max,Math.floor(base*baseLen/Math.max(1,String(txt).length)));
function timeline(fs,color){return `<div style="font-weight:600;font-size:${fs}px;color:${color};line-height:1.3;white-space:nowrap">THỜI GIAN ÁP DỤNG: <span style="font-weight:800">${ddmm(S.from)} – ${ddmm(S.to)}</span></div>`}
function price(txt,fs,color,shadow,sh=3,ls=-.5){return `<div style="font-weight:900;font-size:${fs}px;color:${color};line-height:1;white-space:nowrap;letter-spacing:${ls}px;text-shadow:${sh}px ${sh}px 0 ${shadow}">${esc(txt)}</div>`}
function gach(txt,fs,lfs,color,P){return `<div style="display:flex;align-items:baseline;gap:6px;white-space:nowrap"><span style="font-weight:700;font-size:${lfs}px;color:${color}">Giá gốc</span><span style="font-weight:800;font-size:${fs}px;color:${color};text-decoration:line-through;text-decoration-color:${P.txtRed};text-decoration-thickness:${Math.max(2,Math.floor(fs/10))}px">${esc(txt)}</span></div>`}
const kemTxt=d=>S.showStrip?String((d&&d.kem&&String(d.kem).trim())||S.stripTxt||'').trim():'';
const kemH=t=>{const ps=t.split(' · '),one=ps.length<2||t.length<=34,nw=x=>x.length<=46?`<span style="white-space:nowrap">${esc(x)}</span>`:esc(x);return one?ps.map(x=>x.length<=26?`<span style="white-space:nowrap">${esc(x)}</span>`:esc(x)).join(' · '):ps.map(nw).join('<br>')};
function strip(fs,bg,fg,border,pad='6px 10px',r=8,d,w=0){return stripT(kemTxt(d),fs,bg,fg,border,pad,r,w)}
function stripT(t,fs,bg,fg,border,pad='6px 10px',r=8,w=0){if(!t)return '';const nl=t.length>34?t.split(' · ').length:1;fs=Math.round(fs*(nl>=4?.64:nl===3?.78:1)*10)/10;return `<div class="fitp" data-w="${w}" data-min="${Math.max(9,Math.round(fs*.85))}" style="background:${bg};border:2px solid ${border||bg};border-radius:${r}px;padding:${pad};font-weight:900;font-size:${fs}px;color:${fg};line-height:1.2;max-width:100%;box-sizing:border-box;text-align:center;text-wrap:balance"><span data-tet-field="3">${kemH(t)}</span></div>`}
function number(kind,num,big,P,ratio=.46,sh=5){
  const base=`display:flex;align-items:baseline;justify-content:center;color:${P.txtRed};font-weight:900;line-height:1;white-space:nowrap;text-shadow:${sh}px ${sh}px 0 ${P.sh}`;
  if(kind==='trieu')return `<div style="${base}"><span style="font-size:${big}px;letter-spacing:${-Math.round(big*.03)}px">${esc(num)}</span><span style="font-size:${Math.round(big*.34)}px;margin-left:${Math.round(big*.06)}px">TRIỆU</span></div>`;
  return `<div style="${base}"><span style="font-size:${big}px;letter-spacing:${-Math.round(big*.03)}px">${esc(num)}</span><span style="font-size:${Math.round(big*ratio)}px">%</span></div>`;
}
function deco(w,style,flip){
  const bw=S.mode==='bw',h=Math.round(w*.75),c=bw?LKC.BW:LKC.A,u='dc'+(++UID),tr=flip?' transform="translate(64 0) scale(-1 1)"':'';
  return `<svg aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 64 48" style="${style}"><defs><radialGradient id="m${u}" cx=".5" cy=".9" r=".9"><stop offset="0" stop-color="${c.mai[0]}"/><stop offset=".55" stop-color="${c.mai[1]}"/><stop offset="1" stop-color="${c.mai[2]}"/></radialGradient></defs><g${tr}><path d="M62 4 C48 12 36 22 20 36 M40 20 C40 28 38 34 34 40" stroke="${c.br}" stroke-width="2" fill="none" stroke-linecap="round"/>${mai(20,36,8,10,u,c)}${mai(44,14,5.5,30,u,c)}<circle cx="34" cy="41" r="2.2" fill="${bw?'#000':'#F59F00'}"/></g></svg>`;
}
function logoSlot(w,h,fs,chain,P,extra=''){
  if(S.logoMode==='none')return `<div style="width:${w}px;height:${h}px;flex-shrink:0${extra}"></div>`;
  const box=`width:${w}px;height:${h}px;background:#fff;border:${S.mode==='bw'?'1.5px solid #000':'0'};border-radius:${Math.max(3,Math.floor(h/5))}px;display:flex;align-items:center;justify-content:center;flex-shrink:0;overflow:hidden${extra}`;
  if(S.logoMode==='img'&&S.logo)return `<div style="${box}"><img src="${S.logo}" alt="Logo" style="max-width:92%;max-height:86%;object-fit:contain"></div>`;
  const t=chain==='dmx'?`<span style="color:${P.ink}">Điện máy </span><b style="color:${P.xanh};font-weight:900">XANH</b>`:`<span style="color:${P.ink}">thegioididong</span>`;
  return `<div style="${box};font:italic 800 ${fs}px 'Be Vietnam Pro',sans-serif;letter-spacing:-.2px;white-space:nowrap">${t}</div>`;
}
const catHtml=(cat,fs,P)=>`<div style="font-weight:900;font-size:${fs}px;color:${P.ink};line-height:1.22;white-space:pre-line;text-wrap:balance">${esc(cat)}</div>`;
const footHtml=(t,fs,P)=>`<div style="font-weight:800;font-size:${fs}px;color:${P.ink};line-height:1.3;text-wrap:balance">${esc(t)}</div>`;

/* ---- giá: gạch giá + giá còn ---- */
const numOnly=v=>{const d=String(v??'').replace(/\D/g,'');return d?Number(d).toLocaleString('vi-VN').replace(/,/g,'.'):'000.000'};
const pEm=n=>{const d=(n.match(/\d/g)||[]).length,o=(n.match(/\./g)||[]).length;return d*.68+o*.3+.45};
const fitP=(n,avail,max)=>Math.max(10,Math.min(max,Math.floor(avail/pEm(n))));
function bigP(n,fs,color,sh,shc,w){return `<div class="fitp" data-w="${w||0}" style="font-weight:900;font-size:${fs}px;line-height:1;color:${color};white-space:nowrap;letter-spacing:-.02em;text-shadow:${sh}px ${sh}px 0 ${shc}"><span data-tet-field="2">${n}</span><span style="font-size:.55em;margin-left:.04em">Đ</span></div>`}
function gach2(n,fs,P,w){return `<div class="fitp" data-w="${w||0}" style="display:flex;align-items:baseline;gap:.3em;white-space:nowrap;color:${P.muted};font-weight:800;font-size:${fs}px;line-height:1.1"><span style="font-size:.5em;font-weight:700">Giá gốc</span><span style="text-decoration:line-through;text-decoration-color:${P.txtRed};text-decoration-thickness:${Math.max(2,Math.round(fs/9))}px"><span data-tet-field="1">${n}</span><span style="font-size:.6em">Đ</span></span></div>`}
function ticket(n,fs,labFs,P,bodyBg,o={}){
  const pad=o.pad||'8px 14px 10px',r=o.r||14,nt=o.notch||20,bw=o.border||3,inv=!!o.inv;
  const tb=inv?P.bgGold:P.tkBg,rim=inv?P.frame:P.tkRim,tl=inv?P.txtRed:P.tkLab,tp=inv?P.txtRed:P.tkPrice,ts=inv?(S.mode==='bw'?P.tkSh:'#FFFFFF'):P.tkSh;
  const notch=side=>`<span aria-hidden="true" style="position:absolute;${side}:${-nt/2-bw}px;top:50%;width:${nt}px;height:${nt}px;margin-top:${-nt/2}px;border-radius:50%;background:${bodyBg};border:${bw}px solid ${rim};clip-path:inset(0 ${side==='left'?'0 0 50%':'50% 0 0'})"></span>`;
  return `<div style="position:relative;align-self:stretch;margin:0 ${o.mx||0}px;background:${tb};border:${bw}px solid ${rim};border-radius:${r}px;padding:${pad};display:flex;flex-direction:column;align-items:center;gap:${o.gap||2}px">${notch('left')}${notch('right')}<div style="font-weight:900;font-size:${labFs}px;color:${tl};letter-spacing:.08em;line-height:1.1">CHỈ CÒN</div>${bigP(n,fs,tp,Math.max(2,Math.round(fs/22)),ts,o.w)}</div>`;
}
function giamRow(d,fs,P){const g=(+String(d.goc).replace(/\D/g,'')||0)-(+String(d.ban).replace(/\D/g,'')||0);if(!S.giamNgay)return '';
  return `<div data-tet-savings style="display:${g>0?'flex':'none'};align-items:center;gap:.4em;font-size:${fs}px"><span style="background:${P.pillR};color:${P.pillRt};font-weight:900;font-size:.62em;padding:.25em .6em;border-radius:.35em;line-height:1.2;white-space:nowrap">GIẢM NGAY</span><span style="font-weight:900;color:${P.txtRed};line-height:1;white-space:nowrap">${numOnly(Math.max(0,g))}<span style="font-size:.6em">Đ</span></span></div>`}
const tenH=t=>'<span data-tet-field="0">'+esc(t).replace(/(\S*[-\/]\S*)/g,'<span style="white-space:nowrap">$1</span>')+'</span>';
const nameFs=(t,base,len)=>String(t||'').length>len?Math.round(base*.82):base;
/* ===== TRANG TRÍ TẾT: hình cắt rời, vẽ bằng SVG ===== */
const DK={red:'#D8141C',red2:'#A50E15',redL:'#FF4B3A',gold:'#FFCB3D',gold2:'#F5A300',gold3:'#B97400',goldL:'#FFF0A6',cream:'#FFF7DE',ink:'#3A1A0A',pink:'#F58BB3',pink2:'#D93F78',green:'#3E9B45',green2:'#22702D',brown:'#6B3A1E',brown2:'#41210D'};
const dF=(n)=>Number(n.toFixed(1));
/* bộ màu dùng chung cho mọi hình */
const DDEFS=`<defs>
<linearGradient id="dgM" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#F29E00"/><stop offset=".5" stop-color="#FFD21F"/><stop offset="1" stop-color="#FFE97A"/></linearGradient>
<linearGradient id="dgP" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#DB3A77"/><stop offset=".5" stop-color="#F58BB3"/><stop offset="1" stop-color="#FFD9E7"/></linearGradient>
<radialGradient id="dgC" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#FFF6BF"/><stop offset=".45" stop-color="#FFD23A"/><stop offset="1" stop-color="#E39A00"/></radialGradient>
<linearGradient id="dgG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE27A"/><stop offset=".55" stop-color="#FFC21F"/><stop offset="1" stop-color="#D98C00"/></linearGradient>
<radialGradient id="dgR" cx=".45" cy=".4" r=".75"><stop offset="0" stop-color="#FF5A45"/><stop offset=".6" stop-color="#E0161D"/><stop offset="1" stop-color="#A50E15"/></radialGradient>
<linearGradient id="dgRL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EE2A26"/><stop offset="1" stop-color="#B10F16"/></linearGradient>
<linearGradient id="dgL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4FB14F"/><stop offset="1" stop-color="#23732F"/></linearGradient>
<linearGradient id="dgB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#45A84B"/><stop offset="1" stop-color="#1E6A2A"/></linearGradient>
<radialGradient id="dgF" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#FFE6CC"/><stop offset="1" stop-color="#F7C596"/></radialGradient>
</defs>`;
/* khung cắt: viền trắng + nét cắt đứt bên ngoài. sil = [[phần tử svg không màu, nét gốc, kín?],...] */
function dz(W,H,sil,art,pad=9){
  const ring=(w,col,dash)=>sil.map(([el,bw,closed])=>el.replace(/^<(\w+)/,`<$1 fill="${closed===false?'none':col}" stroke="${col}" stroke-width="${dF((bw||0)+w)}" stroke-linejoin="round" stroke-linecap="round"${dash?` stroke-dasharray="${dash}"`:''}`)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="display:block;overflow:visible${S.mode==='bw'?';filter:grayscale(1) contrast(1.05)':''}">${DDEFS}${ring(pad*2+2.4,'#8a8a8a','6 4')}${ring(pad*2,'#fff')}${art}</svg>`}
const dWrap=(W,H,svg)=>`<div style="width:${W}px;height:${H}px;display:flex;align-items:center;justify-content:center">${svg}</div>`;
/* --- cánh hoa --- */
const pMai=R=>`M0 0C${dF(-.62*R)} ${dF(-.16*R)} ${dF(-.76*R)} ${dF(-.97*R)} 0 ${dF(-R)}C${dF(.76*R)} ${dF(-.97*R)} ${dF(.62*R)} ${dF(-.16*R)} 0 0Z`;
const pDao=R=>`M0 0C${dF(-.62*R)} ${dF(-.12*R)} ${dF(-.84*R)} ${dF(-.9*R)} ${dF(-.26*R)} ${dF(-R)}Q${dF(-.07*R)} ${dF(-1.02*R)} 0 ${dF(-.85*R)}Q${dF(.07*R)} ${dF(-1.02*R)} ${dF(.26*R)} ${dF(-R)}C${dF(.84*R)} ${dF(-.9*R)} ${dF(.62*R)} ${dF(-.12*R)} 0 0Z`;
function dFlower(kind,cx,cy,R,rot=0){
  const mai=kind==='mai',pd=mai?pMai(R):pDao(R);
  let p='',v='',st='';
  for(let k=0;k<5;k++){const a=rot+k*72;
    p+=`<path d="${pd}" transform="rotate(${a})" fill="url(#${mai?'dgM':'dgP'})" stroke="${mai?'#D98500':'#C8346B'}" stroke-width="${dF(Math.max(1,R/34))}"/>`;
    v+=`<path d="M0 ${dF(-R*.22)}L0 ${dF(-R*.66)}" transform="rotate(${a})" stroke="${mai?'#FFF6BE':'#FFE8F1'}" stroke-width="${dF(R/26)}" stroke-linecap="round" opacity=".75"/>`}
  for(let k=0;k<12;k++){const a=(rot+k*30+15)*Math.PI/180,l=R*(k%2?.34:.44),x=dF(Math.sin(a)*l),y=dF(-Math.cos(a)*l);
    st+=`<line x1="0" y1="0" x2="${x}" y2="${y}" stroke="${mai?'#C9641A':'#A8124A'}" stroke-width="${dF(R/42)}"/><circle cx="${x}" cy="${y}" r="${dF(R/20)}" fill="${mai?'#A9441A':'#FFD23F'}"/>`}
  return `<g transform="translate(${dF(cx)} ${dF(cy)})">${p}${v}${st}<circle r="${dF(R*.14)}" fill="${mai?'#F08200':'#B5124F'}" stroke="${mai?'#C86400':'#8E0E3E'}" stroke-width="${dF(R/48)}"/></g>`}
const dFlowerSil=(kind,cx,cy,R,rot=0)=>Array.from({length:5},(_,k)=>[`<path d="${kind==='mai'?pMai(R):pDao(R)}" transform="translate(${dF(cx)} ${dF(cy)}) rotate(${rot+k*72})"/>`,0,true]);
function dBud(kind,cx,cy,r,rot=0){const mai=kind==='mai';return `<g transform="translate(${dF(cx)} ${dF(cy)}) rotate(${rot})"><ellipse cx="0" cy="${dF(-r*.55)}" rx="${dF(r*.62)}" ry="${dF(r*.85)}" fill="${mai?'#FFC21F':'#F27AA6'}" stroke="${mai?'#D98500':'#C8346B'}" stroke-width="${dF(r/9)}"/><path d="M${dF(-r*.62)} ${dF(-r*.1)}Q0 ${dF(r*.55)} ${dF(r*.62)} ${dF(-r*.1)}L0 ${dF(r*.35)}Z" fill="#5A8A2A"/></g>`}
function dLeaf(cx,cy,L,rot){return `<path d="M0 0Q${dF(L*.5)} ${dF(-L*.34)} ${dF(L)} 0Q${dF(L*.5)} ${dF(L*.34)} 0 0Z" transform="translate(${dF(cx)} ${dF(cy)}) rotate(${rot})" fill="url(#dgL)" stroke="#1F6A2A" stroke-width="1.6"/><path d="M${dF(L*.08)} 0L${dF(L*.9)} 0" transform="translate(${dF(cx)} ${dF(cy)}) rotate(${rot})" stroke="#BFE3A0" stroke-width="1.4"/>`}
function dSpark(cx,cy,r,col='#FFE27A'){return `<path d="M${dF(cx)} ${dF(cy-r)}Q${dF(cx+r*.14)} ${dF(cy-r*.14)} ${dF(cx+r)} ${dF(cy)}Q${dF(cx+r*.14)} ${dF(cy+r*.14)} ${dF(cx)} ${dF(cy+r)}Q${dF(cx-r*.14)} ${dF(cy+r*.14)} ${dF(cx-r)} ${dF(cy)}Q${dF(cx-r*.14)} ${dF(cy-r*.14)} ${dF(cx)} ${dF(cy-r)}Z" fill="${col}"/>`}
const dTxt=(x,y,t,fs,col,o={})=>`<text x="${dF(x)}" y="${dF(y)}" text-anchor="middle" dominant-baseline="middle" font-family="${o.ff||"'Be Vietnam Pro',sans-serif"}" font-weight="${o.fw||900}" font-size="${dF(fs)}" fill="${col}"${o.stroke?` stroke="${o.stroke}" stroke-width="${o.sw||2}" paint-order="stroke"`:''}${o.len?` textLength="${dF(o.len)}" lengthAdjust="spacingAndGlyphs"`:''}${o.ls?` letter-spacing="${o.ls}"`:''}>${esc(t)}</text>`;
const dFit=(t,fs,maxW,k=.64)=>{const w=String(t).length*fs*k;return w>maxW?{len:maxW}:{}};

/* ===== từng hình ===== */
const DECO={
 /* chữ Tết trong ô vuông xoay (theo kiểu treo trên hộp sản phẩm) */
 chuTet(i){const W=378,H=378,c=189,txt=S.tetWord||'Tết';
  const dia=(o)=>`M${c} ${o}L${W-o} ${c}L${c} ${H-o}L${o} ${c}Z`;
  const vine=(sx,sy,fl)=>{let s=`<g transform="translate(${sx} ${sy}) scale(${fl?-1:1} ${fl?-1:1})" fill="none" stroke="#FFD86A" stroke-width="2.2" stroke-linecap="round" opacity=".62"><path d="M0 0C30 -6 52 -24 78 -26C100 -28 118 -14 136 -18"/><path d="M40 -12C44 -28 58 -36 70 -36"/><path d="M96 -26C102 -40 116 -44 126 -42"/>`;
    [[78,-26],[136,-18],[70,-36],[126,-42],[22,-6]].forEach(([x,y],k)=>{const r=k<2?9:6;for(let j=0;j<5;j++){const a=(j*72+k*12)*Math.PI/180;s+=`<circle cx="${dF(x+Math.sin(a)*r*.62)}" cy="${dF(y-Math.cos(a)*r*.62)}" r="${dF(r*.42)}"/>`}});
    return s+`</g>`};
  const lantern=`<g transform="translate(318 190) scale(.82)" fill="none" stroke="#FFD24A" stroke-width="2.4" opacity=".9"><path d="M0 -40V-30"/><rect x="-9" y="-30" width="18" height="6" rx="2" fill="#FFD24A"/><ellipse cx="0" cy="-6" rx="20" ry="20"/><ellipse cx="0" cy="-6" rx="9" ry="20"/><rect x="-9" y="13" width="18" height="6" rx="2" fill="#FFD24A"/><path d="M-4 19V36M0 19V40M4 19V36"/></g>`;
  const cloud=`<g transform="translate(74 214)" fill="none" stroke="#FFD24A" stroke-width="2.4" stroke-linecap="round" opacity=".85"><path d="M-18 6C-26 -4 -14 -16 -4 -10C0 -22 18 -20 18 -8C28 -10 32 4 22 8Z"/><path d="M-6 2C-2 -4 6 -4 8 2"/></g>`;
  const fs=txt.length<=3?122:txt.length<=4?106:88;
  const art=`<path d="${dia(14)}" fill="url(#dgR)" stroke="#D8141C" stroke-width="14" stroke-linejoin="round"/>
<path d="${dia(32)}" fill="none" stroke="#FFCB3D" stroke-width="3.2" stroke-linejoin="round"/><path d="${dia(40)}" fill="none" stroke="#FFCB3D" stroke-width="1.2" stroke-linejoin="round" opacity=".8"/>
${vine(112,120,false)}${vine(266,262,true)}${lantern}${cloud}
<text x="${c-8}" y="${c+16}" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="${fs}" fill="#8E0A10" opacity=".55" transform="translate(4 5)">${esc(txt)}</text>
<text x="${c-8}" y="${c+16}" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="${fs}" fill="#FFD84A" stroke="#E8A200" stroke-width="1.6" paint-order="stroke">${esc(txt)}</text>`;
  return dz(W,H,[[`<path d="${dia(14)}"/>`,14,true]],art,8)},
 hoaMai(i){const W=370,H=370;return dz(W,H,dFlowerSil('mai',185,190,168,-4),dFlower('mai',185,190,168,-4))},
 hoaDao(i){const W=370,H=370;return dz(W,H,dFlowerSil('dao',185,190,168,4),dFlower('dao',185,190,168,4))},
 hoaNho(i){const W=220,H=220,k=i%2?'dao':'mai';return dz(W,H,dFlowerSil(k,110,114,98,k==='mai'?-6:6),dFlower(k,110,114,98,k==='mai'?-6:6),7)},
 canh(i){const W=1000,H=340,k=i%2?'dao':'mai';
  const br=[['M20 300C150 270 260 250 380 215C520 175 640 160 760 120C840 95 910 70 985 40',17],['M380 215C420 160 470 120 540 96',10],['M640 158C690 200 760 228 840 236',9],['M760 120C790 80 840 58 900 52',8],['M200 262C210 220 240 190 280 170',8]];
  const fl=[[540,96,48],[300,168,44],[840,236,46],[900,52,40],[700,138,42],[455,190,38],[985,40,30],[150,268,34]];
  const bud=[[520,140,16,-20],[610,148,14,30],[780,98,14,-30],[880,250,14,40],[250,236,14,-10],[960,70,12,20],[360,230,13,20]];
  const lv=[[400,206,46,-60],[650,156,40,50],[230,250,40,-80],[870,62,36,-120],[760,230,36,30]];
  let art='';br.forEach(([d,w])=>{art+=`<path d="${d}" fill="none" stroke="${DK.brown2}" stroke-width="${w+4}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${DK.brown}" stroke-width="${w}" stroke-linecap="round"/>`});
  if(k==='mai')lv.forEach(([x,y,l,r])=>art+=dLeaf(x,y,l,r));
  bud.forEach(([x,y,r,a])=>art+=dBud(k,x,y,r,a));
  fl.forEach(([x,y,R],j)=>art+=dFlower(k,x,y,R,j*17));
  const sil=[...br.map(([d,w])=>[`<path d="${d}"/>`,w+4,false]),...fl.flatMap(([x,y,R],j)=>dFlowerSil(k,x,y,R,j*17)),...bud.map(([x,y,r])=>[`<circle cx="${x}" cy="${y-r*.4}" r="${dF(r*1.05)}"/>`,0,true]),...(k==='mai'?lv.map(([x,y,l,r])=>[`<path d="M0 0Q${dF(l*.5)} ${dF(-l*.34)} ${l} 0Q${dF(l*.5)} ${dF(l*.34)} 0 0Z" transform="translate(${x} ${y}) rotate(${r})"/>`,0,true]):[])];
  return dz(W,H,sil,art,10)},
 banhChung(i){const W=340,H=340;
  const art=`<rect x="34" y="40" width="272" height="272" rx="22" fill="#1C5E26" transform="translate(6 8)" opacity=".35"/>
<rect x="34" y="40" width="272" height="272" rx="22" fill="url(#dgB)" stroke="#185A22" stroke-width="5"/>
<rect x="52" y="58" width="236" height="236" rx="14" fill="none" stroke="#7CC46F" stroke-width="2.5" opacity=".7"/>
${[80,110,140,200,230,260].map(x=>`<path d="M${x} 46Q${x+8} 176 ${x-4} 306" fill="none" stroke="#2D7F36" stroke-width="2" opacity=".55"/>`).join('')}
${[124,216].map(x=>`<rect x="${x-8}" y="36" width="16" height="280" rx="4" fill="#F4E4B4" stroke="#B89A55" stroke-width="2"/>`).join('')}
${[130,222].map(y=>`<rect x="30" y="${y-8}" width="280" height="16" rx="4" fill="#F4E4B4" stroke="#B89A55" stroke-width="2"/>`).join('')}
<path d="M170 26C150 6 124 10 128 26C132 40 156 34 170 26C184 34 208 40 212 26C216 10 190 6 170 26Z" fill="#F4E4B4" stroke="#B89A55" stroke-width="2.5"/>
<path d="M162 30L148 54M178 30L192 54" stroke="#B89A55" stroke-width="7" stroke-linecap="round"/><path d="M162 30L148 54M178 30L192 54" stroke="#F4E4B4" stroke-width="4" stroke-linecap="round"/>
<g transform="translate(170 176) rotate(45)"><rect x="-38" y="-38" width="76" height="76" rx="6" fill="url(#dgR)" stroke="#FFCB3D" stroke-width="3"/></g>
<text x="171" y="183" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="40" fill="#FFD84A">Tết</text>`;
  return dz(W,H,[[`<rect x="34" y="40" width="272" height="272" rx="22"/>`,0,true],[`<path d="M170 26C150 6 124 10 128 26C132 40 156 34 170 26C184 34 208 40 212 26C216 10 190 6 170 26Z"/>`,0,true],[`<rect x="30" y="122" width="280" height="16"/>`,0,true],[`<rect x="30" y="214" width="280" height="16"/>`,0,true],[`<rect x="116" y="36" width="16" height="280"/>`,0,true],[`<rect x="208" y="36" width="16" height="280"/>`,0,true]],art,8)},
 tienVang(i){const W=260,H=260,c=130,w=[['PHÁT','TÀI'],['TÀI','LỘC'],['PHÚ','QUÝ'],['AN','KHANG']][i%4];
  const art=`<circle cx="${c}" cy="${c}" r="118" fill="url(#dgC)" stroke="#B37000" stroke-width="5"/>
<circle cx="${c}" cy="${c}" r="100" fill="none" stroke="#C98400" stroke-width="3"/><circle cx="${c}" cy="${c}" r="94" fill="none" stroke="#FFF0A6" stroke-width="1.6" opacity=".9"/>
<rect x="${c-28}" y="${c-28}" width="56" height="56" rx="4" fill="#C8161E" stroke="#B37000" stroke-width="4"/><rect x="${c-20}" y="${c-20}" width="40" height="40" rx="2" fill="none" stroke="#FFCB3D" stroke-width="2"/>
${dTxt(c,c-62,w[0],34,'#9A5600',dFit(w[0],34,130))}${dTxt(c,c+64,w[1],34,'#9A5600',dFit(w[1],34,130))}
${dSpark(c-64,c,11,'#B37000')}${dSpark(c+64,c,11,'#B37000')}
<path d="M62 70A90 90 0 0 1 110 40" fill="none" stroke="#FFFBE0" stroke-width="7" stroke-linecap="round" opacity=".8"/>`;
  return dz(W,H,[[`<circle cx="${c}" cy="${c}" r="118"/>`,5,true]],art,8)},
 thoiVang(i){const W=378,H=246,t=['TÀI LỘC','PHÁT TÀI','PHÚ QUÝ'][i%3];
  const top='M24 104Q70 66 122 94Q189 114 256 94Q308 66 354 104Q300 128 189 132Q78 128 24 104Z',body='M24 104Q78 128 189 132Q300 128 354 104Q350 176 300 200Q189 230 78 200Q28 176 24 104Z';
  const art=`<path d="${top}" fill="#E39E00" stroke="#A86A00" stroke-width="4"/>
<ellipse cx="189" cy="98" rx="80" ry="66" fill="url(#dgC)" stroke="#A86A00" stroke-width="4"/>
<path d="M140 64Q160 44 190 40" fill="none" stroke="#FFFBE0" stroke-width="8" stroke-linecap="round" opacity=".85"/>
<path d="${body}" fill="url(#dgG)" stroke="#A86A00" stroke-width="4"/>
<path d="M56 150Q189 190 322 150" fill="none" stroke="#FFF0A6" stroke-width="3" opacity=".8"/>
${dTxt(189,170,t,32,'#B3121A',dFit(t,32,190))}
${dSpark(40,44,16)}${dSpark(340,40,12)}${dSpark(352,212,10,'#FFE27A')}`;
  return dz(W,H,[[`<path d="${top}"/>`,4,true],[`<ellipse cx="189" cy="98" rx="80" ry="66"/>`,4,true],[`<path d="${body}"/>`,4,true]],art,9)},
 thanTai(i){const W=530,H=680;
  const robe='M150 330Q265 300 380 330Q420 470 452 618Q265 656 78 618Q110 470 150 330Z';
  const sleeveL='M150 340Q96 380 92 470Q120 506 186 490Q206 420 196 360Z',sleeveR='M380 340Q434 380 438 470Q410 506 344 490Q324 420 334 360Z';
  const art=`
<ellipse cx="200" cy="640" rx="46" ry="20" fill="#2B1B12"/><ellipse cx="330" cy="640" rx="46" ry="20" fill="#2B1B12"/>
<path d="${robe}" fill="url(#dgRL)" stroke="#7E0A0F" stroke-width="5"/>
<path d="M265 336L265 620" stroke="#FFCB3D" stroke-width="10"/><path d="M265 336L265 620" stroke="#B37000" stroke-width="2"/>
${[[200,560],[330,560],[176,430],[354,430]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="20" fill="none" stroke="#FFCB3D" stroke-width="4"/><rect x="${x-6}" y="${y-6}" width="12" height="12" fill="none" stroke="#FFCB3D" stroke-width="3"/>`).join('')}
<path d="M94 604Q265 640 436 604" fill="none" stroke="#FFCB3D" stroke-width="9"/>
<rect x="150" y="452" width="230" height="30" rx="14" fill="url(#dgG)" stroke="#A86A00" stroke-width="3"/>
${[178,222,265,308,352].map(x=>`<rect x="${x-9}" y="458" width="18" height="18" rx="3" fill="#2E8B57" stroke="#A86A00" stroke-width="2"/>`).join('')}
<path d="M196 330L265 410L334 330" fill="none" stroke="#FFCB3D" stroke-width="16" stroke-linejoin="round"/><path d="M196 330L265 410L334 330" fill="none" stroke="#B37000" stroke-width="3" stroke-linejoin="round"/>
<path d="${sleeveL}" fill="url(#dgRL)" stroke="#7E0A0F" stroke-width="5"/><path d="${sleeveR}" fill="url(#dgRL)" stroke="#7E0A0F" stroke-width="5"/>
<path d="M96 466Q130 494 184 484" fill="none" stroke="#FFCB3D" stroke-width="7"/><path d="M434 466Q400 494 346 484" fill="none" stroke="#FFCB3D" stroke-width="7"/>
<circle cx="200" cy="470" r="24" fill="url(#dgF)" stroke="#D99A6A" stroke-width="3"/><circle cx="330" cy="470" r="24" fill="url(#dgF)" stroke="#D99A6A" stroke-width="3"/>
<g transform="translate(265 452) scale(.62)"><path d="M-150 -6Q-120 -40 -78 -20Q0 0 78 -20Q120 -40 150 -6Q100 18 0 22Q-100 18 -150 -6Z" fill="#E39E00" stroke="#A86A00" stroke-width="5"/><ellipse cx="0" cy="-10" rx="66" ry="56" fill="url(#dgC)" stroke="#A86A00" stroke-width="5"/><path d="M-150 -6Q-100 18 0 22Q100 18 150 -6Q146 56 100 76Q0 100 -100 76Q-146 56 -150 -6Z" fill="url(#dgG)" stroke="#A86A00" stroke-width="5"/><text x="0" y="50" text-anchor="middle" dominant-baseline="middle" font-family="'Be Vietnam Pro',sans-serif" font-weight="900" font-size="40" fill="#B3121A">TÀI</text></g>
<circle cx="170" cy="250" r="18" fill="url(#dgF)" stroke="#D99A6A" stroke-width="3"/><circle cx="360" cy="250" r="18" fill="url(#dgF)" stroke="#D99A6A" stroke-width="3"/>
<circle cx="265" cy="248" r="96" fill="url(#dgF)" stroke="#D99A6A" stroke-width="4"/>
<path d="M206 214Q222 200 240 212M290 212Q308 200 324 214" fill="none" stroke="${DK.ink}" stroke-width="6" stroke-linecap="round"/>
<path d="M210 238Q224 250 238 238M292 238Q306 250 320 238" fill="none" stroke="${DK.ink}" stroke-width="6" stroke-linecap="round"/>
<circle cx="208" cy="272" r="16" fill="#FF8A8A" opacity=".5"/><circle cx="322" cy="272" r="16" fill="#FF8A8A" opacity=".5"/>
<ellipse cx="265" cy="262" rx="12" ry="10" fill="#F2A97E"/>
<path d="M232 292Q265 330 298 292Q265 306 232 292Z" fill="#C2272D" stroke="${DK.ink}" stroke-width="3"/>
<path d="M265 282C246 270 222 272 210 290C224 286 240 288 252 292M265 282C284 270 308 272 320 290C306 286 290 288 278 292" fill="${DK.ink}"/>
<path d="M256 318Q265 352 274 318" fill="${DK.ink}"/>
<path d="M186 176Q265 120 344 176L344 190L186 190Z" fill="#2B1B12"/>
<path d="M196 178Q200 96 265 90Q330 96 334 178Z" fill="#3A2416" stroke="#1E120A" stroke-width="4"/>
<rect x="180" y="170" width="170" height="26" rx="10" fill="url(#dgG)" stroke="#A86A00" stroke-width="3"/>
<rect x="66" y="160" width="124" height="18" rx="9" fill="#2B1B12"/><rect x="340" y="160" width="124" height="18" rx="9" fill="#2B1B12"/>
<circle cx="70" cy="169" r="13" fill="url(#dgC)" stroke="#A86A00" stroke-width="2.5"/><circle cx="460" cy="169" r="13" fill="url(#dgC)" stroke="#A86A00" stroke-width="2.5"/>
<circle cx="265" cy="130" r="18" fill="url(#dgC)" stroke="#A86A00" stroke-width="3"/><circle cx="265" cy="130" r="7" fill="#D8141C"/>
${[[54,560,32],[476,560,32],[60,300,24],[470,300,24]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#dgC)" stroke="#B37000" stroke-width="3"/><rect x="${x-r*.3}" y="${y-r*.3}" width="${r*.6}" height="${r*.6}" fill="#C8161E" stroke="#B37000" stroke-width="2"/>`).join('')}
${dSpark(110,96,16)}${dSpark(430,90,18)}${dSpark(470,400,12)}${dSpark(56,410,12)}`;
  const sil=[[`<path d="${robe}"/>`,5,true],[`<path d="${sleeveL}"/>`,5,true],[`<path d="${sleeveR}"/>`,5,true],[`<circle cx="265" cy="248" r="96"/>`,4,true],[`<circle cx="170" cy="250" r="18"/>`,3,true],[`<circle cx="360" cy="250" r="18"/>`,3,true],[`<path d="M196 178Q200 96 265 90Q330 96 334 178Z"/>`,4,true],[`<rect x="180" y="170" width="170" height="26"/>`,3,true],[`<rect x="58" y="156" width="414" height="26" rx="13"/>`,0,true],[`<ellipse cx="200" cy="640" rx="46" ry="20"/>`,0,true],[`<ellipse cx="330" cy="640" rx="46" ry="20"/>`,0,true],[`<circle cx="54" cy="560" r="32"/>`,3,true],[`<circle cx="476" cy="560" r="32"/>`,3,true],[`<circle cx="60" cy="300" r="24"/>`,3,true],[`<circle cx="470" cy="300" r="24"/>`,3,true]];
  return dz(W,H,sil,art,10)},
 liXi(i){const W=260,H=445,v=[['Lộc','AN KHANG','THỊNH VƯỢNG'],['Phúc','VẠN SỰ','NHƯ Ý'],['Tài','TẤN TÀI','TẤN LỘC']][i%3];
  const art=`<rect x="22" y="16" width="216" height="413" rx="16" fill="url(#dgRL)" stroke="#8E0A10" stroke-width="4"/>
<rect x="34" y="28" width="192" height="389" rx="10" fill="none" stroke="#FFCB3D" stroke-width="3"/>
<path d="M26 26Q130 168 234 26Z" fill="#B10F16" opacity=".55"/><path d="M34 30Q130 160 226 30" fill="none" stroke="#FFCB3D" stroke-width="3"/>
<circle cx="130" cy="140" r="48" fill="url(#dgC)" stroke="#B37000" stroke-width="4"/><circle cx="130" cy="140" r="40" fill="none" stroke="#C8161E" stroke-width="2.5"/>
<text x="131" y="146" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="${v[0].length>3?40:46}" fill="#C8161E">${esc(v[0])}</text>
${dTxt(130,250,v[1],26,'#FFD84A',dFit(v[1],26,170))}${dTxt(130,288,v[2],26,'#FFD84A',dFit(v[2],26,170))}
<path d="M70 316L190 316" stroke="#FFCB3D" stroke-width="2" opacity=".8"/>
${dFlower('mai',72,372,34,-8)}${dFlower('mai',122,396,22,20)}${dBud('mai',168,384,10,30)}${dSpark(196,346,10)}`;
  return dz(W,H,[[`<rect x="22" y="16" width="216" height="413" rx="16"/>`,4,true]],art,8)},
 denLong(i){const W=340,H=605,t=['Tết','Phúc','Lộc'][i%3];
  const tassel='M152 470L188 470L206 590L134 590Z';
  const art=`<path d="M170 0V44" stroke="#8E0A10" stroke-width="4"/>
<rect x="112" y="40" width="116" height="34" rx="8" fill="url(#dgG)" stroke="#A86A00" stroke-width="3"/>
<ellipse cx="170" cy="252" rx="150" ry="182" fill="url(#dgR)" stroke="#8E0A10" stroke-width="4"/>
${[112,62].map(rx=>`<ellipse cx="170" cy="252" rx="${rx}" ry="182" fill="none" stroke="#8E0A10" stroke-width="3" opacity=".6"/>`).join('')}
<path d="M170 70V434" stroke="#8E0A10" stroke-width="3" opacity=".6"/>
<ellipse cx="170" cy="252" rx="150" ry="182" fill="none" stroke="#FFCB3D" stroke-width="3" opacity=".75" transform="translate(170 252) scale(.92) translate(-170 -252)"/>
<circle cx="170" cy="252" r="78" fill="#C8161E" stroke="#FFCB3D" stroke-width="5"/>
<text x="172" y="262" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="${t.length>3?52:60}" fill="#FFD84A" stroke="#E8A200" stroke-width="1.2" paint-order="stroke">${esc(t)}</text>
<path d="M78 130Q110 96 150 92" fill="none" stroke="#FFB0A0" stroke-width="10" stroke-linecap="round" opacity=".6"/>
<rect x="112" y="430" width="116" height="30" rx="8" fill="url(#dgG)" stroke="#A86A00" stroke-width="3"/>
<circle cx="170" cy="476" r="14" fill="url(#dgC)" stroke="#A86A00" stroke-width="3"/>
<path d="${tassel}" fill="#D8141C" stroke="#8E0A10" stroke-width="3"/>
${[146,158,170,182,194].map(x=>`<path d="M${x+(x-170)*.1} 492L${x+(x-170)*.9} 586" stroke="#FF6A55" stroke-width="2.2"/>`).join('')}
<rect x="148" y="488" width="44" height="10" rx="3" fill="#FFCB3D"/>`;
  return dz(W,H,[[`<path d="M170 0V44"/>`,4,false],[`<rect x="112" y="40" width="116" height="34" rx="8"/>`,3,true],[`<ellipse cx="170" cy="252" rx="150" ry="182"/>`,4,true],[`<rect x="112" y="430" width="116" height="30" rx="8"/>`,3,true],[`<circle cx="170" cy="476" r="14"/>`,3,true],[`<path d="${tassel}"/>`,3,true]],art,9)},
 dayPhao(i){const W=255,H=1020;
  const cr=(x,y,a)=>`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 -50Q8 -66 2 -78" fill="none" stroke="#5A3218" stroke-width="3"/><rect x="-22" y="-50" width="44" height="96" rx="9" fill="url(#dgRL)" stroke="#7E0A0F" stroke-width="3"/><rect x="-22" y="-50" width="44" height="14" rx="5" fill="url(#dgG)" stroke="#A86A00" stroke-width="2"/><rect x="-22" y="34" width="44" height="10" rx="4" fill="url(#dgG)" stroke="#A86A00" stroke-width="2"/><path d="M-12 -28V26" stroke="#FF8A70" stroke-width="5" stroke-linecap="round" opacity=".55"/></g>`;
  const crSil=(x,y,a)=>[`<rect x="-22" y="-50" width="44" height="96" rx="9" transform="translate(${x} ${y}) rotate(${a})"/>`,3,true];
  const pos=[];for(let k=0;k<8;k++){const y=200+k*92;pos.push([78,y,-18],[177,y+40,18])}
  const knot='M127 70L172 115L127 160L82 115Z';
  let art=`<path d="M127 0V940" stroke="#8E0A10" stroke-width="6"/>`;
  pos.forEach(([x,y,a])=>art+=`<path d="M127 ${y-56}L${x} ${y-40}" stroke="#8E0A10" stroke-width="3"/>`);
  pos.forEach(p=>art+=cr(...p));
  art+=`<path d="${knot}" fill="url(#dgR)" stroke="#FFCB3D" stroke-width="5" stroke-linejoin="round"/><text x="128" y="120" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="38" fill="#FFD84A">Tết</text>
<circle cx="127" cy="956" r="44" fill="url(#dgC)" stroke="#B37000" stroke-width="4"/><rect x="113" y="942" width="28" height="28" fill="#C8161E" stroke="#B37000" stroke-width="3"/>`;
  const sil=[[`<path d="M127 0V940"/>`,6,false],[`<path d="${knot}"/>`,5,true],[`<circle cx="127" cy="956" r="44"/>`,4,true],...pos.map(p=>crSil(...p)),...pos.map(([x,y])=>[`<path d="M127 ${y-56}L${x} ${y-40}"/>`,3,false])];
  return dz(W,H,sil,art,9)},
 conDe(i){const W=370,H=370;
  const face='M185 72C250 72 282 120 282 176C282 246 240 282 185 282C130 282 88 246 88 176C88 120 120 72 185 72Z';
  const ribbon='M30 290L70 280L70 340L30 350L48 316Z M340 290L300 280L300 340L340 350L322 316Z M66 278Q185 250 304 278L304 340Q185 326 66 340Z';
  const art=`<path d="M118 112C70 70 40 120 64 150C80 170 108 160 104 138C100 122 84 126 86 138" fill="none" stroke="#9C6A2A" stroke-width="26" stroke-linecap="round"/><path d="M118 112C70 70 40 120 64 150C80 170 108 160 104 138C100 122 84 126 86 138" fill="none" stroke="#D9A24E" stroke-width="20" stroke-linecap="round"/>
<path d="M252 112C300 70 330 120 306 150C290 170 262 160 266 138C270 122 286 126 284 138" fill="none" stroke="#9C6A2A" stroke-width="26" stroke-linecap="round"/><path d="M252 112C300 70 330 120 306 150C290 170 262 160 266 138C270 122 286 126 284 138" fill="none" stroke="#D9A24E" stroke-width="20" stroke-linecap="round"/>
<path d="M96 170Q50 160 34 180Q62 204 102 196Z" fill="#FFFDF5" stroke="#CDBA94" stroke-width="3"/><path d="M90 178Q60 174 48 182Q66 194 94 190Z" fill="#FFB3C6"/>
<path d="M274 170Q320 160 336 180Q308 204 268 196Z" fill="#FFFDF5" stroke="#CDBA94" stroke-width="3"/><path d="M280 178Q310 174 322 182Q304 194 276 190Z" fill="#FFB3C6"/>
<path d="${face}" fill="#FFFDF5" stroke="#CDBA94" stroke-width="4"/>
<path d="M150 90C150 66 176 62 182 78C190 60 216 66 212 90C228 88 232 108 216 114L156 114C140 110 140 90 150 90Z" fill="#FFFFFF" stroke="#CDBA94" stroke-width="3"/>
<ellipse cx="150" cy="180" rx="16" ry="20" fill="${DK.ink}"/><ellipse cx="220" cy="180" rx="16" ry="20" fill="${DK.ink}"/><circle cx="155" cy="173" r="6" fill="#fff"/><circle cx="225" cy="173" r="6" fill="#fff"/>
<circle cx="126" cy="214" r="14" fill="#FF9BB0" opacity=".6"/><circle cx="244" cy="214" r="14" fill="#FF9BB0" opacity=".6"/>
<ellipse cx="185" cy="222" rx="14" ry="9" fill="#F7A6B8"/><path d="M170 238Q178 248 185 238Q192 248 200 238" fill="none" stroke="${DK.ink}" stroke-width="3.5" stroke-linecap="round"/>
<path d="M174 280Q185 312 196 280Z" fill="#FFFFFF" stroke="#CDBA94" stroke-width="3"/>
<path d="${ribbon}" fill="url(#dgRL)" stroke="#7E0A0F" stroke-width="3"/>
${dTxt(185,290,'XUÂN ĐINH MÙI',25,'#FFD84A',{len:186})}${dTxt(185,316,'2027',21,'#FFD84A')}
${dFlower('mai',84,98,26,0)}${dFlower('dao',300,250,22,10)}`;
  return dz(W,H,[[`<path d="M118 112C70 70 40 120 64 150C80 170 108 160 104 138"/>`,26,false],[`<path d="M252 112C300 70 330 120 306 150C290 170 262 160 266 138"/>`,26,false],[`<path d="M96 170Q50 160 34 180Q62 204 102 196Z"/>`,3,true],[`<path d="M274 170Q320 160 336 180Q308 204 268 196Z"/>`,3,true],[`<path d="${face}"/>`,4,true],[`<path d="M150 90C150 66 176 62 182 78C190 60 216 66 212 90C228 88 232 108 216 114L156 114C140 110 140 90 150 90Z"/>`,3,true],[`<path d="${ribbon}"/>`,3,true],...dFlowerSil('mai',84,98,26,0),...dFlowerSil('dao',300,250,22,10)],art,9)},
 theTreo(i){const W=340,H=360,c=170,cy=196,v=[['AN KHANG','THỊNH VƯỢNG'],['VẠN SỰ','NHƯ Ý'],['TẤN TÀI','TẤN LỘC'],['PHÁT TÀI','PHÁT LỘC'],['CHÚC MỪNG','NĂM MỚI'],['SỨC KHỎE','DỒI DÀO']][i%6];
  const art=`<circle cx="${c}" cy="${cy}" r="150" fill="url(#dgR)" stroke="#8E0A10" stroke-width="4"/>
<circle cx="${c}" cy="${cy}" r="136" fill="none" stroke="#FFCB3D" stroke-width="5"/><circle cx="${c}" cy="${cy}" r="124" fill="none" stroke="#FFCB3D" stroke-width="1.6" opacity=".85"/>
<circle cx="${c}" cy="72" r="10" fill="#fff" stroke="#8a8a8a" stroke-width="1.6" stroke-dasharray="4 3"/>
${dTxt(c,cy-4,v[0],40,'#FFD84A',dFit(v[0],40,210))}${dTxt(c,cy+44,v[1],40,'#FFD84A',dFit(v[1],40,220))}
<path d="M110 ${cy+76}L230 ${cy+76}" stroke="#FFCB3D" stroke-width="2" opacity=".8"/>
${dFlower('mai',c-40,cy+104,22,0)}${dFlower('dao',c+40,cy+104,22,10)}${dFlower('mai',c,cy+112,16,30)}
${dSpark(c-92,cy-66,10)}${dSpark(c+92,cy-66,10)}`;
  return dz(W,H,[[`<circle cx="${c}" cy="${cy}" r="150"/>`,4,true]],art,8)},
 dayCo(d){const W=250,H=330,ch=d.ch,red=d.i%2===0,bg=red?'url(#dgRL)':'url(#dgG)',fg=red?'#FFD84A':'#C8161E';
  const shape='M12 14L238 14L238 64L125 318L12 64Z';
  const art=`<path d="${shape}" fill="${bg}" stroke="${red?'#7E0A0F':'#A86A00'}" stroke-width="4" stroke-linejoin="round"/>
<path d="M12 64L238 64" stroke="${red?'#FFCB3D':'#C8161E'}" stroke-width="4"/><path d="M24 54L226 54" stroke="${red?'#FFCB3D':'#C8161E'}" stroke-width="1.5" opacity=".7"/>
<circle cx="46" cy="38" r="9" fill="#fff" stroke="#8a8a8a" stroke-width="1.6" stroke-dasharray="4 3"/><circle cx="204" cy="38" r="9" fill="#fff" stroke="#8a8a8a" stroke-width="1.6" stroke-dasharray="4 3"/>
${ch.trim()?dTxt(125,160,ch,ch.length>1?84:118,fg,{stroke:red?'#8E0A10':'#FFF0A6',sw:5}):dFlower(red?'mai':'dao',125,150,62,0)}`;
  return dz(W,H,[[`<path d="${shape}"/>`,4,true]],art,8)},
 cauDoi(i){const W=227,H=1020,v=[['AN','KHANG','THỊNH','VƯỢNG'],['PHÚC','LỘC','ĐẦY','NHÀ'],['VẠN','SỰ','NHƯ','Ý'],['XUÂN','SANG','PHÚ','QUÝ']][i%4];
  const ys=[292,452,612,772];
  const art=`<rect x="18" y="16" width="191" height="988" rx="10" fill="url(#dgRL)" stroke="#7E0A0F" stroke-width="4"/>
<rect x="30" y="28" width="167" height="964" rx="6" fill="none" stroke="#FFCB3D" stroke-width="3"/><rect x="37" y="35" width="153" height="950" rx="4" fill="none" stroke="#FFCB3D" stroke-width="1.2" opacity=".8"/>
${dFlower('mai',113,130,56,0)}${dFlower('dao',113,912,44,12)}${dBud('mai',58,190,12,-30)}${dBud('mai',168,190,12,30)}
${v.map((w,k)=>{const fs=w.length>4?32:w.length>3?36:w.length>2?42:50;return `<circle cx="113" cy="${ys[k]}" r="66" fill="#B10F16" stroke="#FFCB3D" stroke-width="3"/><circle cx="113" cy="${ys[k]}" r="58" fill="none" stroke="#FFCB3D" stroke-width="1.2" opacity=".8"/>${dTxt(113,ys[k]+3,w,fs,'#FFD84A',dFit(w,fs,98,.76))}`}).join('')}`;
  return dz(W,H,[[`<rect x="18" y="16" width="191" height="988" rx="10"/>`,4,true]],art,8)},
 vienKe(i){const W=1085,H=132,t=(S.shelfTxt||'CHÚC MỪNG NĂM MỚI 2027').trim();
  const fs=Math.min(56,Math.floor(640/Math.max(1,t.length*.64)));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="display:block${S.mode==='bw'?';filter:grayscale(1)':''}">${DDEFS}
<rect x="0" y="0" width="${W}" height="${H}" fill="url(#dgRL)"/><path d="M0 12H${W}M0 ${H-12}H${W}" stroke="#FFCB3D" stroke-width="4"/><path d="M0 20H${W}M0 ${H-20}H${W}" stroke="#FFCB3D" stroke-width="1.4" opacity=".8"/>
${dFlower('mai',70,66,44,0)}${dFlower('dao',140,74,30,12)}${dBud('mai',110,36,9,30)}${dFlower('dao',W-70,66,44,8)}${dFlower('mai',W-140,74,30,-10)}${dBud('dao',W-110,36,9,-30)}
${dSpark(196,48,10)}${dSpark(W-196,48,10)}${t?dTxt(W/2,H/2+3,t,fs,'#FFD84A',{stroke:'#8E0A10',sw:4,...dFit(t,fs,640,.64)}):''}</svg>`}
};

/* ===== TRANG TRÍ TẾT – đợt 2 ===== */
function dCoin(cx,cy,R,w){const k=R/118;return `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#dgC)" stroke="#B37000" stroke-width="${dF(5*k)}"/><circle cx="${cx}" cy="${cy}" r="${dF(100*k)}" fill="none" stroke="#C98400" stroke-width="${dF(3*k)}"/>
<rect x="${dF(cx-28*k)}" y="${dF(cy-28*k)}" width="${dF(56*k)}" height="${dF(56*k)}" rx="${dF(4*k)}" fill="#C8161E" stroke="#B37000" stroke-width="${dF(4*k)}"/>
${w?dTxt(cx,cy-62*k,w[0],34*k,'#9A5600',dFit(w[0],34*k,130*k))+dTxt(cx,cy+64*k,w[1],34*k,'#9A5600',dFit(w[1],34*k,130*k)):''}${dSpark(cx-64*k,cy,11*k,'#B37000')}${dSpark(cx+64*k,cy,11*k,'#B37000')}
<path d="M${dF(cx-68*k)} ${dF(cy-60*k)}A${dF(90*k)} ${dF(90*k)} 0 0 1 ${dF(cx-20*k)} ${dF(cy-90*k)}" fill="none" stroke="#FFFBE0" stroke-width="${dF(7*k)}" stroke-linecap="round" opacity=".8"/>`}
function dDia(cx,cy,hd,txt){const p=o=>`M${cx} ${cy-hd+o}L${cx+hd-o} ${cy}L${cx} ${cy+hd-o}L${cx-hd+o} ${cy}Z`;const k=hd/175;
  return `<path d="${p(0)}" fill="url(#dgR)" stroke="#D8141C" stroke-width="${dF(12*k)}" stroke-linejoin="round"/><path d="${p(20*k)}" fill="none" stroke="#FFCB3D" stroke-width="${dF(3*k)}" stroke-linejoin="round"/>
<text x="${cx-4*k}" y="${cy+8*k}" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="${dF(120*k)}" fill="#8E0A10" opacity=".5" transform="translate(${dF(4*k)} ${dF(4*k)})">${esc(txt)}</text><text x="${cx-4*k}" y="${cy+8*k}" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="${dF(120*k)}" fill="#FFD84A" stroke="#E8A200" stroke-width="${dF(1.4*k)}" paint-order="stroke">${esc(txt)}</text>`}
const dDiaSil=(cx,cy,hd)=>[`<path d="M${cx} ${cy-hd}L${cx+hd} ${cy}L${cx} ${cy+hd}L${cx-hd} ${cy}Z"/>`,dF(12*hd/175),true];
/* đèn lồng nhỏ vẽ theo tọa độ thật (s = tỉ lệ so với đèn 340×605) */
function dLantern(cx,cy,s,t){const X=x=>dF(cx+(x-170)*s),Y=y=>dF(cy+(y-252)*s),L=v=>dF(v*s);
  return `<rect x="${X(112)}" y="${Y(40)}" width="${L(116)}" height="${L(34)}" rx="${L(8)}" fill="url(#dgG)" stroke="#A86A00" stroke-width="${L(3)}"/>
<ellipse cx="${X(170)}" cy="${Y(252)}" rx="${L(150)}" ry="${L(182)}" fill="url(#dgR)" stroke="#8E0A10" stroke-width="${L(4)}"/>
${[112,62].map(r=>`<ellipse cx="${X(170)}" cy="${Y(252)}" rx="${L(r)}" ry="${L(182)}" fill="none" stroke="#8E0A10" stroke-width="${L(3)}" opacity=".6"/>`).join('')}
<circle cx="${X(170)}" cy="${Y(252)}" r="${L(78)}" fill="#C8161E" stroke="#FFCB3D" stroke-width="${L(5)}"/>
<text x="${X(172)}" y="${Y(262)}" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="${L(t.length>3?52:60)}" fill="#FFD84A">${esc(t)}</text>
<rect x="${X(112)}" y="${Y(430)}" width="${L(116)}" height="${L(30)}" rx="${L(8)}" fill="url(#dgG)" stroke="#A86A00" stroke-width="${L(3)}"/>
<path d="M${X(152)} ${Y(462)}L${X(188)} ${Y(462)}L${X(206)} ${Y(590)}L${X(134)} ${Y(590)}Z" fill="#D8141C" stroke="#8E0A10" stroke-width="${L(3)}"/><rect x="${X(148)}" y="${Y(472)}" width="${L(44)}" height="${L(10)}" rx="${L(3)}" fill="#FFCB3D"/>`}
const dLanternSil=(cx,cy,s)=>{const X=x=>dF(cx+(x-170)*s),Y=y=>dF(cy+(y-252)*s),L=v=>dF(v*s);return [[`<rect x="${X(112)}" y="${Y(40)}" width="${L(116)}" height="${L(34)}"/>`,0,true],[`<ellipse cx="${X(170)}" cy="${Y(252)}" rx="${L(150)}" ry="${L(182)}"/>`,0,true],[`<rect x="${X(112)}" y="${Y(430)}" width="${L(116)}" height="${L(30)}"/>`,0,true],[`<path d="M${X(152)} ${Y(462)}L${X(188)} ${Y(462)}L${X(206)} ${Y(590)}L${X(134)} ${Y(590)}Z"/>`,0,true]]};
const TP_WORDS={'Phúc':'Phúc lộc đầy nhà','Lộc':'Tài lộc dồi dào','Thọ':'Sống lâu trăm tuổi','An':'An khang thịnh vượng','Tâm':'Tâm an vạn sự an','Xuân':'Xuân sang phú quý','Tài':'Tấn tài tấn lộc'};
const CARD_DEF='Cảm ơn Quý khách đã tin tưởng đồng hành trong năm qua. Kính chúc Quý khách và gia đình năm mới An Khang – Thịnh Vượng – Vạn Sự Như Ý!';
Object.assign(DECO,{
 wobbler(i){const W=260,H=511,k=i%3;let head,hs;
  if(k===0){head=dDia(130,124,116,'Tết');hs=[dDiaSil(130,124,116)]}
  else if(k===1){head=dFlower('mai',130,128,112,-4);hs=dFlowerSil('mai',130,128,112,-4)}
  else{head=dCoin(130,126,108,['PHÁT','TÀI']);hs=[[`<circle cx="130" cy="126" r="108"/>`,5,true]]}
  const tail=`<rect x="106" y="226" width="48" height="276" rx="8" fill="#FFE9A8" stroke="#C99A2E" stroke-width="3"/>${[296,346,396].map(y=>`<path d="M106 ${y}H154" stroke="#B5862A" stroke-width="2" stroke-dasharray="5 4"/>`).join('')}<rect x="109" y="446" width="42" height="53" rx="6" fill="#F3CF6E"/>${[0,1,2,3].map(j=>`<path d="M${111+j*11} 497L${125+j*11} 449" stroke="#D9A93A" stroke-width="2"/>`).join('')}`;
  return dz(W,H,[[`<rect x="106" y="226" width="48" height="276" rx="8"/>`,3,true],...hs],tail+head,8)},
 dayTreo(i){const W=255,H=1020,v=i%2?['coin','dao','lan','mai']:['lan','mai','coin','dao'],ys=[200,450,670,880];
  let art=`<path d="M127 30V960" stroke="#8E0A10" stroke-width="4"/><circle cx="127" cy="24" r="16" fill="url(#dgG)" stroke="#A86A00" stroke-width="3"/><circle cx="127" cy="24" r="6" fill="#fff" stroke="#8a8a8a" stroke-width="1.4" stroke-dasharray="3 2"/>`,sil=[[`<path d="M127 30V960"/>`,4,false],[`<circle cx="127" cy="24" r="16"/>`,3,true]];
  v.forEach((t,k)=>{const y=ys[k];
    if(t==='lan'){art+=dLantern(127,y,.46,k?'Phúc':'Tết');sil.push(...dLanternSil(127,y,.46))}
    else if(t==='coin'){art+=dCoin(127,y,86,['TÀI','LỘC']);sil.push([`<circle cx="127" cy="${y}" r="86"/>`,4,true])}
    else{art+=dFlower(t,127,y,98,k*9);sil.push(...dFlowerSil(t,127,y,98,k*9))}});
  art+=`<path d="M117 966L137 966L146 1012L108 1012Z" fill="#D8141C" stroke="#8E0A10" stroke-width="2"/><circle cx="127" cy="962" r="9" fill="url(#dgC)" stroke="#A86A00" stroke-width="2"/>`;sil.push([`<path d="M117 958L137 958L146 1012L108 1012Z"/>`,2,true]);
  return dz(W,H,sil,art,8)},
 gocKinh(i){const W=718,H=500,k=S.gocKind==='dao'?'dao':'mai',fl=i%2===1,tf=fl?' transform="translate(718 0) scale(-1 1)"':'';
  const br=[['M8 18C150 40 300 34 450 60C560 80 640 120 706 170',16],['M18 10C40 140 34 280 60 420C66 455 74 475 80 492',14],['M300 40C330 90 380 120 440 130',8],['M40 200C90 220 130 260 150 310',8],['M560 84C590 50 630 36 670 34',7]];
  const fls=[[120,40,46],[250,40,40],[440,130,44],[600,110,42],[700,168,34],[40,150,42],[150,310,42],[58,300,36],[74,450,38],[670,34,32],[370,62,34]];
  const buds=[[190,58,14,30],[520,78,13,-20],[90,240,13,40],[30,360,12,-30],[640,140,12,20],[320,100,12,10]];
  const lv=[[200,46,40,-30],[500,72,36,20],[46,250,36,70],[640,130,32,40]];
  let art=`<g${tf}>`;br.forEach(([d,w])=>{art+=`<path d="${d}" fill="none" stroke="${DK.brown2}" stroke-width="${w+4}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${DK.brown}" stroke-width="${w}" stroke-linecap="round"/>`});
  if(k==='mai')lv.forEach(([x,y,l,r])=>art+=dLeaf(x,y,l,r));buds.forEach(([x,y,r,a])=>art+=dBud(k,x,y,r,a));fls.forEach(([x,y,R],j)=>art+=dFlower(k,x,y,R,j*19));art+='</g>';
  const T=el=>fl?el.replace(/^<(\w+)/,'<$1 transform="translate(718 0) scale(-1 1)"'):el;
  const sil=[...br.map(([d,w])=>[T(`<path d="${d}"/>`),w+4,false]),...fls.flatMap(([x,y,R],j)=>dFlowerSil(k,x,y,R,j*19)).map(([e,b,c])=>[fl?e.replace('transform="','transform="translate(718 0) scale(-1 1) '):e,b,c]),...buds.map(([x,y,r])=>[T(`<circle cx="${x}" cy="${y-r*.4}" r="${dF(r*1.05)}"/>`),0,true])];
  return dz(W,H,sil,art,10)},
 traiCay(i){const W=340,H=370,k=i%4;let art='',sil=[];
  if(k===0){/* dưa hấu */
   art=`<clipPath id="dWm"><ellipse cx="170" cy="230" rx="148" ry="116"/></clipPath><ellipse cx="170" cy="230" rx="150" ry="118" fill="#2F7D32"/><g clip-path="url(#dWm)">${[-110,-70,-30,10,50,90,130].map(x=>`<path d="M${170+x} 108Q${170+x*1.15} 230 ${170+x} 352" fill="none" stroke="#1B4D1E" stroke-width="10" opacity=".55"/>`).join('')}</g><ellipse cx="170" cy="230" rx="150" ry="118" fill="none" stroke="#1B5E20" stroke-width="4"/>
<path d="M56 150Q170 96 284 150Q300 200 284 236Q170 292 56 236Q40 200 56 150Z" fill="#E8F5C8" stroke="#7CB342" stroke-width="5"/><path d="M68 156Q170 108 272 156Q286 200 272 230Q170 280 68 230Q54 200 68 156Z" fill="#E53935"/>
${[[110,170],[140,214],[200,214],[232,172],[170,188],[96,212],[248,214],[170,240]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="5" ry="8" fill="#2B1B12"/>`).join('')}
<text x="172" y="194" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="60" fill="#FFD84A" stroke="#8E0A10" stroke-width="3" paint-order="stroke">Tết</text>
${dLeaf(186,96,44,-70)}<path d="M170 116Q176 92 196 82" fill="none" stroke="#5A3218" stroke-width="6" stroke-linecap="round"/>${dFlower('mai',300,92,30,0)}`;
   sil=[[`<ellipse cx="170" cy="230" rx="150" ry="118"/>`,4,true],[`<path d="M170 116Q176 92 196 82"/>`,6,false],...dFlowerSil('mai',300,92,30,0)]}
  else if(k===1){/* mâm ngũ quả */
   art=`<circle cx="170" cy="150" r="74" fill="#C5D93A" stroke="#7E9A1E" stroke-width="4"/><path d="M150 82Q170 66 186 80" fill="none" stroke="#5A8A2A" stroke-width="6"/>${dLeaf(182,78,36,-30)}
<circle cx="88" cy="196" r="46" fill="#FB8C00" stroke="#C25E00" stroke-width="4"/><circle cx="252" cy="196" r="46" fill="#FB8C00" stroke="#C25E00" stroke-width="4"/>
<ellipse cx="128" cy="232" rx="40" ry="50" fill="#E91E63" stroke="#AD1457" stroke-width="4"/>${[[-26,-30],[22,-34],[-34,6],[30,8],[0,-46]].map(([x,y])=>`<path d="M${128+x} ${232+y}l${x>0?10:-10} -14" stroke="#7CB342" stroke-width="7" stroke-linecap="round"/>`).join('')}
${[[214,220],[234,240],[204,246],[224,264],[244,262],[214,284]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="17" fill="#7B3FA0" stroke="#4A1F6B" stroke-width="3"/>`).join('')}
<path d="M40 250Q60 300 120 300Q90 280 80 244Z M70 252Q96 300 150 296Q118 278 106 246Z" fill="#FFD54F" stroke="#C49000" stroke-width="3"/>
<ellipse cx="170" cy="300" rx="158" ry="44" fill="url(#dgG)" stroke="#A86A00" stroke-width="5"/><ellipse cx="170" cy="292" rx="136" ry="26" fill="none" stroke="#FFF0A6" stroke-width="3"/>
<path d="M90 332Q170 360 250 332L236 358Q170 372 104 358Z" fill="#E39E00" stroke="#A86A00" stroke-width="4"/>`;
   sil=[[`<circle cx="170" cy="150" r="74"/>`,4,true],[`<circle cx="88" cy="196" r="46"/>`,4,true],[`<circle cx="252" cy="196" r="46"/>`,4,true],[`<ellipse cx="128" cy="232" rx="40" ry="50"/>`,4,true],[`<circle cx="224" cy="250" r="44"/>`,0,true],[`<ellipse cx="170" cy="300" rx="158" ry="44"/>`,5,true],[`<path d="M90 332Q170 360 250 332L236 358Q170 372 104 358Z"/>`,4,true],[`<path d="M40 250Q60 300 120 300Q90 280 80 244Z"/>`,3,true]]}
  else if(k===2){/* chậu quất */
   const crown=[[170,96,64],[110,130,58],[230,130,58],[90,186,52],[250,186,52],[150,170,66],[200,190,60],[140,230,50],[210,236,50]];
   art=`<path d="M164 330V200M164 250L120 210M166 240L214 200" stroke="#5A3218" stroke-width="10" stroke-linecap="round"/>`+crown.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#2E8B3E" stroke="#1C5E26" stroke-width="4"/>`).join('')+crown.map(([x,y,r])=>`<circle cx="${x-r*.25}" cy="${y-r*.3}" r="${r*.55}" fill="#43A047" opacity=".6"/>`).join('')+
   [[120,104],[198,88],[248,140],[84,170],[150,150],[214,176],[262,206],[110,214],[176,214],[226,240],[140,256],[188,124],[100,140]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="13" fill="#FF9800" stroke="#D86C00" stroke-width="2.5"/><circle cx="${x-4}" cy="${y-4}" r="4" fill="#FFE0B2"/>`).join('')+
   [[130,180],[232,212]].map(([x,y])=>`<g transform="translate(${x} ${y}) rotate(${x<170?-10:10})"><path d="M0 -18V0" stroke="#8E0A10" stroke-width="2"/><rect x="-14" y="0" width="28" height="40" rx="4" fill="#D8141C" stroke="#FFCB3D" stroke-width="2"/><circle cx="0" cy="16" r="7" fill="#FFCB3D"/></g>`).join('')+
   `<path d="M92 270L248 270L230 356L110 356Z" fill="url(#dgRL)" stroke="#7E0A0F" stroke-width="4"/><rect x="84" y="262" width="172" height="20" rx="6" fill="url(#dgG)" stroke="#A86A00" stroke-width="3"/>
<text x="171" y="320" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="40" fill="#FFD84A">Lộc</text>`;
   sil=[...crown.map(([x,y,r])=>[`<circle cx="${x}" cy="${y}" r="${r}"/>`,4,true]),[`<path d="M92 270L248 270L230 356L110 356Z"/>`,4,true],[`<rect x="84" y="262" width="172" height="20"/>`,3,true]]}
  else{/* chậu mai */
   const br=[['M170 272C166 220 150 180 110 140C90 120 70 110 50 104',10],['M168 230C190 190 230 160 290 140',9],['M150 190C160 150 180 120 200 70',8],['M120 150C110 120 116 90 130 60',6]];
   const fl=[[50,104,30],[110,140,28],[290,140,30],[240,160,26],[200,70,30],[130,60,26],[180,118,24],[70,170,22],[260,96,22]];
   art=br.map(([d,w])=>`<path d="${d}" fill="none" stroke="${DK.brown2}" stroke-width="${w+4}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${DK.brown}" stroke-width="${w}" stroke-linecap="round"/>`).join('')+[[160,96,10,10],[226,124,10,-20],[86,124,10,30],[300,170,9,40]].map(([x,y,r,a])=>dBud('mai',x,y,r,a)).join('')+fl.map(([x,y,R],j)=>dFlower('mai',x,y,R,j*23)).join('')+
   `<path d="M96 276L244 276L226 356L114 356Z" fill="#1565C0" stroke="#0D3C7A" stroke-width="4"/><path d="M110 300Q170 320 230 300M116 330Q170 348 224 330" fill="none" stroke="#E3F2FD" stroke-width="4"/><rect x="88" y="266" width="164" height="20" rx="6" fill="#E3F2FD" stroke="#0D3C7A" stroke-width="3"/>`;
   sil=[...br.map(([d,w])=>[`<path d="${d}"/>`,w+4,false]),...fl.flatMap(([x,y,R],j)=>dFlowerSil('mai',x,y,R,j*23)),[`<path d="M96 276L244 276L226 356L114 356Z"/>`,4,true],[`<rect x="88" y="266" width="164" height="20"/>`,3,true]]}
  return dz(W,H,sil,art,9)},
 lanCa(i){const W=370,H=370;
  if(i%2===0){/* đầu lân */
   const mane=Array.from({length:22},(_,k)=>{const a=k/22*Math.PI*2,x=185+Math.cos(a)*150,y=190+Math.sin(a)*140;return [dF(x),dF(y)]});
   const head='M80 120Q100 60 185 56Q270 60 290 120Q320 200 290 270Q250 320 185 322Q120 320 80 270Q50 200 80 120Z';
   const art=mane.map(([x,y],k)=>`<circle cx="${x}" cy="${y}" r="${k%2?26:30}" fill="${k%2?'#FFF3C4':'#FFB300'}" stroke="#D98500" stroke-width="2.5"/>`).join('')+
   `<path d="${head}" fill="url(#dgR)" stroke="#8E0A10" stroke-width="5"/>
<path d="M185 70L172 26Q185 10 198 26Z" fill="url(#dgG)" stroke="#A86A00" stroke-width="3"/>
<circle cx="185" cy="106" r="26" fill="#E3F2FD" stroke="#FFCB3D" stroke-width="6"/><circle cx="178" cy="99" r="7" fill="#fff"/>
<path d="M98 140Q140 112 172 140M198 140Q230 112 272 140" fill="none" stroke="#FFF3C4" stroke-width="16" stroke-linecap="round"/>
<ellipse cx="135" cy="172" rx="34" ry="30" fill="#fff" stroke="#2B1B12" stroke-width="4"/><ellipse cx="235" cy="172" rx="34" ry="30" fill="#fff" stroke="#2B1B12" stroke-width="4"/>
<circle cx="142" cy="176" r="15" fill="#2B1B12"/><circle cx="228" cy="176" r="15" fill="#2B1B12"/><circle cx="147" cy="170" r="5" fill="#fff"/><circle cx="233" cy="170" r="5" fill="#fff"/>
<path d="M100 160Q135 132 170 158M200 158Q235 132 270 160" fill="none" stroke="#FFCB3D" stroke-width="6" stroke-linecap="round"/>
<ellipse cx="185" cy="214" rx="40" ry="26" fill="#FF7043" stroke="#8E0A10" stroke-width="4"/><circle cx="170" cy="214" r="7" fill="#8E0A10"/><circle cx="200" cy="214" r="7" fill="#8E0A10"/>
<path d="M110 246Q185 330 260 246Q185 268 110 246Z" fill="#B71C1C" stroke="#7E0A0F" stroke-width="4"/>
<path d="M126 252L138 274L150 256L162 280L174 258L185 282L196 258L208 280L220 256L232 274L244 252" fill="#fff" stroke="#BDBDBD" stroke-width="2"/>
<path d="M140 300Q185 316 230 300" fill="none" stroke="#FFF3C4" stroke-width="14" stroke-linecap="round"/>
${dSpark(52,60,14)}${dSpark(320,56,14)}`;
   return dz(W,H,[...mane.map(([x,y],k)=>[`<circle cx="${x}" cy="${y}" r="${k%2?26:30}"/>`,2.5,true]),[`<path d="${head}"/>`,5,true],[`<path d="M185 70L172 26Q185 10 198 26Z"/>`,3,true]],art,9)}
  const body='M70 230C60 170 110 110 180 100C240 92 290 120 300 160C306 186 290 200 268 196C240 190 220 210 200 240C180 270 140 290 108 280C86 272 74 254 70 230Z';
  const tail='M268 196C300 210 330 190 350 150C340 200 352 240 360 270C330 250 300 240 276 222Z';
  const art=`<path d="${tail}" fill="#FF7043" stroke="#C62828" stroke-width="4"/><path d="M290 206Q320 220 348 196M286 216Q318 236 352 250" fill="none" stroke="#FFE0B2" stroke-width="3" opacity=".8"/>
<path d="M150 106C150 60 196 40 230 60C212 72 196 88 190 104Z" fill="#FF7043" stroke="#C62828" stroke-width="4"/>
<path d="M150 264C130 300 150 330 180 336C176 310 182 290 196 272Z" fill="#FF7043" stroke="#C62828" stroke-width="4"/>
<path d="${body}" fill="url(#dgG)" stroke="#C25E00" stroke-width="5"/>
${[[140,150],[170,140],[200,140],[230,148],[150,180],[180,172],[210,176],[160,210],[190,206],[130,236],[160,240]].map(([x,y])=>`<path d="M${x-12} ${y}Q${x} ${y+14} ${x+12} ${y}" fill="none" stroke="#E08A00" stroke-width="3"/>`).join('')}
<path d="M180 118C210 130 230 160 226 190C210 170 190 156 170 152Z" fill="#E53935" opacity=".85"/><path d="M120 220C140 216 160 230 160 250C140 252 124 240 120 220Z" fill="#E53935" opacity=".85"/>
<circle cx="104" cy="196" r="13" fill="#fff" stroke="#2B1B12" stroke-width="3"/><circle cx="101" cy="196" r="7" fill="#2B1B12"/>
<path d="M76 226Q88 236 100 232" fill="none" stroke="#C62828" stroke-width="4" stroke-linecap="round"/>
<path d="M80 218C60 220 44 236 36 260M84 224C70 236 66 256 70 276" fill="none" stroke="#C25E00" stroke-width="3" stroke-linecap="round"/>
<path d="M130 168Q150 190 140 214" fill="none" stroke="#FFF3C4" stroke-width="4" opacity=".7"/>
${[[60,90,14],[320,90,10],[40,170,8]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#64B5F6" stroke-width="3"/>`).join('')}${dSpark(300,300,14)}${dSpark(50,320,10)}`;
  return dz(W,H,[[`<path d="${body}"/>`,5,true],[`<path d="${tail}"/>`,4,true],[`<path d="M150 106C150 60 196 40 230 60C212 72 196 88 190 104Z"/>`,4,true],[`<path d="M150 264C130 300 150 330 180 336C176 310 182 290 196 272Z"/>`,4,true],[`<path d="M80 218C60 220 44 236 36 260"/>`,3,false]],art,9)},
 phaoHoa(i){const W=260,H=260,c=130,pal=[['#FFD23F','#FF5252','#FF9800'],['#FF4081','#FFD23F','#E040FB'],['#40C4FF','#FFD23F','#FF5252']][i%3];
  let art='',sil=[];
  for(let k=0;k<16;k++){const a=k/16*Math.PI*2+(i%2)*.2,l=k%2?92:112,x2=dF(c+Math.cos(a)*l),y2=dF(c+Math.sin(a)*l),x1=dF(c+Math.cos(a)*26),y1=dF(c+Math.sin(a)*26),col=pal[k%3];
   art+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="7" stroke-linecap="round"/><circle cx="${x2}" cy="${y2}" r="${k%2?7:9}" fill="${col}"/>`;
   sil.push([`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`,7,false],[`<circle cx="${x2}" cy="${y2}" r="${k%2?7:9}"/>`,0,true])}
  for(let k=0;k<8;k++){const a=k/8*Math.PI*2+.2,l=58;art+=`<circle cx="${dF(c+Math.cos(a)*l)}" cy="${dF(c+Math.sin(a)*l)}" r="5" fill="${pal[(k+1)%3]}"/>`}
  art+=dSpark(c,c,26,pal[0])+`<circle cx="${c}" cy="${c}" r="8" fill="#fff"/>`;sil.push([`<circle cx="${c}" cy="${c}" r="30"/>`,0,true]);
  return dz(W,H,sil,art,8)},
 thuPhap(i){const W=750,H=1060,w=S.tpWord||'Phúc',sub=TP_WORDS[w]||'';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="display:block${S.mode==='bw'?';filter:grayscale(1)':''}">${DDEFS}
<rect x="0" y="0" width="${W}" height="${H}" fill="url(#dgRL)"/>
<rect x="28" y="28" width="${W-56}" height="${H-56}" rx="10" fill="none" stroke="#FFCB3D" stroke-width="6"/><rect x="42" y="42" width="${W-84}" height="${H-84}" rx="6" fill="none" stroke="#FFCB3D" stroke-width="2"/>
${[[42,42,0],[W-42,42,90],[W-42,H-42,180],[42,H-42,270]].map(([x,y,a])=>`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 70Q0 0 70 0" fill="none" stroke="#FFCB3D" stroke-width="4"/><path d="M14 64Q14 14 64 14" fill="none" stroke="#FFCB3D" stroke-width="2"/></g>`).join('')}
${dFlower('mai',120,130,52,0)}${dFlower('dao',190,96,34,12)}${dBud('mai',80,200,12,-30)}${dFlower('dao',W-120,H-140,52,8)}${dFlower('mai',W-190,H-104,34,-10)}
<text x="${W/2+8}" y="${H/2-30}" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="${w.length>3?250:310}" fill="#7E0A0F" opacity=".55" transform="translate(8 10)">${esc(w)}</text>
<text x="${W/2+8}" y="${H/2-30}" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="${w.length>3?250:310}" fill="#FFD84A" stroke="#E8A200" stroke-width="3" paint-order="stroke">${esc(w)}</text>
${sub?dTxt(W/2,H-250,sub.toUpperCase(),44,'#FFD84A',dFit(sub.toUpperCase(),44,560)):''}
<g transform="translate(${W-170} ${H-210})"><rect x="0" y="0" width="70" height="86" rx="6" fill="#B10F16" stroke="#FFCB3D" stroke-width="3"/>${dTxt(35,30,'XUÂN',17,'#FFD84A')}${dTxt(35,58,'2027',19,'#FFD84A')}</g></svg>`},
 khungCheckin(i){const W=1090,H=760;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="display:block${S.mode==='bw'?';filter:grayscale(1)':''}">${DDEFS}
<path fill-rule="evenodd" d="M24 0H${W-24}Q${W} 0 ${W} 24V${H-24}Q${W} ${H} ${W-24} ${H}H24Q0 ${H} 0 ${H-24}V24Q0 0 24 0Z M150 170H${W-150}V${H-130}H150Z" fill="url(#dgRL)"/>
<rect x="16" y="16" width="${W-32}" height="${H-32}" rx="16" fill="none" stroke="#FFCB3D" stroke-width="5"/>
<rect x="136" y="156" width="${W-272}" height="${H-272}" rx="8" fill="none" stroke="#FFCB3D" stroke-width="8"/>
<rect x="150" y="170" width="${W-300}" height="${H-300}" fill="#fff" stroke="#8a8a8a" stroke-width="2" stroke-dasharray="10 7"/>
<text x="${W/2}" y="86" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="78" fill="#FFD84A" stroke="#8E0A10" stroke-width="4" paint-order="stroke">Tết Sum Vầy</text>
${dTxt(W/2,H-66,'XUÂN ĐINH MÙI 2027',46,'#FFD84A',{stroke:'#8E0A10',sw:4})}
<path d="M30 40C120 50 200 70 260 120" fill="none" stroke="${DK.brown}" stroke-width="10" stroke-linecap="round"/>${dFlower('mai',80,52,36,0)}${dFlower('mai',170,74,40,20)}${dFlower('mai',250,118,32,40)}
<path d="M${W-30} 40C${W-120} 50 ${W-200} 70 ${W-260} 120" fill="none" stroke="${DK.brown}" stroke-width="10" stroke-linecap="round"/>${dFlower('dao',W-80,52,36,0)}${dFlower('dao',W-170,74,40,20)}${dFlower('dao',W-250,118,32,40)}
${dLantern(76,300,.3,'Tết')}${dLantern(W-76,300,.3,'Lộc')}
${dCoin(76,560,46,null)}${dCoin(W-76,560,46,null)}${dCoin(76,660,30,null)}${dCoin(W-76,660,30,null)}
${dSpark(300,140,12)}${dSpark(W-300,140,12)}${dSpark(240,H-66,12)}${dSpark(W-240,H-66,12)}</svg>`},
 huyHieu(i){const W=227,H=227,c=113.5,v=[['CHÚC MỪNG','NĂM MỚI'],['VẠN SỰ','NHƯ Ý'],['AN KHANG','THỊNH VƯỢNG'],['TẾT','2027']][i%4];
  const art=`<circle cx="${c}" cy="${c}" r="104" fill="url(#dgR)" stroke="#8E0A10" stroke-width="4"/><circle cx="${c}" cy="${c}" r="94" fill="none" stroke="#FFCB3D" stroke-width="5"/><circle cx="${c}" cy="${c}" r="85" fill="none" stroke="#FFCB3D" stroke-width="1.4" opacity=".85"/>
${dTxt(c,c-16,v[0],v[0].length>4?28:40,'#FFD84A',dFit(v[0],28,150,.72))}${dTxt(c,c+20,v[1],v[1].length>6?24:30,'#FFD84A',dFit(v[1],v[1].length>6?24:30,150,.72))}
${dFlower('mai',c-22,c+58,15,0)}${dFlower('dao',c+22,c+58,15,10)}${dSpark(c,c-62,9)}`;
  return dz(W,H,[[`<circle cx="${c}" cy="${c}" r="104"/>`,4,true]],art,7)},
 thiep(i){const W=378,H=560,msg=String(S.cardTxt??CARD_DEF),from=String(S.cardFrom||'').trim();
  const deco=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="position:absolute;inset:0">${DDEFS}<rect x="0" y="0" width="${W}" height="${H}" fill="url(#dgRL)"/>
<rect x="12" y="12" width="${W-24}" height="${H-24}" rx="10" fill="none" stroke="#FFCB3D" stroke-width="3"/><rect x="19" y="19" width="${W-38}" height="${H-38}" rx="7" fill="none" stroke="#FFCB3D" stroke-width="1.2" opacity=".8"/>
<path d="M14 40C80 46 140 60 190 96" fill="none" stroke="${DK.brown}" stroke-width="7" stroke-linecap="round"/>${dFlower('mai',50,44,26,0)}${dFlower('mai',120,58,28,20)}${dFlower('mai',186,92,22,40)}${dBud('mai',90,76,9,30)}
${dFlower('dao',W-38,H-36,20,0)}${dFlower('dao',W-76,H-26,13,20)}${dLantern(W-56,92,.22,'Tết')}
<text x="${W/2}" y="186" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="54" fill="#FFD84A" stroke="#8E0A10" stroke-width="3" paint-order="stroke">Chúc Mừng</text>
<text x="${W/2}" y="250" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="54" fill="#FFD84A" stroke="#8E0A10" stroke-width="3" paint-order="stroke">Năm Mới</text>
${dTxt(W/2,300,'XUÂN ĐINH MÙI 2027',18,'#FFE9A8',{ls:'.12em'})}</svg>`;
  return `<div style="width:${W}px;height:${H}px;position:relative;overflow:hidden;${FF}">${deco}<div style="position:absolute;left:34px;right:34px;top:326px;bottom:${from?'92px':'70px'};display:flex;align-items:center;justify-content:center;text-align:center;background:#FFF7DE;border:2px solid #FFCB3D;border-radius:10px;padding:10px 14px;box-sizing:border-box"><div class="fitp" data-w="286" style="font-size:15px;font-weight:700;line-height:1.45;color:#7E0A0F;white-space:pre-line">${esc(msg)}</div></div>${from?`<div class="fitp" data-w="270" style="position:absolute;left:40px;right:68px;bottom:50px;text-align:center;font-weight:800;font-size:15px;color:#FFE9A8;white-space:nowrap">${esc(from)}</div>`:''}</div>`},
 theQua(i){const W=208,H=340,shape='M44 10H164L198 44V326Q198 334 190 334H18Q10 334 10 326V44Z';
  const art=`<path d="${shape}" fill="#FFF7DE" stroke="#A86A00" stroke-width="3"/>
<path d="M44 10H164L198 44V132H10V44Z" fill="url(#dgRL)"/><path d="M10 132H198" stroke="#FFCB3D" stroke-width="4"/>
<circle cx="104" cy="38" r="11" fill="#fff" stroke="#8a8a8a" stroke-width="1.6" stroke-dasharray="4 3"/>
<text x="106" y="92" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="38" fill="#FFD84A">Quà Tết</text>
${dTxt(36,174,'Gửi:',17,'#8E0A10',{fw:800})}<path d="M58 182H184" stroke="#C99A2E" stroke-width="1.6" stroke-dasharray="2 4"/><path d="M24 214H184" stroke="#C99A2E" stroke-width="1.6" stroke-dasharray="2 4"/>
${dTxt(32,252,'Từ:',17,'#8E0A10',{fw:800})}<path d="M52 260H184" stroke="#C99A2E" stroke-width="1.6" stroke-dasharray="2 4"/>
${dFlower('mai',150,302,20,0)}${dFlower('dao',178,316,13,12)}${dBud('mai',122,312,7,-30)}`;
  return dz(W,H,[[`<path d="${shape}"/>`,3,true]],art,7)},
 liXiLoc(i){const W=260,H=445,n=String(Math.max(0,parseInt(S.luckStart)||1)+i).padStart(4,'0');
  const art=`<rect x="22" y="16" width="216" height="413" rx="16" fill="url(#dgRL)" stroke="#8E0A10" stroke-width="4"/>
<rect x="34" y="28" width="192" height="389" rx="10" fill="none" stroke="#FFCB3D" stroke-width="3"/>
<path d="M26 26Q130 168 234 26Z" fill="#B10F16" opacity=".55"/><path d="M34 30Q130 160 226 30" fill="none" stroke="#FFCB3D" stroke-width="3"/>
<circle cx="130" cy="140" r="48" fill="url(#dgC)" stroke="#B37000" stroke-width="4"/><circle cx="130" cy="140" r="40" fill="none" stroke="#C8161E" stroke-width="2.5"/>
<text x="131" y="146" text-anchor="middle" dominant-baseline="middle" font-family="'Pacifico',cursive" font-size="46" fill="#C8161E">Lộc</text>
${dTxt(130,232,'LỘC ĐẦU NĂM',28,'#FFD84A',dFit('LỘC ĐẦU NĂM',28,180))}
<rect x="52" y="262" width="156" height="72" rx="10" fill="#FFF7DE" stroke="#FFCB3D" stroke-width="3"/>${dTxt(130,282,'SỐ',14,'#8E0A10',{fw:800,ls:'.2em'})}${dTxt(130,312,n,34,'#C8161E',{ls:'.06em'})}
${dFlower('mai',72,378,30,-8)}${dFlower('mai',118,398,20,20)}${dSpark(196,370,10)}${dSpark(176,400,7)}`;
  return dz(W,H,[[`<rect x="22" y="16" width="216" height="413" rx="16"/>`,4,true]],art,8)}
});

const TETS={'10':{w:378,h:378,grid:[2,3],k:1,sz:'10 cm · 6 cái / A4'},'14':{w:529,h:529,grid:[1,2],k:529/378,sz:'14 cm · 2 cái / A4'},'19':{w:718,h:718,grid:[1,1],k:718/378,sz:'19 cm · 1 cái / A4'}};
const CE_DEF='TRẢ CHẬM 0% | TRẢ TRƯỚC 0Đ';
const ceGroups=()=>{const g=[];PROGS.filter(x=>x.g==='Điện Máy Xanh').forEach(x=>{if(!g.includes(x.nhan))g.push(x.nhan)});if(!g.includes('MÁY LẠNH'))g.splice(3,0,'MÁY LẠNH');return g};
const ceProg=()=>PROGS.find(x=>x.g==='Điện Máy Xanh'&&x.nhan===String(S.ce||'').trim().toUpperCase())||null;
const ceTxt=()=>typeof S.ceTxt==='string'?S.ceTxt.trim():CE_DEF;
const ceParts=()=>ceTxt().split(' · ').map(x=>x.trim()).filter(Boolean);
const DAIS={'a4':{w:1021,h:303,grid:[1,2],k:1021/722,page:'L',sz:'Cho popup A4 · 270 × 80 mm · 2 dải / A4'},'a5':{w:722,h:214,grid:[1,5],k:1,page:'P',sz:'Cho popup A5 · 191 × 57 mm · 5 dải / A4'}};
const CES={'a4':{w:1123,h:791,grid:[1,1],k:1123/794,page:'L',sz:'Khổ A4 ngang · 1 tờ / A4',box:'270 × 80 mm'},'a5':{w:794,h:559,grid:[1,2],k:1,page:'P',sz:'Khổ A5 ngang · 2 tờ / A4',box:'191 × 57 mm'}};
const PMHS={'a4':{w:1123,h:794,grid:[1,1],k:1123/794,page:'L',sz:'A4 ngang · 1 tờ / A4'},'a5':{w:794,h:561,grid:[1,2],k:1,page:'P',sz:'A5 ngang · 2 tờ / A4'},'a6':{w:397,h:561,grid:[2,2],k:1,page:'P',sz:'A6 dọc · 4 tờ / A4'},'a7':{w:397,h:281,grid:[2,4],k:.5,page:'P',sz:'A7 ngang · 8 tờ / A4'}};
function pmhVal(){const s=String(S.pmhVal||'').trim().toUpperCase();if(!s)return null;const core=s.replace(/\s*(VNĐ|VND|ĐỒNG|Đ|D)$/,'');if(/\d/.test(core)&&/^[\d.,\s]+$/.test(core))return {n:numOnly(core),u:'Đ'};const m=s.match(/^([\d.,]+)\s*(.*)$/);return m?{n:m[1],u:m[2]}:{n:s,u:''}}
function pmhBig(v,fs,P,w,sh){const txt=!/\d/.test(v.n);return `<div class="fitp" data-w="${w}" style="font-weight:900;font-size:${txt?Math.round(fs*.42):fs}px;line-height:1.05;color:${P.txtRed};white-space:nowrap;letter-spacing:-.02em;text-shadow:${sh}px ${sh}px 0 ${P.sh}">${esc(v.n)}${v.u?`<span style="font-size:${v.u==='Đ'?.55:.4}em;margin-left:${v.u==='Đ'?.04:.12}em">${esc(v.u)}</span>`:''}</div>`}
const pmhLine=(w,h,b,P)=>`<div style="width:${w}px;height:${h}px;border-bottom:${b}px dotted ${P.ink};box-sizing:border-box"></div>`;
function pmhMua(it,fs,P,w,lw){if(!it)return `<div style="display:flex;align-items:flex-end;gap:.3em;font-weight:900;font-size:${fs}px;color:${P.txtRed};line-height:1.1"><span>MUA</span>${pmhLine(lw,Math.round(fs*1.15),Math.max(2,Math.round(fs/11)),P)}</div>`;
  const f=it.length>40?Math.round(fs*.68):it.length>22?Math.round(fs*.82):fs;
  return `<div style="font-weight:900;font-size:${f}px;line-height:1.2;color:${P.ink};max-width:${w}px;text-wrap:balance"><span style="color:${P.txtRed}">MUA</span> ${esc(it)}</div>`}
const OCTS={'93':{w:352,grid:[2,3],sz:'9,3 cm · 6 tem / A4'},'140':{w:529,grid:[1,2],sz:'14 cm · 2 tem / A4'},'190':{w:718,grid:[1,1],sz:'19 cm · 1 tem / A4'}};
const OCT='polygon(29.3% 0,70.7% 0,100% 29.3%,100% 70.7%,70.7% 100%,29.3% 100%,0 70.7%,0 29.3%)';
const HEX='polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)';
function theme(chain,P){return chain==='dmx'?{panel:P.bgRed,scheme:'A',pb:P.pillG,pt:P.pillGt}:{panel:P.bgGold,scheme:'B',pb:P.pillR,pt:P.pillRt}}

/* ======================= mẫu ======================= */
const T={
 f_a5:{g:'khac',name:'Popup A5 ngang',sz:'2 tờ / A4',w:794,h:561,page:'P',grid:[1,2],use:'form',r(d,P){
   const f=S.form,t=theme(f.chain,P),long=f.label.length>16,big=f.kind==='trieu'?150:236;
   return `<div style="width:794px;height:561px;box-sizing:border-box;border:6px solid ${P.frame};background:#fff;${FF};display:flex;overflow:hidden;position:relative">
<div style="width:334px;flex-shrink:0;background:${t.panel};border-right:2px solid ${P.sep};display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:14px 10px;box-sizing:border-box">
${lockup(314,t.scheme)}
<div style="background:${t.pb};color:${t.pt};font-weight:900;font-size:23px;padding:8px 20px;border-radius:10px;line-height:1.2;white-space:nowrap">${DATE()}</div></div>
<div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:14px 22px;box-sizing:border-box;text-align:center">
${catHtml(f.cat,26,P)}<div style="width:100%;height:3px;background:${P.txtRed}"></div>
<div style="font-weight:900;font-size:${long?26:36}px;color:${P.txtRed};line-height:1.15;white-space:nowrap">${esc(f.label)}</div>
${number(f.kind,f.num,big,P,.46,6)}<div style="width:100%;height:2px;background:${P.ink}"></div>${footHtml(f.foot,19,P)}</div>
${deco(56,'position:absolute;right:6px;top:6px',1)}</div>`}},
 f_a6:{g:'khac',name:'Popup A6 dọc',sz:'4 tờ / A4',w:397,h:561,page:'P',grid:[2,2],use:'form',r(d,P){
   const f=S.form,t=theme(f.chain,P),long=f.label.length>16,big=f.kind==='trieu'?100:126;
   return `<div style="width:397px;height:561px;box-sizing:border-box;border:5px solid ${P.frame};background:#fff;${FF};display:flex;flex-direction:column;overflow:hidden;position:relative">
<div style="background:${t.panel};border-bottom:2px solid ${P.sep};display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 10px 12px">
${lockup(292,t.scheme)}
<div style="background:${t.pb};color:${t.pt};font-weight:900;font-size:16px;padding:4px 16px;border-radius:8px;line-height:1.2;white-space:nowrap">${DATE()}</div></div>
<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:6px 14px 8px;text-align:center">
${catHtml(f.cat,18,P)}<div style="font-weight:900;font-size:${long?18:22}px;color:${P.txtRed};line-height:1.15;white-space:nowrap">${esc(f.label)}</div>
${number(f.kind,f.num,big,P,.46,4)}<div style="width:100%;height:2px;background:${P.ink}"></div>${footHtml(f.foot,13,P)}</div></div>`}},
 f_a7:{g:'khac',name:'Popup A7 ngang',sz:'8 tờ / A4',w:397,h:281,page:'P',grid:[2,4],use:'form',r(d,P){
   const f=S.form,t=theme(f.chain,P),big=f.kind==='trieu'?72:104;
   return `<div style="width:397px;height:281px;box-sizing:border-box;border:4px solid ${P.frame};background:#fff;${FF};display:flex;overflow:hidden;position:relative">
<div style="width:164px;flex-shrink:0;background:${t.panel};border-right:2px solid ${P.sep};display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:8px 6px;box-sizing:border-box">
${lockup(152,t.scheme)}
<div style="background:${t.pb};color:${t.pt};font-weight:900;font-size:11px;padding:4px 8px;border-radius:6px;line-height:1.2;white-space:nowrap">${DATE()}</div></div>
<div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:8px 10px;box-sizing:border-box;text-align:center">
${catHtml(f.cat,16,P)}<div style="width:100%;height:2px;background:${P.txtRed}"></div>
<div style="font-weight:900;font-size:${f.label.length>16?12:15}px;color:${P.txtRed};line-height:1.15;white-space:nowrap">${esc(f.label)}</div>
${number(f.kind,f.num,big,P,.46,3)}<div style="width:100%;height:1.5px;background:${P.ink}"></div>${footHtml(f.foot,10.5,P)}</div></div>`}},
 f_hex:{g:'khac',name:'Sticker lục giác 48 × 55 mm',sz:'20 tem / A4',w:181,h:209,page:'P',grid:[4,5],use:'form',nocut:1,r(d,P){
   const f=S.form,bw=S.mode==='bw',top=f.chain==='dmx'?P.bgRed:P.bgGold,sch=f.chain==='dmx'?'A':'B',lfs=f.label.length>16?7.5:9;
   const nh=f.kind==='trieu'?`<span style="font-size:33px;letter-spacing:-1px">${esc(f.num)}</span><span style="font-size:12px;margin-left:2px">TRIỆU</span>`:`<span style="font-size:38px;letter-spacing:-1px">${esc(f.num)}</span><span style="font-size:17px">%</span>`;
   return `<div style="width:181px;height:209px;position:relative;${FF}">
<div style="position:absolute;inset:0;clip-path:${HEX};background:${top};overflow:hidden"><div style="position:absolute;left:-110px;top:104px;width:401px;height:400px;border-radius:50%;background:#fff;border:${bw?'1.5px solid #000':'0'};box-sizing:border-box"></div></div>
<div style="position:absolute;left:31px;top:18px">${lockup(119,sch)}</div>
<div style="position:absolute;left:0;right:0;top:115px;display:flex;flex-direction:column;align-items:center;text-align:center">
<div style="font-weight:900;font-size:${lfs}px;color:${P.txtRed};line-height:1.25;white-space:nowrap">${esc(f.label)}</div>
<div style="display:flex;align-items:baseline;color:${P.txtRed};font-weight:900;line-height:1;white-space:nowrap;text-shadow:2px 2px 0 ${P.sh}">${nh}</div>
<div style="margin-top:3px;background:${P.pillR};color:${bw?'#fff':'#fff'};font-weight:900;font-size:7.5px;padding:2px 8px;border-radius:999px;line-height:1.3;white-space:nowrap">${DATE2()}</div></div>
<svg aria-hidden="true" width="181" height="209" viewBox="0 0 181 209" style="position:absolute;left:0;top:0"><polygon points="90.5,.5 180.5,52.5 180.5,156.5 90.5,208.5 .5,156.5 .5,52.5" fill="none" stroke="#8A8A8A" stroke-width="1" stroke-dasharray="4 3"/></svg></div>`}},
 st_oct:{g:'gia',name:'Sticker gạch giá bát giác',sz:'9,3 · 14 · 19 cm',w:352,h:352,page:'P',grid:[2,3],use:'rows',dims(){const o=OCTS[S.octSize]||OCTS['93'];return {w:o.w,h:o.w,grid:o.grid,k:o.w/352,sz:o.sz}},r(d,P){
   const n=numOnly(d.ban),g=numOnly(d.goc),kt=kemTxt(d),pfs=fitP(n,222,kt?50:56),gfs=Math.min(24,fitP(g,190,24));
   return `<div style="width:352px;height:352px;position:relative;${FF};overflow:hidden">
<div style="position:absolute;inset:0;background:${P.frame};clip-path:${OCT}"></div><div style="position:absolute;inset:8px;background:${S.mode==='bw'?'#fff':'#F6C343'};clip-path:${OCT}"></div>
<div style="position:absolute;inset:13px;background:${P.bgCream};clip-path:${OCT};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:12px 34px;box-sizing:border-box;text-align:center">
${lockup(kt?128:146,'B')}<div style="font-weight:800;font-size:${nameFs(d.ten,15,22)}px;color:${P.ink};line-height:1.15;max-width:250px;text-wrap:balance">${tenH(d.ten)}</div>
${gach2(g,gfs,P,200)}<div style="font-weight:900;font-size:11px;color:${P.txtRed};letter-spacing:.1em;line-height:1;margin-top:2px">CHỈ CÒN</div>${bigP(n,pfs,P.txtRed,3,P.sh,222)}
${kt?`<div class="fitp" data-w="232" data-min="8.5" style="margin-top:3px;background:${P.pillR};color:${P.pillRt};font-weight:900;font-size:10px;line-height:1.2;padding:3px 10px;border-radius:999px;max-width:232px;box-sizing:border-box;text-wrap:balance"><span data-tet-field="3">${kemH(kt)}</span></div>`:''}
<div style="margin-top:3px">${timeline(9.5,P.muted2)}</div></div></div>`}},
 gp_a7:{g:'gia',name:'Popup giá A7 dọc',sz:'8 tờ / A4 ngang',w:280,h:397,page:'L',grid:[4,2],use:'rows',hdr:1,r(d,P){
   const n=numOnly(d.ban),g=numOnly(d.goc),red=S.hdr!=='gold',lw=S.giamNgay?176:196,body=P.bgCream;
   return `<div style="width:280px;height:397px;box-sizing:border-box;border:6px solid ${P.frame};background:${body};${FF};position:relative;overflow:hidden;display:flex;flex-direction:column">
<div style="background:${red?P.bgRed:P.bgGold};padding:6px 10px 4px;display:flex;justify-content:center;border-bottom:4px solid ${red?P.line:P.frame}">${lockup(lw,red?'A':'B')}</div>
<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:4px 10px;text-align:center">
<div style="font-weight:800;font-size:${nameFs(d.ten,17,22)}px;color:${P.ink};line-height:1.15">${tenH(d.ten)}</div>
${gach2(g,Math.min(22,fitP(g,170,22)),P,240)}${giamRow(d,17,P)}${ticket(n,fitP(n,218,50),11,P,body,{pad:'5px 10px 7px',r:10,notch:16,w:218})}
${strip(12,P.pillG,P.pillGt,P.frame,'5px 8px',8,d,248)}</div>
<div style="display:flex;justify-content:center;padding:0 8px 7px">${timeline(9.5,P.muted2)}</div></div>`}},
 gp_a6:{g:'gia',name:'Popup giá A6 dọc',sz:'4 tờ / A4',w:397,h:561,page:'P',grid:[2,2],use:'rows',hdr:1,r(d,P){
   const n=numOnly(d.ban),g=numOnly(d.goc),red=S.hdr!=='gold',bg=red?P.bgRed:P.bgGold,lw=S.giamNgay?236:262,body=P.bgCream;
   return `<div style="width:397px;height:561px;box-sizing:border-box;background:${bg};border:${S.mode==='bw'?'4px solid #000':(red?'0':'5px solid #C8102E')};padding:8px 10px 8px;${FF};position:relative;overflow:hidden;display:flex;flex-direction:column;gap:6px">
<div style="display:flex;justify-content:center">${lockup(lw,red?'A':'B')}</div>
<div style="flex:1;background:${body};border:3px solid ${red?P.line:P.frame};border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:8px 12px;text-align:center">
<div style="font-weight:800;font-size:${nameFs(d.ten,26,24)}px;color:${P.ink};line-height:1.15">${tenH(d.ten)}</div>
${gach2(g,Math.min(32,fitP(g,250,32)),P,330)}${giamRow(d,24,P)}${ticket(n,fitP(n,308,78),16,P,body,{pad:'6px 14px 9px',r:12,notch:22,w:308})}
${strip(17,P.pillG,P.pillGt,P.frame,'7px 12px',10,d,347)}</div>
<div style="display:flex;justify-content:center">${timeline(12,red?P.onRedSoft:P.muted2)}</div></div>`}},
 gp_a5:{g:'gia',name:'Popup giá A5 ngang',sz:'2 tờ / A4',w:794,h:561,page:'P',grid:[1,2],use:'rows',hdr:1,nhan:1,r(d,P){
   const n=numOnly(d.ban),g=numOnly(d.goc),red=S.hdr==='red',bg=red?P.bgRed:P.bgGold,lw=S.giamNgay?380:430,cap=S.giamNgay?118:132,body=P.bgCream;
   return `<div style="width:794px;height:561px;box-sizing:border-box;background:${bg};border:10px solid ${P.frame};padding:8px 22px 10px;${FF};position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center">
${deco(80,'position:absolute;right:4px;top:2px',1)}
<div style="display:flex;align-items:center;gap:14px">${lockup(lw,red?'A':'B','inline')}${S.nhan?`<div style="background:${red?P.pillG:P.pillR};color:${red?P.pillGt:P.pillRt};border:2px solid ${P.edge};font-weight:900;font-size:30px;padding:4px 22px 6px;border-radius:999px;line-height:1.2;white-space:nowrap">${esc(S.nhan)}</div>`:''}</div>
<div style="font-weight:800;font-size:${nameFs(d.ten,32,30)}px;color:${red?P.onRedWhite:P.ink};line-height:1.15">${tenH(d.ten)}</div>
<div style="${red?`background:${body};border-radius:10px;padding:2px 14px;`:''}">${gach2(g,Math.min(40,fitP(g,520,40)),P,600)}</div>${giamRow(d,32,P)}
${ticket(n,fitP(n,628,cap),24,P,bg,{pad:'6px 24px 10px',r:16,notch:28,mx:20,inv:red,w:628})}
${strip(22,red?P.pillG:P.pillR,red?P.pillGt:P.pillRt,P.edge,'6px 22px',10,d,730)}${timeline(13,red?P.onRedSoft:P.muted2)}</div>`}},
 gp_a4:{g:'gia',name:'Popup giá A4 ngang',sz:'1 tờ / A4 ngang',w:1123,h:794,page:'L',grid:[1,1],use:'rows',hdr:1,nhan:1,r(d,P){
   const n=numOnly(d.ban),g=numOnly(d.goc),red=S.hdr!=='gold',bg=red?P.bgRed:P.bgGold,lw=S.giamNgay?500:540,cap=S.giamNgay?170:190,body=P.bgCream;
   return `<div style="width:1123px;height:794px;box-sizing:border-box;background:${bg};border:${S.mode==='bw'?'5px solid #000':(red?'0':'8px solid #C8102E')};padding:14px 40px 14px;${FF};position:relative;overflow:hidden;display:flex;flex-direction:column;gap:10px">
${deco(140,'position:absolute;left:4px;top:2px')}${deco(140,'position:absolute;right:4px;top:2px',1)}
<div style="display:flex;justify-content:center;align-items:center;gap:18px">${lockup(lw,red?'A':'B','inline')}${S.nhan?`<div style="background:${red?P.pillG:P.pillR};color:${red?P.pillGt:P.pillRt};border:3px solid ${P.edge};font-weight:900;font-size:40px;padding:6px 30px 8px;border-radius:999px;line-height:1.2;white-space:nowrap">${esc(S.nhan)}</div>`:''}</div>
<div style="flex:1;background:${body};border:4px solid ${red?P.line:P.frame};border-radius:22px;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:12px 24px;text-align:center">
<div style="font-weight:800;font-size:${nameFs(d.ten,46,34)}px;color:${P.ink};line-height:1.15">${tenH(d.ten)}</div>
${gach2(g,Math.min(56,fitP(g,700,56)),P,900)}${giamRow(d,42,P)}${ticket(n,fitP(n,850,cap),34,P,body,{pad:'8px 30px 14px',r:20,notch:36,border:4,mx:30,w:850})}
${strip(30,P.pillG,P.pillGt,P.frame,'8px 26px',12,d,987)}</div>
<div style="display:flex;justify-content:center">${timeline(18,red?P.onRedSoft:P.muted2)}</div></div>`}},
 g_mua2:{g:'khac',name:'Sticker Mua 2 giảm 10% (bát giác)',sz:'6 tem / A4',w:352,h:352,page:'P',grid:[2,3],use:'mua',r(d,P){
   const bw=S.mode==='bw';
   return `<div style="width:352px;height:352px;position:relative;${FF};overflow:hidden">
<div style="position:absolute;inset:0;background:${bw?'#000':'#F6C343'};clip-path:${OCT}"></div><div style="position:absolute;inset:8px;background:${bw?'#fff':'#C8102E'};clip-path:${OCT}"></div>
<div style="position:absolute;inset:14px;background:${bw?'#000':'#F6C343'};clip-path:${OCT}"></div>
<div style="position:absolute;inset:16px;background:${P.bgRed};clip-path:${OCT};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:14px 36px;box-sizing:border-box;text-align:center">
${lockup(172,'A')}<div style="font-weight:900;font-size:46px;color:${P.onRedWhite};line-height:1;letter-spacing:-.5px;margin-top:2px">${esc(S.mua)}</div>
<div style="display:flex;align-items:center;gap:8px;line-height:1"><span style="font-weight:900;font-size:26px;color:${P.onRedWhite}">GIẢM</span><span style="font-weight:900;font-size:62px;color:${bw?'#000':'#FFD54A'};letter-spacing:-1px;text-shadow:3px 3px 0 ${P.shDark}">${esc(S.muaPct)}%</span></div>
<div style="margin-top:4px">${timeline(10,P.onRedSoft)}</div></div></div>`}},
 c_ce:{g:'khac',name:'Popup lễ hội CE (ô dán dải giá)',sz:'A4 ngang · A5 ngang',w:794,h:559,page:'P',grid:[1,2],use:'ce',dims(){const c=CES[S.ceSize]||CES.a4;return {w:c.w,h:c.h,grid:c.grid,k:c.k,sz:c.sz,page:c.page}},r(d,P){
   return `<div style="width:794px;height:559px;box-sizing:border-box;background:${P.bgRed};border:${S.mode==='bw'?'4px solid #000':'0'};padding:12px 16px 14px;${FF};position:relative;overflow:hidden;display:flex;flex-direction:column;gap:10px">
${deco(104,'position:absolute;left:6px;top:4px')}${deco(104,'position:absolute;right:6px;top:4px',1)}
<div style="display:flex;justify-content:center">${lockup(520,'A','inline')}</div>
<div style="flex:1;background:${P.bgCream};border:3px solid ${P.line};border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:8px 14px">
<div style="background:${P.pillR};color:${P.pillRt};font-weight:900;font-size:32px;padding:4px 34px 6px;border-radius:999px;line-height:1.2;letter-spacing:1px;white-space:nowrap">${esc(S.ce)}</div>
<div style="width:722px;height:214px;box-sizing:border-box;border:3px dashed ${P.box};border-radius:6px;background:#fff;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:14px;color:#7A6656">Ô dán dải giá (${(CES[S.ceSize]||CES.a4).box})</div></div>
<div style="display:flex;align-items:center;justify-content:space-between;gap:14px">${stripT(ceTxt(),22,P.pillG,P.pillGt,P.edge,'6px 18px',8,470)}${timeline(15,P.onRedSoft)}</div></div>`}},
 c_dai:{g:'khac',name:'Dải giá dán Popup lễ hội CE',sz:'Popup A4 · Popup A5',w:722,h:214,page:'L',grid:[1,2],use:'rows',noprog:1,dims(){const c=DAIS[S.daiSize]||DAIS.a4;return {w:c.w,h:c.h,grid:c.grid,k:c.k,sz:c.sz,page:c.page}},r(d,P){
   const v=+String(d.ban??'').replace(/\D/g,'')||0,K=S.daiFmt!=='d';let num,suf;
   if(K&&(!v||v%1000===0)){num=v?(v/1000).toLocaleString('vi-VN').replace(/,/g,'.'):'00.000';suf='K'}else{num=numOnly(d.ban);suf='Đ'}
   const em=(num.match(/\d/g)||[]).length*.63+(num.match(/\./g)||[]).length*.29+.42,fs=Math.min(192,Math.floor(612/em));
   return `<div style="width:722px;height:214px;box-sizing:border-box;background:#fff;${FF};display:flex;align-items:center;justify-content:center;gap:14px;padding:8px 16px;overflow:hidden">
<div style="flex-shrink:0;font-weight:800;font-size:32px;line-height:1.12;color:${P.ink};text-align:left">Chỉ<br>còn:</div>
<div class="fitp" data-w="612" style="${suf==='K'?'display:flex;align-items:flex-start;':''}font-weight:900;font-size:${fs}px;line-height:1;color:${P.txtRed};white-space:nowrap;letter-spacing:-.02em;text-shadow:5px 5px 0 ${P.sh}"><span data-tet-field="2">${num}</span><span style="font-size:${suf==='K'?'.42em;margin:.06em 0 0 .04em':'.55em;margin-left:.04em'}">${suf}</span></div></div>`}},
 p_pmh:{g:'khac',name:'Popup Tặng PMH',sz:'Trị giá … mua … · A4 · A5 · A6 · A7',w:794,h:561,page:'P',grid:[1,2],use:'pmh',dims(){const c=PMHS[S.pmhSize]||PMHS.a5;return {w:c.w,h:c.h,grid:c.grid,k:c.k,sz:c.sz,page:c.page}},r(d,P){
   const t=theme(S.pmhChain==='tgdd'?'tgdd':'dmx',P),v=pmhVal(),it=String(S.pmhItem||'').trim().toUpperCase();
   if(S.pmhSize==='a6')return `<div style="width:397px;height:561px;box-sizing:border-box;border:5px solid ${P.frame};background:#fff;${FF};display:flex;flex-direction:column;overflow:hidden;position:relative">
<div style="background:${t.panel};border-bottom:2px solid ${P.sep};display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px 10px 12px">
${lockup(262,t.scheme)}
<div style="background:${t.pb};color:${t.pt};font-weight:900;font-size:16px;padding:4px 16px;border-radius:8px;line-height:1.2;white-space:nowrap">${DATE()}</div></div>
<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:8px 16px 10px;text-align:center">
<div style="background:${P.pillR};color:${P.pillRt};font-weight:900;font-size:30px;padding:2px 20px 5px;border-radius:999px;line-height:1.2;letter-spacing:1px;white-space:nowrap">TẶNG PMH</div>
<div style="display:flex;flex-direction:column;align-items:center;gap:4px"><div style="font-weight:900;font-size:17px;color:${P.ink};letter-spacing:.06em;line-height:1">TRỊ GIÁ</div>${v?pmhBig(v,74,P,350,3):pmhLine(300,62,3,P)}</div>
<div style="width:100%;height:2px;background:${P.txtRed}"></div>
${pmhMua(it,22,P,357,250)}</div></div>`;
   return `<div style="width:794px;height:561px;box-sizing:border-box;border:6px solid ${P.frame};background:#fff;${FF};display:flex;overflow:hidden;position:relative">
<div style="width:334px;flex-shrink:0;background:${t.panel};border-right:2px solid ${P.sep};display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:14px 10px;box-sizing:border-box">
${lockup(314,t.scheme)}
<div style="background:${t.pb};color:${t.pt};font-weight:900;font-size:23px;padding:8px 20px;border-radius:10px;line-height:1.2;white-space:nowrap">${DATE()}</div></div>
<div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:16px 22px;box-sizing:border-box;text-align:center">
<div style="background:${P.pillR};color:${P.pillRt};font-weight:900;font-size:50px;padding:3px 32px 8px;border-radius:999px;line-height:1.2;letter-spacing:1px;white-space:nowrap">TẶNG PMH</div>
<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><div style="font-weight:900;font-size:28px;color:${P.ink};letter-spacing:.06em;line-height:1">TRỊ GIÁ</div>${v?pmhBig(v,124,P,410,5):pmhLine(370,100,4,P)}</div>
<div style="width:100%;height:3px;background:${P.txtRed}"></div>
${pmhMua(it,34,P,416,300)}</div>
${deco(56,'position:absolute;right:6px;top:6px',1)}</div>`}},
 tt_tet:{g:'tt',name:'Chữ Tết ô vuông',sz:'10 · 14 · 19 cm',w:378,h:378,page:'P',grid:[2,3],deco:1,nocut:1,dims(){const c=TETS[S.tetSize]||TETS['10'];return {w:c.w,h:c.h,grid:c.grid,k:c.k,sz:c.sz}},r(d,P){return DECO.chuTet(d.i||0)}},
 tt_mai:{g:'tt',name:'Hoa mai 10 cm',sz:'6 cái / A4',w:370,h:370,page:'P',grid:[2,3],deco:1,nocut:1,r(d,P){return DECO.hoaMai(d.i||0)}},
 tt_dao:{g:'tt',name:'Hoa đào 10 cm',sz:'6 cái / A4',w:370,h:370,page:'P',grid:[2,3],deco:1,nocut:1,r(d,P){return DECO.hoaDao(d.i||0)}},
 tt_hoanho:{g:'tt',name:'Hoa mai, hoa đào 6 cm',sz:'15 cái / A4',w:220,h:220,page:'P',grid:[3,5],deco:1,nocut:1,r(d,P){return DECO.hoaNho(d.i||0)}},
 tt_canh:{g:'tt',name:'Cành mai, cành đào 26 cm',sz:'2 cành / A4 ngang',w:1000,h:340,page:'L',grid:[1,2],deco:1,nocut:1,r(d,P){return DECO.canh(d.i||0)}},
 tt_banh:{g:'tt',name:'Bánh chưng 9 cm',sz:'6 cái / A4',w:340,h:340,page:'P',grid:[2,3],deco:1,nocut:1,r(d,P){return DECO.banhChung(d.i||0)}},
 tt_tien:{g:'tt',name:'Tiền vàng 7 cm',sz:'12 đồng / A4',w:260,h:260,page:'P',grid:[3,4],deco:1,nocut:1,r(d,P){return DECO.tienVang(d.i||0)}},
 tt_thoi:{g:'tt',name:'Thỏi vàng 10 cm',sz:'8 thỏi / A4',w:378,h:246,page:'P',grid:[2,4],deco:1,nocut:1,r(d,P){return DECO.thoiVang(d.i||0)}},
 tt_thantai:{g:'tt',name:'Thần Tài 18 cm',sz:'2 hình / A4 ngang',w:530,h:680,page:'L',grid:[2,1],deco:1,nocut:1,r(d,P){return DECO.thanTai(d.i||0)}},
 tt_lixi:{g:'tt',name:'Bao lì xì 12 cm',sz:'6 bao / A4',w:260,h:445,page:'P',grid:[3,2],deco:1,nocut:1,r(d,P){return DECO.liXi(d.i||0)}},
 tt_den:{g:'tt',name:'Đèn lồng 16 cm',sz:'3 đèn / A4 ngang',w:340,h:605,page:'L',grid:[3,1],deco:1,nocut:1,r(d,P){return DECO.denLong(d.i||0)}},
 tt_phao:{g:'tt',name:'Dây pháo 27 cm',sz:'3 dây / A4',w:255,h:1020,page:'P',grid:[3,1],deco:1,nocut:1,r(d,P){return DECO.dayPhao(d.i||0)}},
 tt_de:{g:'tt',name:'Con dê Xuân Đinh Mùi 2027',sz:'6 cái / A4',w:370,h:370,page:'P',grid:[2,3],deco:1,nocut:1,r(d,P){return DECO.conDe(d.i||0)}},
 tt_the:{g:'tt',name:'Thẻ treo lời chúc 9 cm',sz:'6 thẻ / A4',w:340,h:360,page:'P',grid:[2,3],deco:1,nocut:1,r(d,P){return DECO.theTreo(d.i||0)}},
 tt_co:{g:'tt',name:'Dây cờ chữ',sz:'9 cờ / A4',w:250,h:330,page:'P',grid:[3,3],deco:1,nocut:1,items(){const t=String(S.flagTxt||'').toUpperCase().replace(/\s+/g,' ').trim();return [...t].map((ch,i)=>({ch,i}))},r(d,P){return DECO.dayCo(d)}},
 tt_caudoi:{g:'tt',name:'Câu đối 27 cm',sz:'3 câu / A4',w:227,h:1020,page:'P',grid:[3,1],deco:1,nocut:1,r(d,P){return DECO.cauDoi(d.i||0)}},
 tt_vienke:{g:'tt',name:'Viền kệ Tết 28,7 cm',sz:'6 dải / A4 ngang',w:1085,h:132,page:'L',grid:[1,6],deco:1,r(d,P){return DECO.vienKe(d.i||0)}},
 tt_wob:{g:'tt',name:'Wobbler lắc lư dán kệ',sz:'6 cái / A4',w:260,h:511,page:'P',grid:[3,2],deco:1,nocut:1,r(d,P){return DECO.wobbler(d.i||0)}},
 tt_treo:{g:'tt',name:'Dây treo trần 27 cm',sz:'3 dây / A4',w:255,h:1020,page:'P',grid:[3,1],deco:1,nocut:1,r(d,P){return DECO.dayTreo(d.i||0)}},
 tt_goc:{g:'tt',name:'Hoa dán góc kính 19 cm',sz:'2 góc trái, phải / A4',w:718,h:500,page:'P',grid:[1,2],deco:1,nocut:1,r(d,P){return DECO.gocKinh(d.i||0)}},
 tt_traicay:{g:'tt',name:'Dưa hấu, mâm ngũ quả, chậu quất, chậu mai',sz:'6 cái / A4',w:340,h:370,page:'P',grid:[2,3],deco:1,nocut:1,r(d,P){return DECO.traiCay(d.i||0)}},
 tt_lanca:{g:'tt',name:'Đầu lân, cá chép',sz:'6 cái / A4',w:370,h:370,page:'P',grid:[2,3],deco:1,nocut:1,r(d,P){return DECO.lanCa(d.i||0)}},
 tt_phaohoa:{g:'tt',name:'Pháo hoa 7 cm',sz:'12 cái / A4',w:260,h:260,page:'P',grid:[3,4],deco:1,nocut:1,r(d,P){return DECO.phaoHoa(d.i||0)}},
 tt_thuphap:{g:'tt',name:'Chữ thư pháp khổ A4',sz:'1 tờ / A4',w:750,h:1060,page:'P',grid:[1,1],deco:1,r(d,P){return DECO.thuPhap(d.i||0)}},
 tt_checkin:{g:'tt',name:'Khung check-in Tết khổ A4',sz:'1 tờ / A4 ngang',w:1090,h:760,page:'L',grid:[1,1],deco:1,r(d,P){return DECO.khungCheckin(d.i||0)}},
 tt_huyhieu:{g:'tt',name:'Huy hiệu cài áo 6 cm',sz:'12 cái / A4',w:227,h:227,page:'P',grid:[3,4],deco:1,nocut:1,r(d,P){return DECO.huyHieu(d.i||0)}},
 tt_thiep:{g:'tt',name:'Thiệp chúc Tết 10 × 15 cm',sz:'4 thiệp / A4',w:378,h:560,page:'P',grid:[2,2],deco:1,r(d,P){return DECO.thiep(d.i||0)}},
 tt_thequa:{g:'tt',name:'Thẻ treo quà Tết',sz:'9 thẻ / A4',w:208,h:340,page:'P',grid:[3,3],deco:1,nocut:1,r(d,P){return DECO.theQua(d.i||0)}},
 tt_lixiloc:{g:'tt',name:'Bao lì xì Lộc đầu năm (có số)',sz:'6 bao / A4',w:260,h:445,page:'P',grid:[3,2],deco:1,nocut:1,r(d,P){return DECO.liXiLoc(d.i||0)}},
};
const defaults=structuredClone(S);
function setState(settings={}){
 Object.assign(S,structuredClone(defaults),settings);
 S.form={...defaults.form,...settings.form};
}
return {
 defaults:structuredClone(defaults),programmes:PROGS,presets:PRESET,presetNames:PRESET_NAME,
 words:Object.keys(TP_WORDS),cardGreeting:CARD_DEF,ceGroups:ceGroups(),
 models:Object.entries(T).map(([id,t])=>({id,name:t.name,group:t.g,size:t.sz,use:t.use||'decor',deco:!!t.deco,header:!!t.hdr,category:!!t.nhan,noProgramme:!!t.noprog,letterItems:!!t.items})),
 describe(id,settings={}){
  setState(settings);const t=T[id];if(!t)throw Error('Mẫu Tết không tồn tại.');
  const d=t.dims?t.dims():{w:t.w,h:t.h,grid:t.grid,k:1,sz:t.sz};
  return {...d,k:d.k||1,page:d.page||t.page,noCut:!!t.nocut};
 },
 letters(settings={}){setState(settings);return T.tt_co.items();},
 render(id,settings={},row={},index=0){
  setState(settings);UID=index*100;const t=T[id];if(!t)throw Error('Mẫu Tết không tồn tại.');
  return t.r({...row,i:row.i??index},S.mode==='bw'?PB:PC);
 }
};
}
