// 방송용 1:1 카드 (금액 숨기기 기본)
import { won, pct, hide, esc } from '../format.js';

function lines(mode, r, hidden) {
  const w = v => (hidden ? hide(won(v)) : won(v));
  if (mode === 'afford') {
    return {
      tag: '첫 집',
      big: w(r.maxPrice),
      bigLabel: '까지 살 수 있어요',
      rows: [
        ['내 돈', w(r.cash)],
        ['대출', w(r.loan.amount)],
        ['대출이 걸린 곳', r.loan.locks.find(l => l.key === r.loan.binding)?.label || '—'],
      ],
      good: true,
    };
  }
  const ok = r.gap >= 0;
  return {
    tag: '갈아타기',
    big: hidden ? pct(Math.abs(r.gap) / r.need, 0) : won(Math.abs(r.gap)),
    bigLabel: hidden ? (ok ? '여유 있어요 (필요 현금 대비)' : '모자라요 (필요 현금 대비)') : (ok ? '남아요' : '모자라요'),
    rows: [
      ['손에 남는 돈', w(r.have)],
      ['필요한 현금', w(r.need)],
      ['대출', w(r.loan.amount)],
    ],
    good: ok,
  };
}

export function renderCard(root, { mode, hidden }, r, nav) {
  const c = lines(mode, r, hidden);
  root.innerHTML = `
    <section class="screen bcast">
      <div class="sq ${c.good ? 'good' : 'bad'}">
        <p class="sq-tag">헬로! 아파트 · ${esc(c.tag)}</p>
        <p class="sq-big">${esc(c.big)}</p>
        <p class="sq-label">${esc(c.bigLabel)}</p>
        <ul>${c.rows.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join('')}</ul>
        <p class="sq-fine">참고용 계산 · 수도권 규제지역 기준</p>
      </div>
      <label class="field toggle"><span>금액 숨기기</span><input type="checkbox" ${hidden ? 'checked' : ''} data-hide><i></i></label>
      <div class="actions"><button class="ghost" data-act="back">← 결과로</button></div>
    </section>`;
  root.querySelector('[data-hide]').onchange = e => nav.setHidden(e.target.checked);
  root.querySelector('[data-act="back"]').onclick = () => nav.result();
}
