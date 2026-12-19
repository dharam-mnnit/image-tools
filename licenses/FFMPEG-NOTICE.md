# Browser video engine notices

This project installs unmodified @ffmpeg/ffmpeg 0.12.15 (package metadata: MIT) and @ffmpeg/core 0.12.10 (package metadata: GPL-2.0-or-later). The core is a single-threaded FFmpeg/WebAssembly build with third-party codec libraries. The source ZIP contains dependency declarations, not the compiled core itself; postinstall copies the original compiled files into public/ffmpeg for same-origin static serving.

Upstream source and build configuration: https://github.com/ffmpegwasm/ffmpeg.wasm (release tags and build scripts); npm package metadata: https://www.npmjs.com/package/@ffmpeg/core/v/0.12.10 and https://www.npmjs.com/package/@ffmpeg/ffmpeg/v/0.12.15. FFmpeg upstream: https://ffmpeg.org/.

The included GPL-2.0 text is the GNU General Public License version 2. Before serving or redistributing the compiled core, review applicable licenses for the exact build and its codec libraries, make the corresponding source available as required, retain notices, and assess any codec patent obligations in relevant jurisdictions. This notice is not a substitute for the complete corresponding source or a legal review. No proprietary licensing or permission to distribute commercially is claimed.
