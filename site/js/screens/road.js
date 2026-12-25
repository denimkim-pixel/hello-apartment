// 🧭 다음 집 로드맵 — 닿는 예산 → 동네 → 매달 추적 → 단지 → 일정
import { atLevel, reach, levers, trend } from '../calc/road.js';
import { PHASE, phaseOf, lineChart, legend, pct } from './cycle.js';
import { toGoal } from '../calc/ready.js';
import { say } from '../mascot.js';
import { won, esc } from '../format.js';

export const ROAD_DEFAULT = { lv: 'base', sib: false, size: 59, open: null };
const TIER = { pin: ['내가 고른 동네', 'in'], up: ['목표 가격대 단지가 있는 곳', 'near'], over: ['목표보다 비싼 곳', 'watch'], under: ['목표보다 낮은 곳 · 비교용', 'watch'], live: ['투자보다 살기 위한 선택', 'live'] };
let DATA = null;
async function load() {
  if (DATA) return DATA;
  try { const r = await fetch(new URL('../data/real/road.json', import.meta.url)); DATA = r.ok ? await r.json() : null; } catch { DATA = null; }
  return DATA;
}
const M = 1e6; // road.json 가격 단위: 백만원
const sgn = v => `${v < 0 ? '−' : '+'}${won(Math.abs(v))}원`;

