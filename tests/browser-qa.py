import subprocess,json,base64,shutil
from pathlib import Path
root=Path(__file__).resolve().parents[1]
code=r'''
await openTab('http://127.0.0.1:8767/', {waitUntil:'domcontentloaded'});
await page.setViewportSize({width:1440,height:1000});
console.log(await snapshot(page));
console.log(await checkLayout(page));
display(await page.screenshot({fullPage:true}));
await page.locator('[data-tab=consumption]').click();
console.log(await page.evaluate(()=>({panel:'bills',cards:document.querySelector('#billCards').children.length,cash:document.querySelector('#cashAfter').textContent})));
await page.locator('[data-edit-bill=kb]').click();
await page.locator('#billForm input[name=amount]').fill('370000');
await page.locator('#billForm button.primary').click();
await page.locator('[data-tab=revenue]').click();
console.log(await page.evaluate(()=>({panel:'business',rows:document.querySelector('#pgRows').children.length,paid:document.querySelector('#pgPaid').textContent})));
await page.locator('[data-tab=assets]').click();
console.log(await page.evaluate(()=>({panel:'assets',rows:document.querySelector('#assetList').children.length})));
await page.locator('[data-tab=consumption]').click();
await page.locator('#addExpense').click();
await page.locator('#expenseForm input[name=merchant]').fill('QA-test');
await page.locator('#expenseForm input[name=amount]').fill('10000');
await page.locator('#expenseCard').selectOption('kb');
await page.locator('#expenseForm button.primary').click();
await page.locator('#search').fill('QA-test');
console.log(await page.evaluate(()=>({searchCount:document.querySelector('#expenseCount').textContent,searchTotal:document.querySelector('#expenseTotal').textContent})));
await page.locator('[data-tab=overview]').click();
console.log(await page.evaluate(()=>({usage:document.querySelector('#lifeKpi').textContent,due:document.querySelector('#dueKpi').textContent})));
await page.setViewportSize({width:390,height:844});
console.log(await checkLayout(page));
display(await page.screenshot({fullPage:true}));
await page.setViewportSize({width:320,height:740});
console.log(await checkLayout(page));
console.log(await page.evaluate(()=>{const bad=[];for(const e of document.querySelectorAll('body *')){const s=getComputedStyle(e);if(!e.getClientRects().length)continue;for(const k of ['color','backgroundColor','borderTopColor']){const c=s[k].match(/rgba?\((\d+), (\d+), (\d+)/);if(c&&(c[1]!==c[2]||c[2]!==c[3]))bad.push({tag:e.tagName,k,color:s[k]});}}return {nonGray:bad};}));
await page.goto('http://127.0.0.1:8767/01_%EB%8F%88%EA%B4%80%EB%A6%AC_%ED%9A%8C%EC%9D%98.html');
console.log(await snapshot(page));
console.log(await checkLayout(page));
display(await page.screenshot({fullPage:true}));
await page.goto('http://127.0.0.1:8767/02_%EA%B0%9C%EB%B0%9C%EA%B3%84%ED%9A%8D.html');
console.log(await checkLayout(page));
await page.setViewportSize({width:1440,height:1000});
display(await page.screenshot({fullPage:true}));
await closeTab(page);
'''
r=subprocess.run([shutil.which('aside'),'repl','--json',code],capture_output=True,encoding='utf-8')
data=json.loads(r.stdout)
names=iter(['monochrome-desktop.png','monochrome-mobile.png','monochrome-meeting.png','monochrome-plan.png'])
for part in data['run']['content']:
    if part['type']=='image':
        p=root/'tests'/next(names);p.write_bytes(base64.b64decode(part['data']));print('Screenshot:',p.name)
    elif part['type']=='text':print(part['text'])
print('Error:',data['run']['error'])
if data['run']['error']:raise SystemExit(1)
