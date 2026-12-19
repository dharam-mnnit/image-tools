# ToolSphere v0.25.0 — Phase 1–25 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Cumulative Phase 24 archive recovered and extended. No live deployment.

| Check | Result |
|---|---|
| Clean install | PASS — staged npm ci --offline from final lockfile, 610 packages; postinstall copies same-origin assets; npm ls --depth=0 succeeded. Added pinned @ffmpeg/ffmpeg 0.12.15 and @ffmpeg/core 0.12.10 plus transitive types. |
| TypeScript / ESLint | PASS — source and tests. |
| Unit suite | PASS — 385/385 across 24 files (377 previous + 8 new). |
| Static production build | PASS — 586 static entries with sample NEXT_PUBLIC_SITE_URL. |
| SEO | PASS — 550 unique tool pages, zero tool noindex pages; 580 sitemap URLs. |
| Phase 25 browser routes | PASS — all 50 video routes passed in the complete regression run; final settings/metadata refinement checks passed. |
| Validation / cancellation | PASS — 3/3 standalone tests: lazy engine loading, cancellation, unsupported input and invalid trim range. |
| Cumulative browser regression | PASS — 589/589 (539 prior + 50 new), three workers, zero failures, 3.2 minutes. After the final small Phase 25-only changes (removed unused options, stricter speed settings, drop original stream metadata), rebuilt/typechecked/linted, reran all 385 unit tests and 14 focused browser tests (11 affected routes + 3 validations), all passed. Full prior suite not repeated after those isolated refinements. |
| Source preservation | PASS — all 224 Phase 24 source paths retained. Earlier processing engines not changed. |

50 actual browser route tests use synthetic video/audio fixtures in MP4, WebM, MOV, AVI, MKV, MPEG, 3GP, FLV and GIF, generated with native FFmpeg solely for test fixtures. Each test downloads a real output and checks actual file signature, ZIP contents, or JSON. The native ffprobe CLI (when present in the test environment, not required by the website) independently inspects media streams and selected output durations/dimensions: crop, rotation, trim/cut, merged/repeated length, muted and replaced audio. The final metadata test uses a tagged fixture and verifies removal of synthetic title, comment and stream handler name with native ffprobe. All 50 route tests monitor browser requests for unexpected origins and non-GET/HEAD requests; the final route also checks mobile-width layout. The test browser did not support every OS/device/codec variation. No user files or external uploads. Initial test runs identified a successful FFprobe output with a nonzero return value, premature worker termination during pending promises, and crashes in this Chromium build when encoding VP9. These were corrected by reading validated fresh probe JSON, awaiting pending work before cleanup, and choosing VP8 WebM encoding. Real outputs and regression suite rerun after fixes.

Implementation choices and limitations: single-thread local FFmpeg core (~32 MB, generated static assets fetched only during processing), up to 100 MB total input and 180 seconds, 4K input cap, 100 MB output cap; memory pressure, slow devices, malformed or unusual codecs can fail earlier. Reverse <=20 seconds and 720p; GIF/WebP <=60 seconds; sequence <=200 frames; split <=30; merge 2–5 files with total <=180 seconds. Cancellation terminates worker. Compression and target settings are best effort; files may grow or exceed requested target. Output reports actual size. Most tools re-encode a first video and optional first audio stream; original subtitles, alternate audio, chapters, metadata, HDR, alpha and quality are not guaranteed preserved. Native video previews depend on browser decode support. Animated GIF/WebP use width and FPS, retain aspect ratio. Social presets editable and not official acceptance checks. Metadata viewer reports available FFprobe fields; removal drops standard tags/chapters where possible, not reliable anonymization or guarantees of removal of all stream-level or embedded data. Logo overlay uses right-aligned placement; text uses device fonts. No DRM, protected media bypass, online URLs, commercial APIs or backend.

The source-code ZIP contains dependency declarations, not the compiled core. Core dependency is GPL-2.0-or-later according to package metadata; wrapper reports MIT. Before publishing or serving compiled assets, review exact upstream and bundled codec licenses, corresponding source and notices obligations and any relevant patent obligations; see licenses/FFMPEG-NOTICE.md. No legal determination made. Windows/Mac, Safari/Firefox, real phones, extremely large/long inputs, every codec/platform, visual correctness of every transformation, formal security/accessibility audits, and production hosting remain unverified. Existing dependency installation warnings and historical earlier-phase limitations remain. No Docker, database or processing backend introduced.

## Earlier phase verification (historical)

# ToolSphere v0.24.0 — Complete Phase 1–24 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended cumulative Phase 23. No live deployment.

| Check | Result |
|---|---|
| Clean install | PASS — staged npm ci --offline installed 607 packages using cached packages and generated postinstall assets; npm ls --depth=0 succeeded. No new dependency or changed locked dependency versions. |
| TypeScript / ESLint | PASS — source and tests checked. |
| Unit suite | PASS — 377/377 (364 prior + 13 new) across 23 files. |
| Static production build | PASS — 535 static entries; NEXT_PUBLIC_SITE_URL=https://toolsphere.example used for local verification. |
| SEO | PASS — 500 unique tool HTML pages, all active, zero tool noindex pages; 529 sitemap URLs include every tool. |
| Browser regression | PASS — 539/539 (518 prior + 21 new), three Chromium workers, zero failures; all 21 Phase 24 browser tests passed in final run. |
| Preservation | PASS — all 217 Phase 23 source paths retained; prior processing engines unchanged. New engines and font assets are additive, existing catalogue, routing, instructions, stylesheet and release docs updated. |

New tests cover real Unicode segmentation, code point/grapheme/UTF-16/UTF-8 distinctions, reading speed, case styles, line cleaning and sorting, literal replacements including dollar signs, bounded diff, invalid UTF-8 and reversible Unicode encodings, safe Markdown, and Devanagari grapheme wrapping. Browser tests cover all 20 text tool routes, real downloadable TXT/PNG/PDF/HTML/Markdown, multipage Hindi PDF, local font load, image dimensions/nonwhite pixels, rich-text selection/formatting, speech controls with a mocked local voice and rejected remote voice, and notepad persistence/clear. A mobile-width TXT import test monitors network request methods and origins. Hindi PNG rendering was visually inspected with sample text. The initial unit sentence-case assertion expected a boundary that ICU does not choose; revised fixture uses an unambiguous exclamation mark. Initial browser failures were caused by exact getByLabel locators on populated nested textareas, corrected to role-based textbox selectors.

Implementation choices and limitations: counters and some case conversions require a browser supporting Intl.Segmenter; segmentation and sorting depend on Unicode/ICU locale rules. Sentence case is not a grammar checker. Paragraphs use blank-line separators; diff is line-level up to 800 lines per side. General text input cap is 200,000 UTF-16 units; rendering cap 20,000, image cap 16 MP/10,000 px height, PDF cap 100 pages. Hindi PDF stores raster images, not native selectable/searchable text. Noto Sans Devanagari bundled under SIL OFL 1.1; other script and emoji coverage depend on installed fonts, and every script and extreme layout was not tested. Markdown is a restricted subset with no active embedded HTML, links or images; rich editor basic formatting uses browser editing commands with plain-text paste, sanitized HTML output, no DOCX or full WYSIWYG. Speech API behavior was tested with a mocked OS voice; real voice/audio, language availability and actual device behavior are not verified. Only browser-reported localService voices are offered; no audio export. Notepad saves a single unencrypted localStorage note, no account or sync; clearing site data loses it. Clipboard requires browser permission/secure context. Browser or OS features outside ToolSphere's control may have their own privacy settings. Windows/Mac, Safari/Firefox, physical mobile hardware, printer output, all earlier specialized tool formats/limits, formal accessibility and security audits, and live hosting remain unverified. Previous reports and limitations retained. No paid API, database, Docker or backend introduced. npm warnings on existing dependencies and install scripts remain.

## Earlier phase verification (historical)

# ToolSphere v0.23.0 — Phase 1–23 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended cumulative Phase 22. No live deployment.

| Check | Result |
|---|---|
| Clean install | PASS — staged npm ci installed 607 packages and postinstall assets, npm ls --depth=0. No new dependencies or changes to prior locked versions. |
| TypeScript / ESLint | PASS — final source and tests. |
| Unit suite | PASS — 364/364 (330 prior + 34 new), 22 files. |
| Static production build | PASS — 535 static entries with sample NEXT_PUBLIC_SITE_URL. |
| SEO | PASS — 500 tool HTML pages: 480 active, 20 planned/noindexed; 508 sitemap URLs. |
| Targeted browser suite | PASS — 33/33 in 37.0 seconds, all 25 routes produce actual downloadable PDFs and previews. |
| Full regression | PASS — 518/518 (485 prior + 33 new), three workers, final full run completed with zero failures. |
| Preservation | PASS — all 212 Phase 22 paths retained; prior engines unchanged and professional preview export shared unchanged in behavior. |

Unit tests validate actual PDF titles, page counts, content streams, physical ID dimensions, real month/leap-year positions, weighted marks, failed subjects, negative marking, deterministic arithmetic and exact division, invalid input, multipage OMR, table pagination, paper dimensions and dot-grid cap. Browser tests download actual PDF outputs for every route; extract MCQ answer key and total marks, math divisions/answer key, negative score calculation (142.5 of 200, 71.25%), weighted marksheet (85 of 120, 70.83%, fail), validate 200-question OMR pagination, navigate page preview, check 3-page landscape Legal ruled paper, invalid MCQ letter and marks over maximum, actual school ID photo, 390px viewport and theme, and monitor no cross-origin HTTP(S) or non-GET/HEAD requests for the tested school ID route. Manual OMR and calendar preview screenshots visually inspected. All inputs fictional.

