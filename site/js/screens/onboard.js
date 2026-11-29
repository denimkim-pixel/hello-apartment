// 🎮 시작: 기초 정보 4화면 → 미래 입주 프롤로그 → ⏪ 되감기
import { won, esc } from '../format.js';
import { EOK, MAN } from '../rules-2026.js';
import { cast, HOUSEHOLD } from '../chars.js';
import { sceneSVG } from './room.js';
import { yearOf } from './journey.js';
import { popSound } from '../sfx.js';

export const PROFILE_DEFAULT = { who: 'couple', mode: 'afford', dream: { price: 15 * EOK, area: 84 }, wallet: 3 * EOK, income: 9000 * MAN, monthlySave: 200 * MAN };

const Q = ['누구와 살 집인가요?', '지금 집이 있나요?', '꿈의 집은 얼마쯤일까요?', '지금 내 지갑은요?'];

export function renderOnboard(root, { step, p }, nav) {
  const dots = Q.map((_, i) => `<b class="${i === step ? 'on' : i < step ? 'done' : ''}"></b>`).join('');
  let body = '';
  if (step === 0) {
    body = `<div class="pick3">${Object.entries(HOUSEHOLD).map(([k, h]) => `
      <button class="who ${p.who === k ? 'on' : ''}" data-who="${k}">${cast(k, { happy: false, w: 96 })}<b>${h.label}</b><small>${h.desc}</small></button>`).join('')}</div>`;
  } else if (step === 1) {
    body = `<button class="choice ${p.mode === 'afford' ? 'on' : ''}" data-mode="afford"><span class="big">아니요, 첫 집이에요</span><small>생애최초 대출 혜택을 기본으로 계산해요</small></button>
      <button class="choice ${p.mode === 'tradeup' ? 'on' : ''}" data-mode="tradeup"><span class="big">네, 갈아탈 거예요</span><small>지금 집 팔고 남을 돈을 "내 지갑"에 넣어 주세요</small></button>`;
  } else if (step === 2) {
    body = `<div class="card budget">
      <div class="b-top"><span>꿈의 집</span><b data-pv>${won(p.dream.price)}</b></div>
      <input type="range" min="3" max="30" step="0.5" value="${p.dream.price / EOK}" data-price aria-label="꿈의 집 가격">
      <div class="seg">${[59, 84].map(a => `<button class="${a === p.dream.area ? 'on' : ''}" data-area="${a}">${a}㎡</button>`).join('')}</div>
      <p class="note">아직 정해진 곳이 없어도 괜찮아요. 나중에 장바구니에서 바꿀 수 있어요.</p></div>`;
  } else {
    const f = (k, label, unit, val, step2, hint = '') => `<label class="field"><span>${label}${hint ? `<small>${hint}</small>` : ''}</span>
      <div class="num"><input type="number" inputmode="decimal" step="${step2}" min="0" data-f="${k}" data-u="${unit}" value="${val}"><em>${unit === 'eok' ? '억' : '만원'}</em></div></label>`;
    body = `<div class="fields">
      ${f('wallet', p.mode === 'tradeup' ? '지금 집 팔고 남을 돈 + 모은 돈' : '지금 모은 돈', 'eok', Math.round(p.wallet / EOK * 100) / 100, 0.1, '예금·주식·전세 보증금 포함')}
      ${f('income', '연소득 (세전, 부부 합산)', 'man', Math.round(p.income / MAN), 100, '대출 한도 계산에 써요')}
      ${f('monthlySave', '한 달에 모을 수 있는 돈', 'man', Math.round(p.monthlySave / MAN), 10)}
    </div>`;
  }
  root.innerHTML = `
    <section class="screen onboard">
      <div class="dots">${dots}</div>
      <p class="crumb">새 게임 · ${step + 1}/${Q.length}</p>
      <h2>${Q[step]}</h2>
      ${body}
      <div class="actions">
        ${step > 0 ? '<button class="ghost" data-act="back">← 이전</button>' : ''}
        <button class="primary" data-act="next">${step === Q.length - 1 ? '▶ 미래 미리보기' : '다음 →'}</button>
      </div>
    </section>`;

  root.querySelectorAll('[data-who]').forEach(b => (b.onclick = () => { popSound(); nav.setProfile({ who: b.dataset.who }); }));
  root.querySelectorAll('[data-mode]').forEach(b => (b.onclick = () => { popSound(); nav.setProfile({ mode: b.dataset.mode }); }));
  const pr = root.querySelector('[data-price]');
  if (pr) {
    pr.oninput = () => (root.querySelector('[data-pv]').textContent = won(+pr.value * EOK));
    pr.onchange = () => nav.setProfile({ dream: { ...p.dream, price: +pr.value * EOK } });
  }
  root.querySelectorAll('[data-area]').forEach(b => (b.onclick = () => nav.setProfile({ dream: { ...p.dream, area: +b.dataset.area } })));
  root.querySelectorAll('[data-f]').forEach(el => (el.oninput = () => {
    const v = (parseFloat(el.value) || 0) * (el.dataset.u === 'eok' ? EOK : MAN);
    nav.setProfile({ [el.dataset.f]: v }, true);
  }));
  root.querySelector('[data-act="back"]')?.addEventListener('click', () => nav.onboardStep(step - 1));
  root.querySelector('[data-act="next"]').onclick = () => (step === Q.length - 1 ? nav.prologue() : nav.onboardStep(step + 1));
}

