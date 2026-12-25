// 👋 공개판 — 처음 시작(빈 칸) · 홈 · 담은 집 · 내 정보
import { REGIONS, COMPLEXES } from '../data/homes.js';
import { mascot, say } from '../mascot.js';
import { NEWS } from '../data/extra.js';
import { won, wonw, esc } from '../format.js';

const REG = { seoul: '서울', gyeonggi: '경기', incheon: '인천' };
export const EMPTY = { mode: null, cash: null, income: null, first: null, sale: null, debt: null };
const F = {
  buy: [['cash', '모은 돈', '억원', '예금·주식에 돌려받을 전세금까지'], ['income', '1년 소득 (세금 떼기 전)', '만원', '부부가 함께 사면 더해서']],
  move: [['sale', '지금 집을 팔면 받을 가격', '억원', '최근 실거래가를 참고하세요'], ['debt', '갚을 돈', '억원', '남은 대출 + 돌려줄 전세금. 없으면 0'], ['cash', '더 보탤 돈', '억원', '예금·주식 등. 없으면 0'], ['income', '1년 소득 (세금 떼기 전)', '만원', '부부가 함께 사면 더해서']],
};
const unitOf = u => (u === '억원' ? 1e8 : 1e4);
const show = (v, u) => (v == null ? '' : +(v / unitOf(u)).toFixed(2));