Implementation choices and limitations: question and answer content is entered by users; no AI generation or fact-checking. MCQ has exactly four choices; the OMR is a printable practice layout, not a scanner/official form. Paper grid spacing in points is calculated from millimeters; actual printed scale depends on printer settings and was not physically tested. Handwriting uses model text and guide lines, not a handwriting font. Flashcards use paired front/back cells, not duplex imposition. Arithmetic uses seeded pseudo-random integers; nonnegative subtraction and exact integer division. Attendance cells are blank, schedules preserve supplied row order and don't detect conflicts. Calendar is a single selected month between 1900 and 2100. Grades are illustrative and pass thresholds are entered by users; no board-specific rule, scaling, normalization, percentile or attendance policy. Score reports calculate correct, wrong, blank and user-defined marks/penalty, two-decimal rounding; net score may be negative. ID only for authorized school identification, not credential verification. Unicode may be rasterized using device fonts, not necessarily searchable. Limit 100 pages, 200 items for applicable tools, 250,000 dots, subset of rows/fields limited per tool. Actual Windows/Mac, Safari/Firefox, physical prints, mobile devices, all languages/fonts, security/accessibility audits, extremely large inputs remain unverified. No new backend or dependency; existing npm warnings remain.

## Earlier phase verification (historical)

# ToolSphere v0.22.0 — Phase 1–22 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended cumulative Phase 21. No live deployment.

| Check | Result |
|---|---|
| Clean install | PASS — npm ci on staged source with final lockfile installed 607 packages, postinstall assets and npm ls --depth=0. No dependency version changes or new packages. |
| TypeScript / ESLint | PASS — final checks run sequentially after production build. One concurrent type check initially hit transient Next-generated .next/types files during build; rerun after generation. |
| Unit suite | PASS — 330/330 (298 prior + 32 new), 21 files. |
| Static production build | PASS — 535 static entries using sample NEXT_PUBLIC_SITE_URL. |
| SEO | PASS — 500 tool HTML pages: 455 active, 45 planned/noindexed; 482 sitemap URLs. |
| Targeted browser suite | PASS — 32/32, 35.6 seconds. All 25 routes create actual downloadable PDF and render previews. |
| Full regression | PASS — final Playwright last-run receipt records passed, zero failed tests; suite lists 485 tests (453 prior + 32 new). Full console log was not retained across environment restart; count verified by Playwright test discovery. |
| Preservation | PASS — all 207 Phase 21 paths retained, prior processing engine/workspace files unchanged. |

Generated PDFs are validated by pdf-lib for document title, page sizes, counts, native text fields and checkbox widgets, actual editable values after saving/reloading, and presence of blank pages with no content stream. Browser tests extract text using the project's PDF-to-text tool from actual downloaded GST invoice, salary slip and multipage resume. GST checks two rows, discount, total and split tax rounding (CGST INR 6.10, SGST INR 6.09, total INR 79.93); salary checks gross INR 50,000, deduction INR 4,000, net INR 46,000. ID/business card physical page dimensions checked. Mobile 390px theme switch and local image insertion tested; monitored no cross-origin requests or methods other than GET/HEAD. Required field and negative number validation, row removal, preview page navigation and long content pagination checked. A manual GST invoice preview screenshot was visually inspected. All inputs were fictional sample data or generated image fixtures. No real person records used.

Limitations and implementation choices: tools generate editable-data drafts, not verified, authenticated or legally compliant documents. GST is a user-specified rate/mode and general template only; no validation of GSTIN, tax categories, e-invoicing, HSN or statutory obligations. Payroll is arithmetic on user-entered earnings/deductions, not statutory computation. No digital signatures or identity verification; ID cards are organizational cards only. PDF text uses standard Helvetica when representable; otherwise browser canvas rasterizes individual lines, depending on device fonts, so searchability and complex-script rendering are not guaranteed. Form fields accept supported Latin default text, native text/checkbox only, 30 fields; actual display and editing depends on reader. Cards have exact dimensions and reject overflowing text. Certificate requires a single page. 100-page and 100-item limits; no bulk document generation, official form emulation or document database. Optional one image up to 15 MB/8 MP, converted to PNG; very large output might be rejected or consume memory. User values not stored by ToolSphere; browser may have its own history/autofill. Windows, Safari, Firefox, actual printers/physical mobile hardware, accessibility/security audits, every language/font, and formal legal/tax compliance not verified. Existing npm deprecation/install script warnings remain. Historical reports below retain prior limitations.

## Earlier phase verification (historical)

# ToolSphere v0.21.0 — Phase 1–21 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended the verified cumulative Phase 20 project; no live deployment or user-file upload.

| Check | Result |
|---|---|
| Clean install | PASS — staged npm ci installed 607 packages and postinstall runtime assets; npm ls --depth=0 completed. Existing locked dependency versions unchanged; added @zxing/library 0.21.3 and its two transitive dependencies. |
| TypeScript / ESLint | PASS — source and tests. |
| Unit suite | PASS — 298/298 tests (292 prior + 6 new), 20 files. |
| Static production build | PASS — 535 static entries, sample NEXT_PUBLIC_SITE_URL. |
| SEO | PASS — 500 tool HTML pages: 430 active, 70 noindexed planned; sitemap 456 URLs with configured sample site URL. |
| Browser regression | PASS — 453/453 (431 prior + 22 new), three workers; no failures in final full regression. |
| Source preservation | PASS — all 199 Phase 20 paths retained; earlier engine and workspace files byte-identical. Shared catalogue, router, CSS, documentation and count assertion updated. |

Phase 21 browser fixtures include synthetic 101×81 red/blue PNGs (odd dimensions for tile coverage), existing 240×180 quadrants and three-frame animation GIF (80/120/160 ms). Browser tests validate actual downloaded PNG/ICO/GIF/ZIP/JSON/text files, composition position and order, tile area, border and text pixels, HEX/RGB/HSL/alpha values, palette percentages, ICO entry dimensions, generated QR and Code128 round trips, EAN13 checksum validation and decoding, GIF order/delay and extracted frame timing, equal and different comparison, pointer sampling, no-code/mismatched-dimension errors, viewport at 390 px, theme switch and local-only HTTP request checks. Initial targeted run passed 18 of 19 cases; the validation test had an ambiguous alert locator because Next.js also renders a route announcer; scoped locator corrected, and three additional cases were added to full regression. Manual mobile collage screenshot inspected. No real user data used.

Implementation decisions and limits: Still JPG/PNG/WebP only for the image utilities; GIF accepted only by extractor. Layout fits cells without stretching; customizable columns, dimensions, gap, colours; multi-image list uses keyboard-accessible move/remove controls. Exports new pixels and may discard metadata. Text/captions fit one line (system fonts), explicit date/time rather than EXIF. Palette uses quantized RGB buckets and reports the shares of sufficiently opaque pixels, not all colours or a design recommendation. Comparison requires equal sizes, uses maximum channel difference on alpha-premultiplied RGB plus alpha, not perceptual similarity. ICO is modern PNG-based, no older BMP icon support. Code scanner returns the first supported symbol; QR and Code128/EAN13 tested on clean generated images, not all listed linear symbologies, low-quality scans, camera captures or printed labels; check codes before use. UPC-A/EAN13 equivalence can cause a leading zero or alternate reported symbology. GIF generator uses solid background, indexed colours, 10 ms timing granularity; extractor composites patches and handles disposal, but exotic/malformed GIFs and exhaustive disposal/transparency cases unverified. 15 MB/8 MP still-image limit, maximum ten inputs, 24 MP/60 MB combined, 16 MP output limit; GIF max 12 MP aggregate frame pixels, 200 frames for extraction. Very large inputs may strain memory. Real Windows, Safari, Firefox, physical mobile devices, accessibility/security audit and hosting deployment not verified. Existing npm deprecation and install-script warnings remain. Previous phase limitations remain documented below.

## Earlier phase verification (historical)

# ToolSphere v0.20.0 — Phase 1–20 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended the verified cumulative Phase 19 project. No live deployment or user-file upload.

| Check | Result |
|---|---|
| Clean install | PASS — staged npm ci installed 604 packages with all previous local runtime assets; npm ls --depth=0 and npm ci --dry-run passed. No new dependencies; previous dependency versions unchanged. |
| TypeScript / ESLint | PASS — final source and tests. |
| Unit suite | PASS — 292/292 (282 prior + 10 new) across 19 test files. Initial run used exact equality for floating-point placement values; adjusted assertions to numerical tolerance and reran. |
| Static production build | PASS — final code, 535 static entries, sample NEXT_PUBLIC_SITE_URL. |
| SEO | PASS — 500 tool HTML files, 410 active, 90 noindexed planned tools; 435 sitemap URLs with configured sample site URL. |
| Phase 20 browser suite | PASS — 23/23 in 25.7 seconds. Initial run passed 15 defaults; ambiguous field selectors in additional tests corrected to exact role-based locators. Final complete targeted run passed. |
| Full regression | PASS — 431/431 (408 previous + 23 new), 3 workers, 2.2 minutes, zero failures. |
| Image output verification | PASS — all fifteen default routes produce checked file headers, dimensions, and formats. Alternate 1080×1440 WebP, 3840×2160 4K, 2048×1152 banner, transparent PNG and actual transparent circular profile output checked. |
| Mobile, privacy and guides | PASS — 390px viewport no horizontal overflow, theme cycling, invalid-file rejection, no cross-origin HTTP(S) or non-GET/HEAD requests for tested social maker. Banner guide toggled on/off; downloads byte-identical. |
| Source preservation | PASS — all 192 Phase 19 archive paths retained; previous processing engines, workspaces and locked dependency versions unchanged. |

