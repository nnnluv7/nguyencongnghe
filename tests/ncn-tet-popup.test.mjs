import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {withTetPriceTemplate,tetPriceLayout} from '../public/assets/ncn-popup/tet.js';
import {defaultRow,renderDocument,paginate,importTable} from '../public/assets/ncn-popup/core.js';
import {editCopy} from '../public/assets/ncn-direct/preview.js';

const catalogue=JSON.parse(readFileSync(new URL('../public/assets/ncn-popup/catalogue.json',import.meta.url),'utf8'));
test('Tet template is available without changing any existing model or print layout',()=>{
  const before=JSON.stringify(catalogue),data=withTetPriceTemplate(catalogue);
  assert.equal(JSON.stringify(catalogue),before);
  assert.deepEqual(data.layouts.slice(1),catalogue.layouts);
  assert.deepEqual(data.models.slice(1),catalogue.models);
  assert.equal(withTetPriceTemplate(data),data);
  assert.equal(data.models[0].variants[0].layout,tetPriceLayout.id);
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