export async function renderRoad(root, { ME, v, st, pins = [], ids }, nav) {
  const R = ME.road, d = await load();
  if (!R || !d) { root.innerHTML = '<section class="screen"><p class="note center">로드맵 데이터가 없어요.</p></section>'; return; }
  const size = st.size, lv = R.levels.find(l => l.id === st.lv) || R.levels[0], vv = atLevel(v, lv);
  const r = reach(vv, st.sib, size), home = d.areas[R.home];
  const tag = (label, id) => `<button class="${id === lv.id ? 'on' : ''}" data-lv="${id}">${label}<small>${won(reach(atLevel(v, R.levels.find(l => l.id === id)), st.sib, size).max)}</small></button>`;

  const goal = v.goal, inBand = c => c.s === size && c.p * M >= goal * 0.9 && c.p * M <= goal * 1.03;
  const gs = toGoal(vv, false, size), gb = toGoal(vv, true, size);
  const list = R.areas.map(a => {
    const x = d.areas[a.k], p = x && x.p[size]; if (!x) return null;
    const t = trend(x, home), price = p ? p[0] * M : null;
    return { ...a, x, t, price, n: p ? p[1] : 0, tier: pins.includes(a.k) ? 'pin' : a.live ? 'live' : x.cx.some(inBand) ? 'up' : price != null && price > goal ? 'over' : 'under' };
  }).filter(Boolean).sort((a, b) => (a.price ?? 1e15) - (b.price ?? 1e15));
  const by = k => list.filter(a => a.tier === k);
  const short = g => (g.gap >= 0 ? `${won(g.gap)} 남아요` : `${won(-g.gap)} 모자라요`);
  const lead = `${won(goal)} 집까지 혼자 ${short(gs)}, ${R.sibShort} ${short(gb)}`;

  const row = a => {
    const ph = a.t.thin ? null : PHASE[phaseOf(a.t.vc, a.t.m6)], on = st.open === a.k, over = a.price == null ? null : a.price - r.max;
    const cx = a.x.cx.filter(c => c.s === size), goalCx = cx.filter(inBand).sort((p, q) => q.v - p.v), ok = cx.filter(c => c.ok && !inBand(c)), rest = cx.filter(c => !c.ok && !inBand(c)).sort((p, q) => q.v - p.v);
    const cxRow = c => { const o = c.p * M - r.max, live = ids.has(c.id);
      return `<div class="h-list-row cand" ${live ? `data-cx="${esc(c.id)}" role="button" tabindex="0"` : ''}><div class="details"><strong>${esc(c.n)}</strong><small>${c.ok ? '기준 통과 · ' : ''}${c.y}년 · 12개월 ${c.v}건 · 2년 ${pct(c.m2 / 100)} (구 중간 ${pct(c.g2 / 100)})</small></div>
        <div class="price">${won(c.p * M)}<small class="${o <= 0 ? 'ok' : ''}">${o <= 0 ? '예산 안' : won(o) + ' 초과'}</small></div></div>`; };
    return `<div class="card rd-area ${TIER[a.tier][1]}">
      <button class="rd-h" data-open="${a.k}" aria-expanded="${on}"><div><strong>${esc(a.n1)}</strong><small>${esc(a.line)}</small></div>
        <div class="price">${a.price == null ? '거래 부족' : won(a.price)}<small class="${over != null && over <= 0 ? 'ok' : ''}">${over == null ? '' : over <= 0 ? '예산 안' : won(over) + ' 모자람'}</small></div></button>
      <div class="rd-k"><span>3년 <b>${a.t.y3 == null ? '—' : pct(a.t.y3)}</b></span><span>1년 <b>${a.t.y1 == null ? '—' : pct(a.t.y1)}</b></span><span>${ph ? `${ph[0]} ${ph[1]}` : '표본 부족'}</span></div>
      ${on ? `<p class="rd-why">${esc(a.why)}</p>
        ${legend([[esc(a.n1), '#C8553D'], [esc(R.homeName), '#24684d', true]])}
        ${lineChart([{ data: a.x.i.slice(-60).map((z, q) => (z && a.x.i.at(-60) ? z / a.x.i.at(-60) * 100 : null)), color: '#C8553D', w: 3 }, { data: home.i.slice(-60).map(z => (z && home.i.at(-60) ? z / home.i.at(-60) * 100 : null)), color: '#24684d', w: 2.2, dash: '6 4' }], d.months.slice(-60), { ref: 100, h: 160 })}
        <p class="note">5년 전 = 100, 3개월 이동. 최근 6개월 거래 ${a.t.v6}건(그 전 6개월 ${a.t.v0}건)${a.t.vsHome3 == null ? '' : ` · 3년 동안 ${esc(R.homeName)}보다 ${pct(Math.abs(a.t.vsHome3)).slice(1)} ${a.t.vsHome3 >= 0 ? '더' : '덜'} 올랐어요`}</p>
        ${goalCx.length ? `<h4>${won(goal * 0.9)}~${won(goal * 1.03)} 단지</h4>${goalCx.slice(0, 6).map(cxRow).join('')}` : ''}
        ${ok.length ? '<h4>거래가 많고 덜 오른 단지</h4>' : ''}
        ${ok.slice(0, 4).map(cxRow).join('')}
        ${rest.length ? `<h4>거래가 많은 다른 단지</h4>${rest.slice(0, 3).map(cxRow).join('')}` : ''}
        ${!cx.length ? `<p class="note">${size}㎡는 최근 거래가 적어 단지를 고를 수 없어요.</p>` : ''}` : ''}</div>`;
  };
  const ym = new Date().toISOString().slice(0, 7);

  root.innerHTML = `<section class="screen road">
    <button class="h-back" data-act="home"><svg><use href="#i-back"/></svg>홈</button>
    <div class="page-head"><h1>다음 집 로드맵</h1></div>${say(gb.gap >= 0 || gs.gap >= 0 ? 'key' : 'money', `${lv.name} 예산이면 ${esc(lead)}`)}

    <article class="h-hero">
      <div class="rd-lv">${R.levels.map(l => tag(l.name, l.id)).join('')}</div>
      <p class="rd-lvn">${esc(lv.note)}</p>
      <div class="rd-sum">
        <div><span>집 팔고 남는 돈</span><b>${sgn(r.home)}</b></div>
        <div><span>${esc(R.gymName)}</span><b>${sgn(vv.gym)}</b></div>
        <div><span>주식에서</span><b>${sgn(vv.stocks)}</b></div>
        ${st.sib ? `<div><span>${esc(R.sibName)}</span><b>${sgn(vv.sibCash)}</b></div>` : ''}
        <div><span>대출 (월 ${Math.round(r.monthly / 1e4).toLocaleString()}만원)</span><b>${sgn(r.loan)}</b></div>
        <div><span>취득세·중개보수 등</span><b>${sgn(-r.costs)}</b></div>
        <div class="tot"><span>살 수 있는 집값</span><b>${won(r.max)}원</b></div></div>
      <div class="rd-opt"><button class="${st.sib ? '' : 'on'}" data-sib="0">혼자</button><button class="${st.sib ? 'on' : ''}" data-sib="1">${esc(R.sibShort)}</button><i></i><button class="${size === 59 ? 'on' : ''}" data-size="59">59㎡</button><button class="${size === 84 ? 'on' : ''}" data-size="84">84㎡</button></div>
      <button class="h-btn" data-act="map">이 예산으로 서울 지도 보기 <svg><use href="#i-chevron"/></svg></button>
    </article>

    <div class="section-top"><h2>${won(goal)}까지 두 갈래</h2></div>
    ${[[R.paths[0], gb, true], [R.paths[1], gs, false]].map(([p, g, sib]) => `<div class="card rd-path ${g.gap >= 0 ? 'ok' : ''}"><div class="h-row"><strong>${esc(p[0])}</strong><b class="${g.gap >= 0 ? 'rd-pos' : 'rd-neg'}">${won(Math.abs(g.gap))} ${g.gap >= 0 ? '남음' : '부족'}</b></div><p class="note">현금 ${won(g.cash)} + 대출 ${won(g.loan)} · 월 ${Math.round(g.monthly / 1e4).toLocaleString()}만원</p><p>${esc(p[1])}</p></div>`).join('')}
    <button class="h-btn sub" data-act="ready" style="margin-bottom:14px">준비 점검 열기</button>
    <div class="card"><h3>무엇이 예산을 움직이나</h3>${levers(vv, st.sib, size).map(([t, x]) => `<div class="h-list-row h-row"><span>${t}</span><b class="${x < 0 ? 'rd-neg' : 'rd-pos'}">${sgn(x)}</b></div>`).join('')}
      <div class="h-notice warn">${esc(R.warn)}</div></div>

    ${['pin', 'up', 'over', 'under', 'live'].map(k => (by(k).length ? `<div class="section-top"><h2>${TIER[k][0]}</h2><span class="note">${by(k).length}곳</span></div>${by(k).map(row).join('')}` : '')).join('')}
    <div class="card"><h3>"기준 통과"는 무슨 뜻인가요</h3>
      <p class="note">같은 구·같은 면적 안에서 ① 12개월 거래가 중간보다 많고 ② 2년 동안 중간보다 덜 오른 단지예요.</p>
      <p class="note">2020~2023년에 같은 기준으로 골랐다고 치면, 3년 뒤 구 평균보다 더 오른 비율이 서울 58·51·58·65%, 경기 65·56·44·63%였어요. 동전 던지기보다 조금 나은 정도라 임장 순서를 정하는 데만 쓰세요.</p></div>

    <div class="section-top"><h2>날짜로 보는 길</h2></div>
    <div class="card"><div class="h-steps rd-steps">${R.steps.map(([w, t, c]) => `<div class="h-step ${w.slice(0, 7) < ym ? 'past' : ''}"><span class="h-step-i">${w.replace('-', '.')}</span><div><strong>${esc(t)}</strong><small>${esc(c)}</small></div></div>`).join('')}</div></div>
    <p class="source">대표가 = 최근 6개월 실거래 단지별 중간값을 거래 수로 가중한 중간값(${esc(d.fetched)} 수집). 추세 = 같은 단지끼리 비교한 월 지수, 신고가 끝난 ${esc(d.full)}까지만 사용. 최근 6개월과 그 전 6개월 거래가 각각 30건이 안 되면 표본 부족. 출처: 국토교통부 아파트매매 실거래가. 대출은 규제지역 LTV 40%·DSR 40%·금리 5%(+스트레스 3%p) 가정이며 실제 한도는 은행 확인이 필요해요.</p>
  </section>`;

  const $ = q => root.querySelectorAll(q);
  root.querySelector('[data-act="home"]').onclick = () => nav.home();
  root.querySelector('[data-act="ready"]').onclick = () => nav.openReady();
  root.querySelector('[data-act="map"]').onclick = () => nav.roadMap(r.max, size);
  $('[data-lv]').forEach(b => (b.onclick = () => nav.setRoad({ lv: b.dataset.lv })));
  $('[data-sib]').forEach(b => (b.onclick = () => nav.setRoad({ sib: b.dataset.sib === '1' })));
  $('[data-size]').forEach(b => (b.onclick = () => nav.setRoad({ size: +b.dataset.size })));
  $('[data-open]').forEach(b => (b.onclick = () => nav.setRoad({ open: st.open === b.dataset.open ? null : b.dataset.open })));
  $('[data-cx]').forEach(b => (b.onclick = () => nav.openWatch(b.dataset.cx, size)));
}