Tests use existing 240×180 quadrant PNG/WebP and public-domain Grace Hopper portrait, plus generated coloured sticker artwork on white and RGBA sticker artwork. Tests checked crop and focal placement using sample RGB values, transparent padding and circle output using alpha, text rasterization with white-pixel counts, gradients, actual WebP sticker alpha, edge-connected colour removal, outlined sticker and 100,000-byte cap. A separate manual test downloaded a real-photo sticker of 67,942 bytes, independently verified by Pillow as 512×512 RGBA WebP with transparent corner (0,0,0,0). Manual mobile blank thumbnail produced 1280×720 JPG with gradient, title and subtitle; visual inspection passed; viewport scroll width 390px. Mobile banner guide measured 60.30% of image width and 29.33% of height, matching planned safe-area proportions. Guide overlays are preview-only and not present in downloads. User-provided photos were not used. All assets are local.

Implementation decisions and limitations: built-in design presets, not guarantees of current platform upload acceptance. YouTube 1280×720 default for compact legacy HD design and optional 1920×1080 and 3840×2160; banner safe guide derived from official minimum-resolution rectangle. Instagram/WhatsApp DP/common alternative sizes are design choices and platform cropping varies. Reference sources listed in README. Instagram official photo/reel guidance was not comprehensively retrievable; only common design presets are used. WhatsApp static sticker uses fixed 512×512 transparent WebP and conservative 100,000-byte cap; automatic quality encoding rejects unmet target rather than misrepresenting it. Actual importing/uploading to a social platform was not tested, no platform accounts connected; no animated stickers, sticker packs, or direct publishing. Simple edge-colour background removal only, use previous AI background tool for more complex removal. Source input one still JPG/PNG/WebP 15 MB/8 MP. Fixed 4K output slightly exceeds 8 MP but stays within existing canvas limit. Re-encoding can discard original metadata and resampling cannot recover missing details. Optional transparent square/circular exports use PNG/WebP; JPEG fills transparency white. Maker typography is system-font-based and wraps to available space; extreme text, very large source images, native Windows, Safari, Firefox, physical mobile devices and formal accessibility/security audits are unverified. No new dependencies or backend. Existing npm deprecated ESLint/install-script warnings remain. Earlier limits remain below.

## Earlier phase verification (historical)

# ToolSphere v0.19.0 — Phase 1–19 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended the verified cumulative Phase 18 project; no live deployment or user-file upload.

| Check | Result |
|---|---|
| Clean install | PASS — staged npm ci installed 604 packages and postinstall copied all previous runtime assets plus local MediaPipe assets. npm ls --depth=0 and npm ci --dry-run passed. Existing dependency versions unchanged. |
| TypeScript / ESLint | PASS — final code and tests. Initial lint flagged generated WASM glue, excluded vendor assets in ESLint just as previous vendor assets are excluded. |
| Unit suite | PASS — 282/282 (272 prior + 10 new) across 18 test files. |
| Static production build | PASS — 535 static entries. Final build with sample NEXT_PUBLIC_SITE_URL completed successfully. |
| SEO | PASS — 500 tool HTML files, 395 active, 105 noindexed planned; 419 sitemap URLs when a sample site URL set. |
| Phase 19 targeted browser suite | PASS — 11/11 in 11.6s. Initial run 9 passed, model initialization and mobile drag failed. Switched to short-range MediaPipe model and adjusted pointer interaction/testing scroll position; final rerun passed all cases. |
| Full regression | PASS — 408/408 (397 previous + 11 new), 3 workers, 2.1 minutes, zero failures. |
| Privacy and exports | PASS — browser network checks on removal and face detection; no cross-origin HTTP(S), no non-GET/HEAD image upload for removal. The new flows use local assets and canvas encoding. Real JPEG GPS/camera/artist fields removed, new EXIF author/copyright/date written, downloadable PNG/JPEG/WebP and JSON verified. |
| Mobile / visual checks | PASS — 390px mobile width, manual drag, WebP export, face model detection on Grace Hopper public-domain portrait and downloaded result visually inspected. |
| Source preservation | PASS — all 181 cumulative Phase 18 file paths retained, prior processing engines/workspaces unchanged, previous package versions unchanged. |

Ten Phase 19 routes verified. Fixtures: synthetic JPEG with camera Make/Model, artist, description, date and actual GPS latitude 12.5/longitude 77.5; source PNG/WebP and RGBA logo; existing public-domain Grace Hopper portrait. Unit tests cover EXIF segment construction and parsing, coordinate bounds, metadata validation/filtering and watermark positioning. E2E tests check actual downloaded metadata and image bytes, opaque replacement pixel values plus unchanged background, pixelation, toggling opaque masking, actual logo compositing/text watermark, mobile invalid bounds plus drag selection, and local face detection model asset loading. Separate manual checks created EXIF-bearing PNG and WebP from the JPEG fixture; both yielded correct GPS values in metadata reports, and Pillow independently showed zero EXIF fields after PNG/WebP re-encoding. PNG output contained a generic sRGB chunk and WebP a generic ICC profile; no claim of zero technical container metadata.

The short-range face model detected one expanded box (129,106,243×244) on a 480×563 portrait. Actual PNG download compared against original RGB yielded face-region mean absolute RGB differences 43.56/37.93/36.20, versus 0/0/0 in an unmasked 100×100 sample. Visual inspection confirmed local blur. This is not a benchmark of face detection coverage or anonymity. The short-range model can miss faces, especially distant/small/obstructed/angled faces; manual selection and opaque fill available. WebGL support is required for automatic detection; unsupported devices use manual selection. No biometric identification.

Limits and decisions: single still JPG/PNG/WebP at 15 MB and 8 MP. Metadata parsing is limited to documented/supported field types and may miss unsupported or malformed metadata. GPS remover intentionally strips ALL original metadata using fresh raster re-encoding, not GPS-only container surgery; generic encoder-added metadata may remain, original colour profile/DPI/metadata can change, and visible identifying info is not removed. Metadata editor creates fresh JPEG with selected ASCII fields and no previous GPS or EXIF, not arbitrary/Unicode edits. Redaction replaces raster pixels in exported copy only, original file remains untouched; review masks before sharing. Blur/pixelation are visual-only and can leave recognizable details. Watermarks neither prevent copying nor prove ownership. Face runtime may be slow or fail on some hardware; cooperative cancellation may not immediately stop GPU work. Physical mobile cameras and devices, native Windows, Safari/Firefox, unusual metadata/large images, multi-person benchmark accuracy and formal security/accessibility audit not verified. npm reported existing dependency deprecation/install-script warnings; installation/build/tests succeeded. No backend, external user-file upload, paid API or deployment. Earlier limitations remain below.

## Earlier phase verification (historical)

# ToolSphere v0.18.0 — Phase 1–18 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended the verified cumulative Phase 17 project. No live deployment or user-file upload.

| Check | Result |
|---|---|
| Clean install | PASS — clean staged npm ci installed 602 packages, postinstall generated all runtime artifacts and four OCR models; npm ls --depth=0 and npm ci --dry-run passed. All previous locked dependency versions unchanged. |
| TypeScript / ESLint | PASS — final source and test code. Initial lint caught render-time ref access; replaced with state and rechecked. |
| Unit suite | PASS — 272/272 (263 prior + 9 new) in 17 files. |
| Static production build | PASS — 535 static entries; build also verified using a sample site URL; clean-source final build compiled and generated all 535 entries after the Phase 18 help-copy change. |
| SEO | PASS — 500 tool HTML files, 385 active, 115 noindexed planned tools, 408 sitemap URLs with sample NEXT_PUBLIC_SITE_URL; default sitemap intentionally empty without a real URL. |
| Phase 18 browser suite | PASS — 24/24 targeted tests in 28.7 seconds before final cancellation-state lint fix. Final code included in full regression. |
| Full regression | PASS — 397/397 (373 previous + 24 new) in 2.3 minutes, 3 workers; no failures. Only Phase 18 explanatory how-to/FAQ copy changed after this build. |
| Mobile and PDF ordering | PASS — 390px mobile viewport no overflow; visually reviewed scanner and Hindi OCR. Reordered PDF with image-aspect page sizes 240×120 pt then 375×300 pt verified from the downloaded PDF. |
| OCR privacy | PASS — browser network assertions found zero cross-origin HTTP(S) and zero non-GET/HEAD requests on five OCR routes. The OCR worker, core and language paths explicitly use same-origin static assets. No user-file uploads in the new implementation. |
| Source preservation | PASS — all 166 Phase 17 archive file paths retained, previous processing engines/workspaces unchanged. Three new pinned data packages. |

Phase 18 verification used generated signed-line, bright paper on dark surround, shadow-gradient and printed text fixtures (English, Devanagari Hindi, Bengali, Tamil and mixed English/Hindi). Browser tests checked nonblank signature canvas, alpha, blue/black pixel output, exact manual crop, reduced auto crop, JPEG target 2 KB, document cleanup and paper bounds, PDF downloads of two pages, real OCR on an image-only two-page PDF, and UTF-8 downloaded text. Individual English, Hindi, Bengali and Tamil recognition and mixed-language English/Hindi passed against expected text. Manual Hindi OCR reproduced both fixture lines, with 94% reported engine confidence; this is confidence, not a general accuracy claim. Cancellation followed by successful rerun on scanned PDF was manually checked. Camera test used a simulated live MediaStream via canvas.captureStream, then captured an actual frame, stopped preview, and created a one-page PDF. Physical camera permission/device behavior was not tested.