// 🎬 프롤로그: 미래의 입주 날
export function renderPrologue(root, { p, proj }, nav) {
  const y = yearOf(proj.months);
  const h = HOUSEHOLD[p.who];
  const lines = [
    y ? `${y}년 봄.` : '언젠가, 어느 봄날.',
    `드디어, ${h.mine}이 생겼다.`,
    `${won(p.dream.price)}짜리 ${p.dream.area}㎡. 소파도 침대도 하나하나 직접 골랐다.`,
    '...그런데 이 집은, 어떻게 살 수 있었을까?',
  ];
  root.innerHTML = `
    <section class="screen prologue">
      <p class="pro-tag">PROLOGUE</p>
      <div class="pro-stage">${sceneSVG(p.dream.area)}<div class="pro-cast">${cast(p.who, { w: 150 })}</div>
        <div class="confetti" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 6) * 0.35}s;--c:${['#FFE58A', '#8FD3B0', '#FF9FA8', '#C49BFF'][i % 4]}"></i>`).join('')}</div>
      </div>
      <div class="dialog"><p data-line></p><span class="tap">▼</span></div>
      <button class="ghost go" data-act="rewind">⏭ 건너뛰기</button>
    </section>`;

  const el = root.querySelector('[data-line]');
  let li = 0, timer;
  const type = () => {
    const txt = lines[li]; let k = 0; el.textContent = '';
    clearInterval(timer);
    timer = setInterval(() => { el.textContent = txt.slice(0, ++k); if (k >= txt.length) clearInterval(timer); }, 45);
  };
  const next = () => {
    if (el.textContent.length < lines[li].length) { clearInterval(timer); el.textContent = lines[li]; return; }
    if (li < lines.length - 1) { li++; type(); if (li === lines.length - 1) { const g = root.querySelector('.go'); g.className = 'primary go ready'; g.textContent = '⏪ 처음부터 시작하기'; } }
  };
  type();
  root.querySelector('.dialog').onclick = next;
  root.querySelector('.pro-stage').onclick = next;
  root.querySelector('[data-act="rewind"]').onclick = () => { clearInterval(timer); nav.rewind(); };
}

// ⏪ 되감기
export function renderRewind(root, { p, proj }, nav) {
  const from = yearOf(proj.months) || new Date().getFullYear() + 30;
  const to = new Date().getFullYear();
  root.innerHTML = `
    <section class="screen rewind">
      <div class="vhs">◀◀ REWIND</div>
      <p class="rw-year" data-y>${from}</p>
      <p class="rw-sub">지금으로 돌아가는 중...</p>
      <div class="rw-wallet"><span>지금 내 지갑</span><b>${won(p.wallet)}</b><small>꿈의 집까지 필요한 현금 ${won(proj.need)}</small></div>
    </section>`;
  const yEl = root.querySelector('[data-y]');
  const steps = Math.max(1, from - to); let i = 0;
  const t = setInterval(() => {
    i++; yEl.textContent = Math.round(from - (steps * i) / 20);
    if (i >= 20) { clearInterval(t); yEl.textContent = `${to}년, 지금`; root.querySelector('.rw-wallet').classList.add('show'); setTimeout(() => nav.startGame(), 1800); }
  }, 70);
}
