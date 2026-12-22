# Motion Mini

Motion 15.0.3, https://github.com/motiondivision/motion (MIT).
Bundled only `animate` from `motion/mini` with esbuild 0.25.12; no runtime CDN requests.
License: MOTION-LICENSE.md. Entry: `export { animate } from 'motion/mini';`
Build: `esbuild entry.js --bundle --minify --format=iife --global-name=MoneyMotionLib --outfile=motion-mini.js`