Limitations: visual signatures only, not cryptographic digital signatures or identity verification. Typed appearance depends on local fonts. White background maker flattens transparency only; for coloured paper use transparent ink extraction first. Ink and crop detection are heuristics; axis-aligned bright-paper crop is not perspective rectification or robust document detection. Shadow removal approximates smooth local illumination and may alter faint text; review results. Scanner creates images in a PDF, not a searchable PDF; use existing searchable PDF utility or OCR text export where appropriate. Limits: 15 MB/8 MP per still image; scan up to 10 images/30 MP aggregate; OCR of PDF up to 20 pages/30 MB, renders up to 200 DPI and 5 MP per page. OCR is local Tesseract with four pinned language files; performance and recognition accuracy depend on source quality and device. Handwriting, complex tables, exact layout and other scripts not guaranteed. Only synthetic fixtures, not a representative collection of real-world documents; high-end limits, physical cameras/mobile devices, Safari/Firefox and native Windows are unverified. Cancellation during synchronous pixel operations or OCR startup may not interrupt the underlying action immediately. No formal security/accessibility audit. No live deployment. npm warned about existing deprecated ESLint and package install-script allowlisting; build/lint/tests succeeded. Earlier phase limitations remain below.

## Earlier phase verification (historical)

# ToolSphere v0.17.0 — Phase 1–17 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended the verified Phase 16 source. No deployment or external user-image upload.

| Check | Result |
|---|---|
| Dependency integrity | PASS — clean npm ci from staged cumulative source installed 599 packages, postinstall generated ESRGAN weights, TF layers, BodyPix and PDF.js assets; npm ls --depth=0 and npm ci --dry-run passed. Existing locked dependency versions preserved. |
| TypeScript / ESLint | PASS — final code and tests |
| Unit suite | PASS — 263/263 (251 previous + 12 new) |
| Production static export | PASS — 535 static entries |
| SEO | PASS — 500 tool HTML files, 365 active, 135 planned/noindex, 387 sitemap URLs when NEXT_PUBLIC_SITE_URL set to sample domain; intentionally empty sitemap without a real URL. |
| Phase 17 browser tests | PASS — 22 cases (20 routes and two additional validation/export cases); first targeted run 21 passed and combined editor test failed on exact label lookup; corrected selector, targeted editor rerun passed. Full regression uses corrected test. |
| Full Playwright regression | PASS — 373/373 (351 prior + 22 new) tests, 3 workers, 2.1 minutes; Playwright final result passed with zero failures. |
| Mobile/privacy | PASS — 390px viewport no horizontal overflow, PNG alpha preserved, JPEG export; ESRGAN model and weight requests same origin, no cross-origin HTTP(S) or non-GET/HEAD requests during AI upscale or ordinary edit. Desktop/mobile visual inspection on a real Grace Hopper portrait with sepia. |
| Previous source preservation | PASS — all 150 Phase 16 archive paths retained, earlier engines/workspaces untouched, prior dependency versions unchanged. |

Phase 17 tests use synthetic 32×24 two-colour images in PNG, JPEG and WebP, plus intentional isolated noise, mild Gaussian blur and partial alpha. Browser checks actual exported headers, pixel transformations, model weight loading, output dimensions, reference colour prediction and learned deblur edge effect. ESRGAN test runs a real pretrained 2× network at 32×24 input, produces 64×48 pixels, downloads actual PNG, observes local model.json and weights GETs, and checks foreground colours. Separate manual browser multi-tile run on an 82×96 Grace Hopper portrait produced a 164×192 result in approximately 5.6 seconds in this environment. No fake fallback to conventional resize. Unit tests cover all modes, invalid settings, transparency-aware averaging, median, local tonal formulas, reference palette model and cancellation.

Learned deblur: trained on 100 synthetic procedural images, evaluated on 20 different synthetic images per blur severity. Normalized RGB/luminance MSE before/after: sigma .65: 0.00145410 → 0.00002507; sigma 1.0: 0.00442332 → 0.00042657; sigma 1.4: 0.00763507 → 0.00334551. These are narrowly scoped held-out procedural results, not measured general photographic restoration quality. Training reproduction (NumPy/Pillow development-only) and source provenance are in scripts/train-deblur.py and models/enhancement/SOURCE.md. Reference-guided colourization is a 5-nearest-neighbour supervised chroma predictor using user reference luminance, local mean and contrast; it is not a semantic deep learning model. No automatic historical colour reconstruction.

Limitations: a single still JPG/PNG/WebP image, 15 MB/8 MP, 8192 pixels per side. Neural upscale is 2× only and capped at 256×256 input to limit CPU inference, tested with a small fixture and a multi-tile portrait; multi-tile seams, maximum allowed input latency, actual visual fidelity and memory use on slower devices not exhaustively verified. Upscale may invent detail; alpha uses nearest-neighbour upscaling. Deblur and reference colourization/median limited to 2 MP. Deblur handles synthetic Gaussian-like blur, not arbitrary camera motion or severe blur. Colourization needs a colour reference, can make inaccurate guesses and does not know objects. Regular filters may clip highlights or soften detail. PNG/JPEG/WebP export re-encodes pixels and may discard metadata; JPEG composites transparency on white. Cancellation is cooperative; synchronous model inference or pixel operations may complete before cancellation. No native Windows, Safari, Firefox or physical mobile device testing; no formal accessibility/security audit or live deployment. Previous phase limitations remain below.

## Earlier phase verification (historical)

# ToolSphere v0.16.0 — Phase 1–16 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended the verified Phase 15 source. No deployment or external user-image upload.

| Check | Result |
|---|---|
| Dependency integrity | PASS — clean npm ci from staged cumulative source installed 567 packages, postinstall generated model and PDF.js assets; npm ls --depth=0 and npm ci --dry-run passed. No dependency versions changed. |
| TypeScript / ESLint | PASS — final code and tests |
| Unit suite | PASS — 251/251 (239 previous + 12 new) |
| Production static export | PASS — 535 static entries |
| SEO | PASS — 500 tool HTML files, 345 active, 155 planned/noindex, 366 sitemap URLs when NEXT_PUBLIC_SITE_URL set to sample domain; intentionally empty sitemap without a real URL. |
| Phase 16 browser tests | PASS — 18/18, all 15 routes and three additional cases, production static export, 3 workers |
| Full Playwright regression | PASS — 351/351 (333 prior + 18 new) tests, 3 workers, 2.0 minutes; Playwright .last-run.json reports passed with zero failures. |
| Mobile/privacy | PASS — 390px viewport without horizontal overflow, drag crop, JPEG download; no cross-origin HTTP(S) requests or non-GET/HEAD requests during tested PNG crop. Desktop 1280px and mobile 390px visual inspection. |
| Previous source preservation | PASS — all 142 Phase 15 archive paths retained, prior dependencies unchanged; earlier tool engines/workspaces/assets are unchanged. |

Tests use deterministic 240×180 quadrants in PNG, JPEG and WebP. Actual output PNG pixels and header dimensions checked for crop coordinates, exact aspect ratios and shape alpha; triangle cutout via pointer points; correct quadrant mapping in 90-degree clockwise rotation and both flips; trimmed 10-degree straightening; identity and trapezoid perspective correction; JPEG/WebP output, reset, invalid image and out-of-bounds rectangle validation. Unit tests verify ratios, clipping, reversed drag, polygon bounding box, convexity and perspective corner mapping, sizing and invalid inputs. Perspective uses true projective mapping and alpha-aware bilinear sampling. No new runtime dependencies installed for this phase.

Limitations: one still JPG/PNG/WebP image per operation, 15 MB/8 megapixels input, 8 MP and 8192 pixels per output side. Re-export re-encodes pixels and may remove metadata and original DPI. JPEG replaces transparent areas with white; WebP support depends on browser encoder. Freeform is a manually selected polygon rather than automatic object detection; straighten requires a manually chosen angle, trims a centered rectangle approximately retaining aspect ratio, and is not automatic horizon detection. Perspective output dimensions are estimated from selected sides, not calibrated physical dimensions; the four corners must be marked manually and convex. Large image memory/performance, physical phone/tablet, Safari/Firefox, native Windows, EXIF orientations and complex real photographed document perspective cases are not exhaustively verified. Cancellation is cooperative for perspective; synchronous canvas operations may finish before cancellation takes effect. No formal accessibility/security audit or live deployment. Previous phase limitations remain below.

## Earlier phase verification (historical)

# ToolSphere v0.15.0 — Phase 1–15 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended the existing Phase 14 source. No deployment or external user-image upload.

