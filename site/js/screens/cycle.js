// 🔄 부동산 시장 사이클 — 거래량·가격·신고가·금리·M2로 지금 국면을 봐요
import { esc } from '../format.js';
import { renderCompare } from './compare.js';

const REG = { seoul: '서울', gyeonggi: '경기', incheon: '인천' };
const COL = { seoul: '#C8553D', gyeonggi: '#1B8A6B', incheon: '#B58B2A' };

// 기준금리 변경 (적용 월) — 2026년은 7월 2.75%, 8월 3.00%, 10월 동결, 11월 26일 3.25%
const RATE_CHG = [['2017-01', 1.25], ['2017-11', 1.5], ['2018-11', 1.75], ['2019-07', 1.5], ['2019-10', 1.25], ['2020-03', 0.75], ['2020-05', 0.5],
  ['2021-08', 0.75], ['2021-11', 1], ['2022-01', 1.25], ['2022-04', 1.5], ['2022-05', 1.75], ['2022-07', 2.25], ['2022-08', 2.5], ['2022-10', 3],
  ['2022-11', 3.25], ['2023-01', 3.5], ['2024-10', 3.25], ['2024-11', 3], ['2025-02', 2.75], ['2025-05', 2.5], ['2026-07', 2.75], ['2026-08', 3], ['2026-11', 3.25]];

// 직접 넣은 숫자: KB 주택 평균 매매가(매년 1월, 억) · M2(조, 평잔, 1월)
const YRS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
const KB = { 서울: [4.9, 5.3, 5.8, 6.4, 6.8, 8.0, 9.1, 9.2, 9.0, 9.6, 11.2], 수도권: [3.7, 3.9, 4.2, 4.4, 4.7, 5.5, 6.5, 6.4, 6.2, 6.4, 7.1],
  경기: [3.1, 3.2, 3.3, 3.4, 3.5, 4.2, 5.2, 5.1, 4.9, 5.0, 5.3], 인천: [2.1, 2.2, 2.3, 2.3, 2.3, 2.6, 3.3, 3.4, 3.3, 3.4, 3.4] };
const M2 = [2250, 2396, 2551, 2725.5, 2944, 3242, 3653.4, 3803.4, 3920.9, 4203.6, 4560.6];
const KBC = { 서울: '#C8553D', 수도권: '#B58B2A', 경기: '#1B8A6B', 인천: '#7A5AA8' };

let DATA = null;
async function load() {
  if (DATA) return DATA;
  try { const r = await fetch(new URL('../data/real/cycle.json', import.meta.url)); DATA = r.ok ? await r.json() : null; } catch { DATA = null; }
  return DATA;
}

// 국면: 6개월 거래량 변화 × 6개월 가격 변화 (벌집 순환 모형)
export const PHASE = {
  up1: ['🌱', '상승 초입', '거래가 늘면서 값도 오르는 중', 'g'],
  up2: ['🔥', '상승 후반', '값은 오르는데 거래는 줄기 시작', 'y'],
  top: ['⛰', '꺾이는 구간', '거래가 줄고 값은 제자리', 'y'],
  down: ['🧊', '하락', '거래도 값도 같이 빠지는 중', 'b'],
  bot1: ['🔍', '바닥 탐색', '값은 빠지는데 거래가 먼저 살아남', 'b'],
  bot2: ['🌤', '바닥 다지기', '거래가 늘고 값은 제자리', 'g'],
};
export function phaseOf(vc, pc) {
  if (pc > 0.01) return vc >= 0 ? 'up1' : 'up2';
  if (pc < -0.01) return vc < 0 ? 'down' : 'bot1';
  return vc < 0 ? 'top' : 'bot2';
}
function series(d, reg) {
  const r = d[reg], M = d.months, out = [];
  const last = M.length - 3; // 마지막 두 달은 신고(30일)가 덜 됨 → 제외
  for (let t = 11; t <= last; t++) {
    const v6 = r.vol.slice(t - 5, t + 1).reduce((a, b) => a + b, 0), v6p = r.vol.slice(t - 11, t - 5).reduce((a, b) => a + b, 0);
    if (r.idx[t] == null || r.idx[t - 6] == null) continue;
    const vc = v6 / v6p - 1, pc = r.idx[t] / r.idx[t - 6] - 1;
    out.push({ m: M[t], vc, pc, ph: phaseOf(vc, pc) });
  }
  return out;
}

