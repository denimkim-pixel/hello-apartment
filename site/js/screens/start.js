// 👋 공개판 — 처음 시작(빈 칸) · 홈 · 담은 집 · 내 정보
import { VERSION } from '../version.js';
import { RULES_AS_OF } from '../rules-2026.js';
import { REGIONS, COMPLEXES } from '../data/homes.js';
import { mascot, say, growth, perch, homeLevel, homePose, HOME_NAMES } from '../mascot.js';
import { NEWS } from '../data/extra.js';
import { homeCard, bindHome, homeOf } from './myhome.js';
import { won, wonw, esc } from '../format.js';

const REG = { seoul: '서울', gyeonggi: '경기', incheon: '인천' };
export const EMPTY = { mode: null, cash: null, income: null, first: null, sale: null, jeonse: null, debt: null };
const F = {
  buy: [['cash', '모은 돈', '억원', '예금·주식에 돌려받을 전세금까지'], ['income', '1년 소득 (세금 떼기 전)', '만원', '부부가 함께 사면 더해서']],
  move: [['sale', '지금 집을 팔면 받을 가격', '억원', '최근 실거래가를 참고하세요'], ['jeonse', '돌려줄 전세금', '억원', '세입자가 없으면 0'], ['debt', '갚을 대출', '억원', '주택담보대출과 이 집을 담보로 받은 다른 대출까지. 없으면 0'], ['cash', '더 보탤 돈', '억원', '예금·주식 등. 없으면 0'], ['income', '1년 소득 (세금 떼기 전)', '만원', '부부가 함께 사면 더해서']],
};
const unitOf = u => (u === '억원' ? 1e8 : 1e4);
const show = (v, u) => (v == null ? '' : +(v / unitOf(u)).toFixed(2));