| Check | Result |
|---|---|
| Dependency integrity | PASS — incremental npm install, npm ls --depth=0, npm ci --dry-run --ignore-scripts; old direct dependencies unchanged and root lockfile matches. Clean npm ci in a fresh source copy passed (567 packages); postinstall generated the pinned model, runtime and PDF.js assets. |
| TypeScript / ESLint | PASS — final source and tests |
| Unit suite | PASS — 239/239 (229 previous + 10 new) |
| Production static export | PASS — 535 static entries |
| SEO | PASS — 500 tool HTML files, 330 active, 170 planned/noindex, 350 sitemap URLs when NEXT_PUBLIC_SITE_URL set to sample domain; intentionally empty sitemap without a real URL. |
| Phase 15 browser tests | PASS — 21/21 (20 routes and validation), production export, 3 workers |
| Full Playwright regression | PASS — 333/333 tests (312 previous + 21 Phase 15) in 14 files, 3 workers. Recovered Playwright .last-run.json reports passed with no failed tests; the temporary console log was not retained after workspace restart. |
| Mobile/privacy | PASS — batch at 390px viewport, no overflow; no cross-origin HTTP(S) or non-GET/HEAD requests during batch or AI processing. |
| Previous source preservation | PASS — all 126 Phase 14 archive paths retained; prior direct dependencies unchanged. |

Tested real model segmentation on public-domain Grace Hopper portrait: local graph/weight GETs, both removed and retained pixels for person removal, opaque blur PNG and actual downloads. Tests cover actual foreground/background alpha for synthetic product/logo/ink/white/black/green fixtures; exact replacement corner colour and alpha; image and gradient compositing; manual erase, restore and undo; ZIP entry counts and decoded dimensions; invalid input and missing custom image. Unit tests cover route configs, alpha, edge-connected vs all-pixel masking, green screen, signature, sampling/brush, bound validation and foreground statistics. The initial MediaPipe graph required WebGL unavailable in the test environment. Its attempted TFLite CPU runtime could not initialize the custom transpose convolution op. Replaced both with BodyPix MobileNetV1 CPU inference (BodyPix 2.2.1 and TensorFlow.js 4.10.0) and downloaded model graph/weights at build-development time, included them in source, and confirmed inference through the final static application. No fallback to colour-key is used silently. A wrong Chromium executable initially prevented browser launch; reran with a functioning Chromium binary. Model source URLs and SHA-256 are in models/bodypix/SOURCE.md. All model/runtime requests are local to the static website at use time.

Limitations: AI is person-focused, not a universal object detector. Product background removal is edge colour-key; complex backgrounds/hair/edges, subject/background similar colours, transparent objects, low contrast and faint signature ink require manual correction. No independently measured segmentation accuracy. Exact output colour tested only on synthetic fixtures. Opaque images on add-background routes need removal mode or manual editing. Limits: still JPG/PNG/WebP, 15 MB/8 MP per file, 8 files/24 MP batch. Inference runs on CPU and may temporarily block the main thread on slow devices; cancellation is cooperative. Large image memory, physical mobile devices, Safari/Firefox, Windows and hosted production behaviour not verified. No formal security audit, accessibility audit or official exam/visa portal acceptance verification. No paid service, Docker, database, backend or deployment. Existing legal/contact and advertisement placeholders remain. Previous phases have separate limitations below.

## Earlier phase verification (historical)

# ToolSphere v0.14.0 — Phase 1–14 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended existing Phase 13 source. No deployment or external user-file upload.

| Check | Result |
|---|---|
| Dependency integrity | PASS — npm ls --depth=0 and npm ci --dry-run --ignore-scripts. No dependency changes except root version. Clean installation not performed. |
| TypeScript / ESLint | PASS — final source and tests; corrected escaped apostrophe and ref access during render after initial lint check. |
| Unit suite | PASS — 229/229 (219 previous + 10 new) |
| Production static export | PASS — 535 static entries |
| SEO | PASS — 500 tool HTML files, 310 active, 190 planned/noindex, 329 sitemap URLs |
| Phase 14 browser tests | PASS — 42/42, including 40 routes and two additional tests |
| Full Playwright regression | PASS — 312/312 (270 previous + 42 Phase 14), 3 workers, 2.5 minutes, build before lint-only cleanup. |
| Final targeted rerun | PASS — 8/8 representative Phase 14 cases on final static rebuild, including the multi-file and validation workflows. |
| Mobile/privacy | PASS — 390px viewport, no horizontal scrolling and no cross-origin HTTP(S) or non-GET/HEAD requests during tested processing. |
| Previous source preservation | PASS — all 119 Phase 13 source archive paths retained. |

Synthetic photo fixture generated from Phase 13 synthetic portrait with deterministic noise; synthetic geometric ink line fixture, not a person's signature or biometric impression. Tests verify actual output format, dimensions, embedded DPI, displayed exact byte counts and honest range status across all 37 individual resize routes. The all-in-one route downloads ZIP containing independent photo/signature dimensions; name/date route verifies dark caption pixels on white band; validator reports real original file size, encoded dimensions and format mismatches. Additional tests verify genuine achievable 5–30 KB JPEG, impossible 1 KB PNG without silent dimension changes, malformed image rejection, mobile width and no external upload. Units cover catalogue/operation mapping, sourced vs illustrative default distinction, inclusive range boundary, separate DPI status, invalid settings, nearest-byte distance, candidate quality list and ink bounding box.

Reference sources and exact notice notes are in README/UI. SSC departmental notice, UPSC CISF LDCE, RRB JE FAQ, historical IBPS and SBI notices, and GATE 2026 provide examples scoped to specific recruitment cycles. Other exam/application routes explicitly use illustrative, editable settings; no claim of official verification. SSC and other live capture requirements cannot be satisfied by this tool. The historical IBPS thumb/declaration settings apply to particular notices only.

Unverified/limits: Windows clean install, Safari/Firefox, physical mobile and device memory, unusual metadata and colour profiles, real biometric or handwriting quality, current rules for every recruitment, live-capture workflows and official portal acceptance. Validation checks encoded dimensions, format and actual file bytes; DPI is separately reported, not a proxy for image quality. No automated human/identity/biometric verification. Photo/signature/declaration content must be the user's genuine original. Ink trim assumes dark ink on a light background and may remove light ink or include shadows; inspect and disable as needed. The byte search is finite and can miss another quality setting; it does not pad bytes or change selected dimensions. JPEG/PNG re-encoding may remove metadata. Cancellation between encoding attempts, not necessarily during synchronous PNG quantization. Limits: still JPG/PNG/WebP 20 MB/16 MP, output dimensions ≤3000 px each and 6 MP; KB=1024 bytes; date/name caption is optional and only when requested by an authority. No performance/security certification or production hosting verification. Existing legal/contact and ad placeholders remain.

## Earlier phase verification (historical)

# ToolSphere v0.13.0 — Phase 1–13 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended the existing Phase 12 source. No deployment or external user-photo upload.

| Check | Result |
|---|---|
| Dependency integrity | PASS — npm ls --depth=0 and npm ci --dry-run --ignore-scripts. No dependency changes except root version. Clean installation not performed. |
| TypeScript / ESLint | PASS — final source and tests |
| Unit suite | PASS — 219/219 (209 previous + 10 new) |
| Production static export | PASS — 535 static entries |
| SEO | PASS — 500 tool HTML pages, 270 active, 230 planned/noindex, 288 sitemap URLs |
| Phase 13 browser suite | PASS — 21/21 on final build, covering all 20 routes and mobile/privacy/invalid file |
| Full Playwright regression | PASS — 270/270 (249 previous + 21 Phase 13), static build, 3 workers, 2.0 minutes. |
| Additional PDF verification | PASS — three targeted print sheet tests with decoded PDF content stream, four image draw operations for four requested copies, exact media box dimensions, JPG dimensions and density. |
| Mobile/privacy | PASS — 390px viewport; no horizontal scrolling; no cross-origin HTTP(S) or non-GET/HEAD requests while processing fixture. |
| Previous source preservation | PASS — all 113 Phase 12 source archive paths retained. |

Tests use a deterministic synthetic portrait fixture. Verify all twelve dimension/preset routes, JPEG magic and embedded DPI, landmark-driven head crop, eye angle, original dimension/head marker advisory JSON, PNG output with exact white/blue background sample pixels and non-background face pixels, PDF exact physical page dimensions, repeated image count, JPG sheet dimensions/density, validation of malformed image and mobile privacy. Unit tests cover physical pixel rounding, sheet layout, partial rows, crop geometry/padding, landmarks, edge connectivity and preserving isolated matching colours. Initial 21-case browser run had 19 passes and two test selector timeouts for mark controls; changed exact associated-label locator to accessible combobox role, then standalone and full regression runs passed the corrected tests. No production logic changed for the test locator correction. Additional PDF placement assertions were run separately after the full regression had started.

Preset sources consulted and linked in README/UI: Passport Seva minors guideline, US Department of State, GOV.UK printed photos, Canada IRCC temporary resident visa, France-Visas, Australian Passport Office and UAE ICP. 35×45 mm UAE/Schengen and 25×30 mm stamp examples are editable, not asserted as universal official sizes. Country, document type, online upload and printing requirements vary. Many authorities prohibit retouching or require a fresh professional photo.

Unverified/limitations: Windows/macOS installation, Safari/Firefox, physical mobile devices, actual printer output/scaling or government acceptance. Synthetic fixture is not proof of accuracy on real people. Crop uses manually marked crown/chin, not AI face detection; alignment uses user-marked eyes. Background replacement is edge-connected colour matching, not semantic segmentation; similar colours or clutter can cause damage/incomplete replacement. Advisory checks measure dimensions, density information, manually marked head height and user checklist, not identity/biometric validity, expression or visual acceptance. Source supports still JPG/PNG/WebP with existing max 20 MB/16 MP limits; animated PNG/WebP rejected. Outputs may lose metadata. No guarantee that picture edits are allowed for official submission. Some uncommon EXIF, image orientation/colour profiles or extreme memory limits not tested. Sheet JPG is raster; PDF exact mm layout, physical print results depend on driver settings. No live ads or deployment. Legal/contact text remains placeholder.