export function renderStart(root, { p }, nav) {
  if (!p.mode) {
    root.innerHTML = `<section class="screen start">
      <div class="mc-c">${mascot('hello', 132)}</div><div class="page-head"><h1>내 돈으로<br>어떤 집을 살 수 있을까?</h1><p>숫자 몇 개만 넣으면 살 수 있는 집값과 동네를 보여 드려요.</p></div>
      <button class="st-pick" data-mode="buy"><b>🏠 집이 없어요</b><small>첫 집이나 다시 살 집을 찾아요</small></button>
      <button class="st-pick" data-mode="move"><b>🔁 집이 있어요</b><small>팔고 다른 집으로 옮기고 싶어요</small></button>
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
    ${say('money', p.mode === 'buy' ? '모은 돈이랑 소득만 알려 주세요!' : '팔 집값이랑 갚을 돈부터 볼게요!')}
    <form class="card st-form" data-form novalidate>${fs.map(([k, l, u, h]) => `<div class="st-f"><label for="s-${k}">${l}</label>
        <div class="h-ctl"><input id="s-${k}" type="number" inputmode="decimal" min="0" step="any" data-k="${k}" data-u="${u}" value="${show(p[k], u)}" placeholder="숫자 입력"><span class="unit">${u}</span></div><small data-live="${k}">${h}</small></div>`).join('')}
      ${p.mode === 'buy' ? `<div class="st-f"><label>지금까지 집을 가진 적이 있나요?</label><div class="h-toggle"><button type="button" class="${p.first === true ? 'on' : ''}" data-first="1">없어요</button><button type="button" class="${p.first === false ? 'on' : ''}" data-first="0">있어요</button></div><small>한 번도 없으면 '생애최초'라 대출을 더 받을 수 있어요. 배우자도 없어야 해요.</small></div>` : ''}
      <button class="h-btn" type="submit">살 수 있는 집값 보기</button></form></section>`;
  const read = () => { const o = {}; root.querySelectorAll('[data-k]').forEach(i => { const s = i.value.trim(), x = +s; o[i.dataset.k] = s === '' || !Number.isFinite(x) || x < 0 ? null : x * unitOf(i.dataset.u); }); return o; };
  root.querySelector('[data-back]').onclick = () => nav.setProfile({ mode: null });
  root.querySelectorAll('[data-k]').forEach(i => (i.oninput = () => { const x = +i.value, el = root.querySelector(`[data-live="${i.dataset.k}"]`), f = fs.find(q => q[0] === i.dataset.k);
    const v = x * unitOf(i.dataset.u); el.textContent = i.value.trim() === '' ? f[3] : `= ${wonw(v)}${(i.dataset.u === '억원' && x > 100) ? ' · 단위가 억원이 맞나요?' : (i.dataset.u === '만원' && x > 0 && x < 100) ? ' · 단위가 만원이 맞나요?' : ''}`; }));
  root.querySelectorAll('[data-first]').forEach(b => (b.onclick = () => nav.setProfile({ ...read(), first: b.dataset.first === '1' })));
  root.querySelector('[data-form]').onsubmit = e => {
    e.preventDefault(); const o = read(), miss = fs.find(([k]) => o[k] == null);
    if (miss) { nav.toast(`'${miss[1]}'을(를) 넣어 주세요. 없으면 0`); root.querySelector(`#s-${miss[0]}`).focus(); return; }
    if (p.mode === 'buy' && p.first == null) return nav.toast('집을 가진 적이 있는지 골라 주세요');
    nav.setProfile(o, true);
  };
}

const LOCK = { ltv: '집값에 비해 빌릴 수 있는 비율', cap: '집값별 대출 상한', dsr: '내 소득' };
const TERMS = [['LTV', '집값의 몇 %까지 빌릴 수 있는지예요. 서울은 보통 40%, 생애최초는 70%예요.'], ['DSR', '1년 소득 중 대출 갚는 데 쓸 수 있는 비율이에요. 은행은 40%까지 봐요.'], ['스트레스 금리', '나중에 금리가 오를 것까지 쳐서 심사하는 방식이에요. 실제 이자는 아니지만 한도가 줄어요.'], ['토지거래허가', '서울 전체와 경기 일부는 살 때 허가를 받고, 직접 들어가 2년 살아야 해요.'], ['59㎡ · 84㎡', '각각 옛날 25평형, 34평형 정도예요.']];

export function renderHome(root, { p, r, budget, size, region, saved, checks, reports = [], market }, nav) {
  if (!r) {
    root.innerHTML = `<section class="screen home"><div class="page-head"><h1>안녕하세요!</h1></div>${say('money', '숫자를 넣으면 내 예산부터 보여 드려요.')}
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
  const steps = [['money', '내 예산 알기', true, null], ['pick', '마음에 드는 집 3곳 담기', saved.length >= 3, `지금 ${saved.length}곳`], ['visit', '직접 가 보고 보고서 쓰기', reports.length > 0, reports.length ? `${reports.length}곳 기록했어요` : '낮과 저녁에 한 번씩'], ['bank', '은행 두 곳에서 한도 확인', !!checks.bank, '이 앱의 숫자는 참고용이에요'], ['check', '계약 전 등기부등본 확인', !!checks.check, '집주인과 빚을 확인해요']];
  root.innerHTML = `<section class="screen home">
    <article class="h-hero"><div class="h-hero-top"><p>살 수 있는 집값</p><button class="h-chip" data-edit>숫자 고치기</button></div>
      <div class="h-amount" style="margin:8px 0 14px">${budget > 0 ? wonw(budget) : '아직 어려워요'}</div>
      ${budget > 0 ? `<div class="rd-sum"><div><span>내 돈</span><b>${wonw(r.cash)}</b></div><div><span>대출</span><b>+${wonw(r.loan)}</b></div><div><span>세금·중개비·이사비</span><b>−${wonw(r.costs)}</b></div></div>
      <p style="margin-top:12px;font-size:15px;line-height:1.6">${r.loan > 0 ? `한 달에 약 <b style="color:#fff">${Math.round(r.monthly / 1e4).toLocaleString()}만원</b>씩 30년 갚아요(금리 5%). 대출을 더 못 받는 이유는 ${LOCK[r.lock] || '한도'} 때문이에요.` : '소득이 없으면 대출이 거의 나오지 않아요.'}</p>` : '<p>내 돈이 세금과 중개비보다 적어요. 숫자를 다시 확인해 보세요.</p>'}</article>

    <div class="section-top"><h2>갈 수 있는 동네</h2><span class="rdy-p" style="flex-wrap:nowrap">${[59, 84].map(s => `<button class="chip ${s === size ? 'on' : ''}" data-size="${s}">${s === 59 ? '25평' : '34평'}</button>`).join('')}</span></div>
    <div class="card"><div class="seg" style="grid-template-columns:repeat(3,1fr)">${Object.entries(REG).map(([k, l]) => `<button class="${k === region ? 'on' : ''}" data-region="${k}">${l}</button>`).join('')}</div>
      ${say(can.length ? 'happy' : 'worry', can.length ? `${REG[region]} ${can.length}개 ${word}가 예산 안이에요!` : `${REG[region]}은 평균적인 ${size === 59 ? '25평' : '34평'}이 아직 비싸요. 가까운 순서로 보여 드릴게요.`).replace('mc-say', 'mc-say st-lead')}
      ${(can.length ? can.slice(0, 5) : near).map(t => `<div class="h-list-row cand" data-gu="${t.key}" role="button" tabindex="0"><div class="details"><strong>${esc(t.name)}</strong><small>${t[key] <= budget ? '예산 안' : won(t[key] - budget) + ' 모자라요'}</small></div><div class="price">${won(t[key])}</div></div>`).join('')}
      <button class="h-btn" data-map style="margin-top:14px">예산 안 아파트 ${nCx.toLocaleString()}곳 보기</button>
      ${region === 'seoul' || p.first ? '' : '<p class="note">대출은 규제지역 기준으로 짜게 계산했어요. 인천과 경기 일부는 더 나올 수 있어요.</p>'}</div>

    ${market ? marketCard(market) : ''}

    <div class="section-top"><h2>집 사는 순서</h2></div>
    ${say(steps.every(s => s[2]) ? 'key' : 'note', steps.every(s => s[2]) ? '준비를 다 마쳤어요. 정말 멋져요!' : `다음은 '${steps.find(s => !s[2])[1]}'예요.`)}
    <div class="card rdy">${steps.map(([k, t, on, s]) => { const auto = k === 'money' || k === 'pick' || k === 'visit';
      return `<${auto ? 'div' : 'button'} class="rdy-i ${on ? 'on' : ''}" ${auto ? '' : `data-ck="${k}" aria-pressed="${on}"`}><i>${on ? '✓' : ''}</i><span><b>${t}</b>${s ? `<small>${s}${auto ? '' : ' · 했으면 누르기'}</small>` : ''}</span></${auto ? 'div' : 'button'}>`; }).join('')}</div>
    <button class="road-entry thin" data-rep><strong>📝 임장 보고서</strong><small>${reports.length ? `${reports.length}곳 기록 · 비교하고 공유하기` : '가 본 집을 눌러서 기록하기'}</small><svg><use href="#i-chevron"/></svg></button>
    ${saved.length ? `<button class="h-btn sub" data-saved style="margin-bottom:14px">담은 집 ${saved.length}곳 비교하기</button>` : ''}
    ${terms()}
    <p class="source">집값: 국토교통부 실거래가 최근 12개월 중간값. ${p.mode === 'move' ? '지금 집이 한 채이고 양도세가 없다고 보고 계산했어요. ' : ''}계획을 돕는 참고용이며 실제 대출과 세금은 은행·세무사에게 확인하세요.</p></section>`;
  const $ = q => root.querySelectorAll(q);
  $('[data-edit]').forEach(b => (b.onclick = () => nav.start()));
  $('[data-size]').forEach(b => (b.onclick = () => nav.setSize(+b.dataset.size)));
  $('[data-region]').forEach(b => (b.onclick = () => nav.setRegion(b.dataset.region)));
  $('[data-gu]').forEach(b => (b.onclick = () => nav.openGu(b.dataset.gu)));
  $('[data-map]').forEach(b => (b.onclick = () => nav.openInBudget()));
  $('[data-market]').forEach(b => (b.onclick = () => nav.tab('market')));
  $('[data-ck]').forEach(b => (b.onclick = () => nav.check(b.dataset.ck)));
  $('[data-rep]').forEach(b => (b.onclick = () => nav.openReports()));
  $('[data-saved]').forEach(b => (b.onclick = () => nav.openCart()));
}
const marketCard = m => `<button class="road-entry" data-market><span class="h-chip">지금 서울 시장</span><strong>${m.icon} ${m.title}</strong><small>📌 ${NEWS.short} (${NEWS.src})</small><svg><use href="#i-chevron"/></svg></button>`;
const terms = () => `<div class="card st-terms"><h3>모르는 말이 있나요?</h3>${TERMS.map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`).join('')}</div>`;

export function renderSaved(root, { saved, parts, hasBudget }, nav) {
  root.innerHTML = `<section class="screen"><button class="h-back" data-b><svg><use href="#i-back"/></svg>지도</button>
    <div class="page-head"><h1>담은 집</h1><p>${saved.length ? '같은 조건으로 나란히 비교해요.' : ''}</p></div>${saved.length ? '' : say('empty', '아직 담은 집이 없어요. 지도에서 골라 볼까요?')}
    ${saved.map(c => { const b = hasBudget ? parts(c.price, c.size) : null; return `<div class="card"><div class="h-row"><div><strong style="font-size:18px">${esc(c.name)}</strong><p class="note" style="margin:2px 0 0">${esc(c.dong)} · ${c.size}㎡ · ${c.year}년</p></div><button class="circle-button" data-del="${esc(c.id)}" aria-label="빼기"><svg><use href="#i-trash"/></svg></button></div>
      <div class="h-grid2" style="margin-top:12px"><div class="h-metric"><small>시세</small><strong>${won(c.price)}</strong></div>${b ? `<div class="h-metric ${b.gap >= 0 ? 'pos' : 'neg'}"><small>${b.gap >= 0 ? '사고 남는 돈' : '모자란 돈'}</small><strong>${won(Math.abs(b.gap))}</strong></div><div class="h-metric"><small>대출</small><strong>${won(b.loan)}</strong></div><div class="h-metric"><small>한 달에 갚을 돈</small><strong>${Math.round(b.monthly / 1e4).toLocaleString()}만원</strong></div>` : ''}</div>
      <button class="h-btn sub" data-cx="${esc(c.cid)}" data-s="${c.size}" style="margin-top:12px">자세히 보기</button></div>`; }).join('')}
    ${saved.length ? '' : '<button class="h-btn" data-b>지도 보기</button>'}</section>`;
  root.querySelectorAll('[data-b]').forEach(b => (b.onclick = () => nav.tab('map')));
  root.querySelectorAll('[data-del]').forEach(b => (b.onclick = () => nav.unsave(b.dataset.del)));
  root.querySelectorAll('[data-cx]').forEach(b => (b.onclick = () => nav.openComplexAt(b.dataset.cx, +b.dataset.s)));
}

export function renderInfo(root, { p, canSave }, nav) {
  const fs = p.mode ? F[p.mode] : [];
  root.innerHTML = `<section class="screen"><div class="page-head"><h1>내 정보</h1><p>넣은 숫자는 이 휴대폰에만 저장돼요.</p></div>
    <div class="card"><h3>내 숫자</h3>${p.mode && p.income != null ? fs.map(([k, l]) => `<div class="h-list-row h-row"><span>${l}</span><b>${wonw(p[k] || 0)}</b></div>`).join('') + (p.mode === 'buy' ? `<div class="h-list-row h-row"><span>집 가진 적</span><b>${p.first ? '없음 (생애최초)' : '있음'}</b></div>` : '') : '<p class="note">아직 넣은 숫자가 없어요.</p>'}
      <button class="h-btn" data-start style="margin-top:14px">${p.income != null ? '숫자 고치기' : '숫자 넣기'}</button></div>
    <div class="card"><h3>계산기</h3><div class="h-grid2"><button class="h-tile" data-tool="loan"><strong>대출 계산기</strong><small>한 달에 얼마 갚나</small></button><button class="h-tile" data-tool="compare"><strong>전세 vs 매매</strong><small>어느 쪽이 나을까</small></button></div></div>
    <button class="road-entry thin" data-tuto><strong>사용법 다시 보기</strong><small>홈이가 1분 안에 알려 드려요</small><svg><use href="#i-chevron"/></svg></button>
    <div class="card"><h3>모두 지우기</h3><p class="note">${canSave ? '숫자, 담은 집, 보고서와 사진을 지우고 처음부터 시작해요.' : '이 브라우저에서는 저장이 안 돼요. 닫으면 숫자가 사라져요.'}</p><button class="h-btn danger" data-reset>모든 기록 지우기</button></div>
    <p class="source">헬로! 내집마련 1.2 · 시세 출처: 국토교통부 아파트매매 실거래가. 계산은 2026년 12월 대출·세금 규칙을 단순하게 옮긴 참고용이에요. 투자를 권하는 앱이 아니에요.</p></section>`;
  root.querySelector('[data-start]').onclick = () => nav.start();
  root.querySelectorAll('[data-tool]').forEach(b => (b.onclick = () => nav.openTools(b.dataset.tool)));
  root.querySelector('[data-tuto]').onclick = () => nav.tutorial();
  root.querySelector('[data-reset]').onclick = () => nav.reset();
}
