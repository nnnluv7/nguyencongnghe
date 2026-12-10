const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../public/assets/ncn-bi/ocr-parser.js');
const R=require('../public/assets/ncn-bi/ocr-runtime.js');

test('names are resolved by exact employee IDs across saved profile, revenue and Realtime data',()=>{
 const current={employees:[{id:'500001',name:'Bùi Thị Hương'}],revenueRows:{a:[['500002','Đỗ Ngọc Ánh',3,12,20]]},realtime:{stores:{a:{sales:{employees:[{id:'500003',name:'Lê Văn Tùng'}]}}}}};
 const original=structuredClone(current),results=[{type:'revenue',revenueRows:[['500001','Bui Thi Huong',1,5,20],['500002','Do Ngoc Anh',3,12,20],['500004','Nguyễn Thị Mai',2,7,30],[null,'N/A',1,1,2]]},{type:'realtime-sales',sales:{employees:[{id:'500003',name:'Le Van Tung',quantity:2,revenue:8,groups:[]}]}}];
 P.reconcileNames(results,current);
 assert.equal(results[0].revenueRows[0][1],'Bùi Thị Hương');assert.equal(results[0].revenueRows[1][1],'Đỗ Ngọc Ánh');assert.equal(results[1].sales.employees[0].name,'Lê Văn Tùng');
 assert.equal(results[0].revenueRows[2][0],'500004');assert.equal(results[0].revenueRows[2][1],'Nguyễn Thị Mai');assert.equal(results[0].revenueRows[3][0],null);assert.equal(results[0].revenueRows[3][1],'N/A');
 assert.deepEqual(current,original);assert.deepEqual(results[0].revenueRows[0].slice(2),[1,5,20]);
});
test('a later health image fixes names from earlier images in the same upload without changing their values',()=>{
 const results=[{type:'revenue',revenueRows:[['500005','Vu Thi Hong',5,10,42]]},{type:'health',keep:true,employees:[{id:'500005',name:'Vũ Thị Hồng'.normalize('NFD'),revenue:10}]}];
 P.reconcileNames(results,{employees:[]});assert.deepEqual(results[0].revenueRows,[['500005','Vũ Thị Hồng',5,10,42]]);
});
test('an excluded health image cannot rename another result and similar names never change IDs',()=>{
 const results=[{type:'revenue',revenueRows:[['500006','Bùi Thị Hương',1,2,3]]},{type:'health',keep:false,employees:[{id:'500006',name:'Tên không dùng'}]}];
 P.reconcileNames(results,{employees:[{id:'500001',name:'Bùi Thị Hương'}]});assert.deepEqual(results[0].revenueRows,[['500006','Bùi Thị Hương',1,2,3]]);
});
test('a saved corrected name takes priority over a new OCR spelling',()=>{
 const result={type:'health',employees:[{id:'500001',name:'Bùi Thị Hưởng'}]};
 P.reconcileNames([result],{employees:[{id:'500001',name:'Bùi Thị Hương'}]});assert.equal(result.employees[0].name,'Bùi Thị Hương');
});
test('text recognition includes Vietnamese while numeric refinement keeps its existing English engine',()=>{
 assert.equal(R.textLanguages,'vie');assert.ok(R.startupLanguages.includes('vie'));assert.equal(R.layoutLanguages,'eng');assert.equal(R.numericLanguages,'eng');
 assert.equal(P.norm('Doanh thu quy đổi · Bảo hiểm tổng'),'DOANH THU QUY DOI BAO HIEM TONG');
});
test('a surname suggestion stays reviewable and never changes the same spelling inside a given name',()=>{
 assert.deepEqual(P.nameSuggestion('Trân Hữu Minh'),{name:'Trần Hữu Minh',changed:true});
 assert.deepEqual(P.nameSuggestion('Bùi Ngọc Trân'),{name:'Bùi Ngọc Trân',changed:false});
 const result={type:'health',employees:[{id:'500001',name:P.nameSuggestion('Trân Hữu Minh').name}]};
 P.reconcileNames([result],{employees:[{id:'500001',name:'Trân Hữu Minh'}]});assert.equal(result.employees[0].name,'Trân Hữu Minh');
});
test('conflicting OCR ID candidates are resolved only by exact IDs in profiles, not similar spellings',()=>{
 const r={type:'revenue',revenueRows:[['500009','Vu Thi Hong',5,10,42]],identityCandidates:[{path:'revenueRows.0.0',values:['500001','500009']}]};
 P.reconcileNames([r],{employees:[{id:'500001',name:'Vũ Thị Hồng'}],revenueRows:{a:[['500009','Tên cũ',5,10,42]]}});
 assert.deepEqual(r.revenueRows,[['500001','Vũ Thị Hồng',5,10,42]]);
 const unknown={type:'revenue',revenueRows:[['500004','Bùi Thị Hương',1,2,3]],identityCandidates:[{path:'revenueRows.0.0',values:['500004','500005']}]};
 P.reconcileNames([unknown],{employees:[{id:'500001',name:'Bùi Thị Hương'}]});assert.equal(unknown.revenueRows[0][0],'500004');
});
test('a misread id label still gives separate first and second employees without swallowing the table header',()=>{
 const word=(text,x,y,width=80)=>({text,x,y,h:20,bbox:{x0:x-width/2,x1:x+width/2,y0:y-10,y1:y+10}});
 const words=[word('HANG BI',200,610),word('Bui Thi Huong',210,650,180),word('ic:',115,720,25),word('500001',200,720),word('3',450,670),word('12',570,670),word('35%',900,670),word('Le Van Tung',210,790,160),word('id:',115,860,25),word('500002',200,860),word('2',450,810),word('8',570,810),word('25%',900,810)];
 const result=P.revenue(words,1000,1300,{employees:[]},'');
 assert.deepEqual(result.revenueRows.map(r=>r.slice(0,2)),[['500001','Bui Thi Huong'],['500002','Le Van Tung']]);
 assert.equal(result.idRegions.length,2);assert.equal(result.textRegions.length,2);
});
