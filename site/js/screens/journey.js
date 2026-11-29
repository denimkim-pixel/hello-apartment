// 🗺 내집마련 여정 — 7단계 레벨 + 퀘스트
import { won, esc } from '../format.js';
import { cast, HOUSEHOLD } from '../chars.js';
import { affordable } from '../calc/plan.js';
import { monthsTo } from './save.js';
import { ENDINGS } from '../data/endings.js';
import { yearAfter, rungLabels } from '../calc/ladder.js';

// 프로필만으로 대략 D-day
export function projection(p, defaults, price = p.dream.price) {
  const r = affordable({ ...defaults, cash: p.wallet, income: p.income, targetPrice: price, area: p.dream.area, firstHome: p.mode === 'afford' });
  const t = r.target;
  const shortage = Math.max(0, -t.gap);
  const share = Math.max(0, 1 - t.loan.amount / price);
  const months = monthsTo(shortage, p.monthlySave, price, 3, 2, share);
  const need = t.buy.total - t.loan.amount;
  return { shortage, months, need, loan: t.loan.amount, gauge: need > 0 ? Math.min(1, p.wallet / need) : 1 };
}

export const yearOf = m => (m === Infinity || m > 360 ? null : new Date(new Date().setMonth(new Date().getMonth() + m)).getFullYear());

// 단계 정의: 퀘스트는 진행 상태(flags)로 자동 체크
export const STAGES = [
  { n: 0, key: 'live', emoji: '🧳', title: '거주하기', story: '지금 사는 곳에서 버티며 모을 준비를 해요.',
    quests: [['budget', '한 달 수입·지출 숫자 하나 고쳐 보기', 'save']] },
  { n: 1, key: 'dream', emoji: '✨', title: '꿈꾸기', story: '어떤 집에서 살고 싶은지 구경부터 해요.',
    quests: [['cart1', '마음에 드는 집 1채 장바구니에 담기', 'map'], ['deco', '담은 집 꾸며 보기', 'cart']] },
  { n: 2, key: 'money', emoji: '💰', title: '내 돈 파악', story: '대출이 얼마나 나오는지 정확히 알아봐요.',
    quests: [['calc', '내 돈·대출 정밀 계산하기', 'calc']] },
  { n: 3, key: 'save', emoji: '📅', title: '모으기', story: '한 달 수입·지출로 D-day를 만들어요.',
    quests: [['belt', '허리띠 졸라매기 카드 1개 켜기', 'save']] },
  { n: 4, key: 'study', emoji: '🔍', title: '지역 공부', story: '여러 동네의 가격 흐름을 비교해요.',
    quests: [['gu3', '구 3곳 둘러보기', 'map'], ['cx', '단지 가격 체력 확인하기', 'map']] },
  { n: 5, key: 'pick', emoji: '🛒', title: '후보 압축', story: '2~3채로 좁혀 영수증을 나란히 봐요.',
    quests: [['cart2', '장바구니에 2채 이상 담기', 'map'], ['cmp', '비교표 보기', 'cart']] },
  { n: 6, key: 'buy', emoji: '✍️', title: '사기', story: '허가 → 계약 → 신고 → 잔금, 순서대로.',
    quests: [['bank', '🏦 은행 상담 롤플레잉 해 보기', 'bank'], ['buyDate', '허가 신청일·잔금일 넣어 일정표 만들기', 'buy'], ['buyHalf', '사기 체크리스트 절반 체크', 'buy']] },
  { n: 7, key: 'move', emoji: '🏡', title: '입주', story: '전입·실거주·처분 기한까지 챙겨요.',
    quests: [['moveHalf', '입주 체크리스트 절반 체크', 'move'], ['decoNew', '🛋 새 집 꾸미기 (가구 3개 이상)', 'room']] },
];

export function stageState(flags) {
  let current = STAGES.length;
  const done = STAGES.map(s => !s.soon && s.quests.every(([k]) => flags[k]));
  for (let i = 0; i < STAGES.length; i++) if (!done[i]) { current = i; break; }
  return { done, current };
}

