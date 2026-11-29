// 후보 집 A·B·C 비교 — 내 돈·대출 조건은 입력값 그대로, 집만 바꿔 계산
import { tradeUp, affordable } from '../calc/plan.js';
import { won, esc } from '../format.js';
import { EOK } from '../rules-2026.js';

export const DEFAULT_CANDS = [
  { name: '후보 A', price: 12 * EOK, area: 84 },
  { name: '후보 B', price: 14 * EOK, area: 59 },
  { name: '후보 C', price: 15.5 * EOK, area: 84 },
];
const MAX = 4;
const AREAS = [[59, '59㎡↓'], [84, '84㎡'], [100, '85㎡↑']];

function calc(mode, v, c) {
  if (mode === 'tradeup') {
    const r = tradeUp({ ...v, buyPrice: c.price, area: c.area });
    return { gap: r.gap, need: r.need, loan: r.loan, tax: r.buy.tax.total };
  }
  const r = affordable({ ...v, targetPrice: c.price, area: c.area });
  const t = r.target;
  return { gap: t.gap, need: t.buy.total - t.loan.amount, loan: t.loan, tax: t.buy.tax.total };
}

const LOCK = { ltv: 'LTV', cap: '상한', dsr: '소득(DSR)', wanted: '희망액' };

export function renderCompare(root, { mode, values, cands }, nav) {
  const rows = cands.map(c => ({ c, r: calc(mode, values, c) }));
  const maxAbs = Math.max(...rows.map(x => Math.abs(x.r.gap)), 1);
  const best = rows.reduce((a, b) => (b.r.gap > a.r.gap ? b : a), rows[0]);

  const editor = cands.map((c, i) => `
    <div class="cand">
      <input class="cname" data-i="${i}" data-f="name" value="${esc(c.name)}" maxlength="14" aria-label="후보 이름">
      <div class="num"><input type="number" inputmode="decimal" step="0.1" min="0" data-i="${i}" data-f="price" value="${Math.round(c.price / EOK * 100) / 100}" aria-label="가격"><em>억</em></div>
      <select data-i="${i}" data-f="area" aria-label="면적">${AREAS.map(([v, t]) => `<option value="${v}" ${v === c.area ? 'selected' : ''}>${t}</option>`).join('')}</select>
      ${cands.length > 1 ? `<button class="x" data-del="${i}" aria-label="삭제">✕</button>` : ''}
    </div>`).join('');

  const bars = rows.map(({ c, r }) => {
    const w = Math.max(3, Math.abs(r.gap) / maxAbs * 100);
    return `<div class="cmp-row ${r.gap >= 0 ? 'good' : 'bad'}">
      <span class="cmp-name">${esc(c.name)}${c === best.c && rows.length > 1 ? ' ⭐' : ''}</span>
      <span class="cmp-bar"><i style="width:${w}%"></i></span>
      <span class="cmp-val">${r.gap >= 0 ? '+' : '−'}${won(Math.abs(r.gap))}</span></div>`;
  }).join('');

  const th = rows.map(({ c }) => `<th>${esc(c.name)}</th>`).join('');
  const line = (label, f) => `<tr><td>${label}</td>${rows.map(x => `<td>${f(x)}</td>`).join('')}</tr>`;
  const table = `
    <div class="scroll"><table class="cmp">
      <thead><tr><th></th>${th}</tr></thead><tbody>
      ${line('집값', x => won(x.c.price))}
      ${line('취득세', x => won(x.r.tax))}
      ${line('대출', x => won(x.r.loan.amount))}
      ${line('걸린 곳', x => LOCK[x.r.loan.binding])}
      ${line('필요한 현금', x => won(x.r.need))}
      ${line('월 상환', x => won(x.r.loan.monthly))}
      ${line('남음/모자람', x => `<b class="${x.r.gap >= 0 ? 'g' : 'b'}">${x.r.gap >= 0 ? '+' : '−'}${won(Math.abs(x.r.gap))}</b>`)}
      </tbody></table></div>`;

  const capHit = rows.some(x => x.c.price > 15 * EOK) && rows.some(x => x.c.price <= 15 * EOK);

  root.innerHTML = `
    <section class="screen compare">
      <p class="crumb">${mode === 'afford' ? '첫 집' : '갈아타기'} · 후보 비교</p>
      <h2>⚖️ 어느 집이 덜 빠듯할까</h2>
      <p class="lead">내 돈·대출 조건은 그대로 두고, 집만 바꿔 계산해요.</p>
      <div class="card"><h3>남는 돈 / 모자란 돈</h3>${bars}</div>
      <div class="card">${table}
        ${capHit ? '<p class="note">15억을 넘는 후보는 대출 상한이 4억으로 떨어져서 필요한 현금이 확 늘어요.</p>' : ''}</div>
      <div class="card"><h3>후보 고치기</h3><div class="cands">${editor}</div>
        ${cands.length < MAX ? '<button class="ghost add" data-act="add">+ 후보 추가</button>' : ''}</div>
      <div class="actions col">
        <button class="ghost" data-act="result">← 결과로</button>
        <button class="ghost" data-act="edit">내 돈·대출 조건 고치기</button>
      </div>
    </section>`;

  root.querySelectorAll('[data-f]').forEach(el => {
    const ev = el.tagName === 'SELECT' ? 'change' : 'change';
    el.addEventListener(ev, () => {
      const i = +el.dataset.i, f = el.dataset.f;
      let v = el.value;
      if (f === 'price') v = (parseFloat(v) || 0) * EOK;
      if (f === 'area') v = +v;
      nav.setCand(i, f, v);
    });
  });
  root.querySelectorAll('[data-del]').forEach(b => (b.onclick = () => nav.delCand(+b.dataset.del)));
  root.querySelector('[data-act="add"]')?.addEventListener('click', () => nav.addCand());
  root.querySelector('[data-act="result"]').onclick = () => nav.result();
  root.querySelector('[data-act="edit"]').onclick = () => nav.edit();
}
