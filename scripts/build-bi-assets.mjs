import {cp,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
export async function buildBIAssets(output='dist'){
 const root=join(output,'assets/ncn-bi');await mkdir(join(root,'ocr/core'),{recursive:true});await mkdir(join(root,'ocr/lang'),{recursive:true});await mkdir(join(root,'vendor'),{recursive:true});
 for(const file of ['tesseract.min.js','worker.min.js'])await cp(join('node_modules/tesseract.js/dist',file),join(root,'ocr',file));
 for(const file of ['tesseract-core-lstm.wasm.js','tesseract-core-lstm.wasm','tesseract-core-simd-lstm.wasm.js','tesseract-core-simd-lstm.wasm','tesseract-core-relaxedsimd-lstm.wasm.js','tesseract-core-relaxedsimd-lstm.wasm'])await cp(join('node_modules/tesseract.js-core',file),join(root,'ocr/core',file));
 for(const lang of ['vie','eng'])await cp(`node_modules/@tesseract.js-data/${lang}/4.0.0/${lang}.traineddata.gz`,join(root,`ocr/lang/${lang}.traineddata.gz`));
 await cp('node_modules/html2canvas/dist/html2canvas.min.js',join(root,'vendor/html2canvas.min.js'));
}
