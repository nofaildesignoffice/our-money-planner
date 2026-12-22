const assert=require('node:assert/strict');
const M=require('../assets/model.js');
const state=M.seed(),before=M.metrics(state).net;
const installment={id:'i1',type:'installment',owner:'솔이',name:'노트북',lender:'samsung',original:1200000,balance:900000,monthly:100000,nextDate:'2027-01-13',months:12,remainingMonths:9};
const loan={id:'l1',type:'loan',owner:'리건',name:'사업 대출',lender:'카카오뱅크',original:10000000,balance:8000000,monthly:500000,nextDate:'2027-01-20'};
state.debts=[installment,loan];assert.equal(M.validate(state).debts.length,2);
assert.equal(M.metrics(state).net,before,'liabilities must not double subtract spending');
assert.deepEqual(M.validate(JSON.parse(JSON.stringify(state))).debts,state.debts);
const legacy=M.seed();delete legacy.debts;assert.deepEqual(M.validate(legacy).debts,[]);
for(const patch of [{balance:-1},{balance:1200001},{monthly:NaN},{nextDate:'2027-02-30'},{remainingMonths:13},{lender:'invalid'},{owner:'unknown'}])assert.throws(()=>M.validate({...state,debts:[{...installment,...patch}]}));
assert.throws(()=>M.validate({...state,debts:[installment,installment]}));
assert.equal(M.validate({...state,debts:[{...installment,balance:0,remainingMonths:0}]}).debts[0].balance,0);
console.log('PASS liabilities: migration, validation, JSON persistence, completed balance, no double counting');

const grouped={...state,debts:[installment,{...installment,id:'i2',balance:300000,monthly:50000,remainingMonths:3},{...installment,id:'done',balance:0,remainingMonths:0},loan]};
const totals=M.installmentTotals(grouped);assert.equal(totals.length,5);
assert.deepEqual(totals.find(t=>t.card==='samsung'),{card:'samsung',count:2,balance:1200000,monthly:150000});
assert.equal(totals.find(t=>t.card==='lotte').balance,0);assert.equal(totals.reduce((n,t)=>n+t.balance,0),1200000);
console.log('PASS per-card installments: multiple purchases, paid-off and loan exclusion, zero cards');

assert.deepEqual(M.loanTotals(M.seed()),[]);
const lending={...state,debts:[loan,{...loan,id:'l2',balance:1000000,monthly:100000},{...loan,id:'l3',balance:0},installment]};
assert.deepEqual(M.loanTotals(lending),[{lender:'카카오뱅크',count:2,balance:9000000,monthly:600000}]);
assert.equal(M.validate({...state,debts:[{...loan,months:360,remainingMonths:240}]}).debts[0].remainingMonths,240);
assert.throws(()=>M.validate({...state,debts:[{...loan,months:120,remainingMonths:121}]}));
assert.throws(()=>M.validate({...state,debts:[{...loan,months:120}]}));
console.log('PASS loan group totals, empty state, optional repayment terms');
