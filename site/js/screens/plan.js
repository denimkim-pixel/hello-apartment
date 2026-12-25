// 🎯 목표 집 계획 — 모자란 돈, 채우는 방법, 함께 살 때, 목표 가격대 동네, 일정
import { REGIONS } from '../data/homes.js';
import { monthsToFill, span } from '../calc/goal.js';
import { perch } from '../mascot.js';
import { won, wonw, esc } from '../format.js';

export const PLAN_DEFAULT = { goal: null, goalName: '', pCash: null, pIncome: null, together: false, perMonth: null, maxPay: null, dates: [] };
const man = v => `${Math.round(v / 1e4).toLocaleString()}만원`;
const mw = v => (Math.abs(v) < 1e8 ? man(v) : wonw(v));
const field = (id, label, unit, val, hint = '', ph = '') => `<div class="st-f"><label for="g-${id}">${label}</label><div class="h-ctl"><input id="g-${id}" type="number" inputmode="decimal" min="0" step="any" data-g="${id}" data-u="${unit}" value="${val == null ? '' : +(val / (unit === '억원' ? 1e8 : 1e4)).toFixed(2)}" placeholder="${ph || '숫자 입력'}"><span class="unit">${unit}</span></div>${hint ? `<small>${hint}</small>` : ''}</div>`;

