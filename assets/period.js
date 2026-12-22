'use strict';
const PeriodModel=(()=>{
  const keys=['transactions','pgDeposits','worksSales','soliSales','rigeonSales','cashTransfers'];
  function bounds(mode,month,from,to,now=new Date()){
    const today=MoneyModel.koreaDate(now);
    if(mode==='year')return {from:today.slice(0,4)+'-01-01',to:today};
    if(mode==='currentMonth'){mode='month';month=today.slice(0,7);}
    if(mode==='month'){
      if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('조회 월을 선택해주세요.');
      const [y,m]=month.split('-').map(Number),last=new Date(Date.UTC(y,m,0)).getUTCDate();
      return {from:month+'-01',to:month+'-'+last};
    }
    const valid=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
    if(!valid(from)||!valid(to)||from>to)throw Error('시작일과 종료일을 확인해주세요.');
    if(Number(to.slice(0,4))-Number(from.slice(0,4))>10)throw Error('한 번에 최대 10년 범위를 조회할 수 있습니다.');
    return {from,to};
  }
  function currentBounds(s,now=new Date()){
    const today=MoneyModel.koreaDate(now);
    const dates=keys.flatMap(key=>s[key].map(t=>t.date)).filter(date=>date&&date<=today).sort();
    return {from:dates[0]||today,to:today};
  }
  function filter(s,range){const result={...s};for(const key of keys)result[key]=s[key].filter(t=>t.date&&t.date>=range.from&&t.date<=range.to);return result;}
  function report(s,range){
    const filtered=filter(s,range),m=MoneyModel.metrics(filtered);m.tx=filtered.transactions;
    m.life=m.tx.filter(t=>MoneyModel.expenseCategory(t)==='생활비').reduce((n,t)=>n+t.amount,0)+filtered.cashTransfers.filter(t=>t.category==='생활비').reduce((n,t)=>n+t.amount,0);m.remaining=s.budget-m.life;
    const months=[];let cursor=range.from.slice(0,7),cumulative=0;
    while(cursor<=range.to.slice(0,7)){
      const monthState={...filtered};for(const key of keys)monthState[key]=filtered[key].filter(t=>t.date.startsWith(cursor));
      const item=MoneyModel.metrics(monthState);cumulative+=item.net;months.push({month:cursor,revenue:item.revenue,consumption:item.consumption,net:item.net,cumulative});
      let [year,month]=cursor.split('-').map(Number);if(++month>12){year++;month=1;}cursor=year+'-'+String(month).padStart(2,'0');
    }
    return {data:filtered,metrics:m,months,undated:s.pgDeposits.filter(t=>!t.date).length};
  }
  function debtTotal(s){return (s.debts||[]).reduce((total,debt)=>total+debt.balance,0);}
  function currentAssets(s,now=new Date()){return report(s,currentBounds(s,now)).metrics.net-debtTotal(s);}
  function assetRows(s,range,mode){
    const filtered=filter(s,range);
    if(mode!=='range'){
      const m=MoneyModel.metrics(filtered);if(mode==='current')m.net-=debtTotal(s);
      return [{label:mode==='current'?'누적':range.from.slice(0,7),revenue:m.revenue,consumption:m.consumption,net:m.net,cumulative:m.net}];
    }
    const rows=[];let cumulative=0;
    for(let day=range.from;day<=range.to;day=new Date(Date.parse(day+'T00:00:00Z')+86400000).toISOString().slice(0,10)){
      const m=MoneyModel.metrics(filter(filtered,{from:day,to:day}));
      cumulative+=m.net;rows.push({label:day,revenue:m.revenue,consumption:m.consumption,net:m.net,cumulative});
    }
    return rows;
  }
  return {bounds,currentBounds,filter,report,assetRows,debtTotal,currentAssets};

})();
if(typeof module!=='undefined')module.exports=PeriodModel;
