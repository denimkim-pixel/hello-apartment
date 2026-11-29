import { won, pct, esc } from '../format.js';
import { LOAN, DEADLINES, RULES_AS_OF } from '../rules-2026.js';

const bar = (label, v, max, cls = '') => {
  const w = max > 0 ? Math.max(2, Math.min(100, (Math.abs(v) / max) * 100)) : 0;
  return `<div class="wf-row ${cls}"><span class="wf-label">${esc(label)}</span>
    <span class="wf-bar"><i style="width:${w}%"></i></span><span class="wf-val">${won(v, { sign: cls !== 'total' })}</span></div>`;
};

function locksHTML(loan) {
  const rows = loan.locks.map(l => {
    const on = l.key === loan.binding;
    return `<li class="${on ? 'on' : ''}"><span>${on ? '🔒' : '🔓'} ${esc(l.label)}</span><b>${won(l.amount)}</b>${on ? '<em>여기에 걸림</em>' : ''}</li>`;
  }).join('');
  const full = Math.min(loan.locks[0].amount, loan.locks[1].amount);
  const note = loan.binding === 'dsr'
    ? `<p class="note">LTV·상한까지 <b>${won(full)}</b> 다 받으려면 연소득이 <b>${won(loan.needIncome)}</b> 있어야 해요.</p>`
    : '';
  return `<div class="card"><h3>대출 한도 = 자물쇠 3개 중 가장 낮은 것</h3><ul class="locks">${rows}</ul>
    <p class="big-line">실제 대출 <b>${won(loan.amount)}</b> · 월 상환 <b>${won(loan.monthly)}</b></p>${note}</div>`;
}

function stressHTML(loan) {
  if (loan.amount <= 0) return '';
  const rows = loan.stress.map(s => `<tr class="${s.ofIncome > 0.4 ? 'warn' : ''}"><td>${s.add === 0 ? '지금 금리' : `+${s.add}%p`}</td>
    <td>${won(s.monthly)}</td><td>${s.ofIncome == null ? '—' : pct(s.ofIncome)}</td></tr>`).join('');
  return `<div class="card"><h3>금리가 오르면?</h3>
    <table class="stress"><thead><tr><th></th><th>월 상환</th><th>소득 대비</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="note">소득의 40%를 넘으면 빨간색. 이 선을 넘으면 생활비가 빠듯해져요.</p></div>`;
}

const warnHTML = ws => ws.length ? `<div class="card warns"><h3>⚠️ 확인할 것</h3><ul>${ws.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>` : '';

function timelineHTML(s, r) {
  const items = [];
  if (s.order === 'buyFirst') {
    items.push(['매수 잔금', `이때 필요한 현금 <b>${won(Math.max(0, r.need - r.extra))}</b> — 팔 집 돈은 아직 없어요`]);
    items.push([`+${LOAN.disposeMonths}개월`, '처분조건부 대출: 이 안에 지금 집을 팔아야 해요']);
    items.push([`+${DEADLINES.tempTwoHomeYears}년`, '일시적 2주택 비과세 마감 (조정지역)']);
  } else {
    items.push(['매도 잔금', `손에 남는 돈 <b>${won(r.sell.net)}</b> 확보`]);
    items.push(['매수 잔금', '무주택 상태로 매수 — 처분 기한 걱정 없음, 대신 그 사이 살 곳 필요']);
  }
  items.push([`+${DEADLINES.tohMoveInMonths}개월`, '토지거래허가 후 입주']);
  items.push([`+${DEADLINES.tohLiveYears}년`, '실거주 의무 끝 — 이후 전세·매도 가능']);
  return `<div class="card"><h3>🗓 지켜야 할 기한</h3><ol class="timeline">${items.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol></div>`;
}