## Earlier phase verification (historical)

# ToolSphere v0.12.0 — Phase 1–12 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended the existing Phase 11 source, retaining all previous archive paths. No deployment or external user-image upload.

| Check | Result |
|---|---|
| Dependency installation | PASS — pinned @jsquash/avif 2.1.1 installed; npm ls --depth=0 and npm ci --dry-run --ignore-scripts succeeded. All existing locked dependency records unchanged; only the root and new AVIF dependency records changed. Clean npm ci not performed. |
| TypeScript / ESLint | PASS — final source |
| Unit suite | PASS — 209/209 (199 previous + 10 new) |
| Production static export | PASS — 535 generated entries |
| SEO | PASS — 500 tool HTML pages, 250 active, 250 planned/noindex, 267 sitemap URLs |
| Phase 12 browser suite | PASS — 32/32 in final full regression run, covering all 30 routes |
| Full Playwright regression | PASS — 249/249 (217 previous + 32 Phase 12), final static build, 3 workers, 1.9 minutes. |
| Mobile/privacy | PASS — 390px mixed JPG/HEIC/SVG batch to AVIF, real ZIP with all three files; no horizontal scrolling, cross-origin HTTP(S), or non-GET/HEAD requests. External SVG reference rejected before rendering. |
| Previous source preservation | PASS — all 107 archived Phase 11 source files present. |

Tests use real JPG/JPEG, PNG, WebP, HEIC, AVIF, SVG, BMP, TIFF, GIF fixtures; verify downloadable image signatures, dimensions, decoded image previews, byte-identical JPG/JPEG rename, valid Base64 round-trip and ZIP entries. ICO tests inspect five embedded PNG entries and exact icon dimensions. SVG tests validate the embedded raster data URI and viewBox, reject an external href, and rasterize supported vector markup. AVIF tests encode actual files through the local WASM worker on static export. Unit tests verify format signatures, dimension extraction, strict Base64, SVG wrapping, ICO binary construction and mapping. The initial targeted run had three failures (SVG bitmap decoding and mixed batch). Switched sanitized SVG rasterization to an object-URL HTML image element; the final browser run verifies both SVG conversions and the mixed batch successfully.

Unverified / design limits: clean installation on Windows/macOS; Safari/Firefox and physical mobile devices; unusual HEIC/HEIF codecs and AVIF fallback decoding (native AVIF input was tested); SVG subset excludes scripts, styles, foreignObject and external references; PNG/JPG to SVG is raster embedding, not tracing; GIF/TIFF/HEIC conversion uses the first supported frame/page and animation/extra pages are not preserved; no guarantee of EXIF, ICC, bit-depth or orientation preservation; animated PNG/WebP are rejected. Native canvas encoder quality and synchronous decode cancellation vary by browser. Extreme file sizes and malformed container variants not comprehensively tested. Base64 conversion preserves source bytes after validation; JPEG extension conversion preserves all original bytes. Transparency is flattened onto white for JPEG. The JPEG transparency test verified real output format and dimensions, not a pixel-by-pixel white-background comparison. No security certification or actual hosting validation. Legal/contact/ad placeholders remain.

## Earlier phase verification (historical)

# ToolSphere v0.11.0 — Phase 1–11 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended existing Phase 10 project. No deployment or external user-image upload.

| Check | Result |
|---|---|
| Dependency integrity | PASS — npm ls --depth=0; npm ci --dry-run --ignore-scripts; all locked package entries unchanged from Phase 10 except the root project version. No clean reinstall performed. |
| TypeScript / ESLint | PASS after final layout and browser test additions |
| Unit suite | PASS — 199/199 (185 previous + 14 new) |
| Production static export | PASS — 535 generated entries |
| SEO | PASS — 500 tool HTML files, 220 active, 280 planned/noindex, 236 sitemap URLs |
| Full Playwright regression | PASS — 216/216 (188 previous + 28 Phase 11) before final layout constraint adjustment |
| Final targeted Playwright suite | PASS — 29/29 after final build, including desktop and mobile fit-mode layout test. 217 distinct browser cases verified across full regression and targeted rerun. |
| Independent image decoder | PASS — Pillow read actual downloaded PNG 240×180 at ~300 DPI and JPEG 480×360 at 600 DPI; decoded pixel bytes equal original fixtures. Downloaded 3.5×4.5 cm JPEG read as 413×531 at 300 DPI. |
| Mobile/privacy | PASS — 390px batch workflow fits; no cross-origin HTTP(S) or non-GET/HEAD requests during processing of fixture files. |

Browser tests exercise all 25 Phase 11 routes, including 17 resizing dimension/preset paths, four real DPI tools, aspect ratio, both inspectors and batch ZIP. They validate JPEG pixels and density, unaltered DPI-only decoded pixels, exact reports, WebP/PNG/GIF ZIP dimensions, 3 GIF frames with original delays, transparent padding vs cropping, error handling, and physical-dimension controls. Unit tests independently verify dimension calculations, fit geometry, DPI metadata insertion/replacement, unchanged JPEG scan and PNG IDAT content, invalid dimensions, fixed mappings and unsupported formats. Reviewed desktop screenshot and constrained selector width to prevent panel overflow.

Unverified: native Windows/macOS, Safari/Firefox, physical mobile devices, physical printer behavior, arbitrary EXIF/eXIf variations or orientation flags, metadata consumer precedence, uncommon GIF disposal/transparency cases, color management/high-bit-depth preservation, memory at maximum batch limits, synchronous encoding cancellation timing, deployment privacy and acceptance by government/exam portals. DPI-only supports JPEG/PNG JFIF/pHYs with supported existing EXIF resolution tag adjustment; does not add missing EXIF tags and may not recognize every alternate density representation. Physical sizing accepts JPEG/PNG; animated PNG and WebP rejected. Pixel resampling may alter color/profile and metadata. No performance or security certification. Existing legal/contact/ad placeholders remain.

## Earlier phase verification (historical)

# ToolSphere v0.10.0 — Phase 1–10 verification
Date: 2026-12-19 (Asia/Calcutta). Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended the existing Phase 9 project. No deployment or external user-image upload.

| Check | Result |
|---|---|
| Dependency installation | PASS — installed pinned gifenc 1.0.3, gifuct-js 2.1.2, upng-js 2.1.0; npm ls --depth=0 and npm ci --dry-run --ignore-scripts pass. Existing dependency versions unchanged. A clean reinstall was not performed. |
| TypeScript / ESLint | PASS after final test additions |
| Unit suite | PASS — 185/185 (171 previous + 14 new) |
| Production static export | PASS — 535 generated entries |
| SEO | PASS — 500 tool HTML files, 195 active, 305 planned/noindex, 210 sitemap URLs |
| Full Playwright regression, final build | 184/185 passed; one 30s timeout occurred while creating the Chromium browser page for Compress Image (before application actions), with four concurrent workers. The same test passed in standalone runs. All 159 earlier phase tests passed. |
| Final targeted Phase 10 Playwright suite | PASS — 29/29 with one worker, including the previously timed-out test and three additional cross-format target tests |
| Distinct final browser cases verified across runs | 188/188 (159 previous + 29 Phase 10); not a single clean full-suite run |
| Mobile/privacy | PASS — 390 px batch layout without horizontal scrolling; no cross-origin HTTP(S) or non-GET/HEAD requests during tested image processing |
| Manual desktop screenshot inspection | PASS — 50 KB workspace and before/after report rendered in Chromium |

First full run: 184/185, one test-only strict-mode selector collision with Next.js route announcer. Corrected locator to the workspace error; standalone validation passed and final 29-test target suite passed. Final full run had a separate browser page-creation timeout as stated above. No application output failure remained in the targeted suite.

Real deterministic fixtures: 480×360 JPEG and WebP, 240×180 semi-transparent PNG, 128×96 three-frame GIF with 80/120/160ms delays and repeat count 2, plus animated PNG/WebP for rejection checks. Tests validate actual smaller downloadable JPEG, PNG, WebP and GIF outputs, PNG alpha, GIF frame count/timing/loop, all 17 fixed sizes on the JPEG fixture, 5 KB PNG/WebP/GIF cases, custom target, honest unreachable target with dimensions locked, format validation, invalid data rejection, valid batch ZIP entries, network privacy, and mobile width. Unit tests validate magic/header dimensions, animation rejection, image limits, target mapping, quality steps, resize ratios and reduction math. A target that is already met retains the original unchanged.

Unverified: native Windows/macOS, Safari/Firefox, actual phones, extremely large inputs, complex animated GIF disposal/transparency variations, unusual color spaces/EXIF profiles, cancellation responsiveness during synchronous encoding, memory under maximum batch processing, exact visual quality on arbitrary images, government/exam portal acceptance and live-host privacy. PNG quantization is lossy below quality 100; even PNG quality 100 re-encodes browser-decoded pixels and may not preserve metadata, profiles or high bit depth. GIF palettes are approximated. Animated PNG/WebP are rejected. Target file size is a maximum, not a guarantee or exact byte count. No security or performance certification. Existing legal/contact/ad placeholders remain.

## Earlier phase verification (historical)

# ToolSphere v0.9.0 — Phase 1–9 verification
Date: 2026-12-18. Linux, Node 24.24.0, npm 11.21.3, Chromium 131.0.6778.0. Extended the existing Phase 8 project; no live deployment or external document upload.

