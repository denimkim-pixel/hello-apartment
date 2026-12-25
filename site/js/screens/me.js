// 🏠 홈 — 내 갈아타기 판: 시나리오 요약(히어로) · 도구 · 내 집 · 관심 단지 · 내 일정
import { SCENARIOS, saleNet, scenarioMax, scenarioBuy } from '../calc/me.js';
import { homeOf } from '../mascot.js';
import { COMPLEXES } from '../data/homes.js';
import { won, esc } from '../format.js';

export const ME_FIELDS = [
  ['sellPrice', '지금 집 예상 매도가', '억'],
  ['jeonse', '돌려줄 전세금', '억'],
  ['secured', '집 담보 대출 잔액', '억'],
  ['stocks', '주식에서 넣을 돈', '억'],
  ['gym', '사업체 정리 자금', '억'],
  ['income', '내 연소득 (대출 심사용)', '만'],
  ['sibCash', '공동명의 상대가 넣을 돈', '억'],
  ['sibIncome', '상대 연소득', '만'],
  ['goal', '목표 집값', '억'],
];

export const applyLabels = m => ME_FIELDS.forEach(f => { if (m && m[f[0]]) f[1] = m[f[0]]; });
export function findWatch(ME) {
  return ME.watch.map(([n, d, memo]) => ({ c: COMPLEXES.find(x => x.name === n && x.dong === d), n, memo })).filter(w => w.c);
}

