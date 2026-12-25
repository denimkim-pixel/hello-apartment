// 탐색: 실제 경계 지도 → 구 안 동네 지도 → 구별 단지 → 단지 상세. 모든 색은 "내 예산" 기준.
import { since, fewNote, REGIONS, tileByKey, guComplexes, COMPLEXES, YEARS, IS_SAMPLE, AS_OF, filled } from '../data/homes.js';
import { findHomes } from '../search.js';
import { pass, active, without, openFilters } from '../filters.js';
import { won, pct, esc } from '../format.js';
import { say } from '../mascot.js';
import { realMap } from '../realmap.js';
import { EOK } from '../rules-2026.js';

const fit = (price, budget) => (price == null ? 'none' : price <= budget ? 'in' : price <= budget * 1.1 ? 'near' : 'out');
const FIT_TXT = { in: '예산 안', near: '조금 넘음', out: '멀어요' };
const sampleBanner = IS_SAMPLE ? '<p class="sample">예시 데이터예요. 실제 시세가 아니에요.</p>'
  : `<p class="source">출처: 국토교통부 아파트매매 실거래가 · ${AS_OF} 기준 · 최근 12개월 실거래 중간값 · 해제 거래 제외 · 거래가 적은 집은 따로 표시</p>`;
const unit = IS_SAMPLE ? '예시 단지' : '단지';

function budgetBar(budget, size, nav, compact = false) {
  const b = nav.budgetParts(budget, size);
  if (compact) return `<div class="budget card compact">
    <div class="b-top"><span>내 예산 <em class="${b.gap >= 0 ? 'g' : 'b'}">${b.gap >= 0 ? '' : won(-b.gap) + ' 모자람'}</em></span><b>${won(budget)}</b></div>
    <input type="range" min="3" max="30" step="0.1" value="${(budget / EOK).toFixed(1)}" data-budget aria-label="예산">
    <div class="seg">${[59, 84].map(a => `<button class="${a === size ? 'on' : ''}" data-size="${a}">${a}㎡</button>`).join('')}</div></div>`;
  const eq = `<div class="eq">
      <div class="eq-i"><span>내 돈</span><b>${won(b.cash)}</b></div><i>+</i>
      <div class="eq-i"><span>대출</span><b>${won(b.loan)}</b></div><i>−</i>
      <div class="eq-i"><span>부대비용</span><b>${won(b.costs)}</b></div>
    </div>
    <p class="eq-res ${b.gap >= 0 ? 'g' : 'b'}">${b.gap >= 0
      ? (b.gap < 1e7 ? '딱 맞는 예산이에요' : `이 가격이면 <b>${won(b.gap)}</b> 남아요`)
      : `이 가격이면 <b>${won(-b.gap)}</b> 모자라요`} · 대출은 ${esc(b.lock)}에 걸림</p>`;
  return `<div class="budget card">
    <div class="b-top"><span>살 수 있는 집값</span><b>${won(budget)}</b></div>
    ${eq}
    <input type="range" min="3" max="30" step="0.1" value="${(budget / EOK).toFixed(1)}" data-budget aria-label="예산">
    <div class="seg">${[59, 84].map(a => `<button class="${a === size ? 'on' : ''}" data-size="${a}">${a}㎡</button>`).join('')}</div>
    <p class="note">${nav.budgetSource}</p></div>`;
}

function bindBudget(root, nav) {
  const r = root.querySelector('[data-budget]');
  if (r) {
    r.oninput = () => { root.querySelector('.b-top b').textContent = won(+r.value * EOK); };
    r.onchange = () => nav.setBudget(+r.value * EOK);
  }
  root.querySelectorAll('[data-size]').forEach(b => (b.onclick = () => nav.setSize(+b.dataset.size)));
}

