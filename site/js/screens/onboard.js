// 🎮 시작: 기초 정보 4화면 → 엔딩 스토리보드 프롤로그 → ⏪ 사다리 되감기
import { won } from '../format.js';
import { EOK, MAN } from '../rules-2026.js';
import { cast, HOUSEHOLD } from '../chars.js';
import { sceneSVG } from './room.js';
import { ENDINGS, sceneOutside, sceneKey } from '../data/endings.js';
import { yearAfter, rungLabels } from '../calc/ladder.js';
import { popSound } from '../sfx.js';

export const PROFILE_DEFAULT = { who: 'couple', mode: 'afford', ending: 'first', dream: { price: 9 * EOK, area: 59 }, wallet: 1 * EOK, income: 7000 * MAN, monthlySave: 150 * MAN };

const Q = ['누구와 살 집인가요?', '지금 집이 있나요?', '나의 엔딩은?', '지금 내 지갑은요?'];

export function renderOnboard(root, { step, p }, nav) {
  const dots = Q.map((_, i) => `<b class="${i === step ? 'on' : i < step ? 'done' : ''}"></b>`).join('');
  let body = '';
  if (step === 0) {
    body = `<div class="pick3">${Object.entries(HOUSEHOLD).map(([k, h]) => `
      <button class="who ${p.who === k ? 'on' : ''}" data-who="${k}">${cast(k, { happy: false, w: 96 })}<b>${h.label}</b><small>${h.desc}</small></button>`).join('')}</div>`;
  } else if (step === 1) {
    body = `<button class="choice ${p.mode === 'afford' ? 'on' : ''}" data-mode="afford"><span class="big">아니요, 첫 집이에요</span><small>지금은 전월세 · 생애최초 대출 혜택으로 계산해요</small></button>
      <button class="choice ${p.mode === 'tradeup' ? 'on' : ''}" data-mode="tradeup"><span class="big">네, 갈아탈 거예요</span><small>지금 집 팔고 남을 돈을 "내 지갑"에 넣어 주세요</small></button>`;
  } else if (step === 2) {
    body = `<p class="lead">언젠가 닿고 싶은 마지막 집이에요. 아직 몰라도 괜찮아요.</p>
      <div class="endings">${Object.entries(ENDINGS).map(([k, e]) => `
        <button class="ending ${p.ending === k ? 'on' : ''}" data-end="${k}"><span>${e.emoji}</span><b>${e.title}</b>${k === 'custom' ? '<em>직접 정하기</em>' : `<em>${won(e.price)}쯤</em>`}</button>`).join('')}</div>
      <div class="card budget">
        <div class="b-top"><span>엔딩 집 가격</span><b data-pv>${won(p.dream.price)}</b></div>
        <input type="range" min="3" max="35" step="0.5" value="${p.dream.price / EOK}" data-price aria-label="엔딩 집 가격">
        <div class="seg">${[59, 84].map(a => `<button class="${a === p.dream.area ? 'on' : ''}" data-area="${a}">${a}㎡</button>`).join('')}</div>
        <p class="note">가격은 대략이에요. 이 집까지 가는 길을 집 3채 사다리로 나눠 드려요.</p></div>`;
  } else {
    const f = (k, label, unit, val, st, hint = '') => `<label class="field"><span>${label}${hint ? `<small>${hint}</small>` : ''}</span>
      <div class="num"><input type="number" inputmode="decimal" step="${st}" min="0" data-f="${k}" data-u="${unit}" value="${val}"><em>${unit === 'eok' ? '억' : '만원'}</em></div></label>`;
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
        <button class="primary" data-act="next">${step === Q.length - 1 ? '▶ 엔딩 미리보기' : '다음 →'}</button>
      </div>
    </section>`;

  root.querySelectorAll('[data-who]').forEach(b => (b.onclick = () => { popSound(); nav.setProfile({ who: b.dataset.who }); }));
  root.querySelectorAll('[data-mode]').forEach(b => (b.onclick = () => { popSound(); nav.setProfile({ mode: b.dataset.mode }); }));
  root.querySelectorAll('[data-end]').forEach(b => (b.onclick = () => {
    popSound(); const e = ENDINGS[b.dataset.end];
    nav.setProfile({ ending: b.dataset.end, dream: b.dataset.end === 'custom' ? p.dream : { price: e.price, area: e.area } });
  }));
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

// 🎬 프롤로그: 엔딩 스토리보드 3장면
export function renderPrologue(root, { p, lad }, nav) {
  const e = ENDINGS[p.ending] || ENDINGS.first;
  const y = yearAfter(lad.hits[lad.rungs.length]);
  const h = HOUSEHOLD[p.who];
  const when = y && y - new Date().getFullYear() <= 30 ? `${y}년 봄.` : '언젠가, 어느 봄날.';
  const scenes = [
    { svg: sceneOutside(p.ending), cap: when },
    { svg: `${sceneSVG(p.dream.area)}<div class="pro-cast">${cast(p.who, { w: 150 })}</div>`, cap: e.line, room: true },
    { svg: sceneKey(p.ending), cap: `${won(p.dream.price)}짜리 ${p.dream.area}㎡. 드디어, ${h.mine}.` },
  ];
  root.innerHTML = `
    <section class="screen prologue">
      <p class="pro-tag">ENDING PREVIEW</p>
      <div class="board">
        ${scenes.map((s, i) => `<div class="panel ${s.room ? 'room-p' : ''}" data-i="${i}">${s.svg}</div>`).join('')}
        <div class="confetti" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 6) * 0.35}s;--c:${['#FFE58A', '#8FD3B0', '#FF9FA8', '#C49BFF'][i % 4]}"></i>`).join('')}</div>
        <div class="pbar">${scenes.map((_, i) => `<b data-b="${i}"><i></i></b>`).join('')}</div>
      </div>
      <div class="dialog"><p data-line></p><span class="tap">▼</span></div>
      <button class="ghost go" data-act="rewind">⏭ 건너뛰기</button>
    </section>`;

  const el = root.querySelector('[data-line]');
  const panels = root.querySelectorAll('.panel'), bars = root.querySelectorAll('[data-b]');
  let i = -1, typer, auto;
  const type = txt => { let k = 0; clearInterval(typer); el.textContent = ''; typer = setInterval(() => { el.textContent = txt.slice(0, ++k); if (k >= txt.length) clearInterval(typer); }, 45); };
  const finish = () => {
    clearInterval(typer);
    el.textContent = '...그런데 이 집까지, 어떻게 갈 수 있었을까?';
    const g = root.querySelector('.go'); g.className = 'primary go ready'; g.textContent = '⏪ 처음부터 시작하기';
  };
  const show = n => {
    clearTimeout(auto);
    if (n >= scenes.length) return finish();
    i = n;
    panels.forEach((pn, k) => pn.classList.toggle('on', k === n));
    bars.forEach((b, k) => (b.className = k < n ? 'done' : k === n ? 'on' : ''));
    type(scenes[n].cap);
    auto = setTimeout(() => show(n + 1), 3600);
  };
  show(0);
  const next = () => show(i + 1);
  root.querySelector('.dialog').onclick = next;
  root.querySelector('.board').onclick = next;
  root.querySelector('[data-act="rewind"]').onclick = () => { clearTimeout(auto); clearInterval(typer); nav.rewind(); };
}

// ⏪ 사다리를 거꾸로 내려오기
export function renderRewind(root, { p, lad }, nav) {
  const e = ENDINGS[p.ending] || ENDINGS.first;
  const yr = k => yearAfter(lad.hits[k]);
  const labels = rungLabels(lad.rungs.length);
  const emo = l => (l === '첫 집' ? '🏠' : l === '점프' ? '🪜' : e.emoji);
  const rows = [...lad.rungs.map((pr, i) => [i + 1, `${emo(labels[i])} ${labels[i]}`, pr]).reverse(), [0, '🧳 지금', null]];
  root.innerHTML = `
    <section class="screen rewind">
      <div class="vhs">◀◀ REWIND</div>
      <ol class="rw-ladder">${rows.map(([k, label, price], idx) => `
        <li style="--d:${idx * 0.55}s"><b>${label}</b><span>${price ? won(price) : won(p.wallet) + ' 보유'}</span><em>${k === 0 ? `${new Date().getFullYear()}년` : yr(k) && yr(k) - new Date().getFullYear() <= 30 ? `${yr(k)}년` : '먼 꿈'}</em></li>`).join('')}</ol>
      <p class="rw-sub">${lad.rungs.length > 1 ? `한 칸씩 올라가요. 먼저 <b>${labels[0]}</b>부터.` : '사다리 한 칸이면 돼요. 바로 <b>엔딩</b>으로!'}</p>
    </section>`;
  setTimeout(() => nav.startGame(), 3600);
}

// 🪜 다음 칸(챕터) 시작
export function renderChapter(root, { p, lad }, nav) {
  const e = ENDINGS[p.ending] || ENDINGS.first;
  const labels = rungLabels(lad.rungs.length);
  const c = (p.chapter || 0) + 1;                // 새로 시작할 칸 번호
  const emo = l => (l === '첫 집' ? '🏠' : l === '점프' ? '🪜' : e.emoji);
  root.innerHTML = `
    <section class="screen chapter">
      <p class="pro-tag">CHAPTER ${c + 1}</p>
      <div class="ch-hero">${cast(p.who, { w: 130 })}</div>
      <h2>${emo(labels[c - 1])} ${labels[c - 1]} 입주 완료!</h2>
      <p class="lead">다음 칸은 <b>${emo(labels[c])} ${labels[c]} ${won(lad.rungs[c])}</b>. 지금 집에서 2년 이상 살면(비과세 요건) 팔고 갈아탈 수 있어요.</p>
      <label class="field"><span>지금 집 팔고 남을 돈 + 모은 돈<small>매도가 − 대출 잔액 − 중개비 + 예금·주식 (대략)</small></span>
        <div class="num"><input type="number" inputmode="decimal" step="0.1" min="0" data-w value="${Math.round(p.wallet / EOK * 100) / 100}"><em>억</em></div></label>
      <label class="field"><span>한 달에 모을 수 있는 돈<small>대출 상환하고 남는 돈</small></span>
        <div class="num"><input type="number" inputmode="numeric" step="10" min="0" data-s value="${Math.round(p.monthlySave / MAN)}"><em>만원</em></div></label>
      <div class="actions col">
        <button class="primary" data-act="go">▶ CHAPTER ${c + 1} 시작</button>
        <button class="ghost" data-act="back">← 아직 아니에요</button>
      </div>
      <p class="fine">새 챕터는 퀘스트와 체크리스트를 새로 시작해요. 장바구니·꾸민 집은 그대로 남아요.</p>
    </section>`;
  root.querySelector('[data-act="go"]').onclick = () => {
    const w = (parseFloat(root.querySelector('[data-w]').value) || 0) * EOK;
    const sv = (parseFloat(root.querySelector('[data-s]').value) || 0) * MAN;
    nav.startChapter(w, sv);
  };
  root.querySelector('[data-act="back"]').onclick = () => nav.journey();
}
