// 📅 모으기 — 월 수입·지출 → 연간 저축 → 목표 집까지 D-day, 허리띠 졸라매기
import { won, esc } from '../format.js';
import { MAN } from '../rules-2026.js';
import { itemCalc } from './cart.js';
import { popSound } from '../sfx.js';

export const BUDGET_DEFAULT = {
  income: 400 * MAN, returnPct: 3, growthPct: 2, raisePct: 3,
  spend: { home: 70, food: 80, move: 25, ins: 20, sub: 5, fun: 50, etc: 30 },
  on: {},
};

const CATS = [
  ['home', '🏠 월세·관리비'], ['food', '🍚 식비'], ['move', '🚇 교통·통신'], ['ins', '🛡 보험'],
  ['sub', '📺 구독'], ['fun', '🛍 여가·쇼핑'], ['etc', '🧩 기타'],
];

// 허리띠 졸라매기 챌린지: [id, 이모지, 제목, 설명, 월 절약액 계산(지출 만원 단위)]
const BELT = [
  ['delivery', '🍔', '배달 주 2회 → 1회', '식비의 15%', s => s.food * 0.15],
  ['coffee', '☕', '카페 하루 1잔 → 집커피', '월 8만', () => 8],
  ['subs', '📺', '구독 하나만 남기기', '구독의 절반', s => s.sub * 0.5],
  ['cart', '🛍', '장바구니 3일 묵히기', '쇼핑의 30%', s => s.fun * 0.3],
  ['phone', '📱', '알뜰폰으로 갈아타기', '월 3만', () => 3],
  ['taxi', '🚕', '택시 대신 대중교통', '교통의 20%', s => s.move * 0.2],
  ['ins', '🛡', '보험 리모델링', '보험의 20%', s => s.ins * 0.2],
].map(([id, emoji, title, desc, fn]) => ({ id, emoji, title, desc, fn }));

// 목표까지 몇 개월? 모자란 돈은 집값 상승만큼 늘고, 저축은 수익률만큼 불어남
export function monthsTo(shortage, monthly, price, returnPct, growthPct, cashShare = 1, raisePct = 3) {
  if (shortage <= 0) return 0;
  if (monthly <= 0) return Infinity;
  const r = returnPct / 100 / 12, g = Math.pow(1 + growthPct / 100, 1 / 12) - 1;
  let saved = 0, target = shortage, p = price;
  for (let m = 1; m <= 600; m++) {
    const add = monthly * Math.pow(1 + raisePct / 100, Math.floor((m - 1) / 12)); // 해마다 저축도 연봉만큼 늘어남
    saved = saved * (1 + r) + add;
    const np = p * (1 + g); target += (np - p) * cashShare; p = np; // 오른 집값 중 대출로 못 메우는 몫만
    if (saved >= target) return m;
  }
  return Infinity;
}

const ymd = m => { const d = new Date(); d.setMonth(d.getMonth() + m); return `${d.getFullYear()}년 ${d.getMonth() + 1}월`; };
const dur = m => (m === Infinity ? '닿지 않아요' : m === 0 ? '지금 바로!' : `${Math.floor(m / 12) ? Math.floor(m / 12) + '년 ' : ''}${m % 12 ? (m % 12) + '개월' : ''}`.trim());

function belt(rate) {
  // 저축률 0~60% → 버클이 조여지는 위치
  const k = Math.max(0, Math.min(1, rate / 0.6));
  const holes = Array.from({ length: 7 }, (_, i) => `<circle cx="${70 + i * 34}" cy="40" r="5" class="hole"/>`).join('');
  const bx = 300 - k * 210;
  return `<svg class="belt" viewBox="0 0 340 80" aria-label="저축률 ${Math.round(rate * 100)}%">
    <rect x="10" y="22" width="320" height="36" rx="10" class="strap"/>${holes}
    <rect x="${bx - 22}" y="12" width="44" height="56" rx="10" class="buckle"/>
    <rect x="${bx - 12}" y="24" width="24" height="32" rx="5" class="buckle-in"/>
    <rect x="${bx - 3}" y="36" width="34" height="8" rx="4" class="prong"/></svg>`;
}

