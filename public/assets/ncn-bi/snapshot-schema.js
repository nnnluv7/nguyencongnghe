(function(root,factory){const rt=typeof module==='object'&&module.exports?require('./realtime-model.js'):root.NCNRealtimeModel;const api=factory(rt);if(typeof module==='object'&&module.exports)module.exports=api;else root.NCNSnapshotSchema=api;})(globalThis,function(rtModel){
'use strict';
const categoryMax=[6,3,9,8,1];
function validNumber(x,nullable=true){return (nullable&&x===null)||(typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<1e12);}
function validateSnapshot(d){
 if(!d||d.schemaVersion!==1||!Array.isArray(d.employees)||!Array.isArray(d.programs)||!Array.isArray(d.stores)||!Array.isArray(d.sources))throw Error('File không đúng cấu trúc báo cáo NCN phiên bản 1.');
 if(d.employees.length>100||d.programs.length>500||d.sources.length>100)throw Error('File có quá nhiều dòng.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d.snapshotDate)||!/^\d{4}-\d{2}-\d{2}$/.test(d.healthAsOf)||!d.month)throw Error('Thiếu ngày báo cáo.');
 const stores=new Set(d.stores.map(x=>x.id));if(stores.size!==d.stores.length||!stores.size||d.stores.some(s=>!['7902','2454'].includes(s.id)||!s.name||!s.benchmarks||!Array.isArray(s.priorities)))throw Error('Thiếu hoặc trùng siêu thị.');
 for(const s of d.stores)for(const k of ['revenue','bills','attach','revenuePerHour','erpPerHour'])if(!validNumber(s.benchmarks[k]))throw Error('Mốc so sánh siêu thị không hợp lệ.');
 const ids=new Set();for(const e of d.employees){if(!/^\d{1,12}$/.test(e.id)||ids.has(e.id)||!stores.has(e.store)||typeof e.name!=='string'||!e.name.trim())throw Error('Nhân viên thiếu thông tin hoặc bị trùng.');ids.add(e.id);if(!Array.isArray(e.categories)||e.categories.length!==5||e.categories.some((v,i)=>!Number.isInteger(v)||v<0||v>categoryMax[i]))throw Error(`Số chỉ số đạt của ${e.name} chưa hợp lệ.`);for(const key of ['revenue','bills','targetProjection','attach','conversion','installment','erp','erpPerHour','revenuePerHour'])if(!validNumber(e[key]))throw Error(`Giá trị ${key} của ${e.name} chưa hợp lệ.`);if(!Array.isArray(e.efficiency)||e.efficiency.length!==9||!e.efficiency.every(v=>validNumber(v))||!Array.isArray(e.units)||e.units.length!==8||!e.units.every(v=>validNumber(v))||!Array.isArray(e.history)||e.history.length!==6||!e.history.every(v=>validNumber(v)))throw Error(`Chi tiết của ${e.name} chưa hợp lệ.`);}
 const pids=new Set();for(const p of d.programs){if(!stores.has(p.store)||typeof p.name!=='string'||!p.name||pids.has(p.id)||!['DT','SL'].includes(p.unit))throw Error('Chương trình thiếu thông tin hoặc bị trùng.');pids.add(p.id);for(const k of ['actual','target','forecast','completion'])if(!validNumber(p[k])||(p[k]!==null&&p[k]<0))throw Error(`Giá trị chương trình ${p.name} chưa hợp lệ.`);}
 for(const s of d.sources)if(typeof s.file!=='string'||(!/^assets\/[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp)$/.test(s.file)&&!s.file.startsWith('local-source:'))||!stores.has(s.store))throw Error('Đường dẫn ảnh nguồn chưa hợp lệ.');
 for(const key of ['categoryLabels','categoryTotals','efficiencyLabels','unitLabels','notes'])if(!Array.isArray(d[key]))throw Error('Thiếu nhãn dữ liệu.');
 if(d.categoryLabels.length!==5||d.categoryTotals.some((v,i)=>v!==categoryMax[i])||d.categoryTotals.length!==5||d.efficiencyLabels.length!==9||d.unitLabels.length!==8)throw Error('Các nhóm chỉ số không đúng cấu trúc.');
 if(!d.revenueRows||typeof d.revenueRows!=='object')throw Error('Thiếu bảng tỷ trọng doanh thu.');
 for(const rows of Object.values(d.revenueRows)){if(!Array.isArray(rows)||rows.length>100)throw Error('Bảng doanh thu chưa hợp lệ.');for(const r of rows)if(!Array.isArray(r)||r.length!==5||typeof r[1]!=='string'||r.slice(2).some(v=>!validNumber(v)))throw Error('Dòng doanh thu chưa hợp lệ.');}
 if(d.realtime&&rtModel)rtModel.validate(d.realtime);
 return d;
}
return {validateSnapshot};
});
