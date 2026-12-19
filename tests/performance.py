import subprocess,json,shutil,sys
from pathlib import Path
url=sys.argv[1]
label=sys.argv[2]
code='''
await openTab(URL, {waitUntil:'domcontentloaded'});
const session=await page.newCDPSession();
await session.send('Network.enable');
await session.send('Network.setCacheDisabled',{cacheDisabled:true});
const samples=[];
for(let i=0;i<3;i++){
 await page.goto(URL,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>performance.getEntriesByType('navigation')[0].loadEventEnd>0);
 samples.push(await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {ttfb:Math.round(n.responseStart),dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),requests:1+performance.getEntriesByType('resource').filter(r=>r.name.startsWith('http')).length,bytes:n.transferSize+performance.getEntriesByType('resource').reduce((a,r)=>a+r.transferSize,0)};}));
}
console.log(JSON.stringify(samples));
await session.send('Network.setCacheDisabled',{cacheDisabled:false});
await session.detach();await closeTab(page);
'''.replace('URL',json.dumps(url))
r=subprocess.run([shutil.which('aside'),'repl','--json',code],capture_output=True,encoding='utf-8')
d=json.loads(r.stdout)
texts=[c['text'] for c in d['run']['content'] if c['type']=='text']
for t in texts:print(t)
print('Error:',d['run']['error'])
Path(__file__).with_name(label+'.log').write_text('\n'.join(texts),encoding='utf-8')
if d['run']['error']:raise SystemExit(1)
