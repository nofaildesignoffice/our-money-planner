const assert=require('node:assert/strict');const model=require('../assets/model.js');global.MoneyModel=model;const period=require('../assets/period.js');const s=model.seed();
const add=(id,bank,amount,category='생활비',date='2026-12-01')=>s.cashTransfers.push({id,bank,amount,category,date,merchant:'검증',payer:'임의 이름'});
add('shinhan','신한은행',100);add('kakao','카카오뱅크',200);add('unknown','',300);add('transfer','신한은행',400,'내부 이체');add('bill','카카오뱅크',500,'카드대금 납부');add('old','신한은행',600,'생활비','2026-11-01');model.validate(s);
const r=period.report(s,{from:'2026-12-01',to:'2026-12-31'});assert.deepEqual(model.cashBankTotals(r.data),[{bank:'신한은행',amount:100,count:1},{bank:'카카오뱅크',amount:200,count:1}]);assert.equal(r.metrics.cashSpend,600);
const saved=model.validate(JSON.parse(JSON.stringify(s)));assert.equal(saved.cashTransfers[0].bank,'신한은행');saved.cashTransfers[0].bank='카카오뱅크';assert.equal(model.cashBankTotals(period.filter(saved,{from:'2026-12-01',to:'2026-12-31'}))[1].amount,300);
saved.cashTransfers[0].bank='알수없는은행';assert.throws(()=>model.validate(saved));console.log('PASS: bank totals, date filters, excluded transfers, unspecified bank, bank edits and backup');