function tradeupHTML(s, r) {
  const ok = r.gap >= 0;
  const max = Math.max(r.sell.sale, r.buy.price);
  const cgtNote = `${r.sell.cgt.mode} · 보유 ${r.sell.cgt.hold}년`;
  return `
    <div class="hero ${ok ? 'good' : 'bad'}">
      <p class="hero-k">${ok ? '남아요' : '모자라요'}</p>
      <p class="hero-n">${won(Math.abs(r.gap))}</p>
      <p class="hero-s">손에 남는 돈 ${won(r.have)} · 필요한 현금 ${won(r.need)}</p>
    </div>
    <div class="card"><h3>🏠 팔 집 → 손에 남는 돈</h3>
      ${bar('매도가', r.sell.sale, max, 'plus')}
      ${r.sell.deposit ? bar('전세 보증금', -r.sell.deposit, max) : ''}
      ${r.sell.debt ? bar('묶인 대출', -r.sell.debt, max) : ''}
      ${bar('중개보수', -r.sell.broker, max)}
      ${bar('양도세', -r.sell.cgt.tax, max)}
      <p class="sub">${esc(cgtNote)}</p>
      ${bar('손에 남는 돈', r.sell.net, max, 'total')}
      ${r.extra ? bar('+ 보탤 돈', r.extra, max, 'plus') : ''}
    </div>
    <div class="card"><h3>🏢 살 집 → 필요한 현금</h3>
      ${bar('매수가', r.buy.price, max, 'plus')}
      ${bar(`취득세 (${pct(r.buy.tax.rate, 2)}+α)`, r.buy.tax.total, max, 'plus')}
      ${bar('중개보수', r.buy.broker, max, 'plus')}
      ${r.buy.extras ? bar('법무·이사·인테리어', r.buy.extras, max, 'plus') : ''}
      ${bar('대출', -r.loan.amount, max)}
      ${bar('필요한 현금', r.need, max, 'total')}
    </div>
    ${locksHTML(r.loan)}
    ${stressHTML(r.loan)}
    ${timelineHTML(s, r)}
    ${warnHTML(r.warnings)}`;
}

function affordHTML(s, r) {
  const t = r.target;
  const targetCard = t ? `
    <div class="card ${t.gap >= 0 ? '' : 'miss'}"><h3>🎯 마음에 둔 ${won(t.price)}짜리는?</h3>
      <p class="big-line">${t.gap >= 0 ? `가능해요. <b>${won(t.gap)}</b> 남아요` : `<b>${won(-t.gap)}</b> 모자라요`}</p>
      <p class="note">그 집 기준 대출 ${won(t.loan.amount)} (${esc(t.loan.locks.find(l => l.key === t.loan.binding)?.label || '')}에 걸림)</p></div>` : '';
  const max = r.maxPrice || 1;
  return `
    <div class="hero good">
      <p class="hero-k">최대 이 가격까지</p>
      <p class="hero-n">${won(r.maxPrice)}</p>
      <p class="hero-s">내 돈 ${won(r.cash)} + 대출 ${won(r.loan.amount)}</p>
    </div>
    ${targetCard}
    <div class="card"><h3>🧾 이 집을 사면 나가는 돈</h3>
      ${bar('집값', r.buy.price, max, 'plus')}
      ${bar(`취득세 (${pct(r.buy.tax.rate, 2)}+α)`, r.buy.tax.total, max, 'plus')}
      ${bar('중개보수', r.buy.broker, max, 'plus')}
      ${r.buy.extras ? bar('법무·이사·인테리어', r.buy.extras, max, 'plus') : ''}
      ${bar('대출', -r.loan.amount, max)}
      ${bar('필요한 현금', r.buy.total - r.loan.amount, max, 'total')}
    </div>
    ${locksHTML(r.loan)}
    ${stressHTML(r.loan)}
    ${warnHTML(r.warnings)}`;
}

export function renderResult(root, { mode, values }, r, nav) {
  root.innerHTML = `
    <section class="screen result">
      <p class="crumb">${mode === 'afford' ? '첫 집 결과' : '갈아타기 결과'}</p>
      ${mode === 'afford' ? affordHTML(values, r) : tradeupHTML(values, r)}
      <div class="actions col">
        <button class="primary" data-act="explore">🗺 내 예산으로 집 찾기</button>
        <button class="ghost" data-act="compare">⚖️ 후보 집 비교하기</button>
        <button class="ghost" data-act="edit">숫자 고치기</button>
        <button class="ghost" data-act="home">처음으로</button>
      </div>
      <p class="fine">참고용 계산이에요 · 규칙 기준일 ${RULES_AS_OF} · 세금은 세무사, 대출은 은행에서 꼭 확인하세요.</p>
    </section>`;
  root.querySelector('[data-act="compare"]').onclick = () => nav.compare();
  root.querySelector('[data-act="explore"]').onclick = () => nav.openMap(true);
  root.querySelector('[data-act="edit"]').onclick = () => nav.edit();
  root.querySelector('[data-act="home"]').onclick = () => nav.home();
}
