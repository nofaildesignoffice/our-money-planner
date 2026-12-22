'use strict';
const {cards,seed,metrics,validate,contractTypes,cashCategories,excludedCash,pgNames,koreaDate,assetReport,expenseCategories,normalizeCategory,expenseCategory,expenseBreakdown,cashBankTotals,cashOwner}=MoneyModel;
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const fmt=n=>(n===0?0:n).toLocaleString('ko-KR'), won=n=>fmt(n)+'원';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='our-money-prototype-v1';let state=seed(),storageAvailable=true,toastTimer,activeTab='overview',cachedMetrics;
const tabInfo={overview:['홈','소득, 지출, 자산의 흐름을 한눈에 확인하세요.'],revenue:['소득','코멜·코멜웍스·솔이·리건이의 입금액을 관리하세요.'],consumption:['지출','카드대금, 카드 사용내역, 현금 이체를 함께 관리하세요.'],assets:['자산','한국 시간 기준 조회 기간의 소득·지출·자산을 확인하세요.'],liabilities:['부채','카드 할부와 대출의 남은 원금·납부 예정액을 관리하세요.'],data:['데이터 관리','문자 수집, 분류, 문서 업로드와 반영 내역을 관리하세요.'],settings:['설정','연결 상태를 확인하고 기록을 보관하세요.']};
try{const raw=localStorage.getItem(KEY);if(raw)state=validate(JSON.parse(raw));}catch(e){storageAvailable=false;}
let periodMode='currentMonth',periodRange=PeriodModel.bounds('currentMonth'),viewState=state,periodResult,renderRange=periodRange;
const periodSelections={shared:null,assets:{mode:'current',range:PeriodModel.currentBounds(state),inputMode:'current',month:koreaDate().slice(0,7),from:koreaDate(),to:koreaDate()}};
function switchPeriodContext(nextTab){
  const previous=activeTab==='assets'?'assets':'shared',next=nextTab==='assets'?'assets':'shared';
  if(previous===next)return;
  periodSelections[previous]={mode:periodMode,range:periodRange,inputMode:$('#periodMode').value,month:$('#periodMonthInput').value,from:$('#periodFrom').value,to:$('#periodTo').value};
  const saved=periodSelections[next];
  $('#periodMode').innerHTML=(next==='assets'?'<option value="current">현재</option>':'<option value="currentMonth">이번 달 · 자동</option><option value="year">올해 · 자동</option>')+'<option value="month">월별</option><option value="range">기간 직접 선택</option>';
  periodMode=saved.mode;periodRange=saved.range;$('#periodMode').value=saved.inputMode;
  $('#periodMonthInput').value=saved.month;$('#periodFrom').value=saved.from;$('#periodTo').value=saved.to;
  $('#periodMode').dispatchEvent(new Event('change'));$('#periodMonthInput').dispatchEvent(new Event('change'));
}
const inRange=t=>t.date&&t.date>=renderRange.from&&t.date<=renderRange.to;
function updatePeriodInputs(){const mode=$('#periodMode').value;$('#periodMonthLabel').hidden=mode!=='month';$('#periodFromLabel').hidden=$('#periodToLabel').hidden=mode!=='range';}
$('#periodMonthInput').value=koreaDate().slice(0,7);$('#periodFrom').value=periodRange.from;$('#periodTo').value=periodRange.to;
$('#periodMode').addEventListener('change',updatePeriodInputs);
$('#periodFilter').addEventListener('submit',e=>{e.preventDefault();try{const next=$('#periodMode').value==='current'?PeriodModel.currentBounds(state):PeriodModel.bounds($('#periodMode').value,$('#periodMonthInput').value,$('#periodFrom').value,$('#periodTo').value);periodMode=$('#periodMode').value;periodRange=next;render();}catch(err){toast(err.message);}});
function billVisible(c){return inRange({date:'2027-01-'+String(c.day).padStart(2,'0')});}
function toast(t){$('#toast').textContent=t;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,4200);}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));storageAvailable=true;}catch(e){storageAvailable=false;}render();}
function setText(s,t){$(s).textContent=t;}
function kpi(s,v){$(s).innerHTML=fmt(v)+'<small>원</small>';}
if('scrollRestoration' in history)history.scrollRestoration='manual';
function showTab(id,updateURL=true){const sections={bills:'consumption',expenses:'consumption',cash:'consumption',history:'consumption',works:'revenue',comel:'revenue',soli:'revenue',rigeon:'revenue'};const section=sections[id]?id:null;id=sections[id]||({cards:'consumption',business:'revenue',connection:'settings'}[id])||id;if(!tabInfo[id])id='overview';switchPeriodContext(id);activeTab=id;if(id==='consumption')$('#expenseReport').insertBefore($('#periodFilter'),$('#consumptionSummary'));else if(id==='assets')$('#assetReport').insertBefore($('#periodFilter'),$('#assetSummary'));else $('#sharedPeriodSlot').append($('#periodFilter'));$('#periodFilter').hidden=['overview','liabilities','data','settings'].includes(id);if(section==='expenses'||section==='cash'||section==='bills')showHistory(section==='bills'?'expenses':section);if(['comel','works','soli','rigeon'].includes(section))showIncome(section);$$('.panel').forEach(p=>p.hidden=p.id!==id);$$('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===id);if(b.dataset.tab===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});setText('#pageTitle',tabInfo[id][0]);setText('#pageDescription',tabInfo[id][1]);document.title=tabInfo[id][0]+' · 우리의 돈관리';if(updateURL)history.pushState(null,'','#'+id);render();window.scrollTo({top:0,left:0,behavior:'instant'});}
function showHistory(id){$$('[data-history]').forEach(b=>{const selected=b.dataset.history===id;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;document.getElementById(b.dataset.history).hidden=!selected;});}
$$('[data-history]').forEach(b=>{b.addEventListener('click',()=>showHistory(b.dataset.history));b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=$$('[data-history]'),index=e.key==='Home'?0:e.key==='End'?tabs.length-1:(tabs.indexOf(b)+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;showHistory(tabs[index].dataset.history);tabs[index].focus();});});
function showIncome(id){$$('[data-income]').forEach(b=>{const selected=b.dataset.income===id;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;document.getElementById(b.dataset.income).hidden=!selected;});}
$$('[data-income]').forEach(b=>{b.addEventListener('click',()=>showIncome(b.dataset.income));b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=$$('[data-income]'),i=e.key==='Home'?0:e.key==='End'?tabs.length-1:(tabs.indexOf(b)+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;showIncome(tabs[i].dataset.income);tabs[i].focus();});});
function cardLabel(c){return `<span class="card-label" style="--card-color:${c.color}">${c.name}</span>`;}
function row(t,source=false){const c=cards.find(c=>c.id===t.card);return `<tr><td>${esc(t.date.slice(5).replace('-','.'))}</td><td class="table-title">${esc(t.merchant)}</td><td>${cardLabel(c)}</td><td>${esc(expenseCategory(t))}</td>${source?`<td><span class="pill gray">${esc(t.source)}</span></td>`:''}<td class="${t.amount<0?'accent':''}">${won(t.amount)}</td></tr>`;}
function renderExpenses(){const m=cachedMetrics||PeriodModel.report(state,periodRange).metrics,q=$('#search').value.trim().toLowerCase(),filters=Array.from($('#cardFilter').selectedOptions).map(o=>o.value).filter(v=>v!=='all');const list=m.tx.filter(t=>(!filters.length||filters.includes(t.card))&&t.merchant.toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date));$('#expenseRows').innerHTML=list.length?list.map(t=>row(t,true)).join(''):'<tr><td colspan="6" class="empty">검색 조건에 맞는 거래가 없습니다.</td></tr>';setText('#expenseCount',list.length+'건');$('#clearExpenseFilters').hidden=!filters.length&&!q;const tags=$('#cardFilterTags');tags.hidden=!filters.length;tags.innerHTML=cards.filter(c=>filters.includes(c.id)).map(c=>`<span class="filter-tag">${c.name}카드<button type="button" data-remove-card="${c.id}" aria-label="${c.name}카드 필터 해제">×</button></span>`).join('');setText('#expenseTotal','현재 표시한 거래 합계 '+won(list.reduce((n,t)=>n+t.amount,0))+' · 취소는 음수로 반영');}
function renderBudget(root,prefix,data,m){
const budgetNode=id=>root.querySelector('#'+(prefix?prefix+id[0].toUpperCase()+id.slice(1):id));
const setBudgetText=(id,text)=>budgetNode(id).textContent=text;
setBudgetText('lifeKpi',won(m.life));
const month=koreaDate().slice(0,4)+'년 '+Number(koreaDate().slice(5,7))+'월';
setBudgetText('budgetPeriodLabel',month+' · 월 생활비 예산 200만원');
setBudgetText('budgetRemain',won(m.remaining));const percent=Math.max(0,m.life/state.budget*100);setBudgetText('budgetPercent',percent.toFixed(1)+'%');budgetNode('budgetMeter').style.width=Math.min(100,percent)+'%';root.querySelector('.budget-track').setAttribute('aria-valuenow',Math.min(100,percent).toFixed(1));root.querySelector('.budget-track').setAttribute('aria-valuetext',percent.toFixed(1)+'% 사용');setBudgetText('budgetStatus',m.remaining<0?'예산을 초과했어요':percent>=80?'남은 예산 확인하기':'예산 안에서 사용 중');budgetNode('budgetStatus').classList.toggle('amber',percent>=80);budgetNode('budgetLegend').innerHTML=['kb','hyundai','lotte','woori','samsung'].map(id=>cards.find(c=>c.id===id)).map(c=>{const id=c.id;return `<div class="legend-row"><span><i class="dot" style="background:${c.color}"></i>${c.name}카드</span><strong>${won(m.tx.filter(t=>t.card===id&&(expenseCategory(t)==='생활비')).reduce((n,t)=>n+t.amount,0))}</strong></div>`;}).join('');
budgetNode('budgetLegend').insertAdjacentHTML('beforeend',`<div class="legend-row"><span>생활비 현금 이체</span><strong>${won(data.cashTransfers.filter(t=>t.category==='생활비').reduce((n,t)=>n+t.amount,0))}</strong></div>`);
}
function renderOverview(m){
const currentRange=PeriodModel.currentBounds(state);renderAssetGoal(PeriodModel.currentAssets(state),'home');setText('#homeCurrentAssetDate',currentRange.to+' 기준');$('#homeCashAssetValue').innerHTML=fmt(PeriodModel.report(state,currentRange).metrics.net)+'<small>원</small>';$('#homeDebtValue').innerHTML=fmt(PeriodModel.debtTotal(state))+'<small>원</small>';
$('#homeIncomeCards').innerHTML=summaryCards([['이번 달 소득액',m.revenue],['코멜 입금',m.paid],['코멜웍스 입금',m.works],['솔이 입금',m.soli],['리건 입금',m.rigeon]]);
renderBudget($('#budgetCard'),'',viewState,m);
$('#homeSpendingCards').innerHTML=summaryCards([['카드 지출',m.cardSpend],['현금 지출',m.cashSpend]]);
renderBills('#homeBillTotal','#homeBillCards');
$('#recentRows').innerHTML=[...m.tx].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5).map(t=>row(t)).join('')||'<tr><td colspan="5" class="empty">이번 달 카드 사용내역이 없습니다.</td></tr>';
}
function renderBills(totalSelector='#pinnedBillTotal',cardsSelector='#pinnedBillCards'){
const total=won(cards.reduce((sum,c)=>sum+state.bills[c.id].amount,0));setText(totalSelector,total);
$(cardsSelector).innerHTML=[...cards].sort((a,b)=>a.day-b.day).map(c=>`<article class="card bill-card" style="--card-color:${c.color}"><div class="bill-purpose"><span>${esc(c.purpose)}</span></div><div class="bill-top"><h3>${c.name}카드</h3><span class="pill gray">${state.bills[c.id].confirmed?'확인 완료':'예정'}</span></div><p class="small muted bill-date">1월 ${c.day}일 결제</p><div class="value">${fmt(state.bills[c.id].amount)}<small>원</small></div></article>`).join('');
}
function renderCardUsage(){
const totals=cards.map(c=>({card:c,amount:viewState.transactions.filter(t=>t.card===c.id).reduce((sum,t)=>sum+t.amount,0)}));
setText('#cardUsagePeriod',periodRange.from+' ~ '+periodRange.to);setText('#billTotal',won(totals.reduce((sum,t)=>sum+t.amount,0)));
$('#billCards').innerHTML=totals.map(({card:c,amount})=>`<article class="card bill-card" style="--card-color:${c.color}"><div class="bill-purpose"><span>${esc(c.purpose)}</span></div><div class="bill-top"><h3>${c.name}카드</h3></div><div class="value">${fmt(amount)}<small>원</small></div></article>`).join('');
}
function renderBusiness(m){
const unknown=state.pgDeposits.filter(t=>!t.date);$('#pgUndated').innerHTML=unknown.length?'<details class="asset-detail"><summary>입금일 확인 필요 '+unknown.length+'건 · 기간 합계 제외</summary>'+unknown.map(t=>`<div class="ops-item">${esc(t.pg)} · ${won(t.amount)} · ${actions('pg',t.id)}</div>`).join('')+'</details>':'';

setText('#pgTotal',won(m.paid));$('#pgRows').innerHTML=viewState.pgDeposits.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(t=>`<tr><td>${esc(t.date||'입금일 미확인')}</td><td>${esc(t.pg)}</td><td class="amount-cell">${won(t.amount)}</td><td><span class="pill gray">${esc(t.source)}</span></td><td>${actions('pg',t.id)}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">입금 내역이 없습니다. PG 입금액을 기록해주세요.</td></tr>';

const maxPg=Math.max(1,...m.pgTotals.map(p=>p.amount));$('#pgBars').innerHTML=m.pgTotals.map(p=>`<div class="pg-line"><span>${esc(p.name)}</span><div class="bar-track"><div class="bar-fill" style="width:${p.amount/maxPg*100}%"></div></div><strong>${won(p.amount)}</strong></div>`).join('');
const businessValues=[['총 소득액',m.revenue],['코멜 입금액',m.paid],['코멜웍스 입금액',m.works],['솔이 입금액',m.soli],['리건이 입금액',m.rigeon]];$('#businessKpis').innerHTML=businessValues.map(([label,value],index)=>`<article class="card kpi"><div class="label">${label}</div><div class="value">${fmt(value)}<small>원</small></div><div class="foot">${index===0?periodRange.from+' ~ '+periodRange.to:'선택 기간 · 입금 기준'}</div></article>`).join('');
}
function summaryCards(values){return values.map(([l,v])=>`<article class="card kpi"><div class="label">${esc(l)}</div><div class="value">${fmt(v)}<small>원</small></div></article>`).join('');}
const ASSET_GOAL=100000000;
function renderAssetGoal(amount,prefix=''){
  const goalSelector=id=>'#'+(prefix?prefix+id[0].toUpperCase()+id.slice(1):id);
  const percent=amount/ASSET_GOAL*100,progress=Math.max(0,Math.min(100,percent));
  kpi(goalSelector('currentAssetValue'),amount);kpi(goalSelector('assetGoalValue'),ASSET_GOAL);
  setText(goalSelector('assetGoalPercent'),percent.toFixed(1)+'%');
  $(goalSelector('assetGoalMeter')).style.width=progress+'%';
  $(goalSelector('assetGoalTrack')).setAttribute('aria-valuenow',String(progress));
  $(goalSelector('assetGoalTrack')).setAttribute('aria-valuetext',percent.toFixed(1)+'% 달성');
}
function renderAssetLedger(){
  const daily=periodMode==='range',current=periodMode==='current';
  const headings=[daily?'날짜':current?'구분':'월',current?'누적 소득':'소득 · 입금액',current?'누적 지출':'지출',daily?'일 자산':current?'누적 자산':'월 자산',...(daily?['기간 누적 자산']:[])];
  $('#assetLedgerHead').innerHTML='<tr>'+headings.map(label=>'<th>'+label+'</th>').join('')+'</tr>';
  setText('#assetLedgerDescription',current?'누적 소득 − 누적 지출 − 현재 남은 부채를 반영합니다.':daily?'선택한 기간을 연·월·일별로 표시합니다.':'선택한 월의 합계입니다.');
  $('#assetMonthRows').innerHTML=PeriodModel.assetRows(state,periodRange,periodMode).map(row=>'<tr><td>'+esc(row.label)+'</td>'+[row.revenue,row.consumption,row.net,...(daily?[row.cumulative]:[])].map(value=>'<td class="amount-cell">'+won(value)+'</td>').join('')+'</tr>').join('');
}
function bindDebtHelp(){const button=$('#debtHelpButton'),tip=$('#debtHelpText'),wrap=button.parentElement;
const show=()=>{tip.hidden=false;},hide=()=>{if(button.getAttribute('aria-expanded')!=='true')tip.hidden=true;};
wrap.addEventListener('mouseenter',show);wrap.addEventListener('mouseleave',hide);button.addEventListener('focus',show);button.addEventListener('blur',hide);
button.addEventListener('click',()=>{const open=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(open));tip.hidden=!open;});}
function closeDebtHelp(){const button=$('#debtHelpButton');if(button){button.setAttribute('aria-expanded','false');$('#debtHelpText').hidden=true;}}
document.addEventListener('click',e=>{if(!e.target.closest('.debt-help'))closeDebtHelp();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDebtHelp();});
function renderAssets(){const currentRange=PeriodModel.currentBounds(state),currentMetrics=PeriodModel.report(state,currentRange).metrics;renderAssetGoal(PeriodModel.currentAssets(state));setText('#currentAssetDate',currentRange.to+' 기준');const m=periodResult.metrics,debt=PeriodModel.debtTotal(state),assetNet=m.net-(periodMode==='current'?debt:0);setText('#assetYearTitle','기간별 자산');$('#assetSummary').innerHTML=summaryCards([['조회기간 자산 합계액',assetNet],['조회 기간 총 소득액',m.revenue],['조회 기간 총 지출액',m.consumption],['현금자산',currentMetrics.net],['총 부채액',debt]]);$('#assetSummary>.card:first-child').insertAdjacentHTML('beforeend','<div class=foot>'+periodRange.from+' ~ '+periodRange.to+'</div>');$('#assetSummary>.card:last-child .label').insertAdjacentHTML('beforeend','<span class="debt-help"><button type="button" id="debtHelpButton" class="info-button" aria-label="총 부채액 설명" aria-describedby="debtHelpText" aria-expanded="false">!</button><span id="debtHelpText" class="info-tooltip" role="tooltip" hidden>현재 남은 카드 할부 + 대출 원금</span></span>');bindDebtHelp();renderAssetLedger();$('#assetList').innerHTML=[['코멜 입금액',m.paid],['코멜웍스 입금액',m.works],['솔이 입금액',m.soli],['리건이 입금액',m.rigeon],['카드 지출',-m.cardSpend],['현금 지출',-m.cashSpend],...(periodMode==='current'?[['남은 부채',-debt]]:[])].map(([l,n])=>`<div><span>${l}</span><strong>${won(n)}</strong></div>`).join('')+`<div class="total"><span>기간 자산</span><span>${won(assetNet)}</span></div>`;}
function refreshAssetClock(){if(activeTab==='overview'||activeTab==='assets'||activeTab==='consumption'||periodMode==='year'||periodMode==='current'||periodMode==='currentMonth')render();}
function scheduleAssetMidnight(){const now=new Date(),next=Date.parse(koreaDate(now)+'T00:00:00+09:00')+86400000;setTimeout(()=>{refreshAssetClock();scheduleAssetMidnight();},Math.max(100,next-now.getTime()+50));}
window.addEventListener('focus',refreshAssetClock);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAssetClock();});scheduleAssetMidnight();

function actions(kind,id){return `<div class="row-actions"><button class="small" data-edit-${kind}="${esc(id)}">수정</button><button class="quiet small" data-delete-${kind}="${esc(id)}">삭제</button></div>`;}
function renderWorks(m){const max=Math.max(1,...m.worksByContract.map(t=>t.amount));$('#worksBars').innerHTML=m.worksByContract.map(t=>`<div class="pg-line works-bar"><span>${esc(t.name)}</span><div class="bar-track" aria-hidden="true"><div class="bar-fill" style="width:${t.amount/max*100}%"></div></div><strong>${won(t.amount)}</strong></div>`).join('');setText('#worksTotal',won(m.works));$('#worksRows').innerHTML=viewState.worksSales.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(t=>`<tr><td>${esc(t.date)}</td><td>${esc(t.company)}</td><td>${esc(t.businessNumber||'—')}</td><td>${esc(t.email||'—')}</td><td>${esc(t.phone||'—')}</td><td>${esc(t.contractName)}</td><td class="amount-cell">${won(t.amount)}</td><td>${actions('works',t.id)}</td></tr>`).join('')||'<tr><td colspan="8" class="empty">코멜웍스 입금 내역이 없습니다. 계약 소득을 입력해주세요.</td></tr>';}
function renderPerson(m,owner){const max=Math.max(1,...m[owner+'ByContract'].map(t=>t.amount));$('#'+owner+'Bars').innerHTML=m[owner+'ByContract'].map(t=>`<div class="pg-line works-bar"><span>${esc(t.name)}</span><div class="bar-track" aria-hidden="true"><div class="bar-fill" style="width:${t.amount/max*100}%"></div></div><strong>${won(t.amount)}</strong></div>`).join('')||'<p class="muted small">입금 기록을 추가하면 계약명별 그래프가 표시됩니다.</p>';setText('#'+owner+'Total',won(m[owner]));$('#'+owner+'Rows').innerHTML=viewState[owner+'Sales'].slice().sort((a,b)=>b.date.localeCompare(a.date)).map(t=>`<tr><td>${esc(t.date)}</td><td>${esc(t.company)}</td><td>${esc(t.businessNumber||'—')}</td><td>${esc(t.email||'—')}</td><td>${esc(t.phone||'—')}</td><td>${esc(t.contractName)}</td><td class="amount-cell">${won(t.amount)}</td><td>${actions(owner,t.id)}</td></tr>`).join('')||'<tr><td colspan="8" class="empty">입금 내역이 없습니다. 계약 소득을 입력해주세요.</td></tr>';}
function renderExpenseSummary(m){
const entries=Object.entries(expenseBreakdown(viewState)),colors=['#222222','#666666','#999999','#cccccc'],total=entries.reduce((sum,[,value])=>sum+value,0),negative=entries.some(([,value])=>value<0),available=total>0&&!negative,circumference=2*Math.PI*44;let offset=0;
const segments=available?entries.map(([name,value],i)=>{const length=value/total*circumference,segment=value>0?`<circle cx="60" cy="60" r="44" fill="none" stroke="${colors[i]}" stroke-width="16" stroke-dasharray="${length} ${circumference-length}" stroke-dashoffset="${-offset}" transform="rotate(-90 60 60)"><title>${esc(name)} ${won(value)} · ${(value/total*100).toFixed(1)}%</title></circle>`:'';offset+=length;return segment;}).join(''):'';
const description=available?entries.map(([name,value])=>name+' '+(value/total*100).toFixed(1)+'%').join(', '):negative?'취소 초과 분류가 있어 비율을 표시하지 않습니다.':'지출 내역이 없습니다.';
const chart=`<div class="expense-donut"><svg viewBox="0 0 120 120" role="img" aria-label="${esc('지출 분류 비율. '+description)}"><circle cx="60" cy="60" r="44" fill="none" stroke="#eeeeee" stroke-width="16"/>${segments}<text x="60" y="58" text-anchor="middle" class="donut-label">지출 비율</text><text x="60" y="74" text-anchor="middle" class="donut-caption">${available?'4개 분류':negative?'표시 불가':'내역 없음'}</text></svg></div>`;
$('#consumptionSummary').innerHTML=`<article class="card kpi expense-total-card"><div class="expense-total-content"><div class="label">총 지출액</div><div class="value">${fmt(m.consumption)}<small>원</small></div><div class="foot">${periodRange.from} ~ ${periodRange.to}</div>${negative?'<p class="expense-chart-note">취소 금액이 지출보다 큰 분류가 있어 비율을 표시하지 않습니다.</p>':''}</div>${chart}</article>`+entries.map(([name,value],i)=>`<article class="card kpi"><div class="label"><i class="expense-category-dot" style="background:${colors[i]}" aria-hidden="true"></i>${esc(name)}</div><div class="value">${fmt(value)}<small>원</small></div><div class="foot">${available?(value/total*100).toFixed(1)+'%':'—'}</div></article>`).join('');
}
function renderCash(m){
const bankTotals=cashBankTotals(viewState);setText('#cashOverviewPeriod',periodRange.from+' ~ '+periodRange.to);setText('#cashOverviewTotal',won(m.cashSpend));$('#cashBankCards').innerHTML=bankTotals.map((t,i)=>`<article class="card bill-card"><div class="bill-top"><h3>${i===0?'솔이':'리건'} 현금 사용내역</h3></div><p class="small muted bill-date">${t.bank} · ${t.count}건</p><div class="value">${fmt(t.amount)}<small>원</small></div></article>`).join('');const unknown=viewState.cashTransfers.filter(t=>!excludedCash(t)&&!t.bank);$('#cashBankUnknown').hidden=!unknown.length;setText('#cashBankUnknown','은행 미지정 '+unknown.length+'건 · '+won(unknown.reduce((n,t)=>n+t.amount,0)));
renderExpenseSummary(m);renderCashRows();}
function renderCashRows(){
const q=$('#cashSearch').value.trim().toLowerCase(),payer=$('#cashPayerFilter').value,categories=Array.from($('#cashCategoryFilter').selectedOptions).map(o=>o.value).filter(v=>v!=='all');
const list=viewState.cashTransfers.filter(t=>!excludedCash(t)&&(!payer||cashOwner(t)===payer)&&(!categories.length||categories.includes(expenseCategory(t)))&&t.merchant.toLowerCase().includes(q)).slice().sort((a,b)=>b.date.localeCompare(a.date));
$('#cashRows').innerHTML=list.map(t=>`<tr><td>${esc(t.date)}</td><td>${esc(t.merchant)}</td><td>${esc(t.payer)}</td><td>${esc(t.bank||'미지정')}</td><td>${esc(expenseCategory(t))}</td><td class="amount-cell">${won(t.amount)}</td><td>${actions('cash',t.id)}</td></tr>`).join('')||'<tr><td colspan="7" class="empty">'+(q||payer||categories.length?'검색 조건에 맞는 현금 사용 내역이 없습니다.':'조회 기간의 현금 사용 내역이 없습니다.')+'</td></tr>';
setText('#cashCount',list.length+'건');const tags=$('#cashFilterTags');tags.hidden=!categories.length;tags.innerHTML=categories.map(category=>`<span class="filter-tag">${esc(category)}<button type="button" data-remove-category="${esc(category)}" aria-label="${esc(category)} 필터 해제">×</button></span>`).join('');setText('#cashTotal','현재 표시한 거래 합계 '+won(list.reduce((n,t)=>n+t.amount,0)));$('#clearCashFilters').hidden=!q&&!payer&&!categories.length;
}
$('#cashSearch').addEventListener('input',renderCashRows);
for(const id of ['#cashPayerFilter','#cashCategoryFilter'])$(id).addEventListener('change',renderCashRows);
$('#cashFilterTags').addEventListener('click',e=>{const b=e.target.closest('[data-remove-category]');if(!b)return;const select=$('#cashCategoryFilter');Array.from(select.options).forEach(o=>{if(o.value===b.dataset.removeCategory)o.selected=false;});select.dispatchEvent(new Event('change',{bubbles:true}));($('#cashFilterTags button')||select.nextElementSibling).focus();});
$('#clearCashFilters').addEventListener('click',()=>{$('#cashSearch').value='';for(const id of ['#cashPayerFilter','#cashCategoryFilter']){if($(id).multiple)Array.from($(id).options).forEach(o=>o.selected=false);else $(id).value='';$(id).dispatchEvent(new Event('change',{bubbles:true}));}});

function render(){if(periodMode==='current')periodRange=PeriodModel.currentBounds(state);if(['year','currentMonth'].includes(periodMode))periodRange=PeriodModel.bounds(periodMode);renderRange=activeTab==='overview'?PeriodModel.bounds('month',koreaDate().slice(0,7)):periodRange;periodResult=PeriodModel.report(state,renderRange);viewState=periodResult.data;cachedMetrics=periodResult.metrics;const m=cachedMetrics;m.due=cards.filter(billVisible).reduce((n,c)=>n+state.bills[c.id].amount,0);m.cashAfter=state.assets.cash-m.due;
if(activeTab==='overview'){renderOverview(m);const monthLabel=renderRange.from.slice(0,4)+'년 '+Number(renderRange.from.slice(5,7))+'월';setText('#pageDescription',monthLabel+' 소득과 지출, 예정 카드대금을 확인하세요.');}
else if(activeTab==='liabilities'){renderLiabilities();}
else if(activeTab==='consumption'){const budgetReport=PeriodModel.report(state,PeriodModel.bounds('currentMonth'));renderBudget($('#expenseBudgetCard'),'expense',budgetReport.data,budgetReport.metrics);renderBills();renderCardUsage();renderExpenses();renderCash(m);}
else if(activeTab==='revenue'){renderBusiness(m);renderWorks(m);renderPerson(m,'soli');renderPerson(m,'rigeon');}else if(activeTab==='assets')renderAssets();else if(activeTab==='data'&&typeof renderOps==='function')renderOps();if(!storageAvailable)toast('저장 불가 · 내보내기로 보관해주세요');}

cards.forEach(c=>{for(const target of ['#cardFilter']){const o=document.createElement('option');o.value=c.id;o.textContent=target==='#cardFilter'?c.name+'카드':c.name+' · '+c.purpose;$(target).append(o);}});
let liabilityType='installment';
function renderLiabilities(){
const all=state.debts||[],open=all.filter(d=>d.balance>0),sum=rows=>rows.reduce((n,d)=>n+d.balance,0);
$('#liabilitySummary').innerHTML=summaryCards([['총 남은 부채',sum(open)],['카드 할부 잔액',sum(open.filter(d=>d.type==='installment'))],['대출 잔액',sum(open.filter(d=>d.type==='loan'))],['월 납부 예정액',open.reduce((n,d)=>n+d.monthly,0)]]);
const installment=liabilityType==='installment';
$('#installmentOverview').hidden=!installment;
$('#loanOverview').hidden=installment;
const loans=MoneyModel.loanTotals(state),loanSelect=$('#loanLenderFilter');
const lenderNames=loans.map(t=>t.lender),previous=Array.from(loanSelect.selectedOptions).map(o=>o.value);
if(JSON.stringify(Array.from(loanSelect.options).slice(1).map(o=>o.value))!==JSON.stringify(lenderNames))loanSelect.innerHTML='<option value="all">전체 금융기관</option>'+lenderNames.map(name=>'<option value="'+esc(name)+'"'+(previous.includes(name)?' selected':'')+'>'+esc(name)+'</option>').join('');
const selectedLenders=Array.from(loanSelect.selectedOptions).map(o=>o.value).filter(v=>v!=='all'),loanSearch=$('#loanSearch').value.trim().toLowerCase();
$('#loanFilters').hidden=installment;$('#clearLoanFilters').hidden=!selectedLenders.length&&!loanSearch;
$('#loanFilterTags').hidden=!selectedLenders.length;$('#loanFilterTags').innerHTML=selectedLenders.map(name=>'<span class="filter-tag">'+esc(name)+'<button type="button" data-remove-loan-lender="'+esc(name)+'" aria-label="'+esc(name)+' 필터 해제">×</button></span>').join('');
$('#loanCards').innerHTML=loans.map(t=>'<article class="card installment-card"><span class="label">'+esc(t.lender)+'</span><strong class="value">'+fmt(t.balance)+'<small>원</small></strong><span class="small muted">진행 중 '+t.count+'건 · 월 '+won(t.monthly)+'</span></article>').join('')||'<article class="card installment-card"><span class="label">등록된 금융기관 없음</span><strong class="value">0<small>원</small></strong><span class="small muted">대출 0건 · 월 납부 예정액 0원</span></article>';

const selectedCards=Array.from($('#installmentCardFilter').selectedOptions).map(o=>o.value).filter(id=>id!=='all'),search=$('#installmentSearch').value.trim().toLowerCase();
$('#installmentFilters').hidden=!installment;$('#clearInstallmentFilters').hidden=!selectedCards.length&&!search;
$('#installmentFilterTags').hidden=!selectedCards.length;
$('#installmentFilterTags').innerHTML=cards.filter(c=>selectedCards.includes(c.id)).map(c=>'<span class="filter-tag">'+c.name+'카드<button type="button" data-remove-installment-card="'+c.id+'" aria-label="'+c.name+'카드 필터 해제">×</button></span>').join('');
$('#installmentCards').innerHTML=MoneyModel.installmentTotals(state).map(t=>{const c=cards.find(c=>c.id===t.card);return '<article class="card installment-card"><span class="label">'+c.name+'카드</span><strong class="value">'+fmt(t.balance)+'<small>원</small></strong><span class="small muted">진행 중 '+t.count+'건 · 월 '+won(t.monthly)+'</span></article>';}).join('');
setText('#liabilityDetailTitle',installment?'전체 카드 할부 상세':'전체 금융기관 대출 상세');
$('#liabilityHead').innerHTML='<tr>'+['내역명','명의자',installment?'카드사':'금융기관','남은 원금','월 납부 예정액','다음 납부일','남은 회차','상태'].map(x=>'<th>'+x+'</th>').join('')+'</tr>';
const rows=all.filter(d=>d.type===liabilityType&&(installment?((!selectedCards.length||selectedCards.includes(d.lender))&&d.name.toLowerCase().includes(search)):((!selectedLenders.length||selectedLenders.includes(d.lender))&&d.name.toLowerCase().includes(loanSearch)))).sort((a,b)=>a.nextDate.localeCompare(b.nextDate));
setText('#liabilityCount',rows.length+'건');
$('#liabilityRows').innerHTML=rows.map(d=>'<tr><td class="table-title">'+esc(d.name)+'</td><td>'+esc(d.owner)+'</td><td>'+esc(installment?cards.find(c=>c.id===d.lender).name+'카드':d.lender)+'</td><td>'+won(d.balance)+'</td><td>'+won(d.balance?d.monthly:0)+'</td><td>'+esc(d.balance?d.nextDate:'—')+'</td>'+('<td>'+(d.months!==undefined?d.remainingMonths+'회 남음 / 총 '+d.months+'회':'미입력')+'</td>')+'<td>'+ (d.balance?'상환 중':'상환 완료')+'</td></tr>').join('')||'<tr><td class="empty" colspan="'+8+'">'+((installment?(selectedCards.length||search):(selectedLenders.length||loanSearch))?'검색 조건에 맞는 내역이 없습니다.':'등록한 '+(installment?'카드 할부':'대출')+' 내역이 없습니다.')+'</td></tr>';
}
function showLiability(type){liabilityType=type;$$('[data-liability]').forEach(b=>{const selected=b.dataset.liability===type;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;});$('#liabilityPane').setAttribute('aria-labelledby',type==='loan'?'loanTab':'installmentTab');renderLiabilities();}
$('#installmentCardFilter').insertAdjacentHTML('beforeend',cards.map(c=>'<option value="'+c.id+'">'+c.name+'카드</option>').join(''));
$('#installmentSearch').addEventListener('input',renderLiabilities);
$('#installmentCardFilter').addEventListener('change',renderLiabilities);
$('#clearInstallmentFilters').addEventListener('click',()=>{$('#installmentSearch').value='';Array.from($('#installmentCardFilter').options).forEach(o=>o.selected=false);$('#installmentCardFilter').dispatchEvent(new Event('change',{bubbles:true}));});
$('#installmentFilterTags').addEventListener('click',e=>{const b=e.target.closest('[data-remove-installment-card]');if(!b)return;Array.from($('#installmentCardFilter').options).forEach(o=>{if(o.value===b.dataset.removeInstallmentCard)o.selected=false;});$('#installmentCardFilter').dispatchEvent(new Event('change',{bubbles:true}));($('#installmentFilterTags button')||$('#installmentCardFilter').nextElementSibling).focus();});
$('#loanSearch').addEventListener('input',renderLiabilities);
$('#loanLenderFilter').addEventListener('change',renderLiabilities);
$('#clearLoanFilters').addEventListener('click',()=>{$('#loanSearch').value='';Array.from($('#loanLenderFilter').options).forEach(o=>o.selected=false);$('#loanLenderFilter').dispatchEvent(new Event('change',{bubbles:true}));});
$('#loanFilterTags').addEventListener('click',e=>{const b=e.target.closest('[data-remove-loan-lender]');if(!b)return;Array.from($('#loanLenderFilter').options).forEach(o=>{if(o.value===b.dataset.removeLoanLender)o.selected=false;});$('#loanLenderFilter').dispatchEvent(new Event('change',{bubbles:true}));($('#loanFilterTags button')||$('#loanLenderFilter').nextElementSibling).focus();});

$$('[data-liability]').forEach(b=>{b.addEventListener('click',()=>showLiability(b.dataset.liability));b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const type=e.key==='Home'?'installment':e.key==='End'?'loan':liabilityType==='loan'?'installment':'loan';showLiability(type);$(type==='loan'?'#loanTab':'#installmentTab').focus();});});

$$('[data-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tab)));$$('[data-go]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.go)));$$('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));$('#search').addEventListener('input',renderExpenses);$('#cardFilter').addEventListener('change',renderExpenses);$('#cardFilterTags').addEventListener('click',e=>{const b=e.target.closest('[data-remove-card]');if(!b)return;const id=b.dataset.removeCard;Array.from($('#cardFilter').options).forEach(o=>{if(o.value===id)o.selected=false;});$('#cardFilter').dispatchEvent(new Event('change',{bubbles:true}));const next=$('#cardFilterTags button');(next||$('#cardFilter').nextElementSibling).focus();});$('#clearExpenseFilters').addEventListener('click',()=>{$('#search').value='';Array.from($('#cardFilter').options).forEach(o=>o.selected=false);$('#cardFilter').dispatchEvent(new Event('change',{bubbles:true}));});
$('#exportData').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='우리의돈관리_시안데이터.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);toast('시안 데이터를 내보냈습니다.');});
$('#importData').addEventListener('click',()=>$('#importFile').click());$('#importFile').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>3000000)throw Error('파일은 3MB 이하만 가능합니다.');const next=validate(JSON.parse(await file.text()));if(confirm('현재 시안 데이터를 파일 내용으로 교체할까요?')){state=next;save();toast('데이터를 가져왔습니다.');}}catch(err){toast('가져오기 실패: '+err.message);}e.target.value='';});
$('#resetDemo').addEventListener('click',()=>{if(confirm('이 브라우저에 입력한 시안 데이터를 지우고 예시로 되돌릴까요?')){state=seed();$('#search').value='';Array.from($('#cardFilter').options).forEach(o=>o.selected=false);save();toast('예시 데이터로 초기화했습니다.');}});

const uid=()=>globalThis.crypto?.randomUUID?.()||'manual-'+Date.now()+'-'+Math.random();
const today=()=>koreaDate();
for(const [selector,values] of [['#pgName',pgNames],['#contractType',contractTypes],['#cashCategory',expenseCategories],['#cashCategoryFilter',expenseCategories]])for(const value of values){const option=document.createElement('option');option.value=option.textContent=value;$(selector).append(option);}
function customContract(){const custom=$('#contractType').value==='직접입력',field=$('#worksForm').elements.customContract;$('#customContractLabel').hidden=!custom;field.disabled=!custom;field.required=custom;}
$('#contractType').addEventListener('change',customContract);
function openWorks(id){const f=$('#worksForm');f.reset();f.elements.id.value='';f.elements.date.value=today();if(id){const t=state.worksSales.find(t=>t.id===id);for(const key of ['id','company','businessNumber','email','phone','contractType','date','amount'])f.elements[key].value=t[key];f.elements.customContract.value=t.contractType==='직접입력'?t.contractName:'';}customContract();setText('#worksTitle',id?'코멜웍스 계약 소득 수정':'코멜웍스 계약 소득 입력');$('#worksDialog').showModal();}
function openCash(id){const f=$('#cashForm');f.reset();f.elements.id.value='';f.elements.date.value=today();if(id){const t=state.cashTransfers.find(t=>t.id===id);for(const key of ['id','merchant','payer','category','date','amount','bank'])f.elements[key].value=key==='category'?expenseCategory(t):(t[key]??'');}setText('#cashTitle',id?'현금 이체 수정':'현금 이체 입력');$('#cashDialog').showModal();}
$('#addWorks').addEventListener('click',()=>openWorks());$('#addCash').addEventListener('click',()=>openCash());
function openPg(id){const f=$('#pgForm');f.reset();f.elements.id.value='';f.elements.date.value=today();if(id){const t=state.pgDeposits.find(t=>t.id===id);for(const key of ['id','pg','date','amount'])f.elements[key].value=t[key]??'';}setText('#pgTitle',id?'코멜 입금 수정':'코멜 입금 기록');$('#pgDialog').showModal();}
$('#addPg').addEventListener('click',()=>openPg());
$('#pgForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target.elements;try{upsert('pgDeposits',{id:f.id.value||uid(),pg:f.pg.value,date:f.date.value,amount:Number(f.amount.value),source:'수동'});$('#pgDialog').close();toast('입금액을 저장했습니다. 그래프·자산에 반영했습니다.');}catch(err){toast(err.message);}});
const personNames={soli:'솔이',rigeon:'리건이'};
function openPerson(owner,id){const f=$('#personForm');f.reset();f.elements.owner.value=owner;f.elements.id.value='';f.elements.date.value=today();if(id){const t=state[owner+'Sales'].find(t=>t.id===id);for(const key of ['id','company','businessNumber','email','phone','contractName','date','amount'])f.elements[key].value=t[key];}setText('#personTitle',personNames[owner]+' 입금 '+(id?'수정':'입력'));$('#personDialog').showModal();}
$('#addSoli').addEventListener('click',()=>openPerson('soli'));$('#addRigeon').addEventListener('click',()=>openPerson('rigeon'));
$('#personForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target.elements;if(!personNames[f.owner.value])return;try{upsert(f.owner.value+'Sales',{id:f.id.value||uid(),company:f.company.value.trim(),businessNumber:f.businessNumber.value.trim(),email:f.email.value.trim(),phone:f.phone.value.trim(),contractType:'직접입력',contractName:f.contractName.value.trim(),date:f.date.value,amount:Number(f.amount.value)});$('#personDialog').close();toast('입금 내역을 저장했습니다. 그래프·자산에 반영했습니다.');}catch(err){toast(err.message);}});
function upsert(key,record){const items=state[key].slice(),i=items.findIndex(t=>t.id===record.id);if(i<0)items.push(record);else items[i]=record;state=validate({...state,[key]:items});save();}
$('#worksForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target.elements;try{upsert('worksSales',{id:f.id.value||uid(),company:f.company.value.trim(),businessNumber:f.businessNumber.value.trim(),email:f.email.value.trim(),phone:f.phone.value.trim(),contractType:f.contractType.value,contractName:f.contractType.value==='직접입력'?f.customContract.value.trim():f.contractType.value,date:f.date.value,amount:Number(f.amount.value)});$('#worksDialog').close();toast('계약 소득을 저장했습니다. 소득·자산에 반영했습니다.');}catch(err){toast(err.message);}});
$('#cashForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target.elements;try{upsert('cashTransfers',{id:f.id.value||uid(),merchant:f.merchant.value.trim(),payer:f.payer.value.trim(),bank:f.bank.value,category:f.category.value,date:f.date.value,amount:Number(f.amount.value)});$('#cashDialog').close();toast('현금 이체를 저장했습니다. 분류에 따라 지출·자산에 반영했습니다.');}catch(err){toast(err.message);}});
for(const [kind,key,open] of [['soli','soliSales',id=>openPerson('soli',id)],['rigeon','rigeonSales',id=>openPerson('rigeon',id)],['pg','pgDeposits',openPg],['works','worksSales',openWorks],['cash','cashTransfers',openCash]])$('#'+kind+'Rows').addEventListener('click',e=>{const edit=e.target.closest('[data-edit-'+kind+']'),del=e.target.closest('[data-delete-'+kind+']');if(edit)open(edit.getAttribute('data-edit-'+kind));if(del&&confirm('이 내역을 삭제할까요? 합계에서도 제외됩니다.')){state[key]=state[key].filter(t=>t.id!==del.getAttribute('data-delete-'+kind));save();toast('내역을 삭제했습니다.');}});
// One accessible dropdown for static forms and dynamically rendered review rows.
const choiceControls=new Map();let choiceSequence=0;
function enhanceChoices(){
  for(const [select,control] of choiceControls){if(!select.isConnected){control.dispose();choiceControls.delete(select);}else control.sync();}
  $$('select').forEach(select=>{
    if(choiceControls.has(select))return;
    const index=++choiceSequence,label=select.closest('label'),dialog=select.closest('dialog'),name=select.getAttribute('aria-label')||label?.firstChild.textContent.trim()||'선택';
    const trigger=document.createElement('button'),list=document.createElement('div'),controller=new AbortController();
    const on=(target,event,fn)=>target.addEventListener(event,fn,{signal:controller.signal});
    trigger.type='button';trigger.id='choice-'+index;trigger.className='choice-trigger';trigger.setAttribute('role','combobox');trigger.setAttribute('aria-label',name);trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
    list.id='choice-list-'+index;list.className='choice-list';list.setAttribute('role','listbox');list.setAttribute('aria-label',name);if(select.multiple){list.setAttribute('aria-multiselectable','true');list.classList.add('choice-multiple');}list.setAttribute('popover','manual');list.hidden=true;
    trigger.setAttribute('aria-controls',list.id);if(label)label.htmlFor=trigger.id;select.hidden=true;select.after(trigger);(dialog||document.body).append(list);
    let active=0,opened=false;
    const sync=()=>{const selected=Array.from(select.selectedOptions).filter(o=>o.value!=='all');const text=select.multiple?(selected.length?(select.dataset.selectionName||'카드')+' '+selected.length+'개 선택':(select.dataset.allLabel||'모든 카드')):(select.selectedOptions[0]?.textContent||'선택해주세요');if(trigger.textContent!==text)trigger.textContent=text;if(trigger.disabled!==select.disabled)trigger.disabled=select.disabled;trigger.setAttribute('aria-required',String(select.required));if(dialog&&!dialog.open)close();};
    const close=()=>{if(!opened)return;opened=false;if(list.matches(':popover-open'))list.hidePopover();list.hidden=true;trigger.setAttribute('aria-expanded','false');trigger.removeAttribute('aria-activedescendant');};
    const highlight=()=>{Array.from(list.children).forEach((o,i)=>o.classList.toggle('focused',i===active));const item=list.children[active];if(item){trigger.setAttribute('aria-activedescendant',item.id);item.scrollIntoView({block:'nearest'});}};
    const enabled=()=>Array.from(select.options).map((o,i)=>!o.disabled&&!o.hidden?i:-1).filter(i=>i>=0);
    const choose=i=>{const option=select.options[i];if(!option||option.disabled)return;if(select.multiple){if(option.value==='all')Array.from(select.options).forEach(o=>o.selected=false);else{option.selected=!option.selected;Array.from(select.options).filter(o=>o.value==='all').forEach(o=>o.selected=false);}}else select.selectedIndex=i;select.dispatchEvent(new Event('change',{bubbles:true}));sync();if(select.multiple){Array.from(list.children).forEach((item,index)=>{const o=select.options[index];item.setAttribute('aria-selected',String(o.value==='all'?!Array.from(select.selectedOptions).some(x=>x.value!=='all'):o.selected));});active=i;highlight();}else close();if(trigger.isConnected)trigger.focus();};
    const open=()=>{
      if(select.disabled)return;document.dispatchEvent(new Event('close-choices'));sync();list.replaceChildren();
      Array.from(select.options).forEach((option,i)=>{const item=document.createElement('div');item.id=list.id+'-'+i;item.className='choice-option';item.setAttribute('role','option');item.setAttribute('aria-selected',String(select.multiple&&option.value==='all'?!Array.from(select.selectedOptions).some(o=>o.value!=='all'):option.selected));item.setAttribute('aria-disabled',String(option.disabled));item.hidden=option.hidden;item.textContent=option.textContent;item.addEventListener('pointerdown',e=>e.preventDefault());item.addEventListener('click',()=>choose(i));list.append(item);});
      const available=enabled();if(!available.length)return;active=available.includes(select.selectedIndex)?select.selectedIndex:available[0];opened=true;list.hidden=false;if(list.showPopover)list.showPopover();
      const rect=trigger.getBoundingClientRect(),below=innerHeight-rect.bottom-12,above=rect.top-12,height=Math.min(280,Math.max(below,above)),font=getComputedStyle(trigger);
      Object.assign(list.style,{left:rect.left+'px',width:rect.width+'px',maxHeight:Math.max(44,height)+'px',top:'auto',bottom:'auto',font:font.font,letterSpacing:font.letterSpacing});
      if(below>=Math.min(280,list.scrollHeight)||below>=above)list.style.top=(rect.bottom+6)+'px';else list.style.bottom=(innerHeight-rect.top+6)+'px';
      trigger.setAttribute('aria-expanded','true');highlight();
    };
    on(trigger,'click',()=>opened?close():open());
    on(trigger,'keydown',e=>{
      if(e.key==='Escape'&&opened){e.preventDefault();e.stopPropagation();close();return;}
      if(e.key==='Tab'){close();return;}
      if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();if(!opened){open();return;}const options=enabled(),pos=options.indexOf(active);active=e.key==='Home'?options[0]:e.key==='End'?options.at(-1):options[Math.max(0,Math.min(options.length-1,pos+(e.key==='ArrowDown'?1:-1)))];highlight();}
      else if((e.key==='Enter'||e.key===' ')&&opened){e.preventDefault();choose(active);}
      else if(e.key.length===1&&e.key!==' '){const i=enabled().find(i=>select.options[i].textContent.toLowerCase().startsWith(e.key.toLowerCase()));if(i!==undefined){if(!opened)open();active=i;highlight();}}
    });
    on(document,'pointerdown',e=>{if(!trigger.contains(e.target)&&!list.contains(e.target))close();});on(document,'close-choices',close);on(window,'resize',close);
    // Scrolling an ancestor closes the floating menu; scrolling its own list does not.
    const scroll=e=>{if(e.target!==list)close();};document.addEventListener('scroll',scroll,{capture:true,signal:controller.signal});
    if(dialog)on(dialog,'close',close);on(select,'change',sync);on(select,'invalid',e=>{e.preventDefault();trigger.focus();trigger.setAttribute('aria-invalid','true');open();});on(select,'change',()=>trigger.removeAttribute('aria-invalid'));
    if(select.form)on(select.form,'reset',()=>setTimeout(sync,0));
    choiceControls.set(select,{sync,dispose:()=>{close();controller.abort();list.remove();}});sync();
  });
}
new MutationObserver(enhanceChoices).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open','selected','disabled']});
enhanceChoices();
window.addEventListener('popstate',()=>showTab(location.hash.slice(1),false));window.addEventListener('hashchange',()=>showTab(location.hash.slice(1),false));

// The native month popup cannot share the site's design tokens.
(()=>{
  const input=$('#periodMonthInput'),trigger=document.createElement('button'),popup=document.createElement('div');
  input.hidden=true;trigger.type='button';trigger.id='monthPickerTrigger';trigger.className='choice-trigger month-trigger';trigger.setAttribute('aria-label','조회 월 선택');trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls','monthPicker');input.after(trigger);input.closest('label').htmlFor=trigger.id;
  popup.id='monthPicker';popup.className='month-picker';popup.setAttribute('role','dialog');popup.setAttribute('aria-label','조회 월 선택');popup.setAttribute('popover','manual');popup.hidden=true;document.body.append(popup);
  let year=Number(koreaDate().slice(0,4)),open=false,focusMonth=1;
  const sync=()=>{trigger.textContent=input.value?input.value.replace('-','년 ')+'월':'월 선택';};
  const close=(focus=false)=>{if(!open)return;open=false;if(popup.matches(':popover-open'))popup.hidePopover();popup.hidden=true;trigger.setAttribute('aria-expanded','false');if(focus)trigger.focus();};
  const choose=value=>{input.value=value;input.dispatchEvent(new Event('change',{bubbles:true}));sync();close(true);};
  const position=()=>{const r=trigger.getBoundingClientRect(),width=Math.min(Math.max(280,r.width),innerWidth-24);Object.assign(popup.style,{width:width+'px',left:Math.max(12,Math.min(r.left,innerWidth-width-12))+'px',top:'auto',bottom:'auto',maxHeight:(innerHeight-24)+'px'});if(innerHeight-r.bottom>popup.offsetHeight+12)popup.style.top=(r.bottom+6)+'px';else popup.style.bottom=Math.max(12,innerHeight-r.top+6)+'px';};
  const draw=()=>{const today=koreaDate().slice(0,7);popup.innerHTML=`<div class="month-picker-head"><button type="button" data-year="-1" aria-label="이전 연도">‹</button><h3 aria-live="polite">${year}년</h3><button type="button" data-year="1" aria-label="다음 연도">›</button></div><div class="month-picker-grid">${Array.from({length:12},(_,i)=>{const month=i+1,value=year+'-'+String(month).padStart(2,'0');return `<button type="button" data-month="${month}" aria-label="${year}년 ${month}월" aria-pressed="${input.value===value}" ${today===value?'aria-current="date"':''} tabindex="${month===focusMonth?'0':'-1'}">${month}월</button>`;}).join('')}</div><div class="month-picker-footer"><button type="button" data-clear>선택 해제</button><button type="button" data-today>이번 달</button></div>`;};
  const show=()=>{document.dispatchEvent(new Event('close-choices'));const value=input.value||koreaDate().slice(0,7);year=Number(value.slice(0,4));focusMonth=Number(value.slice(5,7));draw();popup.hidden=false;if(popup.showPopover)popup.showPopover();open=true;trigger.setAttribute('aria-expanded','true');position();popup.querySelector('[data-month="'+focusMonth+'"]').focus({preventScroll:true});};
  trigger.addEventListener('click',()=>open?close():show());trigger.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();show();}});
  popup.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.year){year=Math.max(1,Math.min(9999,year+Number(b.dataset.year)));draw();popup.querySelector('[data-year="'+b.dataset.year+'"]').focus({preventScroll:true});position();}else if(b.dataset.month)choose(String(year).padStart(4,'0')+'-'+b.dataset.month.padStart(2,'0'));else if(b.hasAttribute('data-today'))choose(koreaDate().slice(0,7));else if(b.hasAttribute('data-clear'))choose('');});
  popup.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close(true);return;}const b=e.target.closest('[data-month]');if(!b)return;const moves={ArrowRight:1,ArrowLeft:-1,ArrowDown:4,ArrowUp:-4};if(e.key in moves||e.key==='Home'||e.key==='End'){e.preventDefault();let next=e.key==='Home'?1:e.key==='End'?12:Number(b.dataset.month)+moves[e.key];if(next<1&&year>1){year--;next+=12;}if(next>12&&year<9999){year++;next-=12;}focusMonth=Math.max(1,Math.min(12,next));draw();popup.querySelector('[data-month="'+focusMonth+'"]').focus({preventScroll:true});}});
  document.addEventListener('pointerdown',e=>{if(!popup.contains(e.target)&&!trigger.contains(e.target))close();});
  document.addEventListener('focusin',e=>{if(open&&!popup.contains(e.target)&&e.target!==trigger)close();});document.addEventListener('close-choices',()=>close());window.addEventListener('resize',()=>close());document.addEventListener('scroll',e=>{if(!popup.contains(e.target))close();},true);input.addEventListener('change',sync);sync();
})();

// Reuse the desktop navigation inside a modal drawer on mobile.
(()=>{
  const sidebar=document.querySelector('.sidebar'),toggle=document.getElementById('mobileMenuToggle'),nav=document.getElementById('dashboardNav');
  const mobile=matchMedia('(max-width:760px)'),anchor=document.createComment('desktop navigation');nav.before(anchor);
  const drawer=document.createElement('dialog');drawer.id='mobileNavDrawer';drawer.className='mobile-drawer';drawer.setAttribute('aria-labelledby','mobileNavTitle');
  drawer.innerHTML='<div class="mobile-drawer-head"><strong id="mobileNavTitle">우리의 돈관리</strong><button type="button" aria-label="메뉴 닫기" class="mobile-drawer-close">×</button></div>';
  sidebar.append(drawer);let savedY=0,oldOverflow='';
  const close=(restore=true)=>{
    if(!drawer.open)return;
    drawer.close();anchor.after(nav);toggle.setAttribute('aria-expanded','false');document.documentElement.style.overflow=oldOverflow;
    window.scrollTo({top:savedY,left:0,behavior:'instant'});if(restore&&mobile.matches)toggle.focus({preventScroll:true});
  };
  toggle.addEventListener('click',()=>{
    if(!mobile.matches)return;if(drawer.open){close();return;}
    document.dispatchEvent(new Event('close-choices'));savedY=scrollY;oldOverflow=document.documentElement.style.overflow;
    drawer.append(nav);drawer.showModal();document.documentElement.style.overflow='hidden';toggle.setAttribute('aria-expanded','true');
    (nav.querySelector('[aria-current=page]')||drawer.querySelector('button')).focus({preventScroll:true});
  });
  drawer.querySelector('.mobile-drawer-close').addEventListener('click',()=>close());
  drawer.addEventListener('cancel',e=>{e.preventDefault();close();});
  drawer.addEventListener('click',e=>{if(e.target===drawer){const r=drawer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
  nav.addEventListener('click',e=>{if(drawer.open&&e.target.closest('[data-tab]')){close(false);const title=document.getElementById('pageTitle');title.setAttribute('tabindex','-1');title.focus({preventScroll:true});window.scrollTo({top:0,left:0,behavior:'instant'});}});
  mobile.addEventListener('change',()=>{if(!mobile.matches)close(false);});
  window.addEventListener('popstate',()=>close(false));
})();