export function renderStart(root, { p, home }, nav) {
  if (!p.mode) {
    root.innerHTML = `<section class="screen start">
      <div class="page-head st-top"><h1>내 돈으로<br>어떤 집을 살 수 있을까?</h1></div><div class="st-stand"><p>숫자 몇 개만 넣으면<br>살 수 있는 집값과<br>동네를 보여 드려요.</p>${mascot("hello", 148)}</div>
      <button class="st-pick" data-mode="buy"><b>내 집을 갖고 싶어요</b><small>첫 집도, 다시 사는 집도 좋아요</small></button>
      <button class="st-pick" data-mode="move"><b>다른 집으로 옮기고 싶어요</b><small>지금 집을 팔고 다음 집을 찾아요</small></button>
      <button class="h-btn sub" data-skip>숫자 없이 시세만 둘러보기</button>
      <p class="h-muted" style="text-align:center;margin-top:16px">가입이 없어요. 넣은 숫자는 이 휴대폰에만 저장돼요.</p></section>`;
    root.querySelectorAll('[data-mode]').forEach(b => (b.onclick = () => nav.setProfile({ mode: b.dataset.mode })));
    root.querySelector('[data-skip]').onclick = () => nav.skip();
    return;
  }
  const fs = F[p.mode];
  root.innerHTML = `<section class="screen start">
    <button class="h-back" data-back><svg><use href="#i-back"/></svg>처음으로</button>
    <div class="page-head"><h1>${p.mode === 'buy' ? '내 돈 알려주기' : '지금 집과 내 돈'}</h1><p>대략이어도 괜찮아요. 나중에 고칠 수 있어요.</p></div>
    ${p.mode === 'move' ? homePick(home) : ''}
    <form class="card st-form" data-form novalidate>${fs.map(([k, l, u, h]) => `<div class="st-f"><label for="s-${k}">${l}</label>
        <div class="h-ctl"><input id="s-${k}" type="number" inputmode="decimal" min="0" step="any" data-k="${k}" data-u="${u}" value="${show(p[k], u)}" placeholder="숫자 입력"><span class="unit">${u}</span></div><small data-live="${k}">${h}</small></div>`).join('')}
      ${p.mode === 'buy' ? `<div class="st-f"><label>이번에 사면 생애 첫 집인가요?</label><div class="h-toggle"><button type="button" class="${p.first === true ? 'on' : ''}" data-first="1">네, 처음이에요</button><button type="button" class="${p.first === false ? 'on' : ''}" data-first="0">아니요</button></div><small>처음이면 '생애최초'라 대출을 더 받을 수 있어요. 배우자도 집을 가진 적이 없어야 해요.</small></div>` : ''}
      <button class="h-btn" type="submit">살 수 있는 집값 보기</button></form></section>`;
  const read = () => { const o = {}; root.querySelectorAll('[data-k]').forEach(i => { const s = i.value.trim(), x = +s; o[i.dataset.k] = s === '' || !Number.isFinite(x) || x < 0 ? null : x * unitOf(i.dataset.u); }); return o; };
  const hp = root.querySelector('[data-hpick]'); if (hp) hp.onclick = () => { nav.setProfile(read()); nav.openHome(); };
  const hv = root.querySelector('[data-hprice]'); if (hv) hv.onclick = () => nav.setProfile({ ...read(), sale: homeOf(home).price });
  root.querySelector('[data-back]').onclick = () => nav.setProfile({ mode: null });
  root.querySelectorAll('[data-k]').forEach(i => (i.oninput = () => { const x = +i.value, el = root.querySelector(`[data-live="${i.dataset.k}"]`), f = fs.find(q => q[0] === i.dataset.k);
    const v = x * unitOf(i.dataset.u); el.textContent = i.value.trim() === '' ? f[3] : `= ${wonw(v)}${(i.dataset.u === '억원' && x > 100) ? ' · 단위가 억원이 맞나요?' : (i.dataset.u === '만원' && x > 0 && x < 100) ? ' · 단위가 만원이 맞나요?' : ''}`; }));
  root.querySelectorAll('[data-first]').forEach(b => (b.onclick = () => nav.setProfile({ ...read(), first: b.dataset.first === '1' })));
  root.querySelector('[data-form]').onsubmit = e => {
    e.preventDefault(); const o = read(), miss = fs.find(([k]) => o[k] == null);
    if (miss) { nav.toast(`'${miss[1]}'을(를) 넣어 주세요. 없으면 0`); root.querySelector(`#s-${miss[0]}`).focus(); return; }
    if (p.mode === 'buy' && p.first == null) return nav.toast('생애 첫 집인지 골라 주세요');
    nav.setProfile(o, true);
  };
}

const homePick = home => { const h = homeOf(home); return `<div class="card st-home">${h ? `<small>지금 집</small><strong>${esc(h.c.name)}</strong><p class="note">${h.size}㎡ 요즘 시세 ${wonw(h.price)}</p><div class="h-split"><button class="h-btn" data-hprice>판매 가격에 넣기</button><button class="h-btn sub" data-hpick>다른 집 고르기</button></div>` : '<strong>지금 집의 시세를 모르세요?</strong><p class="note">집을 고르면 요즘 실거래가를 채워 드려요. 안 해도 괜찮아요.</p><button class="h-btn sub" data-hpick>지금 집 찾기</button>'}</div>`; };
const LOCK = { ltv: '집값에 비해 빌릴 수 있는 비율', cap: '집값별 대출 상한', dsr: '내 소득' };
const TERMS = [['LTV', '집값의 몇 %까지 빌릴 수 있는지예요. 서울은 보통 40%, 생애최초는 70%예요.'], ['DSR', '1년 소득 중 대출 갚는 데 쓸 수 있는 비율이에요. 은행은 40%까지 봐요.'], ['스트레스 금리', '나중에 금리가 오를 것까지 쳐서 심사하는 방식이에요. 실제 이자는 아니지만 한도가 줄어요.'], ['토지거래허가', '서울 전체와 경기 일부는 살 때 허가를 받고, 직접 들어가 2년 살아야 해요.'], ['59㎡ · 84㎡', '각각 옛날 25평형, 34평형 정도예요.']];

