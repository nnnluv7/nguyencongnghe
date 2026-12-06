(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NCNRealtimeParser=api;})(globalThis,function(){
'use strict';
function parse(data,w,h,current,P){
 const words=P.wordsOf(data),lines=P.linesOf(words),norm=P.norm,t=norm(data.text),near=(a,b,tolerance)=>Math.abs(a-b)<tolerance;
 const text=(l)=>norm(l?.text),store= /2454|NHAN CO/.test(t)?'2454':/NGHIA TH.NG|7902/.test(t)?'7902':'';
 const dateMatch=String(data.text).match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})/),timeMatch=String(data.text).match(/\b([01]?\d|2[0-3]):([0-5]\d):([0-5]\d)\b/)||String(data.text).match(/\b([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?\b/);
 const sourceDay=dateMatch?`${dateMatch[3]}-${dateMatch[2].padStart(2,'0')}-${dateMatch[1].padStart(2,'0')}`:'';
 const sourceTime=timeMatch?`${timeMatch[1].padStart(2,'0')}:${timeMatch[2]}:${timeMatch[3]||'00'}`:'';
 const common={store,sourceDay,sourceTime,confidence:data.confidence||0,text:data.text,warnings:['Đối chiếu thời điểm và các số đã nhận dạng trước khi áp dụng.']};
 if(/TARGET NGAY|HT NGAY/.test(t)&&/TH.C HI.N/.test(t)&&/[T1I]12/.test(t)){
  const r=P.competition(words,w,h,current,data.text);return {...common,...r,type:'realtime-competition',sourceDay,sourceTime,programs:r.programs.map(p=>({...p,forecast:null})),numericRegions:(r.numericRegions||[]).filter(x=>!x.path.endsWith('.forecast'))};
 }
 if(/HT TARGET NGAY|SSG H.M NAY/.test(t)&&/TARGET NGAY|TB3T/.test(t)){
  const columnLines=[...P.linesOf(words.filter(x=>x.x<w/2)),...P.linesOf(words.filter(x=>x.x>=w/2))];
  const patterns={revenueConverted:/^DT QUY [D0][DO06]?[I1]$/,loans:/^DT QUY .*KHO.N VAY/,forecastDay:/^DT D. KI.N NGAY/,completionDay:/HT TARGET NGAY/,compared3Months:/^TT VS TB 3 TH.NG/,ssg:/^SSG H.M NAY/,serviceRate:/^TLPVTC H.M NAY/,installmentRate:/^T. TR.NG TR. CH.M/,profitCompletion:/HT LNQ/,workProgress:/THO[I1] ?GIAN ?L.M VI.C/};
  const allLabels=Object.entries(patterns).map(([key,pattern])=>({key,line:columnLines.find(l=>pattern.test(text(l)))})).filter(x=>x.line);
  const summary={};for(const key of ['revenueConverted','loans','forecastDay','completionDay','compared3Months','ssg','serviceRate','installmentRate','profitCompletion','workProgress','targetDay','baseline3Months','priorYearDay','profitActual','profitTarget'])summary[key]=null;
  for(const {key,line}of allLabels){const x=Math.min(...line.words.map(x=>x.x)),col=x<w/2?0:1,left=col*w/2,right=(col+1)*w/2,next=Math.min(h,...allLabels.filter(a=>a.line.y>line.y+w*.05&&Math.floor(Math.min(...a.line.words.map(x=>x.x))/(w/2))===col).map(a=>a.line.y-w*.02));
   const rows=P.linesOf(words.filter(x=>x.x>left+w*.02&&x.x<right-w*.02&&x.y>line.y+w*.02&&x.y<Math.min(next,line.y+w*.17))).filter(l=>l.h>line.h*1.1&&/^[-+]?\s*[\d.,]+\s*%?$/.test(l.text.trim())).sort((a,b)=>b.h-a.h||a.y-b.y);
   if(rows.length&&key!=='workProgress')summary[key]=P.number(rows[0].text);
  }
  const after=(pat)=>{const l=columnLines.find(l=>pat.test(text(l)));return l?P.number((l.text.match(/[-+]?\d+(?:[.,]\d+)?/g)||[]).at(-1)):null;};
  summary.targetDay=after(/^TARGET NGAY/);summary.baseline3Months=after(/^TB3T/);
  const prior=columnLines.find(l=>/^[A-Z]{4} \d{1,2}\/\d{1,2}\/20\d{2}[: ]/.test(text(l)));if(prior)summary.priorYearDay=P.number(prior.text.split(':').at(-1).match(/[-+]?\d+(?:[.,]\d+)?/)?.[0]);
  const profit=columnLines.find(l=>/D.T.*TARGET/.test(text(l)));if(profit){const m=profit.text.match(/(\d+(?:[.,]\d+)?)\s*[·:;].*?(\d+(?:[.,]\d+)?)/);if(m){summary.profitActual=P.number(m[1]);summary.profitTarget=P.number(m[2]);}else{const ns=profit.text.match(/\d+(?:[.,]\d+)?/g)||[];if(ns.length>=2){summary.profitActual=P.number(ns[0]);summary.profitTarget=P.number(ns[1]);}}}
  const progressLine=lines.find(l=>/THO[I1] ?GIAN ?L.M VI.C/.test(text(l)));if(progressLine){const percentages=words.filter(x=>near(x.y,progressLine.y,w*.04)&&/\d.*%/.test(x.text));if(percentages.length)summary.workProgress=P.number(percentages.at(-1).text);}
  return {...common,type:'realtime-summary',summary};
 }
 if(/B.O C.O B[IL1]/.test(t)&&/DOANH THU/.test(t)&&/\b\d{6}\b/.test(t)){
  const header=lines.find(l=>/DOANH THU/.test(text(l))&&l.y>h*.08),minY=header?.y||h*.10;
  const rows=lines.filter(l=>l.y>minY+w*.015),employees=[],numericRegions=[];let active=null,totalQuantity=null,totalRevenue=null;
  const known=new Map(current.employees.map(e=>[e.id,e.name]));
  for(const l of rows){const labelWords=l.words.filter(x=>x.x<w*.54),label=labelWords.map(x=>x.text).join(' '),id=label.match(/\b(\d{5,8})\b/),quantity=P.number(l.words.filter(x=>x.x>w*.54&&x.x<w*.77).map(x=>x.text).join(' ')),revenue=P.number(l.words.filter(x=>x.x>=w*.77).map(x=>x.text).join(' '));
   if(/^T[O0]NG/.test(norm(label))){totalQuantity=quantity;totalRevenue=revenue;continue;}
   if(id){active={id:id[1],name:known.get(id[1])||label.replace(id[0],'').replace(/^\s*[-–:]+/,'').trim(),quantity,revenue,groups:[]};employees.push(active);for(const [field,x0,x1]of [['quantity',.54,.77],['revenue',.77,.99]])numericRegions.push({path:`sales.employees.${employees.length-1}.${field}`,x:w*x0,y:l.y-w*.022,width:w*(x1-x0),height:w*.044});}
   else if(active&&label&&(quantity!==null||revenue!==null)){active.groups.push({name:label,quantity,revenue});for(const [field,x0,x1]of [['quantity',.54,.77],['revenue',.77,.99]])numericRegions.push({path:`sales.employees.${employees.length-1}.groups.${active.groups.length-1}.${field}`,x:w*x0,y:l.y-w*.022,width:w*(x1-x0),height:w*.044});}
  }
  return {...common,type:'realtime-sales',numericRegions,sales:{basis:'actual',employees,totalQuantity,totalRevenue},warnings:[...common.warnings,...(!store?['Chọn siêu thị cho bảng BI; ảnh có thể không hiện tên siêu thị.']:[]),...(!sourceDay?['Ảnh BI không có ngày: nhập đúng ngày báo cáo, không dùng ngày tải ảnh thay thế.']:[])]};
 }
 return null;
}
return {parse};
});