export function renderMe(root, { ME, v, scn, cands = [], ready }, nav) {
  const s = saleNet(v);
  const sc = SCENARIOS.find(x => x.id === scn) || SCENARIOS[0];
  const goal = v.goal || ME.v.goal;
  const need = (ME.need || []).filter(k => k in v);
  let hero;
  if (sc.region) {
    const max = scenarioMax(sc, v), b = scenarioBuy(sc, v, max, sc.size), prog = Math.min(100, Math.round(max / goal * 100));
    hero = { amount: won(max) + '원', sub: `${sc.size}㎡ 기준 살 수 있는 집값`, prog, ringLabel: '목표 대비',
      m1: ['현금 (이 시나리오)', won(b.cash) + '원'], m2: ['예상 대출', won(b.loan) + '원'],
      btn: `<button class="h-btn" data-scn="${sc.id}">이 예산으로 ${sc.region === 'seoul' ? '서울' : '인천'} 지도 보기 <svg><use href="#i-chevron"/></svg></button>`, max };
  } else {
    const back = ME.home.jeonseNow || v.jeonse, prog = Math.min(100, Math.round(v.stocks / back * 100));
    hero = { amount: won(back) + '원', sub: '필요한 현금 (전세금 반환)', prog, ringLabel: '준비율',
      m1: ['주식에서 넣을 돈', won(v.stocks) + '원'], m2: ['부족', back > v.stocks ? won(back - v.stocks) + '원' : '없음'],
      btn: `<button class="h-btn" data-tab="my">MY에서 숫자 고치기 <svg><use href="#i-chevron"/></svg></button>` };
  }
  const budget = hero.max;
  const watch = findWatch(ME).map(({ c, memo }) => {
    const size = c.price[sc.size || 59] != null ? (sc.size || 59) : c.price[59] != null ? 59 : 84;
    const p = c.price[size], over = budget != null ? p - budget : null;
    return `<div class="h-list-row cand" data-cx="${c.id}" data-size="${size}" role="button" tabindex="0">
      <div class="details"><strong>${esc(c.name)}</strong><small>${esc(c.dong)} · ${size}㎡${memo ? ' · ' + esc(memo) : ''}${over != null ? ` · ${over <= 0 ? '예산 안' : won(over) + ' 초과'}` : ''}</small></div>
      <div class="price">${won(p)}</div></div>`;
  }).join('');
  const mine = cands.map(c => `<div class="h-list-row cand"><div class="details"><strong>${esc(c.name)}</strong><small>${esc(c.memo || '직접 추가')}${budget != null ? ` · ${c.price <= budget ? '예산 안' : won(c.price - budget) + ' 초과'}` : ''}</small></div>
      <div class="price">${won(c.price)}</div><button class="circle-button" data-del="${esc(c.id)}" aria-label="${esc(c.name)} 삭제"><svg><use href="#i-trash"/></svg></button></div>`).join('');
  const ym = new Date().toISOString().slice(0, 7);
  const dates = [...ME.dates].sort((a, b) => a[0].localeCompare(b[0]));

  root.innerHTML = `
    <section class="screen home">
      <div class="page-head"><h1>${esc(ME.name)}의<br>갈아타기 계획.</h1><p>내 자산에서 시작하는 서울 상급지 갈아타기</p></div>
      <div class="scn-seg">${SCENARIOS.map(x => `<button class="${x.id === sc.id ? 'on' : ''}" data-pick="${x.id}">${x.short}</button>`).join('')}</div>

      <article class="h-hero">
        <div class="h-hero-top"><div><p>${esc(sc.when)}</p><h2>${esc(sc.title)}</h2></div><span class="h-chip">목표 ${won(goal)}</span></div>
        <div class="h-hero-main"><div><div class="h-amount">${hero.amount}</div><p>${hero.sub}</p></div>
          <div class="ring" style="--progress:${hero.prog}%"><div class="ring-inner"><strong>${hero.prog}%</strong><small>${hero.ringLabel}</small></div></div></div>
        <div class="h-hero-metrics"><div><span>${hero.m1[0]}</span><strong>${hero.m1[1]}</strong></div><div><span>${hero.m2[0]}</span><strong>${hero.m2[1]}</strong></div></div>
        ${hero.btn}
      </article>
      ${ME.road ? `<div class="card nav-list">
        <button data-road><span class="h-tile-icon"><svg><use href="#i-flag"/></svg></span><span><strong>다음 집 로드맵</strong><small>${esc(ME.road.head)}</small></span><svg class="go"><use href="#i-chevron"/></svg></button>
        <button data-ready>${ready ? homeOf(ready[0], ready[1], 44) : ''}<span><strong>준비 점검</strong><small>${ready ? `${ready[1]}개 중 ${ready[0]}개 끝냈어요` : '결정 기준 체크'}</small></span><svg class="go"><use href="#i-chevron"/></svg></button>
        <button data-rep><span class="h-tile-icon"><svg><use href="#i-note"/></svg></span><span><strong>임장 보고서</strong><small>가 본 집을 기록하고 비교해요</small></span><svg class="go"><use href="#i-chevron"/></svg></button></div>` : ''}
      <div class="card"><div class="h-steps">${sc.pros.map(t => `<div class="h-step"><span class="h-step-i">좋은 점</span><div><strong>${esc(t)}</strong></div></div>`).join('')}
        ${sc.cons.map(t => `<div class="h-step"><span class="h-step-i" style="background:#fff3e8;color:#8a4b22">걸리는 점</span><div><strong>${esc(t)}</strong></div></div>`).join('')}</div>
        ${need.length ? `<div class="h-notice warn">${need.map(k => ME_FIELDS.find(f => f[0] === k)[1]).join(' · ')}: 아직 가정값이에요. MY에서 실제 숫자로 바꾸면 다시 계산돼요.</div>` : ''}</div>

      <div class="section-top"><h2>내집마련 도구</h2></div>
      <div class="h-grid2">
        <button class="h-tile" data-tool="plan"><span class="h-tile-icon"><svg><use href="#i-flag"/></svg></span><strong>구매 가능 금액</strong><small>현금·소득·대출 규칙</small></button>
        <button class="h-tile" data-tool="loan"><span class="h-tile-icon"><svg><use href="#i-calc"/></svg></span><strong>대출 계산기</strong><small>금리별 월 상환액</small></button>
        <button class="h-tile" data-tool="compare"><span class="h-tile-icon"><svg><use href="#i-wallet"/></svg></span><strong>전세 vs 매매</strong><small>미래 순자산 비교</small></button>
        <button class="h-tile" data-tool="move"><span class="h-tile-icon"><svg><use href="#i-swap"/></svg></span><strong>갈아타기</strong><small>매도·매수 자금 흐름</small></button>
      </div>

      <div class="section-top"><h2>지금 내 집</h2></div>
      <div class="card">
        <div class="h-row"><div><strong style="font-size:18px">${esc(ME.home.name)}</strong><p class="note" style="margin:2px 0 0">${ME.home.area}㎡ · 최근 실거래 ${won(ME.home.lastDeal)} (${ME.home.lastDealYm})</p></div></div>
        <div class="h-grid2" style="margin-top:12px">
          <div class="h-metric"><small>팔면 (예상)</small><strong>${won(v.sellPrice)}</strong></div>
          <div class="h-metric"><small>돌려줄 전세금</small><strong>${won(v.jeonse)}</strong></div>
          <div class="h-metric"><small>담보 대출</small><strong>${v.secured ? won(v.secured) : '입력 필요'}</strong></div>
          <div class="h-metric pos"><small>손에 남는 돈</small><strong>${won(s.net)}</strong></div>
        </div>
        <p class="h-muted" style="margin:10px 0 0">중개보수 ${won(s.fee)} 뺐어요 · 1주택 비과세 가정${s.overTax ? ' · 12억 넘는 부분은 양도세가 있어요' : ''}${ME.home.note ? ' · ' + esc(ME.home.note) : ''}</p>
      </div>

      <div class="h-grid2">
        <button class="h-tile" data-go="cycle"><span class="h-tile-icon"><svg><use href="#i-cycle"/></svg></span><strong>지금 시장은?</strong><small>서울·경기·인천 국면</small></button>
        <button class="h-tile" data-go="cmp"><span class="h-tile-icon"><svg><use href="#i-chart"/></svg></span><strong>동네 격차</strong><small>내 동네 ↔ 목표 동네</small></button>
      </div>

      <div class="section-top"><h2>관심 단지</h2><span class="h-chip" style="background:var(--light);color:var(--green)">${budget != null ? '예산 ' + won(budget) : '실거래 시세'}</span></div>
      <div class="card">${watch}${mine}
        <form class="h-form" data-form style="margin-top:14px">
          <div class="h-field full"><label for="c-name">직접 추가 · 단지 또는 동네 이름</label><input id="c-name" type="text" maxlength="40" placeholder="예: 목동 7단지" autocomplete="off" required></div>
          <div class="h-field"><label for="c-price">가격</label><div class="h-ctl"><input id="c-price" type="number" inputmode="decimal" step="0.1" placeholder="12.5" required><span class="unit">억원</span></div></div>
          <div class="h-field"><label for="c-memo">메모</label><input id="c-memo" type="text" maxlength="30" placeholder="59㎡, 호가" autocomplete="off"></div>
          <button class="h-btn" style="grid-column:1/-1" type="submit"><svg><use href="#i-plus"/></svg>관심 단지 추가</button>
        </form>
        <p class="h-muted" style="margin:10px 0 0">위 목록은 국토교통부 실거래 최근 12개월 중간값 · 직접 추가한 건 입력한 가격</p></div>

      <div class="section-top"><h2>내 일정</h2></div>
      <div class="card"><div class="h-steps">${dates.map(([d, t]) => `<div class="h-step ${d < ym ? 'past' : ''}"><span class="h-step-i">${d.replace('-', '.')}</span><div><strong>${esc(t)}</strong></div></div>`).join('')}</div></div>
      <p class="h-muted">개인 숫자는 이 앱 안에만 저장돼요. 계산 결과는 계획용 참고치이며 실제 대출 승인·세금은 은행·세무사 확인이 필요해요.</p>
    </section>`;

  const $ = q => root.querySelectorAll(q);
  $('[data-pick]').forEach(b => (b.onclick = () => nav.setScn(b.dataset.pick)));
  $('[data-ready]').forEach(b => (b.onclick = () => nav.openReady()));
  $('[data-rep]').forEach(b => (b.onclick = () => nav.openReports()));
  $('[data-road]').forEach(b => (b.onclick = () => nav.openRoad()));
  $('[data-scn]').forEach(b => (b.onclick = () => nav.useScenario(b.dataset.scn)));
  $('[data-tool]').forEach(b => (b.onclick = () => nav.openTools(b.dataset.tool)));
  $('[data-tab]').forEach(b => (b.onclick = () => nav.tab(b.dataset.tab)));
  $('[data-go]').forEach(b => (b.onclick = () => nav.openCycle(b.dataset.go === 'cmp' ? 'cmp' : 'all')));
  $('[data-cx]').forEach(r => (r.onclick = () => nav.openWatch(r.dataset.cx, +r.dataset.size)));
  $('[data-del]').forEach(b => (b.onclick = () => nav.delCand(b.dataset.del)));
  root.querySelector('[data-form]').onsubmit = e => {
    e.preventDefault();
    const name = root.querySelector('#c-name').value.trim(), price = +root.querySelector('#c-price').value, memo = root.querySelector('#c-memo').value.trim();
    if (!name || !(price > 0)) return nav.toast('이름과 가격을 넣어 주세요');
    nav.addCand({ name, price: Math.round(price * 1e8), memo });
  };
}
