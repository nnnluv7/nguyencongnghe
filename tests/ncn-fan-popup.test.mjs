import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fanA4Layout,fanPriceParts,withFanPriceTemplate} from '../public/assets/ncn-popup/fan.js';
import {defaultRow,paperSize,renderDocument,importTable,validateForPrint,paginate} from '../public/assets/ncn-popup/core.js';
import {editCopy} from '../public/assets/ncn-direct/preview.js';

const catalogue=JSON.parse(readFileSync(new URL('../public/assets/ncn-popup/catalogue.json',import.meta.url),'utf8'));
test('fan board adds a Quạt Gió section while preserving every current model and layout',()=>{
 const before=JSON.stringify(catalogue),data=withFanPriceTemplate(catalogue);
 assert.equal(JSON.stringify(catalogue),before);
 assert.deepEqual(data.models.slice(0,-1),catalogue.models);assert.deepEqual(data.layouts.slice(0,-1),catalogue.layouts);
 assert.equal(data.industries.find(x=>x.id==='QG').name,'Quạt Gió');
 assert.equal(data.models.at(-1).industry,'QG');assert.equal(data.models.at(-1).variants[0].layout,fanA4Layout.id);
 assert.ok(existsSync('public'+data.models.at(-1).thumbnail));assert.equal(withFanPriceTemplate(data),data);
});
test('yellow fan board is a complete 297 × 210 mm A4 sheet and old orientations stay intact',()=>{
 assert.deepEqual(paperSize(fanA4Layout,'A4'),{w:297,h:210,orientation:'landscape',ratio:1});
 assert.deepEqual(paperSize(catalogue.layouts.find(x=>x.id==='tvtl-giam-a5'),'A5'),{w:210,h:148,orientation:'landscape',ratio:1});
 assert.deepEqual(paperSize(catalogue.layouts.find(x=>x.id==='tvtl-giam-a5'),'A4'),{w:210,h:297,orientation:'portrait',ratio:1});
 const row=defaultRow(fanA4Layout),html=renderDocument(fanA4Layout,[row]);
 assert.equal(row.qty,1);assert.deepEqual(fanA4Layout.papers,['A4']);
 assert.match(html,/@page\{size:A4 landscape;margin:0\}/);assert.match(html,/width:297mm;height:210mm/);assert.match(html,/background:#fff000/);
 assert.match(html,/text-decoration:line-through/);assert.doesNotMatch(html,/value="490\.000"|>490<|data-fan-copy=/);
});
test('price hierarchy preserves exact dong values, zero and amounts beyond number precision',()=>{
 for(const [input,leading,suffix]of [['490.000','490','.000đ'],['1,490,000đ','1.490','.000đ'],['990000','990','.000đ'],['1234567','1.234','.567đ'],['0','0','đ'],['000.000','0','đ'],['990','990','đ'],['99999999999999999','99.999.999.999.999','.999đ'],['','',''],['Liên hệ','Liên hệ','']])assert.deepEqual(fanPriceParts(input),{leading,suffix});
});
test('native input and CSV use full prices and each fan remains on its own A4 sheet',()=>{
 const rows=importTable(fanA4Layout,[['Tên sản phẩm','Model','Giá gốc','Giá bán','Số lượng'],['QUẠT LỬNG ASIA','VY628890','900.000','490.000',1],['QUẠT ĐỨNG ASIA','D16028','1.490.000','990.000',2]]);
 const html=renderDocument(fanA4Layout,rows);
 assert.equal((html.match(/class="ncn-sheet"/g)||[]).length,3);assert.deepEqual(paginate(fanA4Layout,rows).map(x=>x.length),[1,1,1]);
 for(const value of ['VY628890','D16028','900.000','1.490.000','490.000','990.000'])assert.ok(html.includes('value="'+value+'"'));
 assert.equal((html.match(/>490<\/span>/g)||[]).length,1);assert.equal((html.match(/>990<\/span>/g)||[]).length,2);
 assert.doesNotMatch(html,/<script\b|data-fan-copy=|data-ncn-copy=/);
});
test('editing a second board changes only that physical copy and no example prices print',()=>{
 const initial=defaultRow(fanA4Layout);initial.qty=2;
 let rows=editCopy(fanA4Layout,[initial],1,0,'Quạt <ASIA>').rows;rows=editCopy(fanA4Layout,rows,1,3,'490.000').rows;
 const html=renderDocument(fanA4Layout,rows);
 assert.equal((html.match(/value="Quạt &lt;ASIA&gt;"/g)||[]).length,1);assert.equal((html.match(/>490<\/span>/g)||[]).length,1);
 assert.doesNotMatch(html,/VY628890|value="900\.000"|data-fan-copy=/);
 const preview=renderDocument(fanA4Layout,rows,{preview:true,editable:true,pageIndex:1,pageLimit:1});assert.match(preview,/data-fan-copy="1"/);assert.match(preview,/data-ncn-copy="1"/);
});
test('empty required inputs block print; optional model and old price can stay blank',()=>{
 const row=defaultRow(fanA4Layout);assert.throws(()=>validateForPrint(fanA4Layout,[row]),/Tên sản phẩm/);
 row.values[0]='QUẠT';assert.throws(()=>validateForPrint(fanA4Layout,[row]),/Giá bán/);
 row.values[3]='0';assert.doesNotThrow(()=>validateForPrint(fanA4Layout,[row]));
 row.values[3]='<img src=x onerror=alert(1)>';
 const html=renderDocument(fanA4Layout,[row]);assert.doesNotMatch(html,/<img\b/);assert.match(html,/&lt;img/);
});
