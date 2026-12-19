import {defineConfig,globalIgnores} from 'eslint/config';
import next from 'eslint-config-next/core-web-vitals';
export default defineConfig([...next,globalIgnores(['.next/**','out/**','public/ffmpeg/**','public/segmentation/**','public/face-detection/**','public/pdfjs/**','public/ocr/**','public/vendor/**','public/qpdf/qpdf.js','public/avif/avif_enc.js','next-env.d.ts','playwright-report/**','test-results/**'])]);
