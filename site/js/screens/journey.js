// 🗺 내집마련 여정 — 7단계 레벨 + 퀘스트
import { won, esc } from '../format.js';
import { cast, HOUSEHOLD } from '../chars.js';
import { affordable } from '../calc/plan.js';
import { monthsTo } from './save.js';

// 프로필만으로 대략 D-day
export function projection(p, defaults) {
  const r = affordable({ ...defaults, cash: p.wallet, income: p.income, targetPrice: p.dream.price, area: p.dream.area, firstHome: p.mode === 'afford' });
  const t = r.target;
  const shortage = Math.max(0, -t.gap);
  const share = Math.max(0, 1 - t.loan.amount / p.dream.price);
  const months = monthsTo(shortage, p.monthlySave, p.dream.price, 3, 2, share);
  const need = t.buy.total - t.loan.amount;
  return { shortage, months, need, loan: t.loan.amount, gauge: need > 0 ? Math.min(1, p.wallet / need) : 1 };
}

export const yearOf = m => (m === Infinity || m > 360 ? null : new Date(new Date().setMonth(new Date().getMonth() + m)).getFullYear());

// 단계 정의: 퀘스트는 진행 상태(flags)로 자동 체크
export const STAGES = [
  { n: 1, key: 'dream', emoji: '✨', title: '꿈꾸기', story: '어떤 집에서 살고 싶은지 구경부터 해요.',
    quests: [['cart1', '마음에 드는 집 1채 장바구니에 담기', 'map'], ['deco', '담은 집 꾸며 보기', 'cart']] },
  { n: 2, key: 'money', emoji: '💰', title: '내 돈 파악', story: '대출이 얼마나 나오는지 정확히 알아봐요.',
    quests: [['calc', '내 돈·대출 정밀 계산하기', 'calc']] },
  { n: 3, key: 'save', emoji: '📅', title: '모으기', story: '한 달 수입·지출로 D-day를 만들어요.',
    quests: [['budget', '한 달 수입·지출 적어 보기', 'save'], ['belt', '허리띠 챌린지 1개 도전', 'save']] },
  { n: 4, key: 'study', emoji: '🔍', title: '지역 공부', story: '여러 동네의 가격 흐름을 비교해요.',
    quests: [['gu3', '구 3곳 둘러보기', 'map'], ['cx', '단지 가격 체력 확인하기', 'map']] },
  { n: 5, key: 'pick', emoji: '🛒', title: '후보 압축', story: '2~3채로 좁혀 영수증을 나란히 봐요.',
    quests: [['cart2', '장바구니에 2채 이상 담기', 'map'], ['cmp', '비교표 보기', 'cart']] },
  { n: 6, key: 'buy', emoji: '✍️', title: '사기', story: '계약부터 잔금까지 순서대로.', soon: true, quests: [] },
  { n: 7, key: 'move', emoji: '🏡', title: '입주', story: '신고·전입·실거주까지 챙겨요.', soon: true, quests: [] },
];

export function stageState(flags) {
  let current = STAGES.length;
  const done = STAGES.map(s => !s.soon && s.quests.every(([k]) => flags[k]));
  for (let i = 0; i < STAGES.length; i++) if (!done[i]) { current = i; break; }
  return { done, current };
}

export function renderJourney(root, { p, proj, flags }, nav) {
  const { done, current } = stageState(flags);
  const h = HOUSEHOLD[p.who];
  const y = yearOf(proj.months);
  const lv = Math.min(current + 1, 7);

  const nodes = STAGES.map((s, i) => {
    const state = done[i] ? 'done' : i === current ? 'now' : i < current ? 'done' : 'lock';
    const qs = s.quests.map(([k, label, go]) => `<li class="${flags[k] ? 'ok' : ''}"><span>${flags[k] ? '✅' : '⬜'} ${label}</span>
      ${flags[k] ? '' : `<button data-go="${go}">하러 가기</button>`}</li>`).join('');
    return `<div class="node ${state} ${i % 2 ? 'r' : 'l'}">
      <div class="bubble">${state === 'done' ? '⭐' : state === 'lock' ? '🔒' : s.emoji}<small>Lv.${s.n}</small></div>
      <div class="ncard">
        <b>${s.title}</b><p>${s.story}</p>
        ${s.soon ? '<p class="soon">🚧 곧 열려요</p>' : state === 'now' ? `<ul class="quests">${qs}</ul>${state === 'now' ? `<div class="me">${cast(p.who, { happy: false, w: 84 })}</div>` : ''}` : state === 'done' ? '<p class="clear">CLEAR!</p>' : ''}
      </div></div>`;
  }).join('');

  root.innerHTML = `
    <section class="screen journey">
      <div class="hud card">
        <div class="hud-top"><span class="lv">Lv.${lv}</span><b>${esc(h.mine)} ${won(p.dream.price)} · ${p.dream.area}㎡</b>
          <button class="link" data-act="replay">🎬 프롤로그</button></div>
        <div class="gauge"><i style="width:${Math.round(proj.gauge * 100)}%"></i><span>내집 게이지 ${Math.round(proj.gauge * 100)}%</span></div>
        <div class="hud-row"><span>모은 돈 <b>${won(p.wallet)}</b></span><span>필요한 현금 <b>${won(proj.need)}</b></span></div>
        <div class="hud-dday">${proj.months === 0 ? '🎉 지금 바로 살 수 있어요!' : y ? `📅 지금 속도면 <b>${y}년</b>에 입주 (D-${Math.ceil(proj.months / 12)}년)` : (proj.months === Infinity ? '📅 지금 속도로는 아직 닿지 않아요' : `📅 지금 속도면 30년도 넘게 걸려요 — 레벨을 올려 당겨 봐요`)}</div>
      </div>
      <div class="path">${nodes}</div>
      <p class="fine">숫자는 기초 정보로 계산한 대략값이에요 · Lv.2에서 정밀 계산 <button class="link" data-act="reset">처음부터 다시</button></p>
    </section>`;

  root.querySelectorAll('[data-go]').forEach(b => (b.onclick = () => nav.go(b.dataset.go)));
  root.querySelector('[data-act="replay"]').onclick = () => nav.prologue();
  root.querySelector('[data-act="reset"]').onclick = () => nav.resetProfile();
}