// 지도에 칠할 시·구 전체 (서울·경기·인천이 한 장에 이어져요)
const areasFor = (key, budget) => Object.fromEntries(Object.values(REGIONS).flatMap(r => r.tiles).map(g => [g.key, { name: g.name, cls: fit(g[key], budget), val: g[key] == null ? '' : won(g[key]) }]));
const median = a => { a.sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const dongOf = c => (c.dong || '').split(' ')[0];
let dongSel = null; // { gu, name } 지도에서 고른 동네

// ── 1. 지도 ──
export function renderMap(root, { budget, size, region = 'seoul', filters = {} }, nav) {
  const key = size === 59 ? 'p59' : 'p84';
  const R = REGIONS[region] || REGIONS.seoul;
  const counts = { in: 0, near: 0, out: 0 };
  R.tiles.forEach(g => { const f = fit(g[key], budget); if (f !== 'none') counts[f]++; });
  const regionCx = COMPLEXES.filter(c => c.gu.startsWith(region + ':') && c.price[size] != null);
  const inCx = regionCx.filter(c => c.price[size] <= budget).length;
  const cheapest = regionCx.filter(c => !c.few).reduce((a, c) => (c.price[size] < a.price[size] ? c : a));
  const head = counts.in > 0
    ? `<b>${counts.in}</b>개 ${region === 'gyeonggi' ? '시' : region === 'incheon' ? '생활권' : '구'}에서 대표 ${size}㎡가 예산 안 · ${unit} ${inCx.toLocaleString()}곳`
    : inCx > 0
      ? `대표가로는 아직이지만, 예산 안 ${unit}가 <b>${inCx.toLocaleString()}</b>곳 있어요`
      : `가장 가까운 곳은 <b class="near-n">${esc(cheapest.guName)}</b> — ${won(cheapest.price[size] - budget)} 더 필요해요`;

  root.innerHTML = `
    <section class="screen explore">
      <div class="page-head h-row"><div><h1>내집맵</h1><p>내 돈으로 갈 수 있는 ${R.label}</p></div><button class="circle-button cartb" data-cart aria-label="장바구니"><svg><use href="#i-cart"/></svg>${nav.cartN ? `<i>${nav.cartN}</i>` : ''}</button></div>
      <div class="h-ctl mapq"><input type="search" data-mq autocomplete="off" placeholder="아파트 이름으로 찾기" aria-label="아파트 이름으로 찾기"></div><div data-mhits></div>
      <div class="seg rtabs">${Object.entries(REGIONS).map(([k, r]) => `<button class="${k === region ? 'on' : ''}" data-region="${k}">${r.label}</button>`).join('')}</div>
      <div class="rm" data-map></div>
      <div class="legend"><span class="in">예산 안</span><span class="near">10% 이내 초과</span><span class="out">멀어요</span></div>
      <p class="lead-line">${head}</p>
      ${budgetBar(budget, size, nav)}
      <button class="h-btn" data-mfl style="margin-bottom:8px">조건으로 찾기</button>
      <button class="ghost allbtn" data-all>${R.label} 단지 전체 목록</button>
      <p class="note center">${region === 'gyeonggi' ? '시' : '구'}를 누르면 동네 지도와 단지가 나와요. 두 손가락이나 ＋로 키우면 숨은 이름도 보여요. 숫자는 ${size}㎡ 단지 시세의 중간값</p>
      <p class="source">지도 경계: 통계청 SGIS(가공 vuski/admdongkor) · 국가공간정보포털</p>
      ${sampleBanner}
    </section>`;
  bindBudget(root, nav);
  realMap(root.querySelector('[data-map]'), { areas: areasFor(key, budget), focus: region, onArea: k => nav.openGu(k) });
  root.querySelectorAll('[data-region]').forEach(b => (b.onclick = () => nav.setRegion(b.dataset.region)));
  root.querySelector('[data-mfl]').onclick = () => openFilters({ list: COMPLEXES.filter(c => c.gu.startsWith(region + ':')), size, budget, filters, where: R.label, metrics }, (f, z) => { nav.setFilters(f, z, true); nav.openGu(`${region}:*`); });
  root.querySelector('[data-all]').onclick = () => nav.openGu(`${region}:*`);
  root.querySelector('[data-cart]').onclick = () => nav.openCart();
  const mq = root.querySelector('[data-mq]'), mh = root.querySelector('[data-mhits]');
  mq.oninput = () => { const l = findHomes(mq.value, 10); mh.innerHTML = !mq.value.trim() ? '' : `<div class="card">${l.map(c => { const s = c.price[size] != null ? size : size === 59 ? 84 : 59; return `<div class="h-list-row cand" data-mc="${esc(c.id)}" data-s="${s}" role="button" tabindex="0"><div class="details"><strong>${esc(c.name)}</strong><small>${esc(c.guName)}${c.dong ? ' ' + esc(c.dong) : ''} · ${c.year}년 · ${s}㎡</small></div><div class="price">${won(c.price[s])}</div></div>`; }).join('') || '<p class="note">찾는 집이 없어요. 최근 거래가 없거나 크기가 많이 다르면 목록에 없을 수 있어요.</p>'}</div>`;
    mh.querySelectorAll('[data-mc]').forEach(b => (b.onclick = () => nav.openComplexAt(b.dataset.mc, +b.dataset.s))); };
}

// 작은 추세선
function spark(raw, budget) {
  const hist = filled(raw)?.slice(since(raw));
  if (!hist || hist.length < 2) return '<span></span>';
  const W = 84, H = 28, max = Math.max(...hist, budget), min = Math.min(...hist) * 0.9;
  const y = v => H - ((v - min) / (max - min)) * H;
  const pts = hist.map((v, i) => `${(i / (hist.length - 1)) * W},${y(v).toFixed(1)}`).join(' ');
  const by = y(budget);
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    ${by >= 0 && by <= H ? `<line x1="0" x2="${W}" y1="${by}" y2="${by}" class="bl"/>` : ''}
    <polyline points="${pts}"/></svg>`;
}

// 단지별 지표 (면적마다 한 번만 계산)
const _m = new Map();
export function metrics(c, size) {
  const k = c.id + ':' + size;
  if (_m.has(k)) return _m.get(k);
  const h = filled(c.hist[size]), raw = c.hist[size] || [], now = c.price[size];
  let r = { peak: null, drop: null, back: false, g5: null, g10: null };
  if (h && now != null) {
    const s0 = Math.max(2, since(raw)), old = s0 < 6; // 2019~22년에 있던 집만 고점을 따져요
    const peak = old ? Math.max(...h.slice(s0, 6)) : null, pI = old ? s0 + h.slice(s0, 6).indexOf(peak) : 0;
    const low = old ? Math.min(...h.slice(pI + 1, 8)) : null;
    r = { peak, drop: old ? (low - peak) / peak : null, back: old && now >= peak,
      g5: raw[4] != null ? (now - raw[4]) / raw[4] : null, g10: raw[0] != null ? (now - raw[0]) / raw[0] : null };
  }
  _m.set(k, r); return r;
}

const nulLast = (v, dir) => (v == null ? Infinity : dir * v);
const SORTS = [
  ['asc', '싼 순', (a, b, s) => a.price[s] - b.price[s]],
  ['desc', '비싼 순', (a, b, s) => b.price[s] - a.price[s]],
  ['year', '새 아파트 순', (a, b) => b.year - a.year],
  ['hot', '거래 많은 순', (a, b) => (b.t3 || 0) - (a.t3 || 0)],
  ['hh', '세대수 많은 순', (a, b) => (b.hh || 0) - (a.hh || 0)],
  ['g5', '5년 상승률 순', (a, b, s) => nulLast(metrics(a, s).g5, -1) - nulLast(metrics(b, s).g5, -1)],
  ['firm', '덜 빠진 순', (a, b, s) => nulLast(metrics(a, s).drop, -1) - nulLast(metrics(b, s).drop, -1)],
];
const SORT_NOTE = { g5: (c, s) => metrics(c, s).g5, firm: (c, s) => metrics(c, s).drop };
let shownKey = '', shown = 60;

// ── 2. 구별 단지 목록 ──
export function renderGu(root, { budget, size, gu, filters, sort = 'asc', inCart }, nav) {
  const [region, gname] = gu.split(':');
  const all = gname === '*';
  const R = REGIONS[region] || REGIONS.seoul;
  let list = (all ? COMPLEXES.filter(c => c.gu.startsWith(region + ':')) : guComplexes(gu)).filter(c => c.price[size] != null);
  if (dongSel && dongSel.gu !== gu) dongSel = null;
  const inGu = list, dn = dongSel?.name;
  if (dn) list = list.filter(c => dongOf(c) === dn);
  const total = list.length;
  const on = active(filters), scope = dn ? guComplexes(gu).filter(c => dongOf(c) === dn) : all ? COMPLEXES.filter(c => c.gu.startsWith(region + ':')) : guComplexes(gu);
  if (on.length) list = list.filter(c => pass(c, size, budget, filters, metrics(c, size)));
  const cmp = (SORTS.find(x => x[0] === sort) || SORTS[0])[2];
  list.sort((a, b) => cmp(a, b, size) || a.price[size] - b.price[size]);
  const key = [gu, dn, size, sort, JSON.stringify(filters), budget].join('|');
  if (key !== shownKey) { shownKey = key; shown = 60; }
  const note = SORT_NOTE[sort];

  const rows = list.slice(0, shown).map((c, i) => {
    const p = c.price[size], f = fit(p, budget);
    const diff = p - budget;
    const has = inCart(c.id, size);
    const extra = note ? (v => (v == null ? '' : ` · <i class="${v >= 0 ? 'up' : 'dn'}">${sort === 'firm' ? '최대 ' : '5년 '}${pct(v, 0)}</i>`))(note(c, size)) : '';
    return `<div class="cx ${f}" data-id="${c.id}" role="button" tabindex="0">
      <div class="cx-main"><b><em class="rank">${i + 1}</em>${esc(c.name)}</b>
        <small>${all ? esc(c.guName) + ' · ' : ''}${c.dong ? esc(c.dong) + ' · ' : ''}${c.year}년${c.hh ? ` · ${c.hh.toLocaleString()}세대` : ''} · 3년 ${c.t3 ?? '-'}건${c.few ? ' · 거래 적음' : ''}${extra}</small></div>
      ${spark(c.hist[size], budget)}
      <div class="cx-price"><b>${won(p)}</b><em>${f === 'in' ? `${won(-diff)} 남음` : `${won(diff)} 넘음`}</em></div>
      <button class="add ${has ? 'on' : ''}" data-add="${c.id}" aria-label="장바구니">${has ? '✓' : '<svg><use href="#i-cart"/></svg>'}</button>
    </div>`;
  }).join('') || say('empty', '조건에 맞는 단지가 없어요. 필터를 하나 빼 주면 다시 찾아볼게요.');
  const more = list.length > shown ? `<button class="ghost more" data-more>${Math.min(60, list.length - shown)}곳 더 보기 · 남은 ${(list.length - shown).toLocaleString()}곳</button>` : '';

  root.innerHTML = `
    <section class="screen explore">
      <p class="crumb"><button class="link" data-act="map">← ${R.label} 지도</button></p>
      <h2>${all ? `${R.label} 전체` : esc(gname)}${dn ? ' ' + esc(dn) : ''} · ${size}㎡ <span class="count">${list.length.toLocaleString()}/${total.toLocaleString()}</span></h2>
      ${budgetBar(budget, size, nav, true)}
      ${all ? '' : `<div class="rm sm" data-map></div>
      ${dn ? `<button class="chip on rm-off" data-dongoff>${esc(dn)}만 보는 중 ✕</button>` : '<p class="note center">동네를 누르면 그 동네 단지만 보여 줄게요</p>'}`}
      <div class="sortbar"><button class="fl-open ${on.length ? 'on' : ''}" data-fl>필터${on.length ? ` ${on.length}` : ''}</button><select data-sort aria-label="정렬">${SORTS.map(([k, label]) => `<option value="${k}" ${k === sort ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
      ${on.length ? `<div class="fl-on-list">${on.map(([k, t]) => `<button data-off="${k}" aria-label="${esc(t)} 빼기">${esc(t)}<span>✕</span></button>`).join('')}${on.length > 1 ? '<button class="all" data-clear>모두 지우기</button>' : ''}</div>` : ''}
      <div class="cxlist">${rows}</div>${more}
      
      ${sampleBanner}
    </section>`;
  bindBudget(root, nav);
  root.querySelector('[data-act="map"]').onclick = () => nav.openMap();
  const again = name => { dongSel = name ? { gu, name } : null; renderGu(root, { budget, size, gu, filters, sort, inCart }, nav); };
  if (!all) {
    const by = {}; inGu.forEach(c => (by[dongOf(c)] ??= []).push(c.price[size]));
    const solid = {}; inGu.forEach(c => { if (!c.few) (solid[dongOf(c)] ??= []).push(c.price[size]); });
    realMap(root.querySelector('[data-map]'), { areas: areasFor(size === 59 ? 'p59' : 'p84', budget), focus: gu, sel: dn, viewKey: gu + size,
      dongs: Object.fromEntries(Object.entries(by).map(([n, a]) => { const m = median(solid[n] || a); return [n, { cls: fit(m, budget), val: won(m), n: a.length }]; })),
      onDong: n => again(n === dn ? null : n), onArea: k => nav.openGu(k) });
  }
  const off = root.querySelector('[data-dongoff]'); if (off) off.onclick = () => again(null);
  root.querySelector('[data-sort]').onchange = e => nav.setSort(e.target.value);
  const clr = root.querySelector('[data-clear]'); if (clr) clr.onclick = () => nav.clearFilters();
  const m = root.querySelector('[data-more]'); if (m) m.onclick = () => { shown += 60; renderGu(root, { budget, size, gu, filters, sort, inCart }, nav); };
  root.querySelector('[data-fl]').onclick = () => openFilters({ list: scope, size, budget, filters, where: dn || (all ? R.label : gname), metrics }, (f, z) => nav.setFilters(f, z));
  root.querySelectorAll('[data-off]').forEach(b => (b.onclick = () => nav.setFilters(without(filters, b.dataset.off))));
  root.querySelectorAll('[data-id]').forEach(b => (b.onclick = e => { if (!e.target.closest('[data-add]')) nav.openComplex(b.dataset.id); }));
  root.querySelectorAll('[data-add]').forEach(b => (b.onclick = () => nav.toggleCart(b.dataset.add)));
}

// 큰 가격 차트: 고점·저점·예산선
function bigChart(raw, budget) {
  const s0 = since(raw), hist = filled(raw).slice(s0), years = YEARS.slice(s0);
  if (hist.length < 2) return '<p class="note">올해 처음 거래된 집이라 아직 그릴 흐름이 없어요.</p>';
  const W = 340, H = 190, L = 8, R = 8, T = 22, B = 24;
  const max = Math.max(...hist, budget) * 1.05, min = Math.min(...hist, budget) * 0.85;
  const x = i => L + (i / (hist.length - 1)) * (W - L - R);
  const y = v => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const a0 = Math.max(0, 2 - s0), a1 = 6 - s0, a2 = 8 - s0, old = a1 > a0; // 2019~2022 고점, 그 뒤 2024년까지 저점
  const peakI = old ? a0 + hist.slice(a0, a1).indexOf(Math.max(...hist.slice(a0, a1))) : 0;
  const lowI = old ? peakI + 1 + hist.slice(peakI + 1, a2).indexOf(Math.min(...hist.slice(peakI + 1, a2))) : 0;
  const pts = hist.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const area = `${x(0)},${H - B} ${pts} ${x(hist.length - 1)},${H - B}`;
  const dot = (i, cls, label, up) => `<circle cx="${x(i)}" cy="${y(hist[i])}" r="4.5" class="${cls}"/>
    <text x="${Math.min(Math.max(x(i), 30), W - 30)}" y="${y(hist[i]) + (up ? -10 : 18)}" class="lbl ${cls}" text-anchor="middle">${label}</text>`;
  return `<svg class="big" viewBox="0 0 ${W} ${H}" role="img" aria-label="10년 가격 흐름">
    <polygon points="${area}" class="area"/>
    <line x1="${L}" x2="${W - R}" y1="${y(budget)}" y2="${y(budget)}" class="bl"/>
    <text x="${W - R}" y="${y(budget) - 6}" text-anchor="end" class="lbl budget">내 예산 ${won(budget)}</text>
    <polyline points="${pts}" class="line"/>
    ${old ? dot(peakI, 'peak', `고점 ${won(hist[peakI])}`, true) + dot(lowI, 'low', `저점 ${won(hist[lowI])}`, false) : ''}
    ${dot(hist.length - 1, 'now', '', true)}
    <text x="${L}" y="${H - 6}" class="axis">${years[0]}</text>
    <text x="${W - R}" y="${H - 6}" class="axis" text-anchor="end">${years.at(-1)}</text>
  </svg>`;
}

/** 단지 정보: 건축물대장과 전월세 실거래에서 받은 것만 */
function facts(c, size) {
  const j = c.jeonse[size], p = c.price[size], o = [c.sub && ['지하철역까지 걸어서', c.sub.min > 20 ? '20분 넘게' : `${c.sub.min}분 이내`], c.hh && ['세대수', `${c.hh.toLocaleString()}세대`], c.park && ['세대당 주차', `${c.park.toFixed(2)}대`], c.far && ['용적률', `${c.far}%`], c.bcr && ['건폐율', `${c.bcr}%`], j && ['전세 시세', won(j)], j && ['전세가율', `${Math.round(j / p * 100)}%`], j && ['집값에서 전세를 빼면', won(p - j)]].filter(Boolean);
  return o.length ? `<div class="card"><h3>단지 정보</h3><div class="stats">${o.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
    ${c.sub && (c.sub.line || c.sub.st) ? `<p class="note">가까운 지하철: ${esc([c.sub.st, c.sub.line].filter(Boolean).join(' · '))}</p>` : ''}
    <p class="note">${c.shared ? '같은 번지에 있는 단지를 모두 합친 숫자예요. ' : ''}건축물대장${j ? '과 최근 1년 전세 계약의 중간값' : ''} 기준이에요(2026년 12월). ${c.sub ? '지하철 시간은 관리사무소가 공동주택관리정보시스템에 적은 값이에요. ' : ''}실제와 다를 수 있으니 계약 전에 확인하세요.</p></div>` : '';
}

// ── 3. 단지 상세 ──
export function renderComplex(root, { budget, size, complex: c, gap, inCart }, nav) {
  const has = inCart(c.id, size);
  const hist = filled(c.hist[size]);
  const now = c.price[size];
  const { drop, back, g5: fiveY, g10: tenY } = metrics(c, size);
  const R = REGIONS[c.gu.split(':')[0]];
  const q = encodeURIComponent(`${R ? R.label : ''} ${c.dong || ''} ${c.name}`.trim());
  const qLand = encodeURIComponent(`${c.dong || ''} ${c.name}`.trim());
  const f = fit(now, budget);
  const verdict = gap >= 0 ? `<b class="g">${won(gap)}</b> 남아요` : `<b class="b">${won(-gap)}</b> 모자라요`;

  root.innerHTML = `
    <section class="screen explore">
      <p class="crumb"><button class="link" data-act="gu">← ${esc(c.guName)}</button></p>
      <h2>${esc(c.name)}</h2>
      <p class="lead">${size}㎡ · ${c.dong ? esc(c.dong) + ' · ' : ''}${c.year}년 준공 · 최근 3년 거래 ${c.t3 ?? '-'}건</p>${c.few ? `<p class="few">${fewNote(c)}</p>` : ''}
      <div class="hero ${gap >= 0 ? 'good' : 'bad'} compact">
        <p class="hero-k">이 집 사면</p><p class="hero-n sm">${verdict}</p>
        <p class="hero-s">시세 ${won(now)} (최근 실거래 중간값) · 내 돈·대출 조건 그대로 계산</p></div>
      <div class="card"><h3>${since(c.hist[size]) ? `${YEARS[since(c.hist[size])]}년부터의 가격 흐름` : '10년 가격 흐름'}</h3>${bigChart(c.hist[size], budget)}</div>
      ${facts(c, size)}
      ${drop == null && fiveY == null ? '' : `<div class="card"><h3>가격 체력</h3>
        <div class="stats">
          <div><span>고점→저점 하락</span><b class="b">${drop == null ? '—' : pct(drop, 0)}</b></div>
          <div><span>전고점 회복</span><b class="${back ? 'g' : 'b'}">${drop == null ? '—' : back ? '회복' : '아직'}</b></div>
          <div><span>5년 상승률</span><b>${fiveY == null ? '—' : pct(fiveY, 0)}</b></div>
          <div><span>10년 상승률</span><b>${tenY == null ? '—' : pct(tenY, 0)}</b></div>
        </div>
        <p class="note">덜 빠지고 빨리 회복한 집일수록 하락장에서 버티기 쉬워요. 앞으로 오른다는 뜻은 아니에요.</p></div>`}
      <div class="card links"><h3>더 자세히 보기</h3>
        <div class="linkrow">
          <a class="ext naver" href="https://map.naver.com/p/search/${q}" target="_blank" rel="noopener">네이버 지도<small>위치·주변·길찾기</small></a>
          <a class="ext land" href="https://m.land.naver.com/search/result/${qLand}" target="_blank" rel="noopener">네이버 부동산<small>매물·호가</small></a>
        </div>
        <p class="note">이름으로 검색해서 열려요. 같은 이름 단지가 여럿이면 동네를 확인하세요.</p></div>
      <div class="actions col">
        <button class="primary" data-act="cand">${has ? '✓ 담았어요 · 보러 가기' : '이 집 담기'}</button>
        ${nav.writeReport ? '<button class="ghost" data-act="rep" style="min-height:50px;margin-top:8px">임장 보고서 쓰기</button>' : ''}
      </div>
      ${sampleBanner}
    </section>`;
  root.querySelector('[data-act="gu"]').onclick = () => nav.openGu(c.gu);
  const rep = root.querySelector('[data-act="rep"]'); if (rep) rep.onclick = () => nav.writeReport(c.id, size);
  root.querySelector('[data-act="cand"]').onclick = () => (has ? nav.openCart() : nav.toggleCart(c.id, true));
}
