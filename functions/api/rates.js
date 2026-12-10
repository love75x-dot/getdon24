// /api/rates — 금융감독원 금융상품한눈에 오픈API 실시간 중계 (Cloudflare Pages Function)
// - 약관 제9조: 실시간 연동만 허용, 복제·저장 금지 → 받아서 바로 돌려주고 어디에도 저장하지 않는다 (Cache-Control: no-store)
// - 인증키는 Cloudflare Pages 비밀 값 FSS_API_KEY 에서만 읽는다. 코드·화면에 절대 쓰지 않는다.
// - 쓰는 항목만 추려서 보낸다. 값은 바꾸지 않는다.
const SVC = { deposit: 'depositProductsSearch', saving: 'savingProductsSearch' };
const GRP = new Set(['020000', '030300']);

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  const kind = SVC[u.searchParams.get('kind')] ? u.searchParams.get('kind') : 'deposit';
  const grp = GRP.has(u.searchParams.get('grp')) ? u.searchParams.get('grp') : '020000';
  const out = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  if (!env.FSS_API_KEY) return out({ ok: false, msg: '준비 중이에요' }, 503);
  const base = [], opts = [];
  try {
    for (let page = 1; page <= 20; page++) {
      const r = await fetch(`http://finlife.fss.or.kr/finlifeapi/${SVC[kind]}.json?auth=${encodeURIComponent(env.FSS_API_KEY)}&topFinGrpNo=${grp}&pageNo=${page}`, { cf: { cacheTtl: 0, cacheEverything: false } });
      const j = (await r.json()).result || {};
      if (j.err_cd && j.err_cd !== '000') return out({ ok: false, code: j.err_cd, msg: j.err_cd === '020' ? '오늘 조회 한도를 넘었어요' : '금융감독원 응답 오류' }, 502);
      base.push(...(j.baseList || []));
      opts.push(...(j.optionList || []));
      if (page >= (+j.max_page_no || 1)) break;
    }
  } catch (e) {
    return out({ ok: false, msg: '금융감독원 연결 실패' }, 502);
  }
  const byP = new Map();
  for (const o of opts) {
    const k = o.fin_co_no + '|' + o.fin_prdt_cd;
    if (!byP.has(k)) byP.set(k, []);
    byP.get(k).push({ t: +o.save_trm, r: o.intr_rate == null ? null : +o.intr_rate, r2: o.intr_rate2 == null ? null : +o.intr_rate2, ty: o.intr_rate_type, rsv: o.rsrv_type_nm || '' });
  }
  const items = base.map((b) => ({ co: b.kor_co_nm, nm: b.fin_prdt_nm, way: b.join_way, cnd: b.spcl_cnd, mem: b.join_member, deny: b.join_deny, lim: b.max_limit, note: b.etc_note, dm: b.dcls_month, o: byP.get(b.fin_co_no + '|' + b.fin_prdt_cd) || [] }));
  return out({ ok: true, kind, grp, items });
}
