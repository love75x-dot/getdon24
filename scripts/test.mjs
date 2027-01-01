// 저장된 데이터가 업데이트 스크립트의 검증 규칙을 모두 통과하는지 확인한다.
//   node scripts/test.mjs
import { readFile, readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toDraw, checkDraw } from './update-lotto.mjs';
import { toPension } from './update-pension.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let fail = 0;
const bad = (m) => { fail++; console.error('✗', m); };

// 1) 로또: 모든 회차가 검증 통과 (1~261회는 1등 자동/수동 정보 없음)
const lotto = JSON.parse(await readFile(join(ROOT, 'data/lotto.json'), 'utf8'));
lotto.forEach((d, i) => {
  const why = checkDraw(d, lotto[i - 1]);
  if (why && !(d.round < 262 && why.includes('1억원'))) bad(`로또 ${d.round}회: ${why}`);
});
console.log(`로또 ${lotto.length}회 검사`);

// 2) 공식 응답 형식 → 저장 형식 변환
const raw = { ltEpsd: 1246, ltRflYmd: '20261017', tm1WnNo: 28, tm2WnNo: 16, tm3WnNo: 22, tm4WnNo: 23, tm5WnNo: 24, tm6WnNo: 27, bnsWnNo: 6,
  rnk1WnAmt: 1881025430, rnk1WnNope: 16, rnk2WnAmt: 78376060, rnk2WnNope: 64, rnk3WnAmt: 1497334, rnk3WnNope: 3350, rnk4WnAmt: 50000, rnk4WnNope: 155108, rnk5WnAmt: 5000, rnk5WnNope: 2608922,
  winType1: 11, winType2: 4, winType3: 1, rlvtEpsdSumNtslAmt: 60928553620 };
const conv = toDraw(raw);
const d1246 = lotto.find((d) => d.round === 1246); // 변환 확인용 고정 회차 (새 회차가 늘어나도 그대로)
if (JSON.stringify(conv) !== JSON.stringify(d1246)) bad('공식 응답 변환 결과가 저장된 1246회와 달라요');
if (checkDraw({ ...conv, round: 1247, date: '2026-10-24', ranks: conv.ranks.map((r, i) => (i === 4 ? [0, 0] : r)) }, d1246) !== '아직 당첨금 집계 전이에요') bad('집계 전 판별 실패');
if (!checkDraw({ ...conv, numbers: [1, 1, 2, 3, 4, 5] })) bad('중복 번호를 걸러내지 못함');

// 3) 연금복권
const pen = JSON.parse(await readFile(join(ROOT, 'data/pension.json'), 'utf8'));
pen.forEach((p, i) => {
  try { toPension({ psltEpsd: p.round, psltRflYmd: p.date.replace(/-/g, ''), wnBndNo: p.group, wnRnkVl: p.number, bnsRnkVl: p.bonus }); } catch (e) { bad(`연금 ${e.message}`); }
  if (i && p.round !== pen[i - 1].round + 1) bad(`연금 ${p.round}회 앞 회차 누락`);
});
console.log(`연금복권 ${pen.length}회 검사`);

// 4) 판매점 파일
const files = await readdir(join(ROOT, 'data/stores'));
for (const f of files) {
  const { round, stores } = JSON.parse(await readFile(join(ROOT, 'data/stores', f), 'utf8'));
  if (`${round}.json` !== f) bad(`${f} 회차 불일치`);
  const d = lotto.find((x) => x.round === round);
  if (d && stores.length > d.ranks[0][1]) bad(`${round}회 판매점 수가 1등 수보다 많음`);
}
console.log(`판매점 ${files.length}개 회차 검사`);

