const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
  const DEFAULT_RATES = {
    pension: 4.75, health: 3.595, ltc: 13.14, employment: 0.9,
    floor: 410000, ceiling: 6590000, minimumWage: 10320, minimumWageYear: 2026,
    updated: '2026-09-01', note: '국민연금공단·국민건강보험공단 2026년 고시 기준. 최저시급은 고용노동부 고시(2026년 10,320원, 2027년 10,700원)를 연도별로 적용'
  };
  const JOB_TABLE = [
    { code:'940306', name:'1인미디어콘텐츠창작자(유튜버·BJ)', aliases:['유튜버','유튜브','bj','스트리머','크리에이터','1인미디어'], rate:64.1 },
    { code:'940100', name:'작가·저술가·카피라이터', aliases:['작가','저술','소설','카피라이터','글쓰기'], rate:63.8 },
    { code:'940909', name:'IT 프리랜서 개발자', aliases:['개발자','프로그래머','it','앱개발','웹개발','코딩'], rate:61.7 },
    { code:'940909', name:'웹·그래픽 디자이너', aliases:['디자이너','디자인','웹디자인','그래픽','일러스트'], rate:61.7 },
    { code:'940903', name:'학원강사·과외교사', aliases:['강사','과외','학원','튜터','교습'], rate:61.7 },
    { code:'940912', name:'배달 라이더', aliases:['배달','라이더','배달원','퀵서비스','오토바이배달'], rate:78.6 },
    { code:'940917', name:'대리운전기사', aliases:['대리운전','대리기사'], rate:77.0 },
    { code:'940200', name:'보험설계사', aliases:['보험설계사','보험영업','보험'], rate:77.0 },
    { code:'940902', name:'사진작가', aliases:['사진작가','사진','포토그래퍼','촬영'], rate:69.6 },
    { code:'940305', name:'모델·배우', aliases:['모델','배우','연기'], rate:54.6 },
    { code:'940904', name:'번역가·통역사', aliases:['번역','통역','번역가','통역사'], rate:63.5 },
    { code:'940901', name:'학습지 교사·방문강사', aliases:['학습지','방문교사','학습지교사'], rate:65.5 },
    { code:'940601', name:'프리랜서 헤어·네일 디자이너', aliases:['미용사','헤어','네일','뷰티프리랜서'], rate:75.1 },
    { code:'940500', name:'상담·컨설팅 프리랜서', aliases:['컨설턴트','컨설팅','상담사'], rate:63.2 },
    { code:'940900', name:'기타 인적용역(직접확인 필요)', aliases:['기타'], rate:60.0 }
  ];
  const POSTS=(window.DATA&&window.DATA.posts)||[];
  const ARTICLES={};POSTS.forEach(p=>ARTICLES[p.slug]=p);
  const DEFAULT_RELATED = {
    salary: ['salary-4000-breakdown','insurance-rate-2026','salary-illusion'],
    insurance: ['pension-estimate','health-local-insured'],
    severance: ['severance-calc-example','severance-irp'],
    'annual-leave': ['annual-leave-deadline'],
    freelance: ['freelance-33-calc-guide','freelance-may-tax','freelance-refund'],
    'weekly-rest': ['weekly-rest-15h','minimum-wage-calc'],
    'minwage-check': ['minimum-wage-calc','weekly-rest-15h'],
    'daily-worker-tax': ['daily-worker-tax-guide'],
    'card-fee': ['card-fee-deposit-guide'],
    'split-14h': ['split-14h-labor-cost','weekly-rest-15h'],
    'tax-refund': ['freelance-may-tax','samjjeomsam-fee-compare','refund-negative-tips']
  };
const RATES=DEFAULT_RATES,RELATED=DEFAULT_RELATED;
// 연도별 최저시급 (고용노동부 고시). 해가 바뀌면 그 해 값이 자동으로 쓰인다(한국 날짜 기준).
const MINWAGE={2026:10320,2027:10700};
// 연도별 4대보험 근로자 부담 요율. 1월 1일(한국 날짜)에 그 해 값으로 바뀐다. 빌드·검사는 window.RATE_YEAR 로 해를 고정할 수 있다.
// 2027: 국민연금 10%(국민연금법 2025 개정 부칙, 근로자 5%), 건강보험 7.19% 동결(2026.9.8 건정심), 장기요양 건강보험료의 13.90%(2026.12.22 국무회의 시행령),
//       고용보험 실업급여 2.0%(2026.12.29 국무회의 시행령, 근로자 1.0%). 국민연금 기준소득월액 상·하한(659만·41만)은 2027.6.30까지.
const INSRATE={2026:{pension:4.75,health:3.595,ltc:13.14,employment:0.9,pTot:9.5,eTot:1.8},2027:{pension:5,health:3.595,ltc:13.90,employment:1.0,pTot:10,eTot:2.0}};
const RATE_Y=(()=>{const f=typeof window!='undefined'&&window.RATE_YEAR;const y=f||new Date(Date.now()+9*3600e3).getUTCFullYear();const ks=Object.keys(INSRATE).map(Number).filter(k=>k<=y);return ks.length?Math.max(...ks):2026})();
Object.assign(RATES,INSRATE[RATE_Y],{year:RATE_Y});
// ── 달력 주휴수당: 일~토를 한 주로 보고, 토요일이 그달에 있는 주를 그달에 넣어요.
//    대상: 근로기준법 제18조 제3항(4주 평균 1주 소정근로시간 15시간 미만이면 제55조 주휴 제외) → 이달 평균으로 판단
//    금액: 시행령 별표2(단시간근로자 1일 소정근로시간 = 4주 소정근로시간 ÷ 통상근로자 4주 소정근로일수, 주 5일 기준) → 평균 주 시간 ÷ 5, 최대 8시간
//    결근한 주는 그 주만 빠지고(시행령 제30조 개근), 다음 주에 개근하면 다시 생겨요.
function wcYM(k){const d=new Date(Date.now()+9*3600e3);d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+k);return d.toISOString().slice(0,7).replace('-','')}
function wcGrid(ym){const Y=String(ym||wcYM(0)).replace(/\D/g,''),y=+Y.slice(0,4)||2027,m=+Y.slice(4,6)||1,first=new Date(Date.UTC(y,m-1,1)),last=new Date(Date.UTC(y,m,0));
 const start=new Date(first);start.setUTCDate(1-first.getUTCDay());const weeks=[];let d=new Date(start);
 while(true){const days=[];for(let i=0;i<7;i++){days.push(new Date(d));d.setUTCDate(d.getUTCDate()+1)}const counted=days[6].getUTCMonth()==m-1;
  if(!counted&&days[0]>last)break;weeks.push({days,counted});if(!counted)break}
 return{y,m,weeks}}
const wcH=v=>String(v.cal||'').split(':').map(x=>Math.max(0,Math.min(24,+x||0)));
const wcMD=d=>`${d.getUTCMonth()+1}/${d.getUTCDate()}`;
const wcR=x=>Math.round(x*100)/100;
function wcCalc(v){const G=wcGrid(v.ym),h=wcH(v),abs=String(v.abs||'');
 const W=G.weeks.map((w,i)=>{const hrs=w.days.map((_,j)=>h[i*7+j]||0),sum=hrs.reduce((a,b)=>a+b,0),ab=abs.includes(String.fromCharCode(97+i));return{i,w,hrs,sum,ab}});
 const cw=W.filter(x=>x.w.counted),a=cw.findIndex(x=>x.sum>0),b=cw.length-1-[...cw].reverse().findIndex(x=>x.sum>0),per=a<0?[]:cw.slice(a,b+1);
 const tot=per.reduce((s,x)=>s+x.sum,0),avg=per.length?tot/per.length:0,elig=avg>=15,dayH=Math.min(avg/5,8);
 W.forEach(x=>{x.inPer=per.includes(x);x.ok=elig&&x.inPer&&x.sum>0&&!x.ab});
 let mh=0;W.forEach(x=>x.w.days.forEach((d,j)=>{if(d.getUTCMonth()==G.m-1)mh+=x.hrs[j]}));
 return{G,W,cw,per,avg,elig,dayH,mh}}
function wcRun(v,hourly){const C=wcCalc(v),{G,W,cw,per,avg,elig,dayH,mh}=C,H=x=>wcR(x)+'시간';
 if(!per.length&&!mh)return{main:'달력에 일한 시간을 적어 주세요',sub:[]};
 const one=Math.round(dayH*hourly),n=cw.filter(x=>x.ok).length,ju=elig?one*n:0;
 const rows=[['대상인지 보기',null],[`이달 평균 주 근무시간 (${per.length}주)`,H(avg)],['주휴수당',elig?'대상이에요':'대상 아님 (15시간 미만)']];
 if(elig)rows.push(['주휴 하루치 (평균 ÷ 5, 최대 8시간)',`${H(dayH)} = ${won(one)}`]);
 rows.push(['주별 결과',null]);
 cw.forEach((x,k)=>rows.push([`${k+1}주 ${wcMD(x.w.days[0])}~${wcMD(x.w.days[6])}`,!x.sum?'일 안 함':`${H(x.sum)} → `+(x.ok?won(one):x.ab?'결근, 없음':'없음')]));
 rows.push(['이달 주휴수당',won(ju)]);
 const base=Math.round(mh*hourly),gross=base+ju,dt=v.ded||'none';let ded=0,dl=null;
 if(dt=='22'||dt=='33'){const r=dt=='22'?0.02:0.03,it=Math.floor(gross*r/10)*10,lt=Math.floor(it*0.1/10)*10;ded=it+lt;dl=dt=='22'?'2.2% (소득세 2% + 지방세 0.2%)':'3.3% (소득세 3% + 지방세 0.3%)'}
 if(dt=='ins'){const I=insOf(gross),itx=ntsTax(gross,1,0),ltx=Math.floor(itx*0.1/10)*10;ded=I.pension+I.health+I.ltc+I.employment+itx+ltx;dl='4대보험 + 소득세 (근로자 부담)'}
 rows.push(['이달 받는 돈',null],[`일한 시간 (${G.m}월 날짜만)`,H(mh)],[`시급 ${won(hourly)} × ${H(mh)}`,won(base)],['주휴수당',won(ju)],['이달 월급 (세전)',won(gross)]);
 if(dl)rows.push([dl,'− '+won(ded)]);
 rows.push(['통장에 들어오는 돈',won(gross-ded)]);
 const tail=W.find(x=>!x.w.counted);if(tail)rows.push([`${wcMD(tail.w.days[0])}~${wcMD(tail.w.days[6])} 주는 토요일이 다음 달이라 주휴수당은 다음 달에 계산해요. 이달 날짜의 시급은 이달 월급에 넣었어요.`,'']);
 if(cw[0]&&cw[0].w.days[0].getUTCMonth()!=G.m-1)rows.push([`첫 주(${wcMD(cw[0].w.days[0])}~)는 토요일이 이달이라 주휴수당을 이달에 넣었어요. 앞달 날짜 시간은 주휴 계산에만 쓰고 월급에는 넣지 않았어요.`,'']);
 rows.push(['법은 한 주씩이 아니라 4주 평균으로 봐요(근로기준법 제18조 제3항). 평균이 15시간 이상이면 15시간이 안 된 주도 약속한 날을 다 나왔으면 주휴수당을 받아요.',''],['약속한 근무일에 빠진 날이 있는 주는 달력 아래에서 "결근 있음"을 눌러 주세요. 그 주만 빠지고 다음 주에 다 나오면 다시 받아요.',''],['근로계약서에 정한 시간(소정근로시간)이 기준이에요. 그만두는 주처럼 다음 주에 일하기로 한 날이 없으면 받지 못할 수 있어요.',''],['직원 수가 5명 미만인 가게도 주휴수당은 줘야 해요. 연장·야간 가산수당은 넣지 않았어요.','']);
 return{main:`이달 주휴수당 ${won(ju)}`,sub:rows,related:RELATED['weekly-rest']}}
function wcalHtml(id,f){const v=CV[id],C=wcCalc(v),{G,W}=C,h=wcH(v),DN=['일','월','화','수','목','금','토'];
 const cell=(d,k,cnt)=>{const out=d.getUTCMonth()!=G.m-1,off=!cnt&&out;return `<div class="wc${out?' out':''}${k%7==0?' sun':''}${off?' off':''}"><span>${out?wcMD(d):d.getUTCDate()}</span><input inputmode="decimal" aria-label="${wcMD(d)} 일한 시간" placeholder="-" value="${h[k]||''}" ${off?'disabled':''} oninput="wcIn(this,'${id}',${k})"></div>`};
 return `<label class="fl2">${f.label} <small>(시간, 안 한 날은 비워요)</small></label>
 <div class="wcal" role="group" aria-label="${G.y}년 ${G.m}월 근무 달력"><div class="wrow wh">${DN.map((n,i)=>`<b class="${i==0?'sun':''}">${n}</b>`).join('')}</div>
 ${W.map(x=>`<div class="wrow">${x.w.days.map((d,j)=>cell(d,x.i*7+j,x.w.counted)).join('')}</div>`).join('')}
 <div class="wrow wrep">${DN.map((n,i)=>`<input inputmode="decimal" id="wr${i}" aria-label="매주 ${n}요일 시간" placeholder="${n}">`).join('')}</div>
 <button type="button" class="btn2 wfill" onclick="wcFill('${id}')">위 요일 시간을 매주 똑같이 채우기</button></div>
 <div class="wsum"><p class="wavg" id="wavg">${wcAvg(C)}</p>${C.cw.map((x,k)=>`<div class="wsr"><span>${k+1}주 ${wcMD(x.w.days[0])}~${wcMD(x.w.days[6])}</span><b id="wk${x.i}">${wcTag(x,C)}</b><button type="button" class="wab${x.ab?' on':''}" aria-pressed="${x.ab}" onclick="wcAb('${id}',${x.i})">결근 있음</button></div>`).join('')}</div>`}
const wcAvg=C=>C.per.length?`이달 평균 주 ${wcR(C.avg)}시간 · ${C.elig?'주휴수당 대상':'15시간 미만이라 대상 아님'}`:'달력에 시간을 적으면 평균이 나와요';
const wcTag=(x,C)=>!x.sum?'0시간':`${wcR(x.sum)}시간 · ${x.ab?'결근':x.ok?'주휴 ○':'주휴 없음'}`;
function wcSet(id,a){CV[id].cal=a.map(x=>x?String(x):'').join(':').replace(/:+$/,'')}
function wcIn(el,id,k){const a=wcH(CV[id]);while(a.length<=k)a.push(0);a[k]=Math.max(0,Math.min(24,+String(el.value).replace(/[^\d.]/g,'')||0));wcSet(id,a);
 const C=wcCalc(CV[id]);C.W.forEach(x=>{const e=document.getElementById('wk'+x.i);if(e)e.textContent=wcTag(x,C)});const g=document.getElementById('wavg');if(g)g.textContent=wcAvg(C);runC(id)}
function wcFill(id){const G=wcGrid(CV[id].ym),a=[],r=[0,1,2,3,4,5,6].map(i=>+((document.getElementById('wr'+i)||{}).value||'').replace(/[^\d.]/g,'')||0);
 G.weeks.forEach((w,i)=>w.days.forEach((d,j)=>a[i*7+j]=w.counted||d.getUTCMonth()==G.m-1?r[j]:0));wcSet(id,a);render()}
function wcAb(id,i){const c=String.fromCharCode(97+i),s=String(CV[id].abs||'');CV[id].abs=s.includes(c)?s.replace(c,''):s+c;render()}
const insTxt=()=>`국민연금 ${+RATES.pension}%, 건강보험 ${RATES.health}%, 장기요양 건강보험료의 ${RATES.ltc.toFixed(2)}%, 고용보험 ${RATES.employment.toFixed(1)}%`;
(function(){const y=(typeof window!='undefined'&&window.RATE_YEAR)||new Date(Date.now()+9*3600e3).getUTCFullYear(),ys=Object.keys(MINWAGE).map(Number).filter(k=>k<=y);const k=ys.length?Math.max(...ys):Math.min(...Object.keys(MINWAGE).map(Number));RATES.minimumWage=MINWAGE[k];RATES.minimumWageYear=k})();
  function estimateMonthlyIncomeTax(monthlyGross, dependents){
    const g = monthlyGross;
    let rate;
    if (g <= 1500000) rate = 0.007;
    else if (g <= 2500000) rate = 0.015;
    else if (g <= 3500000) rate = 0.028;
    else if (g <= 5000000) rate = 0.045;
    else if (g <= 7000000) rate = 0.065;
    else rate = 0.085;
    const depAdj = 1 - Math.min(Math.max((dependents||1)-1,0),4)*0.03;
    return g * rate * depAdj;
  }
  // 국세청 근로소득 간이세액표(2026.3.1. 시행) 그대로 찾기. pay=비과세 뺀 월급(원), fam=공제대상가족(본인 포함), kids=8~20세 자녀 수
  function ntsTax(pay, fam, kids){
    const T=(typeof window!=='undefined'&&window.DATA&&window.DATA.wtax)||null;
    if(!T) return estimateMonthlyIncomeTax(pay,fam);
    fam=Math.max(1,Math.round(+fam||1)); kids=Math.max(0,Math.min(Math.round(+kids||0),fam-1));
    const col=(f)=>{
      const k=pay/1000;
      if(k<T.rows[0][0]) return 0;
      if(k<10000){ const r=T.rows.find(r=>k>=r[0]&&k<r[1]); return r?r[1+f]:0; }
      const b=T.over.find(o=>k>o[0]&&(o[1]==null||k<=o[1]))||T.over[0];
      if(k===10000) return T.at10000[f-1];
      return Math.floor((T.at10000[f-1]+b[2]+(pay-b[0]*1000)*b[3]+b[4])/10)*10;
    };
    let t = fam<=11 ? col(fam) : col(11)-(col(10)-col(11))*(fam-11);
    const kd = kids<=0?0 : kids===1?T.kids[0] : T.kids[1]+(kids-2)*T.kids[2];
    return Math.max(0,t-kd);
  }
  function pensionBase(monthlyGross){ return Math.min(Math.max(Math.floor(monthlyGross/1000)*1000, RATES.floor), RATES.ceiling); }
  // 근로자 부담 4대보험. 국민연금은 기준소득월액 천원 미만을 버리고, 보험료는 모두 10원 미만을 버린다 (급여명세서와 같은 방식).
  const f10=x=>Math.floor(x/10+1e-9)*10;
  function insOf(m){m=Math.floor(m+1e-6);const pension=f10(pensionBase(m)*RATES.pension/100),health=f10(m*RATES.health/100),ltc=f10(health*RATES.ltc/100),employment=f10(m*RATES.employment/100);return{pension,health,ltc,employment,total:pension+health+ltc+employment}}
  // 연봉 실수령액 공용 엔진. annual=세전 연봉(원), nonTax=월 비과세(원), sev='inc'면 퇴직금 포함 연봉(13으로 나눔), wh=원천징수 비율(80·100·120)
  function salNet(annual,nonTax,fam,kids,sev,wh){const div=sev=='inc'?13:12,gross=annual/div,taxable=Math.max(gross-(nonTax||0),0),ins=insOf(taxable),base=ntsTax(taxable,fam||1,kids||0),w=+wh||100,
   it=w==100?base:Math.floor(base*w/100/10)*10,lt=Math.floor(it*0.1/10)*10,ded=ins.total+it+lt;return{gross,taxable,...ins,base,it,lt,ded,net:gross-ded,div,sevAmt:sev=='inc'?annual/13:0}}

  // ---- 종합소득세 누진세율표 (2026년 기준, 단순화) ----
  const TAX_BRACKETS = [
    { limit: 14000000, rate: 0.06, deduction: 0 },
    { limit: 50000000, rate: 0.15, deduction: 1260000 },
    { limit: 88000000, rate: 0.24, deduction: 5760000 },
    { limit: 150000000, rate: 0.35, deduction: 15440000 },
    { limit: 300000000, rate: 0.38, deduction: 19940000 },
    { limit: Infinity, rate: 0.40, deduction: 25940000 }
  ];
  function calcTaxRefund(netReceived, expenseRate, dependents){
    const gross = netReceived / (1 - 0.033);
    const withheld = gross * 0.033;
    const expense = gross * (expenseRate/100);
    const incomeAmount = Math.max(gross - expense, 0);
    const basicDeduction = Math.max(dependents,1) * 1500000;
    const taxBase = Math.max(incomeAmount - basicDeduction, 0);
    let calculatedTax = 0;
    for (const b of TAX_BRACKETS){ if (taxBase <= b.limit){ calculatedTax = Math.max(taxBase*b.rate - b.deduction, 0); break; } }
    const standardTaxCredit = 70000;
    const finalIncomeTax = Math.max(calculatedTax - standardTaxCredit, 0);
    const localTax = finalIncomeTax * 0.1;
    const totalTaxDue = finalIncomeTax + localTax;
    const refund = withheld - totalTaxDue;
    return { gross, withheld, expense, incomeAmount, basicDeduction, taxBase, calculatedTax, finalIncomeTax, localTax, totalTaxDue, refund };
  }

  // 정적 SEO 랜딩 페이지(calc/{id}.html)가 실제로 존재하는 계산기 id 목록
  const CALC_STATIC_PAGES = ['salary','insurance','severance','annual-leave','weekly-rest','freelance','tax-refund'];

  // ---------- 계산기별 자주 묻는 질문 (인라인 미리보기, 전체 FAQ는 calc/{id}.html 정적 페이지 참고) ----------
  const CALC_FAQ = {
    salary: [
      { q:'비과세액은 어떤 항목을 넣어야 하나요?', a:'식대(월 20만원까지 비과세), 자가운전보조금 등 비과세 처리되는 수당의 월 합계를 입력하면 더 정확한 실수령액을 계산할 수 있어요.' },
      { q:'실제 급여명세서와 금액이 다른데 왜 그런가요?', a:'이 계산기는 참고용 추정치예요. 회사별 비과세 처리 방식, 소수점 반올림 기준에 따라 실제 금액과 차이가 날 수 있어요.' }
    ],
    insurance: [
      { q:'4대보험은 아르바이트도 가입해야 하나요?', a:'월 60시간 이상 근무하는 경우 원칙적으로 4대보험 가입 대상이 돼요. 주휴수당 지급 기준(주 15시간)과는 별개의 기준이니 주의하세요.' },
      { q:'4대보험료는 회사와 얼마씩 나눠 내나요?', a:'국민연금·건강보험은 근로자와 회사가 절반씩 부담하고, 고용보험은 항목별로 부담 비율이 다르며, 산재보험은 전액 회사가 부담해요.' }
    ],
    severance: [
      { q:'퇴직금은 1년 미만 근무해도 받을 수 있나요?', a:'계속근로기간이 1년 이상이어야 퇴직금 지급 대상이 돼요. 1년 미만 근무 시에는 법정 퇴직금이 발생하지 않아요.' },
      { q:'퇴직금은 언제까지 지급받아야 하나요?', a:'근로기준법상 퇴직일로부터 14일 이내에 지급하는 것이 원칙이며, 당사자 간 합의로 연장할 수 있어요.' }
    ],
    'annual-leave': [
      { q:'연차는 입사 1년 차부터 발생하나요?', a:'입사 후 1개월 개근 시 1일씩 연차가 발생하며, 1년 이상 근무 시 별도로 15일의 연차가 부여돼요.' },
      { q:'연차수당의 소멸시효는 얼마나 되나요?', a:'연차수당 청구권의 소멸시효는 3년이에요. 3년이 지나면 청구할 수 없으니 정산 여부를 미리 확인해두는 것이 좋아요.' }
    ],
    'weekly-rest': [
      { q:'주 15시간은 어떻게 계산하나요?', a:'실제 출근한 시간이 아니라 근로계약서에 정해진 소정근로시간을 기준으로 판단해요.' },
      { q:'최저임금과 주휴수당은 별개인가요?', a:'네, 주휴수당은 최저임금과 별도로 지급되는 법정 수당이에요. 최저시급으로 계산한 월급에는 주휴수당이 포함되어야 정상적인 급여예요.' },
      { q:'근무시간이 주마다 달라요. 한 달 주휴수당은 어떻게 계산해요?', a:'위에서 "달력으로"를 고르고 날마다 일한 시간을 적으면, 일요일부터 토요일까지 한 주로 묶고, 이달 평균 주 근무시간이 15시간 이상이면 결근 없는 주마다 주휴수당을 더해 줘요. 법은 한 주씩이 아니라 4주 평균으로 보기 때문에 15시간이 안 된 주도 받을 수 있어요. 일한 시간 × 시급과 합친 이달 월급도 함께 보여 줘요.' }
    ],
    freelance: [
      { q:'2027년부터 3.3%가 2.2%로 바뀌나요?', a:'네. 2027년 1월 1일 이후 받는 돈부터 프리랜서 인적용역 사업소득 원천징수세율이 소득세 3%에서 2%로 내려가, 지방소득세를 더해 2.2%를 떼요(2026년 12월 2일 국회 통과). 일한 날이 아니라 돈을 받는 날이 기준이라 2026년 12월 31일까지 받은 돈은 3.3%예요. 의료·보건 용역, 보험모집인, 방문판매원, 음료품 배달원은 3.3%가 그대로예요.' },
      { q:'2.2%로 바뀌면 세금이 줄어드나요?', a:'1년 동안 낼 세금 자체는 그대로예요. 미리 떼는 돈만 줄어서 매달 받는 돈은 늘지만, 다음 해 5월 종합소득세 신고 때 돌려받는 돈이 줄거나 더 낼 수 있어요.' },
      { q:'금액이 크면 세율이 달라지나요?', a:'아니요. 계약 금액 크기와 관계없이 같은 세율로 떼요. 다만 소득세가 1,000원 미만이면 떼지 않아요(소액부징수).' },
      { q:'3.3% 뗀 금액을 다시 돌려받을 수 있나요?', a:'다음 해 5월 종합소득세 신고를 통해 실제 세액보다 많이 낸 경우 환급받을 수 있어요.' }
    ],
    'tax-refund': [
      { q:'경비율은 어떻게 확인하나요?', a:'홈택스에서 본인의 업종코드를 조회하면 정확한 단순경비율 또는 기준경비율을 확인할 수 있어요. 이 계산기의 경비율은 예시값이에요.' },
      { q:'환급액이 마이너스로 나오면 어떻게 하나요?', a:'추가 납부 대상이라는 의미예요. 5월 신고 기한 내에 부족한 세액을 납부해야 가산세를 피할 수 있어요.' }
    ],
    'labor-cost': [
      { q:'산재보험료율이 왜 이렇게 대략적인가요?', a:'산재보험료율은 업종별로 0.6%~18.6%까지 크게 차이가 나서, 정확한 요율은 근로복지공단 토탈서비스에서 사업장 업종코드로 직접 조회해야 해요.' },
      { q:'두루누리 지원금은 반영되어 있나요?', a:'아니요, 이 계산기는 지원금을 반영하지 않은 총 부담액을 보여줘요. 상시근로자 10인 미만 사업장은 두루누리 사회보험료 지원을 받을 수 있으니 별도로 확인해보세요.' }
    ],
    'minwage-check': [
      { q:'상여금도 최저임금 계산에 포함되나요?', a:'2024년 이후 정기상여금과 복리후생비는 전액 최저임금 산입범위에 포함돼요. 다만 식대 등 일부 비과세성 항목의 산입 여부는 세부 기준을 확인해야 해요.' },
      { q:'2027년 최저임금은 얼마인가요?', a:'2027년 최저시급은 10,700원이에요. 주 40시간 기준 월 2,236,300원이고, 2027년 1월 1일부터 이 계산기에도 자동으로 적용돼요.' },
      { q:'수습기간에는 최저임금보다 적게 줘도 되나요?', a:'수습 시작일로부터 3개월 이내에는 최저임금의 90%까지 감액할 수 있지만, 1년 미만 근로계약이거나 단순노무직종이면 감액이 적용되지 않아요.' }
    ],
    'daily-worker-tax': [
      { q:'일용직도 4대보험에 가입해야 하나요?', a:'고용보험과 산재보험은 일용직도 원칙적으로 의무가입 대상이에요. 국민연금·건강보험은 근무일수와 소득 기준에 따라 가입 여부가 달라져요.' },
      { q:'하루 15만원 이하로 받으면 세금이 아예 없나요?', a:'네, 일용근로소득은 1일 15만원까지 근로소득공제가 적용되어 그 이하 금액에는 원천징수세액이 발생하지 않아요.' }
    ]
  };
  const LEGAL_BASIS = {
    salary: '근로기준법 제43조(임금 지급), 국민연금법·국민건강보험법·고용보험법에 따라 4대보험료와 근로소득세가 원천공제됩니다. 소득세는 국세청 근로소득 간이세액표(소득세법 시행령 별표2, 2026.3.1. 시행)를 그대로 적용합니다.',
    insurance: '국민연금법, 국민건강보험법(장기요양보험법 포함), 고용보험법에 따른 근로자 부담분 요율을 적용합니다. 매년 각 공단의 고시로 요율과 상하한액이 변경됩니다.',
    severance: '근로자퇴직급여 보장법 제8조에 따라 계속근로기간 1년에 대해 30일분의 평균임금을 퇴직금으로 지급해야 합니다. 평균임금 산정 기준은 근로기준법 시행령을 따릅니다.',
    'annual-leave': '근로기준법 제60조(연차 유급휴가)에 따라 발생한 연차 중 미사용분은 통상임금 또는 평균임금을 기준으로 수당으로 정산됩니다.',
    'weekly-rest': '근로기준법 제55조(주휴일)에 따라 1주 소정근로시간이 15시간 이상이고 소정근로일을 개근한 근로자에게 유급 주휴일이 부여됩니다.',
    freelance: '소득세법 제127조·제129조에 따라 인적용역 사업소득을 줄 때 원천징수해요. 2026년 12월 31일까지 지급분은 3.3%(소득세 3% + 지방소득세 0.3%), 2027년 1월 1일 이후 지급분은 2.2%(소득세 2% + 지방소득세 0.2%)예요(2026년 12월 2일 국회 통과 소득세법 개정, 재정경제부 공고 제2026-213호). 의료·보건 용역, 보험모집인, 방문판매원, 음료품 배달원은 3.3%를 유지해요. 확정 세액이 아니며 다음 해 종합소득세 신고로 정산돼요.',
    'tax-refund': '소득세법에 따른 종합소득세 신고·납부 의무 및 단순경비율 제도를 기준으로 한 근사 계산입니다. 실제 경비율은 국세청 고시 업종코드를 홈택스에서 확인해야 합니다.',
    'labor-cost': '국민연금법·국민건강보험법·고용보험법·산업재해보상보험법에 따라 사업주는 근로자 부담분 외에 별도의 사업주 부담분 보험료를 납부해야 합니다. 산재보험료율은 한국표준산업분류상 업종별로 상이합니다(근로복지공단 고시).',
    'minwage-check': '최저임금법 제6조에 따라 사용자는 최저임금액 이상의 임금을 지급해야 하며, 위반 시 3년 이하의 징역 또는 2천만원 이하의 벌금에 처해질 수 있습니다. 최저임금 산입범위는 최저임금법 시행규칙에서 정합니다.',
    'daily-worker-tax': '소득세법 제129조 및 제134조에 따라 일용근로소득은 1일 15만원을 공제한 금액에 6% 세율을 적용하고 55% 세액공제 후 원천징수합니다.'
  };
  // 프리랜서(인적용역 사업소득) 원천징수: 소득세·지방소득세 모두 10원 미만 버림, 소득세 1,000원 미만은 소액부징수
  // 세율: 2026.12.31까지 지급분 3%(+지방 0.3%) → 2027.1.1 이후 지급분 2%(+0.2%). 소득세법 개정(2026.12.2 국회 통과, 재정경제부 공고 제2026-213호 정부안).
  //   의료·보건 용역, 보험모집인, 방문판매원, 음료품 배달원은 3% 유지. 기준은 일한 날이 아니라 돈을 받는 날(지급일)
  const FR_Y = new Date(Date.now()+9*3600e3).toISOString().slice(0,10) < '2027-01-01' ? '26' : '27';
  const frRate = v => (v&&v.yr||FR_Y)=='27' ? 0.02 : 0.03;
  const tax33 = (g,r=0.03) => { const it=Math.floor(g*r/10)*10; return it<1000 ? {it:0,lt:0} : {it, lt:Math.floor(it*0.1/10)*10}; };
  const wht33 = (g,r=0.03) => { const t=tax33(g,r); return {g, it:t.it, lt:t.lt, net:g-t.it-t.lt, r}; };
  const rev33 = (net,r=0.03) => { let g=Math.round(net/(1-r*1.1)), t=tax33(g,r);
    if(t.it===0) return {g:net, it:0, lt:0, net, r};
    for(let k=0;k<3&&g-t.it-t.lt!==net;k++){ g+=net-(g-t.it-t.lt); t=tax33(g,r); }
    return {g, it:t.it, lt:t.lt, net, r}; };
  const pct = r => (Math.round(r*1000)/10)+'%';
  const calcs = [
    { id:'salary', label:'연봉·월급 실수령액', title:'연봉·월급 실수령액 계산기', group:'employee', more:[['salary-table','연봉별 실수령액표 (2,000만~1억)'],['c-salary-raise','연봉 인상률 계산기'],['c-bonus-tax','성과급 세금 계산기']],
      fields:[{id:'mode',type:'seg',label:'내가 아는 금액',options:[{value:'y',label:'연봉으로'},{value:'m',label:'월급으로'}]},
        {id:'annual',when:'y',label:'연봉 (세전)',unit:'만원',placeholder:'예: 4000',adj:[-500,-100,100,500],quick:[3000,4000,5000,6000]},
        {id:'monthly',when:'m',label:'월급 (세전)',unit:'만원',placeholder:'예: 300',adj:[-50,-10,10,50],quick:[250,300,400,500],hint:'세금 떼기 전 한 달 급여예요. 식대 같은 비과세 수당도 포함해서 넣어요.'},{id:'nonTaxable',label:'비과세액 (월)',hint:'식대 등 세금을 떼지 않는 수당이에요. 식대는 월 20만원까지 비과세예요.',unit:'만원',placeholder:'예: 20'},{id:'dependents',label:'부양가족 (본인 포함)',unit:'명',placeholder:'예: 1'},{id:'kids',label:'8~20세 자녀',unit:'명',placeholder:'예: 0',hint:'부양가족 수에 들어간 자녀 중 8세 이상 20세 이하인 자녀예요. 연 소득이 100만원을 넘는 자녀는 빼요.'},{id:'sev',when:'y',type:'select',label:'퇴직금',def:'sep',options:[{value:'sep',label:'별도 (연봉÷12)'},{value:'inc',label:'포함 (연봉÷13)'}],hint:'퇴직금 포함 연봉이면 연봉의 13분의 1은 퇴직금으로 쌓이고, 남은 금액을 12달로 나눠 받아요. 근로계약서에서 확인해 보세요.'},{id:'wh',type:'select',label:'매달 떼는 소득세',def:'100',options:[{value:'100',label:'100% (기본)'},{value:'80',label:'80% (매달 덜 떼기)'},{value:'120',label:'120% (매달 더 떼기)'}],hint:'회사에 신청하면 간이세액표 세액의 80%나 120%만 뗄 수 있어요(소득세법 시행령 제194조). 1년 세금은 연말정산에서 똑같이 맞춰져요.'}],
      run(v){
        const byM=v.mode=='m',sev=byM?'sep':v.sev,wh=v.wh=='80'||v.wh=='120'?v.wh:'100',fam=+v.dependents||1,kids=+v.kids||0,nonTax=(+v.nonTaxable||0)*10000;
        const annual=byM?(+v.monthly||0)*10000*12:(+v.annual||0)*10000,R=salNet(annual,nonTax,fam,kids,sev,wh);
        const pc=x=>(Math.round(x*1000)/10).toFixed(1)+'%',man=x=>(x/1e4).toLocaleString()+'만 원';
        const rows=[['월 세전 급여',won(R.gross)]];
        if(sev=='inc')rows.push(['퇴직금 몫 (1년에 연봉÷13)',won(R.sevAmt)],['퇴직금 포함 연봉이라 연봉의 13분의 1은 퇴직금으로 빼고, 나머지를 12달로 나눠 월급을 계산했어요.','']);
        rows.push(['국민연금',won(R.pension)],['건강보험',won(R.health)],['장기요양',won(R.ltc)],['고용보험',won(R.employment)],[wh=='100'?'소득세':`소득세 (간이세액표의 ${wh}%)`,won(R.it)],['지방소득세',won(R.lt)],['공제 합계',won(R.ded)],['월 실수령액',won(R.net)],['연 실수령액',won(R.net*12)]);
        rows.push(['비율',null],['실수령 비율',pc(R.gross?R.net/R.gross:0)],['공제 비율',pc(R.gross?R.ded/R.gross:0)]);
        if(wh!='100'){const d=(R.base+Math.floor(R.base*0.1/10)*10)-(R.it+R.lt),dl=0;rows.push([wh=='80'?`매달 ${won(d+dl)} 덜 떼는 대신 연말정산 때 그만큼 덜 돌려받거나 더 내요. 1년 세금 총액은 같아요.`:`매달 ${won(-(d+dl))} 더 떼고, 연말정산 때 그만큼 더 돌려받아요. 1년 세금 총액은 같아요.`,''])}
        if(annual>0){const step=byM?[-50,-10,10,50]:[-500,-100,100,500];rows.push([byM?'월급이 달라지면':'연봉이 달라지면',null]);
          step.forEach(d=>{const a=byM?annual+d*10000*12:annual+d*10000;if(a<=0)return;const x=salNet(a,nonTax,fam,kids,sev,wh),df=Math.round(x.net-R.net);
            rows.push([`${byM?'월급 '+man(a/12):'연봉 '+man(a)} (${d>0?'+':'−'}${Math.abs(d)}만)`,`${won(x.net)} (${df>=0?'+':'−'}${Math.abs(df).toLocaleString()})`])})}
        return { main: won(R.net)+' / 월', sub:rows, related: RELATED.salary };
      }},
    { id:'salary-compare', label:'연봉 비교', title:'연봉 비교 계산기', group:'employee',
      disclaimerExtra:'두 조건의 부양가족 수는 동일하다고 가정하고 계산해요. 회사별로 비과세 항목 구성이 다르면 A/B의 비과세액을 다르게 입력해서 비교해보세요.',
      fields:[
        {id:'annualA',label:'A사 연봉(세전)',unit:'만원',placeholder:'예: 4000'},
        {id:'nonTaxableA',label:'A사 비과세액(월)',unit:'만원',placeholder:'예: 20'},
        {id:'annualB',label:'B사 연봉(세전)',unit:'만원',placeholder:'예: 4300'},
        {id:'nonTaxableB',label:'B사 비과세액(월)',unit:'만원',placeholder:'예: 20'},
        {id:'dependents',label:'부양가족 수(본인 포함, 공통)',unit:'명',placeholder:'예: 1'}
      ],
      run(v){
        function netOf(annualVal, nonTaxVal){
          const annual=(+annualVal||0)*10000, monthlyGross=annual/12, nonTax=(+nonTaxVal||0)*10000;
          const taxableMonthly=Math.max(monthlyGross-nonTax,0);
          const {pension,health,ltc,employment}=insOf(taxableMonthly);
          const incomeTax=ntsTax(taxableMonthly,+v.dependents||1,0), localTax=Math.floor(incomeTax*0.1/10)*10;
          const netMonthly=monthlyGross-(pension+health+ltc+employment+incomeTax+localTax);
          return { monthlyGross, netMonthly };
        }
        const A = netOf(v.annualA, v.nonTaxableA);
        const B = netOf(v.annualB, v.nonTaxableB);
        const diff = B.netMonthly - A.netMonthly;
        const better = Math.abs(diff) < 1 ? '동일' : (diff>0 ? 'B사' : 'A사');
        return {
          main: better==='동일' ? '두 조건의 월 실수령액이 거의 같아요' : `${better} 조건이 월 ${won(Math.abs(diff))} 더 많아요`,
          sub:[
            ['A사 세전 월급여',won(A.monthlyGross)],['A사 월 실수령액',won(A.netMonthly)],
            ['B사 세전 월급여',won(B.monthlyGross)],['B사 월 실수령액',won(B.netMonthly)],
            ['연간 차이(월×12 근사)',won(Math.abs(diff)*12)]
          ],
          related: RELATED.salary
        };
      }},
    { id:'insurance', label:'4대보험 계산기', title:'4대보험 계산기', group:'employee',
      fields:[{id:'monthly',label:'월 급여(세전)',unit:'만원',placeholder:'예: 300'}],
      run(v){
        const m=(+v.monthly||0)*10000, {pension,health,ltc,employment}=insOf(m);
        return { main: won(pension+health+ltc+employment)+' / 월 공제',
          sub:[['국민연금',won(pension)],['건강보험',won(health)],['장기요양보험',won(ltc)],['고용보험',won(employment)]],
          related: RELATED.insurance };
      }},
    { id:'severance', label:'퇴직금', title:'퇴직금 계산기', group:'employee',
      disclaimerExtra:'1년 이상 일하고 주 15시간 이상 근무했을 때 받아요. 평균임금이 통상임금보다 적으면 통상임금으로 계산해요.',
      fields:[
        {id:'start',type:'date',label:'입사일',def:'2022-03-02'},
        {id:'end',type:'date',label:'퇴직일',def:'2026-11-01',hint:'퇴직일은 마지막 근무일의 다음 날이에요.'},
        {id:'mode',type:'seg',label:'평균임금',options:[{value:'calc',label:'평균임금 계산'},{value:'direct',label:'평균임금 직접 입력'}]},
        {id:'pay3',when:'calc',label:'퇴직 전 3개월 급여 총액',unit:'원',placeholder:'예: 9000000',hint:'기본급과 매달 받는 수당, 연장수당을 모두 더한 세전 금액이에요.'},
        {id:'bonus',when:'calc',label:'1년 상여금 총액',unit:'원',placeholder:'예: 0',hint:'퇴직 전 1년 동안 받은 상여금이에요. 3/12만큼 더해요.'},
        {id:'leave',when:'calc',label:'1년 연차수당',unit:'원',placeholder:'예: 0',hint:'퇴직 전 1년 동안 받은 연차수당이에요. 3/12만큼 더해요.'},
        {id:'daily',when:'direct',label:'1일 평균임금',unit:'원',placeholder:'예: 100000'}
      ],
      run(v){
        if(v.recent3!=null&&!v.start){ // 예전 방식 (퇴사 합계 계산기에서 사용)
          const total3=(+v.recent3||0)*10000, days3_=+v.recentDays||90, years=+v.years||0, months=+v.months||0;
          const avgDaily=total3/days3_, yrs=years+months/12;
          return { main: won(avgDaily*30*yrs), sub:[['1일 평균임금',won(avgDaily)],['근속기간',`${years}년 ${months}개월`]], related: RELATED.severance };}
        const toD=x=>{const m=String(x||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?Date.UTC(+m[1],+m[2]-1,+m[3]):null};
        const a=toD(v.start),b=toD(v.end);if(a==null||b==null||b<=a)return{main:'입사일과 퇴직일을 확인해 주세요',sub:[],related:[]};
        const svc=Math.round((b-a)/864e5),D=days3(v.end);
        const parts=v.mode==='direct'?null:{pay:+v.pay3||0,bon:(+v.bonus||0)*3/12,lv:(+v.leave||0)*3/12};
        const daily=parts?(parts.pay+parts.bon+parts.lv)/D:(+v.daily||0);
        if(!daily)return{main:'급여를 넣어 주세요',sub:[],related:[]};
        const y=Math.floor(svc/365),mo=Math.floor((svc%365)/30.4);
        const rows=[['근속기간',`${svc.toLocaleString()}일 (약 ${y}년 ${mo}개월)`]];
        if(parts){rows.push(['3개월 급여',won(parts.pay)]);if(parts.bon)rows.push(['상여금 × 3/12',won(parts.bon)]);if(parts.lv)rows.push(['연차수당 × 3/12',won(parts.lv)]);rows.push([`1일 평균임금 (÷ ${D}일)`,won(daily)])}
        else rows.push(['1일 평균임금',won(daily)]);
        if(svc<365)return{main:'퇴직금 0원 (1년 미만)',sub:rows,related:RELATED.severance};
        const sev=daily*30*svc/365;rows.push(['계산',`${won(daily)} × 30일 × ${svc}일 ÷ 365`]);
        return { main:`퇴직금 ${won(sev)}`, sub:rows, related: RELATED.severance };
      }},
    { id:'annual-leave', label:'연차수당', title:'연차수당 계산기', group:'employee',
      disclaimerExtra:'통상시급을 정확히 모른다면, 급여명세서의 세전 월급여(기본급+각종 수당 합계, 상여금·비정기수당 제외)를 209로 나눈 값이 근사치예요. 209는 주 40시간 근무 기준 월 평균 소정근로시간(주휴시간 포함)이며, 회사 취업규칙에 따라 실제 통상시급 산정 기준은 다를 수 있어요.',
      fields:[
        {id:'hourlyWage',label:'통상시급',unit:'원',placeholder:'예: 15000',hint:'모르면 [세전 월급여 ÷ 209]로 계산한 값을 넣어보세요. 급여명세서의 월급여(기본급+수당, 상여금 제외) 기준이에요.'},
        {id:'unusedDays',label:'미사용 연차일수',unit:'일',placeholder:'예: 5'}
      ],
      run(v){
        const wage=+v.hourlyWage||0, days=+v.unusedDays||0, allowance=wage*8*days;
        return { main: won(allowance), sub:[['1일 통상임금(8시간 기준)',won(wage*8)],['미사용 연차',days+'일']], related: RELATED['annual-leave'] };
      }},
    { id:'weekly-rest', label:'주휴수당', title:'주휴수당 계산기', group:'employee',
      fields:[{id:'mode',type:'seg',label:'어떻게 계산할까요',options:[{value:'w',label:'주 시간으로'},{value:'c',label:'달력으로 (한 달)'}]},
        {id:'hourly',label:'시급',unit:'원',placeholder:'예: '+RATES.minimumWage},{id:'weeklyHours',when:'w',label:'주당 근무시간',unit:'시간',placeholder:'예: 20'},
        {id:'ym',when:'c',type:'select',label:'계산할 달',def:wcYM(0),options:[-6,-5,-4,-3,-2,-1,0,1,2].map(k=>{const y=wcYM(k);return{value:y,label:`${y.slice(0,4)}년 ${+y.slice(4)}월`}}),onset(v){v.cal='';v.abs=''}},
        {id:'cal',when:'c',type:'wcal',label:'날마다 일한 시간'},
        {id:'ded',when:'c',type:'select',label:'월급에서 떼는 돈',def:'none',options:[{value:'none',label:'안 뗌 (세전)'},{value:'22',label:'2.2% (사업소득)'},{value:'33',label:'3.3% (유지 업종)'},{value:'ins',label:'4대보험'}],hint:'알바는 원래 근로자라 4대보험을 떼는 게 원칙이에요. 사업소득으로 처리하면 2027년 1월 받는 돈부터 2.2%를 떼요.'}],
      run(v){
        const hourly=+v.hourly||0;
        if(v.mode=='c')return wcRun(v,hourly);
        const wh=+v.weeklyHours||0;
        if (wh<15) return { main:'지급 대상 아님', sub:[['주 15시간 미만은 주휴수당 지급 대상이 아니에요','']], related: RELATED['weekly-rest'] };
        const dailyEq=Math.min(wh/5,8), allowance=dailyEq*hourly;
        return { main: won(allowance)+' / 주', sub:[['환산 1일 근무시간',dailyEq.toFixed(1)+'시간'],['주당 근무시간',wh+'시간']], related: RELATED['weekly-rest'] };
      }},
    { id:'freelance', label:'3.3%·2.2% 계산기', title:'프리랜서 3.3%·2.2% 계산기', group:'freelance', dual:true,
      fields:[{id:'yr',type:'seg',label:'돈 받는 날',def:FR_Y,options:[{value:'27',label:'2027년부터 2.2%'},{value:'26',label:'2026년까지 3.3%'},{value:'x',label:'유지 업종 3.3%'}]},
        {id:'contract',label:'계약 금액',unit:'원',placeholder:'0'},{id:'net',label:'실제 수령액',unit:'원',placeholder:'0'}],
      run(v){
        const R=frRate(v),r=wht33(+v.contract||0,R);
        return { main: won(r.net)+' 실수령', sub:[['소득세 '+pct(R),won(r.it)],['지방소득세 '+pct(R/10),won(r.lt)],['계약금액',won(r.g)]], related: RELATED.freelance };
      }},
    { id:'tax-refund', label:'종합소득세 환급 계산기', title:'종합소득세 환급 계산기', group:'freelance',
      disclaimerExtra:'업종별 경비율은 예시값이며 실제 국세청 고시 업종코드·경비율과 다를 수 있어요. 정확한 값은 홈택스에서 확인하세요.',
      fields:[
        {id:'netIncome', label:'작년 한 해 총소득(3.3% 떼고 받은 금액)', unit:'만원', placeholder:'예: 3000'},
        {id:'jobCode', label:'업종 선택', type:'select', options: JOB_TABLE.map((j,i)=>({value:i, label:`${j.name} (경비율 약 ${j.rate}%)`}))},
        {id:'dependents', label:'부양가족 수(본인 포함)', unit:'명', placeholder:'예: 1'}
      ],
      run(v){
        const netReceived=(+v.netIncome||0)*10000;
        const job = JOB_TABLE[+v.jobCode] || JOB_TABLE[JOB_TABLE.length-1];
        const dependents = +v.dependents||1;
        const r = calcTaxRefund(netReceived, job.rate, dependents);
        return {
          main: r.refund>=0 ? won(r.refund)+' 환급 예상' : won(-r.refund)+' 추가납부 예상',
          refund: r.refund,
          customRender: true,
          sub:[
            ['환산 총수입금액(연)', won(r.gross)],
            [`필요경비(${job.name}, ${job.rate}%)`, won(r.expense)],
            ['소득금액', won(r.incomeAmount)],
            ['기본공제(부양가족)', won(r.basicDeduction)],
            ['과세표준', won(r.taxBase)],
            ['산출세액(추정)', won(r.calculatedTax)],
            ['결정세액(소득세+지방소득세, 추정)', won(r.totalTaxDue)],
            ['기납부세액(원천징수 3.3%)', won(r.withheld)]
          ],
          related: RELATED['tax-refund']
        };
      }},
    { id:'labor-cost', label:'인건비 계산기', title:'인건비 계산기', group:'employer',
      disclaimerExtra:'산재보험료율은 업종에 따라 0.6%~18.6%까지 크게 차이나며 여기서는 평균적인 예시값(1.0%)을 사용했어요. 정확한 요율은 근로복지공단 토탈서비스에서 사업장 업종코드로 조회하세요. 고용보험 사업주 부담분(고용안정·직업능력개발사업)도 기업 규모별로 달라 예시값을 반영했어요.',
      fields:[
        {id:'monthlyWage',label:'직원 월 급여(세전, 1인 기준)',unit:'만원',placeholder:'예: 250'},
        {id:'employees',label:'해당 조건 직원 수',unit:'명',placeholder:'예: 1'}
      ],
      run(v){
        const wage=(+v.monthlyWage||0)*10000, emp=Math.max(+v.employees||1,1);
        const I=insOf(wage), pensionEmployer=I.pension, health=I.health, ltc=I.ltc;
        const employmentEmployer=wage*((RATES.employment+0.25)/100);
        const industrialAccident=wage*(1.0/100);
        const totalPerEmployee = wage+pensionEmployer+health+ltc+employmentEmployer+industrialAccident;
        const totalAll = totalPerEmployee*emp;
        return { main: won(totalPerEmployee)+' / 인당 월 총 인건비',
          sub:[
            ['세전 월급여(입력값)',won(wage)],
            [`국민연금(사업주 부담, ${+RATES.pension}%)`,won(pensionEmployer)],
            [`건강보험(사업주 부담, ${RATES.health}%)`,won(health)],
            ['장기요양보험(사업주 부담)',won(ltc)],
            ['고용보험(사업주 부담, 예시)',won(employmentEmployer)],
            ['산재보험(업종별 상이, 예시 1.0%)',won(industrialAccident)],
            ['직원 1인당 월 총 인건비',won(totalPerEmployee)],
            [`${emp}명 기준 월 합계`,won(totalAll)],
            [`${emp}명 기준 연 합계(월×12 근사)`,won(totalAll*12)]
          ],
          related: [] };
      }},
    { id:'minwage-check', label:'최저임금 계산기', title:'최저임금 계산기', group:'employer',
      disclaimerExtra:'식대 등 일부 수당은 최저임금 계산에서 빠질 수 있어요.',
      fields:[
        {id:'mode',type:'seg',label:'어떻게 받나요?',options:[{value:'month',label:'월급으로'},{value:'hour',label:'시급으로'}]},
        {id:'monthlyPay',when:'month',label:'월 급여 총액 (세전, 주휴수당 포함)',unit:'원',placeholder:'예: '+RATES.minimumWage*209},
        {id:'monthlyHours',when:'month',label:'월 근무시간 (유급 주휴시간 포함)',unit:'시간',placeholder:'예: 209',hint:'주 40시간 근무면 보통 월 209시간이에요.'},
        {id:'hourly',when:'hour',label:'내 시급',unit:'원',placeholder:'예: '+RATES.minimumWage}
      ],
      run(v){
        const min=RATES.minimumWage, yr=RATES.minimumWageYear;
        const verdict=d=>d<-0.5?`⚠️ 최저임금보다 시간당 ${won(-d)} 적어요`:`✅ 최저임금 이상이에요${d>=0.5?` (시간당 +${won(d)})`:''}`;
        if(v.mode==='hour'){
          const h=+v.hourly||0; if(h<=0) return {main:'시급을 입력해 주세요',sub:[],related:[]};
          return {main:verdict(h-min),sub:[['내 시급',won(h)],[`${yr}년 최저시급`,won(min)],[`${yr}년 최저 월급(209시간)`,won(min*209)],['주 15시간 이상 일하면 주휴수당은 따로 받아요.','']],related:RELATED['weekly-rest']||[]};
        }
        const pay=+v.monthlyPay||0, hours=+v.monthlyHours||0;
        if(hours<=0) return {main:'월 근무시간을 입력해 주세요',sub:[],related:[]};
        const eff=pay/hours, rows=[['내 월급',won(pay)],['시급으로 바꾸면',won(eff)],[`${yr}년 최저시급`,won(min)],[`${yr}년 최저 월급(209시간)`,won(min*209)]];
        if(Math.abs(hours-209)>0.01) rows.push([`${hours}시간 기준 최저 월급`,won(min*hours)]);
        return {main:verdict(eff-min),sub:rows,related:RELATED['minwage-check']};
      }},
    { id:'daily-worker-tax', label:'일용직 근로소득세', title:'일용직 근로소득세 계산기', group:'employer',
      disclaimerExtra:'일용근로소득세는 동일 고용주에게 3개월(건설공사는 1년) 미만 계속 근로하는 세법상 일용근로자에게 적용되는 계산식이에요. 4대보험(고용·산재보험은 일용직도 의무가입 대상인 경우가 많아요) 공제분은 이 계산에 포함되지 않았습니다.',
      fields:[
        {id:'dailyWage',label:'1일 급여(세전)',unit:'원',placeholder:'예: 150000'},
        {id:'workDays',label:'근무일수',unit:'일',placeholder:'예: 10'}
      ],
      run(v){
        const daily=+v.dailyWage||0, days=Math.max(+v.workDays||1,1);
        const taxableDaily = Math.max(daily-150000,0);
        const calculatedTax = taxableDaily*0.06;
        const credit = calculatedTax*0.55;
        const incomeTax = calculatedTax-credit;
        const localTax = incomeTax*0.1;
        const totalTaxDaily = incomeTax+localTax;
        const netDaily = daily-totalTaxDaily;
        return { main: won(netDaily)+' / 일 실지급액',
          sub:[
            ['1일 급여(세전, 입력값)',won(daily)],
            ['근로소득공제(비과세, 1일)',won(150000)],
            ['과세대상액',won(taxableDaily)],
            ['산출세액(6%)',won(calculatedTax)],
            ['근로소득세액공제(55%)',won(credit)],
            ['소득세',won(incomeTax)],
            ['지방소득세(10%)',won(localTax)],
            ['1일 원천징수세액 합계',won(totalTaxDaily)],
            ['1일 실지급액',won(netDaily)],
            [`${days}일 근무 시 실지급 합계`,won(netDaily*days)],
            [`${days}일 근무 시 원천징수세액 합계`,won(totalTaxDaily*days)]
          ],
          related: RELATED['daily-worker-tax'] };
      }}
  ];
const DATA=window.DATA||{draws:[],pension:[],places:{},config:{}};
const CFG=DATA.config||{};
const fmtEok=n=>{n=Math.round(n||0);const e=Math.floor(n/1e8),m=Math.floor(n%1e8/1e4);return ((e?e+'억 ':'')+(m?m.toLocaleString()+'만':'')).trim()||n.toLocaleString()};
const DRAWS=DATA.draws.map(x=>({r:x[0],date:x[1],d:(+x[1].slice(5,7))+'/'+(+x[1].slice(8,10)),n:x[2],b:x[3],prize:x[4],win:x[5],auto:x[6],man:x[7],semi:x[8],sales:x[9]})).sort((a,b)=>b.r-a.r);
DRAWS.forEach(d=>{d.total=d.win?fmtEok(d.prize*d.win)+'원':'1등 없음';d.per=d.prize?fmtEok(d.prize):'0'});
const PEN=DATA.pension.map(x=>[x[0],x[1].slice(5).replace('-','.'),x[2]+'조 '+x[3],x[4],x[1].replace(/-/g,'.')]).sort((a,b)=>b[0]-a[0]);
const PL=DATA.places||{};
const ymd=s=>s.replace(/-/g,'.');
const TABS=[['calc','','계산기'],['find','','받을 돈'],['guide','','정보'],['lotto','','복권']];
const col=n=>n<=10?'y':n<=20?'b':n<=30?'r':n<=40?'g':'n';
const ball=(n,s='')=>`<span class="ball ${col(n)} ${s}">${n}</span>`;
const balls=(d,s='')=>`<div class="balls">${d.n.map(n=>ball(n,s)).join('')}<span class="plus">+</span>${ball(d.b,s)}</div>`;
function pathOf(t){if(t=='home')return '/';if(t=='calc')return '/calc/';if(t.startsWith('c-'))return '/calc/'+t.slice(2)+'/';if(t=='lotto')return '/lotto/';if(t=='all')return '/lotto/all/';if(t=='lmap')return '/lotto/map/';if(t.startsWith('draw'))return '/lotto/'+t.slice(4)+'/';if(t=='pension')return '/pension/';if(t=='penall')return '/pension/all/';if(t=='guide')return '/blog/';if(t.startsWith('b-'))return '/blog/'+t.slice(2)+'/';if(t.startsWith('l-'))return '/life/'+t.slice(2)+'/';if(t.startsWith('n-'))return '/benefit/'+t.slice(2)+'/';if(t=='gpay')return '/gongmu/pay/';return '/'+t+'/'}
function routeOf(p){const s=(p||'/').replace(/index\.html$/,'').split('/').filter(Boolean);if(!s.length)return 'home';const a=s[0],b=s[1];if(a=='calc')return b?'c-'+b:'calc';if(a=='lotto')return b=='all'?'all':b=='map'?'lmap':b?'draw'+b:'lotto';if(a=='pension')return b=='all'?'penall':'pension';if(a=='blog')return b?'b-'+decodeURIComponent(b):'guide';if(a=='life')return b?'l-'+b:'life';if(a=='benefit'&&b)return 'n-'+b;if(a=='gongmu'&&b=='pay')return 'gpay';return a}
let cur=(typeof window!='undefined'&&window.__ROUTE)||routeOf(typeof location!='undefined'?location.pathname:'/'),pick=new Set,placeF='region',gens=[];
function go(t){location.href=pathOf(t)}
const LOTNOTE=`<div class="lotnote"><div>로또·연금복권 정보는 동행복권 공식 발표 자료 기준이에요.</div><div>만 19세 이상 구매 가능 · 도박 문제 상담 <b>1336</b> (24시간)</div><div>통계와 번호 뽑기는 재미로 보는 정보예요. 당첨 확률을 바꾸지 않아요.</div></div>`;
const A=(t,cls,inner)=>`<a href="${pathOf(t)}"${cls?` class="${cls}"`:''}>${inner}</a>`;
const foot=`<div class="ad-slot" id="ad-foot"></div><footer><div>계산 결과는 참고용 추정치예요. 정확한 금액은 해당 기관에서 확인하세요.</div><nav class="fl">${A('about','','소개')}${A('method','','계산 기준')}${A('contact','','문의')}${A('terms','','이용약관')}${A('privacy','','개인정보처리방침')}</nav><div>© ${new Date().getFullYear()} 받는돈 getdon24.com</div></footer>`;

function lottoWin(){const d=DRAWS[0],m=[...pick];let res='';
 if(m.length===6){const h=m.filter(n=>d.n.includes(n)).length,bo=m.includes(d.b),rk=h==6?'1등':h==5&&bo?'2등':h==5?'3등':h==4?'4등':h==3?'5등':'낙첨';res=`<div class="res"><span>${h}개 일치${bo?' + 보너스':''}</span><b style="color:${rk=='낙첨'?'var(--mute)':'var(--red)'}">${rk}</b></div>`}
 else res=`<p class="note">번호 6개를 누르면 ${d.r}회 결과를 바로 알려 드려요 (${m.length}/6)</p>`;
 return `<section class="hero"><div class="t">제 ${d.r}회 당첨번호 <span>${d.d}</span></div>${balls(d)}<div class="big">${d.total}</div><div class="meta">1등 ${d.win}명 · 1인 ${d.per}원${d.auto!=null?` · 자동 ${d.auto} 수동 ${d.man}${d.semi?` 반자동 ${d.semi}`:''}`:''}</div>${A('draw'+d.r,'more',`${d.r}회 상세 분석 ›`)}<div class="cdw">다음 추첨까지 <span class="cd" id="cd"></span></div></section>
 <h2>로또 실수령액 계산기 <small>당첨금 입력</small></h2>${taxPanel()}
 <h2>지난 회차 <small>최근 5회</small></h2><div class="past">${DRAWS.slice(1,6).map(d=>A('draw'+d.r,'pc',`<p>${d.r}회 · ${d.d}</p>${balls(d,'sm')}`)).join('')}</div>${A('all','btn ghost allbtn','전체 회차 보기 ›')}${foot}`}
function tg(n){pick.has(n)?pick.delete(n):pick.size<6&&pick.add(n);render()}

// ── /lotto/map/ 1등 지도: 시·도 → 시·군·구. 경계는 src/map-kr.json(통계청 2013 경계 가공) ──
let mapG='',mapU='';
const MLBL={'경기':[30,-38],'인천':[-22,10],'서울':[0,2],'충북':[26,-22],'세종':[-8,0],'대전':[4,6],'대구':[2,8],'경북':[8,-14],'울산':[10,-4],'부산':[8,6]};
function mapPick(g,u){mapG=g||'';mapU=u||'';render();if(u){const e=document.getElementById('lmsel');if(e)e.scrollIntoView({block:'nearest',behavior:'smooth'})}}
let mapLoading=0;
function loadMap(){if(DATA.lmap||mapLoading||typeof document=='undefined'||window.__PRERENDER)return;mapLoading=1;const sc=document.createElement('script');sc.src=(DATA.config&&DATA.config.mapJs)||'/assets/data-map.js';sc.onload=()=>render();sc.onerror=()=>{mapLoading=2;render()};document.head.appendChild(sc)}
function lottoMap(embed){const M=DATA.lmap;if(!M){if(embed){setTimeout(loadMap);return `<div class="mapload">${mapLoading==2?'지도를 불러오지 못했어요. '+A('lmap','','지도 페이지에서 보기 ›'):'지도를 불러오는 중이에요…'}</div>`}return `<h1 class="h1">로또 1등 지도</h1><p class="note">지도를 불러오지 못했어요.</p>${foot}`}
 const G=M.geo,last=(PL.latest||{}).r,esc=t=>String(t).replace(/'/g,"\\'");
 const byU=new Map(M.u.map(x=>[x[0]+'|'+x[1],x])),gsum=new Map,glast=new Map;
 for(const x of M.u){gsum.set(x[0],(gsum.get(x[0])||0)+x[2]);if(x[3]==last)glast.set(x[0],1)}
 const scale=vals=>{const v=[...vals].filter(n=>n>0).sort((a,b)=>a-b),q=f=>v.length?v[Math.min(v.length-1,Math.floor(v.length*f))]:0,t=[q(.2),q(.4),q(.6),q(.8)];return n=>n<=0?0:1+t.filter(x=>n>x).length};
 const total=M.u.reduce((a,x)=>a+x[2],0),pick=(g,u)=>`tabindex="0" role="button" onclick="mapPick('${esc(g)}'${u?`,'${esc(u)}'`:''})" onkeydown="if(event.key=='Enter')mapPick('${esc(g)}'${u?`,'${esc(u)}'`:''})"`;let svg,list,vb,title;
 if(!mapG){const lv=scale(G.g.map(g=>gsum.get(g[0])||0));vb=`${G.W*.17} -4 ${G.W*.78} ${G.H+8}`;title='전국';
  svg=G.g.map(([g,d])=>{const n=gsum.get(g)||0;return `<path d="${d}" class="lv${lv(n)}" ${pick(g)} aria-label="${g} 1등 ${n}건"><title>${g} ${n.toLocaleString()}건</title></path>`}).join('')
   +G.g.map(([g,d,c0])=>{const o=MLBL[g]||[0,0],c=[c0[0]+o[0],c0[1]+o[1]];return `<text x="${c[0]}" y="${c[1]}" class="ml mlg">${g}<tspan x="${c[0]}" dy="12">${(gsum.get(g)||0).toLocaleString()}</tspan></text>${glast.has(g)?`<circle cx="${c[0]}" cy="${c[1]-14}" r="3.6" class="mdot"/>`:''}`}).join('');
  list=[...gsum.entries()].sort((a,b)=>b[1]-a[1]).map(([g,n])=>[g,'',n,glast.has(g)])}
 else{const gb=(G.g.find(x=>x[0]==mapG)||[0,0,0,[0,0,G.W,G.H]])[3],pad=Math.max(gb[2],gb[3])*.06;vb=`${gb[0]-pad} ${gb[1]-pad} ${gb[2]+pad*2} ${gb[3]+pad*2}`;title=mapG;
  const us=G.u.filter(x=>x[0]==mapG),lv=scale(us.map(x=>(byU.get(x[0]+'|'+x[1])||[])[2]||0)),fs=Math.max(gb[2],gb[3])/34;
  svg=us.map(([g,u,d])=>{const n=(byU.get(g+'|'+u)||[])[2]||0;return `<path d="${d}" class="lv${lv(n)}${u==mapU?' on':''}" style="stroke-width:${(u==mapU?fs/5:fs/12).toFixed(2)}" ${pick(g,u)} aria-label="${u} 1등 ${n}건"><title>${u} ${n}건</title></path>`}).join('')
   +us.map(([g,u,d,c,wh])=>{const x=byU.get(g+'|'+u),nm=u.replace(/^광주 /,''),fit=!wh||(wh[0]>fs*nm.length*.95&&wh[1]>fs*1.6);return `${fit?`<text x="${c[0]}" y="${c[1]}" class="ml" style="font-size:${fs.toFixed(2)}px;stroke-width:${(fs/4).toFixed(2)}px">${nm}</text>`:''}${x&&x[3]==last?`<circle cx="${c[0]}" cy="${(c[1]-fs*1.2).toFixed(1)}" r="${(fs/2.6).toFixed(2)}" class="mdot"/>`:''}`}).join('');
  list=us.map(([g,u])=>{const x=byU.get(g+'|'+u);return [g,u,x?x[2]:0,!!(x&&x[3]==last)]}).sort((a,b)=>b[2]-a[2])}
 const mx=Math.max(1,...list.map(x=>x[2]));
 const rows=list.map(([g,u,n,l])=>`<button type="button" class="mrow${u&&u==mapU?' on':''}" onclick="mapPick('${esc(g)}'${u?`,'${esc(u)}'`:''})"><span class="nm">${l?'<i class="mdot2"></i>':''}${u||g}</span><span class="bar"><i style="width:${n/mx*100}%"></i></span><b>${n.toLocaleString()}</b></button>`).join('');
 const sel=mapU&&byU.get(mapG+'|'+mapU);
 const selHtml=mapU?`<section class="cardx" id="lmsel"><h2>${mapU} 1등 판매점 <small>${sel?sel[2]:0}건${sel?` · 마지막 ${sel[3]}회`:''}</small></h2>${sel&&sel[4].length?sel[4].map((t,i)=>`<div class="it"><span class="rk">${i+1}</span><span class="nm">${t[0]}</span><span class="ad one">${t[1]}</span><span class="num">${t[2]}회</span></div>`).join(''):'<p class="note">이 기간에는 1등이 나온 판매점이 없어요.</p>'}${sel&&sel[4].length>=10?'<p class="note">1등이 많이 나온 10곳까지 보여 드려요.</p>':''}</section>`:'';

 const crumb=`<nav class="mcrumb">${embed?'':A('lotto','','‹ 복권')}<button type="button" class="${mapG?'':'on'}" onclick="mapPick()">전국</button>${mapG?`<span>›</span><button type="button" class="${mapU?'':'on'}" onclick="mapPick('${esc(mapG)}')">${mapG}</button>`:''}${mapU?`<span>›</span><b>${mapU}</b>`:''}</nav>`;
 const svgH=`<svg class="kmap" viewBox="${vb}" role="img" aria-label="${title} 로또 1등 지도">${svg}</svg><div class="mleg"><span>적음</span>${[1,2,3,4,5].map(i=>`<i class="lv${i}"></i>`).join('')}<span>많음</span><span class="mlast"><i class="mdot2"></i>${last}회 1등</span></div>`;
 if(embed){const top=sel&&sel[4].length?`<p class="hct" id="lmsel" style="margin-top:14px">${mapU} 1등 판매점 · ${sel[2]}건</p>${sel[4].slice(0,5).map((t,i)=>`<div class="it"><span class="rk">${i+1}</span><span class="nm">${t[0]}</span><span class="ad one">${t[1]}</span><span class="num">${t[2]}회</span></div>`).join('')}${A('lmap','mbig2','시·군·구 순위와 판매점 더 보기 ›')}`:mapU?'<p class="note">이 기간에는 1등이 나온 판매점이 없어요.</p>':'';
  return `<p class="msub">지도는 ${PL.from}~${PL.to}회 1등 ${total.toLocaleString()}건을 모은 거예요. 노란 점이 이번 회차 1등이 나온 곳이에요.</p>${crumb}${svgH}<p class="note">${mapG?'지역을 누르면 그곳 1등 판매점이 나와요.':'시·도를 누르면 시·군·구 지도로 들어가요.'}</p>${top}`}
 return `<h1 class="h1">로또 1등 지도</h1><p class="lsub">${PL.from}~${PL.to}회 1등 ${total.toLocaleString()}건 · 인터넷 판매 제외</p>
 ${crumb}
 <div class="mapw"><section class="cardx" id="lmapc">${svgH}
 <p class="note">${mapG?'지역을 누르면 그곳 1등 판매점이 나와요.':'시·도를 누르면 시·군·구 지도로 들어가요.'}</p></section>
 <div class="mside">${selHtml}<section class="cardx"><h2>${title} 1등 순위 <small>${mapG?'시·군·구':'시·도'}</small></h2><div class="mlist">${rows}</div></section></div></div>
 <p class="note" style="margin-top:12px">동행복권 1등 배출점 기록을 주소로 묶었어요. 판매점이 많은 지역에서 1등도 많이 나와요. 통계는 재미로 보는 정보이고, 명당이 당첨 확률을 높이지는 않아요. 경계는 통계청 2013년 시·군·구 경계를 가공했고, 그 뒤 바뀐 행정구역(인천 구 개편, 군위군 대구 편입 등)은 예전 경계에 맞춰 묶었어요.</p>${foot}`}
function place(){const L=PL.latest||{r:0,rows:[]},REG=PL.regions||[],TOP=PL.top||[],seg=`<div class="seg">${[['region','시도별 1등'],['top','명당 순위']].map(([k,l])=>`<button class="${placeF==k?'on':''}" onclick="placeF='${k}';render()">${l}</button>`).join('')}</div>`;
 const tag=m=>`<span class="tag ${m=='수동'?'m':m=='반자동'?'s':''}">${m}</span>`;
 const st=`<h2>${L.r}회 1등 판매점 <small>1등 ${L.games}건</small></h2>${lottoMap(1)}<p class="hct" style="margin-top:16px">${L.r}회 1등 판매점</p>${L.rows.map(s=>`<div class="it"><span class="nm">${s[0]}${s[3]>1?` ×${s[3]}`:''}</span><span class="ad one">${s[1]}</span>${tag(s[2])}</div>`).join('')}`;
 const mx=REG.length?REG[0][1]:1;
 if(placeF=='region')return st+`<h2>지역별 1등 <small>${PL.from}~${PL.to}회 · ${(PL.total||0).toLocaleString()}건</small></h2>${seg}<p class="note"><span class="dot"></span> ${L.r}회 1등 나온 지역 · 인터넷 판매 제외</p>${REG.map(r=>`<div class="rg"><span>${r[2]?'<span class="dot"></span>':''}</span><span class="nm">${r[0]}</span><div class="bar"><i style="width:${r[1]/mx*100}%"></i></div><b>${r[1].toLocaleString()}</b></div>`).join('')}${foot}`;
 return st+`<h2>명당 순위 TOP ${TOP.length} <small>1등 횟수</small></h2>${seg}${TOP.map((t,i)=>`<div class="it"><span class="rk">${i+1}</span><span class="nm">${t[0]}</span><span class="ad one">${t[1]}</span><span class="num">${t[2]}회</span></div>`).join('')}<p class="note" style="margin-top:8px">${PL.from}회부터 동행복권 1등 배출점 기록 기준이에요. 인터넷 판매는 뺐어요. 명당이 당첨 확률을 높이지는 않아요.</p>${foot}`}

function gen(){const c={};DRAWS.slice(0,10).forEach(d=>d.n.forEach(n=>c[n]=(c[n]||0)+1));const hot=Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,6).map(e=>+e[0]);const cold=Array.from({length:45},(_,i)=>i+1).filter(n=>!c[n]);
 return `<h2>번호 뽑기</h2><div class="panel"><div class="btns"><button class="btn" onclick="mk('rand')">랜덤 5게임</button><button class="btn ghost" onclick="mk('hot')">자주 나온 수 섞기</button></div>${gens.map((g,i)=>`<div class="gl"><em>${'ABCDE'[i]}</em><div class="balls" style="margin:0;gap:3px">${g.map(n=>ball(n,'sm')).join('')}</div></div>`).join('')||'<p class="note">버튼을 누르면 번호 5줄이 나와요</p>'}</div>
 <h2>최근 10회 통계</h2><div class="panel"><p class="note">많이 나온 번호</p><div class="balls" style="justify-content:flex-start;margin:0;gap:3px">${hot.map(n=>ball(n,'sm')).join('')}</div><p class="note">안 나온 번호 ${cold.length}개</p><div style="display:flex;flex-wrap:wrap;gap:3px">${cold.map(n=>ball(n,'sm')).join('')}</div></div>${foot}`}
function mk(t){const c={};DRAWS.slice(0,10).forEach(d=>d.n.forEach(n=>c[n]=(c[n]||0)+1));gens=[];for(let g=0;g<5;g++){const s=new Set;if(t=='hot'){const h=Object.keys(c).filter(k=>c[k]>1).map(Number);while(s.size<3)s.add(h[Math.floor(Math.random()*h.length)])}while(s.size<6)s.add(1+Math.floor(Math.random()*45));gens.push([...s].sort((a,b)=>a-b))}render()}

const PR=[['1등+2등 4장','combo',0,0],['1등','월',7e6,240],['2등·보너스','월',1e6,120],['3등','일시',1e6,1],['4등','일시',1e5,1],['5등','일시',5e4,1]];let pr=0;
function penCalc(){if(PR[pr][1]=='combo')return penCombo();const [n,k,g,m]=PR[pr],tx=k=='월'?Math.floor(g*.22):0,net=g-tx;const r=(a,b,st='')=>`<div class="res"><span>${a}</span><b ${st}>${b}</b></div>`;
 return `<div class="seg" style="flex-wrap:wrap">${PR.map((p,i)=>`<button class="${i==pr?'on':''}" style="flex:1 0 30%" onclick="pr=${i};render()">${p[0]}</button>`).join('')}</div>`
 +(k=='월'?r('매달 당첨금',W(g))+r('세금 22% (소득세 20% + 지방세 2%)','− '+W(tx))+`<div style="border-top:2px solid var(--fg)"></div>`+r('매달 실수령액',W(net),'style="font-size:20px;color:var(--navy)"')+r(`${m/12}년 동안 받는 총액`,W(net*m))+r('세금 총액',W(tx*m))
  :r('당첨금',W(g))+r('세금','0원 (200만원 이하 비과세)')+r('실수령액',W(g),'style="font-size:20px;color:var(--navy)"'))}
function penCombo(){const r=(a,b,st='')=>`<div class="res"><span>${a}</span><b ${st}>${b}</b></div>`,hr=w=>`<div style="border-top:${w}px solid var(--fg)"></div>`;
 const n1=7e6-Math.floor(7e6*.22),n2=1e6-Math.floor(1e6*.22),a=n1+n2*4;
 return `<div class="seg" style="flex-wrap:wrap">${PR.map((p,i)=>`<button class="${i==pr?'on':''}" style="flex:1 0 30%" onclick="pr=${i};render()">${p[0]}</button>`).join('')}</div>
 <p class="note">같은 번호를 1~5조 모두 사서(5장) 1등이 되면, 나머지 4장은 조만 달라서 자동으로 2등이에요.</p>
 <b>처음 10년 (1~120개월)</b>${r('1등 매달 700만 − 세금 22%',W(n1))}${r('2등 4장 × (100만 − 세금 22%)',W(n2*4))}${hr(2)}${r('매달 실수령액',W(a),'style="font-size:20px;color:var(--navy)"')}
 <b style="margin-top:6px">다음 10년 (121~240개월)</b>${r('1등만 계속',W(n1))}${hr(2)}${r('매달 실수령액',W(n1),'style="font-size:18px;color:var(--navy)"')}
 <b style="margin-top:6px">20년 합계</b>${r('1등 546만 × 240개월',W(n1*240))}${r('2등 312만 × 120개월',W(n2*4*120))}${hr(2)}${r('총 실수령액',W(n1*240+n2*4*120),'style="font-size:20px;color:var(--navy)"')}${r('세금 총액',W(7e6*.22*240+1e6*.22*4*120))}`}
function pension(){const p=PEN[0],[jo,num]=[p[2].split('조')[0],p[2].split(' ')[1]];
 return lotSwitch('pension')+`<section class="hero"><div class="t">제 ${p[0]}회 연금복권720+ <span>${p[1]}</span></div><div class="balls"><span class="ball jo">${jo}<small>조</small></span>${num.split('').map((c,k)=>`<span class="ball ${['r','y','b','g','pu','n'][k]}">${c}</span>`).join('')}</div><div class="meta" style="margin-top:12px">1등 월 700만원 × 20년 · 매주 목요일 19:05 추첨</div><div class="cdw">다음 추첨까지 <span class="cd" id="cdp"></span></div></section>
 <h2>연금복권 실수령액 <small>등수 선택</small></h2><div class="panel">${penCalc()}<p class="note">연금형은 매달 받는 금액에 22%가 붙어요. 1등은 20년, 2등과 보너스는 10년 동안 받아요.</p></div><h2>지난 회차 <small>최근 5회</small></h2>${PEN.slice(1,6).map(p=>`<div class="pen"><span><strong>${p[0]}회</strong><small>${p[1]}</small></span><b>${p[2]}</b></div>`).join('')}${A('penall','btn ghost allbtn','전체 회차 보기 ›')}${foot}`}

let amtV=String((DRAWS[0]&&DRAWS[0].prize)||1881025430);
const W=v=>Math.floor(v).toLocaleString()+'원';
function calc(a){if(a<=2e6)return{free:1,base:a,lo:0,hi:0,inc:0,loc:0,tot:0,net:a,rate:0};
 const base=a-1000,lo=Math.min(base,3e8),hi=Math.max(base-3e8,0),inc=Math.floor((lo*.2+hi*.3)/10)*10,loc=Math.floor(inc*.1/10)*10,tot=inc+loc;
 return{base,lo,hi,inc,loc,tot,net:a-tot,rate:tot/a*100}}
function breakdown(a){const c=calc(a);
 if(c.free)return `<div class="res"><span>세금</span><b>0원</b></div><div class="res"><span>실수령액</span><b style="font-size:20px;color:var(--navy)">${W(a)}</b></div><p class="note">200만원 이하라 세금이 없어요 (5등·4등·3등 대부분).</p>`;
 const r=(k,v,s='')=>`<div class="res"><span>${k}</span><b ${s}>${v}</b></div>`;
 return r('당첨금',W(a))+r('① 구입비 공제','− 1,000원')+r('과세 대상',W(c.base))
 +`<div style="border-top:1px solid var(--line)"></div>`
 +r('② 소득세 3억까지 × 20%',W(c.lo*.2))+(c.hi?r('③ 소득세 3억 초과분 × 30%',W(c.hi*.3)):'')
 +r('④ 지방소득세 (소득세 × 10%)',W(c.loc))+r('세금 합계','− '+W(c.tot))
 +`<div style="border-top:2px solid var(--fg)"></div>`
 +r('실수령액',W(c.net),'style="font-size:20px;color:var(--navy)"')+r('실효세율',c.rate.toFixed(1)+' %')}
function taxPanel(){const a=+amtV.replace(/\D/g,'')||0;return `<div class="panel"><input id="amt" inputmode="numeric" value="${a.toLocaleString()}" oninput="amtV=this.value;upd()" aria-label="당첨금 (세금 떼기 전)"><div class="btns">${DRAWS[0]?`<button class="btn ghost" onclick="setA(${DRAWS[0].prize})">${DRAWS[0].r}회 1등</button>`:''}<button class="btn ghost" onclick="setA(5e7)">5천만</button><button class="btn ghost" onclick="setA(15e5)">150만</button></div><div id="bd" style="display:grid;gap:10px">${breakdown(a)}</div></div><button class="btn ghost" style="width:100%;margin-top:8px" onclick="go('b-lotto-tax-guide')">계산 방법 자세히 보기 ›</button>`}









function setA(v){amtV=String(v);render()}
function upd(){document.getElementById('bd').innerHTML=breakdown(+amtV.replace(/\D/g,'')||0)}

let boardF='전체';
function draw(r){const i=DRAWS.findIndex(d=>d.r==r);if(i<0)return allDraws();const d=DRAWS[i],p=DRAWS[i+1],n=d.n,sum=n.reduce((a,b)=>a+b,0),odd=n.filter(x=>x%2).length;
 const bands=[[1,10],[11,20],[21,30],[31,40],[41,45]].map(([a,b])=>n.filter(x=>x>=a&&x<=b).length);
 let runs=0;for(let k=1;k<6;k++)if(n[k]==n[k-1]+1)runs++;const rep=p?n.filter(x=>p.n.includes(x)):[];
 const empty=['1번대','10번대','20번대','30번대','40번대'].filter((_,k)=>!bands[k]);
 return `<div class="crumb">${A('lotto','','로또')} › ${d.r}회</div><h1 class="h1">로또 ${d.r}회 당첨번호</h1><p class="note">${ymd(d.date)} 추첨</p>${balls(d)}
 <h2>1등 당첨금</h2><div class="panel kv"><span>1등 총 당첨금</span><b>${d.total}</b><span>1등 당첨자</span><b>${d.win}명${d.auto!=null?` (자동 ${d.auto} · 수동 ${d.man}${d.semi?` · 반자동 ${d.semi}`:''})`:''}</b><span>1인당</span><b>${d.per}원</b>${d.sales?`<span>총 판매금액</span><b>${fmtEok(d.sales)}원</b>`:''}</div>
 <h2>번호 분석</h2><div class="panel kv"><span>번호 합계</span><b>${sum}</b><span>홀 : 짝</span><b>${odd} : ${6-odd}</b><span>연속 번호</span><b>${runs}쌍</b><span>구간 분포</span><b>${bands.join(' · ')}</b><span>직전 회차와 겹친 수</span><b>${rep.length?rep.join(', '):'없음'}</b></div>
 <div class="art" style="margin-top:12px"><p>${d.r}회 당첨번호의 합은 ${sum}이고, 홀수 ${odd}개와 짝수 ${6-odd}개가 나왔어요. ${runs?`연속 번호가 ${runs}쌍 들어 있어요. `:''}${empty.length?`${empty.join(', ')} 번호는 하나도 나오지 않았어요. `:''}${p?`직전 ${p.r}회와 ${rep.length?rep.join(', ')+'번이 겹쳤어요':'겹치는 번호가 없었어요'}.`:''}</p></div>
 ${PL.latest&&d.r==PL.latest.r?`<h2>1등 판매점 <small>1등 ${PL.latest.games}건</small></h2>${PL.latest.rows.map(s=>`<div class="it"><span class="nm">${s[0]}${s[3]>1?` ×${s[3]}`:''}</span><span class="ad one">${s[1]}</span><span class="tag ${s[2]=='수동'?'m':s[2]=='반자동'?'s':''}">${s[2]}</span></div>`).join('')}`:''}
 <a class="ext" href="https://www.dhlottery.co.kr/lt645/result" target="_blank" rel="noopener">동행복권 공식 결과 확인하기 ↗</a>
 <div class="pn">${p?A('draw'+p.r,'',`‹ ${p.r}회`):'<span></span>'}${i>0?A('draw'+DRAWS[i-1].r,'',`${DRAWS[i-1].r}회 ›`):''}</div>${foot}`}
const PAGES={about:['소개',`<p>받는돈(getdon24.com)은 세금과 공제를 떼고 실제로 손에 들어오는 돈을 계산해 주는 한국어 사이트예요. 월급, 프리랜서 3.3%, 퇴직금, 주휴수당처럼 "얼마를 받게 되지?"가 궁금한 분이 숫자만 넣고 바로 확인할 수 있게 만들었어요.</p><h3>무엇을 제공하나요</h3><ul><li>계산기: 연봉 실수령액, 4대보험, 퇴직금, 연차수당, 주휴수당, 3.3% 계산, 종합소득세 환급, 인건비, 최저임금, 일용직 세금, 카드 수수료, 쪼개기 고용, 로또·연금복권 세금</li><li>정보 게시판: 계산기에 넣은 숫자가 어디서 나오는지, 어떤 점을 조심해야 하는지 풀어 쓴 글</li><li>로또 6/45·연금복권720+ 당첨 결과와 당첨금 실수령액 계산</li></ul><h3>글과 계산기를 만드는 방식</h3><p>글은 AI 도구의 도움을 받아 쓰고 있어요. 글에 나오는 계산 예시는 사이트 계산기로 다시 계산해 숫자를 맞춰요. 법령·세율·보험료율은 공식 자료나 이를 인용한 자료로 확인한 내용만 담고, 확실하지 않은 부분은 "확인 필요"라고 적어요. 계산에 쓴 기준은 <a href="/method/">계산 기준과 출처</a>에서 볼 수 있어요.</p><h3>정정 요청</h3><p>잘못된 숫자나 설명을 발견하면 <a href="/contact/">문의</a>로 알려 주세요. 확인한 뒤 고치고, 글 아래에 확인한 날짜를 남겨요.</p><h3>공식 기관과의 관계</h3><p>받는돈은 국세청, 국민연금공단, 국민건강보험공단, 고용노동부, 동행복권과 관계없는 개인 운영 정보 사이트예요. 복권을 팔거나 당첨금을 지급하지 않아요. 로또와 연금복권 번호·당첨금은 동행복권이 공개한 자료를 받아 보여 드리고, 통계와 번호 뽑기는 재미로 보는 정보예요.</p><h3>광고</h3><p>지금 이 사이트에는 광고가 없어요. 앞으로 광고를 달게 되면 본문과 구분해서 표시하고, <a href="/privacy/">개인정보처리방침</a>에 먼저 알릴게요.</p>`],
contact:['문의',`<p>잘못된 계산이나 설명, 추가했으면 하는 계산기, 제휴·기타 문의는 메일로 보내 주세요.</p><p><b style="user-select:all">${CFG.email||''}</b></p><p class="note">메일 주소를 길게 눌러 복사할 수 있어요.</p><h3>정정 요청은 이렇게 보내 주세요</h3><ul><li>문제가 있는 페이지 주소</li><li>어느 부분이 어떻게 다른지, 알고 계신 근거(공식 안내 페이지 등)</li></ul><p>확인한 결과 잘못이 맞으면 계산기나 글을 고치고 확인한 날짜를 남겨요. 모든 문의에 답장을 약속하지는 못하지만 내용은 꼼꼼히 읽어요.</p><h3>세금·노무 상담은 하지 않아요</h3><p>개인별 세금 신고, 노무 분쟁은 국세청 국세상담센터(126), 고용노동부 1350 상담센터처럼 공식 상담 창구나 전문가에게 문의해 주세요.</p>`],
privacy:['개인정보처리방침',`<p>받는돈(getdon24.com, 이하 "사이트")은 회원가입이 없고, 이름·연락처 같은 개인정보를 직접 받지 않아요. 아래는 2026년 11월 26일 현재 사이트에서 실제로 일어나는 일이에요.</p><h3>입력한 숫자</h3><p>계산기에 넣은 연봉, 시급 같은 숫자는 이용자의 브라우저 안에서만 계산돼요. 서버로 보내거나 저장하지 않아요. 최근 쓴 계산기 목록(계산기 이름만)은 이용자 브라우저의 저장공간(localStorage)에만 남고, 브라우저 설정에서 지울 수 있어요. 지원금 진단에서 "결과 공유하기"를 누르면 고른 답만 링크 주소에 담겨요.</p><h3>자동으로 처리되는 정보</h3><p>사이트는 Cloudflare Pages로 제공돼요. 페이지를 불러올 때 Cloudflare 서버가 접속 IP 주소, 브라우저 종류 같은 일반적인 접속 기록을 처리할 수 있어요. 운영자는 이 기록으로 개인을 식별하려 하지 않아요. 화면 글꼴은 jsDelivr(CDN)에서 불러오기 때문에 이때도 접속 정보가 jsDelivr로 전달될 수 있어요.</p><h3>방문 분석</h3><p>어떤 페이지가 많이 읽히는지 보려고 Cloudflare Web Analytics를 써요. 쿠키를 쓰지 않고, 페이지 조회 수·방문 경로처럼 개인을 알아볼 수 없는 합계 통계만 운영자에게 보여 줘요.</p><h3>쿠키</h3><p>사이트는 스스로 쿠키를 만들지 않아요. 현재 광고는 쓰지 않아요.</p><h3>문의 메일</h3><p>문의 주소(${CFG.email||''})로 온 메일은 Cloudflare 이메일 전달 기능을 거쳐 운영자의 메일함으로 전달돼요. 보내 주신 이름, 메일 주소, 내용은 문의에 답하고 정정하는 데에만 쓰고, 처리에 필요한 동안만 보관해요.</p><h3>앞으로 광고·분석 도구를 쓰게 되면</h3><p>Google 애드센스나 다른 분석 도구를 도입하면 이 방침을 먼저 고치고 알려요. Google을 포함한 제3자 광고 사업자는 쿠키로 이용자의 이전 방문 기록을 바탕으로 광고를 보여 줄 수 있어요. 맞춤 광고는 <a href="https://adssettings.google.com" target="_blank" rel="noopener">Google 광고 설정</a>에서 끌 수 있고, Google이 광고 파트너 사이트의 정보를 쓰는 방법은 <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">Google 안내</a>에서 볼 수 있어요. 동의가 필요한 지역의 이용자에게는 동의 절차를 먼저 적용해요.</p><h3>이용자의 권리</h3><p>사이트가 가진 개인정보(문의 메일 등)의 열람·삭제를 원하면 문의 메일로 요청해 주세요.</p><h3>아동</h3><p>사이트는 만 14세 미만 아동을 대상으로 하지 않아요.</p><h3>시행일</h3><p>2026년 10월 24일</p>`],
terms:['이용약관·면책',`<p>이 약관은 받는돈(getdon24.com, 이하 "사이트") 이용에 적용돼요. 사이트를 이용하면 아래 내용에 동의한 것으로 봐요.</p><h3>서비스</h3><p>사이트는 계산기와 정보글을 무료로 제공해요. 회원가입이나 결제는 없어요.</p><h3>계산 결과는 참고용이에요</h3><p>계산기와 글의 숫자는 공개된 요율·공식으로 계산한 추정치예요. 회사의 급여 규정, 공제 항목, 개인 사정, 법령 개정에 따라 실제 금액은 달라져요. 세금 신고나 계약처럼 중요한 결정은 국세청, 4대보험 공단, 고용노동부의 공식 안내나 전문가의 확인을 거쳐 주세요.</p><h3>책임의 한계</h3><p>운영자는 정확한 정보를 위해 노력하지만 모든 내용이 항상 최신이거나 정확하다고 보증하지 않아요. 사이트 정보를 따라 내린 결정의 결과에 대해서는 법이 허용하는 범위에서 책임지지 않아요.</p><h3>복권 정보</h3><p>사이트는 복권을 팔거나 당첨금을 지급하지 않아요. 당첨 번호와 당첨금은 동행복권 공식 발표가 기준이에요. 복권은 만 19세 이상만 살 수 있고, 도박 문제는 1336(24시간)에서 상담할 수 있어요.</p><h3>저작권</h3><p>사이트의 글과 화면의 저작권은 운영자에게 있어요. 출처를 밝힌 짧은 인용은 괜찮지만, 글 전체를 그대로 옮겨 게시하는 것은 허락 없이 할 수 없어요.</p><h3>외부 링크</h3><p>사이트에는 공식 기관 등 외부 사이트로 가는 링크가 있어요. 외부 사이트의 내용은 운영자가 관리하지 않아요.</p><h3>정정과 약관 변경</h3><p>잘못된 내용은 <a href="/contact/">문의</a>로 알려 주세요. 약관을 바꾸면 이 페이지에 날짜와 함께 반영해요.</p><h3>시행일</h3><p>2026년 10월 24일</p>`],
method:['계산 기준과 출처',`<p>받는돈 계산기가 쓰는 요율과 공식이에요. 2026년 10월 24일 기준으로 정리했고, 값이 바뀌면 계산기와 이 페이지를 함께 고쳐요.</p><h3>4대보험 근로자 부담 (${RATES.year}년)</h3><div class="kv"><span>국민연금</span><b>${+RATES.pension}% (노사 합계 ${RATES.pTot}%)</b><span>건강보험</span><b>${RATES.health}% (노사 합계 7.19%)</b><span>장기요양보험</span><b>건강보험료의 ${RATES.ltc.toFixed(2)}% (노사 절반씩)</b><span>고용보험</span><b>${RATES.employment.toFixed(1)}% (실업급여분, 노사 합계 ${RATES.eTot}%)</b></div><p class="note" style="margin-top:8px">출처: 국민연금공단, 국민건강보험공단, 고용노동부 안내를 정리한 자료로 확인했어요. 국민연금은 기준소득월액 상한·하한이 있어 월급이 아주 높거나 낮으면 달라져요.</p><h3>연봉 실수령액</h3><p>월급 = 연봉 ÷ 12에서 비과세액(식대 등)을 뺀 금액에 위 요율을 곱해 보험료를 구해요. 소득세는 국세청 홈택스에서 받은 근로소득 간이세액표(2026년 3월 1일 시행판)를 그대로 찾아 써요. 월급 1,000만원이 넘으면 표에 적힌 계산식을 쓰고, 8~20세 자녀 수만큼 정해진 금액(1명 20,830원, 2명 45,830원, 3명부터 1명당 33,330원 추가)을 빼요. 회사가 80%·120% 원천징수를 고른 경우는 달라질 수 있어요.</p><h3>3.3% 계산</h3><p>사업소득 원천징수는 소득세 3%(소득세법 제129조)와 그 10%인 지방소득세 0.3%(지방세법 제103조의13)를 합친 3.3%예요. 계산기는 두 세금 모두 10원 미만을 버리고, 소득세가 1,000원 미만이면 떼지 않는 소액부징수를 반영해요. 다만 지급 유형에 따라 소액부징수 적용이 다를 수 있다는 설명이 있어, 아주 적은 금액은 지급처에 확인해 주세요.</p><h3>일용직 근로소득세</h3><p>하루 급여에서 15만원을 빼고, 남은 금액에 6%를 곱한 뒤 55%를 세액공제하고, 지방소득세 10%를 더해요.</p><h3>종합소득세 환급 예측</h3><p>원천징수로 낸 3.3%와, 업종별 경비율·기본공제·누진세율표로 추정한 세액을 비교해요. 경비율은 예시값이라 홈택스의 본인 업종 경비율과 다를 수 있어요.</p><h3>최저임금과 주휴수당</h3><p>2026년 적용 최저임금은 시간급 10,320원이에요(고용노동부 고시, 2026년 1월 1일~12월 31일 적용). 주 40시간 근무(월 209시간, 주휴 포함)로 환산하면 월 2,156,880원이에요. 주휴수당은 주 소정근로시간이 15시간 이상일 때 하루 평균 근무시간(최대 8시간) 분의 시급을 더해 계산해요. 2027년 적용 금액은 해가 바뀌는 시점에 맞춰 반영할 계획이에요.</p><h3>로또·연금복권 세금</h3><p>복권 당첨금은 200만원 이하이면 세금이 없고, 3억원까지는 소득세 20%+지방소득세 2%=22%, 3억원을 넘는 부분은 33%예요. 연금복권은 매달 받는 금액에서 22%를 떼요.</p><h3>공식 자료 바로가기</h3><ul><li><a href="https://www.law.go.kr" target="_blank" rel="noopener">국가법령정보센터</a></li><li><a href="https://www.hometax.go.kr" target="_blank" rel="noopener">국세청 홈택스</a></li><li><a href="https://www.nps.or.kr" target="_blank" rel="noopener">국민연금공단</a></li><li><a href="https://www.nhis.or.kr" target="_blank" rel="noopener">국민건강보험공단</a></li><li><a href="https://www.moel.go.kr" target="_blank" rel="noopener">고용노동부</a></li><li><a href="https://www.minimumwage.go.kr" target="_blank" rel="noopener">최저임금위원회</a></li><li><a href="https://www.dhlottery.co.kr" target="_blank" rel="noopener">동행복권</a></li></ul><h3>한계</h3><p>이 계산기들은 일반적인 경우를 가정한 추정치예요. 회사별 공제 항목, 개인별 공제·감면, 법 개정은 반영되지 않을 수 있어요. 틀린 부분을 발견하면 <a href="/contact/">문의</a>로 알려 주세요.</p>`]};

let allN=30,penN=30;
function allDraws(){return `<div class="crumb">${A('lotto','','로또')} › 전체 회차</div><h1 class="h1">로또 전체 회차 당첨번호</h1><p class="note">1회부터 ${DRAWS.length}회까지</p>${DRAWS.slice(0,allN).map(d=>A('draw'+d.r,'gcard',`<div><b>${d.r}회 <small>${ymd(d.date)}</small></b><div class="balls" style="justify-content:flex-start;margin:6px 0 0;gap:3px">${d.n.map(n=>ball(n,'sm')).join('')}<span class="plus">+</span>${ball(d.b,'sm')}</div></div><span>›</span>`)).join('')}${allN<DRAWS.length?`<button class="btn ghost" style="width:100%;margin-top:10px" onclick="allN+=50;render()">50회 더 보기</button>`:''}${foot}`}
function penAll(){return `<div class="crumb">${A('pension','','연금복권')} › 전체 회차</div><h1 class="h1">연금복권720+ 전체 회차 당첨번호</h1><p class="note">1회부터 ${PEN.length}회까지 · 1등 번호와 보너스 번호</p>${PEN.slice(0,penN).map(p=>`<div class="pen"><span><strong>${p[0]}회</strong><small>${p[4]}</small></span><b>${p[2]}</b></div>`).join('')}${penN<PEN.length?`<button class="btn ghost" style="width:100%;margin-top:10px" onclick="penN+=50;render()">50회 더 보기</button>`:''}<a class="ext" href="https://www.dhlottery.co.kr/pt720/result" target="_blank" rel="noopener">동행복권 공식 결과 확인하기 ↗</a>${foot}`}
let lottoF='win',calcG='all',boardQ='';const CV={};
const GL={all:'전체',employee:'직장인',freelance:'프리랜서·N잡',employer:'사업주',money:'재테크',lotto:'복권'};
const LCALC=[{id:'lotto-tax',label:'로또 세금 계산기',title:'로또 세금 계산기',group:'lotto'},{id:'pension-tax',label:'연금복권 세금 계산기',title:'연금복권 세금 계산기',group:'lotto'}];
const CARD_TIER=[['연매출 3억 이하 (영세)',0.40,0.15],['3억~5억 (중소1)',1.00,0.75],['5억~10억 (중소2)',1.15,0.90],['10억~30억 (중소3)',1.45,1.15],['30억 초과 (일반, 평균 예시)',2.00,1.50]];
calcs.push({id:'card-fee',label:'카드 수수료 계산기',title:'카드 수수료 계산기',group:'employer',
 disclaimerExtra:'카드 수수료율은 금융위원회가 정한 우대수수료율 기준이고, 30억 초과 일반가맹점은 카드사별로 달라 평균 예시값을 썼어요. 입금은 보통 결제 후 2~3영업일 뒤에 들어와요.',
 fields:[{id:'amount',label:'손님이 카드로 결제한 금액 (부가세 포함)',unit:'원',placeholder:'예: 25000'},
  {id:'tier',label:'우리 가게 연매출',type:'select',options:CARD_TIER.map((t,i)=>({value:i,label:`${t[0]} · 신용 ${t[1]}% / 체크 ${t[2]}%`}))},
  {id:'card',label:'카드 종류',type:'select',options:[{value:0,label:'신용카드'},{value:1,label:'체크카드'}]},
  {id:'biz',label:'사업자 유형',type:'select',options:[{value:0,label:'개인 일반과세자'},{value:1,label:'법인사업자'}]}],
 run(v){const a=+v.amount||0,t=CARD_TIER[+v.tier||0],rate=+v.card?t[2]:t[1],fee=Math.round(a*rate/100),dep=a-fee,
  supply=Math.round(a/1.1),vat=a-supply,credit=+v.biz?0:Math.floor(a*0.013),keep=dep-vat+credit;
  return{main:won(dep)+' 통장 입금',sub:[['결제 금액',won(a)],[`카드 수수료 (${rate}%)`,'− '+won(fee)],['통장에 들어오는 돈',won(dep)],
   ['나중에 낼 부가세 (결제액의 1/11)','− '+won(vat)],[+v.biz?'카드매출 세액공제 (법인은 없음)':'카드매출 세액공제 (1.3%)','+ '+won(credit)],['세금까지 빼고 실제로 남는 돈',won(keep)],
   ['통장에 들어온 돈 중 부가세는 1월·7월 신고 때 내야 해요. 미리 따로 떼어 두면 편해요.','']],related:RELATED['card-fee']}}});
// 관련 계산기 (계산기 화면 아래에 링크로 보여 줌)
const CALC_SRC={salary:()=>`${RATES.year}년 요율 기준이에요. ${insTxt()}이고, 소득세는 국세청 근로소득 간이세액표(2026.3.1. 시행)를 그대로 써요. 회사 사정에 따라 실제 금액과 조금 다를 수 있어요.`,'salary-compare':()=>'소득세: 국세청 간이세액표(2026.3.1. 시행)',unemployment:()=>`${UB.year}년 기준 · 고용노동부, 고용보험법`,overtime:()=>'근로기준법 제56조 기준',resign:()=>`실업급여 ${UB.year}년 기준 · 고용노동부`,'minwage-check':()=>`${RATES.minimumWageYear}년 최저시급 기준 · 고용노동부 고시`};
const CALC_REL={'bonus-tax':['yearend','salary'],'salary-raise':['salary','salary-compare'],'work-hours':['parttime','overtime','weekly-rest'],'maternity-pay':['parental-pay','salary'],salary:['goal-100m','goal-50m','savings'],deposit:['savings','goal','compound'],savings:['deposit','goal-50m','goal-100m'],goal:['goal-50m','goal-100m','savings'],'goal-50m':['goal-100m','savings','salary'],'goal-100m':['goal-50m','savings','salary'],loan:['prepay-fee','goal'],'prepay-fee':['loan'],compound:['goal','deposit'],unemployment:['resign','severance','annual-leave'],overtime:['parttime','weekly-rest','minwage-check'],resign:['unemployment','severance','annual-leave'],severance:['resign','unemployment'],'annual-leave':['resign','overtime'],parttime:['overtime','weekly-rest','minwage-check'],'weekly-rest':['parttime','overtime'],'minwage-check':['parttime','overtime']};
// ---------- 1단계: 일하다 받는 돈 ----------
// 실업급여 기준 (출처·기준일 확인한 값만). 해가 바뀌면 새 연도 값을 확인해서 추가한다.
//  - 지급률 60%, 소정급여일수 표: 고용노동부 FAQ (2019.10.1. 이후 이직자 기준)
//  - 상한액 하루 68,100원: 고용노동부 2025-12-16 발표 (2026년)
//  - 하한액: 고용보험법 제46조 — 최저시급 × 80% × 1일 소정근로시간(8시간). 2026년 최저시급 10,320원으로 계산한 값
//    (공식 발표 금액은 아직 확인 못 함 → docs/benefits-todo.md)
const UB={year:2026,rate:0.6,cap:68100,minWage:10320,src:'고용노동부 (상한액 2025-12-16 발표, 받는 기간 표는 고용노동부 FAQ)'};
UB.floor=Math.floor(UB.minWage*0.8*8);
const UB_DAYS={u50:[120,150,180,210,240],o50:[120,180,210,240,270]};
const UB_SPAN=['1년 미만','1년~3년 미만','3년~5년 미만','5년~10년 미만','10년 이상'];
function ubCalc(dailyAvg,spanIdx,old){const raw=dailyAvg*UB.rate,day=Math.min(Math.max(raw,UB.floor),UB.cap),days=(old?UB_DAYS.o50:UB_DAYS.u50)[spanIdx]||120;
 return{raw,day,days,total:day*days,capped:raw>UB.cap,floored:raw<UB.floor}}
const yrIdx=y=>y<1?0:y<3?1:y<5?2:y<10?3:4;
const SRC_LINE=(t)=>`<p class="srcline">${t}</p>`;

// 평균임금: 퇴직 전 3개월 임금 총액 ÷ 그 기간 날수 (근로기준법 제2조). 상여금·연차수당은 지난 1년치 × 3/12
function days3(last){const m=String(last||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return 91;const e=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));const s=new Date(e);s.setUTCMonth(s.getUTCMonth()-3);return Math.round((e-s)/864e5)}
function avgWage(v){if(v.mode!=='item'){const D=days3(v.last),tot=(+v.monthly||0)*3;return{D,base:tot,fix:0,meal:0,mealOut:0,vary:0,bon:0,lv:0,tot,daily:tot/D,simple:1}}const D=days3(v.last),base=(+v.base||0)*3,fix=(+v.fixed||0)*3,meal=v.mealIn==='no'?0:(+v.meal||0)*3,vary=+v.vary||0,bon=(+v.bonus||0)*3/12,lv=(+v.leave||0)*3/12;
 const tot=base+fix+meal+vary+bon+lv;return{D,base,fix,meal,mealOut:v.mealIn==='no'?(+v.meal||0)*3:0,vary,bon,lv,tot,daily:tot/D}}
calcs.push({id:'unemployment',label:'실업급여 계산기',title:'실업급여 계산기',group:'employee',
 disclaimerExtra:'회사 사정으로 그만둔 경우에 받아요. 실제 금액은 회사가 내는 이직확인서의 평균임금으로 고용센터가 정해요.',
 fields:[{id:'mode',type:'seg',label:'입력 방식',options:[{value:'simple',label:'간단히'},{value:'item',label:'항목별로 자세히'}]},
  {id:'monthly',when:'simple',label:'퇴직 전 3개월 월평균 급여',unit:'원',placeholder:'예: 3000000',hint:'세전 금액이에요. 식대·상여금 처리까지 맞추려면 "항목별로 자세히"를 고르세요.'},
  {id:'base',when:'item',label:'월 기본급 (세전)',unit:'원',placeholder:'예: 2500000'},
  {id:'fixed',when:'item',label:'고정 수당 (월)',hint:'직책·자격·근속수당처럼 매달 같은 금액으로 받는 수당이에요.',unit:'원',placeholder:'예: 200000'},
  {id:'meal',when:'item',label:'월 식대',unit:'원',placeholder:'예: 200000'},
  {id:'mealIn',when:'item',type:'select',label:'식대 평균임금 포함',hint:'모두에게 매달 같은 금액을 주는 식대는 원칙적으로 포함돼요. 실비 정산·현물 제공이거나 이직확인서에서 빠졌다면 "빼기"를 고르세요.',options:[{value:'yes',label:'넣기'},{value:'no',label:'빼기'}]},
  {id:'vary',when:'item',label:'3개월 변동 수당 합계',unit:'원',placeholder:'예: 0',hint:'연장·야간수당처럼 달마다 다른 수당은 3개월치를 더해서 넣어요.'},
  {id:'bonus',when:'item',label:'1년 상여금 총액',unit:'원',placeholder:'예: 0',hint:'3/12만큼 평균임금에 더해요.'},
  {id:'leave',when:'item',label:'1년 연차수당',unit:'원',placeholder:'예: 0',hint:'퇴직 전 1년 동안 받은 연차수당이에요. 퇴사하면서 새로 받는 연차수당은 넣지 않아요.'},
  {id:'last',type:'date',label:'마지막 근무일',def:''},
  {id:'hours',type:'select',label:'하루 근로시간',hint:'하루 소정근로시간이에요. 하한액이 이 시간에 맞춰 줄어요.',options:[8,7,6,5,4,3].map(h=>({value:String(h),label:h===8?'8시간 (보통 전일제)':h+'시간'}))},
  {id:'span',type:'select',label:'고용보험 가입 기간',hint:'여러 회사에서 가입한 기간을 모두 합쳐요.',options:UB_SPAN.map((l,i)=>({value:String(i),label:l}))},
  {id:'age',type:'select',label:'퇴직 시 만나이',options:[{value:'u50',label:'50세 미만'},{value:'o50',label:'50세 이상·장애인'}]}],
 run(v){if(v.mealIn==='0')v.mealIn='yes';const a=avgWage(v),span=+v.span||0,old=v.age==='o50',hrs=(+v.hours>0?+v.hours:8);
  if(!a.tot)return{main:'급여 항목을 넣어 주세요',sub:[],related:[]};
  const floor=Math.floor(UB.minWage*0.8*hrs),raw=a.daily*UB.rate,day=Math.min(Math.max(raw,floor),UB.cap),days=(old?UB_DAYS.o50:UB_DAYS.u50)[span]||120;
  const rows=[['평균임금 (3개월)',null],[a.simple?'월평균 급여 × 3':'기본급 × 3',won(a.base)]];
  if(a.fix)rows.push(['고정 수당 × 3',won(a.fix)]);if(a.meal)rows.push(['식대 × 3',won(a.meal)]);if(a.mealOut)rows.push(['식대 (뺐어요)','0원']);
  if(a.vary)rows.push(['연장·야간 등 수당',won(a.vary)]);if(a.bon)rows.push(['상여금 × 3/12',won(a.bon)]);if(a.lv)rows.push(['연차수당 × 3/12',won(a.lv)]);
  if(!a.simple)rows.push(['3개월 합계',won(a.tot)]);rows.push([`하루 평균임금 (÷ ${a.D}일)`,won(a.daily)],
   ['실업급여',null],['그 60%',won(raw)],[raw>UB.cap?'하루 받는 돈 (상한 적용)':raw<floor?`하루 받는 돈 (하한 적용, ${hrs}시간 기준)`:'하루 받는 돈',won(day)],
   ['받는 기간',`${days}일 (약 ${Math.round(days/30*10)/10}개월)`],['한 달(30일)에',won(day*30)]);
  if(!v.last)rows.push(['마지막 근무일을 넣으면 3개월 날수가 정확해져요 (지금은 91일).','']);
  return{main:`실업급여 총 ${won(day*days)}`,sub:rows,related:[]}}});
CALC_FAQ['unemployment']=[{q:'스스로 그만두면 못 받나요?',a:'원칙적으로는 못 받아요. 다만 임금 체불, 회사 이전으로 통근이 어려워진 경우 등 법에서 정한 사유가 있으면 받을 수 있어요. 받을 수 있는지는 고용센터에서 정해요.'},{q:'식대는 평균임금에 들어가나요?',a:'회사가 모든 직원에게 매달 같은 금액을 주는 식대는 일한 대가로 보고 원칙적으로 포함돼요. 실제 쓴 만큼 정산하거나 밥으로 주는 경우는 빠져요. 회사가 낸 이직확인서에 식대가 빠져 있다면 계산기에서 "빼기"를 골라 맞춰 보세요.'},{q:'상여금과 연차수당은 어떻게 넣나요?',a:'퇴직 전 1년 동안 받은 금액의 3/12을 3개월 임금에 더해요. 퇴사하면서 처음 생긴 미사용 연차수당은 넣지 않아요.'},{q:'받는 기간은 어떻게 정해지나요?',a:'퇴직할 때 나이(50세 이상·장애인 여부)와 고용보험에 가입한 기간을 합쳐 120일에서 270일 사이로 정해져요.'},{q:'언제, 어디서 신청하나요?',a:'퇴사 후 고용24(work24.go.kr)에서 구직 신청과 수급자격 교육을 마치고 가까운 고용센터에 신청해요. 퇴사 다음 날부터 12개월이 지나면 남은 기간이 있어도 받을 수 없으니 빨리 신청하세요.'}];
LEGAL_BASIS['unemployment']='평균임금은 근로기준법 제2조(퇴직 전 3개월 임금 총액 ÷ 그 기간 날수)로 계산하고, 상여금·연차수당은 지난 1년치의 3/12을 더해요. 고용보험법 제45조(평균임금의 60%), 제46조(상한·하한), 제50조와 별표1(소정급여일수)을 기준으로 해요. 상한액 하루 68,100원은 고용노동부 2025년 12월 16일 발표(2026년 적용), 하한액은 2026년 최저시급 10,320원 × 80% × 하루 소정근로시간으로 계산했어요.';

calcs.push({id:'overtime',label:'연장·야간·휴일수당 계산기',title:'연장·야간·휴일수당 계산기',group:'employee',
 disclaimerExtra:'야간 시간은 연장·휴일과 겹쳐도 따로 넣어요. 겹치면 가산이 함께 붙어요.',
 fields:[{id:'wage',label:'통상시급',unit:'원',placeholder:'예: '+RATES.minimumWage,hint:'월급제라면 기본급과 고정수당 합계 ÷ 209'},
  {id:'ot',label:'연장근로 시간 (8시간·주 40시간 초과분)',unit:'시간',placeholder:'예: 10'},
  {id:'night',label:'야간근로 시간 (밤 10시~아침 6시)',unit:'시간',placeholder:'예: 4'},
  {id:'hol',label:'휴일근로 시간 (하루 기준)',unit:'시간',placeholder:'예: 0'},
  {id:'size',type:'select',label:'사업장 직원 수',options:[{value:'5up',label:'5명 이상'},{value:'u5',label:'5명 미만 (가산 없음)'}]}],
 run(v){if(v.size==='0')v.size='5up';const w=+v.wage||0,ot=+v.ot||0,nt=+v.night||0,hl=+v.hol||0,big=v.size!=='u5';if(!w)return{main:'통상시급을 넣어 주세요',sub:[],related:[]};
  const h8=Math.min(hl,8),hx=Math.max(hl-8,0);
  const base=(ot+hl)*w,pOt=big?ot*w*0.5:0,pNt=big?nt*w*0.5:0,pH=big?h8*w*0.5+hx*w*1.0:0,tot=base+pOt+pNt+pH;
  const rows=[['기본 시급분',won(base)]];
  if(big){if(ot)rows.push([`연장 가산 ${ot}시간`,won(pOt)]);if(nt)rows.push([`야간 가산 ${nt}시간`,won(pNt)]);if(h8)rows.push([`휴일 가산 ${h8}시간 (0.5배)`,won(h8*w*0.5)]);if(hx)rows.push([`휴일 8시간 초과 ${hx}시간 (1배)`,won(hx*w)])}
  else rows.push(['5명 미만 사업장은 연장·야간·휴일 가산(0.5배)이 의무가 아니에요.','']);
  return{main:`수당 합계 ${won(tot)}`,sub:rows,related:RELATED['weekly-rest']||[]}}});
CALC_FAQ['overtime']=[{q:'연장과 야간이 겹치면 어떻게 되나요?',a:'둘 다 붙어요. 예를 들어 밤 11시에 연장근로를 하면 시급 × 1배(기본) + 0.5배(연장) + 0.5배(야간) = 2배를 받아요.'},{q:'휴일에 8시간 넘게 일하면요?',a:'8시간까지는 시급의 1.5배, 8시간을 넘긴 부분은 2배예요.'},{q:'5명 미만 가게는요?',a:'근로기준법의 연장·야간·휴일 가산 규정이 적용되지 않아서 일한 시간만큼 시급(1배)만 받아도 법 위반은 아니에요. 회사 규정이나 근로계약에 가산이 있으면 그에 따라요.'}];
LEGAL_BASIS['overtime']='근로기준법 제56조: 연장근로는 통상임금의 50% 이상, 야간근로(오후 10시~오전 6시)는 50% 이상, 휴일근로는 8시간 이내 50%·8시간 초과 100%를 더해 줘야 해요. 상시 5명 미만 사업장에는 이 조항이 적용되지 않아요(근로기준법 시행령 별표1).';

calcs.push({id:'resign',label:'퇴사하면 받을 돈',title:'퇴사하면 받을 돈 계산기',group:'employee',
 disclaimerExtra:'퇴직금은 1년 이상·주 15시간 이상 일했을 때 받아요. 실업급여는 이 회사 근속기간만 가입 기간으로 계산했어요.',
 fields:[{id:'recent3',label:'최근 3개월 총급여 (세전, 상여금 제외)',unit:'만원',placeholder:'예: 900'},
  {id:'years',label:'근속연수',unit:'년',placeholder:'예: 3'},{id:'months',label:'근속개월 (나머지 개월 수)',unit:'개월',placeholder:'예: 6'},
  {id:'unusedDays',label:'남은 연차',unit:'일',placeholder:'예: 5'},
  {id:'age',type:'select',label:'퇴직할 때 나이',options:[{value:'u50',label:'50세 미만'},{value:'o50',label:'50세 이상 또는 장애인'}]},
  {id:'ub',type:'select',label:'실업급여',options:[{value:'yes',label:'포함 (회사 사정으로 그만둠)'},{value:'no',label:'빼고 보기 (스스로 그만둠)'}]}],
 run(v){if(v.ub==='0')v.ub='yes';const sv=calcs.find(c=>c.id=='severance'),al=calcs.find(c=>c.id=='annual-leave');
  const num=x=>parseInt(String(x).replace(/[^\d]/g,''))||0,yrs=(+v.years||0)+(+v.months||0)/12;
  if(!(+v.recent3))return{main:'최근 3개월 급여를 넣어 주세요',sub:[],related:[]};
  // 기존 계산기 코드를 그대로 불러온다 (결과가 항상 같게)
  const sev=yrs>=1?num(sv.run({recent3:v.recent3,recentDays:'90',years:v.years,months:v.months}).main):0;
  const monthly=(+v.recent3)*10000/3,hourly=Math.round(monthly/209);
  const leave=num(al.run({hourlyWage:String(hourly),unusedDays:v.unusedDays||'0'}).main);
  const u=v.ub!=='no'?ubCalc(monthly*12/365,yrIdx(yrs),v.age==='o50'):null;
  const tot=sev+leave+(u?u.total:0);
  return{main:`합계 ${won(tot)}`,sub:[['퇴직금',yrs>=1?won(sev):'0원 (1년 미만)'],[`연차수당 ${+v.unusedDays||0}일`,won(leave)],
   ...(u?[[`실업급여 ${u.days}일`,won(u.total)]]:[['실업급여','제외']]),
   [`통상시급은 월급 ÷ 209 (약 ${won(hourly)})로 어림했어요.`,'']],related:RELATED.severance||[]}}});
CALC_FAQ['resign']=[{q:'퇴직금은 언제 받나요?',a:'퇴사한 날부터 14일 안에 받는 게 원칙이에요. 회사와 합의하면 늦출 수 있어요.'},{q:'남은 연차는 꼭 돈으로 받나요?',a:'퇴사로 쓰지 못한 연차는 수당으로 정산받는 게 원칙이에요. 연차수당 계산기에서 정확한 통상시급으로 다시 계산해 볼 수 있어요.'},{q:'세금은 빠졌나요?',a:'아니요. 세금을 떼기 전 금액이에요. 퇴직금에는 퇴직소득세, 연차수당에는 근로소득세가 붙을 수 있어요.'}];
LEGAL_BASIS['resign']='퇴직금은 근로자퇴직급여 보장법 제8조, 연차수당은 근로기준법 제60조, 실업급여는 고용보험법 제45조·제46조·제50조를 기준으로 기존 퇴직금·연차수당·실업급여 계산기와 같은 방식으로 계산해요.';

// 시급 ↔ 일급·주급·월급·연봉 환산 (주휴수당 포함). 월 시간 = (주 근무시간 + 주휴시간) × 365 ÷ 7 ÷ 12, 반올림 (주 40시간이면 209시간)
const WFROM=[['h','시급'],['d','일급'],['w','주급'],['m','월급'],['y','연봉']];
calcs.push({id:'wage',label:'시급 환산 계산기',title:'시급 환산 계산기',group:'employee',
 fields:[{id:'from',type:'select',label:'내가 아는 금액',options:WFROM.map(([v,l])=>({value:v,label:l})),
   onset(v){const m=RATES.minimumWage,ex={h:m,d:m*8,w:m*48,m:m*209,y:m*209*12},cur=+String(v.amt||'').replace(/,/g,'');if(!cur||Object.values(ex).includes(cur))v.amt=String(ex[v.from]||m)}},
  {id:'amt',label:'금액',unit:'원',placeholder:'예: '+RATES.minimumWage},
  {id:'dh',label:'하루 일하는 시간',unit:'시간',placeholder:'예: 8',hint:'휴게시간은 빼고 넣어요. 9시~18시에 점심 1시간이면 8시간'},
  {id:'wd',label:'일주일 근무일',unit:'일',placeholder:'예: 5'}],
 run(v){const from=(v.from&&v.from!='0')?v.from:'h',a=+v.amt||0,dh=+v.dh||0,wd=Math.min(+v.wd||0,7);if(!a||!dh||!wd)return{main:'금액과 근무시간을 넣어 주세요',sub:[],related:[]};
  const wh=dh*wd,ju=wh>=15?Math.min(wh,40)/40*8:0,mh=Math.round((wh+ju)*365/7/12);
  const h=from=='h'?a:from=='d'?a/dh:from=='w'?a/(wh+ju):from=='m'?a/mh:a/12/mh;
  const min=RATES.minimumWage,rows=[['시급',won(h)],['일급 ('+dh+'시간)',won(h*dh)],['주급 (주휴 포함)',won(h*(wh+ju))],['월급 ('+mh+'시간)',won(h*mh)],['연봉',won(h*mh*12)],
   [ju?`주 ${wh}시간이라 주휴수당 ${Math.round(ju*10)/10}시간분이 포함돼요.`:`주 ${wh}시간이라 주휴수당이 없어요 (15시간 미만).`,''],
   [h+0.5<min?`⚠️ 시급이 ${RATES.minimumWageYear}년 최저시급 ${won(min)}보다 적어요.`:`${RATES.minimumWageYear}년 최저시급은 ${won(min)}이에요.`,'']];
  // 이상한 금액 알림: 고른 종류(일급·월급 등)와 금액이 안 맞아 보이면 먼저 확인하게 한다
  const odd=h>200000?'⚠️ 시급이 '+won(h)+'이나 돼요. 「내가 아는 금액」 종류(시급·일급·주급·월급·연봉)를 맞게 골랐는지 확인해 주세요.':'';
  if(odd)rows.splice(5,0,[odd,'']);
  if(from=='y')rows.push(['연봉에 상여금·퇴직금이 포함돼 있으면 그만큼 빼고 넣어야 정확해요.','']);
  if(from=='w'||from=='m'||from=='y')rows.push(['월급·연봉에는 보통 주휴수당이 들어 있어서, 주휴시간까지 포함한 시간으로 나눠요.','']);
  if(from!='h'&&h<RATES.minimumWage*0.3&&!odd)rows.splice(5,0,['⚠️ 시급이 '+won(h)+'밖에 안 돼요. 「내가 아는 금액」 종류를 맞게 골랐는지, 금액을 그 종류로 넣었는지 확인해 주세요.','']);
  const bad=odd||(from!='h'&&h<RATES.minimumWage*0.3);
  const tgt=from=='h'?['월급',h*mh]:['시급',h];
  return{main:bad?'⚠️ 금액 종류(시급·일급·주급·월급·연봉)와 금액을 확인해 주세요':`${tgt[0]} ${won(tgt[1])}`,sub:rows,related:[]}}});
CALC_FAQ['wage']=[{q:'월 209시간은 어디서 나왔나요?',a:'주 40시간에 주휴시간 8시간을 더한 48시간에, 한 달 평균 주 수(365 ÷ 7 ÷ 12 ≈ 4.345주)를 곱한 값이에요. 48 × 4.345 ≈ 209시간.'},{q:'주휴수당은 언제 포함되나요?',a:'일주일에 일하기로 한 시간이 15시간 이상일 때 포함돼요. 주 40시간이면 8시간분, 그보다 짧으면 근무시간에 비례해서 줄어요.'}];
LEGAL_BASIS['wage']='주휴수당은 근로기준법 제55조, 주 15시간 미만 예외는 제18조 제3항을 따라요. 최저시급은 고용노동부 고시(2026년 10,320원) 기준이에요.';
// 알바 월급 계산기: 출퇴근·휴게시간·요일로 주급·월급, 주휴수당 성립 여부
const tmin=t=>{const m=String(t||'').match(/^(\d{1,2}):(\d{2})$/);return m?(+m[1])*60+(+m[2]):null};
function shiftMinutes(st,en,bs,be){let a=tmin(st),b=tmin(en);if(a==null||b==null)return null;if(b<=a)b+=1440;
 let br=0,x=tmin(bs),y=tmin(be);if(x!=null&&y!=null){if(x<a)x+=1440;if(y<=x)y+=1440;br=Math.max(0,Math.min(y,b)-Math.max(x,a))}
 // 야간(22:00~06:00) 근무 분: 휴게시간과 겹치는 부분은 뺀다
 let night=0;for(let m=a;m<b;m++){const h=m%1440;const inBreak=x!=null&&y!=null&&m>=x&&m<y;if(!inBreak&&(h>=1320||h<360))night++}
 return{work:b-a-br,brk:br,night}}
// 요일별 시간: custom 이 켜져 있으면 s{요일}/e{요일}/bs{요일}/be{요일}, 없으면 공통 시간
const dayT=(v,d,k)=>{const key={start:'s',end:'e',bstart:'bs',bend:'be'}[k]+d;return v.custom==='1'&&v[key]!=null?v[key]:v[k]};
function partTime(v){const mode=v.mode||'hour',days=String(v.days||'').split('').filter(d=>'1234567'.includes(d)),n=days.length;
 if(!n)return null;const per=[];
 for(const d of days){const sh=shiftMinutes(dayT(v,d,'start'),dayT(v,d,'end'),dayT(v,d,'bstart'),dayT(v,d,'bend'));if(!sh||sh.work<=0)return null;per.push({d,h:sh.work/60,brk:sh.brk/60,night:sh.night/60,st:dayT(v,d,'start'),en:dayT(v,d,'end')})}
 const wh=per.reduce((a,x)=>a+x.h,0),dh=wh/n,big=(v.size||'5up')==='5up';
 const base=mode==='day'?(+v.daily||0)*n:(+v.hourly||0)*wh,wage=mode==='day'?base/wh:(+v.hourly||0);
 const otH=big?Math.max(per.reduce((a,x)=>a+Math.max(x.h-8,0),0),Math.max(wh-40,0)):0,ot=otH*wage*0.5;
 const ntH=big?per.reduce((a,x)=>a+x.night,0):0,nt=ntH*wage*0.5;
 const juOk=wh>=15,ju=juOk?Math.min(wh,40)/40*8*wage:0;
 const week=base+ot+nt+ju,month=week*365/7/12,sameBrk=per.every(x=>x.brk===per[0].brk)?per[0].brk:null;
 const dedType=v.ded||'none';let ded=0,dedRows=[];
 if(dedType==='33'||dedType==='22'){const r=dedType==='22'?0.02:0.03,it=Math.floor(month*r/10)*10,lt=Math.floor(it*0.1/10)*10;ded=it+lt;dedRows=[[dedType==='22'?'2.2% (소득세 2% + 지방세 0.2%)':'3.3% (소득세 3% + 지방세 0.3%)','− '+won(ded)]]}
 if(dedType==='ins'){const I=insOf(month),pen=I.pension,hea=I.health,ltc=I.ltc,emp=I.employment,itx=ntsTax(month,1,0),ltx=Math.floor(itx*0.1/10)*10;
  ded=pen+hea+ltc+emp+itx+ltx;dedRows=[['4대보험 + 소득세 (근로자 부담)','− '+won(ded)]]}
 return{n,dh,wh,per,custom:v.custom==='1',brk:sameBrk,wage,base,otH,ot,ntH,nt,juOk,ju,week,month,ded,dedRows,net:month-ded,big}}
const DAYN='월화수목금토일';
calcs.push({id:'parttime',label:'알바 월급 계산기',title:'알바 월급 계산기',group:'employee',
 disclaimerExtra:'한 달은 평균 4.345주로 계산했어요. 주휴수당은 그 주 출근하기로 한 날을 모두 나왔을 때 받아요. 4대보험 세금은 추정치예요.',
 fields:[
  {id:'mode',type:'seg',label:'어떻게 받나요?',options:[{value:'hour',label:'시급으로'},{value:'day',label:'일당으로'}]},
  {id:'hourly',when:'hour',label:'시급',unit:'원',placeholder:'예: '+RATES.minimumWage},
  {id:'daily',when:'day',label:'일당',unit:'원',placeholder:'예: 90000'},
  {id:'days',type:'days',label:'출근하는 요일',def:'12345'},
  {id:'start',type:'time',label:'출근',def:'11:00',half:1},{id:'end',type:'time',label:'퇴근',def:'21:00',half:1},
  {id:'bstart',type:'time',label:'휴게 시작',def:'15:30',half:1},{id:'bend',type:'time',label:'휴게 끝',def:'17:00',half:1},
  {id:'custom',type:'perday',label:'요일마다 시간이 달라요',def:'0'},
  {id:'size',type:'select',label:'가게 직원 수',options:[{value:'5up',label:'5명 이상'},{value:'u5',label:'5명 미만'}],hint:'5명 이상 가게만 연장·야간수당(1.5배)이 의무예요.'},
  {id:'ded',type:'select',label:'떼는 돈',options:[{value:'none',label:'안 뗌 (세전)'},{value:'33',label:'3.3% (2026년까지 받는 돈)'},{value:'22',label:'2.2% (2027년부터 받는 돈)'},{value:'ins',label:'4대보험'}]}],
 run(v){if(v.size==='0')v.size='5up';if(v.ded==='0')v.ded='none';
  const r=partTime(v);if(!r)return{main:'출근 요일과 근무시간을 확인해 주세요',sub:[],related:[]};
  const h=x=>(Math.round(x*10)/10)+'시간',min=RATES.minimumWage,rows=[];
  rows.push(['근무시간',null]);
  if(r.custom)r.per.forEach(x=>rows.push([`${DAYN[x.d-1]} ${x.st}~${x.en}`+(x.brk?` (휴게 ${h(x.brk)})`:''),h(x.h)]));
  else rows.push(['하루 일하는 시간',r.brk?`${h(r.dh)} (휴게 ${h(r.brk)} 빼고)`:`${h(r.dh)} (휴게 없음)`]);
  rows.push(['일주일 일하는 시간',`${h(r.wh)} (주 ${r.n}일)`]);
  rows.push([r.juOk?`✅ 주휴수당 받아요 (주 15시간 이상)`:`❌ 주휴수당 없어요 (주 ${h(r.wh)}, 15시간 미만)`,'']);
  if(!r.juOk){const need=15-r.wh,dayAdd=r.wh+r.dh>=15&&r.n<7;rows.push([dayAdd?`비슷한 시간으로 하루 더 출근하면 주 ${h(r.wh+r.dh)}이 돼서 주휴수당이 생겨요.`:`주 ${h(need)} 더 일하면 주휴수당이 생겨요.`,''])}
  rows.push(['일주일에 받는 돈 (세전)',null],[v.mode==='day'?`일당 × ${r.n}일`:`시급 × ${h(r.wh)}`,won(r.base)]);
  if(r.ot)rows.push([`연장수당 (${h(r.otH)} × 0.5배)`,won(r.ot)]);
  if(r.nt)rows.push([`야간수당 (${h(r.ntH)} × 0.5배)`,won(r.nt)]);
  if(r.ju)rows.push([`주휴수당 (${h(Math.min(r.wh,40)/40*8)}분)`,won(r.ju)]);
  rows.push(['주급 합계',won(r.week)],['한 달에 받는 돈',null],['월급 (세전)',won(r.month)],...r.dedRows,['월급 (실수령)',won(r.net)]);
  const lack=r.per.filter(x=>(x.h+x.brk>=8&&x.brk<1)||(x.h+x.brk>=4&&x.brk<0.5));if(lack.length)rows.push([`${lack.map(x=>DAYN[x.d-1]).join('·')}요일은 쉬는 시간이 법정 기준보다 짧아요 (4시간에 30분, 8시간에 1시간 이상).`,'']);
  if(r.wage+0.5<min)rows.push([`⚠️ 시급으로 바꾸면 ${won(r.wage)}이라 최저시급(${won(min)})보다 적어요.`,'']);
  if(!r.big&&(Math.max(r.dh-8,0)>0))rows.push(['5명 미만 가게는 8시간을 넘겨도 연장수당(1.5배)이 의무가 아니에요.','']);
  return{main:`한 달 ${won(r.net)}`,sub:rows,related:RELATED['weekly-rest']||[]}}});
CALC_FAQ['parttime']=[{q:'주휴수당은 언제 받을 수 있나요?',a:'일주일에 일하기로 한 시간이 15시간 이상이고, 그 주에 출근하기로 한 날을 모두 나오면 받아요. 하루 일한 만큼(주 40시간 이상이면 8시간분)을 더 받아요.'},{q:'휴게시간은 돈을 받나요?',a:'아니요. 휴게시간은 일한 시간에서 빠져요. 4시간 일하면 30분, 8시간 일하면 1시간 이상 쉬는 시간을 줘야 해요.'},{q:'연장·야간수당은 누구나 받나요?',a:'직원이 5명 이상인 가게에서 하루 8시간 또는 주 40시간을 넘기거나, 밤 10시~아침 6시에 일하면 그 시간에 시급의 0.5배를 더 받아요. 5명 미만 가게는 의무가 아니에요.'},{q:'3.3%와 4대보험 중 뭐가 맞나요?',a:'원래 직원으로 일하면 4대보험 대상인 경우가 많아요. 3.3%는 프리랜서(사업소득)로 처리할 때 떼는 세금이에요. 내가 어떻게 처리되는지는 급여명세서에서 확인하세요.'}];
LEGAL_BASIS['parttime']='근로기준법 제55조(주휴일)와 제18조 제3항(주 15시간 미만 초단시간근로자 예외), 제54조(휴게: 4시간에 30분, 8시간에 1시간 이상), 제56조(연장·야간근로 50% 가산, 상시 5명 이상 사업장 적용)를 기준으로 계산해요.';
// 복리 계산기: 매달 계산, 적립은 매달 말에 넣는다고 가정
function compound(v){const P=+v.principal||0,M=+v.monthly||0,rate=(+v.rate||0)/100,Y=Math.min(Math.max(Math.round(+v.years||0),0),60),monthlyComp=(v.freq||'month')==='month',taxed=(v.tax||'normal')==='normal';
 let B=P,pending=0,simpleInt=0;const rows=[];
 for(let m=1;m<=Y*12;m++){const it=B*rate/12;if(monthlyComp)B+=it;else pending+=it;B+=M;if(!monthlyComp&&m%12===0){B+=pending;pending=0}
  if(m%12===0)rows.push([m/12,P+M*m,B])}
 simpleInt=P*rate*Y+M*rate/12*(Y*12)*(Y*12-1)/2; // 단리였다면 (적립금은 넣은 뒤 남은 달만큼)
 const paid=P+M*Y*12,interest=B-paid,tax=taxed?Math.floor(interest*0.154/10)*10:0;
 return{B,paid,interest,tax,net:B-tax,simpleInt,rows,Y}}
calcs.push({id:'compound',label:'복리 계산기',title:'복리 계산기',group:'money',
 disclaimerExtra:'이자율이 기간 내내 같다고 가정한 계산이에요. 예·적금 상품마다 이자 계산 방식과 세금 혜택이 다를 수 있어요.',
 fields:[{id:'principal',label:'처음에 넣는 돈',unit:'원',placeholder:'예: 10000000'},
  {id:'monthly',label:'매달 더 넣는 돈',unit:'원',placeholder:'예: 500000'},
  {id:'rate',label:'연 이자율 (수익률)',unit:'%',placeholder:'예: 4'},
  {id:'years',label:'기간',unit:'년',placeholder:'예: 10'},
  {id:'freq',type:'select',label:'이자 붙는 방식',options:[{value:'month',label:'월복리 (매달 이자에 이자)'},{value:'year',label:'연복리 (1년마다 이자에 이자)'}]},
  {id:'tax',type:'select',label:'이자 세금',options:[{value:'normal',label:'일반과세 15.4%'},{value:'free',label:'비과세 (ISA·비과세 상품 등)'}]}],
 run(v){if(v.freq==='0')v.freq='month';if(v.tax==='0')v.tax='normal';
  const r=compound(v);if(!r.Y)return{main:'기간을 1년 이상 넣어 주세요',sub:[],related:[]};
  const pick=new Set([1,3,5,...Array.from({length:12},(_,i)=>(i+1)*5),r.Y]),yr=r.rows.filter(x=>pick.has(x[0]));
  return{main:`${r.Y}년 뒤 ${won(r.net)}`,sub:[
   ['넣은 돈 합계',won(r.paid)],['붙은 이자 (세전)',won(r.interest)],[v.tax==='free'?'이자 세금 (비과세)':'이자 세금 15.4%','− '+won(r.tax)],['받는 이자 (세후)',won(r.interest-r.tax)],
   ['단리였다면 이자',won(r.simpleInt)],['복리로 더 붙은 이자',won(r.interest-r.simpleInt)],
   ['연도별 잔액 (세전)',null],...yr.map(([y,p,b])=>[`${y}년 뒤`,won(b)])],related:[]}}});
CALC_FAQ['compound']=[{q:'복리와 단리는 뭐가 다른가요?',a:'단리는 처음 넣은 돈에만 이자가 붙고, 복리는 붙은 이자에도 다시 이자가 붙어요. 기간이 길수록 차이가 커져요.'},{q:'월복리와 연복리 중 뭘 골라야 하나요?',a:'가입한 상품 설명서에 적힌 방식을 고르세요. 같은 이자율이면 월복리가 조금 더 많아요. 주식·펀드 수익률처럼 1년 기준 수익률이면 연복리가 더 가까워요.'},{q:'세금은 언제 떼나요?',a:'예·적금 이자는 받을 때 이자소득세 14%와 지방소득세 1.4%, 합계 15.4%를 떼요. 이 계산기는 만기에 한 번에 뗀다고 보고 계산해요.'}];
LEGAL_BASIS['compound']='예·적금 이자는 소득세법에 따른 이자소득으로, 지급할 때 소득세 14%와 지방소득세 1.4%(합계 15.4%)가 원천징수돼요. 비과세 종합저축, ISA 등은 조건에 따라 세금이 줄거나 없어요.';
// ── 금융 계산기 (예금·적금·모으기·대출·중도상환수수료) ──
// 이자 세금: 이자소득세 14%(10원 미만 버림) + 지방소득세(그 10%, 10원 미만 버림)
function intTax(i,kind){if(kind=='free'||i<=0)return{it:0,lt:0,t:0};const it=Math.floor(i*0.14/10)*10,lt=Math.floor(it*0.1/10)*10;return{it,lt,t:it+lt}}
const nMon=v=>{const n=+v.n||0;return Math.max(0,Math.round(v.pu=='m'?n:n*12))};
const PU={id:'pu',type:'seg',label:'기간 단위',options:[{value:'y',label:'년'},{value:'m',label:'월'}]};
const NF=(lb)=>({id:'n',label:lb,unit:v=>v.pu=='m'?'개월':'년',placeholder:'예: 1'});
const RM={id:'how',type:'seg',label:'이자 방식',options:[{value:'s',label:'단리'},{value:'c',label:'월복리'}]};
const TX={id:'tax',type:'seg',label:'이자 세금',options:[{value:'normal',label:'일반과세 15.4%'},{value:'free',label:'비과세'}]};
function depInt(P,r,n,how){return how=='c'?P*(Math.pow(1+r/12,n)-1):P*r*n/12}
function savInt(M,r,n,how){const i=r/12;if(!i)return 0;return how=='c'?M*((1+i)*(Math.pow(1+i,n)-1)/i-n):M*i*n*(n+1)/2}
// ── 생활 계산 도구 (법·단위로 고정된 기준만) ──
const nf=(x,d=2)=>{const r=Math.round(x*10**d)/10**d;return r.toLocaleString('ko-KR',{maximumFractionDigits:d})};
// 숫자 뒤 조사 은/는: 읽었을 때 받침이 있으면 '은' (예: 50,000은, 20은, 5는)
const eunNeun=x=>{const t=String(nf(x)).replace(/,/g,'');let d;if(t.includes('.'))d=t.slice(-1);else{const z=(t.match(/0+$/)||[''])[0].length;if(z&&z<t.length)return z%4==0&&z>=12?'는':'은';d=t.slice(-1)}return '24590'.includes(d)&&d!='0'?'는':'은'};
calcs.push({id:'percent',label:'퍼센트 계산기',title:'퍼센트 계산기',group:'money',
 fields:[{id:'mode',type:'seg',label:'계산',options:[{value:'of',label:'A의 B%'},{value:'ratio',label:'A는 B의 몇 %'},{value:'chg',label:'A→B 변화율'},{value:'add',label:'A를 B% 올리기'}]},
  {id:'a',label:'A',placeholder:'예: 50000'},{id:'b',label:'B',placeholder:'예: 20'}],
 run(v){const a=+v.a||0,b=+v.b||0,m=v.mode||'of';
  if(m=='of')return{main:`${nf(a)}의 ${nf(b)}%는 ${nf(a*b/100)}`,sub:[['계산식',`${nf(a)} × ${nf(b)} ÷ 100`],['결과',nf(a*b/100)]]};
  if(m=='ratio'){if(!b)return{main:'B에 0이 아닌 수를 넣어 주세요',sub:[]};return{main:`${nf(a)}${eunNeun(a)} ${nf(b)}의 ${nf(a/b*100)}%`,sub:[['계산식',`${nf(a)} ÷ ${nf(b)} × 100`],['결과',nf(a/b*100)+'%']]}}
  if(m=='chg'){if(!a)return{main:'A에 0이 아닌 수를 넣어 주세요',sub:[]};const r=(b-a)/a*100;return{main:`${nf(a)} → ${nf(b)}, ${r>=0?nf(r)+'% 올랐어요':nf(-r)+'% 내렸어요'}`,sub:[['차이',nf(b-a)],['변화율',(r>=0?'+':'')+nf(r)+'%'],['계산식',`(${nf(b)} − ${nf(a)}) ÷ ${nf(a)} × 100`]]}}
  return{main:`${nf(a)}에서 ${nf(b)}% 올리면 ${nf(a*(1+b/100))}`,sub:[[`${nf(b)}% 올리면`,nf(a*(1+b/100))],[`${nf(b)}% 내리면`,nf(a*(1-b/100))],['늘거나 주는 양',nf(a*b/100)]]}}});
CALC_FAQ['percent']=[{q:'변화율과 %p는 뭐가 달라요?',a:'금리가 3%에서 4%가 되면 1%p(퍼센트포인트) 올랐다고 해요. 변화율로는 (4−3)÷3×100 = 약 33.3% 오른 거예요.'},{q:'20% 할인 후 다시 20% 올리면 원래 가격인가요?',a:'아니에요. 10,000원을 20% 내리면 8,000원, 다시 20% 올리면 9,600원이에요. 기준 금액이 달라져서 그래요.'}];
LEGAL_BASIS['percent']='퍼센트(%)는 100을 기준으로 한 비율이에요. 결과는 소수 둘째 자리에서 반올림해 보여 줘요.';
calcs.push({id:'vat',label:'부가세 계산기',title:'부가세 계산기',group:'employer',
 fields:[{id:'mode',type:'seg',label:'넣는 금액',options:[{value:'sup',label:'공급가액 넣기'},{value:'tot',label:'합계 넣기'}]},{id:'amt',label:'금액',unit:'원',placeholder:'예: 1100000'}],
 run(v){const a=Math.round(+v.amt||0);if(!a)return{main:'금액을 넣어 주세요',sub:[]};
  if(v.mode=='tot'){const sup=Math.round(a/1.1),tax=a-sup;return{main:`공급가액 ${won(sup)}, 부가세 ${won(tax)}`,sub:[['합계 (입력값)',won(a)],['공급가액',won(sup)],['부가세 10%',won(tax)]]}}
  const tax=Math.floor(a*0.1);return{main:`합계 ${won(a+tax)}`,sub:[['공급가액 (입력값)',won(a)],['부가세 10%',won(tax)],['합계',won(a+tax)]]}}});
CALC_FAQ['vat']=[{q:'합계에서 부가세는 어떻게 빼요?',a:'합계를 1.1로 나누면 공급가액이고, 합계에서 공급가액을 뺀 금액이 부가세예요. 110만원이면 공급가액 100만원, 부가세 10만원이에요.'},{q:'원 단위가 1원씩 달라요.',a:'1원 미만을 반올림할지 버릴지는 세금계산서를 발행하는 곳마다 달라서 1원 차이가 날 수 있어요.'}];
LEGAL_BASIS['vat']='부가가치세 세율은 10%예요 (부가가치세법 제30조). 간이과세자는 업종별 부가가치율을 곱해 실제 내는 세금이 더 적어요.';
calcs.push({id:'pyeong',label:'평수 계산기',title:'평수 계산기',group:'money',
 fields:[{id:'mode',type:'seg',label:'바꾸기',options:[{value:'m2',label:'㎡ → 평'},{value:'py',label:'평 → ㎡'}]},{id:'x',label:'넓이',unit:v=>v.mode=='py'?'평':'㎡',placeholder:'예: 84'}],
 run(v){const x=+v.x||0,P=400/121;if(!x)return{main:'넓이를 넣어 주세요',sub:[]};
  if(v.mode=='py')return{main:`${nf(x)}평은 ${nf(x*P)}㎡`,sub:[['평',nf(x)+'평'],['제곱미터',nf(x*P)+'㎡'],['1평',`${nf(P,4)}㎡`]]};
  return{main:`${nf(x)}㎡는 ${nf(x/P)}평`,sub:[['제곱미터',nf(x)+'㎡'],['평',nf(x/P)+'평'],['1평',`${nf(P,4)}㎡`]]}}});
CALC_FAQ['pyeong']=[{q:'84㎡는 몇 평인가요?',a:'전용 84㎡는 약 25.41평이에요. 흔히 말하는 "34평"은 공용 면적을 더한 공급면적 기준이라 숫자가 달라요.'},{q:'1평은 몇 ㎡예요?',a:'1평은 400/121㎡, 약 3.3058㎡예요.'}];
LEGAL_BASIS['pyeong']='1평 = 400/121㎡(약 3.3058㎡)로 계산해요. 공식 문서와 거래에서는 법정 단위인 ㎡를 써요 (계량에 관한 법률).';
function ageAt(b,t){const [by,bm,bd]=b.split('-').map(Number),[ty,tm,td]=t.split('-').map(Number);return ty-by-((tm<bm||(tm==bm&&td<bd))?1:0)}
calcs.push({id:'age',label:'만 나이 계산기',title:'만 나이 계산기',group:'money',
 fields:[{id:'birth',type:'date',label:'생년월일',def:'1995-06-15'},{id:'base',type:'date',label:'기준일',def:'today'}],
 run(v){const b=v.birth,t=v.base||todayK();if(!b)return{main:'생년월일을 골라 주세요',sub:[]};if(b>t)return{main:'기준일이 생일보다 앞이에요',sub:[]};
  const a=ageAt(b,t),[ty]=t.split('-').map(Number),by=+b.slice(0,4);let nb=`${ty}-${b.slice(5)}`;if(nb<=t)nb=`${ty+1}-${b.slice(5)}`;
  const left=Math.round((new Date(nb)-new Date(t))/864e5);
  return{main:`만 ${a}세`,sub:[['만 나이',`${a}세`],['연 나이 (올해 − 태어난 해)',`${ty-by}세`],['다음 생일까지',left==0?'오늘이 생일이에요':`${left}일`],['태어난 지',`${Math.round((new Date(t)-new Date(b))/864e5).toLocaleString('ko-KR')}일째`]]}}});
CALC_FAQ['age']=[{q:'만 나이는 어떻게 세요?',a:'태어난 날을 0살로 보고, 생일이 지날 때마다 한 살씩 더해요. 올해 생일이 아직 안 지났으면 (올해 − 태어난 해 − 1)살이에요.'},{q:'청년 정책 나이도 만 나이인가요?',a:'2023년 6월 28일부터 법과 행정에서는 따로 정하지 않으면 만 나이를 써요. 다만 병역·청소년 보호처럼 연 나이를 쓰는 법도 있어서 정책 공고의 기준을 확인하세요.'}];
LEGAL_BASIS['age']='행정기본법 제7조의2와 민법 제158조에 따라, 법령·계약·공문서의 나이는 따로 정하지 않으면 만 나이로 계산해요 (2023년 6월 28일 시행).';
// ── 복비(중개보수): 공인중개사법 시행규칙 제20조, 시·도 주택 중개보수 조례(경기도 조례 별표1로 확인, 2026-11-19) ──
const BRK={sale:[[5e7,.006,25e4],[2e8,.005,8e5],[9e8,.004,0],[12e8,.005,0],[15e8,.006,0],[Infinity,.007,0]],
 rent:[[5e7,.005,2e5],[1e8,.004,3e5],[6e8,.003,0],[12e8,.004,0],[15e8,.005,0],[Infinity,.006,0]]};
calcs.push({id:'brokerage',label:'복비 계산기',title:'중개수수료(복비) 계산기',group:'money',
 fields:[{id:'mode',type:'seg',label:'거래',options:[{value:'sale',label:'매매'},{value:'jeonse',label:'전세'},{value:'monthly',label:'월세'}]},
  {id:'house',type:'seg',label:'물건',options:[{value:'home',label:'주택'},{value:'ofs',label:'오피스텔'},{value:'etc',label:'토지·상가'}]},
  {id:'price',label:'매매가',unit:'만원',placeholder:'예: 50000',when:'sale'},
  {id:'dep',label:'보증금',unit:'만원',placeholder:'예: 1000',when:'jeonse'},
  {id:'dep2',label:'보증금',unit:'만원',placeholder:'예: 1000',when:'monthly'},{id:'rent',label:'월세',unit:'만원',placeholder:'예: 50',when:'monthly'}],
 run(v){const k=v.mode||'sale';let amt,how='';
  if(k=='sale')amt=(+v.price||0)*1e4;else if(k=='jeonse')amt=(+v.dep||0)*1e4;
  else{const d=(+v.dep2||0)*1e4,r=(+v.rent||0)*1e4;amt=d+r*100;how='보증금 + 월세 × 100';if(amt<5e7){amt=d+r*70;how='보증금 + 월세 × 70'}}
  if(!amt)return{main:'금액을 넣어 주세요',sub:[]};
  let rate,cap=0;const h=v.house||'home';
  if(h=='ofs')rate=k=='sale'?.005:.004;else if(h=='etc')rate=.009;else{const b=BRK[k=='sale'?'sale':'rent'].find(x=>amt<x[0]);rate=b[1];cap=b[2]}
  const raw=Math.floor(amt*rate),fee=cap?Math.min(raw,cap):raw;
  return{main:`최대 중개보수 ${won(fee)}`,sub:[[how?`거래금액 (${how})`:'거래금액',won(amt)],...(how.includes('70')?[['보증금 + 월세 × 100이 5천만원 미만이라 × 70으로 다시 계산했어요.','']]:[]),['상한요율',`${(rate*100).toFixed(1)}%${h=='etc'?' 이내 (협의)':''}`],...(cap?[['한도액',won(cap)]]:[]),['최대 중개보수',won(fee)],['부가세 10% 더하면',won(fee*1.1)],
   ['중개사무소가 일반과세자면 부가세를 따로 받을 수 있어요. 상한요율 안에서 협의해 정해요.','']]}}});
CALC_FAQ['brokerage']=[{q:'월세 복비는 어떻게 계산해요?',a:'보증금 + 월세 × 100을 거래금액으로 봐요. 이 금액이 5천만원 미만이면 보증금 + 월세 × 70으로 다시 계산해요. 보증금 1,000만원·월세 50만원이면 6,000만원 × 0.4% = 24만원이 최대예요.'},{q:'상한요율대로 꼭 내야 하나요?',a:'아니요. 표의 요율은 받을 수 있는 최대치예요. 그 안에서 중개사와 협의해 정해요.'},{q:'부가세도 내야 하나요?',a:'중개사무소가 일반과세자면 중개보수의 10%를 부가세로 더 받을 수 있어요. 간이과세자는 다를 수 있어요.'}];
LEGAL_BASIS['brokerage']='공인중개사법 제32조, 같은 법 시행규칙 제20조, 시·도 주택 중개보수 조례 기준이에요. 주택은 거래금액 구간별 상한요율과 한도액이 있고, 전용 85㎡ 이하 주거용 오피스텔은 매매 0.5%·임대 0.4%, 토지·상가는 0.9% 이내에서 협의해요.';
CALC_SRC['brokerage']=()=>'공인중개사법 시행규칙 제20조 · 시·도 주택 중개보수 조례 기준';
// ── 자동차세: 지방세법 제127조(세율), 차령 경감, 지방교육세 30%(지방세법 제151조) ──
calcs.push({id:'car-tax',label:'자동차세 계산기',title:'자동차세 계산기',group:'money',
 fields:[{id:'fuel',type:'seg',label:'차 종류',options:[{value:'ice',label:'휘발유·경유·하이브리드'},{value:'ev',label:'전기·수소'}]},
  {id:'cc',label:'배기량',unit:'cc',placeholder:'예: 1998'},{id:'year',label:'처음 등록한 해',unit:'년',placeholder:'예: 2022'}],
 run(v){const Y=+todayK().slice(0,4),yr=+v.year||Y,age=Math.max(1,Y-yr+1),cut=age>=3?Math.min((age-2)*5,50):0;
  let base,how;
  if(v.fuel=='ev'){base=1e5;how='전기·수소차 (그 밖의 승용차) 정액'}
  else{const cc=+v.cc||0;if(!cc)return{main:'배기량을 넣어 주세요',sub:[]};const per=cc<=1000?80:cc<=1600?140:200;base=cc*per;how=`${cc.toLocaleString('ko-KR')}cc × ${per}원`}
  const tax=Math.floor(base*(100-cut)/100/10)*10,edu=Math.floor(tax*0.3/10)*10,tot=tax+edu;
  return{main:`1년 자동차세 ${won(tot)}`,sub:[['세액 계산',how],['차령',`${age}년차${cut?` · ${cut}% 깎아 줘요`:''}`],['자동차세',won(tax)],['지방교육세 (30%)',won(edu)],['1년 합계',won(tot)],['6월·12월에 나눠 내면',`${won(Math.floor(tot/2/10)*10)}씩`],
   ['1월에 1년 치를 한 번에 내면(연납) 남은 기간분의 일부를 깎아 줘요. 2026년 공제율은 5%예요.','']]}}});
CALC_FAQ['car-tax']=[{q:'자동차세는 언제 내요?',a:'6월(1~6월분)과 12월(7~12월분) 두 번 내요. 1월·3월·6월·9월에 미리 한 번에 내면 연납 할인을 받아요.'},{q:'오래된 차는 싸지나요?',a:'승용차는 처음 등록한 지 3년째부터 해마다 5%씩, 최대 50%까지 깎아 줘요.'},{q:'전기차는 얼마예요?',a:'배기량이 없어서 1년 10만원에 지방교육세 3만원을 더해 13만원이에요.'}];
LEGAL_BASIS['car-tax']='지방세법 제127조에 따라 비영업용 승용차는 1,000cc 이하 cc당 80원, 1,600cc 이하 140원, 1,600cc 초과 200원이고, 전기차 등 그 밖의 승용차는 연 10만원이에요. 차령 3년째부터 해마다 5%씩 최대 50%를 깎고, 지방교육세는 자동차세의 30%예요(지방세법 제151조).';
CALC_SRC['car-tax']=()=>'지방세법 제127조 · 비영업용 승용차 기준 · 연납 공제율 2026년 5%';
calcs.push({id:'deposit',label:'예금 이자 계산기',title:'예금 이자 계산기',group:'money',
 disclaimerExtra:'만기에 이자를 한 번에 받는다고 보고 계산했어요. 실제 이자는 은행의 일수 계산 방식에 따라 몇 원~몇백 원 다를 수 있어요.',
 fields:[{id:'p',label:'예치금액',unit:'원',placeholder:'예: 10000000'},PU,NF('예금기간'),{id:'rate',label:'연 이자율',unit:'%',placeholder:'예: 3'},RM,TX],
 run(v){const P=+v.p||0,n=nMon(v),r=(+v.rate||0)/100;if(!P||!n)return{main:'예치금액과 기간을 넣어 주세요',sub:[]};
  const I=Math.floor(depInt(P,r,n,v.how)),T=intTax(I,v.tax);
  return{main:`만기 수령액 ${won(P+I-T.t)}`,sub:[['원금',won(P)],['세전 이자',won(I)],...(v.tax=='free'?[['이자 세금','비과세 0원']]:[['이자소득세 14%','− '+won(T.it)],['지방소득세 1.4%','− '+won(T.lt)]]),['세후 이자',won(I-T.t)],['기간',`${n}개월`]]}}});
calcs.push({id:'savings',label:'적금 이자 계산기',title:'적금 이자 계산기',group:'money',
 disclaimerExtra:'매달 같은 날 같은 금액을 넣는다고 보고 계산했어요. 적금 이자율은 넣은 돈 전체에 1년 내내 붙는 게 아니라, 매달 넣은 돈이 남은 기간만큼만 붙어요.',
 fields:[{id:'m',label:'월 납입액',unit:'원',placeholder:'예: 500000'},PU,NF('적립기간'),{id:'rate',label:'연 이자율',unit:'%',placeholder:'예: 4'},RM,TX],
 run(v){const M=+v.m||0,n=nMon(v),r=(+v.rate||0)/100;if(!M||!n)return{main:'월 납입액과 기간을 넣어 주세요',sub:[]};
  const paid=M*n,I=Math.floor(savInt(M,r,n,v.how)),T=intTax(I,v.tax);
  return{main:`만기 수령액 ${won(paid+I-T.t)}`,sub:[['넣은 돈 합계',won(paid)],['세전 이자',won(I)],...(v.tax=='free'?[['이자 세금','비과세 0원']]:[['이자소득세 14%','− '+won(T.it)],['지방소득세 1.4%','− '+won(T.lt)]]),['세후 이자',won(I-T.t)],['이자율로 보면',`실제로는 원금의 ${(I/paid*100).toFixed(2)}%`]]}}});
// 모으기: 지금 있는 돈(예금처럼) + 매달 적금. 세후 금액이 목표에 닿는지
function goalNet(P,M,r,n,how,tax){const I=Math.floor(depInt(P,r,n,how)+savInt(M,r,n,how)),T=intTax(I,tax);return{paid:P+M*n,I,T:T.t,net:P+M*n+I-T.t}}
function goalNeed(G,P,r,n,how,tax){if(n<=0)return 0;let lo=0,hi=G;while(hi-lo>1){const m=Math.floor((lo+hi)/2);goalNet(P,m,r,n,how,tax).net>=G?hi=m:lo=m}return Math.ceil(hi/1000)*1000}
function goalRun(v){const G=(+v.goal||0)*10000,P=(+v.have||0)*10000,r=(+v.rate||0)/100,how=v.how,tax=v.tax;
 if(!G)return{main:'목표 금액을 넣어 주세요',sub:[]};
 if(P>=G)return{main:'이미 목표를 넘었어요 🎉',sub:[]};
 const cmp=[3,5,7,10].map(y=>[`${y}년이면`,`월 ${won(goalNeed(G,P,r,y*12,how,tax))}`]);
 if(v.mode=='time'){const M=+v.m||0;if(!M)return{main:'매달 모을 금액을 넣어 주세요',sub:[]};
  let n=0,g;do{n++;g=goalNet(P,M,r,n,how,tax)}while(g.net<G&&n<1200);
  if(g.net<G)return{main:'100년 안에 닿지 않아요. 금액을 늘려 보세요',sub:[]};
  return{main:`${Math.floor(n/12)?Math.floor(n/12)+'년 ':''}${n%12?n%12+'개월':''} 걸려요`,sub:[['목표',won(G)],['넣은 돈 합계',won(g.paid)],['붙는 이자 (세후)',won(g.I-g.T)],['그때 모인 돈',won(g.net)],['기간별로 보면',null],...cmp]}}
 const n=Math.round((+v.y||0)*12);if(!n)return{main:'기간을 넣어 주세요',sub:[]};
 const M=goalNeed(G,P,r,n,how,tax),g=goalNet(P,M,r,n,how,tax);
 return{main:`매달 ${won(M)}씩`,sub:[['목표',won(G)],['기간',`${+v.y}년 (${n}개월)`],['넣은 돈 합계',won(g.paid)],['붙는 이자 (세후)',won(g.I-g.T)],['만기에 모인 돈',won(g.net)],['하루로 치면',`${won(Math.ceil(M*12/365/100)*100)}`],['기간별로 보면',null],...cmp]}}
const goalF=(def)=>[{id:'mode',type:'seg',label:'알고 싶은 것',options:[{value:'month',label:'매달 얼마?'},{value:'time',label:'몇 년 걸려?'}]},
 {id:'goal',label:'목표 금액',unit:'만원',placeholder:'예: 10000',def:def||undefined},{id:'have',label:'지금 모아 둔 돈',unit:'만원',placeholder:'예: 0'},
 {id:'y',label:'모을 기간',unit:'년',placeholder:'예: 5',when:'month',def:'5'},{id:'m',label:'매달 모을 돈',unit:'원',placeholder:'예: 1000000',when:'time'},
 {id:'rate',label:'연 이자율',unit:'%',placeholder:'예: 3.5',def:'3.5'},RM,TX];
const GOALD='지금 모아 둔 돈은 예금처럼, 매달 모으는 돈은 적금처럼 같은 이자율로 계산했어요. 실제 상품은 기간·한도가 있어 이자율이 바뀔 수 있어요. 매달 금액은 천 원 단위로 올렸어요.';
calcs.push({id:'goal',label:'목돈 모으기 계산기',title:'목돈 모으기 계산기',group:'money',disclaimerExtra:GOALD,fields:goalF(''),run:goalRun});
calcs.push({id:'goal-50m',label:'5천만원 모으기',title:'5천만원 모으기 계산기',group:'money',disclaimerExtra:GOALD,fields:goalF('5000'),run:goalRun});
calcs.push({id:'goal-100m',label:'1억 모으기',title:'1억 모으기 계산기',group:'money',disclaimerExtra:GOALD,fields:goalF('10000'),run:goalRun});
calcs.push({id:'loan',label:'대출 이자 계산기',title:'대출 이자 계산기',group:'money',
 disclaimerExtra:'금리가 대출 기간 내내 같다고 보고 계산했어요. 변동금리는 금리가 바뀔 때마다 상환액도 바뀌어요.',
 fields:[{id:'p',label:'대출금액',unit:'원',placeholder:'예: 100000000'},PU,{...NF('대출기간'),def:'30'},{id:'rate',label:'대출금리',unit:'%',placeholder:'예: 4.5'},
  {id:'how',type:'seg',label:'상환방법',options:[{value:'eq',label:'원리금균등'},{value:'pr',label:'원금균등'},{value:'bul',label:'만기일시'}]}],
 run(v){const P=+v.p||0,n=nMon(v),i=(+v.rate||0)/100/12;if(!P||!n)return{main:'대출금액과 기간을 넣어 주세요',sub:[]};
  let bal=P,tot=0;const rows=[];
  for(let k=1;k<=n;k++){const it=Math.round(bal*i);let pr;
   if(v.how=='pr')pr=k==n?bal:Math.round(P/n);else if(v.how=='bul')pr=k==n?bal:0;else{const A=i?P*i/(1-Math.pow(1+i,-n)):P/n;pr=k==n?bal:Math.round(A)-it}
   bal-=pr;tot+=it;rows.push([k,pr+it,pr,it,bal])}
  const f=rows[0],l=rows[n-1],head=v.how=='eq'?`매달 ${won(f[1])}`:v.how=='pr'?`첫 달 ${won(f[1])}`:`매달 이자 ${won(f[3])}`;
  const show=rows.filter(r=>r[0]<=3||r[0]==n||(n>24&&r[0]%(n>120?60:12)==0));
  return{main:head,sub:[['대출금액',won(P)],['총 이자',won(tot)],['총 상환금액',won(P+tot)],...(v.how=='pr'?[['마지막 달',won(l[1])]]:[]),...(v.how=='bul'?[['만기에 갚을 돈',won(l[1])]]:[]),
   ['회차별 상환 (상환액 · 남은 원금)',null],...show.map(r=>[`${r[0]}회차`,`${won(r[1])} · ${won(Math.max(r[4],0))}`])]}}});
const dd=(a,b)=>Math.round((new Date(b)-new Date(a))/864e5);
calcs.push({id:'prepay-fee',label:'중도상환수수료 계산기',title:'중도상환수수료 계산기',group:'money',
 disclaimerExtra:'많이 쓰는 방식(상환금액 × 수수료율 × 남은 기간 ÷ 기준 기간)으로 계산했어요. 수수료율과 면제기간은 대출 약정서에 적힌 값을 넣어 주세요.',
 fields:[{id:'amt',label:'갚을 금액',unit:'원',placeholder:'예: 50000000'},{id:'rate',label:'수수료율',unit:'%',placeholder:'예: 1.2'},
  {id:'start',type:'date',label:'대출일',def:'2025-03-01'},{id:'pay',type:'date',label:'갚는 날',def:'2026-11-12'},{id:'end',type:'date',label:'만기일',def:'2030-03-01'},
  {id:'ex',label:'면제기간',unit:'년',placeholder:'예: 3',def:'3',hint:'대출 후 이 기간이 지나면 수수료가 없어요. 보통 3년이에요. 없으면 비워 두세요.'}],
 run(v){const A=+v.amt||0,R=(+v.rate||0)/100;if(!A)return{main:'갚을 금액을 넣어 주세요',sub:[]};
  if(!v.start||!v.pay||!v.end)return{main:'날짜를 모두 골라 주세요',sub:[]};
  const total=dd(v.start,v.end),used=dd(v.start,v.pay);if(total<=0||used<0)return{main:'날짜 순서를 확인해 주세요',sub:[]};
  const exD=+v.ex?Math.min(dd(v.start,new Date(new Date(v.start).setFullYear(new Date(v.start).getFullYear()+(+v.ex))).toISOString().slice(0,10)),total):total;
  const left=Math.max(exD-used,0),fee=Math.floor(A*R*left/exD);
  return{main:left?`수수료 ${won(fee)}`:'수수료 0원 (면제)',sub:[['갚을 금액',won(A)],['수수료율',`${+v.rate||0}%`],['기준 기간',`${exD}일${+v.ex?' (면제기간)':' (대출기간)'}`],['지난 기간',`${used}일`],['남은 기간',`${left}일`],['계산식',`${won(A)} × ${+v.rate||0}% × ${left}/${exD}`]]}}});
CALC_FAQ['deposit']=[{q:'단리와 월복리는 뭐가 달라요?',a:'단리는 원금에만 이자가 붙고, 월복리는 매달 붙은 이자에도 다시 이자가 붙어요. 기간이 길수록 월복리가 조금 더 많아요.'},{q:'이자 세금은 얼마나 떼요?',a:'이자소득세 14%와 지방소득세 1.4%, 합계 15.4%를 떼요. 비과세 종합저축 같은 상품은 조건이 맞으면 떼지 않아요.'}];
CALC_FAQ['savings']=[{q:'적금 4%면 이자가 넣은 돈의 4%인가요?',a:'아니에요. 첫 달에 넣은 돈만 1년 내내 이자가 붙고, 마지막 달 넣은 돈은 한 달만 붙어요. 그래서 1년 적금의 실제 이자는 넣은 돈의 약 절반 이율만큼이에요.'},{q:'세금은 언제 떼요?',a:'만기에 이자를 받을 때 15.4%를 떼고 줘요.'}];
CALC_FAQ['goal']=[{q:'1억 모으려면 매달 얼마씩 모아야 해요?',a:'이자 3.5%, 일반과세 기준으로 5년이면 매달 150만원대, 10년이면 70만원대예요. 위 계산기에 지금 모아 둔 돈과 이자율을 넣으면 정확히 나와요.'},{q:'이자는 어떻게 계산해요?',a:'지금 있는 돈은 예금처럼, 매달 넣는 돈은 적금처럼 같은 이자율로 계산해요. 세금 15.4%를 뗀 금액이 목표에 닿는 최소 금액을 찾아요.'}];
CALC_FAQ['goal-50m']=CALC_FAQ['goal'].map(x=>({q:x.q.replace('1억','5천만원'),a:x.a.replace('5년이면 매달 150만원대, 10년이면 70만원대','계산기 결과')}));CALC_FAQ['goal-100m']=CALC_FAQ['goal'];
CALC_FAQ['loan']=[{q:'원리금균등과 원금균등은 뭐가 달라요?',a:'원리금균등은 매달 갚는 돈이 같아요. 원금균등은 매달 같은 원금에 줄어드는 이자를 더해서, 처음에 많이 내고 점점 줄어요. 총 이자는 원금균등이 더 적어요.'},{q:'만기일시는요?',a:'매달 이자만 내다가 만기에 원금을 한 번에 갚아요. 매달 부담은 적지만 총 이자가 가장 많아요.'}];
CALC_FAQ['prepay-fee']=[{q:'중도상환수수료는 언제 안 내요?',a:'약정서의 면제기간(보통 대출 후 3년)이 지나면 내지 않아요. 상품에 따라 매년 일부 금액은 수수료 없이 갚을 수 있기도 해요.'},{q:'수수료율은 어디서 봐요?',a:'대출 약정서나 은행 앱의 대출 상세 화면에 적혀 있어요. 상품마다 달라서 이 계산기는 직접 넣게 했어요.'}];
LEGAL_BASIS['deposit']=LEGAL_BASIS['savings']=LEGAL_BASIS['goal']=LEGAL_BASIS['goal-50m']=LEGAL_BASIS['goal-100m']='이자소득은 지급할 때 소득세 14%(소득세법 제129조)와 지방소득세 1.4%가 원천징수돼요. 비과세종합저축·ISA 등은 조건에 따라 세금이 줄거나 없어요.';
LEGAL_BASIS['loan']='상환액은 금리와 기간으로 계산한 일반적인 공식이에요. 실제 이자는 은행의 일할 계산 방식에 따라 조금 달라요.';
LEGAL_BASIS['prepay-fee']='금융소비자보호법은 대출 후 3년이 지나면 중도상환수수료를 받지 못하게 해요(일부 예외 있음). 수수료율은 금융회사·상품마다 달라 약정서를 확인해야 해요.';
CALC_FAQ['card-fee']=[{q:'통장에 들어올 때 부가세도 빠지나요?',a:'아니요. 카드사는 수수료만 빼고 보내요. 결제 금액에 들어 있는 부가세(1/11)는 나중에 부가세 신고 때 사업자가 직접 내요.'},{q:'카드매출 세액공제는 누구나 받나요?',a:'직전 연도 공급가액 10억원 이하 개인사업자가 받아요. 연간 한도가 있고 법인은 받을 수 없어요.'},{q:'간이과세자는 어떻게 되나요?',a:'간이과세자는 업종별 부가가치율을 적용해 부가세가 훨씬 적어요. 이 계산기는 일반과세자 기준이라 부가세가 실제보다 크게 나와요.'}];
LEGAL_BASIS['card-fee']='여신전문금융업법에 따른 영세·중소가맹점 우대수수료율과 부가가치세법(세율 10%), 신용카드 등 매출세액공제(부가가치세법 제46조)를 기준으로 한 추정치예요.';
calcs.push({id:'split-14h',label:'쪼개기 고용 계산기',title:'쪼개기 고용 계산기',group:'employer',
 disclaimerExtra:'한 달은 4.345주로 계산했어요. 4대보험은 월 60시간 이상이면 가입 대상으로 보고 사업주 부담분(산재 1.0% 예시 포함)을 넣었어요. 실제 가입 여부와 요율은 근로조건에 따라 달라요.',
 fields:[{id:'wage',label:'시급',unit:'원',placeholder:'예: '+RATES.minimumWage},{id:'need',label:'가게에 필요한 주간 총 근무시간',unit:'시간',placeholder:'예: 30'},{id:'split',label:'쪼갤 때 1명당 주 근무시간',unit:'시간',placeholder:'예: 14'}],
 run(v){const w=+v.wage||0,need=+v.need||0,sp=Math.min(+v.split||14,14.99),W=4.345;
  const cost=h=>{const base=h*W*w,ju=h>=15?Math.min(h,40)/40*8*W*w:0,pay=base+ju,ins=h*W>=60?pensionBase(pay)*RATES.pension/100+pay*RATES.health/100*(1+RATES.ltc/100)+pay*(RATES.employment+0.25+1.0)/100:0,sev=h>=15?pay/12:0;return{base,ju,pay,ins,sev,tot:pay+ins+sev}};
  if(!need||!w)return{main:'시급과 근무시간을 넣어 주세요',sub:[]};
  const one=cost(need),n=Math.ceil(need/sp),last=need-sp*(n-1),parts=[...Array(n-1).fill(sp),last],cs=parts.map(cost),tot=cs.reduce((a,c)=>a+c.tot,0),diff=one.tot-tot;
  return{main:diff>0?`1명 고용이 월 ${won(diff)} 더 나가요`:`쪼개도 월 ${won(-diff)} 더 나가요`,sub:[
   [`A. 1명이 주 ${need}시간 근무`,null],['기본급 (시급 × 시간 × 4.345주)',won(one.base)],[`주휴수당 (${need>=15?'주 15시간 이상 → 지급':'15시간 미만 → 없음'})`,won(one.ju)],['4대보험 사업주 부담',won(one.ins)],['퇴직금 적립 (월급의 1/12)',won(one.sev)],['A. 월 총 인건비',won(one.tot)],['A. 실제 시간당 비용',won(one.tot/(need*W))],
   [`B. ${n}명이 주 ${parts.map(x=>+x.toFixed(1)).join('·')}시간씩 근무`,null],['기본급 합계',won(cs.reduce((a,c)=>a+c.base,0))],['주휴수당','0원'],['4대보험 사업주 부담',won(cs.reduce((a,c)=>a+c.ins,0))],['퇴직금 적립','0원'],['B. 월 총 인건비',won(tot)],['B. 실제 시간당 비용',won(tot/(need*W))],
   ['1년으로 보면 차이',won(Math.abs(diff)*12)],
   ['주 15시간 이상 일하면 주휴수당, 연차, 퇴직금(1년 이상 근무 시)이 생겨요. 쪼개면 아끼는 대신 사람을 더 뽑고 관리해야 해요.',''],
   ['계약은 14시간이어도 실제로 4주 평균 15시간 이상 일했다면 주휴수당을 줘야 해요.','']],related:RELATED['split-14h']}}});
CALC_FAQ['split-14h']=[{q:'주 14시간으로 계약하면 불법인가요?',a:'계약 자체는 불법이 아니에요. 다만 실제 근무가 4주 평균 주 15시간 이상이면 주휴수당, 연차, 퇴직금 지급 의무가 생겨요. 연장근무가 잦으면 결국 15시간을 넘기 쉬워요.'},{q:'시간당 실제 인건비는 얼마인가요?',a:'주 15시간 이상이면 주휴수당이 붙어 시급의 약 1.2배가 실제 시간당 비용이에요. 여기에 4대보험과 퇴직금 적립까지 더하면 더 올라가요.'}];
CALC_FAQ['weekly-rest'].push({q:'주 14시간 근무면 주휴수당이 없나요?',a:'네, 4주 평균 주 15시간 미만이면 주휴수당이 없어요. 15시간 근무와 14시간 쪼개기의 인건비 차이는 주 14시간 쪼개기 비교 계산기에서 볼 수 있어요.'});
LEGAL_BASIS['split-14h']='근로기준법 제18조 제3항에 따라 4주 평균 1주 소정근로시간이 15시간 미만인 초단시간근로자에게는 주휴일(제55조)과 연차(제60조)가 적용되지 않고, 근로자퇴직급여 보장법 제4조에 따라 퇴직급여도 적용되지 않아요.';
CALC_FAQ.freelance=(CALC_FAQ.freelance||[]).concat([{q:'왜 0.967로 나누나요?',a:'3.3%를 떼고 받으면 세전 금액의 96.7%가 들어와요. 그래서 받은 금액을 0.967로 나누면 세전 금액이 나와요.'},{q:'원 단위가 조금 안 맞아요',a:'세금은 10원 미만을 버리고 떼기 때문에 몇 원 차이가 날 수 있어요. 지급명세서나 홈택스의 지급 내역이 가장 정확해요.'}]);
CALC_FAQ.freelance.push({q:'소액부징수란 무엇인가요?',a:'원천징수할 소득세가 1,000원 미만이면 세금을 떼지 않는 제도예요. 3.3%에서는 소득세 3%가 1,000원 미만인 33,333원 이하를 받을 때 세금이 0원이에요. 그 외에는 소득세와 지방소득세 모두 10원 미만을 버리고 떼요.'});
CALC_FAQ['lotto-tax']=[{q:'3억이 넘으면 전부 33%인가요?',a:'아니요. 3억원까지는 22%, 3억원을 넘는 부분에만 33%가 붙어요.'},{q:'다른 소득과 합쳐서 신고해야 하나요?',a:'복권 당첨금은 분리과세라 지급할 때 세금을 떼면 끝나요. 따로 신고하지 않아요.'}];
LEGAL_BASIS['lotto-tax']='소득세법에 따라 복권 당첨금은 기타소득으로 분리과세돼요. 3억원까지 20%, 초과분 30%의 소득세에 지방소득세 10%가 더해지고, 200만원 이하는 과세하지 않아요.';
CALC_FAQ['pension-tax']=[{q:'1등이면 2등도 같이 받나요?',a:'같은 번호를 1~5조 모두 샀다면 나머지 4장은 2등이 돼요. 계산기의 1등+2등 4장을 눌러 보세요.'},{q:'매달 세금을 떼나요?',a:'네, 매달 지급할 때 22%를 떼고 들어와요.'}];
LEGAL_BASIS['pension-tax']='연금복권 당첨금도 기타소득으로 분리과세돼요. 매달 지급액에 소득세 20%와 지방소득세 2%를 합친 22%를 원천징수해요.';
const ALLC=()=>calcs.concat(LCALC),VIS=()=>ALLC().filter(c=>!c.hidden);
function openCalc(id){go('c-'+id)}
// ---------- 마감 임박 혜택 ----------
const SUP=(DATA.support||[]);
const todayK=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const dday=e=>{if(!e)return null;return Math.round((new Date(e)-new Date(todayK()))/864e5)};
// 마감 임박순, 마감일 없는 것은 그 뒤, 종료는 맨 아래(최근 종료부터)
function supSorted(list){const t=todayK();const live=list.filter(x=>!x.end||x.end>=t),done=list.filter(x=>x.end&&x.end<t);
 return [...live.sort((a,b)=>(a.end||'9999').localeCompare(b.end||'9999')),...done.sort((a,b)=>b.end.localeCompare(a.end))]}
function ddBadge(x){const d=dday(x.end);if(d==null)return '<span class="dd dd-n">상시·별도 공지</span>';if(d<0)return '<span class="dd dd-x">종료</span>';if(d==0)return '<span class="dd dd-h">오늘 마감</span>';return `<span class="dd${d<=7?' dd-h':''}">D-${d}</span>`}
function supCard(x){const d=dday(x.end),done=d!=null&&d<0;
 return `<article class="sup${done?' done':''}" id="${x.id}"><div class="sh">${ddBadge(x)}<span class="sk">${x.kind=='event'?'기업 이벤트':'정부 지원'}</span>${x.host?`<span class="shost">${x.host}</span>`:''}</div>
 <h3>${x.name}</h3>${x.amount?`<p class="samt">최대 ${x.amount}</p>`:''}
 ${x.who?`<p><em>대상</em>${x.who}</p>`:''}${x.cond?`<p><em>조건</em>${x.cond}</p>`:''}${x.end?`<p><em>마감</em>${ymd(x.end)}${x.start?` (접수 ${ymd(x.start)}부터)`:''}</p>`:''}
 ${done?'':`<a class="sapply" href="${x.url}" target="_blank" rel="noopener">공식 페이지에서 신청 ↗</a>`}
 <small class="asof">정보 확인일 ${ymd(x.checked)} · 최종 조건은 공식 페이지에서 확인하세요${x.src?` · <a href="${x.src}" target="_blank" rel="noopener">출처</a>`:''}${x.kind=='gov'?' · 출처 기업마당':''}</small></article>`}
let supT='전체',supK='전체';
function benefitsPage(){const l=supSorted(SUP.filter(x=>(supT=='전체'||x.tags.includes(supT))&&(supK=='전체'||(supK=='정부 지원'?x.kind=='gov':x.kind=='event'))));
 const chip=(v,cur,set)=>`<button class="${v==cur?'on':''}" onclick="${set}='${v}';render()">${v}</button>`;
 const live=l.filter(x=>dday(x.end)==null||dday(x.end)>=0).length;
 return `<h1 class="h1">마감 임박 혜택</h1><p class="note">${SUP.some(x=>x.kind=='event')?'정부 지원사업과 기업 이벤트를':'정부 지원사업을'} 마감이 가까운 순서로 모았어요 · ${A('deadlines','','세금 신고·신청 마감 달력 ›')}</p>
 <div class="chips">${['전체','소상공인','직장인','청년','육아'].map(v=>chip(v,supT,'supT')).join('')}</div>
 ${SUP.some(x=>x.kind=='event')?`<div class="chips">${['전체','정부 지원','기업 이벤트'].map(v=>chip(v,supK,'supK')).join('')}</div>`:''}
 <p class="note">신청 가능 ${live}개${l.length>live?` · 종료 ${l.length-live}개`:''} · 정부 지원사업은 마감이 가까운 120건까지 보여 드려요. 전체 공고는 <a href="https://www.bizinfo.go.kr/web/lay1/bbs/S1T122C128/AS/74/list.do" target="_blank" rel="noopener">기업마당 ↗</a></p>
 ${l.length?l.map(supCard).join(''):SUP.length?`<p class="note" style="margin:20px 0">지금 조건에 맞는 혜택이 없어요. 다른 대상을 골라 보세요.</p>`:`<p class="note" style="margin:20px 0">혜택 정보를 모으고 있어요. 곧 정부 지원사업과 기업 이벤트가 여기에 올라와요.</p>`}
 <p class="note" style="margin-top:14px">금액과 조건은 공고·이벤트 원문에 있는 내용만 옮겼어요. 비어 있는 칸은 원문에서 확인하세요.</p>${foot}`}
// 받을 돈 찾기 칩 → 혜택 대상
const FIND2SUP={self:'소상공인',worker:'직장인',youth:'청년',parent:'육아'};
function supFor(keys){const tags=new Set(keys.map(k=>FIND2SUP[k]).filter(Boolean));const t=todayK();
 return supSorted(SUP.filter(x=>x.tags.some(g=>tags.has(g))&&(!x.end||x.end>=t)))}

// ---------- 받을 돈 찾기 ----------
// 제도 정보는 data/benefits.json (공식 출처·기준일 확인한 값만). tags 는 어떤 조건을 고른 사람에게 보여 줄지.
const BEN=(DATA.benefits||[]);
const BTYPE=[['monthly','매달 받는 돈'],['once','한 번에 받는 돈'],['refund','돌려받는 돈']];
function findSel(){if(typeof location=='undefined'||!location.search)return new Set;const t=new URLSearchParams(location.search).get('t')||'';return new Set(t.split(',').filter(k=>FINDT.some(f=>f[0]==k)))}
let findInit=0;
function findTg2(k){if(k)findPick.has(k)?findPick.delete(k):findPick.add(k);try{history.replaceState(null,'','/find/'+(findPick.size?'?t='+[...findPick].join(','):''))}catch(e){}render()}
function benCard(b){const c=b.calc&&ALLC().find(x=>x.id==b.calc);
 return `<article class="ben"><div class="bt">${A('n-'+b.id,'bname',`<b>${b.name}</b>`)}${b.amount?`<span class="ba">${b.amount}</span>`:''}</div>
 ${b.who?`<p><em>누가</em>${b.who}</p>`:''}${b.period?`<p><em>얼마나</em>${b.period}</p>`:''}${b.apply?`<p><em>신청</em>${b.apply}</p>`:''}${b.note?`<p class="bnote">${b.note}</p>`:''}
 <div class="bl">${A('n-'+b.id,'bmore','신청 방법 자세히 ›')}${b.url?`<a href="${b.url}" target="_blank" rel="noopener">공식 안내 보기 ↗</a>`:''}${c?A('c-'+c.id,'',`${c.label} ›`):''}</div>
 <small class="asof">기준일 ${b.asof}${oldK(b.asof)?' · <b class="stale">1년 넘은 기준이에요</b>':''} · 공식 안내를 꼭 확인하세요</small></article>`}
const oldK=d=>!!d&&String(d).length>=7&&addDays(todayK(),-365)>(String(d).length==7?d+'-31':d);
// ── /benefit/{id}/ 혜택 상세: data/benefits.json 의 확인된 내용만 (steps·docs·mistakes 는 있을 때만) ──
function benPage(id){const b=BEN.find(x=>x.id==id);if(!b)return `<h1 class="h1">찾는 혜택이 없어요</h1>${A('find','hrow','<b>받을 돈 찾기로 가기 ›</b>')}${foot}`;
 const BTAGL=Object.fromEntries(FINDT),c=b.calc&&ALLC().find(x=>x.id==b.calc),key=b.name.split(/[ (]/)[0],typ=(BTYPE.find(t=>t[0]==b.type)||[0,''])[1];
 const posts=allPosts().filter(p=>(p.t+' '+(p.e||'')).includes(key)).slice(0,4);
 const sib=BEN.filter(x=>x.id!=b.id&&x.tags.some(t=>b.tags.includes(t))).slice(0,6);
 const life=(typeof LIFE!='undefined'?LIFE:[]).filter(L=>L.ben.includes(b.id));
 const ol=a=>`<ol class="bsteps">${a.map(x=>`<li>${x}</li>`).join('')}</ol>`,ul=a=>`<ul class="blist">${a.map(x=>`<li>${x}</li>`).join('')}</ul>`;
 return `<nav class="crumb">${A('find','','받을 돈 찾기')} › ${typ}</nav><h1 class="h1">${b.name}</h1>
 <p class="lsub">${b.tags.map(t=>BTAGL[t]).filter(Boolean).join(' · ')}</p>
 <section class="cardx bsum">${b.amount?`<p class="bamt">${b.amount}</p>`:''}<dl>${b.who?`<dt>누가</dt><dd>${b.who}</dd>`:''}${b.period?`<dt>얼마나·언제</dt><dd>${b.period}</dd>`:''}${b.apply?`<dt>어디서 신청</dt><dd>${b.apply}</dd>`:''}</dl>${b.note?`<p class="bnote">${b.note}</p>`:''}
 <div class="bl">${b.url?`<a class="bbtn" href="${b.url}" target="_blank" rel="noopener">공식 안내 보기 ↗</a>`:''}${c?A('c-'+c.id,'bbtn2',`${c.label}로 계산하기 ›`):''}</div></section>
 ${b.steps?`<h2>신청 순서</h2>${ol(b.steps)}`:''}
 ${b.docs?`<h2>챙길 서류</h2>${ul(b.docs)}<p class="note">기관에 따라 더 필요한 서류가 있을 수 있어요. 공식 안내에서 확인하세요.</p>`:''}
 ${b.mistakes?`<h2>자주 하는 실수</h2>${ul(b.mistakes)}`:''}
 ${posts.length?`<h2>관련 글</h2>${posts.map(p=>A(p.id,'hrow',`<b>${p.t}</b><small>${p.c} · ${p.d}</small>`)).join('')}`:''}
 ${life.length?`<h2>이럴 때 함께 챙겨요</h2>${life.map(L=>A('l-'+L.k,'hrow',`<b>${L.e} ${L.t}할 때 받을 돈</b><small>${L.d}</small>`)).join('')}`:''}
 ${sib.length?`<h2>함께 받을 수 있는 돈</h2>${sib.map(x=>A('n-'+x.id,'hrow',`<b>${x.name}</b><small>${x.amount||x.period||''}</small>`)).join('')}`:''}
 <p class="note" style="margin-top:14px">기준일 ${b.asof}${b.src?` (${b.srcUrl?`<a href="${b.srcUrl}" target="_blank" rel="noopener">${b.src}</a>`:b.src})`:''}.${oldK(b.asof)?' <b class="stale">1년 넘은 기준이라 바뀐 점이 있을 수 있어요.</b>':''} 금액과 조건은 해마다 바뀌어요. 받을 수 있는지는 공식 안내에서 꼭 확인하세요. 받는돈은 주민번호·계좌 같은 개인정보를 받지 않아요.</p>${foot}`}
// ── /check/ 지원금 진단: 버튼 질문 5개 → 해당할 수 있는 혜택. 답은 이 화면에만 있고 저장·전송하지 않아요 ──
const DQ=[['age','나이가 어떻게 되세요?',[['y','19~34세'],['m','35~64세'],['s','65세 이상']]],
 ['work','지금 어떤 일을 하세요?',[['w','회사원'],['p','알바'],['f','프리랜서·1인 사업자'],['b','자영업(직원 있음)'],['j','구직 중·퇴사'],['u','대학생'],['n','일 안 해요']]],
 ['kid','아이가 있나요?',[['g','임신 중'],['k0','0~1세'],['k2','2~8세'],['k9','9~20세'],['no','없어요']],1],
 ['life','해당하는 걸 모두 고르세요',[['r','월세 살아요'],['mr','2024년 이후 혼인신고'],['sp','한부모 가정'],['dis','등록 장애인'],['fm','농사지어요'],['none','해당 없어요']],1],
 ['inc','가구 형편은 어떤가요?',[['l','기초생활수급·차상위'],['t','넉넉하지 않은 편'],['h','보통 이상']]]];
let dqa={};
function dqPick(k,v,multi){if(multi){const a=new Set(dqa[k]||[]);if(v=='no'||v=='none'){dqa[k]=[v]}else{a.delete('no');a.delete('none');a.has(v)?a.delete(v):a.add(v);dqa[k]=[...a]}}else dqa[k]=v;render()}
function dqMatch(a){const has=(k,v)=>Array.isArray(a[k])?a[k].includes(v):a[k]==v,W=x=>x.split('').some(c=>a.work==c);
 const kid0=has('kid','k0'),kid2=has('kid','k2'),preg=has('kid','g'),low=a.inc=='l',notHigh=a.inc!='h',working=W('wpfb'),rent=has('life','r');
 const R={'pregnancy-voucher':preg,'maternity-leave':preg&&a.work=='w','paternity-leave':preg&&a.work=='w','birth-pay-uninsured':preg&&W('fb'),
 'first-voucher':kid0,'parent-pay':kid0,'child-allowance':kid0||kid2,'parental-leave':a.work=='w'&&(kid0||kid2),'child-tax-credit':has('kid','k9'),
 unemployment:a.work=='j','early-reemploy':a.work=='j',kua:a.work=='j'&&notHigh,'tomorrow-card':W('wpj')||a.age=='y',
 eitc:working&&notHigh,'youth-rent':a.age=='y'&&rent&&notHigh,'youth-savings':a.age=='y'&&(working||a.work=='u'),kpass:true,
 'national-scholarship':a.work=='u',durunuri:a.work=='b','yellow-umbrella':W('fb'),'income-tax':a.work=='f',yearend:W('wp'),
 'rent-credit':rent&&W('wp'),'marriage-credit':has('life','mr')&&working,'basic-pension':a.age=='s'&&notHigh,'senior-job':a.age=='s','nps-old-age':a.age=='s',
 'housing-benefit':low,livelihood:low,'medical-aid':low,'education-benefit':low&&(kid2||has('kid','k9')),'single-parent':has('life','sp')&&(kid0||kid2||has('kid','k9'))&&notHigh,'disability-pension':has('life','dis')&&notHigh,'disability-allowance':has('life','dis')&&(low||a.inc=='t'),'farm-direct-pay':has('life','fm'),'energy-voucher':low&&(a.age=='s'||kid0||kid2||preg),'culture-card':low};
 return BEN.filter(b=>R[b.id])}
// 진단 결과 공유: 고른 답만 주소에 담아요 (이름·개인정보 없음)
function dqUrl(){const q=DQ.map(([k])=>dqa[k]?k+'='+(Array.isArray(dqa[k])?dqa[k].join('.'):dqa[k]):'').filter(Boolean).join('&');return location.origin+'/check/?'+q}
function dqLoad(){try{const p=new URLSearchParams(location.search);let n=0;for(const [k,t,opts,multi] of DQ){const v=p.get(k);if(!v)continue;const ok=v.split('.').filter(x=>opts.some(o=>o[0]==x));if(!ok.length)continue;dqa[k]=multi?ok:ok[0];n++}return n}catch(e){return 0}}
async function dqShare(){const url=dqUrl(),n=dqMatch(dqa).length,text=`받는돈 진단: 받을 수 있을지 모르는 돈 ${n}개`;
 try{if(navigator.share){await navigator.share({title:'받는돈 지원금 진단',text,url});return}}catch(e){return}
 try{await navigator.clipboard.writeText(url);const b=document.getElementById('dqsh');if(b){b.textContent='링크를 복사했어요';setTimeout(()=>{b.textContent='결과 공유하기'},2000)}}catch(e){prompt('이 링크를 복사하세요',url)}}
function checkPage(){const done=DQ.filter(q=>dqa[q[0]]&&(!Array.isArray(dqa[q[0]])||dqa[q[0]].length)).length,all=done==DQ.length;
 const qs=DQ.map(([k,t,opts,multi],i)=>`<section class="cardx dq"><p class="dqn">${i+1}/${DQ.length}${multi?' · 여러 개 고를 수 있어요':''}</p><h2>${t}</h2><div class="fchips">${opts.map(([v,l])=>{const on=multi?(dqa[k]||[]).includes(v):dqa[k]==v;return `<button type="button" class="${on?'on':''}" aria-pressed="${on}" onclick="dqPick('${k}','${v}',${multi?1:0})">${l}</button>`}).join('')}</div></section>`).join('');
 let res='';if(all){const L=dqMatch(dqa),urgent=L.filter(b=>/끝나요|마감|까지/.test(b.note||''));
  res=`<section class="cardx dres" id="dres"><h2>진단 결과</h2><p class="dcount">받을 수 있을지 모르는 돈 <b>${L.length}</b>개</p><p class="note">고른 답으로 대략 골랐어요. 실제로 받을 수 있는지는 각 공식 안내에서 소득·재산 기준을 확인하세요.</p>
  ${urgent.length?`<p class="hct" style="margin-top:12px">⏰ 기한부터 확인하세요</p>${urgent.map(b=>A('n-'+b.id,'hrow',`<b>${b.name}</b><small>${b.note}</small>`)).join('')}`:''}
  ${BTYPE.map(([k,l])=>{const xs=L.filter(b=>b.type==k);return xs.length?`<p class="hct" style="margin-top:14px">${l} · ${xs.length}개</p>${xs.map(b=>A('n-'+b.id,'hrow',`<b>${b.name}</b><small>${b.amount||b.period||''}</small>`)).join('')}`:''}).join('')}
  <div class="shr" style="margin-top:14px"><button type="button" class="btn" id="dqsh" onclick="dqShare()">결과 공유하기</button><button type="button" class="btn ghost" onclick="dqa={};history.replaceState(null,'','/check/');render();scrollTo(0,0)">처음부터 다시</button>${A('month','btn ghost','이번 달 꼭 챙길 돈 보기')}</div><p class="note" style="margin-top:8px">공유 링크에는 고른 답만 들어가요. 이름이나 개인정보는 담기지 않아요.</p></section>`}
 return `<h1 class="h1">지원금 진단</h1><p class="lsub">버튼 5번만 누르면 받을 수 있을지 모르는 돈을 골라 드려요. 이름·주민번호 같은 개인정보는 묻지 않고, 답은 저장하지 않아요(공유하기를 누를 때만 고른 답이 링크에 담겨요).</p>
 ${qs}${all?res+A('b-gov-money-smishing','scam','⚠️ "지원금 신청하세요" 링크 문자는 사기예요. 구별법 보기 ›'):`<p class="note" style="margin-top:12px">${DQ.length-done}개 남았어요.</p>`}${foot}`}
// ── /life/ 인생 이벤트별로 받을 돈·할 일 ──
// steps: [언제, 할 일, 링크(선택: 공식 URL 또는 'c-계산기')]. ben: data/benefits.json 의 id. 금액은 확인된 것만.
const LIFE=[
 {k:'marriage',e:'💍',t:'결혼',d:'혼인신고부터 연말정산까지',
  steps:[['혼인신고 할 때','혼인신고는 시·구청이나 읍·면사무소에서 해요. 결혼세액공제는 2024~2026년에 혼인신고한 사람만 받아요','https://www.gov.kr'],
   ['다음 해 연말정산','결혼세액공제: 부부 각자 50만원, 평생 한 번 (2024~2026년 혼인신고분)','https://www.hometax.go.kr'],
   ['다음 해 연말정산','배우자 연 소득이 100만원 이하(근로소득만 있으면 총급여 500만원 이하)면 배우자 기본공제를 받을 수 있어요','https://www.hometax.go.kr'],
   ['집 구할 때','신혼부부 전세·구입 대출은 조건이 자주 바뀌어요. 주택도시기금에서 지금 기준을 확인하세요','https://nhuf.molit.go.kr'],
   ['돈 모을 때','둘이 합쳐 목표를 정하고 매달 얼마씩 모을지 계산해 보세요','c-goal-100m']],
  calcs:['goal-100m','loan','salary'],ben:['marriage-credit','rent-credit','eitc'],
  src:'결혼세액공제: 정책브리핑 「자주 묻는 연말정산 ⑧결혼 세액공제?」(2024-11-26) 기준 · 2026-11-19 확인'},
 {k:'birth',e:'👶',t:'출산',d:'출생신고 때 한 번에 신청하는 돈',
  steps:[['임신 중','임신·출산 진료비 바우처(국민행복카드)는 건강보험공단·카드사에서 신청해요','https://www.nhis.or.kr'],
   ['출생신고 할 때','부모급여·아동수당·첫만남이용권을 행정복지센터나 복지로에서 한 번에 신청할 수 있어요 (출생 후 60일 안에)','https://www.bokjiro.go.kr'],
   ['아이 키우는 동안','육아휴직급여는 고용24에서 신청해요','https://www.work24.go.kr'],
   ['다음 해 5월','자녀장려금 대상인지 확인하세요','https://www.hometax.go.kr'],
   ['다음 해 연말정산','자녀가 있으면 자녀세액공제·출산입양 세액공제를 받을 수 있어요','https://www.hometax.go.kr']],
  calcs:['goal','savings'],ben:['pregnancy-voucher','maternity-leave','paternity-leave','birth-pay-uninsured','parent-pay','child-allowance','first-voucher','parental-leave','child-tax-credit','eitc']},
 {k:'moving',e:'📦',t:'이사',d:'대출·전입신고·월세 지원',
  steps:[['집 고를 때','대출이면 매달 얼마씩 갚는지 먼저 계산해 보세요','c-loan'],
   ['기존 대출 갚을 때','중도상환수수료가 있는지 약정서를 보고 계산해 보세요','c-prepay-fee'],
   ['이사한 날부터 14일 안에','전입신고를 해요 (주민등록법). 정부24에서 온라인으로도 돼요','https://www.gov.kr'],
   ['계약서 받으면','전입신고와 함께 확정일자를 받아 두면 보증금을 지키는 데 도움이 돼요','https://www.gov.kr'],
   ['월세 사는 청년이면','청년월세 지원 대상인지 확인하세요','https://www.bokjiro.go.kr'],
   ['다음 해 연말정산','무주택 세대주라면 월세 세액공제를 받을 수 있는지 확인하세요','https://www.hometax.go.kr']],
  calcs:['loan','prepay-fee','deposit'],ben:['rent-credit','youth-rent','housing-benefit']},
 {k:'resign',e:'🚪',t:'퇴사',d:'퇴직금·실업급여·세금 정리',
  steps:[['퇴사 전','퇴직금·남은 연차수당·실업급여를 한 번에 계산해 보세요','c-resign'],
   ['퇴사 후 14일 안에','퇴직금은 퇴사 후 14일 안에 받아야 해요 (근로자퇴직급여 보장법). 늦으면 회사에 먼저 물어보세요','c-severance'],
   ['퇴사 후 바로','실업급여는 고용24에서 구직 등록 후 신청해요. 퇴사 다음 날부터 12개월 안에 다 받아야 해서 늦으면 손해예요','https://www.work24.go.kr'],
   ['실업급여가 안 되면','국민취업지원제도를 확인하세요','https://www.work24.go.kr'],
   ['건강보험','지역가입자로 바뀌어 보험료가 오를 수 있어요. 임의계속가입을 신청할 수 있는지 건강보험공단에서 확인하세요','https://www.nhis.or.kr'],
   ['다음 해 5월','중간에 퇴사해서 연말정산을 못 했다면 5월 종합소득세 신고 때 정산해요','https://www.hometax.go.kr'],['정리하면서','회사 다니며 만든 계좌·보험·카드 포인트에 잊은 돈이 없는지 확인하세요','hidden']],
  calcs:['resign','severance','unemployment'],ben:['unemployment','early-reemploy','kua','tomorrow-card']},
 {k:'retire',e:'🌿',t:'은퇴',d:'연금과 모아 둔 돈 점검',
  steps:[['은퇴 5~10년 전','국민연금공단 「내 연금 알아보기」에서 예상 연금액을 확인하세요','https://www.nps.or.kr'],
   ['은퇴 5~10년 전','목표 노후자금까지 매달 얼마씩 더 모아야 하는지 계산해 보세요','c-goal'],
   ['퇴직할 때','퇴직금·퇴직연금은 IRP로 옮기면 세금을 나중에 낼 수 있어요. 가입한 금융회사에서 확인하세요',''],['은퇴 전 한 번','오래된 예금·보험·주식 중 잊은 돈이 없는지 한 번에 확인하세요','hidden'],
   ['만 65세 이후','기초연금은 소득·재산 기준이 있어요. 복지로에서 대상인지 확인하세요','https://www.bokjiro.go.kr']],
  calcs:['goal','compound','deposit'],ben:['nps-old-age','basic-pension','senior-job']}];
const LIFEBY=Object.fromEntries(LIFE.map(x=>[x.k,x]));
function lifeIdx(){return `<h1 class="h1">인생 이벤트별 받을 돈</h1><p class="lsub">결혼, 출산, 이사, 퇴사, 은퇴 때 챙길 돈과 할 일을 순서대로 모았어요</p>
 <div class="lgrid">${LIFE.map(x=>A('l-'+x.k,'lcard',`<span class="le">${x.e}</span><b>${x.t}</b><small>${x.d}</small>`)).join('')}</div>${foot}`}
function lifePage(k){const x=LIFEBY[k];if(!x)return lifeIdx();
 const lk=(u,t)=>!u?t:u=='hidden'?A('hidden','','잠자는 내 돈 찾기 ›'):u.startsWith('c-')?A(u,'',t+' ›'):`<a href="${u}" target="_blank" rel="noopener">${t} ↗</a>`;
 const bens=x.ben.map(id=>BEN.find(b=>b.id==id)).filter(Boolean);
 return `<div class="crumb">${A('life','','인생 이벤트')} › ${x.t}</div><h1 class="h1">${x.e} ${x.t} 할 때 받을 돈·할 일</h1><p class="lsub">${x.d}</p>
 <ol class="ltl">${x.steps.map(([w,t,u])=>`<li><em>${w}</em><p>${t}</p>${u?`<div class="ll">${lk(u,u.startsWith('c-')?'계산하기':'공식 사이트')}</div>`:''}</li>`).join('')}</ol>
 ${bens.length?`<h2 class="lh">받을 수 있는 돈</h2>${bens.map(benCard).join('')}`:''}
 <h2 class="lh">바로 계산</h2><div class="lcalc">${x.calcs.map(id=>ALLC().find(c=>c.id==id)).filter(Boolean).map(c=>A('c-'+c.id,'gcard',`<div><b class="one">${c.label}</b></div><span>›</span>`)).join('')}</div>
 <div class="fn bot"><p>조회·신청은 공식 사이트에서 해요. 받는돈은 개인정보를 받지 않아요.</p>${x.src?`<p>${x.src}</p>`:''}<p>제도는 자주 바뀌어요. 금액·조건은 공식 안내를 꼭 확인하세요.</p></div>
 <nav class="lnav">${LIFE.filter(y=>y.k!=k).map(y=>A('l-'+y.k,'',`${y.e} ${y.t}`)).join('')}</nav>${foot}`}
// ── 신고·신청 마감 달력 (/deadlines/) ──
const DL=(DATA.deadlines||[]).filter(x=>x.end>=todayK());let dlT='전체';
// ── 이번 달 꼭 챙길 것 (/month/): 마감 달력 + data/musts.json. 오늘부터 31일 안에 열려 있거나 열리는 것 ──
const addDays=(k,n)=>new Date(+new Date(k+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
function monthPicks(from,to){const t=todayK(),a=from==null?t:addDays(t,from),b=addDays(t,to==null?31:to);
 return [...(DATA.musts||[]),...DL].filter(x=>x.end>=a&&x.start<=b&&(from==null||x.start>=a)).sort((x,y)=>(x.start>t)-(y.start>t)||x.end.localeCompare(y.end))}
const md=k=>`${+k.slice(5,7)}월 ${+k.slice(8,10)}일`;
function mustState(x){const t=todayK();if(x.start>t)return [`${md(x.start)} 시작`,'soon'];const n=dday(x.end);if(x.until)return ['지금 할 수 있어요','on'];return [n==0?'오늘 마감':`D-${n}`,n<=7?'hot':'on']}
function mustCard(x){const [lab,cls]=mustState(x),c=x.calc&&ALLC().find(k=>k.id==x.calc),b=x.ben&&BEN.find(k=>k.id==x.ben);
 return `<article class="must"><div class="mt"><b>${x.name}</b><span class="mst ${cls}">${lab}</span></div>
 <p class="mper">${md(x.start)} ~ ${x.until||md(x.end)}${x.moved?' (주말이라 미뤄짐)':''}</p>
 ${x.why?`<p>${x.why}</p>`:`<p>${x.who||''}</p>`}${x.tip?`<p class="mtip">${x.tip}</p>`:''}
 <div class="bl">${x.url?`<a href="${x.url}" target="_blank" rel="noopener">공식 사이트 ↗</a>`:''}${b&&b.url?`<a href="${b.url}" target="_blank" rel="noopener">공식 안내 ↗</a>`:''}${c?A('c-'+c.id,'',`${c.label} ›`):''}${x.until?'':calBtn({id:x.key||x.id,name:x.name,end:x.end,desc:x.why||x.who,url:x.url})}</div>
 <small class="asof">${x.must?`근거: ${x.src} (${x.asof})${oldK(x.asof)?' · <b class="stale">1년 넘은 기준이에요</b>':''}`:`근거: ${x.law||''}`}</small></article>`}
// 2027년 달라지는 돈: st ok=확정, mid=국회 심의 중, gov=정부안. 12월 국회 처리 뒤 숫자와 상태를 다시 확인한다.
const Y27=[
 {st:'ok',name:'최저임금 시급 10,700원',what:'2027년 1월 1일부터 시급 10,700원, 주 40시간 기준 월 2,236,300원이에요. 2026년(10,320원)보다 380원 올라요.',c:'minwage-check',src:'고용노동부 고시',asof:'2026-08-05',url:'https://www.minimumwage.go.kr'},
 {st:'ok',name:'생계급여 1인 월 최대 87만 5,533원',what:'기준 중위소득이 6.7% 올라 4인 가구 692만 9,885원이 돼요. 생계급여 최대 금액은 1인 가구 87만 5,533원, 4인 가구 221만 7,563원이에요.',src:'보건복지부 중앙생활보장위원회 의결',asof:'2026-07-28',url:'https://www.bokjiro.go.kr'},
 {st:'ok',name:'결혼세액공제는 2026년 혼인신고까지',what:'한 사람 50만 원(부부 100만 원)을 돌려받는 결혼세액공제는 2024~2026년 혼인신고한 경우만 해당돼요. 2027년에 혼인신고하면 받을 수 없어요.',ben:'marriage-credit',src:'정책브리핑 「자주 묻는 연말정산 ⑧결혼 세액공제?」',asof:'2024-11-26',url:'https://www.korea.kr/news/policyNewsView.do?newsId=148936697'},
 {st:'mid',name:'기초연금 소득별 3단계로',what:'소득 하위 30%는 월 38만 원(약 3만 원 인상), 30~45%는 35만 9,000원, 45~70%는 약 35만 원이에요. 하위 45% 이하 부부는 부부감액이 20%에서 10%로 줄어요. 기초연금법 개정안이 국회 상임위 소위원회를 통과했고 아직 확정 전이에요.',ben:'basic-pension',src:'국회 보건복지위 법안소위 통과 보도',asof:'2026-11-25',url:'https://fnnews.com/news/202611252000518851'},
 {st:'gov',name:'아동수당 월 20만 원으로 개편',what:'정부 예산안은 아동기본수당을 월 20만 원(현금 10만 원 + 지역사랑상품권 10만 원)으로 올리고, 2027년 10세 미만부터 해마다 한 살씩 넓혀 2030년 12세까지 주는 내용이에요. 2027년 7월 이후 출생아부터 적용하는 방안이 검토되고 있어요.',ben:'child-allowance',src:'보건복지부 2027년 예산안',asof:'2026-09-04',url:'https://www.korea.kr/news/policyNewsView.do?newsId=148971270'},
 {st:'gov',name:'아이맞이지원금 첫째 1,000만 원',what:'정부 예산안은 첫만남이용권과 부모급여를 아이맞이지원금으로 합쳐 첫째 1,000만 원, 둘째 1,200만 원, 셋째 이상 1,500만 원을 1년 동안 나눠 주는 내용이에요. 확정 전이라 지금 아이는 기존 부모급여·첫만남이용권을 그대로 신청하세요.',ben:'parent-pay',src:'보건복지부 2027년 예산안',asof:'2026-09-04',url:'https://www.korea.kr/news/policyNewsView.do?newsId=148971270'},
 {st:'ok',name:'월세 세액공제 한도 1,400만 원',what:'무주택 근로자(총급여 8,000만 원 이하)가 공제받는 월세 한도가 연 1,000만 원에서 1,400만 원으로 늘어요. 공제율은 15%, 총급여 5,500만 원 이하는 17%예요. 2027년 1월 1일 이후에 내는 월세부터예요. 청년은 2027~2029년에 낸 월세에 17%를 적용해요(나이 기준은 시행령 확인 필요).',ben:'rent-credit',src:'조세특례제한법 제95조의2 (법률 제22152호, 2026.12.22 공포)',asof:'2026-12-31',url:'https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292831&ancYd=20261222&ancNo=22152&efYd=20270101'},
 {st:'ok',name:'프리랜서 원천징수 3.3% → 2.2%',what:'2027년 1월 1일 이후 받는 인적용역 사업소득부터 소득세 2%와 지방소득세 0.2%만 떼요. 의료·보건 용역, 보험모집인, 방문판매원, 음료품 배달원은 3.3% 그대로예요. 1년 세금은 같고 미리 떼는 돈만 줄어요.',c:'freelance',src:'소득세법 개정(2026.12.2 국회 통과), 재정경제부 공고 제2026-213호',asof:'2026-12-18',url:'https://opinion.lawmaking.go.kr/gcom/ogLmPp/87942'},
 {st:'ok',name:'월급에서 떼는 4대보험 월 1만 1천 원↑',what:'2027년 1월부터 국민연금이 10%(근로자 5%), 장기요양이 건강보험료의 13.90%, 고용보험 실업급여분이 2.0%(근로자 1.0%)로 올라요. 건강보험은 7.19% 그대로예요. 월급 300만 원이면 근로자 몫이 291,520원에서 302,840원으로 11,320원 늘어요.',c:'insurance',src:'국민연금법 부칙(2025년 개정), 노인장기요양보험법 시행령(2026.12.22 국무회의), 고용보험료징수법 시행령(2026.12.29 국무회의), 건강보험정책심의위원회(2026.9.8)',asof:'2026-12-31',url:'https://www.korea.kr/briefing/policyBriefingView.do?newsId=156780681'}];
const Y27S={ok:['확정','on'],mid:['국회 심의 중','soon'],gov:['정부안','soon']};
function y27Page(){const card=x=>{const [lab,cls]=Y27S[x.st],c=x.c&&ALLC().find(k=>k.id==x.c),b=x.ben&&BEN.find(k=>k.id==x.ben);
 return `<article class="must"><div class="mt"><b>${x.name}</b><span class="mst ${cls}">${lab}</span></div><p>${x.what}</p><div class="bl"><a href="${x.url}" target="_blank" rel="noopener">근거 자료 ↗</a>${b?A('n-'+b.id,'',`${b.name} 안내 ›`):''}${c?A('c-'+c.id,'',`${c.label} ›`):''}</div><small class="asof">근거: ${x.src} (${x.asof})</small></article>`};
 return `<h1 class="h1">2027년 달라지는 돈</h1><p class="lsub">2026년 11월 26일 기준 · 확정된 것과 아직 바뀔 수 있는 것을 나눠 표시했어요</p>
 <p class="note" style="margin:0 0 6px"><b>정부안</b>과 <b>국회 심의 중</b>은 아직 확정이 아니에요. 국회 처리 과정에서 금액과 시기가 바뀔 수 있어요. 확정되면 이 페이지를 고쳐 둘게요.</p>
 <h2>확정 <small>${Y27.filter(x=>x.st=='ok').length}개</small></h2>${Y27.filter(x=>x.st=='ok').map(card).join('')}
 <h2>바뀔 수 있어요 <small>${Y27.filter(x=>x.st!='ok').length}개</small></h2>${Y27.filter(x=>x.st!='ok').map(card).join('')}
 <h2>더 챙겨 보기</h2>${[['month','이번 달 꼭 챙길 돈','올해 안에 끝내야 할 세액공제·신청'],['find','받을 돈 찾기','지금 받을 수 있는 지원금·수당'],['deadlines','신고·신청 마감 달력','2027년 마감 일정']].map(([to,a,b])=>A(to,'hrow',`<b>${a}</b><small>${b}</small>`)).join('')}${foot}`}
// ── 소상공인 지원금 (/biz/): 내 가게 상황 → 맞는 지원(금액 크게·상태 색) + 지역별 지금 신청할 수 있는 공고(기업마당, 대출 제외) ──
let bizR='전체',bizTab='';try{bizR=localStorage.getItem('gd-bizr')||'전체'}catch(e){}
const BIZFOR={all:'모든 사장님',solo:'1인 사장님',staff:'직원 있는 가게',small:'연 매출 1억 400만 원 미만',online:'온라인 판매하는 가게',close:'폐업을 앞둔 사장님',birth:'출산하는 1인 사장님'};
const BIZCAT={cost:'고정비 줄이기',store:'가게 바꾸기',sales:'판로 넓히기',crisis:'위기·폐업',birth:'출산'};
const BIZTABS=[['open','지금 신청'],['always','언제든 신청'],['wait','다음 공고 대기']];
function bizSet(r){bizR=r;try{localStorage.setItem('gd-bizr',r)}catch(e){}render()}
function bizTabSet(t){bizTab=t;render()}
function bizSt(x){const t=todayK(),md=t.slice(5);
 if(x.st=='open')return t>=x.open&&t<=x.until?['open','지금 신청']:['wait','다음 공고 대기'];
 if(x.st=='season')return md>=x.win[0]&&md<=x.win[1]?['open','지금 신청']:['wait',x.next+' 신청'];
 if(x.st=='wait')return ['wait',x.next+' 대기'];return ['always','언제든 신청']}
function bizPage(){const cy=DATA.bizcyc||[],L=DATA.biz||[];
 const cnt=t=>cy.filter(x=>bizSt(x)[0]==t).length,tab=bizTab||(cnt('open')?'open':'always'),pick=cy.filter(x=>bizSt(x)[0]==tab);
 const card=x=>{const b=x.ben&&BEN.find(k=>k.id==x.ben),[sc,sl]=bizSt(x);
  return `<article class="bzc bzc-${x.cat}"><div class="bzc-top"><span class="bzc-cat">${BIZCAT[x.cat]}</span><span class="bzc-st bzc-${sc}">${sl}</span></div>
  <p class="bzc-amt">${x.amt}</p><h3 class="bzc-name">${x.name}</h3><p class="bzc-one">${x.one}</p><p class="bzc-for">대상 · ${x.fit.map(f=>BIZFOR[f]).join(', ')}</p>
  <div class="bzc-act"><a class="bzc-go" href="${x.url}" target="_blank" rel="noopener">신청·조회</a>${b?A('n-'+b.id,'bzc-more','안내 보기'):''}${x.until?calBtn({id:x.id,name:x.name,end:x.until,desc:x.one,url:x.url},'bzc-cal'):''}</div>
  <details class="bzc-det"><summary>자세히</summary><p>${x.what}</p><p class="bz-when">${x.when}</p><small class="asof">근거: <a href="${x.srcUrl}" target="_blank" rel="noopener">${x.src}</a> (${x.asof})${oldK(x.asof)?' · <b class="stale">1년 넘은 기준이에요</b>':''}</small></details></article>`};
 const regs=['전체','전국',...['서울','경기','인천','강원','충북','충남','대전','세종','전북','전남','광주','경북','대구','경남','부산','울산','제주'].filter(r=>L.some(x=>x.r==r))];
 const list=L.filter(x=>bizR=='전체'||x.r==bizR);
 const row=x=>{const d=dday(x.e);return `<a class="bz-row${d<=3?' hot':''}" href="${x.u}" target="_blank" rel="noopener"><span class="bz-d"><small>마감</small>${d==0?'오늘':'D-'+d}</span><span class="bz-t"><b>${x.n}</b><small><span class="bz-reg">${x.r}</span>${x.h} · ${x.e.slice(5).replace('-','/')}까지</small></span></a>`};
 return `<h1 class="h1">소상공인 지원금</h1><p class="lsub">대출·보증은 빼고, 사장님이 받는 돈만 모았어요</p>
 <div class="bz-tabs" role="tablist">${BIZTABS.map(([t,l])=>`<button type="button" role="tab" aria-selected="${tab==t}" class="${tab==t?'on':''}" onclick="bizTabSet('${t}')">${l}<small>${cnt(t)}</small></button>`).join('')}</div>
 <div class="bzc-grid">${pick.map(card).join('')}</div>
 <p class="bz-warn">정부 지원사업은 누구나 무료로 직접 신청할 수 있어요. "대신 받아 줄게요"라며 수수료·착수금을 받거나 보험 가입을 권하는 건 불법일 수 있어요. 신고 ☎1533-0100</p>
 <h2 id="bz-now">지금 신청할 수 있는 공고 <small>${L.length}건</small></h2>
 <p class="note" style="margin:0 0 8px">기업마당에 올라온 정부·지자체·기관 공고 중 소상공인 대상만 매일 새벽 골라 와요. 조건과 금액은 공고 원문에서 확인하세요.</p>
 <div class="fchips bz-chips" role="group" aria-label="지역 고르기">${regs.map(r=>`<button type="button" class="${bizR==r?'on':''}" onclick="bizSet('${r}')">${r}${r=='전체'?'':` ${L.filter(x=>x.r==r).length}`}</button>`).join('')}</div>
 <div class="bz-list">${list.length?list.map(row).join(''):'<p class="note">이 지역에 지금 신청할 수 있는 공고가 없어요. 전국 공고도 확인해 보세요.</p>'}</div>
 <section class="cardx bz-tax"><p class="hct">세금 신고 시기</p><p>1월 부가가치세 · 5월 종합소득세 · 7월 부가가치세 · 11월 중간예납. 기한을 넘기면 가산세가 붙어요.</p>${A('deadlines','hrow','<b>신고·신청 마감 달력</b><small>휴대폰 캘린더에 한 번에 넣기</small>')}</section>
 <h2>더 찾아보기</h2>${[['find','받을 돈 찾기','자영업·사장님 상황으로 보기'],['c-labor-cost','직원 인건비 계산기','4대보험 사업주 부담까지'],['c-card-fee','카드 수수료 계산기','입금액 미리 보기']].map(([t,a,b])=>A(t,'hrow',`<b>${a}</b><small>${b}</small>`)).join('')}
 <section class="cardx" style="margin-top:14px"><p class="hct">공식 창구</p>${[['https://www.sbiz24.kr','소상공인24','소상공인 지원사업 신청'],['https://www.bizinfo.go.kr','기업마당','정부·지자체 지원사업 공고 모음'],['https://www.gov.kr','보조금24 (정부24)','내 조건에 맞는 정부 혜택 조회'],['https://www.work24.go.kr','고용24','고용 관련 지원금']].map(([u,a,b])=>`<a class="hrow" href="${u}" target="_blank" rel="noopener"><b>${a} ↗</b><small>${b}</small></a>`).join('')}</section>${foot}`}
// ── 공무원 월급 달력 (/gongmu/): 「공무원수당 등에 관한 규정」(시행 2026.10.2)에 날짜가 정해진 수당만.
//    정근수당 제7조·별표2(1·7월, 근무연수별 10~50%, 가산금 매달), 명절휴가비 제18조의3(설·추석 60%), 정액급식비 제18조(월 16만), 연가보상비 제18조의5(6·12월, 86%×1/30) ──
const GMY=[['2년 미만',10,3,3],['2년 이상 5년 미만',20,3,3],['5년 이상 6년 미만',25,5,4],['6년 이상 7년 미만',30,5,4],['7년 이상 8년 미만',35,5,5],['8년 이상 9년 미만',40,5,5],['9년 이상 10년 미만',45,5,5],['10년 이상 15년 미만',50,6,6],['15년 이상 20년 미만',50,8,8],['20년 이상 25년 미만',50,11,11],['25년 이상',50,13,13]];
const GMHOL={2026:[['설날',2,17],['추석',9,25]],2027:[['설날',2,7],['추석',9,15]]};
let gmS={p:'',y:'1',k:'g'};try{gmS=Object.assign(gmS,JSON.parse(localStorage.getItem('gd-gm')||'{}'))}catch(e){}
function gmSet(k,v){gmS[k]=v;try{localStorage.setItem('gd-gm',JSON.stringify(gmS))}catch(e){}render()}
function gmPage(){const t=todayK(),Y=+t.slice(0,4)+(+t.slice(5,7)>=11?1:0),hol=GMHOL[Y]||[],P=(+gmS.p||0)*1e4,[yl,rate,ga,gaM]=GMY[+gmS.y]||GMY[1],add=(gmS.k=='m'?gaM:ga)*1e4,has=P>0;
 const geun=P*rate/100,hv=P*0.6,day=P*0.86/30,base=P+160000+add;
 const W=x=>has?won(x):'—';
 const ms=Array.from({length:12},(_,i)=>{const m=i+1,it=[];
  if(m==1||m==7)it.push(['정근수당',`월봉급액의 ${rate}%`,geun]);
  hol.filter(h=>h[1]==m).forEach(h=>it.push([`명절휴가비 (${h[0]})`,`${h[1]}월 ${h[2]}일 · 월봉급액의 60%`,hv]));
  if(m==6||m==12)it.push(['연가보상비',m==6?'남은 연가가 10일 이상이면 5일분':'못 쓴 연가 일수만큼 (6월분 빼고)',null]);
  return {m,it}});
 const extra=geun*2+hv*hol.length;
 const row=({m,it})=>`<div class="gm-m${it.some(x=>x[2])?' gm-on':''}"><span class="gm-mo">${m}월</span><div class="gm-it">${it.length?it.map(([a,b,c])=>`<p><b>${a}</b><small>${b}</small>${c!=null?`<em>${W(c)}</em>`:''}</p>`).join(''):'<p class="gm-none"><small>정해진 날 나오는 수당 없음 · 기본 월급만</small></p>'}</div></div>`;
 return `<h1 class="h1">공무원 월급 달력</h1><p class="lsub">${Y}년 · 정근수당·명절휴가비처럼 정해진 달에 더 나오는 돈을 한눈에</p>
 <section class="cardx gm-in"><label for="gm-p">내 월봉급액 <small>봉급표의 호봉 금액, 세전</small></label><div class="gm-row"><input id="gm-p" type="number" inputmode="numeric" placeholder="예: 250" value="${gmS.p}" onchange="gmSet('p',this.value)"><span>만원</span></div>
 <label for="gm-y">근무연수</label><select id="gm-y" onchange="gmSet('y',this.value)">${GMY.map((g,i)=>`<option value="${i}"${+gmS.y==i?' selected':''}>${g[0]}</option>`).join('')}</select>
 <div class="seg gm-k" role="group" aria-label="직종">${[['g','일반 공무원·경찰·소방'],['m','군인 (하사 이상)']].map(([k,l])=>`<button type="button" class="${gmS.k==k?'on':''}" onclick="gmSet('k','${k}')">${l}</button>`).join('')}</div>
 <p class="note" style="margin:6px 0 0">월봉급액은 <a href="https://www.mpm.go.kr/mpm/info/resultPay/bizSalary/2026/" target="_blank" rel="noopener">인사혁신처 봉급표 ↗</a>에서 내 직급·호봉으로 찾을 수 있어요.</p></section>
 ${has?`<div class="gm-sum"><div><small>매달 기본 (봉급 + 급식비 + 정근수당 가산금)</small><b>${won(base)}</b></div><div><small>${Y}년 정해진 달에 더 나오는 돈</small><b>+ ${won(extra)}</b></div></div>`:'<p class="note">월봉급액을 넣으면 달마다 금액이 나와요.</p>'}
 <h2>달마다 더 나오는 돈</h2><div class="gm-cal">${ms.map(row).join('')}</div>
 ${has?`<p class="note">연가보상비는 하루에 약 ${won(day)} (월봉급액 × 86% ÷ 30)이에요. 남은 연가 일수에 곱하면 돼요.</p>`:''}
 <h2>매달 나오는 돈</h2>
 <article class="must"><div class="mt"><b>정액급식비 월 16만 원</b></div><p>보수지급일마다 함께 나와요.</p><small class="asof">근거: 공무원수당 등에 관한 규정 제18조</small></article>
 <article class="must"><div class="mt"><b>정근수당 가산금 · 내 근무연수면 월 ${gmS.k=='m'?gaM:ga}만 원</b></div><p>근무연수에 따라 매달 3만~10만 원이에요. 20년 이상 25년 미만은 1만 원, 25년 이상은 3만 원을 더 줘요. 군인은 5년 이상 7년 미만이 4만 원이고, 의무복무 3년 이하 군인은 받지 않아요.</p><small class="asof">근거: 공무원수당 등에 관한 규정 별표2 (2025.1.3 개정)</small></article>
 <h2>정해진 달에 나오는 돈</h2>
 <article class="must"><div class="mt"><b>정근수당 · 1월과 7월</b></div><p>근무연수에 따라 월봉급액의 10%(2년 미만)부터 50%(10년 이상)까지예요. 1월분은 1월 1일 재직하고 전년도 7~12월에 1개월 이상 봉급을 받은 사람, 7월분은 7월 1일 재직하고 1~6월에 1개월 이상 받은 사람이 대상이에요. 새로 들어왔거나 휴직한 사람은 실제 근무한 개월 수만큼 줄어들고, 그 기간에 징계를 받으면 받지 못해요.</p><small class="asof">근거: 공무원수당 등에 관한 규정 제7조·별표2</small></article>
 <article class="must"><div class="mt"><b>명절휴가비 · 설과 추석</b></div><p>설날과 추석에 각각 월봉급액의 60%예요. 보수지급일이나 명절 앞뒤 15일 안에서 기관장이 정한 날 나와요.</p><small class="asof">근거: 공무원수당 등에 관한 규정 제18조의3</small></article>
 <article class="must"><div class="mt"><b>연가보상비 · 6월 말과 12월 말</b></div><p>못 쓴 연가를 돈으로 받아요. 하루치는 월봉급액 × 86% ÷ 30이에요. 6월 30일에는 남은 연가가 10일 이상인 사람에게 5일분, 12월 31일에는 그해 못 쓴 일수만큼에서 6월에 받은 만큼 빼고 줘요.</p><small class="asof">근거: 공무원수당 등에 관한 규정 제18조의5</small></article>
 <article class="must"><div class="mt"><b>성과상여금 · 기관마다 달라요</b></div><p>근무성적에 따라 등급을 나눠 줘요. 언제, 어떻게 주는지는 소속 장관이 정해서 기관마다 달라요.</p><small class="asof">근거: 공무원수당 등에 관한 규정 제7조의2</small></article>
 <h2>아이를 키우면</h2>
 <article class="must"><div class="mt"><b>육아휴직수당</b></div><p>휴직 1~3개월은 월봉급액 100%(최대 250만 원), 4~6개월은 100%(최대 200만 원), 7개월째부터는 80%(최대 160만 원, 최소 70만 원)예요. 두 번째 휴직하는 부모와 한부모는 따로 정한 기준이 있어요.</p><small class="asof">근거: 공무원수당 등에 관한 규정 제11조의3</small></article>
 <p class="note">세금·연금 기여금을 떼기 전 금액이에요. 직급보조비, 가족수당, 시간외근무수당, 경찰·소방·군인의 위험근무수당·특수업무수당처럼 사람마다 다른 수당은 넣지 않았어요. 정확한 금액은 소속 기관 급여 담당이나 급여명세서에서 확인하세요.</p>
 <h2>더 챙겨 보기</h2>${[['gpay','공무원 봉급표','2026 호봉별 봉급·2027 예상'],['military','군인·사회복무요원 받을 돈','병 월급 · 장병적금 가입 방법'],['c-salary','월급 실수령액 계산기','세금 떼고 받는 돈'],['find','받을 돈 찾기','지원금·수당·환급금']].map(([to,a,b])=>A(to,'hrow',`<b>${a}</b><small>${b}</small>`)).join('')}
 <section class="cardx" style="margin-top:14px"><p class="hct">공식 자료</p>${[['https://www.mpm.go.kr/mpm/info/resultPay/bizSalary/2026/','인사혁신처 봉급표','2026년 공무원·군인 봉급표'],['https://www.law.go.kr/법령/공무원수당등에관한규정','공무원수당 등에 관한 규정','국가법령정보센터'],['https://www.geps.or.kr','공무원연금공단','연금 기여금·예상 연금 조회']].map(([u,a,b])=>`<a class="hrow" href="${u}" target="_blank" rel="noopener"><b>${a} ↗</b><small>${b}</small></a>`).join('')}</section>${foot}`}
// ── 공무원 봉급표 (/gongmu/pay/): 인사혁신처 2026년 봉급표 원문(data/paytable-2026.json). 2027은 정부안 3.9%를 곱한 예상 값 ──
const GP27=0.039;let gpS={k:'gen',r:8,h:1};
function gpSet(k,v){gpS[k]=v;if(k=='k'){gpS.r=0;gpS.h=1;const K=gpKind();gpS.r=K.ranks.length-1}render()}
function gpKind(){const T=DATA.paytbl;return T?T.kinds.find(x=>x.id==gpS.k)||T.kinds[0]:null}
const r100=x=>Math.round(x/100)*100;
// 대략 실수령: 봉급 + 정근수당 가산금(5년 미만 3만) 과세, 정액급식비 16만 비과세 식대로 봄.
// 공무원연금 기여금 = 기준소득월액 × 9%(공무원연금법 제67조). 기준소득월액은 한 해 과세소득 ÷ 12로 어림(봉급 12달 + 정근수당 10%×2 + 명절휴가비 60%×2 + 가산금).
function gpNet(P){const ga=30000,tx=P+ga,base=Math.round(P*13.6/12)+ga,pen=Math.floor(base*0.09/10)*10,hl=Math.floor(tx*RATES.health/100/10)*10,lt=Math.floor(hl*RATES.ltc/100/10)*10,it=ntsTax(tx,1,0),lo=Math.floor(it*0.1/10)*10;
 return {gross:tx+160000,pen,hl,lt,it,lo,net:tx+160000-pen-hl-lt-it-lo,year:P*12+P*0.2+P*1.2+(160000+ga)*12}}
// 연봉별 실수령액표: 2,000만~1억, 100만 원 단위. 계산기와 같은 엔진(salNet)
let stS={nt:20,fam:1,kids:0,sev:'sep'};
function stSet(k,v){stS[k]=v;render()}
function salTablePage(){const T=(typeof window!='undefined'&&window.DATA&&window.DATA.wtax);
 const rows=[];for(let a=2000;a<=10000;a+=100){const R=salNet(a*1e4,stS.nt*1e4,stS.fam,stS.kids,stS.sev,100);rows.push([a,R])}
 const pick=a=>rows.find(r=>r[0]==a)[1],key=[3000,4000,5000,6000,8000,10000];
 const sel=(k,lab,opts)=>`<label class="st-f"><span>${lab}</span><select onchange="stSet('${k}',${typeof stS[k]=='number'?'+this.value':'this.value'})">${opts.map(([v,l])=>`<option value="${v}"${String(stS[k])==String(v)?' selected':''}>${l}</option>`).join('')}</select></label>`;
 const man=a=>a>=10000?'1억':`${a.toLocaleString()}만`;
 const tr=([a,R])=>`<tr id="s${a}"${a%1000==0?' class="k"':''}><th><a href="/calc/salary/?annual=${a}&nonTaxable=${stS.nt}&dependents=${stS.fam}&kids=${stS.kids}${stS.sev=='inc'?'&sev=inc':''}">${man(a)}</a></th><td><b>${Math.round(R.net).toLocaleString()}</b></td><td>${(R.pension+R.health+R.ltc+R.employment).toLocaleString()}</td><td>${(R.it+R.lt).toLocaleString()}</td></tr>`;
 return `<div class="crumb">${A('calc','','계산기')} › 직장인</div><h1 class="h1">${RATES.year} 연봉 실수령액표</h1><p class="lsub">연봉 2,000만 원부터 1억 원까지 100만 원 단위로, 세금과 4대보험을 떼고 한 달에 받는 돈을 모았어요</p>
 <div class="gm-sum st-sum">${key.slice(0,3).map(a=>`<div><small>연봉 ${man(a)} 원</small><b>${won(Math.round(pick(a).net))}</b></div>`).join('')}</div>
 <div class="st-opt">${sel('nt','비과세 (월)',[[0,'없음'],[10,'10만 원'],[20,'20만 원 (식대)'],[30,'30만 원']])}${sel('fam','부양가족 (본인 포함)',[[1,'1명'],[2,'2명'],[3,'3명'],[4,'4명']])}${sel('kids','8~20세 자녀',[[0,'0명'],[1,'1명'],[2,'2명']].filter(o=>o[0]<stS.fam||o[0]==0))}${sel('sev','퇴직금',[['sep','연봉과 따로'],['inc','연봉에 포함']])}</div>
 <nav class="st-jump" aria-label="연봉 구간 바로가기">${[2000,3000,4000,5000,6000,7000,8000,9000,10000].map(a=>`<a href="#s${a}">${man(a)}</a>`).join('')}</nav>
 ${T?'':'<p class="note">세액표를 불러오는 중이에요.</p>'}
 <div class="gp-tw st-tw"><table class="gp-t st-t"><thead><tr><th>연봉</th><th>월 실수령</th><th>4대보험</th><th>소득세<small class="st-sm">지방세 포함</small></th></tr></thead><tbody>${rows.map(tr).join('')}</tbody></table></div>
 <p class="note">단위는 원이에요. 연봉을 누르면 계산기에서 자세히 볼 수 있어요. ${insTxt()}와 국세청 근로소득 간이세액표(2026.3.1. 시행)로 계산했어요. 실제 명세서는 회사의 비과세 항목, 상여금 지급 방식에 따라 조금 달라요.</p>
 <h2>표를 볼 때 알아 둘 점</h2>
 <ul class="st-list"><li><b>퇴직금 포함 연봉</b>이면 연봉을 13으로 나눈 금액이 월급이에요. 위에서 "연봉에 포함"을 고르면 바로 바뀌어요.</li><li><b>국민연금</b>은 월 기준소득 상한(${(RATES.ceiling/1e4).toLocaleString()}만 원)을 넘으면 더 늘지 않아서, 연봉이 높을수록 실수령 비율이 덜 떨어져요.</li><li><b>소득세</b>는 매달 어림해서 떼는 금액이에요. 1년 세금은 연말정산에서 맞춰져요.</li></ul>
 <h2>같이 보면 좋아요</h2>${[['c-salary','연봉·월급 실수령액 계산기','내 연봉을 넣고 항목별로 보기'],['c-salary-raise','연봉 인상률 계산기','올해 몇 % 올랐는지, 실수령은 얼마 늘었는지'],['c-salary-compare','연봉 비교 계산기','두 회사 조건 비교'],['gpay','공무원 봉급표','호봉별 봉급과 실수령']].map(([to,a,b])=>A(to,'hrow',`<b>${a}</b><small>${b}</small>`)).join('')}${foot}`}
function gpPage(){const T=DATA.paytbl;if(!T)return `<h1 class="h1">공무원 봉급표</h1><p class="note">봉급표를 불러오는 중이에요.</p>${foot}`;
 const K=gpKind(),G=T.kinds[0],R=K.ranks[Math.min(gpS.r,K.ranks.length-1)],hs=R[1],h=Math.min(gpS.h,hs.length),P=hs[h-1],N=gpNet(P);
 const first=[['9급',8],['7급',6],['5급',4]].map(([l,i])=>{const p=G.ranks[i][1][0],n=gpNet(p);return `<tr><th>${l}</th><td>${p.toLocaleString()}</td><td><b>${n.net.toLocaleString()}</b></td><td>${Math.round(n.year/1e4).toLocaleString()}만</td></tr>`}).join('');
 const y27=[['9급',8],['8급',7],['7급',6],['6급',5],['5급',4]].map(([l,i])=>{const p=G.ranks[i][1][0],q=r100(p*(1+GP27));return `<tr><th>${l}</th><td>${p.toLocaleString()}</td><td><b>${q.toLocaleString()}</b></td><td>+${(q-p).toLocaleString()}</td></tr>`}).join('');
 const maxH=Math.max(...K.ranks.map(r=>r[1].length)),one=K.ranks.length==1;
 const tbl=one?`<div class="gp-tw"><table class="gp-t gp-t2"><thead><tr><th>호봉</th><th>봉급</th><th>호봉</th><th>봉급</th></tr></thead><tbody>${Array.from({length:20},(_,i)=>`<tr><th>${i+1}</th><td>${hs[i].toLocaleString()}</td><th>${i+21}</th><td>${(hs[i+20]||0).toLocaleString()}</td></tr>`).join('')}</tbody></table></div>`
  :`<div class="gp-tw"><table class="gp-t"><thead><tr><th>호봉</th>${K.ranks.map(r=>`<th>${r[0].replace('·','<br>')}</th>`).join('')}</tr></thead><tbody>${Array.from({length:maxH},(_,i)=>`<tr><th>${i+1}</th>${K.ranks.map(r=>`<td>${r[1][i]?r[1][i].toLocaleString():''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 return `<h1 class="h1">2026 공무원 봉급표</h1><p class="lsub">인사혁신처가 고시한 2026년 봉급표 원문 그대로예요. 봉급은 수당을 빼고 세금을 떼기 전 금액이에요</p>
 <div class="seg gp-k" role="group" aria-label="직종">${T.kinds.map(k=>`<button type="button" class="${gpS.k==k.id?'on':''}" onclick="gpSet('k','${k.id}')">${k.name}</button>`).join('')}</div>
 <h2>내 호봉으로 보기</h2><p class="note" style="margin-top:0">${K.note}</p>
 <div class="gp-pick">${one?'':`<select aria-label="계급" onchange="gpSet('r',+this.value)">${K.ranks.map((r,i)=>`<option value="${i}"${i==gpS.r?' selected':''}>${r[0]}</option>`).join('')}</select>`}<select aria-label="호봉" onchange="gpSet('h',+this.value)">${hs.map((_,i)=>`<option value="${i+1}"${i+1==h?' selected':''}>${i+1}호봉</option>`).join('')}</select></div>
 <div class="gm-sum"><div><small>2026년 월 봉급</small><b>${won(P)}</b></div><div><small>2027년 예상 (정부안 +3.9%)</small><b>${won(r100(P*(1+GP27)))}</b></div></div>
 <div class="kv gp-kv"><span>대략 실수령 (한 달)</span><b>${won(N.net)}</b><span>봉급 + 정근수당 가산금 + 급식비</span><b>${won(N.gross)}</b><span>공무원연금 기여금 (9%)</span><b>- ${won(N.pen)}</b><span>건강·장기요양보험</span><b>- ${won(N.hl+N.lt)}</b><span>소득세·지방소득세</span><b>- ${won(N.it+N.lo)}</b></div>
 <p class="note">근무 2년 미만·본인 1명·시간외근무 없음으로 어림한 값이에요. 직급보조비·가족수당·시간외근무수당은 넣지 않았고, 연금 기여금 기준(기준소득월액)은 사람마다 달라 실제 명세서와 차이가 나요.</p>
 <button type="button" class="btn ghost allbtn" onclick="gmSet('p',String(Math.round(${P}/1e4)));go('gongmu')">이 봉급으로 정근수당·명절휴가비 달력 보기 ›</button>
 <h2>처음 들어가면 얼마를 받나요? <small>일반직 1호봉 · 원</small></h2>
 <div class="gp-tw"><table class="gp-t gp-s"><thead><tr><th>급</th><th>봉급</th><th>대략 실수령</th><th>1년 세전</th></tr></thead><tbody>${first}</tbody></table></div>
 <p class="note">1년 합계는 봉급 12달 + 정근수당(2년 미만 10%, 1·7월) + 명절휴가비(60%, 설·추석) + 정액급식비 + 정근수당 가산금이에요. 처음 들어간 해는 정근수당이 근무한 달만큼 줄어요.</p>
 <h2>2027년 봉급 예상 <small>정부안 3.9% · 원</small></h2>
 <div class="gp-tw"><table class="gp-t gp-s"><thead><tr><th>1호봉</th><th>2026년</th><th>2027 예상</th><th>차이</th></tr></thead><tbody>${y27}</tbody></table></div>
 <p class="note">2026년 봉급에 정부안 인상률 3.9%를 곱해 100원 단위로 반올림한 예상 값이에요. 확정 봉급표는 보통 1월 초에 고시되고, 나오면 바로 바꿔 둘게요.</p>
 <h2>${K.name} 봉급표 전체 <small>단위 원</small></h2>${tbl}
 <p class="note">출처: <a href="${T.srcUrl}" target="_blank" rel="noopener">${T.src} ↗</a> · ${T.asof} 확인</p>
 <h2>같이 보면 좋아요</h2>${[['gongmu','공무원 월급 달력','정근수당·명절휴가비가 나오는 달'],['military','군인·사회복무요원 받을 돈','병 월급 · 장병적금 가입 방법'],['c-salary','월급 실수령액 계산기','회사원 기준(국민연금·고용보험)']].map(([to,a,b])=>A(to,'hrow',`<b>${a}</b><small>${b}</small>`)).join('')}${foot}`}
// ── 군인·사회복무요원 받을 돈 (/military/) ──
// 근거(2026-12-18 확인): 병 봉급 = 2026 군인 봉급표(공무원보수규정 별표13, SOLP), 진급 최저복무기간(군인사법 시행규칙 제32조),
// 사회복무요원 보수 = 현역병 봉급 상당, 소집 후 1~2월 이병·3~8월 일병·9~14월 상병·15월부터 병장, 교통비·급식비는 실제 근무일 실비(병무청 사회복무요원 보수 안내),
// 장병내일준비적금 = KB국민은행 상품설명서(국방부 게시, 유효 2026.1.1~2027.11.30): 대상 현역병·상근예비역·의무경찰·사회복무요원·대체복무요원,
//   남은 복무 1개월 이상, 은행별 월 30만·합산 월 55만, 1~24개월, 2024년부터 납입 원금 100% 매칭(병역법 시행령), 이자 비과세(정책브리핑 2025.2.20)
const MILSRC=[['병무청: 사회복무요원 보수·교통비·급식비 안내','https://www.mma.go.kr/contents.do?mc=mma0000910'],
 ['국방부 게시 KB장병내일준비적금 상품설명서 (유효 2026.1.1~2027.11.30)','https://mdc.mnd.go.kr/sites/fmc/files/kb-02.pdf'],
 ['국방부 게시 Sh장병내일준비적금 상품설명서 (2025.11.25 시행)','https://mdc.mnd.go.kr/sites/fmc/files/sh-02.pdf'],
 ['정책브리핑: 장병내일준비적금 납입한도 55만 원 (2025-02-20)','https://www.korea.kr/news/policyNewsView.do?newsId=148939714'],
 ['인사혁신처 2026년 봉급표 (공무원보수규정 별표13 군인 봉급)','https://www.mpm.go.kr/mpm/info/resultPay/bizSalary/2026/'],
 ['공공데이터포털: 국방부 병사 할인 혜택 정보 (국군복지단)','https://www.data.go.kr/data/15083053/fileData.do']];
const MILB=[['육군·해병대',18],['해군',20],['공군',21],['사회복무요원',21]];
function milPage(){const mon=S=>[2,6,6,S-14],tot=S=>SOLP.reduce((s,[,p],i)=>s+p*mon(S)[i],0),man=x=>Math.round(x/1e4).toLocaleString()+'만';
 const pay=SOLP.map(([k,p],i)=>`<tr><th>${k}</th><td><b>${p.toLocaleString()}</b></td><td>${['처음 2개월','다음 6개월','다음 6개월','전역까지'][i]}</td><td>${['1~2개월','3~8개월','9~14개월','15개월부터'][i]}</td></tr>`).join('');
 const br=MILB.map(([n,S])=>`<tr><th>${n}</th><td>${S}개월</td><td><b>${man(tot(S))}</b></td><td>${man(55e4*Math.min(S,24)*2)}</td></tr>`).join('');
 return `<h1 class="h1">군인·사회복무요원 받을 돈</h1><p class="lsub">병사와 사회복무요원이 받는 월급, 전역할 때 목돈이 되는 장병내일준비적금, 가입 방법을 공식 자료로 정리했어요</p>
 <div class="gm-sum"><div><small>2026년 병장 월급</small><b>150만 원</b></div><div><small>적금 정부 매칭</small><b>넣은 돈의 100%</b></div></div>
 <h2>2026년 병 월급 <small>원 · 세금 없음</small></h2>
 <div class="gp-tw"><table class="gp-t gp-s"><thead><tr><th>계급</th><th>월급</th><th>현역병</th><th>사회복무요원</th></tr></thead><tbody>${pay}</tbody></table></div>
 <p class="note">현역병은 진급 최저복무기간(이병 2·일병 6·상병 6개월)대로 진급한다고 본 거예요. 진급심사에서 누락되면 늦어져요. 사회복무요원은 소집된 달부터 센 개월 수로 정해져요.</p>
 <h2>전역할 때까지 얼마나 모일까요? <small>2026년 월급 기준</small></h2>
 <div class="gp-tw"><table class="gp-t gp-s"><thead><tr><th>복무</th><th>기간</th><th>월급 합계</th><th>적금 원금+매칭</th></tr></thead><tbody>${br}</tbody></table></div>
 <p class="note">적금은 첫 달부터 월 55만 원씩 넣고 만기까지 유지했을 때 넣은 돈과 정부 매칭지원금을 더한 값이에요. 은행 이자는 따로 붙어요. 실제 진급 시기와 가입 시점에 따라 달라져요.</p>
 ${A('c-soldier-pay','btn ghost allbtn','내 월급·적금 계산하기 ›')}
 <h2>장병내일준비적금 한눈에</h2>
 <div class="kv gp-kv"><span>누가</span><b>현역병·상근예비역·사회복무요원·대체복무요원 등</b><span>언제까지 가입</span><b>남은 복무 1개월 이상</b><span>한 달 한도</span><b>은행별 30만 · 합쳐서 55만 원</b><span>기간</span><b>1~24개월</b><span>정부 매칭지원금</span><b>넣은 원금의 100%</b><span>이자 세금</span><b>없음 (비과세)</b></div>
 <p class="note">은행 기본금리는 상품마다 달라요. 예를 들어 KB국민은행은 2026년 1월 1일 기준 기간에 따라 연 4.0~5.0%예요(세전). 매칭지원금은 만기까지 유지해야 받아요.</p>
 <h2>가입하는 방법</h2>
 <ol class="milsteps"><li><b>은행 고르기</b> 국민·신한·우리·IBK기업·NH농협·Sh수협·부산·iM뱅크·광주은행 등에서 팔아요(국방부에 올라온 은행별 상품설명서 기준). 한 은행에 한 계좌만 만들 수 있어요.</li>
 <li><b>은행 앱이나 창구에서 가입</b> 은행 앱으로 비대면 가입이 되는 곳이 많아요(대상은 은행마다 달라요). 창구에서는 '장병내일준비적금 가입자격 확인서' 원본을 내요.</li>
 <li><b>두 은행에 나눠 55만 원 채우기</b> 은행 한 곳에 월 30만 원까지라, 55만 원을 넣으려면 두 곳에 나눠요. 납입 금액 변경은 은행마다 조건이 있으니 가입할 때 확인해요.</li></ol>
 <p class="note">받는돈은 가입을 대신하지 않고 개인정보도 받지 않아요. 가입은 꼭 은행 공식 앱이나 창구에서 하세요.</p>
 <h2>사회복무요원이라면</h2>
 <div class="kv gp-kv"><span>보수</span><b>현역병 봉급과 같은 금액</b><span>교통비·급식비</span><b>실제 근무한 날만 실비</b><span>못 받는 날</span><b>복무이탈일, 연가 넘긴 결근일, 30일 넘긴 병가일</b><span>장병내일준비적금</span><b>가입할 수 있어요</b></div>
 <p class="note">교통비·급식비는 근무 기관마다 금액이 달라서 여기서는 숫자를 적지 않았어요. 정확한 금액은 근무 기관이나 병무청에 확인하세요.</p>
 <h2>할인·혜택 찾기</h2>
 <p class="note" style="margin-top:0">국방부 국군복지단이 지역별 병사 할인 혜택(숙박·시설·항공 등)을 공공데이터로 공개해요. 휴대폰 요금이나 나라사랑카드 혜택은 회사마다 달라서 각 회사 공식 안내에서 확인하세요.</p>
 <a class="btn ghost allbtn" href="https://www.data.go.kr/data/15083053/fileData.do" target="_blank" rel="noopener">국방부 병사 할인 혜택 자료 보기 ↗</a>
 <h2>2027년에는</h2><p class="note" style="margin-top:0">2027년 병 봉급은 국회 예산이 확정되고 봉급표가 고시되면(보통 1월 초) 이 페이지와 계산기를 바로 고쳐 둘게요.</p>
 <h2>같이 보면 좋아요</h2>${[['c-soldier-pay','병사 월급·적금 계산기','계급별 월급과 전역할 때 받는 돈'],['gpay','공무원 봉급표','군인(부사관·장교) 호봉별 봉급'],['c-youth-future','청년미래적금 계산기','청년 목돈 모으기 정부 적금']].map(([to,a,b])=>A(to,'hrow',`<b>${a}</b><small>${b}</small>`)).join('')}
 <div class="refs"><p class="refs-t">참고한 공식 자료 <small>2026-12-18 확인</small></p><ul>${MILSRC.map(([t,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('')}</ul><p class="refs-n">금액과 기준은 바뀔 수 있어요. 가입하기 전에 은행과 공식 기관에서 한 번 더 확인하세요.</p></div>${foot}`}
// ── 예금·적금 금리 비교 (/rates/): 금융감독원 금융상품한눈에 오픈API를 /api/rates 로 실시간 중계 (약관상 저장 금지라 미리 받아 두지 않음) ──
const esc=t=>String(t||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let rtS={k:'deposit',g:'020000',t:12,a:'1000',m:'50',so:'r2'},rtD={},rtL={};
function rtSet(k,v){rtS[k]=v;render()}
function rtLoad(){if(typeof fetch=='undefined'||typeof window=='undefined'||window.__PRERENDER)return;const key=rtS.k+rtS.g;if(rtD[key]||rtL[key])return;rtL[key]=1;
 fetch(`/api/rates?kind=${rtS.k}&grp=${rtS.g}`).then(r=>r.json()).then(j=>{rtD[key]=j}).catch(()=>{rtD[key]={ok:false,msg:'연결에 실패했어요'}}).finally(()=>{rtL[key]=0;if(cur=='rates')render()})}
function ratesPage(){const key=rtS.k+rtS.g,D=rtD[key],dep=rtS.k=='deposit',n=+rtS.t,P=(+rtS.a||0)*1e4,M=(+rtS.m||0)*1e4;
 const seg=(id,xs)=>`<div class="seg" role="group">${xs.map(([v,l])=>`<button type="button" class="${String(rtS[id])==String(v)?'on':''}" onclick="rtSet('${id}','${v}')">${l}</button>`).join('')}</div>`;
 const calc=(o,r)=>{if(r==null)return null;const how=o.ty=='M'?'c':'s',I=Math.floor(dep?depInt(P,r/100,n,how):savInt(M,r/100,n,how));return I-intTax(I).t};
 let body='';
 if(!D)body=`<p class="note rt-wait">금융감독원에서 금리를 불러오는 중이에요…</p>`;
 else if(!D.ok)body=`<p class="note rt-wait">${D.msg||'지금은 금리를 불러올 수 없어요'}. 잠시 뒤 다시 열어 주세요.</p>`;
 else{const rows=D.items.map(x=>{const os=x.o.filter(o=>o.t==n),o=os.find(o=>!dep&&/정액/.test(o.rsv))||os[0];return o?{x,o,i1:calc(o,o.r),i2:calc(o,o.r2)}:null}).filter(Boolean).sort((a,b)=>(b.o[rtS.so]||0)-(a.o[rtS.so]||0));
  const dm=D.items[0]&&D.items[0].dm;
  body=rows.length?`<p class="note">${rows.length}개 상품 · ${dep?`${(P/1e4).toLocaleString()}만 원을 ${n}개월`:`매달 ${(M/1e4).toLocaleString()}만 원씩 ${n}개월`} 넣을 때 세후 이자(15.4% 뗀 뒤)${dm?` · ${String(dm).slice(0,4)}년 ${+String(dm).slice(4)}월 공시`:''}</p><div class="rt-list">${rows.map(({x,o,i1,i2})=>`<details class="rt-r"><summary><span class="rt-n"><small>${x.co}</small><b>${x.nm}</b></span><span class="rt-v"><b>${o.r2!=null?o.r2.toFixed(2):'-'}%</b><small>기본 ${o.r!=null?o.r.toFixed(2):'-'}%</small></span></summary>
   <div class="kv"><span>세후 이자 (기본 금리)</span><b>${i1!=null?won(i1):'-'}</b><span>세후 이자 (우대 다 받으면)</span><b>${i2!=null?won(i2):'-'}</b><span>이자 방식</span><b>${o.ty=='M'?'복리':'단리'}${o.rsv?' · '+o.rsv:''}</b>${x.lim?`<span>최고 한도</span><b>${won(+x.lim)}</b>`:''}</div>
   ${x.cnd?`<p class="rt-c"><b>우대 조건</b>${esc(x.cnd)}</p>`:''}${x.mem?`<p class="rt-c"><b>가입 대상</b>${esc(x.mem)}</p>`:''}${x.way?`<p class="rt-c"><b>가입 방법</b>${esc(x.way)}</p>`:''}</details>`).join('')}</div>`
  :`<p class="note rt-wait">${n}개월짜리 상품이 없어요. 다른 기간을 골라 보세요.</p>`}
 return `<h1 class="h1">예금·적금 금리 비교</h1><p class="lsub">은행·저축은행 상품을 금리 높은 순으로, 세금 떼고 받는 이자까지</p>
 <section class="cardx rt-in">${seg('k',[['deposit','정기예금'],['saving','적금']])}${seg('g',[['020000','은행'],['030300','저축은행']])}
 <div class="rt-row"><label>기간</label>${seg('t',[[6,'6개월'],[12,'12개월'],[24,'24개월'],[36,'36개월']])}</div>
 <div class="rt-row"><label for="rt-a">${dep?'맡길 돈':'매달 넣을 돈'}</label><div class="gm-row"><input id="rt-a" type="number" inputmode="numeric" value="${dep?rtS.a:rtS.m}" onchange="rtSet('${dep?'a':'m'}',this.value)"><span>만원</span></div></div>
 <div class="rt-row"><label>정렬</label>${seg('so',[['r2','최고 금리순'],['r','기본 금리순']])}</div></section>
 ${body}
 <p class="note">최고 금리는 우대 조건을 모두 채웠을 때 금리예요. 실제 가입 조건과 금리는 각 금융회사에서 확인하고, 가입도 그곳에서 하세요. 예금자보호는 금융회사별로 1인당 1억 원까지예요.</p>
 <p class="note rt-src">자료: 금융상품통합비교공시시스템(금융감독원) 금융회사 상품정보 · 열 때마다 실시간으로 받아 와요</p>
 <h2>같이 보면 좋아요</h2>${[['c-deposit','예금 이자 계산기','금리를 넣고 세후 이자 계산'],['c-savings','적금 이자 계산기','매달 넣는 적금 이자'],['c-goal-100m','목돈 모으기 계산기','1억 모으려면 매달 얼마']].map(([to,a,b])=>A(to,'hrow',`<b>${a}</b><small>${b}</small>`)).join('')}${foot}`}
// ── 사칭 문자 확인 (/scam/): 붙여 넣은 문자를 화면 안에서만 검사한다. 어디에도 보내거나 저장하지 않는다 ──
const SCR=[
 [3,'링크가 들어 있어요','사칭 문자 대부분이 링크로 가짜 사이트에 들어가게 해요. 누르지 말고 기관 누리집에 직접 들어가 확인하세요.',/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|kr|co|xyz|top|site|me|ly|gl|to|cc|info|link|shop|online)\b|bit\.ly|han\.gl|url\.kr|me2\.kr)/i],
 [3,'앱 설치를 하라고 해요','모르는 앱(.apk)을 깔면 휴대폰이 원격으로 조종될 수 있어요.',/(\.apk|앱\s*설치|어플\s*설치|원격|팀뷰어|애니데스크)/i],
 [3,'개인정보·금융정보를 달라고 해요','주민등록번호, 계좌·카드 번호, 비밀번호, 인증번호는 어떤 기관도 문자로 묻지 않아요.',/(주민(등록)?번호|계좌\s*번호|카드\s*번호|비밀\s*번호|인증\s*번호|OTP|보안카드|신분증\s*(사진|촬영))/i],
 [3,'가족·지인인 척해요','"폰이 고장 나서 이 번호로 연락해"는 대표적인 메신저 피싱이에요. 꼭 원래 번호로 전화해 확인하세요.',/((엄마|아빠|딸|아들|이모|삼촌).{0,15}(폰|휴대폰|핸드폰).{0,10}(고장|액정|깨|잃어)|(폰|휴대폰|핸드폰).{0,10}(고장|액정)|문화상품권|기프트\s*카드|대신\s*결제)/],
 [2,'돈을 준다며 서두르게 해요','환급금·지원금을 "오늘까지, 지금 바로" 받으라고 재촉하는 건 흔한 사기 수법이에요. 공식 사이트에 직접 들어가 확인하세요.',/((환급|지원금|재난|보상금|장려금|당첨|미수령|미지급|소멸).{0,40}(오늘|즉시|지금\s*바로|마감|기한|까지|소멸|신청\s*하))|((오늘|즉시|지금\s*바로).{0,40}(환급|지원금|보상|장려금))/],
 [2,'정부·공공기관 이름을 쓰고 있어요','기관 이름이 들어가도 진짜인지 알 수 없어요. 문자 속 번호가 아니라 기관 대표번호로 확인하세요.',/(국세청|정부24|정부|행정안전부|국민건강보험|건강보험공단|국민연금|복지로|고용노동부|검찰|경찰|금융감독원|금감원|법원|우체국|국민비서)/],
 [2,'택배·결제·납부를 핑계로 해요','"주소 오류, 미납, 결제 승인" 문자는 링크를 누르게 만드는 미끼인 경우가 많아요.',/(택배|배송|주소\s*(오류|불일치|확인)|미납|연체|결제\s*(승인|완료)|해외\s*결제|과태료|범칙금|청첩장|부고)/],
 [1,'전화를 걸라고 해요','문자에 적힌 번호보다, 기관 누리집에 나온 대표번호로 직접 확인하는 게 안전해요.',/(0\d{1,2}-?\d{3,4}-?\d{4}|1[5-8]\d{2}-?\d{4}|010-?\d{4}-?\d{4})/],
];
let scT='';
function scCheck(){const el=document.getElementById('sc-t');scT=el?el.value:'';const box=document.getElementById('sc-r');if(box)box.innerHTML=scResult(scT)}
function scResult(t){t=(t||'').trim();if(!t)return '';const hit=SCR.filter(r=>r[3].test(t)),sc=hit.reduce((a,r)=>a+r[0],0),lv=sc>=5||hit.some(r=>r[0]==3)?'high':sc>=2?'mid':'low';
 const head={high:['위험해 보여요','아래 신호가 보여요. 링크를 누르거나 답장하지 말고 삭제하세요.'],mid:['주의가 필요해요','사기일 수 있는 신호가 있어요. 공식 사이트나 대표번호로 직접 확인하세요.'],low:['뚜렷한 위험 신호는 없어요','그래도 링크·개인정보 요구가 있으면 의심하세요. 이 검사는 흔한 수법만 살펴봐요.']}[lv];
 return `<div class="sc-v ${lv}"><b>${head[0]}</b><p>${head[1]}</p></div>${hit.length?`<ul class="sc-l">${hit.map(r=>`<li class="w${r[0]}"><b>${r[1]}</b><span>${r[2]}</span></li>`).join('')}</ul>`:''}`}
function scamPage(){return `<h1 class="h1">사칭 문자 확인</h1><p class="lsub">"환급금 받으세요", "지원금 신청하세요" 문자가 왔다면 붙여 넣어 보세요</p>
 <section class="cardx sc-in"><label for="sc-t">받은 문자 내용</label><textarea id="sc-t" rows="6" placeholder="문자 내용을 여기에 붙여 넣으세요" oninput="scCheck()">${scT.replace(/</g,'&lt;')}</textarea>
 <p class="note sc-priv">입력한 문자는 이 화면 안에서만 검사하고, 어디로도 보내거나 저장하지 않아요. 주민번호·계좌번호 같은 개인정보는 지우고 붙여 넣어도 돼요.</p></section>
 <div id="sc-r">${scResult(scT)}</div>
 <h2>의심 문자를 받았다면</h2>
 <article class="must"><div class="mt"><b>링크는 누르지 말고 삭제</b></div><p>진짜 안내 문자라도 링크를 누르는 대신 기관 누리집이나 공식 앱에 직접 들어가 확인하면 안전해요. 개인정보·계좌·인증번호를 문자 링크로 넣으라는 건 사기로 보세요.</p></article>
 <article class="must"><div class="mt"><b>스팸 신고: 118</b></div><p>한국인터넷진흥원 불법스팸·개인정보 침해 상담은 118이에요. 휴대폰 문자 앱의 "스팸 신고"로도 신고할 수 있어요.</p></article>
 <article class="must"><div class="mt"><b>이미 돈을 보냈거나 정보를 알려 줬다면: 112 · 1332</b></div><p>바로 경찰(112)이나 금융감독원(1332), 돈을 보낸 은행 고객센터에 전화해 계좌 지급정지를 요청하세요. 빠를수록 돌려받을 가능성이 커요.</p></article>
 <h2>진짜 기관 대표번호</h2>
 <div class="kv"><span>정부 민원 안내</span><b>110</b><span>국세청</span><b>126</b><span>보건복지상담센터</span><b>129</b><span>고용노동부</span><b>1350</b><span>국민연금공단</span><b>1355</b><span>금융감독원</span><b>1332</b></div>
 <p class="note">문자에 적힌 번호가 위와 다르면, 위 번호로 다시 걸어 확인하세요. 이 검사는 흔한 사기 수법을 짚어 주는 참고용이라, "위험 신호 없음"이 진짜라는 보증은 아니에요.</p>
 <h2>같이 보면 좋아요</h2>${[['find','받을 돈 찾기','진짜 지원금은 여기서 확인'],['hidden','잠자는 내 돈 찾기','공식 사이트로만 연결'],['links','공식 사이트 바로가기','홈택스·정부24·복지로']].map(([to,a,b])=>A(to,'hrow',`<b>${a}</b><small>${b}</small>`)).join('')}${foot}`}
function monthPage(){const t=todayK(),now=monthPicks(),next=monthPicks(32,62);
 return `<h1 class="h1">이번 달 꼭 챙길 돈</h1><p class="lsub">${md(t)} 기준 · 앞으로 한 달 안에 마감되거나 시작하는 것만 모았어요</p>
 <h2>지금 챙길 것 <small>${now.length}개</small></h2>${now.map(mustCard).join('')||'<p class="note">한 달 안에 마감되는 항목이 없어요.</p>'}
 ${next.length?`<h2>다음 달 미리 보기 <small>${next.length}개</small></h2>${next.map(mustCard).join('')}`:''}
 <h2>더 챙겨 보기</h2>${[['find','받을 돈 찾기','내 상황에 맞는 지원금·수당'],['deadlines','신고·신청 마감 달력','1년 마감 일정 전체'],['hidden','잠자는 내 돈 찾기','잊은 예금·보험금·카드포인트']].map(([to,a,b])=>A(to,'hrow',`<b>${a}</b><small>${b}</small>`)).join('')}
 <p class="note" style="margin-top:14px">날짜와 금액은 각 항목에 적은 공식 자료 기준이에요. 해마다 바뀔 수 있으니 신청 전에 공식 사이트에서 꼭 확인하세요.</p>${foot}`}
const gcal=x=>{const d=s=>s.replace(/-/g,''),n=new Date(+new Date(x.end+'T00:00:00Z')+864e5).toISOString().slice(0,10);return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('[마감] '+x.name)+'&dates='+d(x.end)+'/'+d(n)+'&details='+encodeURIComponent(x.who+'\n'+x.url+'\n받는돈 getdon24.com/deadlines/')}
// 휴대폰 달력에 넣기(.ics): 마감 3일 전·당일 아침 알림. 개인정보 없이 파일만 내려받는다
const ICSQ={};
function icsKey(o){const k='k'+Object.keys(ICSQ).length;ICSQ[k]=o;return k}
function icsDl(o){if(!o||!o.end)return;const d=s=>s.replace(/-/g,''),n=new Date(+new Date(o.end+'T00:00:00Z')+864e5).toISOString().slice(0,10),e=t=>String(t||'').replace(/[\\,;]/g,m=>'\\'+m).replace(/\n/g,'\\n');
 const t=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//getdon24//KO','BEGIN:VEVENT','UID:'+(o.id||'x')+'-'+d(o.end)+'@getdon24.com','DTSTAMP:'+d(todayK())+'T000000Z','DTSTART;VALUE=DATE:'+d(o.end),'DTEND;VALUE=DATE:'+d(n),'SUMMARY:'+e('[마감] '+o.name),'DESCRIPTION:'+e((o.desc||'')+(o.url?'\n'+o.url:'')+'\n받는돈 getdon24.com'),...(o.url?['URL:'+o.url]:[]),
  'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+e(o.name+' 마감 3일 전'),'TRIGGER:-P3D','END:VALARM','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+e(o.name+' 오늘 마감'),'TRIGGER;RELATED=START:PT9H','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/calendar'}));a.download='getdon24-'+String(o.id||'deadline').replace(/[^\w-]/g,'')+'.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function icsGet(k){icsDl(ICSQ[k])}
function icsOne(k){const x=DL.find(y=>y.key==k);if(x)icsDl({id:x.id,name:x.name,end:x.end,desc:x.who,url:x.url})}
const calBtn=(o,cls)=>o&&o.end&&o.end>=todayK()?`<button type="button" class="calb${cls?' '+cls:''}" onclick="icsGet('${icsKey(o)}')" aria-label="${String(o.name).replace(/"/g,'')} 마감일을 휴대폰 달력에 넣기"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M12 13v4M10 15h4"/></svg>달력에 넣기</button>`:'';
function dlCard(x){const d=dday(x.end),open=x.start<=todayK();
 return `<article class="dlc"><div class="dlh"><span class="dd ${d<=7?'hot':''}">${d==0?'오늘 마감':'D-'+d}</span><span class="dls">${open?'접수 중':ymd(x.start)+'부터'}</span></div>
 <h3>${x.name}</h3><p>${x.who}</p><p class="dlw">${ymd(x.start)} ~ <b>${ymd(x.end)}</b>${x.moved?' <small>(주말이라 다음 월요일)</small>':''}</p>
 <div class="dlb"><a href="${x.url}" target="_blank" rel="noopener">공식 사이트 ↗</a><button type="button" onclick="icsOne('${x.key}')">📅 캘린더에 넣기</button><a href="${gcal(x)}" target="_blank" rel="noopener">구글 캘린더</a>${x.calc?A('c-'+x.calc,'','계산 ›'):''}</div>
 <small class="asof">근거 ${x.law}</small></article>`}
function deadlinesPage(){const tags=['전체',...new Set(DL.flatMap(x=>x.tags||[]))],L=DL.filter(x=>dlT=='전체'||(x.tags||[]).includes(dlT));
 return `<h1 class="h1">신고·신청 마감 달력</h1><p class="lsub">해마다 돌아오는 세금 신고·장려금 신청·납부 마감일이에요</p>
 <a class="dlsub" href="/deadlines.ics">🔔 전체 일정 한 번에 받기 <small>휴대폰 캘린더에 넣으면 마감 3일 전에 알려 줘요</small></a>
 <div class="chips dlchips">${tags.map(t=>`<button class="${t==dlT?'on':''}" onclick="dlT='${t}';render()">${t}</button>`).join('')}</div>
 ${L.map(dlCard).join('')||'<p class="note">해당하는 마감이 없어요.</p>'}
 <div class="fn bot"><p>법에 정해진 기한만 모았어요. 마감일이 주말이면 다음 월요일로 표시했고, 공휴일·대체공휴일이면 그다음 평일까지 늘어나요.</p><p>고지서를 받는 세금은 고지서의 날짜가 우선이에요. 받는돈은 이름·연락처 같은 개인정보를 받지 않아요.</p></div>${foot}`}
// ── 잠자는 내 돈 찾기 (/hidden/) : 공식 조회 사이트로 연결만. 체크 표시는 이 브라우저에만 저장 ──
const HID=DATA.hidden||{groups:[]};let hidDone=null;
function hidLoad(){if(hidDone)return hidDone;hidDone=new Set;try{JSON.parse(localStorage.getItem('gd-hidden')||'[]').forEach(k=>hidDone.add(k))}catch(e){}return hidDone}
function hidTg(k){const d=hidLoad();d.has(k)?d.delete(k):d.add(k);try{localStorage.setItem('gd-hidden',JSON.stringify([...d]))}catch(e){}render()}
function hiddenPage(){const d=typeof window!='undefined'&&window.__PRERENDER?new Set:hidLoad(),all=HID.groups.flatMap(g=>g.items),n=all.filter(x=>d.has(x.id)).length;
 return `<h1 class="h1">잠자는 내 돈 찾기</h1><p class="lsub">잊고 있던 예금·보험금·포인트·환급금을 공식 사이트에서 찾아보세요</p>
 <div class="hidp"><b>${n} / ${all.length}</b> 확인했어요<div class="hidbar"><i style="width:${Math.round(n/all.length*100)}%"></i></div><small>체크 표시는 이 휴대폰(브라우저)에만 남아요</small></div>
 ${HID.groups.map(g=>`<h2 class="lh">${g.t}</h2>${g.items.map(x=>`<article class="hidc${d.has(x.id)?' ok':''}"><div class="hidt"><b>${x.name}</b><small>${x.host}</small></div><p>${x.what}</p>
  <div class="dlb"><a href="${x.url}" target="_blank" rel="noopener">조회하러 가기 ↗</a><button type="button" onclick="hidTg('${x.id}')" aria-pressed="${d.has(x.id)}">${d.has(x.id)?'✓ 확인했어요':'확인했어요'}</button><span class="hneed">${x.need}</span></div></article>`).join('')}`).join('')}
 <div class="fn bot"><p>받는돈은 조회를 대신하지 않고, 이름·주민번호·계좌 같은 개인정보를 받지 않아요. 조회는 각 기관 사이트에서 직접 해요.</p><p>문자·카톡으로 온 "숨은 돈 찾아 드려요" 링크는 누르지 말고, 위 공식 사이트로 직접 들어가세요.</p><p>사이트 주소는 금융감독원 파인 「업권별 계좌 조회」 안내로 ${ymd(HID.checked)}에 확인했어요.</p></div>${foot}`}
// ── 받은 돈 기록장 (/record/): 이 브라우저(localStorage)에만 저장. 서버로 아무것도 보내지 않는다 ──
const RECK=['급여','지원금·수당','환급금','이자·배당','부수입','기타'];
let REC=null,recCat='급여',recY=null;
function recLoad(){if(REC)return REC;REC=[];try{const x=JSON.parse(localStorage.getItem('gd-record')||'[]');if(Array.isArray(x))REC=x.filter(r=>r&&r.d&&isFinite(r.a))}catch(e){}return REC}
function recPick(b,c){recCat=c;b.parentElement.querySelectorAll('button').forEach(x=>{const on=x==b;x.classList.toggle('on',on);x.setAttribute('aria-checked',on)})}
function recSave(){try{localStorage.setItem('gd-record',JSON.stringify(REC))}catch(e){}}
function recAdd(){const g=i=>document.getElementById(i),d=g('rd').value,a=+String(g('ra').value).replace(/[^\d]/g,''),t=g('rt').value.trim().slice(0,40);
 if(!d||!a){g('rmsg').textContent='날짜와 금액을 넣어 주세요.';return}
 recLoad().push({id:Date.now().toString(36),d,a,c:recCat,t:t||recCat});REC.sort((x,y)=>y.d.localeCompare(x.d));recSave();recY=d.slice(0,4);render()}
function recDel(id){recLoad();REC=REC.filter(r=>r.id!==id);recSave();render()}
function recCsv(){const rows=[['날짜','분류','내용','금액'],...recLoad().map(r=>[r.d,r.c,r.t.replace(/"/g,'""'),r.a])].map(r=>r.map(x=>`"${x}"`).join(',')).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+rows],{type:'text/csv'}));a.download='받은돈기록장.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function recordPage(){const pre=typeof window!='undefined'&&window.__PRERENDER,L=pre?[]:recLoad(),years=[...new Set(L.map(r=>r.d.slice(0,4)))].sort().reverse();
 const Y=recY&&years.includes(recY)?recY:years[0]||todayK().slice(0,4),YL=L.filter(r=>r.d.startsWith(Y)),tot=YL.reduce((s,r)=>s+r.a,0);
 const byC=RECK.map(c=>[c,YL.filter(r=>r.c==c).reduce((s,r)=>s+r.a,0)]).filter(x=>x[1]);
 const months=[...new Set(YL.map(r=>r.d.slice(0,7)))];
 return `<h1 class="h1">받은 돈 기록장</h1><p class="lsub">월급, 지원금, 환급금처럼 받은 돈을 적어 두면 한 해 동안 얼마 받았는지 모아 보여 드려요</p>
 <section class="cardx nc2"><h2 class="chd">받은 돈 적기</h2>
 <div class="cpanel"><div class="fseg" role="radiogroup" aria-label="분류">${RECK.map(c=>`<button type="button" role="radio" aria-checked="${c==recCat}" class="${c==recCat?'on':''}" onclick="recPick(this,'${c}')">${c}</button>`).join('')}</div>
 <div class="fr"><label for="rd">받은 날</label><div class="fi"><input type="date" id="rd" value="${todayK()}"></div></div>
 <div class="fr"><label for="rt">내용</label><div class="fi"><input id="rt" maxlength="40" placeholder="예: 11월 월급" autocomplete="off" style="text-align:right"></div></div>
 <div class="fr"><label for="ra">금액</label><div class="fi"><input id="ra" inputmode="numeric" placeholder="0" autocomplete="off" oninput="this.value=fmtN(this.value)"><span class="u">원</span></div></div></div>
 <p class="rmsg" id="rmsg" role="status"></p>
 <div class="cact"><button type="button" class="btn2 pri" onclick="recAdd()">적기</button><button type="button" class="btn2" onclick="recCsv()"${L.length?'':' disabled'}>엑셀(CSV)로 받기</button></div>
 <div class="fn bot"><p>기록은 이 휴대폰(브라우저)에만 저장돼요. 받는돈 서버로는 아무것도 보내지 않아요. 브라우저 기록을 지우면 함께 지워지니, 가끔 CSV로 받아 두세요.</p></div></section>
 <section class="cardx psec"><h2>${Y}년 받은 돈 ${years.length>1?`<span class="ryr">${years.map(y=>`<button type="button" class="${y==Y?'on':''}" onclick="recY='${y}';render()">${y}</button>`).join('')}</span>`:''}</h2>
 ${YL.length?`<p class="rtot">${won(tot)}</p><div class="exr">${byC.map(([c,a])=>`<div><span>${c}</span><b>${won(a)}</b></div>`).join('')}</div>
 ${months.map(m=>{const ms=YL.filter(r=>r.d.startsWith(m));return `<h3 class="rmo">${+m.slice(5)}월 <small>${won(ms.reduce((s,r)=>s+r.a,0))}</small></h3>${ms.map(r=>`<div class="rrow"><div><b>${r.t.replace(/[<>&"]/g,'')}</b><small>${ymd(r.d)} · ${r.c}</small></div><output>${won(r.a)}</output><button type="button" aria-label="${r.t.replace(/[<>&"]/g,'')} 지우기" onclick="recDel('${r.id}')">×</button></div>`).join('')}`}).join('')}`
 :`<p class="note" style="font-size:14px">아직 적은 돈이 없어요. 위에서 첫 기록을 적어 보세요.</p>`}</section>${foot}`}
// ── 공식 사이트 바로가기 (/links/): 주소는 각 기관 사이트를 직접 열어 확인한 것만 (2026-11-19) ──
const LINKS=[
 {t:'세금·환급',items:[['홈택스','국세청','연말정산 간소화, 종합소득세 신고, 국세 환급금 조회','https://www.hometax.go.kr','tax-refund'],
  ['위택스','행정안전부','자동차세·재산세 같은 지방세 신고와 납부','https://www.wetax.go.kr','car-tax'],
  ['미환급 공과금 조회','정부24','돌려받지 못한 세금·공과금 조회','https://www.gov.kr/mw/AA210LifeSvcInfo.do?MCODE=11020','']]},
 {t:'일·실업·임금',items:[['고용24','고용노동부','실업급여, 국민취업지원제도, 육아휴직급여 신청','https://www.work24.go.kr','unemployment'],
  ['근로복지공단','근로복지공단','산재보험, 퇴직연금 등 근로자 복지 업무','https://www.comwel.or.kr','severance'],
  ['최저임금위원회','최저임금위원회','연도별 최저임금 확인','https://www.minimumwage.go.kr','minwage-check']]},
 {t:'연금·건강보험',items:[['국민연금공단','국민연금공단','가입 내역과 예상 연금액 확인','https://www.nps.or.kr',''],
  ['국민건강보험','국민건강보험공단','건강보험료 조회, 환급금 확인','https://www.nhis.or.kr','insurance']]},
 {t:'복지·지원금',items:[['복지로','보건복지부','복지서비스 찾기와 온라인 신청','https://www.bokjiro.go.kr',''],
  ['정부24','행정안전부','민원서류 발급, 받을 수 있는 혜택 확인','https://www.gov.kr','']]},
 {t:'집',items:[['마이홈포털','국토교통부','공공임대주택과 주거지원 정보','https://www.myhome.go.kr',''],
  ['인터넷등기소','대법원','등기사항증명서(등기부등본) 열람·발급','https://www.iros.go.kr','jeonse-guarantee'],
  ['주택도시보증공사(HUG)','주택도시보증공사','전세보증금반환보증 가입','https://www.khug.or.kr','jeonse-guarantee']]},
 {t:'잠자는 돈·금융',items:[['파인','금융감독원','금융소비자 정보, 업권별 계좌 조회','https://fine.fss.or.kr',''],
  ['내 계좌 한눈에','금융결제원','오래 안 쓴 계좌·휴면예금·보험금 한 번에 조회','https://payinfo.or.kr/',''],
  ['카드포인트 통합조회','여신금융협회','여러 카드 포인트 조회와 계좌 입금','https://www.cardpoint.or.kr/','']]},
 {t:'생활',items:[['인터넷우체국','우정사업본부','등기·소포 배송 조회','https://www.epost.go.kr',''],
  ['찾기쉬운 생활법령정보','법제처','생활 속 법령을 쉬운 말로 안내','https://www.easylaw.go.kr',''],
  ['동행복권','동행복권','로또·연금복권 당첨번호 확인','https://www.dhlottery.co.kr','lotto-tax']]}];
function linksPage(){return `<h1 class="h1">공식 사이트 바로가기</h1><p class="lsub">돈과 관련된 조회·신청은 공식 사이트에서 해요. 분야별로 모았어요</p>
 <div class="mcol mcol2">${LINKS.map(g=>`<section class="cardx hcard"><p class="hct">${g.t}</p>${g.items.map(([n,o,w,u,c])=>{const cc=c&&ALLC().find(x=>x.id==c);return `<div class="lkrow"><a class="lka" href="${u}" target="_blank" rel="noopener"><b>${n} <i aria-hidden="true">↗</i></b><small>${w}</small><em>${o}</em></a>${cc?A('c-'+cc.id,'lkc',`${cc.label.replace(/ 계산기$/,'')} 계산 ›`):''}</div>`}).join('')}</section>`).join('')}</div>
 <div class="fn bot"><p>주소는 2026년 11월 19일에 각 기관 사이트를 직접 열어 확인했어요. 받는돈은 개인정보를 받지 않고, 조회·신청은 모두 공식 사이트에서 해요.</p><p>문자·카톡으로 받은 링크 대신 위 주소로 직접 들어가세요.</p></div>${foot}`}
let findMore=0;
// 받을 돈 찾기: 상황 카드 3묶음(나이·시기 / 하는 일 / 집·형편) + 이름 검색 + 많이 찾는 받을 돈
const FGRP=[['나이·시기',['youth','student','newlywed','preg','parent','senior']],['하는 일',['worker','parttime','freelance','self','jobless','farmer']],['집·형편',['renter','low','disabled','single']]];
const FICO={worker:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18"/>',parttime:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',freelance:'<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 17v3"/>',self:'<path d="M4 10l1.5-5h13L20 10"/><path d="M4 10a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5 11.5V20h14v-8.5M10 20v-5h4v5"/>',jobless:'<circle cx="10" cy="10" r="5.5"/><path d="M14 14l6 6"/>',youth:'<path d="M12 20v-8M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2.5-5-6-5 0 3 2.5 5 6 5z"/>',student:'<path d="M2.5 9.5L12 5l9.5 4.5L12 14z"/><path d="M6.5 11.7V16c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4.3M21.5 9.5V15"/>',newlywed:'<circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M10 5l2-2 2 2"/>',renter:'<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><circle cx="12" cy="14" r="1.8"/><path d="M12 15.8V18"/>',preg:'<path d="M12 20s-7-4.3-7-9.5A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.5C19 15.7 12 20 12 20z"/>',parent:'<circle cx="12" cy="12" r="8.5"/><circle cx="9.3" cy="11" r=".6"/><circle cx="14.7" cy="11" r=".6"/><path d="M9.5 15a3.5 3.5 0 0 0 5 0"/>',senior:'<circle cx="11" cy="4.5" r="1.8"/><path d="M11 7.5v6l-2.5 6.5M11 13.5l2.5 6.5M8 10l3-1.5 3 2.5M17 12v8"/>',low:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12.5h2M3 10h13"/>',disabled:'<circle cx="11" cy="4.5" r="1.8"/><path d="M11 7.5v6h5l2 5M8 10.5a5.5 5.5 0 1 0 6.5 7.5"/>',single:'<circle cx="9" cy="7" r="3"/><circle cx="17" cy="11" r="2.2"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0M14 20a3 3 0 0 1 6 0"/>',farmer:'<path d="M12 20V9M12 13c-3 0-5-2-5-5 3 0 5 2 5 5zM12 11c0-3 2-5 5-5 0 3-2 5-5 5zM5 20h14"/>'};
const FPOP=['parent-pay','kpass','unemployment','youth-rent','eitc','basic-pension','tomorrow-card','national-scholarship','child-allowance','energy-voucher'];
let findQ='';
const FSHORT={renter:'월세',low:'저소득'};
const fico=k=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${FICO[k]||''}</svg>`;
const fRow=b=>A('n-'+b.id,'fpr',`<span class="fpn"><b>${b.name}</b><small>${(b.who||'').split(/\. |, /)[0]}</small></span><em>${(b.amount||'').split(/ · | \(|, /)[0]}</em>`);
function findSearch(v){findQ=v;const box=document.getElementById('fsr');if(!box)return;const q=v.trim().toLowerCase();if(!q){box.innerHTML='';return}
 const xs=BEN.filter(b=>(b.name+' '+(b.who||'')+' '+(b.amount||'')).toLowerCase().includes(q));box.innerHTML=xs.length?`<div class="fplist">${xs.slice(0,10).map(fRow).join('')}</div>`:'<p class="note">찾는 항목이 없어요. 아래 상황을 눌러 보세요.</p>'}
// ── 정부24 혜택 목록 (/find/ 에서 상황을 고르면 아래에). 자료: 행정안전부 공공서비스(혜택) 정보, 빌드 때 dist/data/gov/{지역}.json 으로 나눔 ──
const GVR=[['nat','전국'],['seoul','서울'],['busan','부산'],['daegu','대구'],['incheon','인천'],['jngj','전남·광주'],['daejeon','대전'],['ulsan','울산'],['sejong','세종'],['gyeonggi','경기'],['gangwon','강원'],['chungbuk','충북'],['chungnam','충남'],['jeonbuk','전북'],['gyeongbuk','경북'],['gyeongnam','경남'],['jeju','제주']];
let gvR='nat',gvF='',gvN=20,gvD={},gvL={};try{gvR=localStorage.getItem('gd-gvr')||'nat'}catch(e){}
function gvGet(k){if(gvD[k]||gvL[k]||typeof fetch=='undefined'||typeof window=='undefined'||window.__PRERENDER)return;gvL[k]=1;fetch('/data/gov/'+k+'.json').then(r=>r.ok?r.json():{items:[]}).then(j=>{gvD[k]=j}).catch(()=>{gvD[k]={items:[]}}).finally(()=>{gvL[k]=0;if(cur=='find')render()})}
function gvLoad(){if(!findPick.size)return;gvGet('nat');if(gvR!='nat')gvGet(gvR)}
function gvSet(k,v){if(k=='r'){gvR=v;try{localStorage.setItem('gd-gvr',v)}catch(e){}}if(k=='f')gvF=v;gvN=20;render()}
function gvHtml(sel){const ks=gvR=='nat'?['nat']:[gvR,'nat'];if(ks.some(k=>!gvD[k]))return `<section class="cardx gv"><h2>정부24 혜택 더 보기</h2><p class="note">정부24 혜택 목록을 불러오는 중이에요…</p></section>`;
 const t=todayK(),all=ks.flatMap(k=>gvD[k].items),hit=all.filter(x=>x.t.some(k=>sel.includes(k))),fs=[...new Set(hit.map(x=>x.f).filter(Boolean))].sort(),xs=gvF?hit.filter(x=>x.f==gvF):hit;
 const badge=x=>x.e?(()=>{const d=Math.round((new Date(x.e)-new Date(t))/864e5);return `<span class="gvb${d<=14?' hot':''}">${+x.e.slice(5,7)}/${+x.e.slice(8)} 마감</span>`})():x.dl?'<span class="gvb ok">언제든 신청</span>':'';
 const row=x=>`<div class="gvw"><a class="gvr" href="${x.u}" target="_blank" rel="noopener"><span class="gvt">${badge(x)}${x.l?'<span class="gvb ln">대출</span>':''}${x.ty?`<span class="gvy">${x.ty.split('||').join(' · ')}</span>`:''}</span><b>${x.n}</b>${x.s?`<small>${x.s}</small>`:''}<em>${x.o} ↗</em></a>${x.e?calBtn({id:'gov'+x.e,name:x.n,end:x.e,desc:x.o,url:x.u},'gvcal'):''}</div>`;
 const at=(gvD.nat&&gvD.nat.at)||'';
 return `<section class="cardx gv"><h2>정부24 혜택 더 보기 <small>${xs.length.toLocaleString()}가지</small></h2>
 <div class="gvf"><select aria-label="지역" onchange="gvSet('r',this.value)">${GVR.map(([k,l])=>`<option value="${k}"${k==gvR?' selected':''}>${k=='nat'?l:l+' + 전국'}</option>`).join('')}</select><select aria-label="주제" onchange="gvSet('f',this.value)"><option value="">모든 주제</option>${fs.map(f=>`<option${f==gvF?' selected':''}>${f}</option>`).join('')}</select></div>
 ${xs.length?`<div class="gvl">${xs.slice(0,gvN).map(row).join('')}</div>${xs.length>gvN?`<button type="button" class="btn ghost allbtn" onclick="gvN+=30;render()">더 보기 (${(xs.length-gvN).toLocaleString()}가지 남음)</button>`:''}`:'<p class="note">이 조건에 맞는 혜택이 없어요. 지역이나 주제를 바꿔 보세요.</p>'}
 <p class="note gvsrc">자료: 행정안전부 「대한민국 공공서비스(혜택) 정보」(정부24) · ${at} 받아옴. 대상·금액·기한은 기관이 바꿀 수 있으니 신청 전에 정부24 원문을 꼭 확인하세요. 받는돈은 개인정보를 받지 않고, 신청은 정부24·해당 기관에서 해요.</p></section>`}
function findPage(){if(!findInit){findInit=1;findPick=findSel()}
 const sel=[...findPick],list=sel.length?BEN.filter(b=>b.tags.some(t=>findPick.has(t))):[],lab=Object.fromEntries(FINDT);
 const card=k=>{const xs=BEN.filter(b=>b.tags.includes(k)),on=findPick.has(k);return `<button type="button" class="fcard${on?' on':''}" aria-pressed="${on}" onclick="findTg2('${k}')">${fico(k)}<b>${FSHORT[k]||lab[k]}</b><small>${xs.length}가지</small></button>`};
 const grid=FGRP.map(([t,ks])=>`<p class="fgt">${t}</p><div class="fgrid${ks.length==4?' g4':''}">${ks.map(card).join('')}</div>`).join('');
 const pop=FPOP.map(id=>BEN.find(b=>b.id==id)).filter(Boolean);
 const body=!sel.length?`<h2>많이 찾는 받을 돈</h2><div class="fplist">${pop.map(fRow).join('')}</div>`
  :list.length?`<div class="fsel"><span>${sel.map(k=>lab[k]).join(' · ')} <b>${list.length}가지</b></span><button type="button" onclick="findPick.clear();findTg2('')">모두 지우기</button></div>`+BTYPE.map(([k,l])=>{const xs=list.filter(b=>b.type==k);return xs.length?`<h2>${l} <small>${xs.length}개</small></h2>${xs.map(benCard).join('')}`:''}).join('')
  :`<p class="note" style="margin-top:14px">고른 조건에 맞는 항목을 아직 준비하지 못했어요.</p>`;
 const gov=sel.length?gvHtml(sel):'';
 return `<h1 class="h1">받을 돈 찾기</h1><p class="lsub">나라에서 주는 돈·수당·환급금 ${BEN.length}가지 · 내 상황을 눌러 보세요(여러 개 가능)</p>
 <div class="fsearch"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg><input type="search" placeholder="이름으로 찾기 (예: 부모급여, 월세)" aria-label="받을 돈 이름으로 찾기" value="${findQ.replace(/"/g,'&quot;')}" oninput="findSearch(this.value)"></div><div id="fsr"></div>
 ${grid}<p class="fgt">일하는 곳별로 보기</p><div class="fgrid g4 fwork">${[['biz','소상공인','지원금'],['gpay','공무원','봉급표'],['gongmu','공무원','수당 달력'],['military','군인·공익','월급·적금']].map(([to,a,b])=>A(to,'fcard',snico(to)+`<b>${a}</b><small>${b}</small>`)).join('')}</div>
 ${A('check','fdq','<b>잘 모르겠다면 질문 5개로 진단하기</b><small>나이·일·아이·집·형편만 고르면 골라 드려요 ›</small>')}${body}${gov}
 <section class="cardx hcard fmore" style="margin-top:18px"><p class="hct">받을 돈 더 보기</p>${[['check','지원금 진단','질문 5개로 한 번에'],['month','이번 달 꼭 챙길 돈','마감 임박 신청·세액공제'],['biz','소상공인 지원금','대출 빼고 받는 돈·지역별 공고'],['gongmu','공무원 월급 달력','정근수당·명절휴가비 나오는 달'],['gpay','공무원 봉급표','2026 호봉별 봉급·2027 예상'],['military','군인·사회복무요원 받을 돈','병 월급·장병내일준비적금 가입'],['rates','예금·적금 금리 비교','은행·저축은행 금리 높은 순'],['scam','사칭 문자 확인','환급금·지원금 문자 진짜인지'],['hidden','잠자는 내 돈 찾기','휴면예금·보험금·카드포인트'],['deadlines','신고·신청 마감 달력','종합소득세·근로장려금·자동차세'],['benefits','마감 임박 혜택','정부 지원사업'],['life','인생 이벤트별 받을 돈','결혼·출산·이사·퇴사·은퇴'],['links','공식 사이트 바로가기','홈택스·정부24·복지로·고용24'],['record','받은 돈 기록장','한 해 받은 돈 합계']].map(([to,t,x])=>A(to,'hrow',`<b>${t}</b><small>${x}</small>`)).join('')}</section>
 ${sel.length&&supFor(sel).length?`<h2>지금 신청할 수 있는 혜택 <small>마감 임박순</small></h2>${supFor(sel).slice(0,5).map(supCard).join('')}${A('benefits','btn ghost allbtn','마감 임박 혜택 전체 보기 ›')}`:''}
 ${sel.length?`<div class="shr"><button type="button" class="btn" onclick="findShare()">카카오톡·문자로 공유</button><button type="button" class="btn ghost" onclick="findCopy(this)">링크 복사</button></div><input id="shurl" hidden readonly aria-label="공유 주소" style="width:100%;margin-top:8px">`:''}
 <p class="note" style="margin-top:16px">금액과 조건은 해마다 바뀌어요. 여기 정보는 각 항목의 기준일 기준이고, 실제로 받을 수 있는지는 공식 안내에서 확인하세요.</p>${A('b-gov-money-smishing','scam','⚠️ "지원금 신청하세요" 링크 문자는 사기예요. 구별법 보기 ›')}${foot}`}
function findUrl(){return (DATA.config&&DATA.config.siteUrl||'')+'/find/'+(findPick.size?'?t='+[...findPick].join(','):'')}
function findShare(){const u=findUrl(),d={title:'받을 돈 찾기 | 받는돈',text:'나도 받을 수 있는 돈이 있는지 확인해 보세요',url:u};if(navigator.share)navigator.share(d).catch(()=>{});else findCopy()}
function findCopy(el){const u=findUrl();const ok=()=>{if(el){const t=el.textContent;el.textContent='복사했어요';setTimeout(()=>el.textContent=t,1500)}};const fail=()=>{const b=document.getElementById('shurl');if(b){b.hidden=false;b.value=u;b.select()}};if(navigator.clipboard)navigator.clipboard.writeText(u).then(ok,fail);else fail()}
// ---------- 메인 ----------
let heroA='4000';
function heroNet(){const c=calcs.find(x=>x.id=='salary');try{return c.run({annual:heroA,nonTaxable:'20',dependents:'1'})}catch(e){return null}}
function heroOut(){const r=heroNet(),a=+heroA||0;if(!r||!a)return '<p class="hnote">연봉을 넣어 보세요</p>';
 const m=parseInt(String(r.main).replace(/[^\d]/g,''))||0;
 return `<div class="hres"><span>연봉 ${a.toLocaleString()}만원이면 한 달에</span><b>${m.toLocaleString()}원</b></div><p class="hnote">${RATES.minimumWageYear}년 기준 · 비과세 식대 20만원 · 본인 1명 가정 ${A('c-salary','',`자세히 계산하기 ›`).replace('href="/calc/salary/"',`href="/calc/salary/?annual=${a}"`)}</p>`}
function heroIn(el){heroA=el.value.replace(/[^\d]/g,'');el.value=heroA?(+heroA).toLocaleString():'';document.getElementById('hout').innerHTML=heroOut()}
function heroSet(v){heroA=String(v);const e=document.getElementById('hin');if(e)e.value=(+v).toLocaleString();document.querySelectorAll('.hq button').forEach(b=>b.classList.toggle('on',b.dataset.v==v));document.getElementById('hout').innerHTML=heroOut()}
const FINDT=[['worker','직장인'],['parttime','알바'],['freelance','프리랜서·N잡'],['self','자영업'],['jobless','구직·퇴사'],['youth','청년'],['student','대학생'],['newlywed','결혼·신혼'],['renter','월세 사는 중'],['preg','임신·출산'],['parent','육아 중'],['senior','65세 이상'],['low','저소득 가구'],['disabled','장애인'],['single','한부모'],['farmer','농업인']];
let findPick=new Set;
function findTg(k){findPick.has(k)?findPick.delete(k):findPick.add(k);document.querySelectorAll('.fchips button').forEach(b=>b.classList.toggle('on',findPick.has(b.dataset.k)));const g=document.getElementById('fgo');if(g){g.href='/find/'+(findPick.size?'?t='+[...findPick].join(','):'');g.textContent=findPick.size?`${findPick.size}개 골랐어요 · 받을 돈 보기 ›`:'받을 돈 보기 ›'}}
const CATS4=[['월급·일한 돈','연봉·알바·퇴직금·3.3%','calc','w'],['나라에서 받는 돈','지원금·수당·장려금','find','g'],['숨은 돈','휴면예금·보험금·포인트·환급금','hidden','r'],['당첨된 돈','로또·연금복권 실수령액','lotto','l']];
const POPC=['salary','parttime','goal-100m','freelance','severance','weekly-rest'];
// ── 홈: 검색 · 자주 쓰는 계산기 · 최신 글 · 분야 바로가기 · 이번 주 챙길 것 ──
const HPOP=['salary','severance','unemployment','freelance','goal-100m','weekly-rest'];
const HCAT=[['직장인','연봉·퇴직금·실업급여','c-salary'],['알바','시급·주휴수당·알바 월급','c-parttime'],['프리랜서','3.3%·종소세 환급','c-freelance'],['사업주','인건비·부가세·카드 수수료','c-labor-cost'],['재테크','모으기·예적금·대출·복비','c-goal-100m'],['받을 돈','지원금·숨은 돈·마감 달력','find']];
// 검색 대상: 계산기 + 글 + 주요 화면
function searchIdx(){const c=ALLC().filter(x=>!x.hidden).map(x=>({to:'c-'+x.id,t:x.title,s:LEAD[x.id]||LEAD[TABAL[x.id]]||'',k:'계산기'}));
 const p=allPosts().map(x=>({to:x.id,t:x.t,s:x.e||'',k:'글'}));
 const g=[['check','지원금 진단','질문 5개로 받을 수 있는 돈 찾기'],['month','이번 달 꼭 챙길 돈','마감·신청 임박 연말정산 세액공제'],['2027','2027년 달라지는 돈','최저임금·기초연금·아동수당'],['biz','소상공인 지원금','대출 빼고 받는 돈·지역별 공고'],['gongmu','공무원 월급 달력','정근수당·명절휴가비 나오는 달'],['gpay','공무원 봉급표','일반직·경찰·소방·교원·군무원·군인 호봉별 봉급'],['military','군인·사회복무요원 받을 돈','병사 월급·장병내일준비적금·군대 적금·공익'],['rates','예금·적금 금리 비교','은행·저축은행 금리 높은 순'],['scam','사칭 문자 확인','환급금·지원금 문자 진짜인지'],['find','받을 돈 찾기','지원금·수당·환급금'],['hidden','잠자는 내 돈 찾기','휴면예금·보험금·카드포인트'],['deadlines','신고·신청 마감 달력','종합소득세·근로장려금·자동차세'],['benefits','마감 임박 혜택','정부 지원사업'],['links','공식 사이트 바로가기','홈택스·정부24·복지로·고용24'],['record','받은 돈 기록장','한 해 받은 돈 합계'],['life','인생 이벤트별 받을 돈','결혼·출산·이사·퇴사·은퇴'],['lotto','로또 당첨번호','이번 회차·1등 판매점'],['pension','연금복권 당첨번호','연금복권720+']].map(([to,t,s])=>({to,t,s,k:'바로가기'}));
 const n=BEN.map(b=>({to:'n-'+b.id,t:b.name,s:(b.amount||'')+' '+(b.who||''),k:'받을 돈'}));
 return [...c,...n,...g,...p]}
function hsearch(q,bid){const box=document.getElementById(bid||'hsr');if(!box)return;q=q.trim().toLowerCase();if(!q){if(bid=='gsr'){box.hidden=false;box.innerHTML=recentHtml(1)||'<p class="hsr-n">계산기, 받을 돈, 글 제목으로 찾아보세요.</p>'}else{box.hidden=true;box.innerHTML=''}return}
 const words=q.split(/\s+/),hits=searchIdx().map(x=>{const a=(x.t+' '+x.s).toLowerCase();let sc=0;for(const w of words){if(!a.includes(w))return null;sc+=x.t.toLowerCase().includes(w)?2:1}return[sc+(x.k=='계산기'?.5:0),x]}).filter(Boolean).sort((a,b)=>b[0]-a[0]).slice(0,8).map(x=>x[1]);
 box.hidden=false;box.innerHTML=hits.length?hits.map(x=>A(x.to,'hsr-i',`<span>${x.k}</span><b>${x.t}</b>`)).join(''):'<p class="hsr-n">찾는 결과가 없어요. 다른 말로 찾아보세요.</p>'}

// 최근 쓴 계산기: 이 기기 브라우저에만 저장 (서버로 보내지 않음)
function recentGet(){try{return JSON.parse(localStorage.getItem('gd-recent')||'[]').filter(id=>ALLC().some(c=>c.id==id))}catch(e){return []}}
function recentAdd(id){try{const l=[id,...recentGet().filter(x=>x!=id)].slice(0,4);localStorage.setItem('gd-recent',JSON.stringify(l))}catch(e){}}
function recentHtml(inSearch){const l=recentGet();if(!l.length)return '';const cs=l.map(id=>ALLC().find(c=>c.id==id)).filter(Boolean);
 return inSearch?`<p class="hsr-h">최근 쓴 계산기</p>`+cs.map(c=>A('c-'+c.id,'hsr-i',`<span>최근</span><b>${c.title}</b>`)).join(''):`<section class="cardx hcard hrecent"><p class="hct">최근 쓴 계산기</p><div class="hrc">${cs.map(c=>A('c-'+c.id,'hrci',c.label.replace(/ 계산기$/,''))).join('')}</div></section>`}
function openSearch(){let o=document.getElementById('gsearch');if(!o){o=document.createElement('div');o.id='gsearch';o.className='gsearch';o.setAttribute('role','dialog');o.setAttribute('aria-label','사이트 검색');
 o.innerHTML='<div class="gs-box"><div class="gs-row"><input id="gq" type="search" placeholder="받을 돈·계산기 찾기 (예: 기초연금, 실업급여)" autocomplete="off" aria-label="받을 돈, 계산기, 글 검색" oninput="hsearch(this.value,\'gsr\')"><button type="button" class="gs-x" onclick="closeSearch()" aria-label="검색 닫기">닫기</button></div><div id="gsr" class="hsr gsr"></div></div>';
 o.addEventListener('click',e=>{if(e.target===o)closeSearch()});document.body.appendChild(o)}
 o.hidden=false;document.body.classList.add('gs-open');const q=document.getElementById('gq');q.value='';hsearch('','gsr');setTimeout(()=>q.focus(),30)}
function closeSearch(){const o=document.getElementById('gsearch');if(o)o.hidden=true;document.body.classList.remove('gs-open')}
function hdrInit(){let y0=scrollY;addEventListener('scroll',()=>{const y=scrollY;if(Math.abs(y-y0)<6)return;document.body.classList.toggle('hdr-hide',y>y0&&y>120);y0=y},{passive:true});
 addEventListener('keydown',e=>{if(e.key=='Escape'){closeSearch();tpClose()}if(e.key=='/'&&!/input|textarea/i.test((e.target.tagName||''))){e.preventDefault();openSearch()}})}
function home(){const d=DRAWS[0],posts=allPosts().slice(0,5),mp=monthPicks().slice(0,4);
 return `<section class="hhero"><h1>받을 돈, <em>놓치지 마세요</em></h1><p class="hsub">지원금 찾기부터 실수령액 계산까지 한 곳에서</p>
 <div class="hsearch" role="search"><input id="hq" type="search" placeholder="받을 돈·계산기 찾기 (예: 기초연금, 실업급여)" autocomplete="off" aria-label="받을 돈, 계산기, 글 검색" oninput="hsearch(this.value)"><div id="hsr" class="hsr" hidden></div></div></section>
 <section class="cardx hcard hmust"><p class="hct">이번 달 꼭 챙길 것 ${A('month','hmore','전체 보기 ›')}</p>${mp.map(x=>{const [lab,cls]=mustState(x);return A('month','hrow',`<b>${x.name}</b><small><span class="mst ${cls}">${lab}</span> ${md(x.start)} ~ ${x.until||md(x.end)}</small>`)}).join('')||'<p class="note">한 달 안에 마감되는 항목이 없어요.</p>'}${A('2027','hrow',`<b>2027년 달라지는 돈 <span class="mst soon">NEW</span></b><small>최저임금·기초연금·아동수당, 확정과 정부안 구분</small>`)}</section>
 ${typeof localStorage!="undefined"&&!window.__PRERENDER?recentHtml():""}
 <section class="cardx hcard"><p class="hct">자주 쓰는 계산기 ${A('calc','hmore','전체 계산기 ›')}</p><div class="hpop">${HPOP.map(id=>ALLC().find(c=>c.id==id)).filter(Boolean).map(c=>A('c-'+c.id,'hpi',`<b>${c.label.replace(/ 계산기$/,'')}</b><small>${LEAD[c.id]||LEAD[TABAL[c.id]]||''}</small>`)).join('')}</div></section>
 <div class="hcols"><div><section class="cardx hcard"><p class="hct">최신 글 ${A('guide','hmore',`정보 글 전체 ${allPosts().length}개 ›`)}</p>${posts.map(p=>A(p.id,'hpost',`<span class="hpc">${p.c}</span><b>${p.t}</b>${p.e?`<small>${p.e}</small>`:''}<em>${p.d}</em>`)).join('')}</section></div><div>
 <section class="cardx hcard"><p class="hct">분야별로 찾기</p><div class="hcat">${HCAT.map(([t,s,to])=>A(to,'hci',`<b>${t}</b><small>${s}</small>`)).join('')}</div></section>
 <section class="cardx hcard"><p class="hct">바로가기</p>
 ${A('check','hrow','<b>지원금 진단</b><small>질문 5개로 받을 수 있는 돈 찾기</small>')}
 ${d?A('lotto','hrow',`<b>로또 ${d.r}회 당첨번호</b><small>${d.n.join(' · ')} + ${d.b} · ${ymd(d.date)}</small>`):''}
 ${A('hidden','hrow','<b>잠자는 내 돈 찾기</b><small>잊고 있던 예금·보험금·카드포인트 확인</small>')}</section></div></div>${foot}`}
// ── /calc/ 모든 계산기: 분야별 목록 ──
function calcList(){const D=calcDir();return `<h1 class="h1">모든 계산기</h1><p class="lsub">${VIS().length}개 계산기를 분야별로 모았어요</p>
 <nav class="cjump" aria-label="분야로 이동">${D.map(G=>`<a href="#g-${G.g}">${G.t}</a>`).join('')}</nav>
 <div class="mcol mcol3">${D.map(G=>`<section class="cardx hcard cgrp" id="g-${G.g}"><p class="hct">${G.t}</p>${G.subs.flatMap(s=>s[1]).map(k=>{const c=ALLC().find(x=>x.id==k);return A('c-'+k,'hrow',`<b>${c.title}</b>`)}).join('')}</section>`).join('')}</div>${foot}`}
const ex=f=>f.def=='today'?todayK():f.def!=null?f.def:f.type=='seg'?f.options[0].value:f.type=='select'?'0':((f.placeholder||'').match(/[\d.]+/)||[''])[0];
const LEAD={'bonus-tax':'성과급·상여금에서 떼는 세금과 통장에 들어오는 돈을 계산해요',salary:'연봉이나 세전 월급을 넣으면 4대보험과 세금을 뗀 실제 월급이 나와요','salary-raise':'연봉이 몇 % 올랐는지, 실수령은 한 달에 얼마 늘었는지 계산해요','work-hours':'출퇴근 시각으로 휴게시간을 뺀 근무시간과 연장·야간 시간을 계산해요','maternity-pay':'출산휴가 90일 동안 고용보험과 회사에서 받는 돈을 계산해요',
 wage:'일급·주급·월급·연봉을 넣으면 휴게시간 뺀 실제 시급으로, 시급을 넣으면 월급으로 바꿔 드려요',unemployment:'퇴사 전 급여와 나이, 가입 기간으로 실업급여를 계산해요',resign:'퇴직금, 남은 연차수당, 실업급여를 한 번에 더해 봐요',
 parttime:'요일별 근무시간을 넣으면 주휴수당까지 더한 알바 월급이 나와요',overtime:'연장·야간·휴일에 일한 시간으로 가산수당을 계산해요','minwage-check':'내 시급이 올해 최저임금보다 많은지 확인해요',
 'labor-cost':'직원 한 명을 쓸 때 월급에 더해 드는 보험료까지 계산해요','split-14h':'한 명을 쓸 때와 주 15시간 미만으로 나눠 쓸 때 비용을 비교해요','daily-worker-tax':'일당에서 떼는 세금과 실제로 받는 돈을 계산해요',
 'card-fee':'카드 결제 금액에서 수수료를 빼고 통장에 들어오는 돈을 계산해요',vat:'공급가액이나 합계를 넣으면 부가세 10%를 나눠 드려요',
 deposit:'목돈을 맡기면 세금 떼고 만기에 얼마를 받는지 계산해요',savings:'매달 넣는 돈으로 세금 뗀 만기 수령액과 실제 이자를 계산해요',
 goal:'목표 금액을 모으려면 매달 얼마씩, 몇 년이 걸리는지 계산해요','goal-50m':'5천만원을 모으려면 매달 얼마씩 모아야 하는지 기간별로 보여 드려요','goal-100m':'1억을 모으려면 매달 얼마씩 모아야 하는지 기간별로 보여 드려요',
 loan:'대출 금액과 금리, 기간으로 매달 갚을 돈과 총 이자를 계산해요','prepay-fee':'대출을 일찍 갚을 때 내는 수수료를 계산해요',compound:'매달 넣는 돈에 이자가 붙어 몇 년 뒤 얼마가 되는지 계산해요',
 percent:'A의 B%, 변화율, 할인·인상 금액을 바로 계산해요','jeonse-guarantee':'HUG 전세보증보험에 가입할 때 내는 보증료를 계산해요','youth-future':'청년미래적금에 3년 동안 넣으면 정부 기여금과 이자까지 얼마를 받는지 계산해요','quit-date':'마지막 근무일에 따라 퇴직금·연차가 달라지는지 확인해요. 하루 차이로 연차 15일이 갈리는 날짜를 알려 줘요',eitc:'2026년 소득으로 2027년 5월에 신청하는 근로장려금·자녀장려금을 가구별로 계산해요','nps-pension':'가입한 해, 기간, 월소득으로 국민연금(노령연금)을 지금 돈 가치로 얼마 받는지 계산해요. 2026년 소득대체율 43% 반영','parental-pay':'통상임금과 휴직 개월 수로 달마다 받는 육아휴직 급여를 계산해요. 부모 둘 다 쓰는 6+6, 한부모 특례도 반영해요','yearend':'총급여와 카드·연금저축·월세·의료비를 넣으면 2026년분 연말정산에서 돌려받을지 더 낼지 어림해요','soldier-pay':'계급별 병사 월급과 장병내일준비적금 매칭까지 전역할 때 받는 돈을 계산해요',brokerage:'매매·전세·월세 금액으로 받을 수 있는 최대 중개보수를 계산해요','car-tax':'배기량과 등록한 해로 1년 자동차세를 계산해요',pyeong:'㎡와 평을 서로 바꿔 드려요','age':'생년월일로 만 나이와 다음 생일까지 남은 날을 계산해요',
 'lotto-tax':'당첨금을 넣으면 세금 떼고 실제로 받는 돈을 알려 드려요','pension-tax':'연금복권 당첨금을 매달 세금 떼고 얼마 받는지 계산해요',
 'salary-compare':'두 회사 연봉을 넣고 실수령액 차이를 비교해요',insurance:'월급에서 빠지는 4대보험료를 항목별로 보여 드려요',
 severance:'최근 3개월 급여와 근속기간으로 퇴직금을 계산해요','annual-leave':'남은 연차를 돈으로 바꾸면 얼마인지 계산해요',
 'weekly-rest':'주 근무시간이나 달력에 날마다 일한 시간을 적으면 주휴수당을 계산해요',freelance:'프리랜서 원천징수 3.3%(2027년 1월 받는 돈부터 2.2%)를 뗀 실제 수령액을 확인해 보세요.',
'tax-refund':'작년 소득으로 5월 환급액을 미리 가늠해 봐요',
 'labor-cost':'사업주가 내는 4대보험까지 더한 실제 인건비예요','minwage-check':'월급이나 시급이 최저임금을 지키는지 바로 확인해요',
 'daily-worker-tax':'일당과 근무일수로 일용직 세금과 실제 지급액을 계산해요','card-fee':'카드 결제액에서 수수료와 부가세를 뺀 남는 돈이에요',
 'split-14h':'주 15시간 1명과 14시간 여러 명의 인건비를 비교해요',
 unemployment:'하루 금액과 받는 기간을 계산해요',overtime:'연장·야간·휴일에 일한 만큼 더 받는 돈을 계산해요',resign:'퇴직금, 남은 연차수당, 실업급여를 한 번에 더해 봐요',parttime:'시급·일당으로 월급과 주휴수당을 계산해요',compound:'이자에 이자가 붙으면 얼마가 되는지 계산해요','lotto-tax':'당첨금에서 세금을 뗀 실수령액을 계산해요','pension-tax':'연금복권720+ 당첨금에서 세금을 뗀 실수령액이에요'};
// 천 단위 쉼표: CV 에는 쉼표 없는 숫자만 저장하고 화면에만 쉼표를 붙인다
const fmtN=x=>{const [i,...d]=String(x).replace(/[^\d.]/g,'').split('.');return i.replace(/^0+(?=[0-9])/,'').replace(/\B(?=(\d{3})+(?!\d))/g,',')+(d.length?'.'+d.join(''):'')};
function nIn(el,id,fid,plain){const raw=el.value.replace(/[^\d.]/g,''),left=el.value.slice(0,el.selectionStart).replace(/[^\d.]/g,'').length,f=plain?raw.replace(/\./g,''):fmtN(raw);el.value=f;
 let n=0,p=0;while(p<f.length&&n<left){if(/[\d.]/.test(f[p]))n++;p++}try{el.setSelectionRange(p,p)}catch(e){}
 CV[id][fid]=raw;runC(id)}
function dayTg(id,fid,d){let v=String(CV[id][fid]||'');v=v.includes(d)?v.replace(d,''):(v+d).split('').sort().join('');CV[id][fid]=v;render()}
function perdayHtml(id,f){const v=CV[id],on=v.custom==='1',days=String(v.days||'').split('').sort();
 const tin=(d,k,lab)=>{const key={start:'s',end:'e',bstart:'bs',bend:'be'}[k]+d;return `<div class="tcell"><label class="fl2" for="f-${key}">${lab}</label>${tpBtn('f-'+key,dayT(v,d,k)||'',`CV['${id}']['${key}']=v;runC('${id}')`,1)}</div>`};
 return `<button type="button" class="ptg${on?' on':''}" aria-pressed="${on}" onclick="CV['${id}'].custom=CV['${id}'].custom==='1'?'0':'1';render()"><span class="ck">${on?'✓':''}</span>${f.label}</button>`
  +(on?`<p class="note">위 공통 시간이 먼저 들어가 있어요. 다른 요일만 고치세요.</p>`+days.map(d=>`<div class="pday"><b>${DAYN[d-1]}</b><div class="tpair">${tin(d,'start','출근')}${tin(d,'end','퇴근')}</div><div class="tpair">${tin(d,'bstart','휴게 시작')}${tin(d,'bend','휴게 끝')}</div></div>`).join(''):'')}
const fieldHtml0=(id,f)=>f.type=='date'?`<label class="fl2" for="f-${f.id}">${f.label}</label><input type="date" class="din" id="f-${f.id}" value="${CV[id][f.id]||''}" onchange="CV['${id}']['${f.id}']=this.value;runC('${id}')">`:f.type=='perday'?perdayHtml(id,f):f.type=='wcal'?wcalHtml(id,f):f.type=='days'?`<label class="fl2">${f.label}</label><div class="dayp">${[...DAYN].map((n,k)=>`<button type="button" class="${String(CV[id][f.id]).includes(String(k+1))?'on':''}" onclick="dayTg('${id}','${f.id}','${k+1}')">${n}</button>`).join('')}</div>`
 :f.type=='time'?`<div class="tcell"><label class="fl2" for="f-${f.id}">${f.label}</label>${tpBtn('f-'+f.id,CV[id][f.id],`CV['${id}']['${f.id}']=v;runC('${id}')`)}</div>`:null;
// half 칸(시간 입력)은 두 개씩 한 줄에
function fieldsHtml(id,fs){let out='';for(let k=0;k<fs.length;k++){const f=fs[k];if(f.half){const g=fs[k+1]&&fs[k+1].half?fs[++k]:null;out+=`<div class="tpair">${fieldHtml(id,f)}${g?fieldHtml(id,g):''}</div>`}else out+=fieldHtml(id,f)}return out}
const fieldHtml=(id,f,big)=>fieldHtml0(id,f)!=null?fieldHtml0(id,f):f.type=='seg'?`<div class="seg mseg" role="group" aria-label="${f.label}">${f.options.map(o=>`<button type="button" class="${CV[id][f.id]==o.value?'on':''}" onclick="CV['${id}']['${f.id}']='${o.value}';render()">${o.label}</button>`).join('')}</div>`:`<label class="fl2" for="f-${f.id}">${f.label}</label>`+(f.type=='select'?`<select id="f-${f.id}" onchange="CV['${id}']['${f.id}']=this.value;${f.onset?`fOnset('${id}','${f.id}')`:`runC('${id}')`}">${f.options.map(o=>`<option value="${o.value}" ${String(o.value)==String(CV[id][f.id])?'selected':''}>${o.label}</option>`).join('')}</select>`:`<div class="inw"><input id="f-${f.id}" inputmode="decimal" autocomplete="off" value="${fmtN(CV[id][f.id])}" oninput="nIn(this,'${id}','${f.id}')">${f.unit?`<span class="un">${f.unit}</span>`:''}</div>`)+(f.hint?`<p class="note">${f.hint}</p>`:'');
const rwH=(a,b)=>`<div class="rw"><span>${a}</span><b>${b}</b></div>`;
function resHtml(id){const c=calcs.find(x=>x.id==id),v=CV[id];
 if(c.dual){const R=frRate(v),a=wht33(+v.contract||0,R),b=rev33(+v.net||0,R),
  card=(r,l,m)=>rwH(`소득세(${pct(R)})`,won(r.it))+rwH(`지방소득세(${pct(R/10)})`,won(r.lt))+'<hr class="cdiv">'+rwH(`총 ${pct(R*1.1)} 금액`,won(r.it+r.lt))+`<div class="rbig"><span>${l}</span><b>${won(m)}</b></div>`;
  return{contract:card(a,'실제 수령액',a.net),net:card(b,'계약 금액',b.g)}}
 let r;try{r=c.run(v)}catch(e){return '<p class="note">숫자를 확인해 주세요.</p>'}
 return (r.sub||[]).map(([a,b])=>b===null?`<b class="rh">${a}</b>`:b===''?`<p class="note">${a}</p>`:rwH(a,b)).join('')+(c.disclaimerExtra?`<p class="note">${c.disclaimerExtra}</p>`:'')+`<div class="rbig${/^⚠️/.test(r.main)?' warn':''}"><b>${r.main}</b></div>`}
function relHtml(id){const c=calcs.find(x=>x.id==id);let r;try{r=c.run(CV[id])}catch(e){return ''}
 const l=(r.related||[]).filter(s=>ARTICLES[s]);return l.length?`<p class="note" style="margin-top:14px">관련 글</p>`+l.map(s=>A('b-'+s,'rl one',`${ARTICLES[s].title} ›`)).join(''):''}
// ---------- 계산기 화면 (새 디자인: 한 줄 입력 · 탭 묶음 · 작은 결과표) ----------
// 같은 카드 안에서 탭으로 오가는 계산기 묶음. 탭마다 주소는 그대로(/calc/{id}/)
const GNL={employee:'직장인',freelance:'프리랜서',employer:'사업주',money:'재테크',lotto:'복권'};
const GFIRST={employee:'salary',freelance:'freelance',employer:'labor-cost',money:'goal-100m',lotto:'lotto-tax'};
function gnav(g){return `<nav class="gnav" aria-label="계산기 분야"><span>계산기</span>${Object.keys(GFIRST).map(k=>A('c-'+GFIRST[k],k==g?'on':'',GNL[k])).join('')}</nav>`}
function moreHtml(id,g,S){const inTabs=new Set(S?S.ids:[]),L=ALLC().filter(c=>c.group==g&&!c.hidden&&c.id!=id&&!inTabs.has(c.id)&&!inTabs.has(TABAL[c.id]||''));return L.length?`<div class="nrel nmore"><span>더 보기</span>${L.map(c=>A('c-'+c.id,'',c.label)).join('<i>·</i>')}</div>`:''}
const SUITES=[{g:'employee',t:'직장인 계산기',sub:[['월급·연봉',['salary','salary-raise','bonus-tax','salary-compare','insurance','yearend','parental-pay','maternity-pay']],['시급·알바',['wage','parttime','work-hours','weekly-rest','overtime','minwage-check']],['퇴사',['severance','annual-leave','unemployment','resign','quit-date']],['나라에서 받는 돈',['eitc','nps-pension']]]},
 {g:'freelance',t:'프리랜서 계산기',ids:['freelance','tax-refund']},
 {g:'employer',t:'사업주 계산기',ids:['labor-cost','split-14h','daily-worker-tax','card-fee','vat']},
 {g:'money',t:'재테크 계산기',sub:[['모으기',['goal','deposit','savings','youth-future','soldier-pay','compound']],['대출',['loan','prepay-fee']],['집·차',['jeonse-guarantee','brokerage','car-tax']],['생활 계산',['percent','pyeong','age']]]}];
SUITES.forEach(S=>{if(S.sub)S.ids=S.sub.flatMap(x=>x[1])});
const TABAL={'goal-50m':'goal','goal-100m':'goal'};
const TABL={'bonus-tax':'성과급',wage:'시급',salary:'연봉·월급','salary-raise':'인상률','work-hours':'근무시간','maternity-pay':'출산휴가',severance:'퇴직금',unemployment:'실업급여',resign:'퇴사 합계',parttime:'알바 월급','weekly-rest':'주휴수당',overtime:'연장·야간','minwage-check':'최저임금',freelance:'3.3%','tax-refund':'종소세 환급','card-fee':'카드 수수료','labor-cost':'인건비','salary-compare':'연봉 비교',insurance:'4대보험','annual-leave':'연차수당','split-14h':'쪼개기 고용','daily-worker-tax':'일용직 세금',deposit:'예금',savings:'적금',goal:'모으기',loan:'대출','prepay-fee':'중도상환수수료',compound:'복리',percent:'퍼센트',pyeong:'평수',brokerage:'복비','car-tax':'자동차세','jeonse-guarantee':'전세보증보험','youth-future':'청년미래적금','soldier-pay':'병사 월급','yearend':'연말정산 환급','parental-pay':'육아휴직 급여','quit-date':'퇴사 날짜',eitc:'장려금','nps-pension':'국민연금',age:'만 나이',vat:'부가세'};
const suiteOf=id=>(id=TABAL[id]||id,SUITES.find(g=>g.ids.includes(id)&&g.ids.every(k=>k=='wage'||calcs.some(c=>c.id==k))));
function hintTg(b){const p=b.closest('.fr').nextElementSibling;if(p&&p.classList.contains('fh'))p.hidden=!p.hidden}
function nFieldHtml(id,f){const v=CV[id][f.id],hint=f.hint?`<button type="button" class="qi" aria-label="설명 보기" onclick="hintTg(this)">?</button>`:'';
 const H=f.hint?`<p class="fh" hidden>${f.hint}</p>`:'';
 if(f.type=='seg')return `<div class="fseg" role="radiogroup" aria-label="${f.label}">${f.options.map(o=>`<button type="button" role="radio" aria-checked="${v==o.value}" class="${v==o.value?'on':''}" onclick="CV['${id}']['${f.id}']='${o.value}';render()">${o.label}</button>`).join('')}</div>`;
 if(f.type=='select')return `<div class="fr"><label for="f-${f.id}">${f.label}${hint}</label><div class="fi"><select id="f-${f.id}" onchange="CV['${id}']['${f.id}']=this.value;${f.onset?`fOnset('${id}','${f.id}')`:`runC('${id}')`}">${f.options.map(o=>`<option value="${o.value}" ${String(o.value)==String(v)?'selected':''}>${o.label}</option>`).join('')}</select></div></div>${H}`;
 if(f.type=='date')return `<div class="fr"><label for="f-${f.id}">${f.label}${hint}</label><div class="fi"><input type="date" id="f-${f.id}" value="${v||''}" onchange="CV['${id}']['${f.id}']=this.value;runC('${id}')"></div></div>${H}`;
 const o=fieldHtml0(id,f);if(o!=null)return o;
 return `<div class="fr"><label for="f-${f.id}">${f.label}${hint}</label><div class="fi"><input id="f-${f.id}" inputmode="${f.yr?'numeric':'decimal'}" autocomplete="off" value="${f.yr?String(v??'').replace(/\D/g,''):fmtN(v)}" onfocus="this.select()" oninput="nIn(this,'${id}','${f.id}'${f.yr?',1':''})">${f.unit?`<span class="u">${typeof f.unit=='function'?f.unit(CV[id]):f.unit}</span>`:''}</div></div>${f.adj||f.quick?adjHtml(id,f):''}${H}`}
// 금액 빠르게 바꾸기: ±버튼과 자주 쓰는 금액
function adjHtml(id,f){const u=f.unit=='만원'?'만':'',cur=+String(CV[id][f.id]||'').replace(/,/g,'')||0;
 return `<div class="fadj">${(f.adj||[]).map(d=>`<button type="button" class="aj" onclick="adjF('${id}','${f.id}',${d})" aria-label="${Math.abs(d)}${u} ${d>0?'올리기':'내리기'}">${d>0?'+':'−'}${Math.abs(d)}${u}</button>`).join('')}${f.quick?`<span class="qk">${f.quick.map(q=>`<button type="button" class="${cur==q?'on':''}" onclick="setF('${id}','${f.id}',${q})">${q>=10000&&u?(q/10000)+'억':q.toLocaleString()+u}</button>`).join('')}</span>`:''}</div>`}
function adjF(id,fid,d){const v=+String(CV[id][fid]||'').replace(/,/g,'')||0;CV[id][fid]=String(Math.max(0,v+d));render()}
function setF(id,fid,q){CV[id][fid]=String(q);render()}
// 결과를 글로 복사 (붙여 넣기 좋게)
function copyC(btn,id){const c=calcs.find(x=>x.id==id),r=calcRun(id);if(!c||!r)return;const lab=btn.textContent,done=t=>{btn.textContent=t;setTimeout(()=>btn.textContent=lab,1800)};
 const t=[`[${c.title}]`,(document.getElementById('csum')||{}).textContent||String(r.main),...(r.sub||[]).filter(x=>x[1]!=='').map(([a,b])=>b===null?`\n■ ${a}`:`${a}: ${b}`),'',location.origin+location.pathname].join('\n');
 (async()=>{try{await navigator.clipboard.writeText(t);done('결과를 복사했어요')}catch(e){done('복사가 안 돼요')}})()}
function nFieldsHtml(id,fs){let out='';for(let k=0;k<fs.length;k++){const f=fs[k];if(f.half){const g=fs[k+1]&&fs[k+1].half?fs[++k]:null;out+=`<div class="tpair">${nFieldHtml(id,f)}${g?nFieldHtml(id,g):''}</div>`}else out+=nFieldHtml(id,f)}return out}
// 결과: 맨 위 요약 한 줄 + 작은 표, 안내 문장('')은 아래 회색 각주로
// ── 계산기 화면 틀: 결과 문장 → 입력 → 세부 결과 → 초기화·공유 → 기준 / 접힌 설명 / 전체 목록. PC 는 왼쪽 목록 ──
function splitMain(m){const x=String(m).match(/^(.*?)\s*([−-]?\s?[\d,]+원.*)$/);return x&&x[1]?[x[1],x[2]]:['',String(m)]}
// 결과 한 문장. {n} 자리에 결과 금액이 들어가요.
const SAY={salary:'월 실수령액은 {n}이에요.',insurance:'매달 4대보험으로 {n}을 내요.',severance:'퇴직금은 {n}이에요.',resign:'퇴사하면 모두 {n}을 받아요.',
 'annual-leave':'연차수당은 {n}이에요.','weekly-rest':'주휴수당은 {n}이에요.','labor-cost':'직원 1명에 매달 {n}이 들어요.',deposit:'만기에 {n}을 받아요.',savings:'만기에 {n}을 받아요.',
 'card-fee':'통장에 {n}이 들어와요.','daily-worker-tax':'하루에 {n}을 받아요.',loan:null};
// 계산기 요약(main)을 해요체 문장으로. 마지막 $n 이 굵은 금액
const SAYRE=[[/^이달 주휴수당 (.+원)$/,'이달 주휴수당은 $1이에요.'],[/^통장에 약 (.+원)$/,'성과급은 통장에 약 $1 들어와요.'],[/^인상률 (.+%) · 월 \+(.+원)$/,'연봉이 $1 올라 한 달에 $2 더 받아요.'],[/^인상률 (.+%) · 월 −(.+원)$/,'연봉이 $1 바뀌어 한 달에 $2 덜 받아요.'],[/^하루 (.+) · 주 (.+)$/,'하루 $1, 일주일에 $2 일해요.'],[/^출산휴가 동안 합계 (.+원)$/,'출산휴가 동안 모두 $1을 받아요.'],[/^수당 합계 (.+원)$/,'수당은 모두 $1이에요.'],[/^실업급여 총 (.+원)$/,'실업급여는 모두 $1이에요.'],[/^(\d+)년 뒤 (.+원)$/,'$1년 뒤 $2이 돼요.'],
 [/^매달 (.+원)씩$/,'매달 $1씩 모으면 돼요.'],[/^최대 중개보수 (.+원)$/,'중개보수는 최대 $1이에요.'],[/^\d+년 자동차세 (.+원)$/,'1년 자동차세는 $1이에요.'],[/^보증료 (.+원)$/,'보증료는 $1이에요.'],
 [/^수수료 (.+원)$/,'중도상환수수료는 $1이에요.'],[/^만기에 (.+원)$/,'만기에 $1을 받아요.'],[/^전역할 때 적금 (.+원)$/,'전역할 때 적금으로 $1을 받아요.'],[/^복무 기간 월급 합계 (.+원)$/,'복무 기간 월급은 모두 $1이에요.'],
 [/^휴직 기간 합계 (.+원)$/,'휴직 기간에 모두 $1을 받아요.'],[/^두 사람 합계 (.+원)$/,'두 사람이 모두 $1을 받아요.'],[/^한 달 (.+원)$/,'한 달에 $1을 받아요.'],[/^(.+원) 환급 예상$/,'약 $1을 돌려받을 것 같아요.'],[/^(.+원) 추가납부 예상$/,'약 $1을 더 낼 것 같아요.'],
 [/^약 (.+원) 돌려받아요$/,'약 $1을 돌려받아요.'],[/^약 (.+원) 더 내요$/,'약 $1을 더 내야 해요.'],[/^합계 (.+원)$/,'부가세를 더하면 $1이에요.'],[/^([AB])사 조건이 월 (.+원) 더 많아요$/,'$1사가 한 달에 $2 더 많아요.'],
 [/^(\d+)명 고용이 월 (.+원) 더 나가요$/,'$1명 고용이 한 달에 $2 더 들어요.']];
function sumHtml(id,r){const m=String(r.main||''),warn=/^⚠️/.test(m),n=((m.match(/[−-]?\s?[\d,]+원/)||[])[0]||'').trim();
 if(warn)return `<span class="warn">${m}</span>`;
 if(SAY[id]&&n)return SAY[id].replace('{n}',`<b>${n}</b>`);
 const [l,v]=splitMain(m);
 if(id=='wage'&&n&&l)return `${l}으로 바꾸면 <b>${n}</b>이에요.`;
 for(const [re,t] of SAYRE){const x=m.match(re);if(x)return t.replace(/\$(\d)/g,(_,i)=>i==t.match(/\$(\d)/g).slice(-1)[0].slice(1)?`<b>${x[i]}</b>`:x[i])}
 if(id=='loan'&&n){const L={'매달':'매달 {n}씩 갚아요.','첫 달':'첫 달에 {n}을 갚아요.','매달 이자':'매달 이자로 {n}을 내요.'}[l];if(L)return L.replace('{n}',`<b>${n}</b>`)}
 return l?`${l} <b>${v}</b>`:`<b>${v}</b>`}
// 선택 칸을 바꿀 때 다른 칸을 맞춰 주는 경우(예: 시급 환산에서 '월급'을 고르면 예시 금액도 월급으로)
function fOnset(id,fid){const f=calcs.find(x=>x.id==id).fields.find(x=>x.id==fid);f.onset(CV[id]);render()}
function calcRun(id){const c=calcs.find(x=>x.id==id);try{return c.run(CV[id])}catch(e){return null}}
function nResHtml(id){const r=calcRun(id);if(!r)return '<p class="fn">숫자를 확인해 주세요.</p>';const notes=[],key=((String(r.main).match(/[\d,]{2,}원/)||[])[0]||'#'),sub=r.sub||[],last=sub.map(x=>String(x[1]).trim()).lastIndexOf(key);
 const rows=sub.map(([a,b],i)=>b===null?`<div class="ro sec">${a}</div>`:b===''?(notes.push(a),''):`<div class="ro${i==last?' hi':''}"><span>${a}</span><output>${b}</output></div>`).join('');
 return `${rows}${notes.length?`<div class="fn">${notes.map(n=>`<p>${n}</p>`).join('')}</div>`:''}`}
function resetC(id){const c=calcs.find(x=>x.id==id);CV[id]={_q:1};c.fields.forEach(f=>{CV[id][f.id]=f.type=='seg'?f.options[0].value:f.def=='today'?todayK():f.def!=null?f.def:f.type=='select'?'0':''});
 try{history.replaceState(null,'',location.pathname)}catch(e){}render()}
// 분야 → 묶음 → 계산기 목록 (사이드바·하단 목록·칩 공용)
function calcDir(){return Object.keys(GFIRST).map(g=>{const S=SUITES.find(s=>s.g==g);
 const subs=g=='lotto'?[[null,LCALC.map(c=>c.id)]]:S?(S.sub||[[null,S.ids]]):[[null,[]]];
 return{g,t:GNL[g],subs:subs.map(([n,ids])=>[n,ids.filter(k=>ALLC().some(c=>c.id==k))])}})}
const CLAB=id=>{const c=ALLC().find(x=>x.id==id);return c?c.label.replace(/ 계산기$/,''):id};
function dirHtml(id,cls){const on=TABAL[id]||id,side=cls=='cside';return `<nav class="${cls}" aria-label="모든 계산기">${calcDir().map(G=>{const ids=G.subs.flatMap(s=>s[1]),body=ids.map(k=>A('c-'+k,k==on?'on':'',CLAB(k))).join('');
 return side?`<details class="dg"${ids.includes(on)?' open':''}><summary class="dgt">${G.t}<i>${ids.length}</i></summary><div>${body}</div></details>`:`<div class="dg"><p class="dgt">${G.t}</p><div>${body}</div></div>`}).join('')}</nav>`}
function chipsHtml(id,g){const on=TABAL[id]||id,G=calcDir().find(x=>x.g==g);if(!G)return '';const ids=G.subs.flatMap(s=>s[1]);
 return `<nav class="cchips" aria-label="${G.t} 계산기"><a class="call" href="#calls">☰ 전체</a>${ids.map(k=>A('c-'+k,k==on?'on':'',TABL[k]||CLAB(k))).join('')}</nav>`}
function shareC(btn,id){const c=calcs.find(x=>x.id==id),q=new URLSearchParams;
 if(c)c.fields.forEach(f=>{const v=CV[id][f.id];if(v!=null&&v!==''&&/^[\d.:]+$|^[a-z0-9]+$|^\d{4}-\d{2}-\d{2}$/i.test(String(v).replace(/,/g,'')))q.set(f.id,String(v).replace(/,/g,''))});
 const url=location.origin+location.pathname+(q.toString()?'?'+q:''),txt=(document.getElementById('csum')||{}).textContent||'',lab=btn.textContent;
 const done=t=>{btn.textContent=t;setTimeout(()=>btn.textContent=lab,1800)};
 (async()=>{if(navigator.share){try{await navigator.share({title:document.title,text:txt,url});return}catch(e){if(e&&e.name=='AbortError')return}}
  try{await navigator.clipboard.writeText(url);done('링크를 복사했어요')}catch(e){done('주소창 링크를 복사해 주세요')}})()}
// ── 계산기별 설명 (계산하는 법 · 자주 하는 실수). 예시는 화면에서 기본값으로 실제 계산해 자동으로 만든다 ──
const HOWTO={
 salary:{how:'연봉을 12로 나눠 월 급여를 구하고, 비과세액(식대 등)을 뺀 금액에 4대보험 요율을 곱해요. 소득세는 국세청 간이세액표에서 월 급여와 부양가족 수로 찾고, 지방소득세는 소득세의 10%예요. 월 급여에서 이 금액들을 모두 빼면 실수령액이에요.',
  tips:['퇴직금이 연봉에 포함된 계약이면 연봉을 13으로 나눈 금액이 실제 월급에 가까워요.','부양가족은 본인을 포함해 기본공제 대상인 가족 수예요. 연 소득 100만원이 넘는 가족은 빼요.','실수령액은 매달 떼는 금액 기준이에요. 연말정산 결과에 따라 2월에 돌려받거나 더 낼 수 있어요.']},
 'salary-compare':{how:'두 연봉을 각각 연봉 실수령액 계산기와 같은 방식(4대보험 + 간이세액표 소득세)으로 계산하고, 월 실수령액 차이를 보여 줘요.',
  tips:['연봉 차이보다 실수령액 차이가 작게 나와요. 늘어난 금액에도 세금과 보험료가 붙기 때문이에요.','비과세 식대가 회사마다 다르면 A·B에 따로 넣어야 정확해요.','성과급·복지포인트처럼 연봉에 안 들어가는 돈은 따로 비교하세요.']},
 insurance:{how:`월 급여에 근로자 부담 요율을 곱해요(${RATES.year}년). 국민연금 ${+RATES.pension}%(기준소득월액 상·하한 적용), 건강보험 ${RATES.health}%, 장기요양은 건강보험료의 ${RATES.ltc.toFixed(2)}%, 고용보험 ${RATES.employment.toFixed(1)}%예요. 각 보험료는 10원 미만을 버려요.`,
  tips:['회사도 같은 만큼(고용보험은 더 많이) 따로 내요.','월 급여는 비과세 수당을 뺀 금액을 넣어요.','국민연금은 월 소득이 아주 높거나 낮으면 상한·하한 금액으로 계산돼요.']},
 severance:{how:'퇴직 전 3개월 동안 받은 임금 총액(상여금·연차수당은 1년 치의 3/12 포함)을 그 기간 일수로 나눠 1일 평균임금을 구해요. 퇴직금은 1일 평균임금 × 30일 × (재직일수 ÷ 365)예요.',
  tips:['1년 이상 일하고 4주 평균 주 15시간 이상 일했어야 받아요.','퇴직일은 마지막 근무일의 다음 날이에요.','퇴직금에도 퇴직소득세가 붙어요. 이 계산기는 세전 금액이에요.']},
 'annual-leave':{how:'남은 연차일수 × 하루 통상임금(통상시급 × 하루 근무시간)으로 계산해요. 하루 8시간 근무면 통상시급 × 8 × 남은 일수예요.',
  tips:['회사가 연차 사용을 정식으로 독려(사용촉진)했는데 쓰지 않은 연차는 수당이 없을 수 있어요.','5인 미만 사업장은 연차휴가 규정이 적용되지 않아요.','퇴사할 때 남은 연차는 돈으로 정산받아요.']},
 'weekly-rest':{how:'일주일에 15시간 이상 일하고 그 주 소정 근무일을 다 나왔으면 하루치 임금을 더 받아요. 주휴수당 = (주 근무시간 ÷ 40) × 8 × 시급이고, 주 40시간 이상이면 8시간분이에요. 달력으로 계산하면 일~토를 한 주로 묶고, 이달 평균 주 시간이 15시간 이상이면 평균 ÷ 5시간(최대 8시간)을 결근 없는 주마다 더해요(근로기준법 제18조 제3항, 시행령 별표2). 토요일이 그달에 있는 주를 그달에 넣어요.',
  tips:['주 15시간 미만이면 주휴수당이 없어요.','결근한 주는 주휴수당이 없을 수 있어요(지각·조퇴는 결근이 아니에요).','5인 미만 가게에서도 주휴수당은 받아요.']},
 freelance:{how:'계약 금액에 소득세 3%와 지방소득세 0.3%를 떼면 실제 받는 돈이에요. 반대로 받을 돈에서 계약 금액을 구할 때는 ÷ 0.967로 계산해요. 두 세금 모두 10원 미만을 버려요.',
  tips:['2027년 1월 1일 이후 받는 돈부터 2.2%예요. 일한 날이 아니라 받는 날이 기준이에요.','3.3%·2.2%는 미리 떼는 세금이에요. 다음 해 5월 종합소득세 신고 때 정산해서 돌려받거나 더 낼 수 있어요.','소득세가 1,000원 미만이면 떼지 않아요(소액부징수).','근로계약이 아닌 사업소득이라 4대보험·퇴직금이 따로 없어요.']},
 'tax-refund':{how:'작년 사업소득에서 업종별 경비율로 비용을 빼고, 기본공제를 뺀 뒤 종합소득세 세율로 세금을 구해요. 이미 떼인 3.3% 중 소득세 3%와 비교해 더 낸 만큼이 환급 예상액이에요.',
  tips:['경비율은 예시값이에요. 홈택스에서 내 업종코드의 단순·기준경비율을 확인하세요.','장부를 쓰거나 다른 소득이 있으면 결과가 크게 달라져요.','신고는 매년 5월 1~31일이에요.']},
 'labor-cost':{how:`직원 월급에 회사가 내는 4대보험(국민연금 ${+RATES.pension}%, 건강보험 ${RATES.health}%, 장기요양, 고용보험 사업주분, 산재보험)을 더해 한 명에게 매달 드는 비용을 계산해요.`,
  tips:['산재보험료율은 업종마다 크게 달라요. 근로복지공단에서 확인하세요.','퇴직금 적립분(월급의 약 1/12)은 따로 생각해야 해요.','두루누리 지원 대상이면 보험료 일부를 지원받을 수 있어요.']},
 'minwage-check':{how:'월 급여를 유급 근로시간(주휴시간 포함)으로 나눠 시간당 임금을 구하고, 올해 최저시급과 비교해요. 주 40시간이면 월 209시간으로 나눠요.',
  tips:['식대·교통비 등 복리후생 수당 일부는 최저임금 계산에서 빠질 수 있어요.','수습 3개월은 최저임금의 90%까지 줄 수 있지만, 1년 미만 계약이거나 단순노무직이면 안 돼요.','최저임금은 매년 1월 1일에 바뀌어요.']},
 'daily-worker-tax':{how:'하루 일당에서 15만원을 빼고 6%를 곱한 뒤 55%를 세액공제해요. 이 소득세의 10%가 지방소득세예요. 소득세가 1,000원 미만이면 떼지 않아요.',
  tips:['일당 15만원 이하면 세금이 없어요.','같은 사업주에게 3개월 이상(건설 1년 이상) 계속 일하면 일용직이 아니라 일반 근로자로 봐요.','고용보험은 일용직도 가입 대상이에요.']},
 'card-fee':{how:'결제 금액에 카드 수수료율을 곱해 수수료를 빼면 통장 입금액이에요. 연매출 규모에 따라 우대수수료율이 달라요.',
  tips:['결제 금액 안의 부가세(1/11)는 입금 후 부가세 신고 때 따로 내요.','입금은 보통 결제 후 2~3영업일 뒤예요.','연매출 30억 초과 일반가맹점은 카드사마다 수수료율이 달라요.']},
 unemployment:{how:'퇴직 전 3개월 평균임금의 60%가 하루 구직급여예요. 하루 상한 68,100원(2026년)과 하한(최저임금의 80% × 하루 소정근로시간) 사이로 맞추고, 나이와 고용보험 가입 기간에 따라 120~270일 동안 받아요.',
  tips:['회사 사정(권고사직·계약만료 등)으로 그만둔 경우에 받아요. 자발적 퇴사는 원칙적으로 안 돼요.','퇴사 다음 날부터 12개월 안에 다 받아야 해서 빨리 신청하는 게 좋아요.','퇴직 전 18개월 중 고용보험 가입일이 180일 이상이어야 해요.']},
 overtime:{how:'통상시급에 연장·야간·휴일 시간과 가산율을 곱해요. 연장 50%, 야간(밤 10시~아침 6시) 50%, 휴일 8시간까지 50%·넘는 부분 100%를 더 받아요. 겹치면 가산이 함께 붙어요.',
  tips:['5인 미만 사업장은 가산수당 규정이 적용되지 않아요.','연장은 하루 8시간·주 40시간을 넘긴 시간이에요.','포괄임금 계약이라도 실제 일한 시간이 더 많으면 차액을 받을 수 있어요.']},
 resign:{how:'퇴직금, 남은 연차수당, 실업급여를 각각 계산해 더해요. 퇴직금은 평균임금 × 30일 × 근속비율, 연차수당은 남은 일수 × 하루 임금, 실업급여는 평균임금의 60% × 받는 일수예요.',
  tips:['실업급여는 회사 사정으로 그만둔 경우에만 받아요.','퇴직금은 퇴사 후 14일 안에 받는 게 원칙이에요.','퇴사한 해 연말정산을 못 했다면 다음 해 5월에 직접 신고해요.']},
 wage:{how:'시급으로 월급을 구할 때는 (주 근무시간 + 주휴시간) × 365 ÷ 7 ÷ 12로 월 유급시간을 구해 시급을 곱해요. 주 40시간이면 월 209시간이에요.',
  tips:['주 15시간 미만이면 주휴시간이 없어서 월 시간이 줄어요.','209시간은 주휴시간 8시간을 포함한 숫자예요.','세전 금액이에요. 4대보험·소득세를 떼면 실수령액은 더 적어요.']},
 parttime:{how:'요일별 근무시간에서 휴게시간을 빼고 일주일 근무시간을 구한 뒤, 시급을 곱하고 주휴수당을 더해요. 한 달은 평균 4.345주로 계산해요.',
  tips:['휴게시간은 임금에 들어가지 않아요(4시간에 30분, 8시간에 1시간 이상).','5인 이상 가게에서 하루 8시간을 넘기면 연장수당이 붙어요.','3.3%를 떼는 알바는 근로자인데 사업소득으로 처리된 경우가 있어요. 근로계약서를 확인하세요.']},
 compound:{how:'매달 잔액에 월 이자(연 이자율 ÷ 12)를 붙이고 그 이자에도 다시 이자가 붙게 계산해요. 연복리는 1년에 한 번 이자를 붙여요. 만기에 이자소득세 15.4%를 떼요.',
  tips:['기간이 길수록 단리와의 차이가 커져요.','투자 수익률은 해마다 달라서 실제 결과는 계산과 달라요.','ISA·비과세 상품은 세금이 줄거나 없어요.']},
 percent:{how:'A의 B%는 A × B ÷ 100, A가 B의 몇 %인지는 A ÷ B × 100, 변화율은 (나중 − 처음) ÷ 처음 × 100으로 계산해요.',
  tips:['%와 %p는 달라요. 3%→4%는 1%p, 변화율로는 약 33%예요.','20% 내린 뒤 20% 올리면 원래 값보다 작아요.','소수점은 둘째 자리에서 반올림해 보여 줘요.']},
 vat:{how:'공급가액에 10%를 곱하면 부가세, 둘을 더하면 합계예요. 합계만 알면 ÷ 1.1로 공급가액을 구하고, 나머지가 부가세예요.',
  tips:['간이과세자는 업종별 부가가치율을 곱해 실제 세금이 더 적어요.','1원 단위 처리는 발행처마다 달라 1원 차이가 날 수 있어요.','면세 품목(농산물 등)은 부가세가 없어요.']},
 pyeong:{how:'1평은 400/121㎡(약 3.3058㎡)예요. ㎡를 3.3058로 나누면 평, 평에 3.3058을 곱하면 ㎡예요.',
  tips:['아파트 "34평"은 보통 공급면적 기준이라 전용면적(84㎡ ≈ 25.4평)과 달라요.','계약서·등기에는 ㎡로 적어요.','발코니 확장 면적은 전용면적에 들어가지 않아요.']},
 age:{how:'기준일 연도에서 태어난 해를 빼고, 올해 생일이 아직 안 지났으면 1을 더 빼요.',
  tips:['2023년 6월 28일부터 법과 행정에서는 따로 정하지 않으면 만 나이를 써요.','청소년보호법·병역법처럼 연 나이를 쓰는 법도 있어요.','2월 29일생은 평년에는 2월 28일이 지나면 생일이 지난 것으로 봐요.']},
 brokerage:{how:'거래금액에 구간별 상한요율을 곱하고, 한도액이 있으면 그 안으로 맞춰요. 월세는 보증금 + 월세 × 100(5천만원 미만이면 × 70)을 거래금액으로 봐요.',
  tips:['상한요율은 최대치예요. 그 안에서 중개사와 협의해요.','계약 전에 중개보수를 미리 정해 두면 다툼이 줄어요.','중개사무소가 일반과세자면 부가세 10%를 따로 받을 수 있어요.']},
 'car-tax':{how:'배기량에 cc당 세액(1,000cc 이하 80원, 1,600cc 이하 140원, 초과 200원)을 곱하고, 3년차부터 해마다 5%씩(최대 50%) 깎아요. 여기에 지방교육세 30%를 더해요.',
  tips:['1월에 연납하면 할인받아요. 3·6·9월에도 신청할 수 있지만 할인이 줄어요.','하이브리드도 배기량으로 계산해요.','영업용 차량은 세율이 달라요.']},
 deposit:{how:'단리는 원금 × 연 이자율 × 개월 ÷ 12, 월복리는 원금 × ((1 + 연 이자율 ÷ 12)^개월 − 1)로 이자를 구해요. 이자에서 15.4%를 떼면 세후 이자예요.',
  tips:['중도해지하면 약정 금리보다 훨씬 낮은 금리가 적용돼요.','예금자보호는 금융회사별 1인당 1억원까지예요(2025년 9월부터).','만기 후 찾지 않은 기간은 낮은 금리가 붙어요.']},
 savings:{how:'매달 넣은 돈마다 남은 개월 수만큼 이자가 붙어요. 단리 기준 이자 = 월 납입액 × 연 이자율 ÷ 12 × (개월 × (개월 + 1) ÷ 2)예요. 이자에서 15.4%를 떼요.',
  tips:['1년 적금 4%면 실제 이자는 넣은 돈의 약 2.17%예요.','납입을 빠뜨리면 이자가 줄거나 만기가 늦어져요.','같은 금리면 목돈은 예금이 이자가 더 많아요.']},
 goal:{how:'지금 모아 둔 돈은 예금처럼, 매달 모으는 돈은 적금처럼 이자를 붙이고 세금 15.4%를 뺀 금액이 목표에 닿는 가장 작은 월 금액을 찾아요.',
  tips:['금리가 바뀌면 결과도 달라져요. 몇 달마다 다시 계산해 보세요.','적금은 보통 한도와 기간이 있어서 여러 상품으로 나눠야 할 수 있어요.','비과세 상품을 쓰면 매달 금액이 조금 줄어요.']},
 loan:{how:'원리금균등은 매달 같은 금액(원금 × 월이율 ÷ (1 − (1 + 월이율)^−개월))을 갚고, 원금균등은 원금을 개월로 나눈 금액에 남은 원금의 이자를 더해 갚아요. 만기일시는 매달 이자만 내고 마지막에 원금을 갚아요.',
  tips:['총 이자는 원금균등이 가장 적고 만기일시가 가장 많아요.','은행은 일 단위로 이자를 계산해서 몇 원~몇백 원 다를 수 있어요.','변동금리는 금리가 바뀌면 상환액도 바뀌어요.']},
 'prepay-fee':{how:'갚는 금액 × 수수료율 × (남은 기간 ÷ 기준 기간)으로 계산해요. 기준 기간은 보통 면제기간(3년)이에요.',
  tips:['대출 후 3년이 지나면 보통 수수료가 없어요.','해마다 일부(예: 10%)는 수수료 없이 갚게 해 주는 상품도 있어요.','금리가 많이 내렸다면 수수료를 내고 갈아타는 게 나을 수 있어요.']},
 'split-14h':{how:'한 명을 주 N시간 쓸 때와 주 15시간 미만으로 나눠 쓸 때의 임금, 주휴수당, 4대보험, 퇴직금을 각각 더해 비교해요.',
  tips:['주 15시간 미만이면 주휴수당·퇴직금·연차가 없지만 사람 수가 늘어 관리 부담이 커져요.','근로시간을 나누려고 계약을 쪼개는 게 실제 근무와 다르면 문제가 될 수 있어요.','월 60시간 이상이면 4대보험 가입 대상이에요.']},
 'lotto-tax':{how:'당첨금이 200만원 이하면 세금이 없어요. 넘으면 1,000원(구입비)을 빼고 3억원까지 20%, 넘는 부분 30%의 소득세를 매기고, 그 10%를 지방소득세로 더해요.',
  tips:['합치면 3억까지 22%, 넘는 부분 33%예요.','당첨금은 지급 개시일부터 1년 안에 받아야 해요.','1등은 농협은행 본점에서 받아요.']},
 'pension-tax':{how:'연금복권은 매달 받는 금액에서 22%(소득세 20% + 지방소득세 2%)를 떼요. 1등은 월 700만원을 20년, 2등은 월 100만원을 10년 받아요.',
  tips:['1등 매달 실수령액은 546만원이에요.','같은 번호를 1~5조 모두 사서 1등이 되면 나머지 4장은 2등이에요.','당첨금 수령은 동행복권 안내를 따르세요.']}
};
CALC_FAQ['salary-compare']=[{q:'연봉이 300만원 오르면 월 실수령액은 얼마나 늘어요?',a:'세금과 보험료가 함께 늘어서 월 25만원보다 적게 늘어요. 위에 두 연봉을 넣으면 정확한 차이가 나와요.'},{q:'이직할 때 무엇을 더 봐야 하나요?',a:'퇴직금 포함 여부, 성과급, 식대 비과세, 복지포인트처럼 연봉 숫자에 안 보이는 조건을 함께 비교하세요.'}];
// ── 전세보증보험(HUG 전세보증금반환보증) 보증료: 주택도시보증공사 상품개요 보증료율표 (2026-11-19 확인) ──
// [보증금 상한, 아파트[70%이하,80%이하,초과], 그 외[...]] (연 %)
const HUGR=[[1e8,[.097,.117,.137],[.111,.142,.172]],[2e8,[.102,.124,.146],[.117,.151,.184]],[5e8,[.107,.131,.154],[.124,.161,.197]],[Infinity,[.113,.138,.164],[.132,.172,.211]]];
calcs.push({id:'jeonse-guarantee',label:'전세보증보험 보증료',title:'전세보증보험 보증료 계산기',group:'money',
 disclaimerExtra:'주택도시보증공사(HUG) 전세보증금반환보증 기준이에요. 실제 가입 가능 여부와 주택가격은 HUG 심사로 정해져요. HF·SGI서울보증은 요율이 달라요.',
 fields:[{id:'dep',label:'전세보증금',unit:'만원',placeholder:'예: 30000'},{id:'apt',type:'seg',label:'주택 유형',options:[{value:'apt',label:'아파트'},{value:'etc',label:'그 외 (빌라·오피스텔 등)'}]},
  {id:'price',label:'주택가격 (시세)',unit:'만원',placeholder:'예: 50000',hint:'아파트는 KB시세 등, 빌라는 공시가격의 140% 등으로 HUG가 정해요.'},{id:'prior',label:'집에 잡힌 대출 (선순위)',unit:'만원',placeholder:'예: 0',hint:'등기부등본 을구의 근저당 금액이에요. 없으면 0이에요.'},
  {id:'yrs',label:'계약 기간',unit:'년',placeholder:'예: 2'},
  {id:'dc',type:'select',label:'할인',options:[{value:'0',label:'해당 없음'},{value:'60',label:'60% (연소득 5천만원 이하·한부모·1인 고령)'},{value:'40',label:'40% (신혼부부·다자녀·고령자 등)'},{value:'3',label:'3% (전자계약)'}]}],
 run(v){const D=(+v.dep||0)*1e4,P=(+v.price||0)*1e4,B=(+v.prior||0)*1e4,Y=+v.yrs||2,dc=+v.dc||0;if(!D)return{main:'전세보증금을 넣어 주세요',sub:[]};if(!P)return{main:'주택가격을 넣어 주세요',sub:[]};
  const lim=P*0.9,ratio=(B+D)/lim*100,row=HUGR.find(r=>D<=r[0]),rr=row[v.apt=='etc'?2:1],rate=ratio<=70?rr[0]:ratio<=80?rr[1]:rr[2];
  const base=D*rate/100*Y*365/365,sur=B>lim*0.5?base*0.1:0,fee=Math.floor((base+sur)*(100-dc)/100);
  const over=B+D>lim;
  return{main:over?'⚠️ 보증 한도를 넘어 가입이 어려울 수 있어요':`보증료 ${won(fee)}`,sub:[['부채비율',`${nf(ratio,1)}%`],['적용 보증료율',`연 ${rate}%`],['기본 보증료',won(base)],...(sur?[['할증 10% (선순위가 많아요)','+ '+won(sur)]]:[]),...(dc?[[`할인 ${dc}%`,'− '+won((base+sur)*dc/100)]]:[]),['보증료 (계약 기간 전체)',won(fee)],['1년으로 치면',won(fee/Y)],
   ['보증 한도',won(Math.max(lim-B,0))],[`보증금 한도: 수도권 7억원, 그 외 5억원 이하만 가입할 수 있어요. 보증료는 연말정산 세액공제 대상이에요(보증금 3억원 이내).`,'']]}}});
CALC_FAQ['jeonse-guarantee']=[{q:'보증료는 어떻게 계산해요?',a:'보증금 × 보증료율 × 계약일수 ÷ 365예요. 보증료율은 보증금 구간, 주택 유형, 부채비율에 따라 연 0.097%~0.211%예요.'},{q:'언제까지 가입해야 해요?',a:'전세계약 기간의 절반이 지나기 전까지 신청해야 해요. 이사 전에 안심전세 앱에서 사전한도심사를 받을 수도 있어요.'},{q:'할인은 중복되나요?',a:'사회배려계층 할인(60%·40%)은 하나만 적용돼요. 자세한 조건은 HUG 안내를 확인하세요.'}];
LEGAL_BASIS['jeonse-guarantee']='주택도시보증공사 전세보증금반환보증 상품개요의 보증료율표와 계산식(보증금액 × 보증료율 × 전월세계약기간 ÷ 365), 할인·할증 기준을 따랐어요. 부채비율 = (선순위 채권 + 전세보증금) ÷ (주택가격 × 90%).';
CALC_SRC['jeonse-guarantee']=()=>'주택도시보증공사(HUG) 전세보증금반환보증 보증료율표 · 2026년 11월 확인';
// ── 청년미래적금: 금융위원회 2026.6.22 보도자료 (월 최대 50만원, 3년, 정부 기여금 6%·12%, 이자 비과세) ──
// ── 근로·자녀장려금 (2026년 소득 → 2027년 5월 정기 신청) ──
// 근거: 조세특례제한법 제100조의3(신청자격: 총소득 단독 2,200만·홑벌이 3,200만·맞벌이 4,400만 미만, 재산 2억4천만 미만)·제100조의5(산정),
//   시행령 별표11 근로장려금 산정표(개정 2025.2.28)·별표11의2 자녀장려금 산정표(개정 2024.2.29): 재산 1억7천만 이상이면 50%.
//   산정식(만원): 단독 400 미만 ×165/400 · 400~900 165 · 900~2,200 165−(x−900)×165/1,300
//                홑벌이 700 미만 ×285/700 · 700~1,400 285 · 1,400~3,200 285−(x−1,400)×285/1,800
//                맞벌이 800 미만 ×330/800 · 800~1,700 330 · 1,700~4,400 330−(x−1,700)×330/2,700
//                자녀(1인당) 홑벌이 2,100 미만 100 · 이후 100−(x−2,100)×50/4,900 / 맞벌이 2,500 미만 100 · 이후 100−(x−2,500)×50/4,500 (7,000 미만)
//   산정표 값(예: 단독 1,700만 → 635,000원, 맞벌이 2,000만 → 2,934,000원)과 맞도록 1,000원 단위 올림.
//   2027년 소득(2028년 신청)부터는 단독 2,600만·180만, 홑벌이 3,700만·310만, 맞벌이 5,200만·360만으로 오름(2026 세법개정, 2027년 9월 반기 신청분부터) → 여기 반영 안 함
const EITC={s:{lim:2200,max:165,a:400,b:900},h:{lim:3200,max:285,a:700,b:1400},w:{lim:4400,max:330,a:800,b:1700}};
const up1k=x=>Math.ceil(Math.round(x)/1000)*1000;
function eitcAmt(t,x){const E=EITC[t];if(!E||x<=0||x>=E.lim)return 0;const m=x<E.a?E.max*x/E.a:x<=E.b?E.max:E.max-(x-E.b)*E.max/(E.lim-E.b);return up1k(Math.max(m,0)*1e4)}
function ctcAmt(t,x){if(t=='s'||x<=0||x>=7000)return 0;const s=t=='h'?2100:2500,m=x<s?100:100-(x-s)*50/(7000-s);return up1k(m*1e4)}
calcs.push({id:'eitc',label:'근로·자녀장려금',title:'근로장려금·자녀장려금 계산기',group:'employee',
 disclaimerExtra:'2026년에 번 돈으로 2027년 5월에 신청하는 정기분 기준이에요. 국세청 산정표는 구간별로 정해져 있어 몇 천 원 차이 날 수 있고, 실제 지급액은 국세청 심사로 정해져요.',
 fields:[{id:'hh',type:'seg',label:'가구',options:[{value:'s',label:'혼자 (단독)'},{value:'h',label:'홑벌이'},{value:'w',label:'맞벌이'}]},
  {id:'inc',label:'부부 합산 총소득',unit:'만원',placeholder:'예: 1500',hint:'2026년 1년 동안 번 돈이에요. 월급은 세전 총급여, 3.3%·2.2% 떼는 사업소득은 업종별 조정률을 곱한 금액이라 홈택스 조회가 가장 정확해요.'},
  {id:'kids',label:'18세 미만 자녀',unit:'명',placeholder:'예: 0',hint:'자녀장려금은 홑벌이·맞벌이 가구만 받아요. 단독 가구는 근로장려금만 계산돼요.'},
  {id:'prop',type:'seg',label:'재산 (가구원 합계)',options:[{value:'0',label:'1억 7천 미만'},{value:'1',label:'1억 7천~2억 4천'},{value:'2',label:'2억 4천 이상'}]}],
 run(v){const t=v.hh||'s',x=+v.inc||0,k=Math.max(0,Math.floor(+v.kids||0)),pr=v.prop||'0',E=EITC[t],L={s:'단독',h:'홑벌이',w:'맞벌이'}[t];
  if(pr=='2')return{main:'재산이 2억 4천만 원 이상이면 받을 수 없어요',sub:[['가구원 재산 합계가 2억 4천만 원 미만이어야 신청할 수 있어요(2026년 6월 1일 기준).','']],related:[]};
  const half=pr=='1'?0.5:1,ei=Math.round(eitcAmt(t,x)*half),ci=Math.round(ctcAmt(t,x)*k*half),tot=ei+ci;
  const rows=[['근로장려금',null],[`${L} 가구 최대`,won(E.max*1e4)],[`총소득 기준 (${L})`,(E.lim).toLocaleString()+'만 원 미만'],['내 근로장려금',x>=E.lim?'기준 넘음 (0원)':won(ei)]];
  if(t!='s')rows.push(['자녀장려금',null],['자녀 1명당 최대','1,000,000원'],['총소득 기준','7,000만 원 미만'],[`내 자녀장려금 (${k}명)`,k?(x>=7000?'기준 넘음 (0원)':won(ci)):'자녀 없음']);
  if(half<1)rows.push(['재산이 1억 7천만 원 이상이라 산정액의 50%로 계산했어요.','']);
  rows.push(['9월에 반기분으로 미리 받았다면 그만큼 빼고 받아요. 5월을 놓쳐 11월 말까지 기한 후 신청하면 95%만 받아요.',''],['2027년 소득(2028년 신청)부터는 기준이 오르고 최대 금액도 늘어요(단독 180만·홑벌이 310만·맞벌이 360만 원).','']);
  return{main:tot?`장려금 합계 약 ${won(tot)}`:'⚠️ 이 조건으로는 받을 장려금이 없어요',sub:rows,related:[]}}});
CALC_FAQ['eitc']=[{q:'언제 신청해요?',a:'2026년에 번 돈은 2027년 5월 정기 신청 기간에 홈택스·손택스나 ARS로 신청해요. 대상자에게는 국세청이 안내문을 보내요. 5월을 놓치면 11월 말까지 기한 후 신청이 되지만 95%만 받아요.'},
 {q:'홑벌이와 맞벌이는 어떻게 나눠요?',a:'배우자의 총급여액 등이 300만 원 이상이면 맞벌이, 300만 원 미만이거나 배우자 없이 18세 미만 자녀나 70세 이상 부모(연소득 100만 원 이하)를 부양하면 홑벌이예요. 아무도 없으면 단독 가구예요.'},
 {q:'재산은 어떻게 봐요?',a:'2026년 6월 1일 기준 가구원 모두의 집·땅·건물·전세보증금·자동차·예금 등을 더해요(빚은 빼지 않아요). 2억 4천만 원 이상이면 받을 수 없고, 1억 7천만 원 이상이면 절반만 받아요.'},
 {q:'자녀장려금은 단독 가구도 받나요?',a:'아니요. 18세 미만 자녀가 있는 홑벌이·맞벌이 가구가 총소득 7,000만 원 미만일 때 자녀 1명당 최대 100만 원을 받아요.'},
 {q:'월급이 많은 직장인도 받나요?',a:'근로장려금은 상용근로자 중 월평균 근로소득이 500만 원 이상인 달이 있으면 받을 수 없어요. 또 총소득이 가구별 기준을 넘으면 받을 수 없어요.'}];
LEGAL_BASIS['eitc']='「조세특례제한법」 제100조의3(근로장려금 신청자격)·제100조의5(근로장려금 산정)·제100조의28·29(자녀장려금), 같은 법 시행령 별표11 근로장려금 산정표(개정 2025.2.28)·별표11의2 자녀장려금 산정표(개정 2024.2.29), 반기 근로장려금 신청서(시행규칙 별지 제64호의16, 개정 2026.1.2)를 따랐어요.';
CALC_SRC['eitc']=()=>'조세특례제한법 제100조의3·5·28·29 · 시행령 별표11·11의2 · 2026년 소득(2027년 신청) 기준';
HOWTO['eitc']={how:'가구 유형(단독·홑벌이·맞벌이)에 따라 총소득이 적을 때는 소득에 비례해 늘고, 중간 구간에서는 최대 금액을 받고, 그 위로는 소득이 늘수록 줄어요. 자녀장려금은 자녀 1명당 최대 100만 원에서 소득에 따라 50만 원까지 줄어요. 재산이 1억 7천만 원 이상이면 절반만 받아요.',
 tips:['총소득은 세전 금액이에요. 월급 실수령액이 아니라 원천징수영수증의 총급여를 넣어요.','부부 소득을 더한 금액으로 따져요.','국세청 안내문을 못 받아도 조건이 맞으면 직접 신청할 수 있어요.']};
// ── 성과급·상여금 세금: 소득세법 제136조 제1항(지급대상기간으로 나눠 간이세액표 × 개월 수 − 이미 뗀 세액), 시행령 제195조. 1년 세금은 제137조 연말정산으로 확정(yeCalc) ──
calcs.push({id:'bonus-tax',label:'성과급 세금',title:'성과급·상여금 세금 계산기',group:'employee',more:[['c-salary','연봉 실수령액 계산기'],['c-yearend','연말정산 환급 계산기']],
 disclaimerExtra:'그해 처음 받는 상여이고, 그 기간 월급이 매달 같다고 보고 계산했어요. 이익잉여금 처분에 따른 상여(주주총회 결의)는 계산 방법이 달라요(소득세법 제136조 제2항). 실제 금액은 회사 급여명세서를 따르세요.',
 fields:[{id:'mode',type:'seg',label:'어떤 상여인가요',options:[{value:'none',label:'기간 없음 (명절·특별)'},{value:'set',label:'기간 있음 (분기·연간)'}]},
  {id:'bonus',label:'성과급 (세전)',unit:'만원',placeholder:'예: 500',adj:[-100,100],quick:[100,300,500,1000]},
  {id:'monthly',label:'평소 월급 (세전)',unit:'만원',placeholder:'예: 350',hint:'상여를 뺀 한 달 급여예요. 비과세 식대는 아래에서 따로 빼요.'},
  {id:'pm',when:'none',type:'select',label:'받는 달',def:'12',options:[1,2,3,4,5,6,7,8,9,10,11,12].map(m=>({value:String(m),label:m+'월'})),hint:'기간이 정해지지 않은 상여는 1월부터 받는 달까지를 지급대상기간으로 봐요(소득세법 제136조 제1항 제2호).'},
  {id:'n',when:'set',type:'select',label:'몇 달치 상여인가요',def:'12',options:[{value:'1',label:'1개월'},{value:'3',label:'3개월 (분기)'},{value:'6',label:'6개월 (반기)'},{value:'12',label:'12개월 (1년)'}],hint:'받는 달이 지급대상기간의 마지막 달이 아니면 기간 없는 상여로 봐요(시행령 제195조).'},
  {id:'nonTaxable',label:'비과세액 (월)',unit:'만원',placeholder:'예: 20'},
  {id:'dependents',label:'부양가족 (본인 포함)',unit:'명',placeholder:'예: 1'},
  {id:'kids',label:'8~20세 자녀',unit:'명',placeholder:'예: 0'}],
 run(v){const b=(+v.bonus||0)*1e4,mg=(+v.monthly||0)*1e4,nt=(+v.nonTaxable||0)*1e4,fam=+v.dependents||1,kids=+v.kids||0;if(!b)return{main:'성과급을 넣어 주세요',sub:[]};
  const n=v.mode=='set'?(+v.n||12):(+v.pm||12),m=Math.max(mg-nt,0);
  const it=Math.max(0,ntsTax(m+b/n,fam,kids)*n-ntsTax(m,fam,kids)*n),lt=Math.floor(it*0.1/10)*10,em=Math.floor(b*RATES.employment/100/10)*10,net=b-it-lt-em;
  const yr=x=>{const r=yeCalc({g:String(x/1e4),fam:String(fam),ch:String(kids),ch9:String(kids)});return r?r.use.dec:0},G=m*12,dy=Math.max(0,yr(G+b)-yr(G)),dyl=Math.floor(dy*0.1/10)*10;
  const hl=Math.floor(b*RATES.health/100),ltc=Math.floor(hl*RATES.ltc/100),pc=x=>(Math.round(x/b*1000)/10).toFixed(1)+'%';
  const rows=[['받는 달에 떼는 돈',null],['지급대상기간',`${n}개월로 나눠 계산`],['소득세',won(it)],['지방소득세',won(lt)],[`고용보험 (${RATES.employment.toFixed(1)}%)`,won(em)],['떼는 돈 합계',`${won(it+lt+em)} (${pc(it+lt+em)})`],['통장에 들어오는 돈',won(net)],
   ['1년 전체로 보면 (연말정산)',null],['늘어나는 1년 세금',won(dy+dyl)],
   [Math.abs(dy+dyl-it-lt)<10000?'받을 때 뗀 세금이 1년 세금과 거의 같아서, 연말정산 때 큰 차이가 없어요.':dy+dyl<it+lt?`받을 때 ${won(it+lt-dy-dyl)} 더 뗀 셈이라, 연말정산 때 그만큼 돌려받을 수 있어요.`:`받을 때 덜 뗀 셈이라, 연말정산 때 ${won(dy+dyl-it-lt)} 정도 더 낼 수 있어요.`,''],
   ['나중에 더 내는 보험료',null],['건강보험 (내년 4월 정산)',`약 ${won(hl+ltc)}`],
   ['건강보험은 상여 받는 달이 아니라 다음 해 4월 정산 때 1년 보수에 맞춰 더 내요. 국민연금은 받는 달에 떼지 않고, 다음 해 7월부터 기준소득월액에 반영돼요(상한 있음).',''],
   ['연말정산 세금은 표준세액공제만 넣은 어림값이에요. 카드·보험·의료비 공제가 있으면 달라져요.','']];
  if(v.mode!='set'&&n<=2)rows.splice(2,0,[`${n}월에 받아서 나눌 개월 수가 적어, 받는 달 세금이 많아 보일 수 있어요.`,'']);
  return{main:`통장에 약 ${won(net)}`,sub:rows,related:[]}}});
CALC_FAQ['bonus-tax']=[{q:'성과급 세금은 왜 이렇게 많이 떼요?',a:'상여는 그달 월급에 그냥 더하지 않고, 지급대상기간 개월 수로 나눠 월급에 얹은 뒤 간이세액표 세액에 개월 수를 곱해 떼요(소득세법 제136조). 1월이나 2월에 받으면 나눌 개월 수가 적어 세금이 많이 나와요.'},
 {q:'많이 뗀 세금은 돌려받나요?',a:'네. 1년 세금은 연말정산(소득세법 제137조)에서 1년 소득으로 다시 계산해요. 받을 때 더 뗐으면 연말정산 때 돌려받고, 덜 뗐으면 더 내요.'},
 {q:'명절 상여도 성과급과 같이 계산해요?',a:'네. 기간이 정해지지 않은 상여는 그해 1월부터 받는 달까지를 지급대상기간으로 봐요. 그해 두 번째 상여부터는 앞 상여를 받은 다음 달부터 계산해요.'},
 {q:'4대보험도 떼요?',a:'고용보험(실업급여분, 2027년부터 1.0%)은 받는 달에 떼요. 건강보험은 다음 해 4월 정산 때 1년 보수에 맞춰 더 내고, 국민연금은 다음 해 7월부터 기준소득월액에 반영돼요.'},
 {q:'주식이나 우리사주로 받는 성과급도 같아요?',a:'이 계산기는 현금 상여 기준이에요. 주식매수선택권·우리사주·잉여금 처분 상여는 계산 방법이 달라서 회사나 세무 전문가에게 확인하세요.'}];
LEGAL_BASIS['bonus-tax']='소득세법 제136조 제1항(상여 등에 대한 징수: 지급대상기간 월평균으로 간이세액표 적용 × 개월 수 − 이미 원천징수한 세액, 기간이 없으면 1월부터 지급월까지), 같은 법 시행령 제195조(지급대상기간 계산), 제137조(연말정산), 고용보험료징수법 시행령의 근로자 실업급여 보험료율(2026년 0.9%, 2027년 1.0%)을 따랐어요.';
CALC_SRC['bonus-tax']=()=>'소득세법 제136조·시행령 제195조 · 국세청 근로소득 간이세액표(2026.3.1. 시행)';
HOWTO['bonus-tax']={how:'성과급을 지급대상기간 개월 수로 나눠 평소 월급에 더하고, 그 금액의 간이세액표 세액에 개월 수를 곱한 뒤 그 기간 월급에서 이미 뗀 세액을 빼요. 이 차이가 성과급에서 떼는 소득세예요. 1년 세금은 연말정산에서 1년 총급여로 다시 맞춰요.',
 tips:['같은 금액이라도 12월보다 1·2월에 받으면 받는 달에 더 많이 떼요. 1년 세금은 같아요.','연말정산 때 돌려받을 돈이 늘 수 있으니 미리 공제 항목을 챙겨요.','다음 해 4월 건강보험료가 오르는 건 정산 때문이에요.']};
// ── 연봉 인상률: 전·후 연봉으로 인상률, 또는 인상률로 새 연봉. 실수령은 salNet 으로 ──
calcs.push({id:'salary-raise',label:'연봉 인상률',title:'연봉 인상률 계산기',group:'employee',more:[['c-salary','연봉 실수령액 계산기'],['salary-table','연봉별 실수령액표']],
 disclaimerExtra:`실수령액은 비과세 식대와 부양가족 수를 같게 두고, ${RATES.year}년 4대보험 요율과 국세청 간이세액표로 계산했어요.`,
 fields:[{id:'mode',type:'seg',label:'무엇을 알고 싶나요',options:[{value:'r',label:'몇 % 올랐나'},{value:'p',label:'올리면 얼마'}]},
  {id:'before',label:'지금 연봉 (세전)',unit:'만원',placeholder:'예: 4000',adj:[-100,100]},
  {id:'after',when:'r',label:'바뀐 연봉 (세전)',unit:'만원',placeholder:'예: 4300',adj:[-100,100]},
  {id:'rate',when:'p',label:'인상률',unit:'%',placeholder:'예: 5',quick:[3,5,7,10]},
  {id:'nonTaxable',label:'비과세액 (월)',unit:'만원',placeholder:'예: 20',hint:'식대 등 세금을 떼지 않는 수당이에요. 식대는 월 20만원까지 비과세예요.'},
  {id:'dependents',label:'부양가족 (본인 포함)',unit:'명',placeholder:'예: 1'}],
 run(v){const b=(+v.before||0)*1e4,byR=v.mode!='p',a=byR?(+v.after||0)*1e4:Math.round(b*(1+(+v.rate||0)/100)/1e4)*1e4,nt=(+v.nonTaxable||0)*1e4,fam=+v.dependents||1;
  if(!b||!a)return{main:'연봉을 넣어 주세요',sub:[]};
  const r=(a-b)/b*100,A0=salNet(b,nt,fam,0,'sep',100),A1=salNet(a,nt,fam,0,'sep',100),dn=Math.round(A1.net-A0.net),rn=A0.net?(A1.net-A0.net)/A0.net*100:0;
  const f1=x=>(Math.round(x*10)/10).toFixed(1)+'%',sg=x=>(x>=0?'+':'−')+Math.abs(x).toLocaleString()+'원',man=x=>(x/1e4).toLocaleString()+'만 원';
  const rows=[['연봉',null],['지금 연봉',man(b)],[byR?'바뀐 연봉':`새 연봉 (${f1(+v.rate||0)} 인상)`,man(a)],['인상률',f1(r)],['1년 인상액',sg(a-b)],['월 세전 차이',sg(Math.round((a-b)/12))],
   ['월 실수령액',null],['지금 실수령',won(A0.net)],['바뀐 뒤 실수령',won(A1.net)],['한 달 차이',sg(dn)],['1년 차이',sg(dn*12)],['실수령 기준 인상률',f1(rn)]];
  if(r>0&&rn<r)rows.push([`세금과 보험료도 함께 늘어서, 실제로 손에 쥐는 돈은 ${f1(rn)} 늘어요.`,'']);
  if(!byR)rows.push(['새 연봉은 만 원 단위에서 반올림했어요.','']);
  return{main:`인상률 ${f1(r)} · 월 ${dn>=0?'+':'−'}${won(Math.abs(dn))}`,sub:rows,related:[]}}});
CALC_FAQ['salary-raise']=[{q:'인상률은 어떻게 계산해요?',a:'(바뀐 연봉 − 지금 연봉) ÷ 지금 연봉 × 100이에요. 4,000만 원에서 4,300만 원이 되면 300 ÷ 4,000 × 100 = 7.5%예요.'},
 {q:'연봉이 7.5% 오르면 실수령도 7.5% 늘어요?',a:'아니요. 소득세는 많이 벌수록 높은 세율이 붙고 4대보험료도 같이 늘어서, 실수령액은 인상률보다 조금 덜 늘어요. 위 결과의 "실수령 기준 인상률"을 보세요.'},
 {q:'성과급이나 퇴직금 포함 여부도 비교해야 하나요?',a:'네. 연봉 숫자가 같아도 퇴직금 포함 연봉이면 월급이 13분의 1만큼 줄어요. 연봉 실수령액 계산기에서 "퇴직금"을 바꿔 비교해 보세요.'}];
LEGAL_BASIS['salary-raise']='실수령액은 국민연금법·국민건강보험법·고용보험법의 그해 근로자 부담 요율과 소득세법 시행령 별표2 근로소득 간이세액표(2026.3.1. 시행)로 계산해요. 인상률은 단순 비율 계산이에요.';
CALC_SRC['salary-raise']=()=>`4대보험 ${RATES.year}년 요율 · 국세청 근로소득 간이세액표(2026.3.1. 시행)`;
HOWTO['salary-raise']={how:'인상률은 (바뀐 연봉 − 지금 연봉) ÷ 지금 연봉으로 구해요. 두 연봉을 각각 연봉 실수령액 계산기와 같은 방식(4대보험 + 간이세액표 소득세)으로 계산해 한 달에 손에 쥐는 돈이 얼마나 늘었는지도 보여 줘요.',
 tips:['연봉 협상 때는 세전 연봉 기준으로 말해요. 실수령은 인상률보다 덜 늘어요.','퇴직금 포함 연봉인지, 식대가 따로인지 같이 확인해요.','성과급·상여금이 기본 연봉에 들어가는지도 꼭 물어봐요.']};
// ── 근무시간: 출퇴근 시각 → 휴게(근로기준법 제54조)·연장(제50·53조)·야간(제56조 22~06시) ──
const hm=t=>{const m=String(t||'').match(/^(\d{1,2}):(\d{2})$/);return m?(+m[1])*60+(+m[2]):null};
function workDay(st,en,brk){const s=hm(st),e0=hm(en);if(s==null||e0==null)return null;const e=e0<=s?e0+1440:e0,span=e-s;
 const need=w=>w>=480?60:w>=240?30:0;let b;if(brk=='auto'){b=[0,30,60,90].find(x=>need(span-x)<=x);if(b==null)b=60}else b=Math.min(+brk||0,span);
 const nightRaw=[[-120,360],[1320,1800],[2760,3240]].reduce((t,[a,c])=>t+Math.max(0,Math.min(e,c)-Math.max(s,a)),0);
 return{span,brk:b,work:span-b,night:Math.min(nightRaw,span-b),short:need(span-b)>b}}
calcs.push({id:'work-hours',label:'근무시간',title:'근무시간 계산기',group:'employee',more:[['c-parttime','알바 월급 계산기 (시급으로 월급까지)'],['c-overtime','연장·야간수당 계산기']],
 disclaimerExtra:'휴게시간은 근무 중간에 쓴다고 보고, 야간(밤 10시~아침 6시) 시간에서는 빼지 않았어요. 연장근로 한도(주 52시간)와 1.5배 가산은 직원 5명 이상 사업장에 적용돼요.',
 fields:[{id:'start',type:'time',label:'출근',def:'09:00',half:1},{id:'end',type:'time',label:'퇴근',def:'18:00',half:1},
  {id:'brk',type:'select',label:'휴게시간',def:'auto',options:[{value:'auto',label:'법정 최소로 (자동)'},{value:'0',label:'없음'},{value:'30',label:'30분'},{value:'60',label:'1시간'},{value:'90',label:'1시간 30분'},{value:'120',label:'2시간'}],hint:'근로기준법 제54조: 4시간 일하면 30분, 8시간 일하면 1시간 이상 쉬어야 해요.'},
  {id:'days',label:'일주일 출근 일수',unit:'일',placeholder:'예: 5'}],
 run(v){const d=workDay(v.start,v.end,v.brk||'auto'),n=Math.min(Math.max(Math.round(+v.days||0),1),7);if(!d)return{main:'출근·퇴근 시각을 확인해 주세요',sub:[]};
  const H=m=>{const h=Math.floor(m/60),x=Math.round(m%60);return !h?`${x}분`:x?`${h}시간 ${x}분`:`${h}시간`},wk=d.work*n,otDay=Math.max(d.work-480,0)*n,ot=Math.max(otDay,wk-2400),mon=Math.round(wk*365/7/12);
  const rows=[['하루',null],['회사에 있는 시간',H(d.span)],['휴게시간',H(d.brk)+(v.brk=='auto'||!v.brk?' (법정 최소)':'')],['실제 일한 시간',H(d.work)]];
  if(d.night)rows.push(['그중 야간 (22시~6시)',H(d.night)]);
  rows.push(['일주일',null],[`일한 시간 (주 ${n}일)`,H(wk)],['연장근로',ot?H(ot):'없음']);
  if(d.night)rows.push(['야간근로 합계',H(d.night*n)]);
  rows.push(['한 달 (평균 4.345주)',null],['한 달 일한 시간',H(mon)]);
  if(d.short)rows.push([`⚠️ 휴게시간이 법정 기준보다 짧아요. ${H(d.work)} 일하면 ${d.work>=480?'1시간':'30분'} 이상 쉬어야 해요.`,'']);
  if(wk>3120)rows.push([`⚠️ 주 ${H(wk)}은 주 52시간(법정 40 + 연장 12)을 넘어요. 5명 이상 사업장은 연장근로 한도 위반이에요.`,'']);
  if(wk>=900)rows.push(['주 15시간 이상이라 주휴수당 대상이에요(그 주 출근하기로 한 날을 모두 나왔을 때).',''])
  else rows.push(['주 15시간 미만이라 주휴수당과 연차휴가가 없어요.','']);
  return{main:`하루 ${H(d.work)} · 주 ${H(wk)}`,sub:rows,related:[]}}});
CALC_FAQ['work-hours']=[{q:'휴게시간은 얼마나 줘야 해요?',a:'근로기준법 제54조에 따라 4시간 일하면 30분 이상, 8시간 일하면 1시간 이상을 근무 중간에 줘야 해요. 휴게시간은 일한 시간에 들어가지 않아요.'},
 {q:'9시 출근 6시 퇴근이면 몇 시간 일한 거예요?',a:'회사에 9시간 있지만 점심 1시간을 빼면 하루 8시간이에요. 주 5일이면 주 40시간으로 법정 근로시간에 딱 맞아요.'},
 {q:'주 52시간은 어떻게 계산해요?',a:'법정 근로시간 주 40시간에 연장근로 최대 12시간을 더한 거예요. 휴게시간은 빼고 실제 일한 시간으로 따져요. 직원 5명 이상 사업장에 적용돼요.'},
 {q:'야간근로는 몇 시부터예요?',a:'밤 10시부터 다음 날 아침 6시까지예요. 5명 이상 사업장은 이 시간에 일하면 통상임금의 50%를 더 줘야 해요.'}];
LEGAL_BASIS['work-hours']='근로기준법 제50조(1일 8시간·1주 40시간), 제53조(연장근로 1주 12시간 한도), 제54조(휴게: 4시간에 30분, 8시간에 1시간 이상), 제56조(야간근로 오후 10시~오전 6시), 제18조 제3항(주 15시간 미만 주휴·연차 제외), 제11조(상시 5명 이상 적용)를 기준으로 계산해요.';
CALC_SRC['work-hours']=()=>'근로기준법 제50·53·54·56조 기준';
HOWTO['work-hours']={how:'퇴근 시각에서 출근 시각을 빼고(밤을 넘기면 다음 날로 계산), 휴게시간을 뺀 것이 실제 일한 시간이에요. 하루 8시간 또는 일주일 40시간을 넘는 부분을 연장근로로 보고, 밤 10시~아침 6시에 걸친 시간을 야간근로로 따로 셌어요.',
 tips:['점심시간처럼 자유롭게 쉬는 시간은 일한 시간에서 빠져요.','손님을 기다리며 대기하는 시간은 쉬는 시간이 아니라 일한 시간이에요.','근무시간이 매일 다르면 알바 월급 계산기에서 요일마다 넣을 수 있어요.']};
// ── 출산휴가 급여: 근로기준법 제74조, 고용보험법 제75·76조, 시행령 제101조, 출산전후휴가 급여등 상한액 고시 ──
// 2026: 고용노동부고시 제2026-67호(2026.1.1.~12.31.) 30일 220만 원. 2027: 행정예고안(공고 제2026-614호) 30일 225만 원 → TODO 확정 고시가 나오면 숫자·문구 확인
const MAT={26:{cap:2200000,min:10320,st:'고용노동부 고시'},27:{cap:2250000,min:10700,st:'행정예고안'}};
const MAT_Y=new Date(Date.now()+9*3600e3).toISOString().slice(0,4)>='2027'?'27':'26';
calcs.push({id:'maternity-pay',label:'출산휴가 급여',title:'출산휴가 급여 계산기',group:'employee',more:[['c-parental-pay','육아휴직 급여 계산기'],['n-maternity-leave','출산전후휴가 급여 신청 방법']],
 disclaimerExtra:'주 40시간 일하는 근로자 기준이에요. 통상임금은 기본급과 매달 고정으로 받는 수당이에요. 실제 지급액은 고용센터(국번 없이 1350) 심사로 정해져요.',
 fields:[{id:'mode',type:'seg',label:'출산',options:[{value:'one',label:'한 명'},{value:'multi',label:'쌍둥이 이상'},{value:'pre',label:'미숙아'}]},
  {id:'w',label:'월 통상임금',unit:'원',placeholder:'예: 3000000',hint:'기본급과 매달 고정으로 받는 수당이에요. 성과급·초과근무수당은 빼요.'},
  {id:'size',type:'select',label:'회사 규모',def:'p',options:[{value:'p',label:'중소기업 (우선지원)'},{value:'l',label:'대규모 기업'}],hint:'제조업 500명, 광업·건설업·운수업·출판·통신업 300명, 도소매·숙박음식·금융보험업 200명, 그 밖의 업종 100명 이하면 대체로 우선지원대상기업이에요.'},
  {id:'yr',type:'select',label:'휴가 기간',def:MAT_Y,options:[{value:'26',label:'2026년'},{value:'27',label:'2027년 (상한 예고안)'}]}],
 run(v){const t=v.mode||'one',w=+v.w||0,Y=MAT[v.yr]?v.yr:MAT_Y,M=MAT[Y],big=v.size=='l';if(!w)return{main:'월 통상임금을 넣어 주세요',sub:[]};
  const D={one:90,multi:120,pre:100}[t],first=t=='multi'?75:60,last=D-first,low=M.min*209,g=Math.min(Math.max(w,low),M.cap);
  const amt=(m,d)=>Math.floor(m*d/30/10)*10;
  const fG=big?0:amt(g,first),fC=big?amt(w,first):amt(Math.max(w-g,0),first),lG=amt(g,last),gov=fG+lG,com=fC,tot=gov+com;
  const rows=[['기간',null],['출산전후휴가',`${D}일`],[`1~${first}일째`,big?'회사가 줘요':'고용보험 + 회사 차액'],[`${first+1}~${D}일째`,'고용보험이 줘요'],
   ['받는 돈',null],[`처음 ${first}일`,won(fG+fC)],[`마지막 ${last}일`,won(lG)],['합계',won(tot)],
   ['누가 주나요',null],['고용보험',won(gov)],['회사',won(com)],
   [`고용보험 30일 상한 ${won(M.cap)}`+(Y=='27'?' (2027년 행정예고안, 확정 고시 확인 필요)':' (2026년 고시)'),'']];
  if(w<low)rows.push([`통상임금이 최저임금 월 환산액(${won(low)})보다 적어서 고용보험 지급분은 최저임금 기준으로 계산했어요.`,'']);
  if(w>M.cap)rows.push([big?`마지막 ${last}일은 상한 때문에 평소 월급보다 적게 받아요.`:`통상임금이 상한보다 많아서 처음 ${first}일은 회사가 차액을 더 줘야 해요. 마지막 ${last}일은 상한까지만 받아요.`,'']);
  rows.push([`출산 뒤에 ${t=='multi'?60:45}일 이상이 남도록 써야 해요.`,''],['고용보험에서 받는 돈은 세금을 떼지 않아요(비과세). 회사가 주는 돈은 평소 월급처럼 세금과 보험료를 떼요.',''],['휴가 시작 전까지 고용보험 가입 기간(피보험 단위기간)이 180일 이상이어야 받아요.','']);
  return{main:`출산휴가 동안 합계 ${won(tot)}`,sub:rows,related:[]}}});
CALC_FAQ['maternity-pay']=[{q:'출산휴가는 며칠이에요?',a:'한 명이면 90일, 쌍둥이 이상이면 120일, 미숙아를 낳으면 100일이에요. 출산 뒤에 45일(쌍둥이 이상 60일) 이상이 남도록 써야 해요(근로기준법 제74조).'},
 {q:'중소기업과 대기업은 뭐가 달라요?',a:'우선지원대상기업(대부분 중소기업)은 휴가 기간 전체를 고용보험에서 상한까지 지원하고, 처음 60일(쌍둥이 이상 75일)은 통상임금과의 차액을 회사가 줘요. 대규모 기업은 처음 60일(75일)을 회사가 통상임금으로 주고, 마지막 30일(쌍둥이 이상 45일, 미숙아 40일)만 고용보험에서 받아요.'},
 {q:'상한액은 얼마예요?',a:'2026년 고시는 30일에 220만 원(90일 660만 원, 미숙아 100일 7,333,330원, 쌍둥이 이상 120일 880만 원)이에요. 2027년은 30일 225만 원으로 올리는 안이 행정예고됐고, 확정 고시가 나오면 바로 고칠게요.'},
 {q:'어디서 신청해요?',a:'고용보험 누리집(ei.go.kr)이나 가까운 고용센터에서 신청해요. 회사가 출산전후휴가 확인서를 내야 하고, 휴가 시작 뒤 1개월부터 휴가가 끝난 뒤 12개월 안에 신청해야 해요.'},
 {q:'세금을 떼나요?',a:'고용보험에서 받는 출산전후휴가 급여는 비과세라 세금을 떼지 않아요. 회사가 주는 기간의 급여는 일반 월급과 같이 세금과 4대보험료를 떼요.'}];
LEGAL_BASIS['maternity-pay']='근로기준법 제74조(임산부의 보호: 90일·다태아 120일, 최초 60일·75일 유급), 고용보험법 제75조(출산전후휴가 급여, 피보험 단위기간 180일)·제76조(지급 기간·상하한), 같은 법 시행령 제101조(상한 고시, 하한 최저임금), 「출산전후휴가 급여등 상한액 고시」(고용노동부고시 제2026-67호, 2026.1.1.~12.31.)를 따랐어요. 2027년 상한 225만 원은 행정예고안이라 확정 고시가 나오면 다시 확인해요.';
CALC_SRC['maternity-pay']=()=>'고용보험법 제75·76조 · 시행령 제101조 · 출산전후휴가 급여등 상한액 고시(2026년 30일 220만 원)';
HOWTO['maternity-pay']={how:'통상임금 30일분을 고용보험 상한(2026년 220만 원)과 하한(최저임금 월 환산액) 사이로 맞춘 금액을 고용보험이 줘요. 우선지원대상기업은 휴가 전체를, 대규모 기업은 마지막 30일(쌍둥이 이상 45일, 미숙아 40일)만 고용보험이 주고, 처음 60일(75일)은 회사가 통상임금이 되도록 채워 줘요.',
 tips:['통상임금에는 성과급·초과근무수당을 넣지 않아요.','휴가가 끝나고 12개월이 지나면 신청할 수 없어요.','배우자 출산휴가(20일)는 따로 신청해요.']};
// ── 국민연금 예상 수령액 (노령연금, 지금 돈 가치) ──
// 근거(국민연금공단 '연금액 산정' 안내, 2026-12-18 확인): 기본연금액 = Σ[기간별 상수 × (A+B) × Pi/P] × (1+0.05n/12)
//   상수: 1988~1998 2.4×(A+0.75B) · 1999~2007 1.8 · 2008 1.5에서 매년 0.015씩 감소(2025 1.245) · 2026년 이후 1.29(소득대체율 43%, 2025년 국민연금법 개정)
//   A = 3,193,511원(2025.12~2026.11 수급권 발생자), B = 가입기간 기준소득월액 평균(재평가). 기준소득월액 상한 659만·하한 41만(2026.7~, 국민연금심의위원회 2026.1.9)
//   지급률: 가입 10년 50% + 1년마다 5%(1개월 5/12%) → 20년 100%, 20년 넘으면 n 가산. 월 연금은 B(전 기간 재평가 평균)보다 많을 수 없음
//   받는 나이: 1969년생부터 65세. 일찍 받기 1년마다 6% 감액(5년 70%), 늦게 받기 1년마다 7.2% 가산(5년 136%)
const NPS_A=3193511;
const npsK=y=>y<=1998?2.4:y<=2007?1.8:y<=2025?Math.round((1.5-0.015*(y-2008))*1000)/1000:1.29;
const npsAge=b=>b<=1952?60:b<=1956?61:b<=1960?62:b<=1964?63:b<=1968?64:65;
calcs.push({id:'nps-pension',label:'국민연금 수령액',title:'국민연금 예상 수령액 계산기',group:'employee',
 disclaimerExtra:'지금(2026년) 돈 가치로 본 어림값이에요. 군복무·출산 크레딧, 부양가족연금, 앞으로의 소득 변화는 넣지 않았어요. 정확한 금액은 국민연금공단 「내 연금 알아보기」에서 확인하세요.',
 fields:[{id:'start',yr:1,label:'처음 가입한 해',unit:'년',placeholder:'예: 2015',hint:'직장에 처음 들어가 국민연금을 내기 시작한 해예요.'},
  {id:'yrs',label:'보험료 내는 기간 (합계)',unit:'년',placeholder:'예: 30',hint:'이미 낸 기간과 앞으로 낼 기간을 더해요. 쉬었던 기간은 빼요. 10년 이상이어야 연금을 받아요.'},
  {id:'inc',label:'월평균 소득',unit:'만원',placeholder:'예: 300',hint:'세전 월급을 지금 돈 가치로 넣어요. 659만 원(상한)보다 많으면 659만 원, 41만 원보다 적으면 41만 원으로 계산해요.'},
  {id:'birth',yr:1,label:'태어난 해',unit:'년',placeholder:'예: 1990',hint:'1969년생부터 65세에 받기 시작해요.'},
  {id:'when',type:'seg',label:'받기 시작',options:[{value:'n',label:'제때'},{value:'e',label:'5년 일찍 (70%)'},{value:'d',label:'5년 늦게 (136%)'}]}],
 run(v){const st=Math.round(+v.start||0),Y=Math.floor(+v.yrs||0),bi=Math.round(+v.birth||0),w=v.when||'n';
  if(!st||st<1988||st>2060)return{main:'처음 가입한 해를 넣어 주세요 (1988년부터)',sub:[],related:[]};
  if(!Y)return{main:'보험료 내는 기간을 넣어 주세요',sub:[],related:[]};
  if(!(+v.inc>0))return{main:'월평균 소득을 넣어 주세요',sub:[],related:[]};
  const B=Math.min(Math.max(Math.round(+v.inc*1e4),410000),6590000),A=NPS_A,M=Y*12;
  if(Y<10)return{main:'⚠️ 10년이 안 되면 연금 대신 반환일시금을 받아요',sub:[['노령연금은 가입기간이 10년 이상이어야 받아요. 60세 전에 임의가입·추후납부로 기간을 채우면 연금을 받을 수 있어요.','']],related:[]};
  let base=0,parts={};for(let i=0;i<Y;i++){const y=st+i,k=npsK(y),t=y<=1998?A+0.75*B:A+B;base+=k*t*12/M;const g=y<=1998?'1988~1998년 (70%)':y<=2007?'1999~2007년 (60%)':y<=2025?'2008~2025년 (50%→41.5%)':'2026년부터 (43%)';parts[g]=(parts[g]||0)+1}
  const rate=Y>=20?1+0.05*(M-240)/12:0.5+0.05*(M-120)/12,yearly=base*rate,mon0=Math.min(yearly/12,B),capped=yearly/12>B;
  const adj=w=='e'?0.7:w=='d'?1.36:1,mon=Math.floor(mon0*adj/10)*10,age=bi?npsAge(bi)+(w=='e'?-5:w=='d'?5:0):0;
  const rows=[['계산에 쓴 값',null],['A값 (전체 가입자 평균소득)',won(A)],['B값 (내 평균소득)',won(B)],['가입기간',`${Y}년 (${M}개월)`],
   ...Object.entries(parts).map(([g,n])=>[g,n+'년']),['가입기간 지급률',Y>20?`100% + 20년 넘은 ${Y-20}년 × 5%`:Y==20?'100%':`${Math.round((0.5+0.05*(Y-10))*100)}% (10년 50% + 1년마다 5%)`],
   ['받는 돈',null],['제때 받으면 한 달',won(Math.floor(mon0/10)*10)]];
  if(w!='n')rows.push([w=='e'?'5년 일찍 받으면 (30% 감액)':'5년 늦게 받으면 (36% 가산)',won(mon)]);
  if(age)rows.push(['받기 시작하는 나이',`${age}세 (${bi+age}년)`]);
  if(capped)rows.push(['월 연금은 내 평균소득(B)보다 많을 수 없어서 B값으로 맞췄어요.','']);
  rows.push(['2026년부터 낸 기간은 소득대체율 43%, 보험료율은 2026년 9.5%에서 해마다 0.5%p씩 올라 2033년 13%가 돼요.','']);
  return{main:`한 달 약 ${won(mon)}`,sub:rows,related:[]}}});
CALC_FAQ['nps-pension']=[{q:'A값, B값이 뭐예요?',a:'A값은 연금 받기 직전 3년 동안 전체 가입자의 평균소득(2025년 12월~2026년 11월 수급 시작자 3,193,511원)이고, B값은 내가 가입한 기간의 평균소득을 지금 가치로 바꾼 금액이에요. A값이 들어가서 소득이 적은 사람은 낸 것보다 더 받는 구조예요.'},
 {q:'2026년부터 무엇이 바뀌었나요?',a:'2025년 국민연금법 개정으로 2026년 1월 1일 이후 가입기간은 소득대체율 43%(상수 1.29)가 적용되고, 보험료율은 2026년 9.5%에서 해마다 0.5%p씩 올라 2033년 13%가 돼요. 2025년까지 가입한 기간은 그때 상수를 그대로 써요.'},
 {q:'10년을 못 채우면요?',a:'노령연금은 가입기간이 10년 이상이어야 받아요. 10년이 안 되면 낸 보험료에 이자를 더해 반환일시금으로 받아요.'},
 {q:'일찍 받거나 늦게 받으면요?',a:'최대 5년 일찍 받을 수 있는데 1년마다 6%씩 줄어 5년이면 70%를 받아요. 최대 5년 늦게 받으면 1년마다 7.2%씩 늘어 5년이면 136%를 받아요.'},
 {q:'실제 금액과 왜 달라요?',a:'실제 B값은 해마다 소득을 재평가율로 바꿔 평균내고, 군복무·출산 크레딧과 부양가족연금도 더해져요. 이 계산기는 지금 돈 가치로 본 어림값이라 국민연금공단 「내 연금 알아보기」 금액과 차이가 날 수 있어요.'}];
LEGAL_BASIS['nps-pension']='「국민연금법」 제51조(기본연금액)·제61조·제63조(노령연금)와 2025년 개정(2026.1.1 이후 가입기간 소득대체율 43%, 보험료율 단계 인상), 국민연금공단 연금액 산정 안내(A값 3,193,511원, 지급률, 받는 나이, 일찍·늦게 받기), 2026년 기준소득월액 상·하한(659만·41만 원, 2026.7 적용)을 따랐어요.';
CALC_SRC['nps-pension']=()=>'국민연금공단 연금액 산정 안내 · A값 3,193,511원 · 2026년 국민연금법 개정 반영';
HOWTO['nps-pension']={how:'가입한 해마다 정해진 상수(2026년부터 1.29)에 A값과 내 평균소득(B값)을 더한 값을 곱해 평균내고, 가입기간에 따라 지급률(10년 50%, 20년 100%, 그 뒤 1년마다 5% 더)을 곱해 1년 연금을 구한 뒤 12로 나눠요.',
 tips:['가입기간이 길수록 크게 늘어요. 쉬는 동안 임의가입이나 추후납부로 기간을 채울 수 있어요.','소득이 적어도 A값 덕분에 낸 돈에 비해 많이 받는 편이에요.','정확한 예상액은 국민연금공단 「내 연금 알아보기」에서 확인하세요.']};
calcs.push({id:'youth-future',label:'청년미래적금',title:'청년미래적금 만기 계산기',group:'money',
 disclaimerExtra:'정부 기여금에 붙는 이자는 지급 방식에 따라 달라 빼고 계산했어요. 실제 금리는 가입한 은행 상품을 확인하세요.',
 fields:[{id:'m',label:'월 납입액',unit:'원',placeholder:'예: 500000',hint:'매달 최대 50만원까지 자유롭게 넣어요.'},{id:'type',type:'seg',label:'유형',options:[{value:'6',label:'일반형 (기여금 6%)'},{value:'12',label:'우대형 (기여금 12%)'}]},
  {id:'rate',label:'은행 금리',unit:'%',placeholder:'예: 7',hint:'금융위원회 보도자료 예시는 7%·8%를 가정했어요. 가입한 상품의 금리를 넣으세요.'}],
 run(v){const M=Math.min(+v.m||0,5e5),n=36,r=(+v.rate||0)/100,k=+(v.type||6)/100;if(!M)return{main:'월 납입액을 넣어 주세요',sub:[]};
  const paid=M*n,gov=paid*k,it=Math.floor(savInt(M,r,n,'s')),tot=paid+gov+it,eq=it>0||gov>0?(gov+it)/0.846/(M*n*(n+1)/2/12)*100:0;
  return{main:`만기에 ${won(tot)}`,sub:[['넣은 돈 (36개월)',won(paid)],[`정부 기여금 (${k*100}%)`,'+ '+won(gov)],['이자 (비과세)','+ '+won(it)],['만기 받는 돈',won(tot)],['일반 적금으로 치면',`연 ${nf(eq,1)}% 단리 적금과 비슷해요 (이자 세금 15.4% 감안)`],...(+v.m>5e5?[['월 50만원까지만 넣을 수 있어서 50만원으로 계산했어요.','']]:[])]}}});
CALC_FAQ['youth-future']=[{q:'누가 가입할 수 있어요?',a:'만 19~34세 중 소득 요건을 갖춘 청년이에요(병역 기간은 나이 계산에서 최대 6년 빼요). 중소기업 재직자·신규 취업자·소상공인은 우대형(기여금 12%)이에요.'},{q:'기여금은 얼마나 받아요?',a:'넣은 돈의 6%(일반형) 또는 12%(우대형)예요. 월 50만원씩 3년이면 일반형 108만원, 우대형 216만원이에요.'},{q:'다음 가입은 언제예요?',a:'1차 가입은 2026년 7월 3일에 끝났고, 2차는 2026년 12월(잠정)이에요. 금융위원회 안내를 확인하세요.'}];
LEGAL_BASIS['youth-future']='금융위원회 2026년 6월 22일 보도자료 「청년미래적금 출시」 기준이에요. 매월 최대 50만원, 3년 만기, 납입액의 6% 또는 12% 정부 기여금, 이자소득세 면제예요.';
CALC_SRC['youth-future']=()=>'금융위원회 보도자료 (2026.6.22) 기준';
HOWTO['jeonse-guarantee']={how:'부채비율 = (선순위 대출 + 전세보증금) ÷ (주택가격 × 90%)를 구하고, 보증금 구간·주택 유형·부채비율로 보증료율을 찾아요. 보증료 = 보증금 × 보증료율 × 계약일수 ÷ 365예요.',tips:['계약 기간의 절반이 지나기 전까지 신청해야 해요.','선순위 대출이 주택가격 × 90%의 절반을 넘으면 보증료가 10% 할증돼요.','빌라는 주택가격을 낮게 잡는 경우가 많아 한도가 부족할 수 있어요. 사전한도심사로 미리 확인하세요.']};
HOWTO['youth-future']={how:'넣은 돈(최대 월 50만원 × 36개월)에 정부 기여금(6% 또는 12%)과 은행 이자를 더해요. 이자는 비과세라 세금을 떼지 않아요.',tips:['월 납입액은 자유롭게 바꿀 수 있지만, 기여금은 넣은 돈에 비례해요.','중도해지하면 기여금과 비과세 혜택을 못 받을 수 있어요.','금융위원회 예시(금리 7%, 일반형)로는 만기 약 2,110만원이에요.']};
// ── 병사 월급·적금: 2026 군인 봉급표(공무원보수규정 별표13, 인사혁신처), 진급 최저복무기간(군인사법 시행규칙 제32조: 이병 2·일병 6·상병 6개월),
//    복무기간(병역법 제18조: 육군·해병 18, 해군 20, 공군 21개월), 장병내일준비적금(정책브리핑 2025.2.20: 월 55만 원까지, 원금 100% 매칭, 비과세) ──
const SOLP=[['이병',750000],['일병',900000],['상병',1200000],['병장',1500000]];
calcs.push({id:'soldier-pay',label:'병사 월급·적금',title:'병사 월급·적금 계산기',group:'money',
 disclaimerExtra:'진급 최저복무기간대로 진급한다고 보고 계산했어요. 진급심사에서 누락되면 그만큼 늦어져요. 적금 이자는 은행마다 달라 넣은 금리로 단리 계산했고, 매칭지원금은 만기까지 유지해야 받아요.',
 fields:[{id:'mil',type:'seg',label:'군 (복무 개월)',options:[{value:'18',label:'육군·해병 18'},{value:'20',label:'해군 20'},{value:'21',label:'공군 21'},{value:'s21',label:'사회복무 21'}]},
  {id:'m',label:'적금 월 납입액',unit:'원',placeholder:'예: 550000',hint:'은행 한 곳에 월 30만 원까지라, 두 은행에 나눠 한 사람이 월 최대 55만 원까지 넣어요.'},
  {id:'n',label:'적금 넣는 개월 수',unit:'개월',def:'',placeholder:'비우면 복무 기간 전체',hint:'입대 후 바로 가입하면 복무 기간과 같아요. 남은 복무가 1개월 이상이어야 가입할 수 있어요.'},
  {id:'rate',label:'적금 금리',unit:'%',placeholder:'예: 5',hint:'은행 상품마다 달라요. 정책브리핑은 연 5% 수준이라고 안내했어요.'}],
 run(v){const S=parseInt(String(v.mil).replace(/\D/g,''))||18,mon=[2,6,6,S-14],M=Math.min(+v.m||0,55e4),n=Math.min(+v.n||S,24),r=(+v.rate||0)/100;
  const pay=SOLP.map(([k,p],i)=>[k,p,mon[i]]),tot=pay.reduce((s,[,p,k])=>s+p*k,0);
  const paid=M*n,match=paid,it=Math.floor(savInt(M,r,n,'s')),sav=paid+match+it;
  return{main:M?`전역할 때 적금 ${won(sav)}`:`복무 기간 월급 합계 ${won(tot)}`,sub:[['계급별 월급 (2026년)',null],...pay.map(([k,p,m])=>[`${k} (${m}개월)`,`월 ${won(p)}`]),['복무 기간 월급 합계',won(tot)],
   ...(M?[['장병내일준비적금',null],[`넣은 돈 (${n}개월)`,won(paid)],['정부 매칭지원금 (100%)','+ '+won(match)],['이자 (비과세)','+ '+won(it)],['전역할 때 받는 돈',won(sav)],
    ['적금 빼고 매달 남는 월급',null],...pay.map(([k,p])=>[k,won(Math.max(p-M,0))])]:[]),
   ...(+v.m>55e4?[['한 사람이 월 55만 원까지만 넣을 수 있어서 55만 원으로 계산했어요.','']]:[]),
   ['병 봉급에는 소득세가 붙지 않아요. 2027년 봉급은 확정되면 고쳐 둘게요.','']]}}});
CALC_FAQ['soldier-pay']=[{q:'병장 월급은 얼마예요?',a:'2026년 군인 봉급표로 병장 150만 원, 상병 120만 원, 일병 90만 원, 이병 75만 원이에요.'},{q:'진급은 언제 해요?',a:'군인사법 시행규칙의 진급 최저복무기간은 이병 2개월, 일병 6개월, 상병 6개월이에요. 이 기간이 지나도 진급심사를 통과해야 진급해요. 누락되면 늦어질 수 있어요.'},{q:'장병내일준비적금은 얼마까지 넣어요?',a:'은행 한 곳에 월 30만 원, 한 사람이 두 곳에 나눠 월 55만 원까지예요. 만기까지 유지하면 넣은 원금만큼(100%) 정부 매칭지원금을 더 받아요.'},{q:'적금 이자에 세금이 붙나요?',a:'아니요. 장병내일준비적금 이자는 비과세예요.'},{q:'어디서 가입해요?',a:'복무 중에 취급 은행(앱이나 부대 안 은행)에서 가입해요. 가입 조건과 은행별 금리는 각 은행과 국방부 안내를 확인하세요.'}];
LEGAL_BASIS['soldier-pay']='병 월급은 인사혁신처 2026년 군인 봉급표(「공무원보수규정」 별표13), 진급 시기는 「군인사법 시행규칙」 제32조 진급 최저복무기간(이병 2·일병 6·상병 6개월), 복무 기간은 「병역법」 제18조, 적금은 정책브리핑(2025.2.20) 장병내일준비적금 안내(월 55만 원 한도, 원금 100% 매칭, 비과세)를 따랐어요.';
CALC_SRC['soldier-pay']=()=>'2026년 군인 봉급표 · 군인사법 시행규칙 · 정책브리핑(2025.2.20) 기준';
HOWTO['soldier-pay']={how:'계급별 월급(이병 75만·일병 90만·상병 120만·병장 150만 원)에 그 계급으로 지내는 개월 수를 곱해 더해요. 적금은 넣은 돈에 같은 금액의 정부 매칭지원금과 이자를 더해요.',tips:['진급심사에서 누락되면 낮은 계급 월급을 더 오래 받아요.','매칭지원금은 만기(전역)까지 유지해야 받아요. 중간에 깨면 못 받을 수 있어요.','월 55만 원을 넣으면 이병 때는 월급에서 20만 원만 남아요. 계급별로 남는 돈을 보고 정하세요.']};
// ── 연말정산 환급 예상 (2026년 귀속, 2027년 1~2월 연말정산) ──
// 근거(국가법령정보센터 현행 조문, 2026-12-10 확인): 소득세법 제47조(근로소득공제)·제50조(기본공제 150만)·제51조(경로 100만)·제51조의3(연금보험료)·
// 제52조(건강·고용보험료)·제55조(세율)·제59조(근로소득세액공제)·제59조의2(자녀: 25/55/+40만, 2026년분 9세 이상, 출산 30/50/70만)·제59조의3(연금계좌 12/15%, 600/900만)·
// 제59조의4(보험 12% 100만, 의료비 15% 총급여 3% 초과·700만, 표준세액공제 13만), 조세특례제한법 제95조의2(월세 15/17%, 1,000만), 제92조(혼인 50만), 제126조의2(카드 25% 초과, 15/30/40%, 한도·자녀 한도·추가한도)
const YE_TAX=[[1400e4,.06,0],[5000e4,.15,84e4],[8800e4,.24,624e4],[15000e4,.35,1536e4],[30000e4,.38,3706e4],[50000e4,.40,9406e4],[100000e4,.42,17406e4],[Infinity,.45,0]];
function yeTaxOf(b){if(b<=0)return 0;let lo=0;for(const [hi,r,base] of YE_TAX){if(b<=hi)return hi==Infinity?38406e4+(b-1e9)*.45:base+(b-lo)*r;lo=hi}return 0}
function yeEarnDed(G){const d=G<=500e4?G*.7:G<=1500e4?350e4+(G-500e4)*.4:G<=4500e4?750e4+(G-1500e4)*.15:G<=1e8?1200e4+(G-4500e4)*.05:1475e4+(G-1e8)*.02;return Math.min(d,2000e4,G)}
function yeWorkCr(tax,G){const c=tax<=130e4?tax*.55:71.5e4+(tax-130e4)*.3;const cap=G<=3300e4?74e4:G<=7000e4?Math.max(74e4-(G-3300e4)*.008,66e4):G<=12000e4?Math.max(66e4-(G-7000e4)/2,50e4):Math.max(50e4-(G-12000e4)/2,20e4);return Math.min(c,cap)}
function yeCard(G,cr,db,mk,tr,ch){const min=G*.25,tot=cr+db+mk+tr;if(tot<=min)return 0;
 const sum=mk*.4+tr*.4+db*.3+cr*.15,sub=min<=cr?min*.15:min<=cr+db?cr*.15+(min-cr)*.3:cr*.15+db*.3+(min-cr-db)*.4,raw=Math.max(0,sum-sub);
 const lim=G<=7000e4?(ch>=2?400e4:ch==1?350e4:300e4):(ch>=2?300e4:ch==1?275e4:250e4),over=Math.max(0,raw-lim),extra=Math.min(over,Math.min(mk*.4+tr*.4,G<=7000e4?300e4:200e4));
 return Math.min(raw,lim)+extra}
function yeCalc(v){const M=x=>(+x||0)*1e4,G=M(v.g);if(!G)return null;
 const ch=+v.ch||0,old=+v.old||0,fam=Math.max(1,+v.fam||1,1+ch+old),ch9=Math.min(+v.ch9||0,ch),bt=+v.birth||0;
 const R6=INSRATE[2026],pen=Math.floor(G*R6.pension/100),hl=Math.floor(G*R6.health/100),lt=Math.floor(hl*R6.ltc/100),em=Math.floor(G*R6.employment/100);
 const earnInc=G-yeEarnDed(G),human=fam*150e4+old*100e4,card=yeCard(G,M(v.cr),M(v.db),M(v.mk),M(v.tr),ch);
 const childCr=(ch9==0?0:ch9==1?25e4:ch9==2?55e4:55e4+(ch9-2)*40e4)+[0,30e4,50e4,70e4][bt];
 const low=G<=5500e4,ps=Math.min(M(v.ps),600e4),pens=Math.min(ps+M(v.irp),900e4),penCr=pens*(low?.15:.12);
 const rentCr=G>8000e4?0:Math.min(M(v.rent),1000e4)*(low?.17:.15),insCr=Math.min(M(v.ins),100e4)*.12;
 const thr=G*.03,m1=M(v.med1),m2=M(v.med2),medCr=(Math.min(Math.max(0,m1-thr),700e4)+Math.max(0,m2-Math.max(0,thr-m1)))*.15;
 const marry=v.mar=='1'?50e4:0;
 const run=sp=>{const base=Math.max(0,earnInc-pen-(sp?hl+lt+em:0)-human-card),tax=yeTaxOf(base),work=yeWorkCr(tax,G),spc=sp?insCr+medCr+rentCr:13e4;
  const dec=Math.max(0,Math.floor((tax-work-childCr-penCr-spc-marry)/10)*10);return{base,tax:Math.floor(tax),work:Math.floor(work),spc:Math.floor(spc),dec}};
 const A=run(1),B=run(0),use=A.dec<=B.dec?A:B,sp=use===A;
 const paid=v.paid!==''&&v.paid!=null?M(v.paid):ntsTax(G/12,fam,ch9)*12,est=!(v.paid!==''&&v.paid!=null);
 const diff=Math.floor((paid-use.dec)/10)*10,local=Math.floor(diff*.1/10)*10;
 return{G,earnInc,pen,hl:hl+lt,em,human,card,childCr,penCr:Math.floor(penCr),rentCr:Math.floor(rentCr),insCr:Math.floor(insCr),medCr:Math.floor(medCr),marry,use,sp,paid:Math.floor(paid),est,diff,local,low,pens,thr}}
calcs.push({id:'yearend',label:'연말정산 환급',title:'연말정산 환급 예상 계산기',group:'employee',
 disclaimerExtra:'2026년 귀속 세법(2027년 1~2월 연말정산) 기준으로 어림한 값이에요. 교육비·기부금·주택자금·장애인 공제 등은 넣지 않았고, 국민연금·건강보험료는 총급여로 추정했어요. 정확한 금액은 홈택스 연말정산 미리보기와 회사 정산 결과를 따르세요.',
 fields:[{id:'g',label:'총급여 (비과세 빼고)',unit:'만원',placeholder:'예: 4000',hint:'1년 동안 받은 급여에서 식대 같은 비과세를 뺀 금액이에요. 급여명세서나 홈택스 미리보기에서 볼 수 있어요.'},
  {id:'paid',label:'1년 동안 뗀 소득세',unit:'만원',def:'',placeholder:'모르면 비워 두세요',hint:'급여명세서의 소득세 합계예요(지방소득세 빼고). 비워 두면 간이세액표로 추정해요.'},
  {id:'fam',label:'기본공제 인원 (본인 포함)',unit:'명',placeholder:'예: 1',hint:'본인 + 소득이 거의 없는 배우자·자녀·부모님 등 내가 공제받는 가족 수예요.'},
  {id:'ch',label:'그중 자녀 수',unit:'명',def:'0',hint:'카드 공제 한도가 자녀 1명 50만 원, 2명 이상 100만 원 늘어요(총급여 7천만 원 이하 기준).'},
  {id:'ch9',label:'그중 9~20세 자녀',unit:'명',def:'0',hint:'2026년분 자녀세액공제는 9세 이상 자녀가 대상이에요.'},
  {id:'old',label:'70세 이상 가족',unit:'명',def:'0'},
  {id:'birth',label:'올해 낳거나 입양한 아이',type:'seg',options:[{value:'0',label:'출산 없음'},{value:'1',label:'첫째'},{value:'2',label:'둘째'},{value:'3',label:'셋째+'}]},
  {id:'mar',label:'2026년 혼인신고',type:'seg',options:[{value:'0',label:'혼인신고 안 함'},{value:'1',label:'2026년 혼인신고'}]},
  {id:'cr',label:'신용카드 사용액',unit:'만원',def:'',placeholder:'예: 1200'},
  {id:'db',label:'체크카드·현금영수증',unit:'만원',def:'',placeholder:'예: 300'},
  {id:'mk',label:'전통시장 사용액',unit:'만원',def:''},{id:'tr',label:'대중교통 사용액',unit:'만원',def:''},
  {id:'ps',label:'연금저축 납입액',unit:'만원',def:''},{id:'irp',label:'IRP 납입액',unit:'만원',def:''},
  {id:'rent',label:'월세 낸 돈 (1년)',unit:'만원',def:'',hint:'무주택 세대주 등 조건이 있어요.'},
  {id:'ins',label:'보장성 보험료',unit:'만원',def:''},
  {id:'med2',label:'의료비 (본인·65세 이상·6세 이하)',unit:'만원',def:''},{id:'med1',label:'의료비 (그 밖의 가족)',unit:'만원',def:''}],
 run(v){const r=yeCalc(v);if(!r)return{main:'총급여를 넣어 주세요',sub:[]};
  const tot=r.diff+r.local,W=x=>won(Math.round(x));
  const tips=[];if(r.use.dec>0){if(r.pens<900e4){const add=Math.min(900e4-r.pens,100e4);tips.push([`연금저축·IRP에 ${add/1e4}만 원 더 넣으면`,`약 ${W(Math.min(add*(r.low?.15:.12),r.use.dec)*1.1)} 더 돌려받아요`])}}
  return{main:tot>=0?`약 ${W(tot)} 돌려받아요`:`약 ${W(-tot)} 더 내요`,sub:[['한 해 세금 계산',null],['총급여',W(r.G)],['근로소득금액 (근로소득공제 뺀 뒤)',W(r.earnInc)],['인적공제',`− ${W(r.human)}`],['국민연금 보험료 (추정)',`− ${W(r.pen)}`],
   ...(r.sp?[['건강·장기요양·고용보험료 (추정)',`− ${W(r.hl+r.em)}`]]:[]),...(r.card?[['신용카드 등 소득공제',`− ${W(r.card)}`]]:[]),['과세표준',W(r.use.base)],['산출세액',W(r.use.tax)],
   ['세액공제',null],['근로소득세액공제',`− ${W(r.use.work)}`],...(r.childCr?[['자녀세액공제',`− ${W(r.childCr)}`]]:[]),...(r.penCr?[['연금저축·IRP',`− ${W(r.penCr)}`]]:[]),
   ...(r.sp?[...(r.rentCr?[['월세',`− ${W(r.rentCr)}`]]:[]),...(r.insCr?[['보장성 보험료',`− ${W(r.insCr)}`]]:[]),...(r.medCr?[['의료비',`− ${W(r.medCr)}`]]:[])]:[['표준세액공제',`− ${W(13e4)}`]]),...(r.marry?[['혼인 세액공제',`− ${W(r.marry)}`]]:[]),
   ['결정세액 (올해 내야 할 소득세)',W(r.use.dec)],['이미 뗀 소득세'+(r.est?' (간이세액표 추정)':''),W(r.paid)],[r.diff>=0?'돌려받는 소득세':'더 낼 소득세',W(Math.abs(r.diff))],['지방소득세 (10%)',W(Math.abs(r.local))],
   ...(tips.length?[['더 받을 수 있는 방법',null],...tips]:[]),
   [r.sp?'건강보험료 소득공제와 보험료·의료비·월세 공제를 받는 쪽이 표준세액공제(13만 원)보다 유리해서 그쪽으로 계산했어요.':'표준세액공제(13만 원)를 받는 쪽이 유리해서 그쪽으로 계산했어요.',''],['소득세법 제59조의4 제9항대로 건강보험료 소득공제와 표준세액공제는 함께 넣지 않고 둘 중 유리한 쪽만 계산했어요.','']]}}});
CALC_FAQ['yearend']=[{q:'연말정산 환급은 언제 받아요?',a:'보통 회사가 1~2월에 정산해서 2월이나 3월 월급과 함께 돌려줘요. 더 낼 세금이 있으면 그때 월급에서 빠져요.'},{q:'이미 뗀 소득세는 어디서 봐요?',a:'급여명세서의 소득세 칸을 1년 치 더하면 돼요. 모르면 비워 두세요. 간이세액표로 추정해요(회사가 80%·120%로 떼는 걸 골랐다면 달라요).'},{q:'카드는 얼마나 써야 공제돼요?',a:'총급여의 25%를 넘게 쓴 부분부터 공제돼요. 신용카드 15%, 체크카드·현금영수증 30%, 전통시장·대중교통 40%예요.'},{q:'2026년분 자녀세액공제는 몇 살부터예요?',a:'2026년 4월 법이 바뀌어 2026년분은 9세 이상 자녀가 대상이에요(2027년분 10세, 2028년분 11세, 2029년분 12세, 그 뒤 13세 이상). 1명 25만, 2명 55만, 3명부터 1명당 40만 원 더예요.'},{q:'표준세액공제는 뭐예요?',a:'보험료·의료비·월세 같은 특별공제를 따로 받지 않으면 13만 원을 공제해 줘요. 계산기는 둘 중 유리한 쪽을 골라 보여 줘요.'}];
LEGAL_BASIS['yearend']='소득세법 제47조(근로소득공제)·제50조·제51조(인적공제)·제51조의3·제52조(보험료 공제)·제55조(세율)·제59조(근로소득세액공제)·제59조의2(자녀세액공제, 2026.4.21 개정 부칙: 2026년분 9세 이상)·제59조의3(연금계좌)·제59조의4(보험료·의료비·표준세액공제), 조세특례제한법 제92조(혼인)·제95조의2(월세)·제126조의2(신용카드 등, 2025.12.23 개정)를 국가법령정보센터 현행 조문으로 확인해 계산해요.';
CALC_SRC['yearend']=()=>'2026년 귀속 소득세법·조세특례제한법 현행 조문 기준 (2026-12-10 확인)';
HOWTO['yearend']={how:'총급여에서 근로소득공제·인적공제·보험료·카드 공제를 빼 과세표준을 구하고, 세율을 곱한 산출세액에서 근로소득·자녀·연금계좌·월세 등 세액공제를 빼면 결정세액이에요. 1년 동안 뗀 세금이 결정세액보다 많으면 그 차이(+지방소득세 10%)를 돌려받아요.',tips:['월세 세액공제는 간소화 자료에 안 떠요. 계약서와 이체 내역을 따로 내야 해요.','카드는 총급여의 25%를 넘긴 뒤엔 체크카드·현금영수증(30%)이 신용카드(15%)보다 유리해요.','연금저축·IRP는 12월 31일까지 넣은 돈만 올해 공제돼요.']};
// ── 육아휴직 급여 (고용보험법 시행령 제95조·제95조의3, 2026-12-11 국가법령정보센터 현행 조문 확인) ──
// 일반: 1~3개월 100%(상한 250만), 4~6개월 100%(200만), 7개월~ 80%(160만), 하한 70만.
// 6+6(생후 18개월 안 부모 모두): 6개월까지 100%, 상한 n번째 달 250·250·300·350·400·450만. 한부모: 1~3개월 상한 300만.
const PL6=[250e4,250e4,300e4,350e4,400e4,450e4];
function plMonths(w,n,mode,k6){const out=[];for(let i=1;i<=n;i++){let pay,cap;
 if(i<=6&&mode=='both'&&i<=k6){cap=PL6[i-1];pay=w}else if(i<=3){cap=mode=='single'?300e4:250e4;pay=w}else if(i<=6){cap=200e4;pay=w}else{cap=160e4;pay=w*.8}
 out.push(Math.max(70e4,Math.min(cap,Math.floor(pay))))}return out}
calcs.push({id:'parental-pay',label:'육아휴직 급여',title:'육아휴직 급여 계산기',group:'employee',
 disclaimerExtra:'월 통상임금(기본급 등 매달 정해진 임금)으로 계산했어요. 휴직 중 회사에서 따로 돈을 받으면 줄어들 수 있고, 두 사람 휴직 개월 수가 다르면 6+6 특례 적용 방식은 고용센터(1350)에 꼭 확인하세요.',
 fields:[{id:'mode',type:'seg',label:'누가 쉬나요',options:[{value:'one',label:'한 명'},{value:'both',label:'부모 둘 다 (6+6)'},{value:'single',label:'한부모'}]},
  {id:'w',label:'월 통상임금',unit:'원',placeholder:'예: 3000000',hint:'기본급과 매달 고정으로 받는 수당이에요. 성과급·초과근무수당은 빼요.'},
  {id:'n',label:'휴직 개월 수',unit:'개월',placeholder:'예: 12'},
  {id:'w2',label:'배우자 통상임금',unit:'원',placeholder:'예: 3500000',hint:'"부모 둘 다"를 골랐을 때만 써요.'},
  {id:'n2',label:'배우자 개월 수',unit:'개월',placeholder:'예: 6',hint:'아이가 태어나고 18개월 안에 둘 다 쓰면 첫 6개월 상한이 올라가요.'}],
 run(v){const mode=v.mode||'one',w=+v.w||0,n=Math.min(Math.max(+v.n||0,0),18),w2=+v.w2||0,n2=Math.min(Math.max(+v.n2||0,0),18),both=mode=='both'&&n2>0;
  if(!w||!n)return{main:'통상임금과 개월 수를 넣어 주세요',sub:[]};
  const k6=both?Math.min(n,n2,6):0,a=plMonths(w,n,both?'both':mode,k6),b=both&&w2?plMonths(w2,n2,'both',k6):[],ta=a.reduce((x,y)=>x+y,0),tb=b.reduce((x,y)=>x+y,0);
  const grp=xs=>{const r=[];xs.forEach((p,i)=>{const L=r[r.length-1];if(L&&L.p==p)L.e=i+1;else r.push({s:i+1,e:i+1,p})});return r.map(g=>[`${g.s==g.e?g.s:g.s+'~'+g.e}개월째`,`월 ${won(g.p)}`])};
  return{main:both&&b.length?`두 사람 합계 ${won(ta+tb)}`:`휴직 기간 합계 ${won(ta)}`,sub:[[both?'나':'달마다 받는 돈',null],...grp(a),[both?'나 합계':'합계',won(ta)],
   ...(b.length?[['배우자',null],...grp(b),['배우자 합계',won(tb)]]:[]),
   ...(both?[[`둘 다 쓴 첫 ${k6}개월은 6+6 특례 상한(250·250·300·350·400·450만 원)으로 계산했어요.`,'']]:[]),
   ...(mode=='single'?[['한부모는 첫 3개월 상한이 300만 원이에요.','']]:[]),
   ['월 하한은 70만 원이에요. 육아휴직 급여는 세금을 떼지 않아요(비과세).','']]}}});
CALC_FAQ['parental-pay']=[{q:'육아휴직 급여는 얼마예요?',a:'통상임금 기준으로 1~3개월은 100%(최대 250만 원), 4~6개월은 100%(최대 200만 원), 7개월째부터는 80%(최대 160만 원)예요. 최소 70만 원이에요.'},{q:'6+6 부모 육아휴직제는 뭐예요?',a:'아이가 태어나고 18개월 안에 부모가 모두 육아휴직을 쓰면, 첫 6개월 동안 통상임금 100%를 주고 상한이 250·250·300·350·400·450만 원으로 올라가요.'},{q:'한부모는 더 받나요?',a:'네, 한부모는 첫 3개월 상한이 300만 원이에요. 4개월째부터는 일반과 같아요.'},{q:'어디서 신청해요?',a:'고용24나 고용센터에서 신청해요. 휴직을 시작하고 1개월이 지나면 매달 신청할 수 있어요. 자세한 기간과 서류는 고용센터(1350)에 확인하세요.'},{q:'공무원도 똑같아요?',a:'공무원은 고용보험이 아니라 「공무원수당 등에 관한 규정」의 육아휴직수당을 받아요. 1~3개월 월봉급액 100%(최대 250만), 4~6개월 100%(최대 200만), 7개월째부터 80%(최대 160만, 최소 70만 원)로 구간은 같아요.'}];
LEGAL_BASIS['parental-pay']='「고용보험법 시행령」 제95조(육아휴직 급여), 제95조의3(출생 후 18개월 이내 자녀 특례·한부모 특례)를 국가법령정보센터 현행 조문(2026-12-11 확인)으로 계산해요.';
CALC_SRC['parental-pay']=()=>'고용보험법 시행령 제95조·제95조의3 현행 조문 기준 (2026-12-11 확인)';
HOWTO['parental-pay']={how:'휴직을 시작한 날 기준 월 통상임금에 구간별 비율(100%·80%)을 곱하고, 구간별 상한·하한(70만 원) 안에서 달마다 받는 돈을 정해요.',tips:['통상임금에는 성과급·초과근무수당이 들어가지 않아요.','부모가 둘 다 쓰려면 아이가 태어나고 18개월 안에 써야 6+6 특례를 받아요.','휴직 중 회사에서 따로 받은 돈이 있으면 급여가 줄어들 수 있어요.']};
// ── 퇴사 날짜 계산기: 마지막 근무일에 따라 퇴직금·연차가 어떻게 달라지는지 ──
// 근거: 근로자퇴직급여 보장법 제4조(계속근로 1년 미만 제외), 근로기준법 제60조(15일·월 1일·2년마다 1일 가산, 최대 25일),
// 고용노동부 연차 행정해석 변경(2021-12-16, 대법원 2021.10.14 판결 반영: 1년 근로를 마친 다음 날(366일째) 근로관계가 있어야 15일 발생)
const qdD=s=>{const [y,m,d]=String(s||'').split('-').map(Number);return y&&m&&d?new Date(Date.UTC(y,m-1,d)):null};
const qdAdd=(d,y,m,dd)=>new Date(Date.UTC(d.getUTCFullYear()+(y||0),d.getUTCMonth()+(m||0),d.getUTCDate()+(dd||0)));
const qdS=d=>`${d.getUTCFullYear()}년 ${d.getUTCMonth()+1}월 ${d.getUTCDate()}일`,qdM=d=>`${d.getUTCFullYear()}.${d.getUTCMonth()+1}.${d.getUTCDate()}`;
calcs.push({id:'quit-date',label:'퇴사 날짜',title:'퇴사 날짜 계산기',group:'employee',
 disclaimerExtra:'출근율 80% 이상·월 개근이라고 보고 계산했어요. 이미 쓴 연차는 빼야 하고, 주 15시간 미만 근무자는 퇴직금·연차 대상이 아니에요. 회사 규정이 법보다 유리하면 그 규정을 따라요.',
 fields:[{id:'in',type:'date',label:'입사일',def:'2025-12-15'},{id:'last',type:'date',label:'마지막 근무일',def:'2026-12-14',hint:'실제로 마지막으로 일하는 날이에요. 퇴직일은 그다음 날이에요.'}],
 run(v){const a=qdD(v.in),L=qdD(v.last);if(!a||!L||L<a)return{main:'입사일과 마지막 근무일을 넣어 주세요',sub:[]};
  const days=Math.round((L-a)/864e5)+1,y1=qdAdd(a,1),sev=y1<=qdAdd(L,0,0,1);
  let mon=0;for(let k=1;k<=11;k++){if(qdAdd(a,0,k)<=L)mon++}
  const ann=[];for(let n=1;n<=40;n++){const d=qdAdd(a,n);if(d>L)break;ann.push([n,d,Math.min(25,15+Math.floor((n-1)/2))])}
  const nextA=qdAdd(a,ann.length+1),gap=Math.round((nextA-L)/864e5),nextDays=Math.min(25,15+Math.floor(ann.length/2));
  const tips=[];if(!sev){const need=qdAdd(y1,0,0,-1);tips.push([`${qdM(need)}까지 다니면`,`퇴직금 대상 (${Math.round((need-L)/864e5)}일 더)`])}
  if(gap<=31)tips.push([`${qdM(nextA)}까지 다니면`,`연차 +${nextDays}일 (${gap}일 더)`]);
  return{main:sev?'퇴직금 대상이에요':'아직 퇴직금 대상이 아니에요',sub:[['일한 기간',null],['계속근로',`${days.toLocaleString()}일`],['퇴직일 (마지막 근무 다음 날)',qdS(qdAdd(L,0,0,1))],
   ['퇴직금',sev?'받아요 (1년 이상)':'못 받아요 (1년 미만)'],
   ['연차 (법정 최소, 안 썼다면 수당으로)',null],['1년 미만 동안 생긴 연차',`${mon}일`],...ann.map(([n,d,k])=>[`${n}년째 근로를 마친 다음 날(${qdS(d)})`,`${k}일`]),
   ...(ann.length?[['가장 최근에 생긴 연차',`${ann[ann.length-1][2]}일 (${qdS(ann[ann.length-1][1])})`]]:[]),['모두 합하면',`${mon+ann.reduce((x,r)=>x+r[2],0)}일`],['지난해 연차는 이미 썼거나 정산됐을 수 있어요. 퇴사 때 남은 연차만 수당으로 받아요.',''],
   ...(tips.length?[['날짜를 조금 바꾸면',null],...tips]:[]),
   ['연차는 그 기간 근로를 마친 다음 날에도 회사에 다니고 있어야 생겨요(2021.12 고용노동부 해석).','']]}}});
CALC_FAQ['quit-date']=[{q:'딱 1년 일하고 그만두면 연차 15일을 받나요?',a:'아니요. 2021년 12월 고용노동부 해석이 바뀌어 1년 근로를 마친 다음 날(366일째)에도 근로관계가 있어야 15일이 생겨요. 365일만 일하고 끝나면 1년 미만 연차(최대 11일)만 받아요.'},{q:'퇴직금은 며칠 일해야 받아요?',a:'계속근로기간이 1년 이상이어야 해요. 마지막 근무일이 입사 1년 뒤 같은 날의 하루 전 이후면 돼요(예: 2025.12.15 입사 → 2026.12.14까지 근무).'},{q:'퇴직일과 마지막 근무일은 달라요?',a:'네, 퇴직일은 보통 마지막 근무일의 다음 날이에요. 계산기는 마지막 근무일을 넣으면 퇴직일을 자동으로 알려 줘요.'},{q:'남은 연차는 돈으로 받나요?',a:'쓰지 못한 연차는 퇴사할 때 연차수당으로 받아요. 금액은 연차수당 계산기나 퇴사하면 받을 돈 계산기로 확인하세요.'},{q:'회사가 연차를 더 많이 주면요?',a:'회사 규정이 법보다 유리하면 회사 규정을 따라요. 이 계산기는 법정 최소 기준이에요.'}];
LEGAL_BASIS['quit-date']='근로자퇴직급여 보장법 제4조(계속근로기간 1년 미만은 퇴직금 제외), 근로기준법 제60조(연차 15일, 1년 미만 월 1일, 3년 이상 2년마다 1일 가산·최대 25일), 고용노동부 연차유급휴가 행정해석 변경(2021.12.16, 1년 근로를 마친 다음 날 근로관계가 있어야 15일 발생)을 따랐어요.';
CALC_SRC['quit-date']=()=>'근로기준법 제60조·퇴직급여법 제4조·고용노동부 행정해석(2021.12.16) 기준';
HOWTO['quit-date']={how:'입사일과 마지막 근무일로 계속근로기간을 세고, 1년이 넘으면 퇴직금 대상이에요. 연차는 매달·매년 근로를 마친 다음 날에도 다니고 있어야 생겨서, 마지막 근무일이 그날을 넘는지 하나씩 확인해요.',tips:['입사 1년 되는 날의 하루 전까지 일하면 퇴직금 대상이에요.','연차 15일은 그다음 날(입사 1년 되는 날)까지 다녀야 생겨요. 하루 차이로 15일이 갈려요.','이미 쓴 연차는 합계에서 빼고 수당을 계산해요.']};
// 예시: 기본값으로 실제로 계산한 결과 (숫자를 손으로 적지 않아 틀릴 일이 없다)
function exampleHtml(id){const c=calcs.find(x=>x.id==id);if(!c)return '';const v={};c.fields.forEach(f=>v[f.id]=ex(f));let r;try{r=c.run(v)}catch(e){return ''}
 if(!r||!/\d/.test(String(r.main)))return '';
 const ok=f=>(!f.when||f.when==v.mode)&&(!f.type||f.type=='number'||f.type=='select'||f.type=='date')&&v[f.id]!==''&&v[f.id]!=null&&!(f.type!='select'&&f.type!='date'&&+v[f.id]===0)&&!(f.type=='select'&&!f.options.some(o=>String(o.value)==String(v[f.id])));
 const ins=c.fields.filter(ok).map(f=>{const u=typeof f.unit=='function'?f.unit(v):(f.unit||''),o=f.type=='select'?(f.options.find(o=>String(o.value)==String(v[f.id]))||{}).label:null;return `${f.label} ${o||(f.type=='date'?v[f.id]:(f.id=='year'?v[f.id]:fmtN(v[f.id]))+(u?' '+u:''))}`});
 const segs=c.fields.filter(f=>f.type=='seg'&&f.id!='pu'&&(!f.when||f.when==v.mode)).map(f=>(f.options.find(o=>o.value==v[f.id])||{}).label).filter(Boolean);
 const rows=(r.sub||[]).filter(([a,b])=>b).slice(0,6);
 return `<p>${[...segs,...ins].join(', ')}이면</p><div class="exr">${rows.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')}</div><p><b>${r.main}</b></p>`}
function infoHtml(id){const H=HOWTO[id]||{},faq=(CALC_FAQ[id]||[]).slice(0,5),c=ALLC().find(x=>x.id==id),src=[CALC_SRC[id]&&CALC_SRC[id](),LEGAL_BASIS[id]].filter(Boolean),exa=exampleHtml(id);
 return `<details class="info cardx"><summary><span>계산 방법과 자주 묻는 질문</span><i>펼치기</i></summary>
 ${H.how?`<h3>${c?c.title.replace(/ 계산기$/,''):''} 계산하는 법</h3><p>${H.how}</p>`:''}
 ${exa?`<h3>예시로 계산해 보기</h3>${exa}`:''}
 ${H.tips?`<h3>자주 하는 실수와 알아 둘 점</h3><ul class="tips">${H.tips.map(t=>`<li>${t}</li>`).join('')}</ul>`:''}
 ${src.length||c&&c.disclaimerExtra?`<h3>기준과 출처</h3>${src.map(t=>`<p>${t}</p>`).join('')}${c&&c.disclaimerExtra?`<p>${c.disclaimerExtra}</p>`:''}`:''}
 ${faq.length?`<h3>자주 묻는 질문</h3>${faq.map(q=>`<details><summary>${q.q}</summary><p>${q.a}</p></details>`).join('')}`:''}
 <div id="crel">${calcs.some(x=>x.id==id)?relHtml(id):''}</div></details>`}
// 계산 결과와 이어지는 받을 돈 (조건은 각 안내에서 확인)
const C2B={'bonus-tax':['yearend'],'maternity-pay':['maternity-leave','paternity-leave','parent-pay'],'work-hours':['eitc','tomorrow-card'],'salary-raise':['yearend','rent-credit'],salary:['yearend','rent-credit','eitc'],'salary-compare':['yearend','rent-credit'],parttime:['eitc','kpass','tomorrow-card'],'weekly-rest':['eitc','tomorrow-card'],'minwage-check':['eitc','tomorrow-card'],wage:['eitc','yearend'],freelance:['income-tax','yellow-umbrella','eitc'],'tax-refund':['income-tax','yellow-umbrella','eitc'],'daily-worker-tax':['eitc','unemployment'],severance:['unemployment','early-reemploy','kua'],resign:['unemployment','early-reemploy','kua'],unemployment:['unemployment','early-reemploy','tomorrow-card'],insurance:['nps-old-age','durunuri'],'labor-cost':['durunuri','yellow-umbrella'],'split-14h':['durunuri'],'youth-future':['youth-savings','youth-rent','kpass'],goal:['parent-pay','child-allowance','first-voucher'],'card-fee':['yellow-umbrella','eitc'],vat:['yellow-umbrella','eitc'],brokerage:['rent-credit','youth-rent','housing-benefit'],'jeonse-guarantee':['rent-credit','youth-rent','housing-benefit'],'car-tax':['energy-voucher']};
function c2bHtml(id){const l=(C2B[id]||[]).map(k=>BEN.find(b=>b.id==k)).filter(Boolean);if(!l.length)return '';
 return `<section class="cardx c2b"><h2>이 계산과 함께 챙길 받을 돈</h2><p class="note" style="margin:0 0 6px">대상인지는 각 안내에서 조건을 확인하세요.</p>${l.map(b=>A('n-'+b.id,'hrow',`<b>${b.name}</b><small>${b.amount||b.period||''}</small>`)).join('')}${A('check','hrow',`<b>내가 받을 돈 한 번에 진단하기</b><small>질문 5개 · 개인정보는 묻지 않아요</small>`)}</section>`}
// ── 시간 고르기: 원형 시계 (휴대폰·PC 같은 모양. 시 → 분 순서) ──
const tpFmt=v=>{if(!/^\d\d:\d\d$/.test(v||''))return '--:--';const h=+v.slice(0,2),m=v.slice(3);return `${h<12?'오전':'오후'} ${String(h%12||12).padStart(2,'0')}:${m}`};
const TPCB={};let tpS=null;
function tpBtn(id,val,cb,clear){TPCB[id]=new Function('v',cb);return `<button type="button" class="tbtn" id="${id}" data-v="${val||''}" data-clear="${clear?1:''}" onclick="tpOpen('${id}')" aria-haspopup="dialog">${tpFmt(val)}</button>`}
function tpOpen(id){const b=document.getElementById(id),v=/^\d\d:\d\d$/.test(b.dataset.v)?b.dataset.v:'09:00';tpS={id,h:+v.slice(0,2),m:+v.slice(3),mode:'h',clear:!!b.dataset.clear};
 let o=document.getElementById('tpick');if(!o){o=document.createElement('div');o.id='tpick';o.className='tpick';o.setAttribute('role','dialog');o.setAttribute('aria-label','시간 고르기');o.addEventListener('click',e=>{if(e.target===o)tpClose()});document.body.appendChild(o)}
 o.hidden=false;document.body.classList.add('gs-open');tpDraw()}
function tpClose(){const o=document.getElementById('tpick');if(o)o.hidden=true;document.body.classList.remove('gs-open');tpS=null}
function tpSet(k,val){if(!tpS)return;if(k=='ap'){if(val=='am'&&tpS.h>=12)tpS.h-=12;if(val=='pm'&&tpS.h<12)tpS.h+=12}
 else if(k=='h'){tpS.h=(tpS.h>=12?12:0)+(val%12);tpS.mode='m'}else if(k=='m'){tpS.m=val}else if(k=='dm'){tpS.m=(tpS.m+val+60)%60}else if(k=='mode'){tpS.mode=val}tpDraw()}
function tpDone(clear){if(!tpS)return;const id=tpS.id,v=clear?'':String(tpS.h).padStart(2,'0')+':'+String(tpS.m).padStart(2,'0');const b=document.getElementById(id);if(b){b.dataset.v=v;b.textContent=tpFmt(v)}tpClose();TPCB[id]&&TPCB[id](v)}
function tpDraw(){const o=document.getElementById('tpick');if(!o||!tpS)return;const {h,m,mode}=tpS,pm=h>=12,h12=h%12||12,R=104;
 const pos=(i,r)=>{const a=(i/12)*2*Math.PI-Math.PI/2;return `left:calc(50% + ${Math.round(Math.cos(a)*r)}px);top:calc(50% + ${Math.round(Math.sin(a)*r)}px)`};
 const sel=mode=='h'?h12%12:Math.round(m/5)%12,ang=(mode=='h'?sel:m/5)*30,
 nums=mode=='h'?[12,1,2,3,4,5,6,7,8,9,10,11].map((n,i)=>`<button type="button" class="tpn${n==h12?' on':''}" style="${pos(i,R)}" onclick="tpSet('h',${n})">${n}</button>`).join('')
  :Array.from({length:12},(_,i)=>`<button type="button" class="tpn${m==i*5?' on':''}" style="${pos(i,R)}" onclick="tpSet('m',${i*5})">${String(i*5).padStart(2,'0')}</button>`).join('');
 o.innerHTML=`<div class="tp-box"><div class="tp-head"><div class="tp-ap"><button type="button" class="${!pm?'on':''}" onclick="tpSet('ap','am')">오전</button><button type="button" class="${pm?'on':''}" onclick="tpSet('ap','pm')">오후</button></div>
 <div class="tp-big"><button type="button" class="${mode=='h'?'on':''}" onclick="tpSet('mode','h')">${String(h12).padStart(2,'0')}</button>:<button type="button" class="${mode=='m'?'on':''}" onclick="tpSet('mode','m')">${String(m).padStart(2,'0')}</button></div></div>
 <p class="tp-hint">${mode=='h'?'시를 고르세요':'분을 고르세요 · 1분 단위는 − + 로 맞춰요'}</p>
 <div class="tp-face"><span class="tp-hand" style="transform:rotate(${ang}deg)"></span><span class="tp-dot"></span>${nums}</div>
 ${mode=='m'?`<div class="tp-fine"><button type="button" onclick="tpSet('dm',-1)" aria-label="1분 빼기">− 1분</button><button type="button" onclick="tpSet('dm',1)" aria-label="1분 더하기">+ 1분</button></div>`:''}
 <div class="tp-act">${tpS.clear?`<button type="button" class="tp-clr" onclick="tpDone(1)">비우기</button>`:''}<button type="button" onclick="tpClose()">취소</button><button type="button" class="tp-ok" onclick="tpDone()">확인</button></div></div>`}
function frame(id,g,title,card){return `<div class="cv">${dirHtml(id,'cside')}<div class="cvm">
 <h1 class="ch1">${title}</h1>${LEAD[id]||LEAD[TABAL[id]]?`<p class="clede">${LEAD[id]||LEAD[TABAL[id]]}</p>`:''}
 ${card}${c2bHtml(id)}${infoHtml(id)}<section class="cardx callw" id="calls"><h2>다른 계산기</h2>${dirHtml(id,'cdir')}</section></div></div>${foot}`}
function calcView(id){const L=LCALC.find(x=>x.id==id);
 if(L)return frame(id,'lotto',L.title,`<section class="cardx nc2"><h2 class="chd">${L.title.replace(/ 계산기$/,' 계산')}</h2>${id=='lotto-tax'?taxPanel():penCalc()}<div class="fn bot"><p>${id=='lotto-tax'?'3억원까지 22%, 넘는 부분 33% (소득세 + 지방소득세) · 200만원 이하 비과세':'연금형은 매달 받는 금액에서 22%를 떼요 · 1등 20년, 2등·보너스 10년'}</p></div></section>`);
 const c=calcs.find(x=>x.id==id);if(!c)return home();CV[id]=CV[id]||{};c.fields.forEach(f=>{if(CV[id][f.id]==null)CV[id][f.id]=ex(f)});
 if(!CV[id]._q&&typeof location!='undefined'&&location.search){CV[id]._q=1;const q=new URLSearchParams(location.search);c.fields.forEach(f=>{const x=q.get(f.id);if(x!=null&&/^[\d.:]+$|^[a-z0-9]+$|^\d{4}-\d{2}-\d{2}$/i.test(x))CV[id][f.id]=x})}
 let body;
 if(c.dual){const R=resHtml(id),LB={contract:'<b class="hl">계약 금액</b> 기준',net:'<b class="hl">실제 수령액</b> 기준'},
  card=k=>`<section class="ccard"><div class="crow"><label class="ct" for="f-${k}">${LB[k]}</label><div class="inw"><input id="f-${k}" inputmode="decimal" autocomplete="off" value="${fmtN(CV[id][k])}" onfocus="this.select()" oninput="nIn(this,'${id}','${k}')"><span class="un">원</span></div></div><div id="dres-${k}">${R[k]}</div></section>`;
  const yf=c.fields.find(f=>f.id=='yr');
  body=`${yf?`<div class="nc dual-yr"><p class="fl2" style="margin:0 0 8px">${yf.label} 기준 세율</p>${fieldHtml(id,yf)}<p class="note" style="margin:8px 0 0">일한 날이 아니라 <b>돈을 받는 날</b>이 기준이에요. 2027년 1월 1일 이후 받는 돈부터 2.2%예요. 의료·보건 용역, 보험모집인, 방문판매원, 음료품 배달원은 3.3% 그대로예요.</p></div>`:''}<div class="nc dual-in"><div class="dual">${['contract','net'].map(card).join('')}</div></div>`}
 else{const r=calcRun(id);body=`<p class="csum" id="csum" aria-live="polite">${r?sumHtml(id,r):''}</p><div class="cpanel"><div class="nf">${nFieldsHtml(id,c.fields.filter(f=>!f.when||f.when==CV[id].mode))}</div><div class="cres" id="cres">${nResHtml(id)}</div></div>`}
 const rel=(CALC_REL[id]||[]).map(k=>ALLC().find(c=>c.id==k)).filter(Boolean);
 const fn=[CALC_SRC[id]&&CALC_SRC[id](),c.disclaimerExtra].filter(Boolean);
 return frame(id,c.group,c.title,`<section class="cardx nc2"><h2 class="chd">${c.title.replace(/ 계산기$/,' 계산')}</h2>${body}
 <div class="cact"><button type="button" class="btn2" onclick="resetC('${id}')"><span aria-hidden="true">↻</span> 초기화</button>${c.dual?'':`<button type="button" class="btn2" onclick="copyC(this,'${id}')">결과 복사</button>`}<button type="button" class="btn2" onclick="shareC(this,'${id}')">링크 공유하기</button></div>
 ${c.more?`<p class="cmore">${c.more.map(([to,l])=>A(to,'',l+' ›')).join('')}</p>`:''}
 ${fn.length?`<div class="fn bot">${fn.map(t=>`<p>${t}</p>`).join('')}</div>`:''}
 ${rel.length?`<div class="nrel"><span>함께 보면 좋은</span>${rel.map(c=>A('c-'+c.id,'',c.label)).join('<i>·</i>')}</div>`:''}</section>`)}
function runC(id){const c=calcs.find(x=>x.id==id);if(!c)return;if(!window.__PRERENDER)recentAdd(id);const set=(i,h)=>{const e=document.getElementById(i);if(e)e.innerHTML=h};
 if(c.dual){const R=resHtml(id);set('dres-contract',R.contract);set('dres-net',R.net)}else{const r=calcRun(id);set('cres',nResHtml(id));set('csum',r?sumHtml(id,r):'')}set('crel',relHtml(id))}
const pd=s=>ymd(ARTICLES[s].date);
function allPosts(){return POSTS.map(p=>({id:'b-'+p.slug,t:p.title,c:p.cat,d:ymd(p.date),e:p.excerpt})).sort((a,b)=>b.d.localeCompare(a.d))}
const postRow=p=>A(p.id,'gcard',`<div><b class="one">${p.t}</b><small class="one">${p.c} · ${p.d}</small></div><span>›</span>`);
function guide(){const all=allPosts(),cats=['전체','꼭 챙길 돈','급여','세금','생활','복권','바로가기'].filter(c=>c=='전체'||all.some(p=>p.c==c));
 const top=all[0];return `<h1 class="h1">정보</h1><p class="note">돈 계산에 도움 되는 정보 글 ${all.length}개</p>${top?A(top.id,'cardx gtop',`<span class="hpc">최신 글 · ${top.c}</span><b>${top.t}</b>${top.e?`<small>${top.e}</small>`:''}<em>${top.d}</em>`):''}<input id="bq" placeholder="글 제목 검색" value="${boardQ}" oninput="boardQ=this.value;document.getElementById('bl').innerHTML=bl()" style="margin:10px 0" aria-label="글 제목 검색"><div class="chips">${cats.map(c=>`<button class="${c==boardF?'on':''}" onclick="boardF='${c}';render()">${c}</button>`).join('')}</div><div id="bl">${bl()}</div>${foot}`}
function bl(){const l=allPosts().filter(p=>(boardF=='전체'||p.c==boardF)&&(!boardQ||p.t.includes(boardQ)));return l.length?l.map(postRow).join(''):'<p class="note">찾는 글이 없어요.</p>'}
function bpost(s){const a=ARTICLES[s];if(!a)return guide();const c=ALLC().find(x=>x.id==a.calc);
 return `<div class="crumb">${A('guide','','정보')} › ${a.cat}</div><h1 class="h1">${a.title}</h1><p class="note">${pd(s)} · ${a.cat} · ${a.min}분</p><div class="pcols"><div><article class="art" style="margin-top:12px">${(typeof window!='undefined'&&window.__POSTHTML)||''}</article>${c?A('c-'+c.id,'btn cta',`${c.title} 바로 쓰기 ›`):''}${postMore(s)}</div><aside class="pside"><section class="cardx hcard"><p class="hct">최신 글</p>${allPosts().filter(p=>p.id!='b-'+s).slice(0,6).map(p=>A(p.id,'hrow',`<b>${p.t}</b><small>${p.c} · ${p.d}</small>`)).join('')}</section></aside></div>${foot}`}
function postMore(s){const all=allPosts(),i=all.findIndex(p=>p.id=='b-'+s);if(i<0)return '';const me=all[i],same=all.filter(p=>p.c==me.c&&p.id!=me.id).slice(0,3),nx=all[i-1],pv=all[i+1];
 return `${same.length?`<section class="cardx hcard"><p class="hct">${me.c} 글 더 보기</p>${same.map(p=>A(p.id,'hrow',`<b>${p.t}</b><small>${p.d}</small>`)).join('')}</section>`:''}<nav class="pnav" aria-label="이전 글 다음 글">${pv?A(pv.id,'pn-p',`<small>이전 글</small><b>${pv.t}</b>`):'<span></span>'}${nx?A(nx.id,'pn-n',`<small>다음 글</small><b>${nx.t}</b>`):'<span></span>'}</nav>`}
function lotSwitch(k){return `<nav class="lsw" aria-label="복권 종류">${A('lotto',k=='lotto'?'on':'','로또 6/45')}${A('pension',k=='pension'?'on':'','연금복권720+')}</nav>`}
function lotto(){const seg=`<div class="chips" style="margin-top:12px">${[['win','당첨번호'],['place','지역·명당'],['gen','번호뽑기']].map(([k,l])=>`<button class="${k==lottoF?'on':''}" onclick="lottoF='${k}';render()">${l}</button>`).join('')}</div>`;
 return lotSwitch('lotto')+seg+(lottoF=='place'?place():lottoF=='gen'?gen():lottoWin())}
function tabOf(c){if(PAGES[c])return '';if(c=='salary-table')return 'calc';if(c=='find'||c=='check'||c=='month'||c=='2027'||c=='biz'||c=='gongmu'||c=='military'||c=='gpay'||c=='rates'||c=='scam'||c.startsWith('n-')||c=='benefits'||c=='deadlines'||c=='hidden'||c=='record'||c=='links'||c=='life'||c.startsWith('l-'))return 'find';if(c.startsWith('c-'))return 'calc';if(c.startsWith('draw')||c=='all'||c=='lmap')return 'lotto';if(c=='penall'||c=='pension')return 'lotto';if(c.startsWith('g-')||c.startsWith('b-'))return 'guide';return c}

function tabsHtml(){return TABS.map(([k,i,l])=>`<a href="${pathOf(k)}"${k==tabOf(cur)?' class="on" aria-current="page"':''}>${l}</a>`).join('')}
// 왼쪽 메뉴 (PC는 늘 보이고, 휴대폰은 머리글 ☰ 로 연다)
const SNAV=[['받을 돈',[['find','받을 돈 찾기'],['check','지원금 진단 (질문 5개)'],['month','이번 달 꼭 챙길 돈'],['2027','2027년 달라지는 돈'],['benefits','마감 임박 혜택'],['deadlines','신고·신청 마감 달력'],['hidden','잠자는 내 돈 찾기'],['life','인생 이벤트별 받을 돈'],['record','받은 돈 기록장'],['scam','사칭 문자 확인'],['links','공식 사이트 바로가기']]],
 ['일하는 곳별',[['biz','소상공인 지원금'],['gongmu','공무원 월급 달력'],['gpay','공무원 봉급표'],['military','군인·사회복무요원'],['c-soldier-pay','병사 월급·적금']]],
 ['이자 받기',[['rates','예금·적금 금리 비교'],['c-deposit','예금 이자 계산'],['c-savings','적금 이자 계산']]],
 ['자주 쓰는 계산기',[['c-salary','연봉 실수령액'],['salary-table','연봉별 실수령액표'],['c-severance','퇴직금'],['c-unemployment','실업급여'],['c-freelance','3.3% 프리랜서'],['c-weekly-rest','주휴수당'],['calc','계산기 전체 보기']]],
 ['로또',[['lotto','이번 회차 당첨번호'],['all','지난 회차 전체'],['lmap','1등 판매점 지도'],['c-lotto-tax','당첨금 세금 계산']]],
 ['연금복권',[['pension','이번 회차 당첨번호'],['penall','지난 회차 전체'],['c-pension-tax','연금복권 세금 계산']]],
 ['정보',[['guide','돈 정보 글 전체']]]];
const SNICO={military:'<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8-4.3-4.1 5.9-.9z"/>',scam:'<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/><path d="M12 8v4M12 15.5h.01"/>',rates:'<path d="M4 20h16M7 16v-4M12 16V8M17 16v-7"/>','c-deposit':FICO.low,'c-savings':'<path d="M5 11c0-3 3-5.5 7-5.5s7 2.5 7 5.5-1.5 4-3 5v3h-3v-1.5h-2V19H8v-3c-1.5-1-3-2-3-5z"/><path d="M16 9.5h.01"/>',find:FICO.jobless,check:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 13l2 2 4-4"/>',month:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>','2027':'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M12 13v5M9.5 15.5h5"/>',benefits:'<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9c2 0 6 .5 6-1.5S14 5 12 9z"/>',deadlines:'<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 1.5M9 3h6"/>',hidden:'<path d="M4 7.5A1.5 1.5 0 0 1 5.5 6H18v3"/><rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M15.5 14.5h1.5"/>',life:'<path d="M5 19c4-1 4-6 7-7s3-6 7-7"/><circle cx="5" cy="19" r="1.5"/><circle cx="19" cy="5" r="1.5"/>',record:'<path d="M6 4h11a1 1 0 0 1 1 1v15H7a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1z"/><path d="M5 18a2 2 0 0 1 2-2h11M9 8h6"/>',links:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',biz:FICO.self,gongmu:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M8.5 14h3M8.5 17h6"/>',gpay:'<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M3.5 10h17M3.5 14.5h17M9 5v14M14.5 5v14"/>','c-soldier-pay':'<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>','c-salary':FICO.worker,'salary-table':'<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M3.5 10h17M3.5 14.5h17M10 5v14"/>','c-severance':'<path d="M4 8l8-4 8 4-8 4z"/><path d="M4 8v8l8 4 8-4V8M12 12v8"/>','c-unemployment':FICO.jobless,'c-freelance':FICO.freelance,'c-weekly-rest':FICO.parttime,calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18.5h8"/>',lotto:'<circle cx="8" cy="9" r="4"/><circle cx="16" cy="9" r="4"/><circle cx="12" cy="16" r="4"/>',all:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',lmap:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>','c-lotto-tax':'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',pension:'<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10"/>',penall:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>','c-pension-tax':'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',guide:'<path d="M4 5.5C6 4.5 9 4.5 12 6c3-1.5 6-1.5 8-.5V19c-2-1-5-1-8 .5-3-1.5-6-1.5-8-.5z"/><path d="M12 6v13.5"/>'};
const snico=k=>SNICO[k]?`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SNICO[k]}</svg>`:'';
let snavOpen={};try{snavOpen=JSON.parse(localStorage.getItem('gd-snav')||'{}')}catch(e){}
function snavTg(i,o){snavOpen[i]=o?1:0;try{localStorage.setItem('gd-snav',JSON.stringify(snavOpen))}catch(e){}}
function snavHtml(t,force){if(!force&&t!='find'&&t!='lotto')return '';const on=cur.startsWith('n-')?'find':cur.startsWith('l-')?'life':cur.startsWith('draw')?'lotto':cur;
 return `<nav class="cside snav" aria-label="전체 메뉴">${SNAV.map(([h,xs],i)=>{const items=xs.filter(([k])=>!k.startsWith('c-')||ALLC().some(c=>'c-'+c.id==k)),here=items.some(([k])=>k==on),op=snavOpen[i]!=null?(snavOpen[i]||here):here||i==0&&t=='find';
  return `<details class="sng"${op?' open':''} ontoggle="window.snavTg&&snavTg(${i},this.open)"><summary>${h}<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></summary>${items.map(([k,l])=>A(k,k==on?'on':'',snico(k)+`<span>${l}</span>`)).join('')}</details>`}).join('')}</nav>`}
function snavClose(){try{document.body.classList.remove('navo')}catch(e){}}
// 계산기 외 화면: 맨 바깥 h2 로 시작하는 구역을 흰 카드로 감싼다 (계산기와 같은 모양)
function cardify(h){const fi=h.indexOf('<div class="ad-slot" id="ad-foot"');const body=fi<0?h:h.slice(0,fi),tail=fi<0?'':h.slice(fi);
 const re=/<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g,VOID=/^(input|img|br|hr|meta|link|source|wbr)$/i;let m,d=0,cuts=[];
 while((m=re.exec(body))){if(m[1]){d--;continue}if(m[4]||VOID.test(m[2]))continue;if(d==0&&m[2].toLowerCase()=='h2')cuts.push(m.index);d++}
 if(!cuts.length)return h;let out=body.slice(0,cuts[0]);
 cuts.forEach((c,i)=>{out+=`<section class="cardx psec">${body.slice(c,cuts[i+1]??body.length)}</section>`});return out+tail}
function view(){let v=view0();if(!cur.startsWith('c-')&&cur!='home'&&!cur.startsWith('b-')&&!PAGES[cur])v=cardify(v);
 if(cur=='guide')v=v.replace('<div id="bl">','<div id="bl" class="cardx plist">');
 if(cur.startsWith('b-'))v=v.replace('<article class="art"','<article class="art cardx"');
 if(PAGES[cur])v=v.replace('<div class="art">','<div class="art cardx">');
 if(tabOf(cur)=='lotto')v=v.replace('<div class="ad-slot"',LOTNOTE+'<div class="ad-slot"');
 const sn=!cur.startsWith('c-')&&cur!='home'?snavHtml(tabOf(cur)):'';if(sn)return `<div class="cv sv">${sn}<div class="snbg" onclick="snavClose()"></div><div class="cvm">${v}</div></div>`;
 // 홈·계산기·글 화면도 휴대폰에서는 같은 ☰ 메뉴(서랍)를 쓴다. PC 에서는 숨김
 return v+snavHtml(tabOf(cur),1).replace('class="cside snav"','class="cside snav mo"')+'<div class="snbg" onclick="snavClose()"></div>'}
function view0(){return cur.startsWith('c-')?calcView(cur.slice(2)):cur.startsWith('b-')?bpost(cur.slice(2)):cur.startsWith('l-')?lifePage(cur.slice(2)):cur.startsWith('n-')?benPage(cur.slice(2)):cur=='all'?allDraws():cur=='lmap'?lottoMap():cur=='penall'?penAll():cur.startsWith('draw')?draw(+cur.slice(4)):PAGES[cur]?`<h1 class="h1">${PAGES[cur][0]}</h1><div class="art">${PAGES[cur][1]}</div>`+foot:({home,calc:calcList,lotto,guide,pension,find:findPage,month:monthPage,'2027':y27Page,biz:bizPage,gongmu:gmPage,military:milPage,gpay:gpPage,'salary-table':salTablePage,rates:ratesPage,scam:scamPage,check:checkPage,benefits:benefitsPage,life:lifeIdx,deadlines:deadlinesPage,hidden:hiddenPage,record:recordPage,links:linksPage}[cur]||home)()}
// 꼭 필요한 칸이 비었거나 0이면 이상한 결과(0원, 마이너스) 대신 무엇을 넣을지 알려 준다
const NEED={'bonus-tax':[['bonus','성과급을 넣어 주세요'],['monthly','평소 월급을 넣어 주세요']],'salary-raise':[['before','지금 연봉을 넣어 주세요'],['after','바뀐 연봉을 넣어 주세요',v=>v.mode!='p'],['rate','인상률을 넣어 주세요',v=>v.mode=='p']],'maternity-pay':[['w','월 통상임금을 넣어 주세요']],salary:[['annual','연봉을 넣어 주세요',v=>v.mode!='m'],['monthly','월급을 넣어 주세요',v=>v.mode=='m']],'salary-compare':[['annualA','A사 연봉을 넣어 주세요'],['annualB','B사 연봉을 넣어 주세요']],insurance:[['monthly','월급을 넣어 주세요']],
 'annual-leave':[['hourlyWage','시급을 넣어 주세요'],['unusedDays','남은 연차 일수를 넣어 주세요']],'weekly-rest':[['hourly','시급을 넣어 주세요']],'tax-refund':[['netIncome','작년 총소득을 넣어 주세요']],
 'labor-cost':[['monthlyWage','직원 월급을 넣어 주세요']],'minwage-check':[['monthlyPay','월급을 넣어 주세요',v=>(v.mode||'month')=='month'],['hourly','시급을 넣어 주세요',v=>v.mode=='hour']],
 'daily-worker-tax':[['dailyWage','일당을 넣어 주세요']],'card-fee':[['amount','결제 금액을 넣어 주세요']],parttime:[['hourly','시급을 넣어 주세요',v=>(v.mode||'hour')=='hour'],['daily','일당을 넣어 주세요',v=>v.mode=='day']],
 percent:[['a','A에 숫자를 넣어 주세요']]};
calcs.forEach(c=>{const nd=NEED[c.id];if(!nd)return;const run=c.run;c.run=function(v){v=v||{};for(const [k,msg,when] of nd)if((!when||when(v))&&!(+v[k]>0))return{main:msg,sub:[],related:[]};return run.call(this,v)}});
function render(){snavClose();document.getElementById('tabs').innerHTML=tabsHtml();
 const v=view();if(!(cur.startsWith('b-')&&window.__PRE))document.getElementById('app').innerHTML=v;if(cur.startsWith('c-'))runC(cur.slice(2));if(cur=='rates')rtLoad();if(cur=='find')gvLoad();tick()}
function nextAt(dow,h,m){const now=new Date,k=new Date(now.getTime()+(now.getTimezoneOffset()+540)*6e4),t=new Date(k);t.setDate(k.getDate()+((dow-k.getDay()+7)%7));t.setHours(h,m,0,0);if(t<k)t.setDate(t.getDate()+7);const s=Math.floor((t-k)/1e3),p=x=>String(x).padStart(2,'0');return `${Math.floor(s/86400)}일 ${p(Math.floor(s%86400/3600))}:${p(Math.floor(s%3600/60))}:${p(s%60)}`}
function tick(){const lt=nextAt(6,20,35),pt=nextAt(4,19,5),set=(i,v)=>{const e=document.getElementById(i);if(e)e.textContent=v};set('cd',lt);set('cdp',pt)}
if(!window.__PRERENDER){if(cur=='check')dqLoad();setInterval(tick,1000);render();hdrInit()}
