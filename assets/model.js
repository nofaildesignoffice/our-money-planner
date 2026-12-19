(function(root){
  'use strict';
  const cards=[
    {id:'lotte',name:'롯데',purpose:'내 사업비',day:1,color:'#333333'},
    {id:'woori',name:'우리',purpose:'비상 지출',day:3,color:'#666666'},
    {id:'kb',name:'국민',purpose:'생활비',day:12,color:'#888888'},
    {id:'samsung',name:'삼성',purpose:'여자친구 사업비',day:13,color:'#555555'},
    {id:'hyundai',name:'현대',purpose:'생활비',day:15,color:'#222222'}
  ];
  function seed(){return {version:1,month:'2026-12',budget:2000000,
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
  function metrics(s){
    const tx=s.transactions.filter(t=>t.date.startsWith(s.month));
    const life=sum(tx.filter(t=>['kb','hyundai'].includes(t.card)).map(t=>t.amount));
    const due=sum(cards.map(c=>s.bills[c.id].amount));
    const net=s.assets.cash+s.assets.savings+s.assets.investments-s.assets.cardDebt-s.assets.loan;
    const pgNet=sum(s.pg.map(p=>p.gross-p.refund-p.fee));
    const paid=sum(s.pg.map(p=>p.paid));
    return {life,remaining:s.budget-life,due,net,pgNet,paid,pending:pgNet-paid,cashAfter:s.assets.cash-due,tx};
  }
  function validate(s){
    const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12;
    if(!s||s.version!==1||s.month!=='2026-12'||s.budget!==2000000)throw Error('이 시안의 2026년 12월 · 생활비 200만 원 형식이 아닙니다.');
    if(!Array.isArray(s.transactions)||s.transactions.length>10000)throw Error('거래 형식을 확인해주세요.');
    const seen=new Set();
    for(const t of s.transactions){
      if(!t||typeof t.id!=='string'||seen.has(t.id)||!cards.some(c=>c.id===t.card)||typeof t.merchant!=='string'||t.merchant.length>120||typeof t.source!=='string'||t.source.length>30||!/^2026-12-(0[1-9]|[12][0-9]|3[01])$/.test(t.date)||!Number.isSafeInteger(t.amount)||Math.abs(t.amount)>1e10)throw Error('거래 데이터에 잘못된 값이 있습니다.');
      seen.add(t.id);
    }
    for(const c of cards)if(!s.bills||!s.bills[c.id]||!money(s.bills[c.id].amount)||typeof s.bills[c.id].confirmed!=='boolean')throw Error('카드대금 형식을 확인해주세요.');
    for(const k of ['cash','savings','investments','cardDebt','loan'])if(!s.assets||!money(s.assets[k]))throw Error('자산 형식을 확인해주세요.');
    if(!Array.isArray(s.pg)||s.pg.length!==3)throw Error('PG 데이터 형식을 확인해주세요.');
    for(const p of s.pg)if(typeof p.name!=='string'||p.name.length>40||!['gross','refund','fee','paid'].every(k=>money(p[k]))||p.gross-p.refund-p.fee<p.paid)throw Error('PG 금액을 확인해주세요.');
    return s;
  }
  const api={cards,seed,metrics,validate};root.MoneyModel=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
