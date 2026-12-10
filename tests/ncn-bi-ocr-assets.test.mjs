import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,stat,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildBIAssets} from '../scripts/build-bi-assets.mjs';

test('deployed OCR assets include every LSTM engine the installed Tesseract selects',async()=>{
 const output=await mkdtemp(join(tmpdir(),'ncn-ocr-assets-'));
 try{
  await buildBIAssets(output);
  const selector=await readFile(new URL('../node_modules/tesseract.js/src/worker-script/browser/getCore.js',import.meta.url),'utf8');
  const engines=[...new Set(selector.match(/tesseract-core-(?:relaxedsimd-|simd-)?lstm\.wasm\.js/g))];
  assert.ok(engines.length>=3,'cover normal, SIMD and relaxed SIMD selection');
  for(const engine of engines)for(const file of [engine,engine.slice(0,-3)])assert.ok((await stat(join(output,'assets/ncn-bi/ocr/core',file))).size>0,file);
  for(const file of ['worker.min.js','tesseract.min.js','lang/eng.traineddata.gz','lang/vie.traineddata.gz'])assert.ok((await stat(join(output,'assets/ncn-bi/ocr',file))).size>0,file);
 }finally{await rm(output,{recursive:true,force:true});}
});