/** calc(price, over) → { gap, cash, loan, monthly, max } · over: 바꿔 볼 값 { cash, income, together } */
export function renderPlan(root, { plan: g, size, saved, calc, done }, nav) {
  const head = '<button class="h-back" data-home><svg><use href="#i-back"/></svg>홈</button>' + perch('<h1>목표 집 계획</h1>', done && g.goal && calc(g.goal).gap >= 0 ? 'key' : 'money');
  if (!done) { root.innerHTML = `<section class="screen plan">${head}<p class="lead-line">먼저 내 돈을 알려 주세요. 그래야 목표까지 얼마가 모자란지 계산해요.</p><button class="h-btn" data-start>숫자 넣기</button></section>`;
    root.querySelector('[data-home]').onclick = () => nav.home(); root.querySelector('[data-start]').onclick = () => nav.start(); return; }
  const now = g.goal ? calc(g.goal) : null, ym = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 7);
  const goalCard = `<div class="card st-form"><h3>${g.goal ? '목표 바꾸기' : '어떤 집을 사고 싶으세요?'}</h3>${field('goal', '목표 집값', '억원', g.goal, saved.length ? '담은 집을 눌러도 돼요' : '지도에서 집을 담으면 여기서 고를 수 있어요', '예: 9')}
    ${saved.length ? `<div class="chips rdy-p">${saved.map(s => `<button class="chip ${g.goalName === s.name && g.goal === s.price ? 'on' : ''}" data-pick="${esc(s.id)}">${esc(s.name)} ${won(s.price)}</button>`).join('')}</div>` : ''}</div>`;
  let body = goalCard;
  if (now) {
    const ok = now.gap >= 0, prog = Math.min(100, Math.round(now.max / g.goal * 100)), m = monthsToFill(now.gap, g.perMonth);
    const solo = calc(g.goal, { together: false }), both = g.pCash != null || g.pIncome != null ? calc(g.goal, { together: true }) : null;
    const lev = [['돈을 1억 더 모으면', calc(g.goal, { cash: 1e8 }).max - now.max], ['1년 소득이 1,000만원 늘면', calc(g.goal, { income: 1e7 }).max - now.max], ['가진 돈이 5,000만원 줄면', calc(g.goal, { cash: -5e7 }).max - now.max]];
    const key = size === 59 ? 'p59' : 'p84', near = Object.values(REGIONS).flatMap(r => r.tiles.map(t => ({ ...t, r: r.label }))).filter(t => t[key] >= g.goal * .9 && t[key] <= g.goal * 1.03).sort((a, b) => b[key] - a[key]);
    body = `<article class="h-hero"><div class="h-hero-top"><div><p>${g.goalName ? esc(g.goalName) : '목표 집값'}</p><h2>${wonw(g.goal)}</h2></div><span class="h-chip">${size}㎡ · ${g.together ? '함께' : '내 돈으로'}</span></div>
        <div class="h-hero-main"><div><div class="h-amount">${mw(Math.abs(now.gap))}</div><p>${ok ? '사고도 남아요' : '모자라요'}</p></div><div class="ring" style="--progress:${prog}%"><div class="ring-inner"><strong>${prog}%</strong><small>목표 대비</small></div></div></div>
        <div class="h-hero-metrics"><div><span>내 돈</span><strong>${wonw(now.cash)}</strong></div><div><span>대출 · 한 달 ${man(now.monthly)}</span><strong>${wonw(now.loan)}</strong></div></div></article>
      <div class="card st-form"><h3>${ok ? '한 달에 갚을 돈' : '언제쯤 닿을까'}</h3>
        ${ok ? '' : field('perMonth', '한 달에 모을 수 있는 돈', '만원', g.perMonth, '', '예: 150') + (m == null ? '' : `<div class="h-notice"><b>${span(m)}</b> 뒤면 모자란 돈을 채워요. 집값과 대출 조건이 지금 그대로일 때예요. 그사이 집값이 오르면 더 걸려요.</div>`)}
        ${field('maxPay', '내가 감당할 한 달 상환액', '만원', g.maxPay, '생활비를 빼고 무리 없이 낼 수 있는 돈', '예: 200')}
        ${g.maxPay ? `<div class="h-notice ${now.monthly > g.maxPay ? 'warn' : ''}">${now.monthly > g.maxPay ? `예상 상환액 ${man(now.monthly)}은 정한 한도보다 ${man(now.monthly - g.maxPay)} 많아요.` : `예상 상환액 ${man(now.monthly)}은 정한 한도 안이에요.`}</div>` : ''}</div>
      <div class="card"><h3>살 수 있는 집값이 얼마나 바뀔까</h3>${lev.map(([t, x]) => `<div class="h-list-row h-row"><span>${t}</span><b class="${x < 0 ? 'rd-neg' : 'rd-pos'}">${x < 0 ? '−' : '+'}${mw(Math.abs(x))}</b></div>`).join('')}</div>
      <div class="card st-form"><h3>배우자·가족과 함께 사면</h3>${field('pCash', '함께 살 사람이 보탤 돈', '억원', g.pCash, '', '예: 1')}${field('pIncome', '그 사람의 1년 소득', '만원', g.pIncome, '내 소득에 이미 더했다면 비워 두세요', '예: 4000')}
        ${both ? `<div class="h-grid2"><div class="h-metric ${solo.gap >= 0 ? 'pos' : 'neg'}"><small>나만</small><strong>${mw(Math.abs(solo.gap))} ${solo.gap >= 0 ? '남음' : '부족'}</strong></div><div class="h-metric ${both.gap >= 0 ? 'pos' : 'neg'}"><small>함께</small><strong>${mw(Math.abs(both.gap))} ${both.gap >= 0 ? '남음' : '부족'}</strong></div></div>
          <div class="h-toggle" style="margin-top:12px"><button data-to="0" class="${g.together ? '' : 'on'}">나만 계산</button><button data-to="1" class="${g.together ? 'on' : ''}">함께 계산</button></div><p class="note">고른 쪽이 홈과 지도에도 적용돼요. 공동명의는 지분과 나중에 팔 때의 약속을 미리 글로 남겨 두세요.</p>` : ''}</div>
      <div class="section-top"><h2>목표 가격대 동네</h2><span class="note">${size}㎡ 중간값</span></div>
      <div class="card">${near.slice(0, 8).map(t => `<div class="h-list-row cand" data-gu="${t.key}" role="button" tabindex="0"><div class="details"><strong>${esc(t.name)}</strong><small>${t.r}</small></div><div class="price">${won(t[key])}</div></div>`).join('') || '<p class="note">중간값이 이 가격대인 동네가 없어요. 지도에서 단지로 찾아보세요.</p>'}
        <button class="h-btn sub" data-map style="margin-top:12px">이 가격까지 지도로 보기</button></div>
      ${goalCard}`;
  }
  root.innerHTML = `<section class="screen plan">${head}${body}
    <div class="section-top"><h2>내 일정</h2></div>
    <div class="card">${[...g.dates].sort((a, b) => a.d.localeCompare(b.d)).map(x => `<div class="h-list-row h-row ${x.d.slice(0, 7) < ym ? 'past' : ''}"><div><strong>${esc(x.t)}</strong><small class="pl-d">${esc(x.d.replaceAll('-', '.'))}</small></div><button class="circle-button" data-dd="${esc(x.id)}" aria-label="일정 삭제"><svg><use href="#i-trash"/></svg></button></div>`).join('') || '<p class="note">전세 만기, 대출 상담처럼 잊으면 안 되는 날을 적어 두세요.</p>'}
      <form class="h-form" data-date><div class="h-field"><label for="d-d">날짜</label><div class="h-ctl"><input id="d-d" type="date" required></div></div><div class="h-field"><label for="d-t">할 일</label><input id="d-t" type="text" maxlength="40" placeholder="전세 만기" autocomplete="off" required></div><button class="h-btn sub" style="grid-column:1/-1" type="submit">일정 추가</button></form></div>
    <p class="source">대출은 규제지역 규칙(LTV 40%, 생애최초 70%, DSR 40%, 금리 5%, 30년)으로 짜게 계산했어요. 실제 한도와 세금은 은행과 세무사에게 확인하세요. 투자를 권하는 계산이 아니에요.</p></section>`;
  const $ = q => root.querySelectorAll(q);
  $('[data-home]').forEach(b => (b.onclick = () => nav.home()));
  $('[data-g]').forEach(i => (i.onchange = () => { const x = i.value.trim() === '' ? null : +i.value; if (x != null && (!Number.isFinite(x) || x < 0)) return; const v = x == null ? null : x * (i.dataset.u === '억원' ? 1e8 : 1e4);
    nav.setPlan(i.dataset.g === 'goal' ? { goal: v || null, goalName: '' } : { [i.dataset.g]: v }); }));
  $('[data-pick]').forEach(b => (b.onclick = () => { const s = saved.find(x => x.id === b.dataset.pick); nav.setPlan({ goal: s.price, goalName: s.name }, s.size); }));
  $('[data-to]').forEach(b => (b.onclick = () => nav.setPlan({ together: b.dataset.to === '1' })));
  $('[data-gu]').forEach(b => (b.onclick = () => nav.openGu(b.dataset.gu)));
  $('[data-map]').forEach(b => (b.onclick = () => nav.mapAt(g.goal)));
  $('[data-dd]').forEach(b => (b.onclick = () => nav.setPlan({ dates: g.dates.filter(x => x.id !== b.dataset.dd) })));
  root.querySelector('[data-date]').onsubmit = e => { e.preventDefault(); const d = root.querySelector('#d-d').value, t = root.querySelector('#d-t').value.trim(); if (!d || !t) return; nav.setPlan({ dates: [...g.dates, { id: Date.now().toString(36), d, t }].slice(-30) }); };
}
