'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('index.html');
assert.equal(html,read('03_대시보드.html'),'dashboard entry points must match');
assert(!/<script[^>]+src=|<link[^>]+rel="stylesheet"/.test(html.replace(/<link data-font[^>]*>/g,'')),'dashboard app must be standalone except optional font stylesheet');
const bundle=html.match(/<script>([\s\S]*)<\/script>/)[1];
new vm.Script(bundle); // Catch template substitution damage, not just source syntax.
assert(bundle.includes("history.pushState(null,'','#'+id)"));
for(const name of fs.readdirSync(root).filter(n=>n.endsWith('.html'))){
 const s=read(name),ids=[...s.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,new Set(ids).size,`${name}: duplicate ids`);
 for(const [,href] of s.matchAll(/\bhref="([^"]+)"/g)){
  if(/^(?:https?:|data:|mailto:)/.test(href))continue;
  if(href.startsWith('#'))assert(ids.includes(href.slice(1)),`${name}: missing anchor ${href}`);
  else assert(fs.existsSync(path.join(root,decodeURIComponent(href.split(/[?#]/)[0]))),`${name}: broken ${href}`);
 }
}
for(const [,hex] of (read('assets/style.css')+read('assets/model.js')).matchAll(/#([\da-f]{8}|[\da-f]{6}|[\da-f]{3})\b/gi)){
 const h=hex.length===3?hex.split('').map(c=>c+c).join(''):hex;
 assert(h.slice(0,2)===h.slice(2,4)&&h.slice(2,4)===h.slice(4,6),`non-grayscale ${hex}`);
}
console.log('PASS: standalone bundle syntax, entry parity, links, anchors, monochrome palette');
