// 탐색: 서울 타일 지도 → 구별 단지 → 단지 상세. 모든 색은 "내 예산" 기준.
import { REGIONS, tileByKey, guComplexes, COMPLEXES, YEARS, IS_SAMPLE, AS_OF, filled } from '../data/homes.js';
import { won, pct, esc } from '../format.js';
import { EOK } from '../rules-2026.js';

const fit = (price, budget) => (price == null ? 'none' : price <= budget ? 'in' : price <= budget * 1.1 ? 'near' : 'out');
const FIT_TXT = { in: '예산 안', near: '조금 넘음', out: '멀어요' };
const sampleBanner = IS_SAMPLE ? '<p class="sample">예시 데이터예요. 실제 시세가 아니에요.</p>'
  : `<p class="source">출처: 국토교통부 아파트매매 실거래가 · ${AS_OF} 기준 · 최근 12개월 실거래 중간값 · 해제 거래 제외 · 10년 20건·최근 3년 5건 이상 거래된 단지</p>`;
const unit = IS_SAMPLE ? '예시 단지' : '단지';

function budgetBar(budget, size, nav) {
  const b = nav.budgetParts(budget, size);
  const eq = `<div class="eq">
      <div class="eq-i"><span>💰 내 돈</span><b>${won(b.cash)}</b></div><i>+</i>
      <div class="eq-i"><span>🏦 대출</span><b>${won(b.loan)}</b></div><i>−</i>
      <div class="eq-i"><span>🧾 부대비용</span><b>${won(b.costs)}</b></div>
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

// ── 1. 서울 지도 ──
export function renderMap(root, { budget, size, region = 'seoul' }, nav) {
  const key = size === 59 ? 'p59' : 'p84';
  const R = REGIONS[region] || REGIONS.seoul;
  const counts = { in: 0, near: 0, out: 0 };
  const tiles = R.tiles.map(g => {
    const f = fit(g[key], budget); if (f !== 'none') counts[f]++;
    return `<button class="tile ${f}" style="grid-column:${g.col + 1};grid-row:${g.row + 1}" data-gu="${g.key}">
      <span>${g.name}</span><b>${g[key] == null ? '—' : won(g[key])}</b></button>`;
  }).join('');
  const regionCx = COMPLEXES.filter(c => c.gu.startsWith(region + ':') && c.price[size] != null);
  const inCx = regionCx.filter(c => c.price[size] <= budget).length;
  const cheapest = regionCx.reduce((a, c) => (c.price[size] < a.price[size] ? c : a));
  const head = counts.in > 0
    ? `<b>${counts.in}</b>개 ${region === 'gyeonggi' ? '시' : '구'}에서 대표 ${size}㎡가 예산 안 · ${unit} ${inCx.toLocaleString()}곳`
    : inCx > 0
      ? `대표가로는 아직이지만, 예산 안 ${unit}가 <b>${inCx.toLocaleString()}</b>곳 있어요`
      : `가장 가까운 곳은 <b class="near-n">${esc(cheapest.guName)}</b> — ${won(cheapest.price[size] - budget)} 더 필요해요`;

  root.innerHTML = `
    <section class="screen explore">
      <h2>🗺 내 돈으로 갈 수 있는 ${R.label}</h2>
      <div class="seg rtabs">${Object.entries(REGIONS).map(([k, r]) => `<button class="${k === region ? 'on' : ''}" data-region="${k}">${r.label}</button>`).join('')}</div>
      ${budgetBar(budget, size, nav)}
      <div class="headline">${head}</div>
      <div class="tilemap" style="grid-template-columns:repeat(${R.cols},minmax(0,1fr));grid-template-rows:repeat(${R.rows},1fr)">${tiles}${region === 'gyeonggi' ? '<button class="tile hole" style="grid-column:3 / span 2;grid-row:2" data-region="seoul">서울 →</button>' : ''}</div>
      <div class="legend"><span class="in">예산 안</span><span class="near">10% 이내 초과</span><span class="out">멀어요</span></div>
      <p class="note center">${region === 'gyeonggi' ? '시' : '구'}를 누르면 단지가 나와요 · 숫자는 ${size}㎡ 단지 시세의 중간값</p>
      ${sampleBanner}
    </section>`;
  bindBudget(root, nav);
  root.querySelectorAll('[data-gu]').forEach(b => (b.onclick = () => nav.openGu(b.dataset.gu)));
  root.querySelectorAll('[data-region]').forEach(b => (b.onclick = () => nav.setRegion(b.dataset.region)));
}

// 작은 추세선
function spark(raw, budget) {
  const hist = filled(raw);
  if (!hist) return '<span></span>';
  const W = 84, H = 28, max = Math.max(...hist, budget), min = Math.min(...hist) * 0.9;
  const y = v => H - ((v - min) / (max - min)) * H;
  const pts = hist.map((v, i) => `${(i / (hist.length - 1)) * W},${y(v).toFixed(1)}`).join(' ');
  const by = y(budget);
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    ${by >= 0 && by <= H ? `<line x1="0" x2="${W}" y1="${by}" y2="${by}" class="bl"/>` : ''}
    <polyline points="${pts}"/></svg>`;
}