| Check | Result |
|---|---|
| Dependency integrity | PASS — npm ls --depth=0 and npm ci --dry-run --ignore-scripts; all locked dependency versions and names unchanged from Phase 8. Fresh installation not rerun. |
| TypeScript / ESLint | PASS after final validation change |
| Unit suite | PASS — 171/171 (159 previous + 12 reader tests) |
| Production static export | PASS — 535 generated entries on final build |
| SEO | PASS — 500 tool HTML files, 170 active, 330 planned/noindex, 184 sitemap URLs |
| Full Playwright regression | PASS — 158/158 (137 prior + 21 Phase 9) before final page-bound and cancellation messaging changes |
| Final Phase 9 targeted Playwright rerun | PASS — 22/22, including final 300-page bound and stronger annotation/table/text-difference checks |
| Mobile / privacy | PASS — 390 px search layout without horizontal overflow, no cross-origin HTTP(S) or non-GET/HEAD requests during the fixture test |

Tests generate genuine two-page PDFs with selectable text, standard fonts, PNG, hyperlink annotation, metadata and a four-byte attachment. Browser tests visit all 20 active Phase 9 tool routes. Reader tests cover rendered pages, navigation, dark display, full-screen entry/exit and selectable text. Extraction tests inspect real downloaded TXT, CSV and JSON reports, PNG signatures/dimensions, correct attachment bytes, comparison pixel statistics, ZIP contents, text additions/deletions, and multi-document search. Unit tests assert Unicode counts, page bounds/deduplication, contacts, URLs, filename safety, CSV formula neutralization, line differences, literal matching, pixel differences, reading speed and font resources.

Unverified: native Windows/macOS/mobile Safari and Firefox, physical devices, arbitrary large and malformed PDFs, uncommon image encodings and masks, PDF-specific text ordering for complex scripts/columns, all attachment annotation variations, exhaustive accessibility, cancellation timing, multi-file limits under load, and deployment-specific privacy. No OCR is performed by these text extraction tools; use earlier OCR tool for scans. Table and phone results are heuristic. Raster extraction does not preserve original encoding or cover vector art. Full-screen fallback behavior is not independently verified on Safari. Existing legal/contact placeholders and ad placeholders remain. Fresh npm ci and production CDN/Vercel verification are left to local deployment. No performance or security certification is claimed.

## Earlier phase verification (historical)

# ToolSphere v0.8.0 — Phase 1–8 verification
Environment: Linux, Node 24.24.0, npm 11.21.3, Chromium 131 local test executable. Existing Phase 7 source extended. No deployment. Pinned @jspawn/qpdf-wasm 0.0.2 (QPDF 11.0.0) uses a local single-thread WASM worker; the alternative threaded package was removed to avoid host isolation requirements. No runtime native QPDF installation.

| Check | Result |
|---|---|
| New pinned dependency install and generated assets | PASS — npm install/uninstall completed; lockfile updated; same-origin QPDF assets copied |
| Unit tests | PASS — 159/159 (143 earlier + 16 new) |
| TypeScript / ESLint | PASS, no lint warnings/errors |
| Static production build | PASS — 535 generated entries, 500 tools |
| SEO | PASS — 150 active tools, 350 planned/noindex, 163 sitemap URLs |
| Targeted security browser suite | PASS — 15/15 |
| Full Playwright regression | PASS — 137/137 (122 earlier + 15 new) |
| Independent PyMuPDF verification | PASS — browser-generated AES-256 and raster redaction samples |
| Mobile layout and network | PASS — permission inspector 390px no horizontal overflow; encryption workflow no external request or upload observed |
| Source archive | Required files and ZIP integrity verified |

## Phase 8 evidence
- Real generated fixtures contain text, document metadata, XMP, a native comment, link, embedded attachment, and sample JavaScript. Test-only Node QPDF wrapper uses same WASM package and fixed local virtual paths. Actual browser QPDF worker produced AESv3/256-bit encrypted PDF; no-password and wrong-password access rejected; known user/owner credentials accepted. Permission flags (copy and high-res print) verified. Unlock output opened with pdf-lib; password change rejected previous credentials and accepted new. Authorization and password validation tested. pdf-lib emitted an expected encrypted-object parsing warning while intentionally attempting to open encrypted output in a rejection test.
- Independently opened an actual browser-generated encrypted sample using PyMuPDF: Standard V5 R6 AES-256, wrong password rejected, correct password accepted, original page text present. Independent PyMuPDF raster redaction check found zero selectable text, zero embedded files, and black selected pixels.
- Permanent redaction browser test verified actual black pixels in output preview, correct page count, no original Info, names or annotations; previous PDF-to-text tool found no selectable text. Masking browser test verified the still-extractable secret text, proving it is only an overlay. Desktop and mobile redaction screenshots visually inspected.
- Comment deletion preserved native link. Attachment listing reported no embedded files. JavaScript action dictionaries removed; metadata Info and Metadata keys removed. Each cleanup rewrote reachable objects via QPDF and checked target absence in parsed output. Real visual handwritten strokes, typed mark, image signature and seal downloaded and reopened. Encryption checker and permission report tested on locked PDFs. All prior test suites passed.
- No remote HTTP or non-GET upload requests observed for the browser encryption workflow; previous privacy regression tests also passed. No user credentials persisted by the app. Security operations remain local by architecture, but network tests cover selected flows and no comprehensive security audit was performed.

## Important limitations and unverified cases
Permanent area redaction is image-only for the entire output. It removes selected visual regions and discards the original PDF structure, but remaining visible information outside selected areas can still be sensitive. Review every page. Masking is not secure. Standard metadata/attachment/comment/JavaScript cleanup targets the documented structures and does not guarantee removal of all personally identifying data or malware; complex PDF forms, nonstandard active content, signatures or flattened annotations can be affected or survive. QPDF 11.0.0 is a pinned third-party build; no vulnerability audit or formal assurance. Password permission flags depend on viewer enforcement. Visual signatures/seals are not certificate-based signatures, and modifications can invalidate signatures already present. Unknown-password recovery not supported. Browser memory cannot guarantee forensic credential erasure. Browser resource limits, very large or unusual PDFs, Safari/Firefox, physical Windows, mobile touch hardware, enterprise security validation and deployment were not tested. A fresh npm ci on Windows was not performed.

## Historical Phase 7 and earlier verification
# ToolSphere v0.7.0 — Phase 1–7 verification
Environment: Linux, Node 24.24.0, npm 11.21.3, Chromium 131 local test executable. Existing Phase 6 source extended in place. No new dependencies, no deploy or modification of a live site.

| Check | Result |
|---|---|
| Dependencies | PASS — existing pinned installation verified with npm ls; no new package required. Fresh npm ci not rerun this phase |
| Unit tests | PASS — 143/143 (106 earlier + 37 new) |
| TypeScript | PASS |
| ESLint | PASS, no warnings/errors |
| Static production build | PASS — 535 generated entries, 500 tool directories |
| SEO | PASS — 135 live tools, 365 planned/noindex, 147 sitemap URLs |
| Playwright | PASS — 122/122 (101 earlier + 21 new), one complete run |
| Mobile layout and source privacy | PASS — 390 px viewport; selected crop workflow no horizontal overflow, external requests or uploads observed |
| ZIP | Source archive integrity and required paths verified |

## Phase 7 test evidence
- All 20 dedicated routes tested with real PDFs. Real downloaded files reloaded and inspected with pdf-lib. ISO A0–A6, Letter, Legal, custom inches, portrait/landscape, margins, scale and crop dimensions verified. Selected-page resizing preserves unselected dimensions and order.
- Crop changes visible CropBox, not media dimensions or content stream. Pointer-drawn crop tested in mobile viewport; impossible crop errors verified. Automatic whitespace removal tested with actual PDF.js rendering and pixel detection. Blank detection also tested in unit fixture.
- N-up verified with 4 source pages into 2 landscape Letter sheets; booklet produced 2 A4 landscape sheets, text extraction confirmed page 4 before page 1 on front sheet, no page 2. Unit tests confirm blank padding and booklet order, embedded source Form XObjects retain vector text operators. Actual desktop and mobile booklet preview visually inspected.
- Poster at 200% produced four A4 tiles for one source page; grid overlap geometry, output page cap and impossible margins checked. Content scaling retains selected visible dimensions. Rotated crop geometry and blank source pages tested. Output previews render in PDF.js.
- Unit checks include physical size conversion, custom dimension validation, clipping math, page selection, cancellation, PDF structures and output page counts. All previous unit and browser tests passed in the same regression run.
- Network monitoring in selected mobile crop workflow observed no upload or remote HTTP request. Previous privacy tests also passed. No generalized security audit.

## Limitations and unverified cases
Cropping does not delete hidden content and is not permanent redaction. Margin detection is heuristic and may miss faint pixels or fail to trim non-white backgrounds. PDF printing layouts embed visible page content rather than rasterizing, but rebuild pages and may remove comments, clickable links, bookmarks, tagged accessibility structure and digital signatures. Existing AcroForm fields are flattened for printing when supported; XFA and encrypted PDFs are not supported. Precise nonstandard UserUnit documents are unsupported. Atypical PDF resources, very large files, unusual rotations, every barcode/annotation/form combination, Safari/Firefox, physical Windows, physical mobile touch hardware, printer drivers and actual duplex/poster assembly are not verified. PDF dimensions and layout are verified digitally; printer scaling and nonprintable margins vary. Use actual-size printing and test one physical sheet before printing in bulk. No live deployment.

