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
