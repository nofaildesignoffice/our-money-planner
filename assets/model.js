(function(root){
  'use strict';
  const cards=[
    {id:'lotte',name:'롯데',purpose:'리건 사업비',day:1,color:'#333333'},
    {id:'woori',name:'우리',purpose:'기타',day:3,color:'#666666'},
    {id:'kb',name:'국민',purpose:'생활비',day:12,color:'#888888'},
    {id:'samsung',name:'삼성',purpose:'솔이 사업비',day:13,color:'#555555'},
    {id:'hyundai',name:'현대',purpose:'생활비',day:15,color:'#222222'}
  ];
  const contractTypes=['1:1 컨설팅','브랜드 전략 컨설팅','브랜드 진단 리포트','메타교육','업무자동화','직접입력'];
  const pgNames=['토스페이먼츠','나이스페이','KG이니시스'];
  const expenseCategories=['생활비','솔이 사업비','리건 사업비','가족 행사','지인 경조사','여행','기타'];
  const categoryAliases={'코멜 사업비':'솔이 사업비','여자친구 사업비':'솔이 사업비','코멜웍스 사업비':'리건 사업비','내 사업비':'리건 사업비','비상 지출':'기타'};
  const normalizeCategory=value=>categoryAliases[value]||value;
  const expenseCategory=t=>normalizeCategory(t.category||cards.find(c=>c.id===t.card)?.purpose||'');
  const cashCategories=[...expenseCategories,...Object.keys(categoryAliases),'카드대금 납부','내부 이체'];
  function expenseBreakdown(s){const totals={'생활비':0,'솔이 사업비':0,'리건 사업비':0,'기타':0};for(const t of [...s.transactions,...s.cashTransfers.filter(t=>!excludedCash(t))]){const category=expenseCategory(t),group=['가족 행사','지인 경조사','여행','기타'].includes(category)?'기타':category;if(Object.hasOwn(totals,group))totals[group]+=t.amount;}return totals;}

  const excludedCash=t=>['카드대금 납부','내부 이체'].includes(t.category);
  function cashOwner(t){if(t.bank==='신한은행')return '김솔이';if(t.bank==='카카오뱅크')return '양인규';if(['김솔이','솔이','여자친구'].includes(t.payer))return '김솔이';if(['양인규','리건','리건이','나'].includes(t.payer))return '양인규';return '';}
  function cashBankTotals(s){const rows=s.cashTransfers.filter(t=>!excludedCash(t));return ['신한은행','카카오뱅크'].map(bank=>({bank,amount:rows.filter(t=>t.bank===bank).reduce((n,t)=>n+t.amount,0),count:rows.filter(t=>t.bank===bank).length}));}
  function installmentTotals(s){return cards.map(card=>{const rows=(s.debts||[]).filter(d=>d.type==='installment'&&d.lender===card.id&&d.balance>0);return {card:card.id,count:rows.length,balance:rows.reduce((n,d)=>n+d.balance,0),monthly:rows.reduce((n,d)=>n+d.monthly,0)};});}
  function loanTotals(s){const names=[...new Set((s.debts||[]).filter(d=>d.type==='loan').map(d=>d.lender))];return names.map(lender=>{const rows=s.debts.filter(d=>d.type==='loan'&&d.lender===lender&&d.balance>0);return {lender,count:rows.length,balance:rows.reduce((n,d)=>n+d.balance,0),monthly:rows.reduce((n,d)=>n+d.monthly,0)};});}
  function seed(){return {version:4,debts:[],soliSales:[],rigeonSales:[],month:'2026-12',budget:2000000,worksSales:[],cashTransfers:[],pgDeposits:pgNames.map((pg,i)=>({id:'pg-demo-'+i,pg,date:'2026-12-18',amount:[5800000,3500000,2300000][i],source:'예시'})),
    transactions:[
      ['01','hyundai','장보기',184000],['02','kb','쿠팡 생활용품',126000],
      ['03','samsung','사업 재료 구입',480000],['04','lotte','광고비',360000],
      ['05','hyundai','외식',92000],['06','kb','배달음식',42000],
      ['07','hyundai','교통·주유',158000],['08','woori','예상 밖 수리비',180000],
      ['09','kb','쿠팡 생필품',178000],['10','samsung','포장재',240000],
      ['11','lotte','업무 소프트웨어',88000],['12','hyundai','장보기',216000],
      ['13','kb','배달음식',38000],['14','hyundai','외식',74000],
      ['15','kb','쿠팡 취소',-36000],['17','hyundai','공동 생활용품',168000],
      ['18','samsung','제작 외주비',600000],['19','kb','배달음식',48000]
    ].map((t,i)=>({id:'demo-'+i,date:'2026-12-'+t[0],card:t[1],merchant:t[2],amount:t[3],source:'예시'})),
    bills:{lotte:{amount:1240000,confirmed:false},woori:{amount:180000,confirmed:false},kb:{amount:360000,confirmed:false},samsung:{amount:1680000,confirmed:false},hyundai:{amount:980000,confirmed:false}},
    assets:{cash:6500000,savings:18000000,investments:6200000,cardDebt:5140000,loan:0},
    pg:[{name:'토스페이먼츠',gross:8600000,refund:180000,fee:250000,paid:5800000},{name:'나이스페이',gross:5200000,refund:80000,fee:150000,paid:3500000},{name:'KG이니시스',gross:3400000,refund:40000,fee:100000,paid:2300000}]
  };}
  const sum=a=>a.reduce((n,x)=>n+x,0);
  const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
  function koreaDate(now=new Date()){
    const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
    const part=key=>parts.find(p=>p.type===key).value;return part('year')+'-'+part('month')+'-'+part('day');
  }
  function assetReport(s,now=new Date()){
    const today=koreaDate(now),year=Number(today.slice(0,4));
    const blank=()=>({paid:0,works:0,soli:0,rigeon:0,cardSpend:0,cashSpend:0,revenue:0,consumption:0,net:0});
    const months=Array.from({length:12},(_,i)=>({month:year+'-'+String(i+1).padStart(2,'0'),...blank()}));
    for(const [key,rows] of [['paid',s.pgDeposits],['works',s.worksSales],['soli',s.soliSales],['rigeon',s.rigeonSales],['cardSpend',s.transactions],['cashSpend',s.cashTransfers.filter(t=>!excludedCash(t))]]){
      for(const t of rows)if(t.date&&t.date.startsWith(year+'-')&&t.date<=today)months[Number(t.date.slice(5,7))-1][key]+=t.amount;
    }
    const annual=blank();let cumulative=0;
    for(const m of months){m.revenue=m.paid+m.works+m.soli+m.rigeon;m.consumption=m.cardSpend+m.cashSpend;m.net=m.revenue-m.consumption;m.cumulative=cumulative+=m.net;for(const key of Object.keys(annual))annual[key]+=m[key];}
    const undated=s.pgDeposits.filter(t=>!t.date);
    return {today,year,annual,months,undatedCount:undated.length,undatedAmount:sum(undated.map(t=>t.amount))};
  }
  function metrics(s){
    const tx=s.transactions.filter(t=>t.date.startsWith(s.month));
    const life=sum(tx.filter(t=>expenseCategory(t)==='생활비').map(t=>t.amount))+sum(s.cashTransfers.filter(t=>t.date.startsWith(s.month)&&t.category==='생활비').map(t=>t.amount));
    const due=sum(cards.map(c=>s.bills[c.id].amount));
    const pgNet=sum(s.pg.map(p=>p.gross-p.refund-p.fee));
    const pgTotals=pgNames.map(name=>({name,amount:sum(s.pgDeposits.filter(t=>t.pg===name).map(t=>t.amount))}));
    const paid=sum(pgTotals.map(p=>p.amount));
    const works=sum(s.worksSales.map(t=>t.amount));
    const contractTotals=new Map(contractTypes.filter(name=>name!=='직접입력').map(name=>[name,0]));
    for(const t of s.worksSales)contractTotals.set(t.contractName,(contractTotals.get(t.contractName)||0)+t.amount);
    const worksByContract=Array.from(contractTotals,([name,amount])=>({name,amount})).sort((a,b)=>b.amount-a.amount);
    const cardSpend=sum(s.transactions.map(t=>t.amount));
    const cashSpend=sum(s.cashTransfers.filter(t=>!excludedCash(t)).map(t=>t.amount));
    const excludedTransfers=sum(s.cashTransfers.filter(excludedCash).map(t=>t.amount));
    const soli=sum(s.soliSales.map(t=>t.amount)),rigeon=sum(s.rigeonSales.map(t=>t.amount));
    const group=rows=>{const totals=new Map();for(const t of rows)totals.set(t.contractName,(totals.get(t.contractName)||0)+t.amount);return Array.from(totals,([name,amount])=>({name,amount})).sort((a,b)=>b.amount-a.amount);};
    const soliByContract=group(s.soliSales),rigeonByContract=group(s.rigeonSales);
    const revenue=paid+works+soli+rigeon,consumption=cardSpend+cashSpend,net=revenue-consumption;
    return {life,remaining:s.budget-life,due,net,pgNet,paid,pgTotals,pending:pgNet-paid,cashAfter:s.assets.cash-due,tx,works,worksByContract,soli,rigeon,soliByContract,rigeonByContract,cardSpend,cashSpend,excludedTransfers,revenue,consumption};
  }
  function validate(s){
    const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12;
    if(!s||![1,2,3,4].includes(s.version)||s.month!=='2026-12'||s.budget!==2000000)throw Error('이 시안의 2026년 12월 · 생활비 200만 원 형식이 아닙니다.');
    if(s.version===1)s={...s,version:2,worksSales:[],cashTransfers:[]};
    if(!Array.isArray(s.transactions)||s.transactions.length>10000)throw Error('거래 형식을 확인해주세요.');
    const seen=new Set();
    for(const t of s.transactions){
      if(!t||typeof t.id!=='string'||seen.has(t.id)||!cards.some(c=>c.id===t.card)||typeof t.merchant!=='string'||t.merchant.length>120||typeof t.source!=='string'||t.source.length>30||!validDate(t.date)||!Number.isSafeInteger(t.amount)||Math.abs(t.amount)>1e10)throw Error('거래 데이터에 잘못된 값이 있습니다.');
      if(t.category!==undefined&&!expenseCategories.includes(normalizeCategory(t.category)))throw Error('카드 지출 분류를 확인해주세요.');
      seen.add(t.id);
    }
    for(const c of cards)if(!s.bills||!s.bills[c.id]||!money(s.bills[c.id].amount)||typeof s.bills[c.id].confirmed!=='boolean')throw Error('카드대금 형식을 확인해주세요.');
    for(const k of ['cash','savings','investments','cardDebt','loan'])if(!s.assets||!money(s.assets[k]))throw Error('자산 형식을 확인해주세요.');
    if(!Array.isArray(s.pg)||s.pg.length!==3)throw Error('PG 데이터 형식을 확인해주세요.');
    for(const p of s.pg)if(typeof p.name!=='string'||p.name.length>40||!['gross','refund','fee','paid'].every(k=>money(p[k]))||p.gross-p.refund-p.fee<p.paid)throw Error('PG 금액을 확인해주세요.');
    const text=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
    const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
    if(s.version===2)s={...s,version:3,pgDeposits:s.pg.filter(p=>p.paid>0).map((p,i)=>({id:'pg-migrated-'+i,pg:p.name,date:null,amount:p.paid,source:'이전 합계'}))};
    if(s.version===3)s={...s,version:4,soliSales:[],rigeonSales:[]};
    if(!Array.isArray(s.pgDeposits)||s.pgDeposits.length>10000)throw Error('PG 입금 내역 형식을 확인해주세요.');
    const depositIds=new Set();
    for(const t of s.pgDeposits){
      if(!t||!text(t.id,120)||depositIds.has(t.id)||!pgNames.includes(t.pg)||!money(t.amount)||t.amount===0||!['예시','수동','이전 합계'].includes(t.source)||!(date(t.date)||(t.date===null&&t.source==='이전 합계')))throw Error('PG 입금일·입금액·PG사를 확인해주세요.');
      depositIds.add(t.id);
    }
    for(const name of ['worksSales','soliSales','rigeonSales','cashTransfers']){
      if(!Array.isArray(s[name])||s[name].length>10000)throw Error('직접 입력 내역 형식을 확인해주세요.');
      const ids=new Set();
      for(const t of s[name]){
        if(!t||!text(t.id,120)||ids.has(t.id)||!date(t.date)||!money(t.amount)||t.amount===0)throw Error('날짜·금액·내역 ID를 확인해주세요.');
        ids.add(t.id);
        if(name!=='cashTransfers'){
          if(name!=='worksSales'&&t.contractType!=='직접입력')throw Error('계약명을 직접 입력해주세요.');
          if(!text(t.company,120)||typeof t.businessNumber!=='string'||(t.businessNumber&&!/^\d{3}-?\d{2}-?\d{5}$/.test(t.businessNumber))||typeof t.email!=='string'||t.email.length>254||(t.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t.email))||typeof t.phone!=='string'||t.phone.length>40||!contractTypes.includes(t.contractType)||!text(t.contractName,120)||(t.contractType!=='직접입력'&&t.contractName!==t.contractType))throw Error('고객사·계약 정보를 확인해주세요.');
        }else if(!text(t.merchant,120)||!text(t.payer,120)||!cashCategories.includes(t.category)||(t.bank!==undefined&&!['','신한은행','카카오뱅크'].includes(t.bank)))throw Error('현금 이체 사용처·입금 주체·분류를 확인해주세요.');
      }
    }
    if(s.debts===undefined)s={...s,debts:[]};
    if(!Array.isArray(s.debts)||s.debts.length>10000)throw Error('부채 내역 형식을 확인해주세요.');
    const debtIds=new Set();
    for(const d of s.debts){
      if(!d||!text(d.id,120)||debtIds.has(d.id)||!['installment','loan'].includes(d.type)||!['솔이','리건'].includes(d.owner)||!text(d.name,120)||!text(d.lender,120)||!money(d.original)||d.original===0||!money(d.balance)||d.balance>d.original||!money(d.monthly)||!date(d.nextDate))throw Error('부채의 이름·금액·납부일을 확인해주세요.');
      if(d.type==='installment'&&(!cards.some(c=>c.id===d.lender)||!Number.isInteger(d.months)||d.months<1||d.months>120||!Number.isInteger(d.remainingMonths)||d.remainingMonths<0||d.remainingMonths>d.months))throw Error('할부 카드와 회차를 확인해주세요.');
      if(d.type==='loan'&&(d.months!==undefined||d.remainingMonths!==undefined)&&(!Number.isInteger(d.months)||d.months<1||d.months>600||!Number.isInteger(d.remainingMonths)||d.remainingMonths<0||d.remainingMonths>d.months))throw Error('대출 상환 회차를 확인해주세요.');
      debtIds.add(d.id);
    }
    return s;
  }
  const api={loanTotals,installmentTotals,cards,seed,metrics,validate,contractTypes,cashCategories,excludedCash,pgNames,koreaDate,assetReport,expenseCategories,normalizeCategory,expenseCategory,expenseBreakdown,cashBankTotals,cashOwner};root.MoneyModel=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