const FILTERS = [
  ['new', '✨ 10년 이내', c => 2026 - c.year <= 10],
  ['hot', '🔥 거래 활발 (3년 30건+)', c => (c.t3 || 0) >= 30],
  ['back', '💪 전고점 회복', (c, size) => { const h = filled(c.hist[size]); return h && h[9] >= Math.max(...h.slice(2, 6)); }],
];

// ── 2. 구별 단지 목록 ──
export function renderGu(root, { budget, size, gu, filters, inCart }, nav) {
  let list = guComplexes(gu).filter(c => c.price[size] != null);
  const total = list.length;
  FILTERS.forEach(([k, , fn]) => { if (filters[k]) list = list.filter(c => fn(c, size)); });
  list.sort((a, b) => a.price[size] - b.price[size]);

  const rows = list.map(c => {
    const p = c.price[size], f = fit(p, budget);
    const diff = p - budget;
    const has = inCart(c.id, size);
    return `<div class="cx ${f}" data-id="${c.id}" role="button" tabindex="0">
      <div class="cx-main"><b>${esc(c.name)}</b>
        <small>${c.dong ? esc(c.dong) + ' · ' : ''}${c.year}년 · 3년 ${c.t3 ?? '-'}건</small></div>
      ${spark(c.hist[size], budget)}
      <div class="cx-price"><b>${won(p)}</b><em>${f === 'in' ? `${won(-diff)} 남음` : `${won(diff)} 넘음`}</em></div>
      <button class="add ${has ? 'on' : ''}" data-add="${c.id}" aria-label="장바구니">${has ? '✓' : '🛒'}</button>
    </div>`;
  }).join('') || '<p class="note center">조건에 맞는 단지가 없어요. 필터를 줄여 보세요.</p>';

  root.innerHTML = `
    <section class="screen explore">
      <p class="crumb"><button class="link" data-act="map">← ${REGIONS[(tileByKey(gu) || {}).region || 'seoul'].label} 지도</button></p>
      <h2>${esc((tileByKey(gu) || { name: gu }).name)} · ${size}㎡ <span class="count">${list.length}/${total}</span></h2>
      ${budgetBar(budget, size, nav)}
      <div class="chips">${FILTERS.map(([k, label]) => `<button class="chip ${filters[k] ? 'on' : ''}" data-f="${k}">${label}</button>`).join('')}</div>
      <div class="cxlist">${rows}</div>
      <p class="note center">선은 10년 가격 흐름, 점선은 내 예산</p>
      ${sampleBanner}
    </section>`;
  bindBudget(root, nav);
  root.querySelector('[data-act="map"]').onclick = () => nav.openMap();
  root.querySelectorAll('[data-f]').forEach(b => (b.onclick = () => nav.toggleFilter(b.dataset.f)));
  root.querySelectorAll('[data-id]').forEach(b => (b.onclick = e => { if (!e.target.closest('[data-add]')) nav.openComplex(b.dataset.id); }));
  root.querySelectorAll('[data-add]').forEach(b => (b.onclick = () => nav.toggleCart(b.dataset.add)));
}