export function renderSave(root, { mode, values, item, b }, nav) {
  const c = item ? itemCalc(mode, values, item) : null;
  const shortage = c ? Math.max(0, -c.gap) : 0;
  const spend = CATS.reduce((s, [k]) => s + (b.spend[k] || 0), 0) * MAN;
  const beltSave = BELT.filter(x => b.on[x.id]).reduce((s, x) => s + x.fn(b.spend), 0) * MAN;
  const base = b.income - spend;
  const monthly = base + beltSave;
  const rate = b.income > 0 ? monthly / b.income : 0;
  const share = c ? Math.max(0, 1 - c.loan.amount / c.price) : 1;
  const mBase = c ? monthsTo(shortage, base, c.price, b.returnPct, b.growthPct, share, b.raisePct ?? 3) : Infinity;
  const mNow = c ? monthsTo(shortage, monthly, c.price, b.returnPct, b.growthPct, share, b.raisePct ?? 3) : Infinity;
  const gained = mBase !== Infinity && mNow !== Infinity ? mBase - mNow : null;

  const target = c ? `
    <div class="hero ${mNow === Infinity ? 'bad' : 'good'} dday">
      <p class="hero-k">🎯 ${esc(item.name)}까지 ${won(shortage)}</p>
      <p class="hero-n">${mNow === Infinity ? '😵' : mNow === 0 ? 'D-DAY' : `D-${dur(mNow)}`}</p>
      <p class="hero-s">${mNow === Infinity ? '지금 속도로는 집값 오르는 속도를 못 따라가요. 허리띠를 조이거나 더 가까운 집을 담아 보세요' : mNow === 0 ? '지금 바로 살 수 있어요!' : `${ymd(mNow)}에 살 수 있어요`}
        ${gained > 0 ? `<br><b class="gain">허리띠 덕분에 ${dur(gained)} 당겨졌어요 🎉</b>` : ''}</p>
    </div>` : `<div class="card empty"><p>🛒 장바구니에 집을 담으면 목표 D-day가 나와요.</p><button class="primary" data-act="shop">집 구경하러 가기</button></div>`;

  const rows = CATS.map(([k, label]) => `<label class="srow"><span>${label}</span>
    <div class="num"><input type="number" inputmode="numeric" step="5" min="0" data-sp="${k}" value="${b.spend[k] || 0}"><em>만</em></div></label>`).join('');

  const chal = BELT.map(x => {
    const amt = Math.round(x.fn(b.spend));
    return `<button class="ch ${b.on[x.id] ? 'on' : ''}" data-ch="${x.id}">
      <span class="ch-e">${x.emoji}</span><span class="ch-t"><b>${x.title}</b><small>${x.desc}</small></span>
      <span class="ch-a">+${amt}만</span></button>`;
  }).join('');

  root.innerHTML = `
    <section class="screen save">
      <h2>📅 모으기</h2>
      <p class="lead">가계부 말고, 한 달 평균만 대충 넣어요.</p>
      ${target}
      <div class="card">
        <div class="b-top"><span>월 저축</span><b class="${monthly > 0 ? 'g' : 'b'}">${won(monthly)}</b></div>
        <div class="b-sub">1년이면 <b>${won(monthly * 12)}</b> · 저축률 <b>${Math.round(rate * 100)}%</b></div>
        ${belt(rate)}
        <p class="note center">허리띠를 조일수록 버클이 왼쪽으로 가요</p>
      </div>
      <div class="card"><h3>🪢 허리띠 졸라매기</h3><div class="chs">${chal}</div></div>
      <div class="card"><h3>💸 한 달 수입·지출</h3>
        <label class="srow big"><span>💰 세후 월수입</span><div class="num"><input type="number" inputmode="numeric" step="10" min="0" data-inc value="${Math.round(b.income / MAN)}"><em>만</em></div></label>
        ${rows}
        <div class="srow tot"><span>지출 합계</span><b>${won(spend)}</b></div>
      </div>
      <div class="card"><h3>⚙️ 가정</h3>
        <label class="srow"><span>모은 돈 굴리는 수익률 (연)</span><div class="num"><input type="number" step="0.5" min="0" data-ret value="${b.returnPct}"><em>%</em></div></label>
        <label class="srow"><span>연봉·저축 상승률 (연)</span><div class="num"><input type="number" step="0.5" min="0" data-rai value="${b.raisePct ?? 3}"><em>%</em></div></label>
        <label class="srow"><span>목표 집값 상승률 (연)</span><div class="num"><input type="number" step="0.5" min="-5" data-gro value="${b.growthPct}"><em>%</em></div></label>
        <p class="note">집값이 오르면 목표도 같이 멀어져요. 미래 집값은 아무도 몰라서 0%, 2%, 5%로 바꿔 보는 걸 추천해요.</p>
      </div>
    </section>`;

  root.querySelectorAll('[data-sp]').forEach(el => (el.onchange = () => nav.setPlan({ spend: { ...b.spend, [el.dataset.sp]: Math.max(0, +el.value || 0) } })));
  const num = (sel, fn) => { const el = root.querySelector(sel); if (el) el.onchange = () => fn(+el.value || 0); };
  num('[data-inc]', v => nav.setPlan({ income: v * MAN }));
  num('[data-ret]', v => nav.setPlan({ returnPct: v }));
  num('[data-gro]', v => nav.setPlan({ growthPct: v }));
  num('[data-rai]', v => nav.setPlan({ raisePct: v }));
  root.querySelectorAll('[data-ch]').forEach(el => (el.onclick = () => { if (!b.on[el.dataset.ch]) popSound(); nav.setPlan({ on: { ...b.on, [el.dataset.ch]: !b.on[el.dataset.ch] } }); }));
  root.querySelector('[data-act="shop"]')?.addEventListener('click', () => nav.openMap(false));
}
