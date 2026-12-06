(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NCNDashboardModel=api;})(globalThis,function(){
'use strict';
const total=(arr,fn)=>arr.reduce((s,x)=>s+(Number.isFinite(fn(x))?fn(x):0),0);
const score=e=>total(e.categories||[],x=>x);
function storeEmployees(d,scope){return d.employees.filter(e=>scope.store==='all'||e.store===scope.store);}
function choices(d,store='all'){
 const list=new Map();for(const e of d.employees)if(store==='all'||e.store===store)list.set(e.id,{id:e.id,name:e.name,store:e.store,health:true});
 for(const s of d.stores)if(store==='all'||s.id===store)for(const r of d.revenueRows[s.id]||[])if(r[0]&&!list.has(r[0]))list.set(r[0],{id:r[0],name:r[1],store:s.id,health:false});
 for(const [sid,storeData]of Object.entries(d.realtime?.stores||{}))if(store==='all'||store===sid)for(const e of storeData.sales?.employees||[])if(!list.has(e.id))list.set(e.id,{id:e.id,name:e.name,store:sid,health:false});
 return [...list.values()].sort((a,b)=>a.store.localeCompare(b.store)||a.name.localeCompare(b.name,'vi'));
}
function selectScope(d,scope,change){let next={...scope,...change};if(change.store!==undefined)next.employee='all';if(!d.stores.some(s=>s.id===next.store)&&next.store!=='all')next.store='all';if(next.employee&&next.employee!=='all'){const p=choices(d,next.store).find(e=>e.id===next.employee);if(!p||next.store!=='all'&&p.store!==next.store)next.employee='all';else if(change.employee!==undefined&&next.store==='all')next.store=p.store;}return next;}
function person(d,scope){return d.employees.find(e=>e.id===scope.employee)||null;}
function rawPerson(d,scope){const p=choices(d,scope.store).find(e=>e.id===scope.employee);if(!p)return null;const row=(d.revenueRows[p.store]||[]).find(r=>r[0]===p.id);return {...p,revenue:row?.[3]??null,share:row?.[4]??null};}
function details(d,e,extra){if(!e||!extra||extra.asOf!==d.healthAsOf)return null;const record=extra.employees?.[e.id];return record&&record.revenue===e.revenue&&record.erp===e.erp?record:null;}
function groups(d,scope,extra){const e=person(d,scope);if(scope.employee!=='all'){
 const record=details(d,e,extra);if(!record)return {rows:[],basis:'profile',missing:true};
 const ps=d.programs.filter(p=>p.store===e.store&&p.target!==null);
 return {basis:'profile',rows:ps.map(p=>({name:p.name,key:p.key,store:p.store,value:record.progress[p.key]??null,source:'Tiến độ trong hồ sơ'})),missing:false};
 }return {basis:'forecast',rows:d.programs.filter(p=>(scope.store==='all'||p.store===scope.store)&&p.target!==null).map(p=>({name:p.name,key:p.key,store:p.store,value:p.completion,source:'Dự kiến hoàn thành'})),missing:false};}
function rankedGroups(d,scope,extra,direction){return groups(d,scope,extra).rows.filter(p=>Number.isFinite(p.value)).sort((a,b)=>(direction==='top'?b.value-a.value:a.value-b.value)||a.name.localeCompare(b.name,'vi')).slice(0,10);}
function employeeRanking(d,scope){return [...storeEmployees(d,scope)].sort((a,b)=>score(b)-score(a)||(b.revenue??0)-(a.revenue??0));}
function pie(d,scope,extra){const e=person(d,scope);if(scope.employee!=='all'){
 const record=details(d,e,extra);if(!record)return {title:'Tỷ trọng nhóm hàng',rows:[],note:'Chưa có tỷ trọng nhóm hàng trong dữ liệu của hồ sơ này.'};
 return {title:'Tỷ trọng nhóm hàng',rows:record.mix.map(([name,value])=>({name,value})),note:'Theo ảnh hồ sơ. Tỷ lệ đã làm tròn nên tổng có thể chênh 100%.'};
 }if(scope.store!=='all'){
 const rows=(d.revenueRows[scope.store]||[]).filter(r=>Number.isFinite(r[4])&&r[4]>0).map(r=>({name:r[1],value:r[4],id:r[0]})),visible=total(rows,r=>r.value);
 if(visible<99.95&&visible>0)rows.push({name:'Phần chưa hiển thị',value:Math.round((100-visible)*10)/10,unknown:true});
 return {title:'Tỷ trọng DTQĐ nhân viên',rows,note:'Tỷ trọng lấy từ ảnh doanh thu. Phần bị khuất không được suy ra thành doanh thu.'};
 }const es=storeEmployees(d,scope),rev=total(es,e=>e.revenue);return {title:'Phân bổ DTQĐ nhóm hồ sơ',rows:rev>0?es.filter(e=>e.revenue>0).map(e=>({name:e.name,value:e.revenue/rev*100,id:e.id})):[],note:`Chỉ trong ${es.length} hồ sơ sức khỏe có dữ liệu. Không phải tổng doanh thu hai siêu thị.`};
}
function kpis(d,scope){const e=person(d,scope),raw=rawPerson(d,scope);
 if(scope.employee!=='all')return [
 {label:'Doanh thu quy đổi',value:e?.revenue??raw?.revenue??null,unit:'Tr',note:e?'Theo hồ sơ sức khỏe':'Giá trị làm tròn trong ảnh doanh thu',tone:'blue'},
 {label:'% Target trong hồ sơ',value:e?.targetProjection??null,unit:'%',note:'Giữ đúng tỷ lệ hiển thị trong ảnh',tone:e?.targetProjection>=100?'green':'orange'},
 {label:'Tỷ trọng trả chậm',value:e?.installment??null,unit:'%',note:e?.installment==null?'Chưa có số trong ảnh':'Theo hồ sơ nhân viên',tone:'orange'},
 {label:'Điểm thưởng ERP',value:e?.erp??null,unit:'',note:e?'Chỉ tiêu năng suất trong hồ sơ':'Chưa có hồ sơ sức khỏe',tone:'purple'},
 {label:'DTQĐ / giờ công',value:e?.revenuePerHour??null,unit:'Tr',digits:2,note:'Doanh thu quy đổi mỗi giờ',tone:'teal'},
 {label:'Tỷ lệ bán kèm',value:e?.attach??null,unit:'%',note:e?.attach==null?'Chưa có số trong ảnh':`Lượt bill: ${e.bills??'–'}`,tone:'pink'}
 ];
 const es=storeEmployees(d,scope),ps=d.programs.filter(p=>(scope.store==='all'||p.store===scope.store)&&p.target!==null),achieved=ps.filter(p=>p.completion>=100).length;
 return [
 {label:'DTQĐ nhóm hồ sơ',value:total(es,e=>e.revenue),unit:'Tr',note:`Chỉ ${es.length} nhân viên có ảnh sức khỏe`,tone:'blue'},
 {label:'Thi đua dự kiến đạt',value:achieved,unit:`/ ${ps.length}`,note:'Theo nhịp trong ảnh thi đua',tone:'green'},
 {label:'Lượt bill bán hàng',value:total(es,e=>e.bills),unit:'',note:'Tổng của nhóm hồ sơ đã nhập',tone:'orange'},
 {label:'Chỉ số sức khỏe đạt',value:total(es,score),unit:`/ ${es.length*27}`,note:'Theo mốc chấm trong báo cáo',tone:'purple'},
 {label:'Hiệu quả khai thác',value:total(es,e=>e.categories[2]),unit:`/ ${es.length*9}`,note:'Số chỉ số hiệu quả đạt',tone:'teal'},
 {label:'Hồ sơ nhân viên',value:es.length,unit:'',note:`${scope.store==='all'?d.stores.length:1} siêu thị đang chọn`,tone:'pink'}
 ];
}
return {choices,selectScope,person,rawPerson,details,groups,rankedGroups,employeeRanking,pie,kpis,storeEmployees,score};
});