## Historical Phase 6 and earlier verification
# ToolSphere v0.6.0 — Phase 1–6 verification
Environment: Linux, Node 24.24.0, npm 11.21.3, Chromium 131 via a local test-only executable outside the project. Existing Phase 5 source retained, extended in place. No live deployment.

| Check | Result |
|---|---|
| Pinned dependency install | PASS — qrcode, JsBarcode and TypeScript definitions installed, lockfile updated |
| Unit tests | PASS — 106/106 (75 earlier + 31 new) |
| TypeScript | PASS |
| ESLint | PASS (zero warnings/errors) |
| Static production build | PASS — 535 generation entries, 500 tool directories |
| SEO | PASS — 115 active tools, 385 planned/noindex; 126 sitemap URLs |
| Playwright | PASS — 101/101 (75 earlier + 26 new), one complete run |
| Mobile layout | PASS — 390px viewport, no horizontal overflow in editing validation test |
| Source archive | Validated ZIP contents and integrity before delivery |

## Phase 6 test evidence
- All 24 dedicated editing routes plus Online PDF Editor exercised using real two-page PDFs with existing text, and a real AcroForm fixture for flattening. Each output downloaded and parsed using pdf-lib; page counts verified, cover insertion verified by page dimensions. Actual generated PDF page rendered by PDF.js in browser.
- Native Link and Text annotation dictionaries checked in downloaded PDFs. Unsafe javascript: URLs rejected. Form fields removed after flattening; no-field flatten fails with a clear error.
- Unit tests inspect PDF content streams to ensure edits change only selected pages and background content is inserted before original content; rotated crop-box coordinate mapping, range parsing and cancellation validated. Code 128 and QR exports produced real embedded-image PDFs in Chromium. Physical barcode/QR scanability not measured.
- Online editor combined edits, verified undo, recovered the new and original text through the prior Phase 4 PDF-to-text tool across both pages. No non-GET upload or external HTTP(S) request observed during that editing workflow.
- Actual pointer-based freehand drawing, native image file choice, output preview, generated PDF download and mobile viewport verified. Desktop and mobile screenshots inspected for the visual workspace.
- All previous-phase tests rerun in the same suite: page management, compression, PDF conversions, source format conversions, favourites and relevant privacy and mobile tests as recorded in the historical report.

## Limits and unverified cases
This is an additive PDF editor, not an existing-text replacement or permanent-redaction tool. Highlight/underline/strike use user-positioned geometric marks. Existing opaque backgrounds may hide inserted background color. Native note/link behavior in third-party viewers, physical phone/stylus hardware, very large files, unusual page transforms, Unicode glyph rendering, signature preservation, nonstandard forms, XFA, physical barcode scanner readability, Safari/Firefox and Windows hardware have not been verified. XFA, encrypted files, existing text replacement and unsupported standard-font glyphs are not supported. Generated outputs may invalidate digital signatures. The app does not sanitize existing PDF scripts or active content. No generalized security or dependency audit has been performed. There are no live uploads or paid processing APIs by design; selected workflows were network-checked, not every possible interaction. Fresh npm ci on Windows and deployment to a provider have not been performed.

## Historical Phase 5 and earlier verification
# ToolSphere v0.5.0 — Phase 1–5 verification
Environment: Linux, Node 24.24.0, npm 11.21.3, headless Chromium. Prior Phase 4 source was retained and extended without deploying a live website.

| Check | Result |
|---|---|
| New pinned dependencies | PASS — npm install, lockfile updated |
| Static production build | PASS — 535 static generation entries, 500 tool directories |
| SEO | PASS — 90 indexed tool routes; 410 planned/noindex; 100 sitemap URLs |
| Vitest | PASS — 75/75 tests (65 previous + 10 new) |
| TypeScript / ESLint | PASS |
| Playwright | PASS — 75/75 (47 previous + 28 new), one complete run |

## Phase 5 browser coverage
- Real synthetic images: JPG, JPEG, PNG, WebP, BMP, two-frame TIFF, static SVG, GIF, AVIF and HEIC. HEIC fixture contains a locally encoded HEVC image in an HEIF container and was independently identified by ImageMagick. Each downloaded PDF reopened with pdf-lib; TIFF output has two pages. Multiple images test verifies reordering control and landscape US Letter dimensions.
- Text, CSV, HTML, Markdown, JSON, XML, source code and clipboard text: downloaded PDF reopened in Phase 4 PDF-to-text; expected readable text verified. Base64-decoded PDF matched original bytes. Screenshot and camera tool tested with local PNG file selection (not hardware camera). Multiple text files generated two pages; 100 lines of text generated three pages.
- Genuine DOCX and XLSX files generated locally with python-docx and openpyxl; browser converted them to valid PDFs and verified expected text with the PDF-to-text tool.
- Active SVG reference rejection and malformed JSON error verified. No external requests observed in SVG rejection test, no upload requests in text pagination test. Mobile 390 px viewport verified without horizontal overflow. Phase 1–4 privacy and mobile regression tests also rerun.
- Unit coverage includes CSV quoting/newlines/validation, Markdown text conversion, Base64 valid/invalid inputs, line wrapping, paragraph preservation, and catalogue counts.
- Limitations: physical camera, actual OS clipboard image paste, non-Latin raster rendering across operating systems, animated GIF edge cases, unusual HEIC variants, very large documents, Safari/Firefox, Windows hardware, and full-fidelity Office rendering are not verified. Office and HTML are intentionally content-only. Native decoding may allocate memory before scaling; cancellation is cooperative. No exhaustive security or dependency audit, no real deployment, no live ads.

## Earlier phase test report (historical)
# ToolSphere v0.4.0 — Phase 1–4 verification
Validated on Linux using the existing previous-phase source, Node 24 and npm 11. Windows setup is documented but was not tested on physical Windows hardware.

| Check | Result |
|---|---|
| Install new pinned dependencies | PASS — npm install, generated lockfile |
| Local asset copy | PASS — PDF.js, English OCR model/core and local PowerPoint bundle |
| TypeScript | PASS |
| ESLint | PASS |
| Vitest | PASS — 65/65 (55 previous + 10 new) |
| Static production build | PASS — 535 static generation entries, 500 tool directories |
| Index status | PASS — 65 live, 435 planned/noindex |
| Sitemap | PASS — 74 URLs (65 tools, 3 categories, homepage and 5 info pages) |
| Playwright | PASS — 47/47 (26 previous + 21 new) |
| Visual inspection | PASS — desktop PNG conversion and 390px mobile viewport |

## Phase 4 actual conversion checks
- All 20 new routes exercised in Chromium using generated real PDFs. JPG/JPEG/PNG/WebP/BMP/TIFF downloads validated against format signatures; BMP and TIFF unit tests inspect pixel bytes and header tags. ZIP contains both page images; long PNG dimensions reflect stacked pages; thumbnail fits 320 pixels.
- TXT, HTML, Markdown, JSON, CSV and Base64 downloads checked for expected content; Base64 decoded bytes match original PDF. Unit tests cover escaping, CSV formula neutralization, page ranges, text row grouping.
- Word DOCX, Excel XLSX and PowerPoint PPTX tested by opening their ZIP archives and verifying expected OOXML parts and extracted content/image elements. No desktop Microsoft Office or LibreOffice opening test.
- English OCR: generated genuine image-only PDF with printed words, converted it with locally hosted Tesseract, reopened the output in the PDF-to-text tool and verified recognized HELLO WORLD. No external HTTP(S) requests observed during this workflow. The OCR recognition test ran against a simple synthetic scan, not real handwriting or multi-language documents.
- Speech reader: verified text extraction, text download, UI. Actual audible playback depends on installed local voices; no audible playback tested in headless Chromium.
- Mobile PNG conversion test verified 390px viewport without horizontal overflow, no non-GET/HEAD upload requests. Real PNG preview visually inspected on mobile and desktop.
- Prior 26 browser tests and 55 unit tests rerun successfully, covering all previous page-management/compression engines and selected browser workflows.

## Build and deployment
Initial build identified a Node-only import from PptxGenJS. Replaced runtime import with its local official browser bundle copied during postinstall; subsequent webpack build passed, and actual PPTX generation succeeded. OCR core, traineddata, worker and vendor script are generated from pinned packages via scripts/assets.mjs, not shipped in source ZIP; npm ci regenerates them. No external CDN or paid service required. Standard browser runtime was unavailable; used temporary Chromium 131 via PLAYWRIGHT_EXECUTABLE_PATH (not a project dependency). No live site deployed.

## Limitations
Office conversion is text/row/image-based, not full fidelity. Spreadsheet extraction is approximate, not a reconstruction of formulas, tables or formatting. PDFs with no text require OCR first; English OCR copies pages with existing text (including mixed pages) unchanged, so embedded scans on mixed pages may remain unsearchable. OCR accuracy is not guaranteed. Reading order, rotated text and unusual layouts can be imperfect. Local voices vary by system/device; no voice upload/API or audio export. WebP encoding depends on browser support. TIFF/BMP can be large (uncompressed). Page/pixel limits are enforced; low-memory phones may run out of memory sooner. Cancellation is cooperative; some library operations may finish in the background. Password-protected or damaged PDFs are unsupported. Phase 2/3 known restrictions remain: signatures, annotations, bookmarks, complex forms may not be preserved; raster compression loses editable text and exact file sizes cannot be guaranteed; metadata removal is not full redaction. Safari, Firefox, physical phones and Windows not tested. Dependency licenses and vulnerabilities should be reviewed before commercial launch. Legal/contact and advertisement placeholders remain draft.
