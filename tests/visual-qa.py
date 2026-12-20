import subprocess,json,base64,shutil
from pathlib import Path
code='''
await openTab('http://127.0.0.1:8767/',{waitUntil:'domcontentloaded'});
await page.setViewportSize({width:1440,height:1000});
display(await page.screenshot());
await page.setViewportSize({width:390,height:844});
await page.locator('[data-tab=consumption]').click();
await page.locator('[data-tab=overview]').click();
console.log(await page.evaluate(()=>({scroll:scrollY,title:document.querySelector('#pageTitle').textContent})));
display(await page.screenshot());
await page.goto('http://127.0.0.1:8767/01_%EB%8F%88%EA%B4%80%EB%A6%AC_%ED%9A%8C%EC%9D%98.html');
display(await page.screenshot());
await page.setViewportSize({width:1440,height:1000});
await page.goto('http://127.0.0.1:8767/02_%EA%B0%9C%EB%B0%9C%EA%B3%84%ED%9A%8D.html');
display(await page.screenshot());await closeTab(page);
'''
r=subprocess.run([shutil.which('aside'),'repl','--json',code],capture_output=True,encoding='utf-8')
d=json.loads(r.stdout);names=iter(['desktop','mobile','meeting','plan'])
for c in d['run']['content']:
 if c['type']=='image':
  p=Path(__file__).with_name('viewport-'+next(names)+'.png');p.write_bytes(base64.b64decode(c['data']));print(p.name)
 elif c['type']=='text':print(c['text'])
print('Error:',d['run']['error'])
if d['run']['error']:raise SystemExit(1)
