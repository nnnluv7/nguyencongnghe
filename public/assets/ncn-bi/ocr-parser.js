(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NCNPhotoParser=api;})(globalThis,function(){
'use strict';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toUpperCase().replace(/[^A-Z0-9%/.,:\- ]/g,' ').replace(/\s+/g,' ').trim();
function number(s,integer=false){s=String(s||'').replace(/\s+/g,'').replace(/[−–]/g,'-').replace(/[^\d.,\-]/g,'');if(!s||!/[0-9]/.test(s))return null;if(integer)s=s.replace(/[.,]/g,'');else if(s.includes(',')&&s.includes('.'))s=s.replace(/,/g,'');else if(/^\d{1,3}(,\d{3})+$/.test(s))s=s.replace(/,/g,'');else s=s.replace(',','.');const v=Number(s);return Number.isFinite(v)?v:null;}
function wordsOf(data){const out=[];for(const b of data.blocks||[])for(const p of b.paragraphs||[])for(const l of p.lines||[])for(const w of l.words||[])if(w.text?.trim()&&w.bbox)out.push({...w,text:w.text.trim(),x:(w.bbox.x0+w.bbox.x1)/2,y:(w.bbox.y0+w.bbox.y1)/2,h:w.bbox.y1-w.bbox.y0});return out;}
function linesOf(words){const rows=[];for(const w of [...words].sort((a,b)=>a.y-b.y||a.x-b.x)){let row=rows.findLast(r=>Math.abs(r.y-w.y)<Math.max(6,Math.min(w.h,r.h)*.42));if(!row){row={y:w.y,h:w.h,words:[]};rows.push(row);}row.words.push(w);row.h=Math.max(row.h,w.h);row.y=row.words.reduce((s,x)=>s+x.y,0)/row.words.length;}return rows.map(r=>({...r,words:r.words.sort((a,b)=>a.x-b.x),text:r.words.sort((a,b)=>a.x-b.x).map(w=>w.text).join(' ')}));}
function inside(words,x0,y0,x1,y1){return words.filter(w=>w.x>=x0&&w.x<=x1&&w.y>=y0&&w.y<=y1);}
function textIn(words,...bounds){return linesOf(inside(words,...bounds)).map(l=>l.text).join('\n');}
function storeFrom(text){const t=norm(text);if(/2454|NHAN CO/.test(t))return '2454';if(/NGHIA THANG/.test(t))return '7902';return null;}
function findLabel(words,pattern,minY=0,maxY=Infinity,minX=0,maxX=Infinity){return linesOf(inside(words,minX,minY,maxX,maxY)).find(l=>pattern.test(norm(l.text)));}
function nearMetric(words,label,w,columns=3,integer=false){if(!label)return null;const labelX=Math.min(...label.words.map(x=>x.x)),col=Math.min(columns-1,Math.max(0,Math.floor(labelX/w*columns))),left=(col+.58)/columns*w,right=(col+.985)/columns*w;const rows=linesOf(inside(words,left,label.y+w*.013,right,label.y+w*.070)).filter(l=>/[0-9]/.test(l.text));if(!rows.length)return null;rows.sort((a,b)=>b.h-a.h||a.y-b.y);const t=rows[0].text;return number(t,integer);}
// Names come only from the Admin's existing report or the current image batch.
function nameIndex(current={}){
 const names=new Map();
 const add=(id,name)=>{id=String(id??'').trim();name=String(name??'').normalize('NFC').trim();if(/^\d{5,8}$/.test(id)&&name&&name!=='Cần nhập tên'&&!names.has(id))names.set(id,name);};
 for(const e of current.employees||[])add(e.id,e.name);
 for(const rows of Object.values(current.revenueRows||{}))for(const row of rows||[])add(row[0],row[1]);
 for(const store of Object.values(current.realtime?.stores||{}))for(const e of store.sales?.employees||[])add(e.id,e.name);
 return names;
}
function nameSuggestion(raw){
 const name=String(raw||'').normalize('NFC').replace(/\s+/g,' ').trim();
 // A common OCR spelling of the surname. Keep it marked as a suggestion;
 // an exact name already saved by the Admin always takes precedence.
 const suggested=name.replace(/^Trân(?=\s)/u,'Trần');
 return {name:suggested,changed:suggested!==name};
}
function reconcileNames(results,current){
 const names=nameIndex(current),profileIds=new Set((current.employees||[]).map(e=>e.id));
 for(const r of results)if(r.type==='health'&&r.keep!==false)for(const e of r.employees||[])profileIds.add(e.id);
 for(const r of results)if(r.type==='health'&&r.keep!==false)for(const e of r.employees||[])if(/^\d{5,8}$/.test(e.id)&&e.name&&!names.has(e.id))names.set(e.id,e.name.normalize('NFC'));
 for(const r of results){
  for(const candidate of r.identityCandidates||[]){
   const unique=[...new Set(candidate.values)];let matches=unique.filter(id=>profileIds.has(id));if(!matches.length)matches=unique.filter(id=>names.has(id));
   if(matches.length===1){const parts=candidate.path.split('.'),key=parts.pop();let obj=r;for(const part of parts)obj=obj?.[part];if(obj)obj[key]=matches[0];}
  }
  for(const e of [...(r.employees||[]),...(r.sales?.employees||[])])if(names.has(e.id))e.name=names.get(e.id);
  for(const row of r.revenueRows||[])if(names.has(row[0]))row[1]=names.get(row[0]);
 }
 return results;
}
function textRegion(path,words){
 if(!words.length)return null;
 const x=Math.max(0,Math.min(...words.map(w=>w.bbox.x0))-6),y=Math.max(0,Math.min(...words.map(w=>w.bbox.y0))-6);
 return {path,text:true,x,y,width:Math.max(...words.map(w=>w.bbox.x1))+6-x,height:Math.max(...words.map(w=>w.bbox.y1))+6-y};
}
function health(words,w,h,current,text){
 const header=textIn(words,w*.13,w*.035,w*.97,w*.115),idCandidates=inside(words,w*.13,w*.070,w*.30,w*.112).map(x=>x.text.match(/\b\d{5,8}\b/)).filter(Boolean);let id=idCandidates[0]?.[0]||null;
 const known=current.employees.find(x=>x.id===id);const nameLine=linesOf(inside(words,w*.13,w*.043,w*.76,w*.080)).sort((a,b)=>b.h-a.h)[0];const name=nameIndex(current).get(id)||nameLine?.text?.trim()||'';const store=known?.store||storeFrom(header);
 const categoryBounds=[.04,.225,.41,.595,.78];const categories=categoryBounds.map((x,i)=>{const s=textIn(words,w*x,w*.140,w*(x+.18),w*.183).replace(/[oO]/g,'0').replace(/f(?=[1lI])/g,'/').replace(/[lI](?=$|\s)/g,'1');const m=s.match(/(\d+)\s*\/\s*(\d+)/);return m&&+m[2]===current.categoryTotals[i]?+m[1]:null;});
 const revLabel=findLabel(words,/DOANH THU/,w*.36,w*.5,0,w/3),targetLabel=findLabel(words,/% TARGET/,w*.27,w*.5,w/3,w*2/3),billLabel=findLabel(words,/BILL BAN HANG/,w*.27,w*.5,w*2/3,w);
 const label=(pat,min=.27,max=.7,x0=0,x1=w)=>findLabel(words,pat,w*min,w*max,x0,x1);
 const get=(pat,min,max,x0,x1,integer=false)=>nearMetric(words,label(pat,min,max,x0,x1),w,3,integer);
 const e={id:id||'',name,store:store||'',revenue:nearMetric(words,revLabel,w),targetProjection:nearMetric(words,targetLabel,w),bills:nearMetric(words,billLabel,w,3,true),conversion:get(/% QUY [DB]OI/,.35,.55,0,w/3),installment:get(/% TRA CHAM/,.35,.55,w/3,w*2/3),attach:get(/% BAN KEM/,.35,.55,w*2/3,w),erp:get(/ERP/,.5,.7,0,w/3,true),erpPerHour:get(/DIEM THU/,.5,.7,w/3,w*2/3,true),revenuePerHour:get(/DT[QO][DP]/,.5,.7,w*2/3,w),categories,efficiency:[],units:[],history:known?[...known.history]:[null,null,null,null,null,null],action:'Đối chiếu chỉ số vừa đọc và chọn hành động theo ca.'};
 const numericRegions=[];
 const effPatterns=[/% PHU KI.N/,/% MAY LOC NU/,/% SIM/,/% VAS/,/% BAO HI.M DMX/,/% CAMERA/,/% BAO HI.M T.NG/,/% SAC DU PH.NG/,/% GIA DUNG/];
 for(let i=0;i<effPatterns.length;i++){const right=i>=5;const l=label(effPatterns[i],.66,1.0,right?w*.5:0,right?w:w*.5);let val=null;if(l){const row=inside(words,w*(right?.84:.34),l.y-w*.008,w*(right?.97:.49),l.y+w*.008).filter(x=>/\d.*%/.test(x.text));val=number(row.map(x=>x.text).join(' '));}e.efficiency.push(val);if(l)numericRegions.push({path:`employees.0.efficiency.${i}`,x:w*(right?.84:.34),y:l.y-w*.012,width:w*.135,height:w*.024});}
 const unitStart=label(/TB SAN PHAM CHINH/,1.0,h/w,0,w*.27)?.y;
 const unitRegions=[];
 const unitPatterns=[/TB SAN PHAM CHINH/,/^TIVI$/, /^TU LANH$/, /^MAY GIAT$/, /^MAY LANH$/, /^MLN$/, /^DIEN THOAI$/, /^LAPTOP$/];
 for(let i=0;i<unitPatterns.length;i++){const col=i%4;let l=unitStart?findLabel(words,unitPatterns[i],unitStart-w*.01,unitStart+w*.18,w*col/4,w*(col+1)/4):null;e.units.push(null);if(l){const rows=linesOf(inside(words,w*(col+.58)/4,l.y+w*.013,w*(col+.985)/4,l.y+w*.070)).filter(l=>/[0-9]/.test(l.text)).sort((a,b)=>b.h-a.h);if(rows.length){const ws=rows[0].words,x0=Math.min(...ws.map(x=>x.bbox.x0))-10,y0=Math.min(...ws.map(x=>x.bbox.y0))-10,x1=Math.max(...ws.map(x=>x.bbox.x1))+10,y1=Math.max(...ws.map(x=>x.bbox.y1))+10;unitRegions.push({index:i,x:x0,y:y0,width:x1-x0,height:y1-y0});}}}
 e.history[5]=e.revenue;
 const warnings=[];if(!id)warnings.push('Chưa đọc được mã nhân viên.');if(!store)warnings.push('Cần chọn siêu thị.');if(categories.some(v=>v===null))warnings.push('Có nhóm chỉ số đạt chưa đọc rõ.');if(e.revenue===null||e.bills===null)warnings.push('Cần kiểm tra doanh thu hoặc lượt bill.');
 return {type:'health',store:store||'',employees:[e],warnings,unitRegions,numericRegions,textRegions:[textRegion('employees.0.name',nameLine?.words||[])].filter(Boolean)};
}
function bestProgram(name,current){const clean=norm(name).replace(/\b[T1I]12\b/g,'').replace(/\bDT\b|\bSL\b|\bICT\b|\bDV\b/g,'').replace(/\s+/g,' ').trim(),compact=clean.replace(/[^A-Z0-9]/g,'');const unique=[...new Map(current.programs.map(p=>[p.key,p])).values()];const alias=/SMARTWATCH/.test(clean)?'19':/DI.N T(?:U|I[FR]?)\b/.test(clean)?'11':/VAY TI.N M.T/.test(clean)?'4':/MAY L[OE]C NU[OE]C/.test(clean)?'15':/L.NH.*D.NG.*M.T/.test(clean)?'16':null;if(alias)return unique.find(p=>p.key===alias)||null;let best=null,bestScore=0;for(const p of unique){const key=norm(p.name),kc=key.replace(/[^A-Z0-9]/g,'');if(clean.includes(key)||compact.includes(kc)||key.includes(clean)&&clean.length>5){if(key.length>bestScore){best=p;bestScore=key.length;}continue;}const tokens=key.split(' ').filter(x=>x.length>1),matches=tokens.filter(t=>clean.includes(t)).length,ratio=matches/tokens.length;if(ratio>.62&&ratio*10>bestScore){best=p;bestScore=ratio*10;}}return best;}
function below(words,label,w,left,right,integer=false){if(!label)return null;const selected=inside(words,left,label.y+w*.004,right,label.y+w*.027);const rows=linesOf(selected).filter(l=>/[0-9]/.test(l.text));if(!rows.length)return null;rows.sort((a,b)=>a.y-b.y);return number(rows[0].text,integer);}
function competition(words,w,h,current,text){const header=textIn(words,0,0,w,h*.075);let store=storeFrom(header);if(!store&&/7902/.test(header))store='7902';const headings=words.filter(x=>/[Tt1I]12/.test(x.text)&&x.y>w*.035);const candidates=[],numericRegions=[];
 for(const a of headings){const col=Math.min(5,Math.floor(a.x/w*6)),left=col/6*w,right=(col+1)/6*w,next= Math.min(h,...headings.filter(b=>b.y>a.y+w*.035&&Math.abs(Math.floor(b.x/w*6)-col)<1).map(b=>b.y-w*.010));const title=textIn(words,left,a.y-w*.007,right,a.y+w*.025);const matched=bestProgram(title,current);if(!matched)continue;const card=inside(words,left,a.y-w*.007,right,next);const al=findLabel(card,/TH.C HI.N/,a.y,next,left,left+(right-left)*.43),tl=findLabel(card,/TARGET/,a.y,next,left+(right-left)*.43,right),fl=findLabel(card,/(DT|S[LI1])\s*D[UY]\s*KI.N/,a.y,next,left+(right-left)*.43,right);const pctWords=card.filter(x=>/\d|^[oO][%xX]$/.test(x.text)&&x.y>a.y+w*.023&&x.y<(al?.y||a.y+w*.10)&&x.h>w*.009);pctWords.sort((a,b)=>b.h-a.h||a.y-b.y);let completion=null;if(pctWords.length){const anchor=pctWords[0];const same=card.filter(x=>Math.abs(x.y-anchor.y)<Math.max(8,anchor.h*.45)&&x.x<left+(right-left)*.60).sort((a,b)=>a.x-b.x);completion=number(same.map(x=>x.text).join(' ').replace(/^[oO](?=[%xX])/,'0'));}const unit=matched.unit;const p={id:`${store||'pending'}-${matched.key}`,store:store||'',key:matched.key,name:matched.name,unit,actual:below(card,al,w,left,left+(right-left)*.43,unit==='SL'),target:below(card,tl,w,left+(right-left)*.43,right,unit==='SL'),forecast:below(card,fl,w,left+(right-left)*.43,right,unit==='SL'),completion};if(p.target===null)p.completion=null;candidates.push(p);const pi=candidates.length-1;const rr=(field,l,x0,x1)=>{if(l)numericRegions.push({path:`programs.${pi}.${field}`,x:x0+8,y:l.y+w*.004,width:x1-x0-16,height:w*.016});};rr('actual',al||tl,left,left+(right-left)*.43);if(p.target!==null){rr('target',tl,left+(right-left)*.43,right);rr('forecast',fl||(tl?{y:tl.y+w*.025}:null),left+(right-left)*.43,right);if(pctWords.length){const aw=pctWords[0];numericRegions.push({path:`programs.${pi}.completion`,x:left+2,y:aw.bbox.y0-8,width:(right-left)*.61-2,height:aw.h+16});}}} 
 const programs=[...new Map(candidates.map(p=>[p.key,p])).values()],warnings=[];if(!store)warnings.push('Cần chọn siêu thị.');const expected=norm(header).match(/(\d+)\s+CHU.NG\s+TRINH/);if(expected&&programs.length<Number(expected[1]))warnings.push(`Nhận dạng ${programs.length}/${expected[1]} chương trình trong ảnh; các chương trình chưa đọc không được tự điền.`);else if(programs.length<10)warnings.push('Chỉ nhận dạng được một phần chương trình; xem lại ảnh hoặc chỉnh tay.');if(programs.some(p=>p.actual===null))warnings.push('Có số thực hiện chưa đọc rõ.');
 return {type:'competition',store:store||'',programs,warnings,numericRegions};}
function revenue(words,w,h,current,text){const anchors=[];for(const l of linesOf(inside(words,0,h*.4,w*.36,h))){const m=l.text.match(/\b[iIl1][dDcC]\s*[:;.,]?\s*(\d{5,8})/);if(m)anchors.push({id:m[1],y:l.y,idWords:l.words.filter(x=>/\d{5,8}/.test(x.text))});else if(/N\s*\/\s*A/i.test(l.text))anchors.push({id:null,y:l.y,na:true});}
 const rows=[],textRegions=[],idRegions=[],names=nameIndex(current);anchors.sort((a,b)=>a.y-b.y);for(let i=0;i<anchors.length;i++){const a=anchors[i],top=i?anchors[i-1].y+w*.018:h*.48,bottom=a.y+w*(a.na?.05:.01);const nameWords=inside(words,w*.08,top,w*.355,a.y-w*.008).filter(x=>!/^(id|\d{5,8}|[:;])$/i.test(x.text));const name=names.get(a.id)||(a.na?'N/A':linesOf(nameWords).map(x=>x.text).join(' ').trim());const region=textRegion(`revenueRows.${rows.length}.1`,nameWords);if(region&&!a.na)textRegions.push(region);const idRegion=textRegion(`revenueRows.${rows.length}.0`,a.idWords||[]);if(idRegion)idRegions.push({...idRegion,text:false,identifier:true});
 const val=(left,right,integer=false)=>{let rs=linesOf(inside(words,w*left,top,w*right,bottom)).filter(l=>/\d/.test(l.text));if(!rs.length)return null;rs.sort((x,y)=>y.h-x.h);return number(rs[0].text,integer);};rows.push([a.id,name||'Cần nhập tên',val(.37,.505,true),val(.51,.67,true),val(.845,1)]);}
 return {type:'revenue',store:'',revenueRows:rows,textRegions,idRegions,warnings:[...(rows.length?[]:['Chưa nhận dạng được dòng nhân viên.']),'Chọn đúng siêu thị cho ảnh doanh thu.']};}
function parse(data,width,height,current){const words=wordsOf(data),t=norm(data.text);let result;if(/DIEM THU|DT[QO][DP]\s*\/\s*GI/.test(t))result=health(words,width,height,current,data.text);else if(/TH.C HI.N/.test(t)&&/TARGET/.test(t)&&/[T1I]12/.test(t))result=competition(words,width,height,current,data.text);else if(/\b[iIl1][dDcC]\s*[:;.,]/.test(data.text))result=revenue(words,width,height,current,data.text);else result={type:'unknown',store:'',warnings:['Chưa nhận dạng được mẫu báo cáo. Hỗ trợ ảnh sức khỏe nhân viên, thẻ thi đua tháng 12 và bảng doanh thu như ảnh mẫu.']};return {...result,confidence:data.confidence||0,text:data.text};}
return {parse,wordsOf,linesOf,norm,number,health,competition,revenue,nameIndex,reconcileNames,textRegion,nameSuggestion};
});