export function renderJourney(root, { p, proj, lad, flags, open }, nav) {
  const { done, current } = stageState(flags);
  const h = HOUSEHOLD[p.who];
  const y = yearOf(proj.months);
  const lv = Math.min(current, 7);
  const e = ENDINGS[p.ending] || ENDINGS.first;
  const n = lad.rungs.length, labels = rungLabels(n);
  const ey = yearAfter(lad.hits[n]);
  const far = !ey || ey - new Date().getFullYear() > 30;
  const emo = l => (l === '첫 집' ? '🏠' : l === '점프' ? '🪜' : e.emoji);
  const ch = Math.min(p.chapter || 0, n - 1);   // 지금 향하는 칸
  const goalYear = ch > 0 && proj.months !== Infinity && proj.months <= 600 ? yearAfter(proj.months) : null;
  const rungs = [['🧳', '시작', null, new Date().getFullYear()], ...lad.rungs.map((pr, i) => [emo(labels[i]), labels[i], pr,
    i < ch ? null : ch > 0 ? (i === ch ? goalYear : null) : yearAfter(lad.hits[i + 1])])];
  const ladder = `<div class="ladder">${rungs.map(([em, t, pr, yy], i) => `<div class="rung ${i === 0 ? 'now' : ''} ${i === 3 ? 'flag' : ''}"><span>${em}</span><b>${t}</b><em>${pr ? won(pr) : (ch === 0 ? won(p.wallet) : '✓')}</em><small>${i > 0 && i <= ch ? '입주 ✓' : i === n && far && ch === 0 ? '먼 꿈' : yy ? yy + '년' : '—'}</small></div>`).join('<i class="arrow">›</i>')}</div>`;

  const nodes = STAGES.map((s, i) => {
    const state = done[i] ? 'done' : i === current ? 'now' : i < current ? 'done' : 'lock';
    const qs = s.quests.map(([k, label, go]) => `<li class="${flags[k] ? 'ok' : ''}"><span>${flags[k] ? '✅' : '⬜'} ${label}</span>
      <button class="${flags[k] ? 'again' : ''}" data-go="${go}">${flags[k] ? '다시 보기' : '하러 가기'}</button></li>`).join('');
    return `<div class="node ${state} ${i % 2 ? 'r' : 'l'} ${i === open ? 'open' : ''}" data-stage="${i}">
      <div class="bubble">${state === 'done' ? '⭐' : state === 'lock' ? '🔒' : s.emoji}<small>Lv.${s.n}</small></div>
      <div class="ncard">
        <b>${s.title}</b><p>${s.story}</p>
        ${s.soon ? '<p class="soon">🚧 곧 열려요</p>'
          : (state === 'now' || i === open) ? `${state === 'lock' ? '<p class="early">순서보다 먼저 해도 괜찮아요</p>' : ''}${state === 'done' ? '<p class="clear">CLEAR!</p>' : ''}<ul class="quests">${qs}</ul>${state === 'now' ? `<div class="me">${cast(p.who, { happy: false, w: 84 })}</div>` : ''}`
          : state === 'done' ? '<p class="clear">CLEAR! <small>눌러서 다시 보기</small></p>' : '<p class="peek">눌러서 미리 보기 ›</p>'}
      </div></div>`;
  }).join('');

  root.innerHTML = `
    <section class="screen journey">
      <div class="hud card">
        ${ladder}
        <div class="hud-top"><span class="lv">Lv.${lv}</span><b>${n > 1 ? `CH.${ch + 1} · ` : ''}다음 목표: ${emo(labels[ch])} ${labels[ch]} ${won(lad.rungs[ch])}</b>
          <button class="link" data-act="replay">🎬 프롤로그</button></div>
        <div class="gauge"><i style="width:${Math.round(proj.gauge * 100)}%"></i><span>내집 게이지 ${Math.round(proj.gauge * 100)}%</span></div>
        <div class="hud-row"><span>모은 돈 <b>${won(p.wallet)}</b></span><span>필요한 현금 <b>${won(proj.need)}</b></span></div>
        <div class="hud-dday">${(() => { const m = ch === 0 ? lad.hits[1] : proj.months; if (ch > 0) return m === 0 ? `🎉 ${labels[ch]}, 지금 바로 갈아탈 수 있어요!` : m !== Infinity && m <= 600 ? `📅 ${labels[ch]}까지 <b>${m < 12 ? m + '개월' : (m / 12).toFixed(1) + '년'}</b> · ${yearAfter(m)}년 예상 (2년 실거주 후)` : '📅 목표를 조금 낮춰 보면 길이 보여요'; return m === 1 ? `🎉 ${labels[0]}, 지금 바로 살 수 있어요!` : m ? `📅 ${labels[0]}까지 <b>${m < 12 ? m + '개월' : (m / 12).toFixed(1) + '년'}</b> · ${yearAfter(m)}년 예상` : '📅 목표를 조금 낮춰 보면 길이 보여요'; })()}</div>
        ${n > 1 && ch < n - 1 ? `<p class="hud-end">🏁 엔딩 ${e.title} · ${ch === 0 ? (far ? '천천히 가는 먼 꿈이에요' : `${ey}년쯤 도착`) : '한 칸씩 올라가는 중'} · 사다리 ${n}칸</p>` : n > 1 ? `<p class="hud-end">🏁 마지막 칸! 엔딩 ${e.title}</p>` : `<p class="hud-end">🏁 바로 엔딩으로 가는 한 칸짜리 사다리예요</p>`}
      </div>
      ${current >= STAGES.length ? `<div class="card win"><p class="big-emoji">🎉</p><b>${labels[ch]} 입주까지 모든 단계 클리어!</b>${ch < n - 1
        ? `<p>다음 칸은 ${emo(labels[ch + 1])} ${labels[ch + 1]} ${won(lad.rungs[ch + 1])}.</p><button class="primary wide" data-act="nextch">🪜 다음 칸 시작</button>`
        : `<p>🏁 엔딩 도착! ${esc(e.title)}의 꿈을 이뤘어요.</p><button class="primary wide" data-act="replay2">🎬 엔딩 다시 보기</button>`}</div>` : ''}
      <div class="path">${nodes}</div>
      <p class="fine">숫자는 기초 정보로 계산한 대략값이에요 · Lv.2에서 정밀 계산 <button class="link" data-act="reset">처음부터 다시</button></p>
    </section>`;

  root.querySelectorAll('[data-go]').forEach(b => (b.onclick = e => { e.stopPropagation(); nav.go(b.dataset.go); }));
  root.querySelectorAll('[data-stage]').forEach(n => (n.onclick = () => nav.openStage(+n.dataset.stage)));
  root.querySelector('[data-act="replay"]').onclick = () => nav.prologue();
  root.querySelector('[data-act="nextch"]')?.addEventListener('click', () => nav.nextChapter());
  root.querySelector('[data-act="replay2"]')?.addEventListener('click', () => nav.prologue());
  root.querySelector('[data-act="reset"]').onclick = () => nav.resetProfile();
}
