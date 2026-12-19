import {mkdir,copyFile,cp} from 'node:fs/promises';
await mkdir('public/pdfjs',{recursive:true});
await copyFile('node_modules/pdfjs-dist/build/pdf.worker.min.mjs','public/pdfjs/pdf.worker.min.mjs');
for(const folder of ['cmaps','standard_fonts']) await cp('node_modules/pdfjs-dist/'+folder,'public/pdfjs/'+folder,{recursive:true});
await mkdir('public/ocr',{recursive:true});
await copyFile('node_modules/tesseract.js/dist/worker.min.js','public/ocr/worker.min.js');
for(const name of ['tesseract-core-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js','tesseract-core-lstm.wasm','tesseract-core-simd-lstm.wasm']) await copyFile('node_modules/tesseract.js-core/'+name,'public/ocr/'+name);
await copyFile('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz','public/ocr/eng.traineddata.gz');
await mkdir('public/vendor',{recursive:true});
await copyFile('node_modules/pptxgenjs/dist/pptxgen.bundle.js','public/vendor/pptxgen.bundle.js');
await copyFile('node_modules/pptxgenjs/LICENSE','public/vendor/pptxgen-LICENSE');
await copyFile('node_modules/tesseract.js/LICENSE.md','public/ocr/tesseract-LICENSE.md');
await copyFile('node_modules/tesseract.js-core/LICENSE','public/ocr/core-LICENSE');
await copyFile('node_modules/@tesseract.js-data/eng/README.md','public/ocr/language-README.md');
await mkdir('public/qpdf',{recursive:true});
for(const f of ['qpdf.js','qpdf.wasm','LICENSE'])await copyFile('node_modules/@jspawn/qpdf-wasm/'+f,'public/qpdf/'+f);
await mkdir('public/avif',{recursive:true});
for(const f of ['avif_enc.js','avif_enc.wasm'])await copyFile('node_modules/@jsquash/avif/codec/enc/'+f,'public/avif/'+f);
await copyFile('node_modules/@jsquash/avif/LICENSE','public/avif/LICENSE');
await mkdir('public/segmentation',{recursive:true});
for(const [pkg,file] of [['tfjs-core','tf-core.min.js'],['tfjs-backend-cpu','tf-backend-cpu.min.js'],['tfjs-converter','tf-converter.min.js']])await copyFile('node_modules/@tensorflow/'+pkg+'/dist/'+file,'public/segmentation/'+file);
await copyFile('node_modules/@tensorflow-models/body-pix/dist/body-pix.min.umd.js','public/segmentation/body-pix.min.js');
await cp('models/bodypix','public/segmentation/bodypix',{recursive:true});
await copyFile('licenses/BODYPIX-APACHE-2.0.txt','public/segmentation/LICENSE');
await copyFile('node_modules/@tensorflow/tfjs-layers/dist/tf-layers.min.js','public/segmentation/tf-layers.min.js');
await mkdir('public/segmentation/esrgan-x2',{recursive:true});
await cp('node_modules/@upscalerjs/esrgan-slim/models/x2','public/segmentation/esrgan-x2',{recursive:true});
await copyFile('node_modules/@upscalerjs/esrgan-slim/LICENSE','public/segmentation/esrgan-x2/LICENSE');

for(const lang of ['hin','ben','tam']){await copyFile('node_modules/@tesseract.js-data/'+lang+'/4.0.0_best_int/'+lang+'.traineddata.gz','public/ocr/'+lang+'.traineddata.gz');await copyFile('node_modules/@tesseract.js-data/'+lang+'/README.md','public/ocr/'+lang+'-README.md');}

await mkdir('public/face-detection',{recursive:true});
for(const f of ['face_detection.js','face_detection_full.binarypb','face_detection_full_range.tflite','face_detection_full_range_sparse.tflite','face_detection_short.binarypb','face_detection_short_range.tflite','face_detection_solution_simd_wasm_bin.data','face_detection_solution_simd_wasm_bin.js','face_detection_solution_simd_wasm_bin.wasm','face_detection_solution_wasm_bin.js','face_detection_solution_wasm_bin.wasm','README.md'])await copyFile('node_modules/@mediapipe/face_detection/'+f,'public/face-detection/'+f);
await copyFile('licenses/BODYPIX-APACHE-2.0.txt','public/face-detection/LICENSE');

await mkdir('public/ffmpeg',{recursive:true});
for(const f of ['ffmpeg-core.js','ffmpeg-core.wasm'])await copyFile('node_modules/@ffmpeg/core/dist/esm/'+f,'public/ffmpeg/'+f);
for(const f of ['worker.js','const.js','errors.js'])await copyFile('node_modules/@ffmpeg/ffmpeg/dist/esm/'+f,'public/ffmpeg/'+f);
await copyFile('licenses/FFMPEG-CORE-GPL-2.0.txt','public/ffmpeg/LICENSE-GPL-2.0.txt');
await copyFile('licenses/FFMPEG-NOTICE.md','public/ffmpeg/NOTICE.md');
