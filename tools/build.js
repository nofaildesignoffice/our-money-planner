'use strict';
// No dependencies. Serve one response for the dashboard's critical path.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const css = read('assets/style.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*([{};:,])\s*/g, '$1').trim();
let html = read('src/dashboard.html');
html = html.replace('<link rel="stylesheet" href="assets/style.css">', '<style>'+css+'</style>');
html = html.replace(/<script defer src="assets\/(model|period|app|ops|motion)\.js"><\/script>/g, '');
html = html.replace('</body>', () => '<script>'+read('assets/vendor/motion-mini.js')+'\n'+read('assets/model.js')+'\n'+read('assets/period.js')+'\n'+read('assets/app.js')+'\n'+read('assets/ops.js')+'\n'+read('assets/motion.js')+'</script></body>');
html = html.replace('</head>', '<meta name="description" content="생활비, 카드대금, 사업 소득과 자산을 함께 확인하는 예시 장부."><link rel="icon" href="data:,"></head>');
for (const name of ['index.html','03_대시보드.html']) fs.writeFileSync(path.join(root,name),html);
console.log('Built index.html and 03_대시보드.html: '+Buffer.byteLength(html)+' bytes each; inline app with nonblocking Pretendard font loading.');

// Color-only duplicate; independent storage protects the original ledger.
const warmCSS=read('assets/warm-preview.css');
let warm=html.replace('</style>','\n'+warmCSS+'</style>')
  .replace('href="index.html"','href="warm-preview.html"')
  .replaceAll('our-money-prototype-v1','our-money-warm-preview-v1')
  .replaceAll('our-money-operations-v1','our-money-warm-operations-v1')
  .replaceAll('our-money-upload-preview','our-money-warm-upload-preview')
  .replace("colors=['#222222','#666666','#999999','#cccccc']","colors=['#D8ED7B','#B8A5EC','#8ECFD0','#EF9794']");
const cardPalette={'#333333':'#B8A5EC','#666666':'#EF9794','#888888':'#D8ED7B','#555555':'#8ECFD0','#222222':'#D6C4A0'};
for(const [gray,color] of Object.entries(cardPalette))warm=warm.replaceAll("color:'"+gray+"'","color:'"+color+"'");
fs.writeFileSync(path.join(root,'warm-preview.html'),warm);
console.log('Built warm-preview.html: independent warm palette preview.');
