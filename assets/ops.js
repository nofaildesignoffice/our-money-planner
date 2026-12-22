'use strict';
const OPS_KEY='our-money-operations-v1';
let ops={queue:[],rules:[],jobs:[],audit:[]};
try{const parsed=JSON.parse(localStorage.getItem(OPS_KEY)||'null');if(parsed&&['queue','rules','jobs','audit'].every(k=>Array.isArray(parsed[k])))ops=parsed;}catch{}
const categories=[...expenseCategories,'코멜 입금','코멜웍스 입금','솔이 입금','리건이 입금','카드대금 납부','내부 이체','중복 제외'];
const kstTime=iso=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'short',timeStyle:'short'}).format(new Date(iso));
function opsSave(){try{localStorage.setItem(OPS_KEY,JSON.stringify(ops));}catch{toast('관리 기록 저장에 실패했습니다. 저장 공간을 확인해주세요.');}renderOps();}
function audit(action,detail){ops.audit.unshift({id:uid(),at:new Date().toISOString(),action,detail});}
function opsTab(id){$$('[data-ops]').forEach(b=>{const selected=b.dataset.ops===id;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;$('#'+b.dataset.ops+'Pane').hidden=!selected;});}
$$('[data-ops]').forEach(b=>{b.addEventListener('click',()=>opsTab(b.dataset.ops));b.addEventListener('keydown',e=>{if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;e.preventDefault();const tabs=$$('[data-ops]'),i=e.key==='Home'?0:e.key==='End'?tabs.length-1:(tabs.indexOf(b)+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;opsTab(tabs[i].dataset.ops);tabs[i].focus();});});
const optionHtml=(selected,values=categories)=>'<option value="">분류 선택</option>'+values.map(v=>`<option ${normalizeCategory(selected)===v?'selected':''}>${esc(v)}</option>`).join('');
$('#ruleCategory').innerHTML=optionHtml('');$('#ruleCategory').required=true;
function renderOps(){
  $('#reviewList').innerHTML=ops.queue.filter(t=>t.status==='pending').map(t=>{
    const rule=ops.rules.find(r=>r.institution===t.institution&&t.merchant.includes(r.keyword));
    return `<article class="review-item" data-review="${esc(t.id)}"><div class="section-head"><div><h3>${esc(t.merchant)} · ${won(t.amount)}</h3><p>${esc(t.institution)} · ${esc(t.owner)} · ${esc(t.date)} · ${esc(t.direction)}</p></div><span class="pill">예시 · 미반영</span></div><p class="ops-meta">${esc(t.message)}${rule?' · 규칙 제안: '+esc(rule.category):''}</p><div class="review-fields"><label>분류<select data-category>${optionHtml(rule?.category||'')}</select></label><label>계약명 / 메모<input data-contract maxlength="120" placeholder="입금 분류일 때 계약명 입력"></label></div><div class="ops-actions"><button data-apply="${esc(t.id)}">분류 확인 후 반영</button><button class="quiet" data-dismiss="${esc(t.id)}">중복·대상 아님</button></div></article>`;
  }).join('')||'<p class="empty">확인 대기 내역이 없습니다.</p>';
  $('#ruleList').innerHTML=ops.rules.map(r=>`<div class="ops-item"><b>${esc(r.institution)} · ${esc(r.keyword)}</b> → ${esc(r.category)} <button class="quiet small" data-delete-rule="${esc(r.id)}">삭제</button></div>`).join('')||'<p class="small muted">등록된 규칙이 없습니다.</p>';
  $('#uploadList').innerHTML=ops.jobs.map(j=>`<article class="ops-item"><div class="section-head"><h3>${esc(j.name)}</h3><span class="pill">분석 대기 · 연결 전</span></div><p class="ops-meta">${esc(({transactions:"카드 명세서·입출금 내역서",installment:"카드 할부 명세서",loan:"대출 잔액·상환 내역서"})[j.documentType]||"카드 명세서·입출금 내역서")} · ${esc(j.source)} · ${esc(j.owner)} · ${Math.ceil(j.size/1024)}KB · ${kstTime(j.at)}</p><p class="small">브라우저 보관 완료 / Claude CLI 미연결 / 반영 0건</p><div class="ops-actions"><button data-download="${esc(j.id)}">보관 파일 다운로드</button><button class="quiet" data-delete-job="${esc(j.id)}">파일 삭제</button></div></article>`).join('')||'<p class="empty">등록한 문서가 없습니다.</p>';
  $('#auditList').innerHTML=ops.audit.map(a=>`<article class="ops-item"><b>${esc(a.action)}</b><p>${esc(a.detail)}</p><p class="ops-meta">${kstTime(a.at)} · 이 브라우저의 사용자</p></article>`).join('')||'<p class="empty">반영·변경 기록이 없습니다.</p>';
}
$('#loadReviewDemo').addEventListener('click',()=>{
  if(ops.queue.some(t=>t.demoSet==='initial')){toast('이미 불러온 예시입니다. 중복 생성하지 않습니다.');return;}
  const date=koreaDate();
  ops.queue.push(...[
    {id:'ops-demo-card',institution:'현대카드',owner:'솔이',date,direction:'출금',amount:32000,merchant:'예시 마트',card:'hyundai',message:'카드 승인 문자 예시 · 생활비 분류 확인 필요'},
    {id:'ops-demo-shinhan',institution:'신한은행',owner:'솔이',date,direction:'입금',amount:250000,merchant:'예시 고객사',message:'입금 문자 예시 · 계약과 입금 분류 확인 필요'},
    {id:'ops-demo-kakao',institution:'카카오뱅크',owner:'리건이',date,direction:'출금',amount:50000,merchant:'예시 카드대금',message:'은행 출금 문자 예시 · 카드 지출과 중복 차감 주의'}
  ].map(t=>({...t,demoSet:'initial',status:'pending'})));audit('예시 수신 내역 생성','실제 문자가 아닌 체험용 3건 · 합계 미반영');opsSave();
});
$('#reviewList').addEventListener('click',e=>{
  const button=e.target.closest('[data-apply],[data-dismiss]');if(!button)return;
  const id=button.dataset.apply||button.dataset.dismiss,t=ops.queue.find(t=>t.id===id);if(!t||t.status!=='pending')return;
  if(button.dataset.dismiss){t.status='excluded';audit('예시 내역 제외',`${t.institution} · ${t.merchant} · ${won(t.amount)} · 장부 변경 없음`);opsSave();return;}
  const row=button.closest('[data-review]'),category=row.querySelector('[data-category]').value,contract=row.querySelector('[data-contract]').value.trim();
  if(!category){toast('분류를 선택해주세요.');return;}
  const excluded=['카드대금 납부','내부 이체','중복 제외'].includes(category),isIncome=category.endsWith('입금');
  if(!excluded&&((t.direction==='입금')!==isIncome)){toast('입출금 방향과 분류가 맞지 않습니다.');return;}
  if(isIncome&&category==='코멜 입금'){toast('코멜 입금은 PG사와 기존 입금 기록을 확인한 뒤 소득에서 기록해주세요.');return;}
  if(isIncome&&!contract){toast('입금의 계약명을 입력해주세요.');return;}
  if(!confirm(`체험용 ${t.merchant} ${won(t.amount)}을 ‘${category}’로 ${excluded?'제외':'장부에 반영'}할까요?`))return;
  try{
    if(!excluded){let key,record;const base={id:t.id,date:t.date,amount:t.amount};
      if(isIncome){key={'코멜웍스 입금':'worksSales','솔이 입금':'soliSales','리건이 입금':'rigeonSales'}[category];record={...base,company:t.merchant,businessNumber:'',email:'',phone:'',contractType:'직접입력',contractName:contract};}
      else if(t.card){key='transactions';record={...base,card:t.card,merchant:t.merchant,category,source:'분류 체험'};}
      else{key='cashTransfers';record={...base,merchant:t.merchant,payer:t.owner,bank:['신한은행','카카오뱅크'].includes(t.institution)?t.institution:'',category};}
      if(!state[key].some(r=>r.id===t.id))upsert(key,record);
      if(!storageAvailable)throw Error('장부 저장에 실패했습니다. 내보내기로 보관해주세요.');
    }
    t.status=excluded?'excluded':'applied';t.category=category;
    audit(excluded?'예시 내역 제외':'예시 내역 반영',`${t.institution} · ${t.merchant} · ${t.date} · ${won(t.amount)} / 미분류 → ${category} / ${excluded?'합계 변동 없음':'장부 1건 추가'}`);opsSave();toast('처리 결과를 반영 기록에 남겼습니다.');
  }catch(err){toast(err.message);}
});
$('#ruleForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target.elements,keyword=f.keyword.value.trim();if(!keyword)return;ops.rules.push({id:uid(),institution:f.institution.value,keyword,category:f.category.value});audit('분류 규칙 추가',`${f.institution.value} · ${keyword} → ${f.category.value}`);e.target.reset();opsSave();});
$('#ruleList').addEventListener('click',e=>{const b=e.target.closest('[data-delete-rule]');if(!b)return;ops.rules=ops.rules.filter(r=>r.id!==b.dataset.deleteRule);audit('분류 규칙 삭제','기존 장부의 분류는 변경하지 않음');opsSave();});
function openFileDB(){return new Promise((resolve,reject)=>{const request=indexedDB.open('our-money-upload-preview',1);request.onupgradeneeded=()=>request.result.createObjectStore('files');request.onerror=()=>reject(request.error);request.onsuccess=()=>resolve(request.result);});}
async function fileAction(mode,id,value){const db=await openFileDB();return new Promise((resolve,reject)=>{const tx=db.transaction('files',mode==='get'?'readonly':'readwrite'),store=tx.objectStore('files');const request=mode==='put'?store.put(value,id):mode==='get'?store.get(id):store.delete(id);let result;request.onsuccess=()=>result=request.result;tx.oncomplete=()=>{db.close();resolve(result);};tx.onerror=()=>{db.close();reject(tx.error);};});}
function updateUploadSource(){const f=$('#uploadForm').elements,other=f.source.value==='other';$('#uploadSourceDetailLabel').hidden=!other;f.sourceDetail.disabled=!other;f.sourceDetail.required=other;}
$('#uploadForm').elements.source.addEventListener('change',updateUploadSource);
$('#uploadForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target.elements,file=f.file.files[0],button=e.target.querySelector('button.primary');if(!file)return;
  if(!/\.(pdf|xlsx|xls)$/i.test(file.name)||file.size>20*1024*1024||file.size===0){toast('PDF·XLSX·XLS 파일을 선택해주세요. 최대 20MB입니다.');return;}
  if(ops.jobs.reduce((n,j)=>n+j.size,0)+file.size>100*1024*1024){toast('시안의 총 파일 보관 한도는 100MB입니다. 기존 파일을 정리해주세요.');return;}
  button.disabled=true;let id;
  try{const signature=Array.from(new Uint8Array(await file.slice(0,8).arrayBuffer()));const isPdf=signature.slice(0,5).join(',')==='37,80,68,70,45',isZip=signature[0]===80&&signature[1]===75,isOle=signature.slice(0,4).join(',')==='208,207,17,224';if(!(/\.pdf$/i.test(file.name)?isPdf:/\.xlsx$/i.test(file.name)?isZip:isOle))throw Error('확장자와 파일 형식이 맞지 않습니다.');
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join('');if(ops.jobs.some(j=>j.digest===digest))throw Error('이미 등록된 동일 파일입니다.');
    id=uid();await fileAction('put',id,file);ops.jobs.unshift({id,digest,name:file.name,size:file.size,documentType:f.documentType.value,source:f.source.value==='other'?f.sourceDetail.value.trim():f.source.value,owner:f.owner.value,at:new Date().toISOString()});audit('문서 보관',`${file.name} / 분석 대기 · 서버·Claude CLI 연결 전 / 반영 0건`);opsSave();e.target.reset();updateUploadSource();toast('파일을 이 브라우저에 보관했습니다. 분석 연결 전입니다.');
  }catch(err){toast(err.message||'파일 보관에 실패했습니다.');}finally{button.disabled=false;}
});
$('#uploadList').addEventListener('click',async e=>{const b=e.target.closest('[data-download],[data-delete-job]');if(!b)return;const id=b.dataset.download||b.dataset.deleteJob;try{if(b.dataset.download){const file=await fileAction('get',id);if(!file)throw Error('보관 파일이 없습니다. 다시 업로드해주세요.');const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=ops.jobs.find(j=>j.id===id).name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}else if(confirm('이 브라우저에 보관한 문서를 삭제할까요?')){await fileAction('delete',id);ops.jobs=ops.jobs.filter(j=>j.id!==id);audit('문서 삭제','브라우저 보관 파일 삭제 · 장부 변경 없음');opsSave();}}catch(err){toast(err.message);}});
$('#exportOps').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(ops,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='돈관리_관리기록.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);});
$('#previewLogin').addEventListener('click',()=>$('#loginPreview').showModal());
renderOps();showTab(location.hash.slice(1)||'overview',false);performance.mark('money-ready');