const GO = '<svg class="go"><use href="#i-chevron"/></svg>';
export function renderHome(root, { p, r, budget, size, region, saved, checks, reports = [], market, plan = {}, goal, mv }, nav) {
  if (!r) {
    root.innerHTML = `<section class="screen home"><div class="page-head"><h1>안녕하세요!</h1></div>
      <button class="st-pick" data-start><b>내 예산 계산하기</b><small>1분이면 돼요</small></button>
      <button class="st-pick" data-map><b>시세 지도 보기</b><small>서울·경기·인천 실거래가</small></button>${market ? marketCard(market) : ''}${terms()}</section>`;
    root.querySelector('[data-start]').onclick = () => nav.start(); root.querySelector('[data-map]').onclick = () => nav.tab('map');
    const m = root.querySelector('[data-market]'); if (m) m.onclick = () => nav.tab('market');
    return;
  }
  const key = size === 59 ? 'p59' : 'p84', tiles = REGIONS[region].tiles.filter(t => t[key] != null);
  const can = tiles.filter(t => t[key] <= budget).sort((a, b) => b[key] - a[key]), near = tiles.filter(t => t[key] > budget).sort((a, b) => a[key] - b[key]).slice(0, 3);
  const nCx = COMPLEXES.filter(c => c.gu.startsWith(region + ':') && c.price[size] != null && c.price[size] <= budget).length;
  const word = region === 'seoul' ? '구' : region === 'gyeonggi' ? '시' : '동네';
  const steps = [['money', '내 예산 알기', true, null], ['goal', '목표 집값 정하기', !!plan.goal, '목표 집 계획에서 정해요'], ['pick', '마음에 드는 집 3곳 담기', saved.length >= 3, `지금 ${saved.length}곳`], ['visit', '직접 가 보고 보고서 쓰기', reports.length > 0, reports.length ? `${reports.length}곳 기록했어요` : '낮과 저녁에 한 번씩'], ['bank', '은행 두 곳에서 한도 확인', !!checks.bank, '이 앱의 숫자는 참고용이에요'], ['pay', '한 달 상환액이 감당할 만한지 확인', !!(goal && plan.maxPay && goal.monthly <= plan.maxPay), !goal || !plan.maxPay ? '목표 집 계획에서 한도를 정해요' : goal.monthly <= plan.maxPay ? '정한 한도 안이에요' : '정한 한도를 넘어요'], ['calm', '일주일 뒤에도 사고 싶은지 생각하기', !!checks.calm, '급한 마음이면 한 번 쉬어 가요'], ['check', '계약 전 등기부등본 확인', !!checks.check, '집주인과 빚을 확인해요']];
  const lv = homeLevel(steps.filter(x => x[2]).length, steps.length), greet = ['오늘은 어디를 볼까요?', '천천히 같이 찾아볼게요', '새 소식도 챙겨 둘게요', '마음에 드는 집, 있었나요?'][new Date().getDate() % 4];
  root.innerHTML = `<section class="screen home">
    ${perch(`<h1>${greet}</h1><p>내집이는 지금 ${HOME_NAMES[lv]}에 살아요</p>`, homePose(lv), 118)}
    <article class="h-hero"><div class="h-hero-top"><p>${mv ? '지금 집을 팔고 살 수 있는 집값' : '살 수 있는 집값'}</p><button class="h-chip" data-edit>숫자 고치기</button></div>
      <div class="h-amount" style="margin:8px 0 14px">${budget > 0 ? wonw(budget) : '아직 어려워요'}</div>${mv && budget > 0 ? `<p class="mv-line ${mv.diff >= 0 ? 'up' : ''}">${mv.diff === 0 ? '지금 집과 같은 값이에요' : `지금 집보다 <b>${wonw(Math.abs(mv.diff))}</b> ${mv.diff > 0 ? '높은 집까지 갈 수 있어요' : '낮은 집이에요'}`}</p>` : ''}
      ${budget > 0 ? `<div class="rd-sum">${mv ? `<div><span>집 팔고 남는 돈</span><b>${wonw(mv.net)}</b></div><div><span>더 보탤 돈${mv.partner ? ' (함께)' : ''}</span><b>+${wonw(r.cash - mv.net)}</b></div>` : `<div><span>내 돈</span><b>${wonw(r.cash)}</b></div>`}<div><span>대출</span><b>+${wonw(r.loan)}</b></div><div><span>세금·중개비·이사비</span><b>−${wonw(r.costs)}</b></div></div>
      <p style="margin-top:12px;font-size:15px;line-height:1.6">${r.loan > 0 ? `한 달에 약 <b style="color:#fff">${Math.round(r.monthly / 1e4).toLocaleString()}만원</b>씩 30년 갚아요(금리 5%). 대출을 더 못 받는 이유는 ${LOCK[r.lock] || '한도'} 때문이에요.` : '소득이 없으면 대출이 거의 나오지 않아요.'}</p><button class="h-btn" data-feed>이 예산으로 피드 보기 <svg><use href="#i-chevron"/></svg></button>` : '<p>내 돈이 세금과 중개비보다 적어요. 숫자를 다시 확인해 보세요.</p>'}</article>

    ${mv ? moveCard(mv, r) : ''}
    <div class="card nav-list">
      <button data-plan><span class="h-tile-icon"><svg><use href="#i-flag"/></svg></span><span><strong>목표 집 계획</strong><small>${goal ? `${wonw(plan.goal)}까지 ${goal.gap >= 0 ? '살 수 있어요' : `${wonw(-goal.gap)} 모자라요`}` : '목표를 정하면 모자란 돈을 계산해요'}</small></span>${GO}</button>
      <button data-saved><span class="h-tile-icon"><svg><use href="#i-cart"/></svg></span><span><strong>담은 집</strong><small>${saved.length ? `${saved.length}곳 비교하기` : '지도에서 마음에 드는 집을 담아요'}</small></span>${GO}</button>
      <button data-rep><span class="h-tile-icon"><svg><use href="#i-note"/></svg></span><span><strong>임장 보고서</strong><small>${reports.length ? `${reports.length}곳 기록했어요` : '가 본 집을 사진과 함께 기록해요'}</small></span>${GO}</button></div>

    <div class="section-top"><h2>갈 수 있는 동네</h2><span class="rdy-p" style="flex-wrap:nowrap">${[59, 84].map(s => `<button class="chip ${s === size ? 'on' : ''}" data-size="${s}">${s === 59 ? '25평' : '34평'}</button>`).join('')}</span></div>
    <div class="card"><div class="seg" style="grid-template-columns:repeat(3,1fr)">${Object.entries(REG).map(([k, l]) => `<button class="${k === region ? 'on' : ''}" data-region="${k}">${l}</button>`).join('')}</div>
      <p class="lead-line">${can.length ? `${REG[region]} <b>${can.length}</b>개 ${word}가 예산 안이에요` : `${REG[region]}은 평균적인 ${size === 59 ? '25평' : '34평'}이 아직 비싸요. 가까운 순서예요.`}</p>
      ${(can.length ? can.slice(0, 5) : near).map(t => `<div class="h-list-row cand" data-gu="${t.key}" role="button" tabindex="0"><div class="details"><strong>${esc(t.name)}</strong><small>${t[key] <= budget ? '예산 안' : won(t[key] - budget) + ' 모자라요'}</small></div><div class="price">${won(t[key])}</div></div>`).join('')}
      <button class="h-btn" data-map style="margin-top:14px">예산 안 아파트 ${nCx.toLocaleString()}곳 보기</button>
      ${region === 'seoul' || p.first ? '' : '<p class="note">대출은 규제지역 기준으로 짜게 계산했어요. 인천과 경기 일부는 더 나올 수 있어요.</p>'}</div>

    ${market ? marketCard(market) : ''}

    <div class="section-top"><h2>집 사는 순서</h2></div>
    ${growth(steps.filter(s => s[2]).length, steps.length)}
    <div class="card rdy">${steps.map(([k, t, on, s]) => { const auto = !['bank', 'calm', 'check'].includes(k);
      return `<${auto ? 'div' : 'button'} class="rdy-i ${on ? 'on' : ''}" ${auto ? '' : `data-ck="${k}" aria-pressed="${on}"`}><i>${on ? '✓' : ''}</i><span><b>${t}</b>${s ? `<small>${s}${auto ? '' : ' · 했으면 누르기'}</small>` : ''}</span></${auto ? 'div' : 'button'}>`; }).join('')}</div>
    ${terms()}
    <button class="fb-link" data-fb>써 보니 어떠세요? 의견 보내기</button>
    <p class="source">집값: 국토교통부 실거래가 최근 12개월 중간값. ${p.mode === 'move' ? '지금 집이 한 채이고 양도세가 없다고 보고 계산했어요. ' : ''}계획을 돕는 참고용이며 실제 대출과 세금은 은행·세무사에게 확인하세요.</p></section>`;
  const $ = q => root.querySelectorAll(q);
  $('[data-edit]').forEach(b => (b.onclick = () => nav.start()));
  $('[data-size]').forEach(b => (b.onclick = () => nav.setSize(+b.dataset.size)));
  $('[data-region]').forEach(b => (b.onclick = () => nav.setRegion(b.dataset.region)));
  $('[data-gu]').forEach(b => (b.onclick = () => nav.openGu(b.dataset.gu)));
  $('[data-map]').forEach(b => (b.onclick = () => nav.openInBudget()));
  $('[data-market]').forEach(b => (b.onclick = () => nav.tab('market')));
  $('[data-ck]').forEach(b => (b.onclick = () => nav.check(b.dataset.ck)));
  $('[data-feed]').forEach(b => (b.onclick = () => nav.setFeedOpen()));
  $('[data-plan]').forEach(b => (b.onclick = () => nav.openPlan()));
  $('[data-rep]').forEach(b => (b.onclick = () => nav.openReports()));
  $('[data-saved]').forEach(b => (b.onclick = () => nav.openCart()));
  root.querySelector('[data-fb]').onclick = () => nav.openFeedback();
}
const moveCard = (m, r) => `<div class="card mv-card">${m.short ? `<h3>팔아도 갚을 돈이 남아요</h3><p class="note">전세금과 대출을 모두 갚으려면 ${wonw(m.short)}이 더 있어야 해요. 숫자를 다시 확인해 보세요.</p>` : m.diff < 0 ? `<h3>지금 집과 같은 값으로 옮기려면</h3>${m.needIncome ? '<p class="note">둘 중 하나만 채워도 돼요.</p>' : ''}
      <div class="h-list-row h-row"><span>1년 소득이</span><b>${m.needIncome ? `${wonw(m.needIncome)} 이상` : '늘어도 대출 한도에 걸려요'}</b></div>
      <div class="h-list-row h-row"><span>더 보탤 돈이</span><b>${wonw(m.needCash)} 더</b></div>` : '<h3>옮기면 이렇게 바뀌어요</h3>'}
      ${m.short ? '' : `<div class="mv-debt"><div><small>지금 갚을 돈</small><strong>${wonw(m.owed)}</strong></div><svg><use href="#i-chevron"/></svg><div><small>옮긴 뒤 대출</small><strong>${wonw(r.loan)}</strong></div></div>
      <p class="note">${r.loan < m.owed ? `갚을 돈은 ${wonw(m.owed - r.loan)} 줄어요.${m.diff < 0 ? ' 집값은 낮아져도 빚이 가벼워지는 선택이에요.' : ''}` : `갚을 돈은 ${wonw(r.loan - m.owed)} 늘어요.`}${m.jeonse ? ' 지금 갚을 돈에는 돌려줄 전세금도 들어 있어요.' : ''}${m.diff < 0 ? ' 급하지 않다면 소득이나 대출이 바뀔 때마다 다시 계산해 보세요.' : ''}</p>`}</div>`;
