(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NCNRealtimeModel=api;})(globalThis,function(){
'use strict';
const sum=(xs,key)=>xs.length&&xs.every(x=>Number.isFinite(x?.[key]))?xs.reduce((a,x)=>a+x[key],0):null;
const date=x=>String(x||'').slice(0,10);
const sectionDate=s=>date(s?.asOf);
const allowed=new Set(['7902','2454']);
function validate(rt){
 if(rt==null)return;
 const fail=()=>{throw Error('Dữ liệu Realtime chưa hợp lệ.');};
 if(rt.schemaVersion!==1||!rt.stores||Array.isArray(rt.stores))fail();
 const numeric=(obj,keys)=>{for(const k of keys)if(obj[k]!==null&&obj[k]!==undefined&&(!Number.isFinite(obj[k])||Math.abs(obj[k])>1e12))fail();};
 const stamp=s=>{if(!s||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:\+07:00|Z)$/.test(s.asOf)||!Number.isFinite(Date.parse(s.asOf)))fail();};
 for(const [id,store]of Object.entries(rt.stores)){
  if(!allowed.has(id)||!store||typeof store!=='object')fail();
  if(store.summary){stamp(store.summary);numeric(store.summary,['revenueConverted','forecastDay','targetDay','completionDay','compared3Months','baseline3Months','ssg','priorYearDay','serviceRate','installmentRate','profitActual','profitTarget','profitCompletion','workProgress','loans']);}
  if(store.sales){const s=store.sales;stamp(s);if(s.basis!=='actual'||!Array.isArray(s.employees)||s.employees.length>100)fail();numeric(s,['totalQuantity','totalRevenue']);const ids=new Set();for(const e of s.employees){if(!/^\d{1,12}$/.test(e.id)||ids.has(e.id)||typeof e.name!=='string'||!e.name||!Array.isArray(e.groups)||e.groups.length>100)fail();ids.add(e.id);numeric(e,['quantity','revenue']);for(const g of e.groups){if(typeof g.name!=='string'||g.name.length>200)fail();numeric(g,['quantity','revenue']);}}}
  if(store.competition){const c=store.competition;stamp(c);if(!Array.isArray(c.rows)||c.rows.length>100)fail();const keys=new Set();for(const p of c.rows){if(typeof p.key!=='string'||keys.has(p.key)||typeof p.name!=='string'||!['DT','SL'].includes(p.unit))fail();keys.add(p.key);numeric(p,['actual','target','completion','forecast']);}}
 }
 if(rt.history!==undefined){if(!Array.isArray(rt.history)||rt.history.length>400)fail();for(const h of rt.history){if(!allowed.has(h.store)||!/^\d{4}-\d{2}-\d{2}$/.test(h.date))fail();numeric(h,['revenueConverted','revenueActual']);}}
}
function select(d,scope){return d.stores.filter(s=>scope.store==='all'||s.id===scope.store).map(s=>({...s,...d.realtime?.stores?.[s.id]}));}
function compatible(sections){const ds=sections.map(sectionDate);return ds.length>0&&ds.every(x=>x&&x===ds[0]);}
function overview(d,scope){
 const stores=select(d,scope),summaries=stores.map(s=>s.summary),sales=stores.map(s=>s.sales),person=scope.employee!=='all';
 const summariesOK=compatible(summaries),salesOK=compatible(sales);
 const people=stores.flatMap(s=>(s.sales?.employees||[]).filter(e=>!person||e.id===scope.employee).map(e=>({...e,store:s.id,asOf:s.sales.asOf})));
 const converted=!person&&summariesOK?sum(summaries,'revenueConverted'):null,target=!person&&summariesOK?sum(summaries,'targetDay'):null;
 return {stores,people,converted,target,actual:salesOK?person?sum(people,'revenue'):sum(sales,'totalRevenue'):null,quantity:salesOK?person?sum(people,'quantity'):sum(sales,'totalQuantity'):null,forecast:!person&&summariesOK?sum(summaries,'forecastDay'):null,completion:!person&&summariesOK?(stores.length===1?summaries[0].completionDay:target>0?converted/target*100:null):null,summaryDate:summariesOK?sectionDate(summaries[0]):null,salesDate:salesOK?sectionDate(sales[0]):null,summariesOK,salesOK};
}
function aggregatePrograms(stores){
 const sections=stores.map(s=>s.competition);if(!compatible(sections))return [];
 const keys=[...new Set(sections.flatMap(s=>s.rows.map(p=>p.key)))];
 return keys.map(key=>{const rows=sections.map(s=>s.rows.find(p=>p.key===key));const first=rows.find(Boolean);const actual=rows.every(Boolean)?sum(rows,'actual'):null,target=rows.every(Boolean)?sum(rows,'target'):null;return {...first,actual,target,completion:stores.length===1?first.completion:target>0&&actual!==null?actual/target*100:null,forecast:null};});
}
function mergeSection(d,store,kind,section){
 if(!allowed.has(store)||!['summary','sales','competition'].includes(kind))throw Error('Chọn đúng siêu thị và loại Realtime.');
 d.realtime||={schemaVersion:1,stores:{},history:[]};const rt=d.realtime;rt.stores[store]||={};const previous=rt.stores[store][kind];
 if(previous&&Date.parse(previous.asOf)>Date.parse(section.asOf))throw Error('Ảnh Realtime cũ hơn dữ liệu đang lưu. Kiểm tra lại thời điểm ảnh.');
 rt.stores[store][kind]=section;rt.history||=[];
 if(kind==='summary'||kind==='sales'){const day=sectionDate(section),record=rt.history.find(h=>h.store===store&&h.date===day)||{store,date:day,revenueConverted:null,revenueActual:null};if(kind==='summary')record.revenueConverted=section.revenueConverted;else record.revenueActual=section.totalRevenue;rt.history=rt.history.filter(h=>!(h.store===store&&h.date===day));rt.history.push(record);rt.history.sort((a,b)=>a.date.localeCompare(b.date));rt.history=rt.history.slice(-400);}
 validate(rt);return d;
}
return {validate,select,overview,aggregatePrograms,mergeSection,compatible,sectionDate,sum};
});