// 5) 계산기 정답 예시: 숫자가 바뀌면 여기서 걸려요. 값은 공식 표·급여명세서 방식으로 직접 검산한 것.
{
  const vm = await import('node:vm');
  const appJs = await readFile(join(ROOT, 'src/app.js'), 'utf8');
  const wtax = JSON.parse(await readFile(join(ROOT, 'data/wage-tax-2026-03.json'), 'utf8'));
  const DATA = { draws: [], pension: [], places: {}, config: {}, posts: [], support: [], benefits: [], deadlines: [], hidden: { groups: [] }, wtax };
  const ctx = { window: { DATA, __PRERENDER: 1 }, document: { getElementById: () => ({}), addEventListener() {} }, location: { pathname: '/', href: '/', search: '' },
    history: { replaceState() {} }, localStorage: { getItem: () => null, setItem() {} }, setInterval() {}, setTimeout() {}, scrollTo() {}, addEventListener() {},
    console, Date, Math, JSON, Object, Array, String, Number, Set, Map, RegExp, encodeURIComponent, decodeURIComponent, Intl };
  ctx.window.window = ctx.window;
  ctx.window.RATE_YEAR = 2026; // 예시는 2026년 요율로 고정 (아래에서 2027년도 따로 검사)
  vm.createContext(ctx); vm.runInContext(appJs, ctx);
  const run = (id, v) => JSON.parse(vm.runInContext(`JSON.stringify(calcs.find(c=>c.id==${JSON.stringify(id)}).run(${JSON.stringify(v)}))`, ctx));
  const row = (r, label) => (r.sub.find(([a]) => a.startsWith(label)) || [])[1];
  const CASES = [
    // 연봉 4천만원·비과세 20만원·1명: 국민연금 기준소득월액 천원 미만 절사, 보험료 10원 미만 절사, 간이세액표 84,620원
    ['salary', { annual: '4000', nonTaxable: '20', dependents: '1', kids: '0' }, { '국민연금': '148,810원', '건강보험': '112,640원', '장기요양': '14,800원', '고용보험': '28,190원', '소득세': '84,620원', '지방소득세': '8,460원', '월 실수령액': '2,935,813원' }],
    // 간이세액표 예시 (홈택스): 월 350만원, 4명, 자녀 2명 → 3,510원
    ['salary', { annual: '4200', nonTaxable: '0', dependents: '4', kids: '2' }, { '소득세': '3,510원' }],
    ['loan', { p: '100000000', pu: 'y', n: '30', rate: '4.5', how: 'eq' }, { main: '매달 506,685원' }],
    ['savings', { m: '1000000', pu: 'm', n: '12', rate: '3.5', how: 's', tax: 'normal' }, { '세전 이자': '227,500원', '이자소득세': '− 31,850원', '지방소득세': '− 3,180원' }],
    ['deposit', { p: '10000000', pu: 'y', n: '1', rate: '3', how: 's', tax: 'normal' }, { '세후 이자': '253,800원' }],
    ['vat', { mode: 'tot', amt: '1100000' }, { '공급가액': '1,000,000원', '부가세 10%': '100,000원' }],
    ['pyeong', { mode: 'm2', x: '84' }, { '평': '25.41평' }],
    ['age', { birth: '2000-12-01', base: '2026-11-19' }, { '만 나이': '25세' }],
    ['percent', { mode: 'chg', a: '3', b: '4' }, { '변화율': '+33.33%' }],
    // 중개보수: 월세 1,000/50 → 6천만원 × 0.4% = 24만원, 500/30 → 2,600만원 × 0.5% = 13만원, 매매 5억 × 0.4% = 200만원
    ['brokerage', { mode: 'monthly', house: 'home', dep2: '1000', rent: '50' }, { '최대 중개보수': '240,000원' }],
    ['brokerage', { mode: 'monthly', house: 'home', dep2: '500', rent: '30' }, { '최대 중개보수': '130,000원' }],
    ['brokerage', { mode: 'sale', house: 'home', price: '50000' }, { '최대 중개보수': '2,000,000원' }],
    // 자동차세: 1,998cc × 200원 = 399,600원, 교육세 30% 119,880원 (1·2년차)
    ['car-tax', { fuel: 'ice', cc: '1998', year: String(new Date().getFullYear()) }, { '자동차세': '399,600원', '지방교육세': '119,880원' }],
    // HUG: 아파트 보증금 3억·주택 5억·선순위 0 → 부채비율 66.7% → 연 0.107% × 2년 = 642,000원
    ['jeonse-guarantee', { dep: '30000', apt: 'apt', price: '50000', prior: '0', yrs: '2', dc: '0' }, { '보증료 (계약 기간 전체)': '642,000원' }],
    // 청년미래적금 금융위 예시: 월 50만원 × 36 = 1,800만원, 일반형 기여금 108만원, 우대형 216만원
    ['youth-future', { m: '500000', type: '6', rate: '7' }, { '넣은 돈 (36개월)': '18,000,000원', '정부 기여금 (6%)': '+ 1,080,000원' }],
    ['youth-future', { m: '500000', type: '12', rate: '7' }, { '정부 기여금 (12%)': '+ 2,160,000원' }],
    // 퇴사 날짜: 2025-12-15 입사, 2026-12-14 마지막 근무 → 퇴직금 O, 1년 미만 연차 11일, 15일은 하루 더 다녀야
    ['quit-date', { in: '2025-12-15', last: '2026-12-14' }, { main: '퇴직금 대상이에요', '1년 미만 동안 생긴 연차': '11일' }],
    // 육아휴직: 통상임금 300만·12개월 → 250×3 + 200×3 + 160×6(80%=240→상한160) = 2,310만
    ['parental-pay', { mode: 'one', w: '3000000', n: '12', w2: '', n2: '' }, { main: '휴직 기간 합계 23,100,000원' }],
    // 연말정산: 총급여 4천만·본인만·신용 1,200만·체크 300만·연금저축 300만·월세 600만 → 결정세액 0, 간이세액표 추정분 전액 + 지방세 환급
    ['yearend', { g: '4000', fam: '1', ch: '0', ch9: '0', old: '0', birth: '0', mar: '0', cr: '1200', db: '300', mk: '', tr: '', ps: '300', irp: '', rent: '600', ins: '', med1: '', med2: '', paid: '' }, { '과세표준': '22,163,047원', '근로소득세액공제': '− 684,000원', '결정세액 (올해 내야 할 소득세)': '0원' }],
    // 병사: 육군 18개월 = 75만×2 + 90만×6 + 120만×6 + 150만×4 = 2,010만 원, 적금 55만×18 = 990만 + 매칭 990만
    ['soldier-pay', { mil: '18', m: '550000', n: '18', rate: '0' }, { '복무 기간 월급 합계': '20,100,000원', '정부 매칭지원금 (100%)': '+ 9,900,000원', main: '전역할 때 적금 19,800,000원' }],
    ['wage', { from: 'm', amt: '3000000', dh: '8', wd: '5' }, { main: '시급 14,354원', '연봉': '36,000,000원' }],
    ['wage', { from: 'h', amt: '10320', dh: '8', wd: '5' }, { main: '월급 2,156,880원' }],
    ['salary', { annual: '', nonTaxable: '20', dependents: '1', kids: '0' }, { main: '연봉을 넣어 주세요' }],
    // 월급으로 넣기: 세전 월 300만 원 = 연봉 3,600만 원과 같은 결과
    ['salary', { mode: 'm', monthly: '300', nonTaxable: '20', dependents: '1', kids: '0' }, { '월 세전 급여': '3,000,000원' }],
    ['salary', { mode: 'm', monthly: '', nonTaxable: '20', dependents: '1', kids: '0' }, { main: '월급을 넣어 주세요' }],
    ['percent', { mode: 'ratio', a: '50000', b: '20' }, { main: '50,000은 20의 250,000%' }],
    ['soldier-pay', { mil: '21', m: '550000', n: '', rate: '0' }, { main: '전역할 때 적금 23,100,000원' }],
    ['soldier-pay', { mil: 's21', m: '', n: '', rate: '0' }, { main: '복무 기간 월급 합계 24,600,000원' }],
    // 프리랜서: 2027.1.1 이후 받는 돈 2.2% (100만 → 소득세 2만·지방 2천), 2026년까지 3.3%
    ['freelance', { yr: '27', contract: '1000000' }, { main: '978,000원 실수령', '소득세 2%': '20,000원' }],
    ['freelance', { yr: '26', contract: '1000000' }, { main: '967,000원 실수령', '지방소득세 0.3%': '3,000원' }],
    // 장려금: 단독 1,700만 → 산정표 635,000원 / 맞벌이 2,000만·자녀 2명 → 2,934,000 + 100만×2 / 홑벌이 3,000만 재산 1.7억↑ → 317,000의 50%
    ['eitc', { hh: 's', inc: '1700', kids: '0', prop: '0' }, { main: '장려금 합계 약 635,000원' }],
    ['eitc', { hh: 'w', inc: '2000', kids: '2', prop: '0' }, { main: '장려금 합계 약 4,934,000원' }],
    ['eitc', { hh: 'h', inc: '3000', kids: '1', prop: '1' }, { '내 근로장려금': '158,500원', '내 자녀장려금 (1명)': '454,500원' }],
    // 국민연금: 2026년부터 40년, 월 300만 → 1.29×(3,193,511+3,000,000)×2÷12 = 1,331,604 → 10원 버림
    ['nps-pension', { start: '2026', yrs: '40', inc: '300', birth: '2000', when: 'n' }, { main: '한 달 약 1,331,600원', '받기 시작하는 나이': '65세 (2065년)' }],
    ['nps-pension', { start: '2026', yrs: '9', inc: '300', birth: '2000', when: 'n' }, { main: '⚠️ 10년이 안 되면 연금 대신 반환일시금을 받아요' }],
    // 성과급: 월급 350만(비과세 20만), 성과급 500만, 12월(지급대상기간 12개월) → (ntsTax(330만+500만/12) − ntsTax(330만)) × 12
    ['bonus-tax', { mode: 'none', bonus: '500', monthly: '350', pm: '12', nonTaxable: '20', dependents: '1', kids: '0' }, { main: '통장에 약 4,309,520원', '소득세': '586,800원', '고용보험 (0.9%)': '45,000원' }],
    ['bonus-tax', { mode: 'set', bonus: '500', monthly: '350', n: '1', nonTaxable: '20', dependents: '1', kids: '0' }, { '소득세': '924,770원' }],
    // 달력 주휴수당(일요일 시작): 2027년 1월 = 12/27~1/2 … 1/24~1/30 5주(1/31은 2월 주). 월~금 4시간, 시급 10,700
    //  → 평균 주 20시간, 하루치 4시간 = 42,800원 × 5주 = 214,000원. 1월 평일 21일 × 4시간 = 84시간 × 10,700 = 898,800원 + 주휴 214,000원
    ['weekly-rest', { mode: 'c', hourly: '10700', ym: '202701', ded: 'none', cal: Array.from({ length: 35 }, (_, i) => (i % 7 >= 1 && i % 7 <= 5 ? 4 : 0)).join(':') }, { main: '이달 주휴수당 214,000원', '이달 월급 (세전)': '1,112,800원' }],
    // 4주 평균: 주마다 21.5·17.5·13·17.5시간(평균 17.375) → 13시간 주도 주휴, 하루치 3.475시간 × 11,000 = 38,225원 × 4주
    ['weekly-rest', { mode: 'c', hourly: '11000', ym: '202701', ded: '22', cal: ':::::::0:8.5:8.5:0:0:4.5:0:0:8.5:4.5:0:0:0:4.5:0:8.5:4.5:0:0:0:0:0:8.5:4.5:0:0:4.5:0' }, { main: '이달 주휴수당 152,900원', '주휴수당': '대상이에요', '4주 1/17~1/23': '13시간 → 38,225원' }],
    // 연봉 인상률: 4,000 → 4,300만 = 7.5%, 실수령 2,935,813 → 3,130,793
    ['salary-raise', { mode: 'r', before: '4000', after: '4300', nonTaxable: '20', dependents: '1' }, { main: '인상률 7.5% · 월 +194,980원', '지금 실수령': '2,935,813원' }],
    // 근무시간: 9~18시, 휴게 법정 최소(1시간), 주 5일
    ['work-hours', { start: '09:00', end: '18:00', brk: 'auto', days: '5' }, { main: '하루 8시간 · 주 40시간', '휴게시간': '1시간 (법정 최소)' }],
    // 출산휴가: 통상임금 300만, 우선지원대상기업, 2026년 상한 220만 → 처음 60일 600만 + 마지막 30일 220만, 고용보험 660만
    ['maternity-pay', { mode: 'one', w: '3000000', size: 'p', yr: '26' }, { main: '출산휴가 동안 합계 8,200,000원', '고용보험': '6,600,000원', '회사': '1,600,000원' }],
    ['maternity-pay', { mode: 'pre', w: '3000000', size: 'l', yr: '26' }, { '마지막 40일': '2,933,330원' }],
    // 연봉 퇴직금 포함(÷13)·원천징수 80%
    ['salary', { mode: 'y', annual: '4000', nonTaxable: '20', dependents: '1', kids: '0', sev: 'inc', wh: '80' }, { '월 세전 급여': '3,076,923원', '소득세 (간이세액표의 80%)': '50,230원' }],
    ['car-tax', { fuel: 'ev', year: String(new Date().getFullYear()) }, { '1년 합계': '130,000원' }],
  ];
  for (const [id, v, exp] of CASES) {
    const r = run(id, v);
    for (const [k, want] of Object.entries(exp)) {
      const got = k === 'main' ? r.main : row(r, k);
      if (got !== want) bad(`${id} ${k}: ${got} (예상 ${want})`);
    }
  }
  const wage = vm.runInContext(`Math.round(RATES.minimumWage*209)`, ctx);
  if (wage !== 2156880) bad(`최저임금 월 환산 ${wage}`);
  console.log(`계산기 예시 ${CASES.length}건 검사`);
  // 2027년 요율: 국민연금 5%, 건강보험 3.595%, 장기요양 건보료의 13.90%, 고용보험 1.0%, 최저임금 10,700원
  const ctx7 = { ...ctx, window: { ...ctx.window, RATE_YEAR: 2027 } }; ctx7.window.window = ctx7.window;
  vm.createContext(ctx7); vm.runInContext(appJs, ctx7);
  const r7 = JSON.parse(vm.runInContext(`JSON.stringify(calcs.find(c=>c.id=='salary').run({annual:'4000',nonTaxable:'20',dependents:'1',kids:'0'}))`, ctx7));
  const exp7 = { '국민연금': '156,650원', '건강보험': '112,640원', '장기요양': '15,650원', '고용보험': '31,330원' };
  for (const [k, want] of Object.entries(exp7)) { const got = (r7.sub.find(([a]) => a.startsWith(k)) || [])[1]; if (got !== want) bad(`2027 salary ${k}: ${got} (예상 ${want})`); }
  const w7 = vm.runInContext(`Math.round(RATES.minimumWage*209)`, ctx7); if (w7 !== 2236300) bad(`2027 최저임금 월 환산 ${w7}`);
  console.log('2027년 요율 검사');
}

if (fail) { console.error(`실패 ${fail}건`); process.exit(1); }
console.log('모두 통과');
