// 정부24 「대한민국 공공서비스(혜택) 정보」(행정안전부, 공공데이터포털 15113968)에서 혜택 전체 목록을 받아 data/gov24/services.json 에 저장
//   GOV24_API_KEY=... node scripts/update-gov24.mjs
// - API 키는 환경변수로만 받는다 (GitHub Secrets → GOV24_API_KEY). 키가 없으면 아무것도 하지 않고 끝낸다.
// - 금액·조건은 원문을 줄여 쓸 뿐 바꾸지 않는다. 신청은 정부24 원래 페이지(상세조회URL)로 연결한다.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'data/gov24/services.json');
const SAMPLE = join(ROOT, 'data/gov24/sample.json');
const BASE = 'https://api.odcloud.kr/api/gov24/v3';
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

async function getAll(path, key, extra = '') {
  const k = key.includes('%') ? key : encodeURIComponent(key);
  const out = [];
  for (let page = 1; page < 200; page++) {
    const url = `${BASE}/${path}?page=${page}&perPage=1000&returnType=JSON${extra}&serviceKey=${k}`;
    let j;
    for (let t = 0; t < 3; t++) {
      try { const r = await fetch(url); if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 200)}`); j = await r.json(); break; }
      catch (e) { if (t == 2) throw new Error(`${path} ${page}쪽 받기 실패: ${e.message}`); await new Promise((r) => setTimeout(r, 3000)); }
    }
    const rows = j.data || [];
    out.push(...rows);
    if (page == 1) console.log(`${path}: 전체 ${j.totalCount}건`);
    if (!rows.length || out.length >= (j.totalCount || 0)) break;
    await new Promise((r) => setTimeout(r, 300));
  }
  return out;
}

const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
// 신청기한 원문에서 마지막 날짜를 찾는다 (예: "2026.12.31까지", "~ 2026-12-31"). 없으면 ''.
function endOf(s) {
  const ms = [...String(s || '').matchAll(/(20\d\d)\s*[.\-년/]\s*(\d{1,2})\s*[.\-월/]\s*(\d{1,2})/g)];
  if (!ms.length) return '';
  const [, y, m, d] = ms[ms.length - 1];
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

async function main() {
  const key = process.env.GOV24_API_KEY;
  if (!key) { console.log('GOV24_API_KEY 가 없어서 정부24 혜택 수집을 건너뛰어요.'); return; }
  const list = await getAll('serviceList', key);
  const conds = await getAll('supportConditions', key);
  await mkdir(dirname(FILE), { recursive: true });
  if (!list.length) throw new Error('서비스 목록이 비어 있어요. 키가 아직 작동 전이거나 API 형식이 바뀌었는지 확인 필요');
  // 첫 몇 건 원문 모양을 남겨 둔다 (분류 규칙을 맞추는 데 씀, 개인정보 없음)
  await writeFile(SAMPLE, JSON.stringify({ at: TODAY, list: list.slice(0, 3), conds: conds.slice(0, 5), condKeys: [...new Set(conds.flatMap((c) => Object.keys(c)))] }, null, 1) + '\n');
  const cm = new Map(conds.map((c) => [c['서비스ID'], c]));
  const items = list.map((s) => {
    const c = cm.get(s['서비스ID']) || {};
    const ja = Object.fromEntries(Object.entries(c).filter(([k, v]) => /^JA\d+$/.test(k) && v != null && v !== '' && v !== 'N'));
    return {
      id: s['서비스ID'], n: cut(s['서비스명'], 80), p: cut(s['서비스목적요약'], 140), w: cut(s['지원대상'], 220), c: cut(s['지원내용'], 260),
      dl: cut(s['신청기한'], 60), e: endOf(s['신청기한']), ty: s['지원유형'] || '', f: s['서비스분야'] || '', o: s['소관기관명'] || '', ot: s['소관기관유형'] || '',
      u: s['상세조회URL'] || '', ja, m: (s['수정일시'] || '').slice(0, 10),
    };
  }).filter((x) => x.id && x.n && x.u);
  const out = { at: TODAY, src: '행정안전부 대한민국 공공서비스(혜택) 정보 (정부24)', items };
  const txt = JSON.stringify(out) + '\n';
  let prev = ''; try { prev = await readFile(FILE, 'utf8'); } catch {}
  const strip = (t) => t.replace(/"at":"[^"]*",/, '');
  if (strip(prev) == strip(txt)) { console.log('정부24 혜택: 바뀐 내용 없음'); return; }
  await writeFile(FILE, txt);
  console.log(`services.json 저장: ${items.length}건 (${(txt.length / 1e6).toFixed(1)}MB)`);
}

main().catch((e) => {
  console.error('실패:', e.message);
  if (process.env.GITHUB_ACTIONS) console.log(`::error title=update-gov24::${e.message}`);
  process.exit(1);
});
