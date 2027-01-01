import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {models,layoutFor,defaultRow,normalizeRows,validateRows,expandedCopies,paperSize,renderDocument,importTable,sampleCSV,parseCSV} from '../public/assets/ncn-tet/core.js';
import {editCopy} from '../public/assets/ncn-direct/preview.js';

test('all 42 retained models and 51 sizes stay on real A4 sheets in both print modes',async()=>{
 assert.equal(models.length,42);assert.equal(models.reduce((n,m)=>n+m.variants.length,0),51);
 for(const model of models){
  await access('public'+model.thumbnail);
  for(const variant of model.variants){
   const layout=layoutFor(model.id,variant.id),size=paperSize(layout),d=layout.dimensions;
   assert.ok(d.w>0&&d.h>0&&layout.perPage>0);
   for(const mode of ['color','bw']){
    const html=renderDocument(layout,[defaultRow(layout)],{settings:{mode},preview:true,pageLimit:1});
    assert.match(html,new RegExp('@page\\{size:A4 '+size.orientation));
    assert.equal((html.match(/class="ncn-sheet"/g)||[]).length,1,variant.id);
    assert.doesNotMatch(html,/<script\b|(?:src|href)="https?:|onerror=/i,variant.id);
    assert.ok(html.includes('width:'+size.w+'mm;height:'+size.h+'mm'),variant.id);
   }
  }
 }
});
test('a seventh price label starts a second sheet; a preview requests only its selected page',()=>{
 const layout=layoutFor('st_oct'),row=defaultRow(layout);row.qty=7;row.values=['Tủ lạnh','12.990.000','9.990.000',''];
 const html=renderDocument(layout,[row]);assert.equal((html.match(/class="ncn-sheet"/g)||[]).length,2);assert.equal((html.match(/>Tủ lạnh</g)||[]).length,7);
 const last=renderDocument(layout,[row],{preview:true,pageIndex:1,pageLimit:1});assert.equal((last.match(/class="ncn-sheet"/g)||[]).length,1);assert.equal((last.match(/>Tủ lạnh</g)||[]).length,1);
});
test('editing one physical copy preserves other copies and empty placeholders never print',()=>{
 const layout=layoutFor('st_oct'),initial=[defaultRow(layout)];
 let rows=editCopy(layout,initial,4,0,'Tivi <mới>').rows;rows=editCopy(layout,rows,4,2,'9.990.000').rows;
 const html=renderDocument(layout,rows);
 assert.equal((html.match(/>Tivi &lt;mới&gt;</g)||[]).length,1);assert.doesNotMatch(html,/TÊN SẢN PHẨM|data-tet-copy=|data-ncn-copy=/);
 assert.equal(expandedCopies(layout,rows).length,6);assert.equal(initial[0].values[0],'');
});
test('unsafe markup is escaped and numeric prices are validated before print',()=>{
 const layout=layoutFor('gp_a6'),row=defaultRow(layout);row.qty=1;row.values=['<img src=x onerror=alert(1)>','12.990.000','9.990.000','<script>alert(1)</script>'];
 const html=renderDocument(layout,[row],{settings:{from:'" onload="x'}});assert.doesNotMatch(html,/<img\b|<script\b|onload="x/);assert.match(html,/&lt;img/);
 assert.doesNotThrow(()=>validateRows(layout,[row]));
 for(const value of ['miễn phí','1e9','9'.repeat(16)]){const bad=structuredClone(row);bad.values[2]=value;assert.throws(()=>validateRows(layout,[bad]),/Giá còn/);}
 for(const qty of [0,-1,1.5,1501])assert.throws(()=>normalizeRows(layout,[{...row,qty}]),/số lượng/);
});
test('per-field font sizes are preserved in preview and final print',()=>{
 const layout=layoutFor('st_oct'),row=defaultRow(layout);row.qty=1;row.values=['Tivi','','9.990.000',''];row.scales=[75,100,80,100];
 for(const preview of [true,false]){
  const html=renderDocument(layout,[row],{preview});assert.match(html,/data-tet-field="0" style="font-size:75%"/);assert.match(html,/data-tet-field="2" style="font-size:80%"/);
 }
});
test('Excel/CSV maps independent names, prices and quantities without dropping the last product',()=>{
 const layout=layoutFor('gp_a7'),table=[['Tên sản phẩm','Giá gốc','Giá còn','Số lượng','Ưu đãi riêng'],['Tivi','12.990.000','9.990.000',8,'Bảo hành'],['Tủ lạnh','8.990.000','6.990.000',1,'']];
 const rows=importTable(layout,table),html=renderDocument(layout,rows);assert.equal(expandedCopies(layout,rows).length,9);assert.equal((html.match(/class="ncn-sheet"/g)||[]).length,2);assert.match(html,/Tủ lạnh/);
 assert.equal(parseCSV(sampleCSV(layout))[0].includes('Giá còn'),true);
 assert.throws(()=>importTable(layout,[['Tên sản phẩm'],['Tivi']]),/Thiếu cột/);
});
test('letter flags expand complete sets and decorations retain independent numbering',()=>{
 const flags=layoutFor('tt_co'),row=defaultRow(flags);row.values[0]='TẾT 2027';row.qty=2;
 const copies=expandedCopies(flags,[row]);assert.equal(copies.length,16);assert.deepEqual(copies.slice(0,8).map(c=>c.data.ch),[...'TẾT 2027']);
 const lucky=layoutFor('tt_lixiloc'),ticket=defaultRow(lucky);ticket.qty=2;ticket.values[0]='7';const html=renderDocument(lucky,[ticket]);assert.match(html,/>0007</);assert.match(html,/>0008</);
});
test('print fonts are bundled locally with licenses and every exported asset can be embedded',async()=>{
 const css=await readFile('public/assets/ncn-tet/fonts.css','utf8');assert.doesNotMatch(css,/https?:/);
 const urls=[...css.matchAll(/url\(([^)]+)\)/g)].map(m=>m[1]);assert.equal(urls.length,10);for(const url of urls)await access('public'+url);
 for(const family of ['baloo2','bevietnampro','pacifico','paytoneone'])await access('public/assets/ncn-tet/fonts/'+family+'-OFL.txt');
 const layout=layoutFor('st_oct'),html=renderDocument(layout,[defaultRow(layout)],{preview:true,fontCSS:css,assets:Object.fromEntries(urls.map(url=>[url,'data:font/woff2;base64,AA==']))});assert.doesNotMatch(html,/url\(\/assets\//);assert.match(html,/data:font\/woff2/);
});
test('independent numbered envelope groups each begin with their entered starting number',()=>{
 const layout=layoutFor('tt_lixiloc'),a=defaultRow(layout,'a'),b=defaultRow(layout,'b');a.qty=2;a.values[0]='7';b.qty=2;b.values[0]='100';
 const html=renderDocument(layout,[a,b]);for(const n of ['0007','0008','0100','0101'])assert.match(html,new RegExp('>'+n+'<'));
 assert.doesNotMatch(html,/>0102<|>0103</);
});
test('discount preview has a stable update target even before the first real reduction',()=>{
 const layout=layoutFor('gp_a7'),row=defaultRow(layout);row.qty=1;row.values=['Tivi','12.990.000','9.990.000',''];
 let html=renderDocument(layout,[row],{settings:{giamNgay:true}});assert.match(html,/data-tet-savings/);assert.match(html,/>3\.000\.000</);
 row.values[2]='12.990.000';html=renderDocument(layout,[row],{settings:{giamNgay:true}});assert.match(html,/data-tet-savings style="display:none/);
});