// 큰 가격 차트: 고점·저점·예산선
function bigChart(raw, budget) {
  const hist = filled(raw);
  const W = 340, H = 190, L = 8, R = 8, T = 22, B = 24;
  const max = Math.max(...hist, budget) * 1.05, min = Math.min(...hist, budget) * 0.85;
  const x = i => L + (i / (hist.length - 1)) * (W - L - R);
  const y = v => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const peakI = 2 + hist.slice(2, 6).indexOf(Math.max(...hist.slice(2, 6)));       // 2019~2022 고점
  const lowI = peakI + 1 + hist.slice(peakI + 1, 8).indexOf(Math.min(...hist.slice(peakI + 1, 8))); // 그 뒤 2024년까지 저점
  const pts = hist.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const area = `${x(0)},${H - B} ${pts} ${x(hist.length - 1)},${H - B}`;
  const dot = (i, cls, label, up) => `<circle cx="${x(i)}" cy="${y(hist[i])}" r="4.5" class="${cls}"/>
    <text x="${Math.min(Math.max(x(i), 30), W - 30)}" y="${y(hist[i]) + (up ? -10 : 18)}" class="lbl ${cls}" text-anchor="middle">${label}</text>`;
  return `<svg class="big" viewBox="0 0 ${W} ${H}" role="img" aria-label="10년 가격 흐름">
    <polygon points="${area}" class="area"/>
    <line x1="${L}" x2="${W - R}" y1="${y(budget)}" y2="${y(budget)}" class="bl"/>
    <text x="${W - R}" y="${y(budget) - 6}" text-anchor="end" class="lbl budget">내 예산 ${won(budget)}</text>
    <polyline points="${pts}" class="line"/>
    ${dot(peakI, 'peak', `고점 ${won(hist[peakI])}`, true)}
    ${dot(lowI, 'low', `저점 ${won(hist[lowI])}`, false)}
    ${dot(hist.length - 1, 'now', '', true)}
    <text x="${L}" y="${H - 6}" class="axis">${YEARS[0]}</text>
    <text x="${W - R}" y="${H - 6}" class="axis" text-anchor="end">${YEARS[YEARS.length - 1]}</text>
  </svg>`;
}

// ── 3. 단지 상세 ──
export function renderComplex(root, { budget, size, complex: c, gap, inCart }, nav) {
  const has = inCart(c.id, size);
  const hist = filled(c.hist[size]);
  const now = c.price[size];
  const peak = Math.max(...hist.slice(2, 6)), pI = 2 + hist.slice(2, 6).indexOf(peak);
  const low = Math.min(...hist.slice(pI + 1, 8));
  const drop = (low - peak) / peak, back = now >= peak;
  const raw = c.hist[size];
  const base = i => (raw[i] != null ? raw[i] : null);
  const fiveY = base(4) ? (now - base(4)) / base(4) : null, tenY = base(0) ? (now - base(0)) / base(0) : null;
  const f = fit(now, budget);
  const verdict = gap >= 0 ? `<b class="g">${won(gap)}</b> 남아요` : `<b class="b">${won(-gap)}</b> 모자라요`;

  root.innerHTML = `
    <section class="screen explore">
      <p class="crumb"><button class="link" data-act="gu">← ${esc(c.guName)}</button></p>
      <h2>${esc(c.name)}</h2>
      <p class="lead">${size}㎡ · ${c.dong ? esc(c.dong) + ' · ' : ''}${c.year}년 준공 · 최근 3년 거래 ${c.t3 ?? '-'}건</p>
      <div class="hero ${gap >= 0 ? 'good' : 'bad'} compact">
        <p class="hero-k">이 집 사면</p><p class="hero-n sm">${verdict}</p>
        <p class="hero-s">시세 ${won(now)} (최근 실거래 중간값) · 내 돈·대출 조건 그대로 계산</p></div>
      <div class="card"><h3>10년 가격 흐름</h3>${bigChart(hist, budget)}</div>
      <div class="card"><h3>💪 가격 체력</h3>
        <div class="stats">
          <div><span>고점→저점 하락</span><b class="b">${pct(drop, 0)}</b></div>
          <div><span>전고점 회복</span><b class="${back ? 'g' : 'b'}">${back ? '회복' : '아직'}</b></div>
          <div><span>5년 상승률</span><b>${fiveY == null ? '—' : pct(fiveY, 0)}</b></div>
          <div><span>10년 상승률</span><b>${tenY == null ? '—' : pct(tenY, 0)}</b></div>
        </div>
        <p class="note">덜 빠지고 빨리 회복한 집일수록 하락장에서 버티기 쉬워요. 앞으로 오른다는 뜻은 아니에요.</p></div>
      <div class="actions col">
        <button class="primary" data-act="cand">${has ? '✓ 장바구니에 있어요 · 보러 가기' : '🛒 장바구니 담기'}</button>
      </div>
      ${sampleBanner}
    </section>`;
  root.querySelector('[data-act="gu"]').onclick = () => nav.openGu(c.gu);
  root.querySelector('[data-act="cand"]').onclick = () => (has ? nav.openCart() : nav.toggleCart(c.id, true));
}