const marketCard = m => `<button class="road-entry" data-market><span class="h-chip">지금 서울 시장</span><strong>${m.icon} ${m.title}</strong><small>${NEWS.short} (${NEWS.src})</small><svg><use href="#i-chevron"/></svg></button>`;
const terms = () => `<div class="card st-terms"><h3>모르는 말이 있나요?</h3>${TERMS.map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`).join('')}</div>`;

export function renderSaved(root, { saved, parts, hasBudget }, nav) {
  root.innerHTML = `<section class="screen"><button class="h-back" data-b><svg><use href="#i-back"/></svg>지도</button>
    <div class="page-head"><h1>담은 집</h1><p>${saved.length ? '같은 조건으로 나란히 비교해요.' : ''}</p></div>${saved.length ? '' : say('empty', '아직 담은 집이 없어서 졸고 있었어요. 지도에서 골라 주세요.')}
    ${saved.length ? '<button class="h-btn" data-cmpgo style="margin-bottom:14px">시세 흐름 비교하기</button>' : ''}
    ${saved.map(c => { const b = hasBudget ? parts(c.price, c.size) : null; return `<div class="card"><div class="h-row"><div><strong style="font-size:18px">${esc(c.name)}</strong><p class="note" style="margin:2px 0 0">${esc(c.dong)} · ${c.size}㎡ · ${c.year}년</p></div><button class="circle-button" data-del="${esc(c.id)}" aria-label="빼기"><svg><use href="#i-trash"/></svg></button></div>
      <div class="h-grid2" style="margin-top:12px"><div class="h-metric"><small>시세</small><strong>${won(c.price)}</strong></div>${b ? `<div class="h-metric ${b.gap >= 0 ? 'pos' : 'neg'}"><small>${b.gap >= 0 ? '사고 남는 돈' : '모자란 돈'}</small><strong>${won(Math.abs(b.gap))}</strong></div><div class="h-metric"><small>대출</small><strong>${won(b.loan)}</strong></div><div class="h-metric"><small>한 달에 갚을 돈</small><strong>${Math.round(b.monthly / 1e4).toLocaleString()}만원</strong></div>` : ''}</div>
      <button class="h-btn sub" data-cx="${esc(c.cid)}" data-s="${c.size}" style="margin-top:12px">자세히 보기</button></div>`; }).join('')}
    ${saved.length ? '' : '<button class="h-btn" data-b>지도 보기</button>'}</section>`;
  root.querySelectorAll('[data-b]').forEach(b => (b.onclick = () => nav.tab('map')));
  const cg = root.querySelector('[data-cmpgo]'); if (cg) cg.onclick = () => nav.openCompare();
  root.querySelectorAll('[data-del]').forEach(b => (b.onclick = () => nav.unsave(b.dataset.del)));
  root.querySelectorAll('[data-cx]').forEach(b => (b.onclick = () => nav.openComplexAt(b.dataset.cx, +b.dataset.s)));
}

export function renderInfo(root, { p, home, canSave }, nav) {
  const fs = p.mode ? F[p.mode] : [];
  root.innerHTML = `<section class="screen">${perch('<h1>내 정보</h1><p>넣은 숫자는 이 휴대폰에만 저장돼요.</p>', 'note')}
    <div class="card"><h3>내 숫자</h3>${p.mode && p.income != null ? fs.map(([k, l]) => `<div class="h-list-row h-row"><span>${l}</span><b>${wonw(p[k] || 0)}</b></div>`).join('') + (p.mode === 'buy' ? `<div class="h-list-row h-row"><span>생애 첫 집</span><b>${p.first ? '네' : '아니요'}</b></div>` : '') : '<p class="note">아직 넣은 숫자가 없어요.</p>'}
      <button class="h-btn" data-start style="margin-top:14px">${p.income != null ? '숫자 고치기' : '숫자 넣기'}</button></div>
    ${p.mode === 'buy' && !home ? '' : homeCard(home, p)}
    <div class="card"><h3>계산기</h3><div class="h-grid2">${[['plan', '살 수 있는 집값', '조건을 바꿔 보기'], ['loan', '대출 계산기', '한 달에 얼마 갚나'], ['compare', '전세 vs 매매', '어느 쪽이 나을까'], ['move', '갈아타기', '팔고 사면 얼마 남나']].map(([k, a, b]) => `<button class="h-tile" data-tool="${k}"><strong>${a}</strong><small>${b}</small></button>`).join('')}</div></div>
    <div class="card"><h3>기록 옮기기</h3><p class="note">새 휴대폰으로 바꾸거나 기록을 지키고 싶을 때 써요. 보고서 사진은 들어가지 않아요. 사파리는 오래 안 쓰면 기록을 지울 수 있으니 홈 화면에 추가해 쓰거나 가끔 백업해 두세요.</p>
      <div class="h-split"><button class="h-btn sub" data-exp>백업 만들기</button><button class="h-btn sub" data-imp>백업 불러오기</button></div><input type="file" accept=".json,application/json" data-file hidden></div>
    <button class="road-entry thin" data-fb><strong>의견 보내기</strong><small>불편한 점이나 바라는 점을 알려 주세요</small><svg><use href="#i-chevron"/></svg></button>
    <button class="road-entry thin" data-tuto><strong>사용법 다시 보기</strong><small>내집이가 1분 안에 알려 드릴게요</small><svg><use href="#i-chevron"/></svg></button>
    <div class="card"><h3>모두 지우기</h3><p class="note">${canSave ? '숫자, 내 집, 담은 집, 보고서와 사진을 지우고 처음부터 시작해요.' : '이 브라우저에서는 저장이 안 돼요. 닫으면 숫자가 사라져요.'}</p><button class="h-btn danger" data-reset>모든 기록 지우기</button></div>
    <p class="source">헬로! 내집마련 ${VERSION} · ${RULES_AS_OF.replaceAll('-', '.')}에 확인한 대출·세금 규칙 · 시세 출처: 국토교통부 아파트매매·전월세 실거래가. 세대수·주차·용적률: 국토교통부 건축물대장. 지도 경계: 통계청 SGIS, 국가공간정보포털. 가입이 없고, 넣은 숫자와 사진은 서버로 보내지 않아요. 의견 보내기에 직접 적은 글만 전달돼요. 계산은 규칙을 단순하게 옮긴 참고용이에요. 투자를 권하는 앱이 아니에요.</p></section>`;
  root.querySelector('[data-start]').onclick = () => nav.start(); bindHome(root, nav);
  const file = root.querySelector('[data-file]'); root.querySelector('[data-exp]').onclick = () => nav.exportData(); root.querySelector('[data-imp]').onclick = () => file.click();
  file.onchange = async () => { const f = file.files[0]; if (f) nav.importData(await f.text()); file.value = ''; };
  root.querySelectorAll('[data-tool]').forEach(b => (b.onclick = () => nav.openTools(b.dataset.tool)));
  root.querySelector('[data-fb]').onclick = () => nav.openFeedback();
  root.querySelector('[data-tuto]').onclick = () => nav.tutorial();
  root.querySelector('[data-reset]').onclick = () => nav.reset();
}
