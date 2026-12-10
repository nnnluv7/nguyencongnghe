import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {withTetPriceTemplate,tetPriceLayout,tetA5Layout} from '../public/assets/ncn-popup/tet.js';
import {defaultRow,renderDocument,paginate,importTable} from '../public/assets/ncn-popup/core.js';
import {editCopy} from '../public/assets/ncn-direct/preview.js';

const catalogue=JSON.parse(readFileSync(new URL('../public/assets/ncn-popup/catalogue.json',import.meta.url),'utf8'));
test('Tet template is available without changing any existing model or print layout',()=>{
  const before=JSON.stringify(catalogue),data=withTetPriceTemplate(catalogue);
  assert.equal(JSON.stringify(catalogue),before);
  assert.deepEqual(data.layouts.slice(2),catalogue.layouts);
  assert.deepEqual(data.models.slice(2),catalogue.models);
  assert.equal(withTetPriceTemplate(data),data);
  assert.equal(data.models[0].variants[0].layout,tetPriceLayout.id);
  assert.equal(data.models[1].variants[0].layout,tetA5Layout.id);
});
test('the A5 model imposes two equal horizontal halves with its own price default',()=>{
  const row=defaultRow(tetA5Layout);
  assert.equal(row.qty,2);assert.equal(row.values[1],'00.000.000');
  assert.equal(defaultRow(tetPriceLayout).values[1],'0.000.000');
  const html=renderDocument(tetA5Layout,[row],{paper:'A4'});
  assert.equal((html.match(/<article class="ncn-tet-label">/g)||[]).length,2);
  assert.equal((html.match(/value="00\.000\.000"/g)||[]).length,2);
  assert.match(html,/d="M0 148\.5H210"/);
  assert.doesNotMatch(html,/d="M105 0V297/);
  assert.deepEqual(paginate(tetA5Layout,[{...row,qty:3}]).map(page=>page.length),[2,1]);
  assert.match(html,/@page\{size:A4 portrait;margin:0\}/);
});
test('two A5 copies keep independently edited names, prices and QR numbers',()=>{
  let rows=[defaultRow(tetA5Layout)];
  for(let i=0;i<2;i++)for(const [field,value] of [[0,'Sản phẩm '+i],[1,i?'19.990.000':'09.990.000'],[2,'00012345678'+i]])rows=editCopy(tetA5Layout,rows,i,field,value).rows;
  const html=renderDocument(tetA5Layout,rows);
  for(let i=0;i<2;i++){
    assert.equal((html.match(new RegExp(`value="Sản phẩm ${i}"`,'g'))||[]).length,1);
    assert.ok(html.includes(`aria-label="Mã QR 00012345678${i}"`));
  }
  assert.doesNotMatch(html,/<script\b|data-ncn-copy=|data-tet-copy=/);
  assert.equal((html.match(/class="tet-qr-svg"/g)||[]).length,2);
});
test('six independent equal-grid labels paginate without dropping the last product',()=>{
  const row=defaultRow(tetPriceLayout);
  assert.equal(row.qty,6);assert.deepEqual(tetPriceLayout.papers,['A4']);
  const changed=editCopy(tetPriceLayout,[row],5,0,'Sản phẩm thứ sáu');
  const html=renderDocument(tetPriceLayout,changed.rows,{paper:'A4'});
  assert.equal((html.match(/<article class="ncn-tet-label">/g)||[]).length,6);
  assert.equal((html.match(/value="Sản phẩm thứ sáu"/g)||[]).length,1);
  assert.equal((html.match(/>SẮM TẾT SỚM</g)||[]).length,6);
  assert.equal((html.match(/value="0\.000\.000"/g)||[]).length,6);
  assert.doesNotMatch(html,/class="tet-qr-svg"/);
  assert.doesNotMatch(html,/data-ncn-copy=|<script\b/);
  assert.ok(html.includes('@page{size:A4 portrait;margin:0}'));
  assert.deepEqual(paginate(tetPriceLayout,[{...row,qty:7}]).map(page=>page.length),[6,1]);
});
test('QR numbers are optional, independent and preserve their leading zeroes offline',()=>{
  const row=defaultRow(tetPriceLayout);
  const changed=editCopy(tetPriceLayout,[row],4,2,'000123456789');
  const html=renderDocument(tetPriceLayout,changed.rows,{paper:'A4'});
  assert.equal((html.match(/class="tet-qr-svg"/g)||[]).length,1);
  assert.equal((html.match(/aria-label="Mã QR 000123456789"/g)||[]).length,1);
  assert.ok(html.includes('value="000123456789"'));
  assert.doesNotMatch(html,/<script\b|<image\b|<img\b|data-tet-copy=/);
  const cleared=editCopy(tetPriceLayout,changed.rows,4,2,'');
  assert.doesNotMatch(renderDocument(tetPriceLayout,cleared.rows),/class="tet-qr-svg"/);
});
test('invalid QR input clears the preview symbol and blocks print/export',()=>{
  for(const value of ['12a34','12 34','<script>','1'.repeat(49)]){
    const row=defaultRow(tetPriceLayout);row.values[2]=value;
    assert.throws(()=>renderDocument(tetPriceLayout,[row]),/Mã QR/);
    const preview=renderDocument(tetPriceLayout,[row],{preview:true,editable:true});
    assert.doesNotMatch(preview,/class="tet-qr-svg"/);
    assert.match(preview,/class="tet-qr-error"/);
  }
  const row=defaultRow(tetPriceLayout);row.values[2]='0'.repeat(48);
  assert.match(renderDocument(tetPriceLayout,[row]),/class="tet-qr-svg"/);
});
test('Excel/CSV input keeps six different product prices and escapes printable text',()=>{
  const table=[['Tên sản phẩm','Giá bán','Số lượng'],...Array.from({length:7},(_,i)=>[`Sản phẩm <${i+1}>`,`${i+1}.990.000đ`,1])];
  const rows=importTable(tetPriceLayout,table);
  const html=renderDocument(tetPriceLayout,rows,{paper:'A4'});
  assert.equal((html.match(/class="ncn-sheet"/g)||[]).length,2);
  for(let i=1;i<=7;i++){
    assert.ok(html.includes(`value="Sản phẩm &lt;${i}&gt;"`));
    assert.ok(html.includes(`value="${i}.990.000đ"`));
  }
});