// ── 작은 SVG 차트 도구 ──
export function lineChart(sets, labels, { h = 170, unit = '', ref = null, step = false, fmt = v => v } = {}) {
  const W = 340, L = 34, R = 8, T = 10, B = 20;
  const all = sets.flatMap(s => s.data).filter(v => v != null).concat(ref != null ? [ref] : []);
  let mx = Math.max(...all), mn = Math.min(...all); const pad = (mx - mn) * 0.08 || 1; mx += pad; mn -= pad;
  const x = i => L + (i / (labels.length - 1)) * (W - L - R), y = v => T + (1 - (v - mn) / (mx - mn)) * (h - T - B);
  const path = d => { let s = '', pen = false; d.forEach((v, i) => { if (v == null) { pen = false; return; } if (step && pen) s += `H${x(i).toFixed(1)}`; s += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`; pen = true; }); return s; };
  const ticks = [mn + pad, (mn + mx) / 2, mx - pad].map(v => `<text x="${L - 4}" y="${y(v) + 4}" class="axis" text-anchor="end">${fmt(Math.round(v * 10) / 10)}${unit}</text><line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="gl"/>`).join('');
  const yrs = labels.map((l, i) => [l, i]).filter(([l], i) => i === 0 || String(l).slice(0, 4) !== String(labels[i - 1]).slice(0, 4)).filter((_, k, a) => a.length < 8 || k % 2 === 0)
    .map(([l, i]) => `<text x="${x(i)}" y="${h - 4}" class="axis" text-anchor="middle">'${String(l).slice(2, 4)}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${h}" class="cchart">${ticks}${ref != null ? `<line x1="${L}" x2="${W - R}" y1="${y(ref)}" y2="${y(ref)}" class="ref"/>` : ''}
    ${sets.map(s => `<path d="${path(s.data)}" fill="none" stroke="${s.color}" stroke-width="${s.w || 2}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''} stroke-linejoin="round"/>`).join('')}${yrs}</svg>`;
}
function bars(data, labels, color, avg) {
  const W = 340, h = 130, L = 34, R = 8, T = 8, B = 18, mx = Math.max(...data) * 1.05;
  const bw = (W - L - R) / data.length;
  const y = v => T + (1 - v / mx) * (h - T - B);
  const yrs = labels.map((l, i) => (l.endsWith('-01') && (+l.slice(0, 4)) % 2 === 1 ? `<text x="${L + i * bw}" y="${h - 4}" class="axis">'${l.slice(2, 4)}</text>` : '')).join('');
  return `<svg viewBox="0 0 ${W} ${h}" class="cchart">
    ${data.map((v, i) => `<rect x="${(L + i * bw).toFixed(1)}" y="${y(v).toFixed(1)}" width="${Math.max(1, bw - 0.6).toFixed(1)}" height="${(h - B - y(v)).toFixed(1)}" fill="${color}" opacity="${i >= data.length - 2 ? 0.35 : 0.85}"/>`).join('')}
    <line x1="${L}" x2="${W - R}" y1="${y(avg)}" y2="${y(avg)}" class="ref"/><text x="${W - R}" y="${y(avg) - 4}" class="axis halo" text-anchor="end">10년 평균 ${Math.round(avg).toLocaleString()}</text>
    <text x="${L - 4}" y="${y(mx / 1.05) + 4}" class="axis" text-anchor="end">${Math.round(mx / 1.05 / 1000)}천</text>${yrs}</svg>`;
}
function honeycomb(pts, color) {
  const W = 340, H = 240, c = 170, m = H / 2;
  const sx = v => c + Math.max(-1, Math.min(1, v / 0.8)) * 140, sy = v => m - Math.max(-1, Math.min(1, v / 0.12)) * 88;
  const tail = pts.slice(-18);
  const quad = [[W - 70, 18, '🌱 상승 초입'], [70, 18, '🔥 상승 후반'], [70, H - 10, '🧊 하락'], [W - 70, H - 10, '🔍 바닥 탐색']]
    .map(([x, y, t]) => `<text x="${x}" y="${y}" class="qlab" text-anchor="middle">${t}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="cchart hc">
    <line x1="10" x2="${W - 10}" y1="${m}" y2="${m}" class="ax0"/><line x1="${c}" x2="${c}" y1="26" y2="${H - 22}" class="ax0"/>
    <text x="${W - 12}" y="${m - 6}" class="axis" text-anchor="end">거래 ↑</text><text x="14" y="${m - 6}" class="axis">거래 ↓</text>
    <text x="${c + 6}" y="36" class="axis">값 ↑</text><text x="${c + 6}" y="${H - 26}" class="axis">값 ↓</text>${quad}
    <polyline points="${tail.map(p => `${sx(p.vc).toFixed(1)},${sy(p.pc).toFixed(1)}`).join(' ')}" fill="none" stroke="${color}" stroke-width="1.6" opacity=".6"/>
    ${tail.map((p, i) => `<circle cx="${sx(p.vc).toFixed(1)}" cy="${sy(p.pc).toFixed(1)}" r="${i === tail.length - 1 ? 7 : 2.6}" fill="${color}" ${i === tail.length - 1 ? 'stroke="#fff" stroke-width="2"' : `opacity="${0.3 + 0.7 * i / tail.length}"`}/>`).join('')}
    <text x="${sx(tail[0].vc)}" y="${sy(tail[0].pc) - 8}" class="axis" text-anchor="middle">${tail[0].m.slice(2).replace('-', '.')}</text>
    <text x="${sx(tail.at(-1).vc)}" y="${sy(tail.at(-1).pc) - 12}" class="qlab now" text-anchor="middle">지금</text></svg>`;
}
export const legend = items => `<div class="clg">${items.map(([t, c, dash]) => `<span><i style="${dash ? `border-top:3px dashed ${c};background:none` : `background:${c}`}"></i>${t}</span>`).join('')}</div>`;
export const pct = (v, d = 0) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(d)}%`;

const TABS = `<div class="seg ctabs">TABBTN</div>`;
const tabBar = tab => TABS.replace('TABBTN', [['all', '🔄 전체 사이클'], ['cmp', '🏘 동네 비교']].map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-ctab="${k}">${l}</button>`).join(''));
function bindTabs(root, nav) { root.querySelectorAll('[data-ctab]').forEach(b => (b.onclick = () => nav.setCycleTab(b.dataset.ctab))); }

export async function renderCycle(root, { reg = 'seoul', tab = 'all', cmp }, nav) {
  if (tab === 'cmp') {
    if (!root.querySelector('.screen.cmp')) {
      root.innerHTML = `<section class="screen cycle cmp"><div class="page-head"><h1>Mr.부동산</h1><p>내 동네와 가고 싶은 동네, 격차가 벌어지나 좁혀지나</p></div>${tabBar('cmp')}<div class="cmp-body"><p class="note center">불러오는 중…</p></div></section>`;
      bindTabs(root, nav);
    }
    await renderCompare(root, cmp, nav);
    return;
  }
  root.innerHTML = '<section class="screen cycle"><p class="note center">불러오는 중…</p></section>';
  const d = await load();
  if (!d) { root.innerHTML = '<section class="screen cycle"><p class="note center">사이클 데이터가 없어요.</p></section>'; return; }
  const M = d.months, r = d[reg], pts = series(d, reg), now = pts.at(-1), ph = PHASE[now.ph];
  const all = Object.keys(REG).map(k => { const p = series(d, k).at(-1); return { k, p, ph: PHASE[p.ph] }; });
  const vAvg = r.vol.slice(0, -2).reduce((a, b) => a + b, 0) / (r.vol.length - 2);
  const v6 = r.vol.slice(-8, -2).reduce((a, b) => a + b, 0) / 6;
  const hiNow = r.high.slice(-8, -2).filter(v => v != null), hiAvg = r.high.filter(v => v != null);
  const hiN = hiNow.reduce((a, b) => a + b, 0) / hiNow.length, hiA = hiAvg.reduce((a, b) => a + b, 0) / hiAvg.length;
  let rate = []; let cur = 1.25; const rm = Object.fromEntries(RATE_CHG); M.forEach(m => { if (rm[m] != null) cur = rm[m]; rate.push(cur); });
  const yoy = r.idx.at(-3) / r.idx.at(-15) - 1;
  const m2i = M2.map(v => (v / M2[0]) * 100);

  // 신호등: 지표별로 지금이 과열/중립/식음 중 어디인지
  const sig = [
    ['거래량', v6 / vAvg, v6 / vAvg > 1.2 ? 'hot' : v6 / vAvg < 0.7 ? 'cold' : 'mid', `최근 6개월 평균이 10년 평균의 ${Math.round(v6 / vAvg * 100)}%`],
    ['가격 1년', yoy, yoy > 0.1 ? 'hot' : yoy < -0.03 ? 'cold' : 'mid', `같은 단지 기준 1년 ${pct(yoy, 1)}`],
    ['신고가 비중', hiN, hiN > hiA * 1.4 ? 'hot' : hiN < hiA * 0.6 ? 'cold' : 'mid', `최근 ${hiN.toFixed(0)}% · 10년 평균 ${hiA.toFixed(0)}%`],
    ['기준금리', rate.at(-1), rate.at(-1) > rate.at(-13) ? 'cold' : rate.at(-1) < rate.at(-13) ? 'hot' : 'mid', `${rate.at(-1).toFixed(2)}% · 1년 전 ${rate.at(-13).toFixed(2)}%`],
  ];
  const SIG = { hot: ['🔥', '뜨거움'], mid: ['🌤', '보통'], cold: ['🧊', '차가움'] };

  root.innerHTML = `
    <section class="screen cycle">
      <div class="page-head"><h1>Mr.부동산</h1><p>거래량·가격·금리로 지금 시장이 어디쯤인지</p></div>
      ${tabBar('all')}
      <div class="seg rtabs">${Object.entries(REG).map(([k, l]) => `<button class="${k === reg ? 'on' : ''}" data-reg="${k}">${l}</button>`).join('')}</div>

      <div class="card phase ${ph[3]}">
        <p class="ph-k">${REG[reg]} 아파트 · ${now.m.replace('-', '년 ')}월 기준</p>
        <p class="ph-n">${ph[0]} ${ph[1]}</p>
        <p class="ph-s">${ph[2]} · 6개월 거래 ${pct(now.vc)} · 값 ${pct(now.pc, 1)}</p>
        <div class="ph-all">${all.map(a => `<span class="${a.k === reg ? 'on' : ''}">${REG[a.k]} ${a.ph[0]} ${a.ph[1]}</span>`).join('')}</div>
      </div>

      <div class="card"><h3>🐝 벌집 순환 모형 <small>최근 18개월 궤적</small></h3>
        ${honeycomb(pts, COL[reg])}
        <p class="note">거래량이 값보다 먼저 움직여요. 점이 시계 반대 방향(오른쪽 위 → 왼쪽 위 → 왼쪽 아래 → 오른쪽 아래)으로 돌면 한 사이클이에요. 가로 = 6개월 거래량 변화, 세로 = 6개월 가격 변화.</p></div>

      <div class="card"><h3>🚦 지금 신호</h3>
        <div class="sig">${sig.map(([k, , s, t]) => `<div class="${s}"><b>${SIG[s][0]} ${k}</b><span>${SIG[s][1]}</span><small>${t}</small></div>`).join('')}</div></div>

      <div class="card"><h3>① 거래량 <small>선행 지표 · 월별 매매 건수</small></h3>
        ${bars(r.vol, M, COL[reg], vAvg)}
        <p class="note">거래가 10년 평균을 넘어 늘면 값이 따라 오르고, 값이 오르는데 거래가 줄면 꼭지 신호인 경우가 많아요. 흐린 막대 = 아직 신고 덜 된 최근 달.</p></div>

      <div class="card"><h3>② 같은 단지 가격 지수 <small>2017.1 = 100</small></h3>
        ${legend(Object.keys(REG).map(k => [REG[k], COL[k]]))}
        ${lineChart(Object.keys(REG).map(k => ({ data: d[k].idx.slice(0, -2), color: COL[k], w: k === reg ? 3 : 1.6 })), M.slice(0, -2), { ref: 100 })}
        <p class="note">같은 단지·같은 평형끼리 비교해서, 비싼 단지 거래가 몰린 달에 평균이 튀는 착시를 줄였어요.</p></div>

      <div class="card"><h3>③ 신고가 비중 <small>그 단지·평형 최고가 이상 거래 비율</small></h3>
        ${lineChart([{ data: r.high.slice(0, -2), color: COL[reg] }], M.slice(0, -2), { ref: hiA, unit: '%' })}
        <p class="note">점선 = 10년 평균. 신고가가 평균의 1.5배를 넘으면 매수 심리가 뜨거운 구간, 평균의 절반 아래면 식은 구간이에요.</p></div>

      <div class="card"><h3>④ 기준금리 <small>한국은행 · %</small></h3>
        ${lineChart([{ data: rate, color: '#24684d', w: 2.5 }], M, { step: true, unit: '%', fmt: v => v.toFixed(1) })}
        <p class="note">금리가 내려가기 시작하면 6~12개월 뒤 거래가 살아나는 경우가 많았어요(2019·2020, 2024~25). 2026년 7·8·11월에 올라 3.25%.</p></div>

      <div class="card"><h3>⑤ 통화량(M2) vs 집값 <small>2016.1 = 100 · 연 1회</small></h3>
        ${legend([...Object.keys(KB).map(k => [k, KBC[k]]), ['M2', '#223b31', true]])}
        ${lineChart([...Object.entries(KB).map(([k, v]) => ({ data: v.map(x => (x / v[0]) * 100), color: KBC[k], w: 2 })), { data: m2i, color: '#223b31', w: 3.5, dash: '7 5' }], YRS.map(String), { ref: 100 })}
        <h4>M2 대비 집값 (지역 지수 ÷ M2 지수 × 100)</h4>
        ${lineChart(Object.entries(KB).map(([k, v]) => ({ data: v.map((x, i) => (x / v[0]) * 100 / m2i[i] * 100), color: KBC[k], w: 2 })), YRS.map(String), { ref: 100, h: 150 })}
        <p class="note">100 위 = 돈 풀린 것보다 더 오름(비싸짐), 아래 = 덜 오름. 2026년 서울 113 · 수도권 95 · 경기 84 · 인천 80. KB 전체 주택 평균가(매년 1월)와 한국은행 M2(2026년은 구M2) 기준, 직접 넣은 숫자.</p></div>

      <div class="card todo"><h3>🧩 다음에 붙일 지표</h3>
        <ul>
          <li><b>전세가율</b> (매매가 대비 전세가) — 높아지면 갭이 줄어 매수 전환이 쉬워져요. <em>공공데이터포털에서 "아파트 전월세 실거래가" 활용신청만 하면 지금 키로 바로 받을 수 있어요.</em></li>
          <li><b>입주 물량</b> — 2~3년 뒤 공급. 입주가 몰리는 해엔 전세가·매매가가 눌려요.</li>
          <li><b>미분양</b> — 늘면 하락, 줄면 바닥 신호. 특히 "준공 후 미분양".</li>
          <li><b>주택구입부담지수·PIR</b> — 소득 대비 집값. 역대 고점 근처면 더 오르기 어려워요.</li>
          <li><b>가계대출 증가율·주담대 금리</b> — 대출 규제·금리가 실제 돈줄을 얼마나 조이는지.</li>
        </ul>
        <p class="note">입주·미분양·부담지수는 한국부동산원·국토부·주택금융공사 자료라 키를 따로 받아야 해요.</p></div>

      <div class="card h-links"><h3>공식 정보 확인</h3>
        <div class="h-list-row"><a href="https://rt.molit.go.kr/" target="_blank" rel="noopener">국토교통부 실거래가 공개시스템</a><small>실거래가격 조회</small></div>
        <div class="h-list-row"><a href="https://www.reb.or.kr/r-one/" target="_blank" rel="noopener">한국부동산원 부동산통계정보</a><small>주택가격·전세가격·미분양 통계</small></div>
        <div class="h-list-row"><a href="https://www.bok.or.kr/" target="_blank" rel="noopener">한국은행</a><small>기준금리·M2 등 경제지표</small></div></div>
      <p class="source">출처: 국토교통부 아파트매매 실거래가(해제 제외, ${esc(d.asOf)}까지 · 최근 달은 신고 기한 30일 때문에 덜 집계) · 기준금리 한국은행 · KB·M2는 직접 넣은 숫자</p>
    </section>`;
  root.querySelectorAll('[data-reg]').forEach(b => (b.onclick = () => nav.setCycleReg(b.dataset.reg)));
  bindTabs(root, nav);
}
