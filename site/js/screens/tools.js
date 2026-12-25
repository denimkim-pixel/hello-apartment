// 🧮 내집마련 도구 화면 — 구매 진단 · 대출 · 전세·매매 · 갈아타기
import { planCalc, loanCalc, compareCalc, moveCalc } from '../calc/tools.js';
import { saleNet, RATE } from '../calc/me.js';
import { brokerFee } from '../calc/buy.js';
import { monthlyPayment } from '../calc/loan.js';
import { say } from '../mascot.js';
import { won, wonw, esc } from '../format.js';

const PANELS = [['plan', '구매 진단'], ['loan', '대출'], ['compare', '전세·매매'], ['move', '갈아타기']];
const LOCK = { ltv: 'LTV(집값 대비 비율)', cap: '가격대별 대출 상한', dsr: '소득(DSR)', wanted: '희망액' };
// [키, 이름, 단위('억'|'만'|'%'|'년'), 단계]
const F = {
  plan: [['cash', '쓸 수 있는 현금', '억', 0.1], ['income', '연 세전 소득', '만', 100], ['existing', '기존 부채 월 원리금', '만', 10], ['rate', '대출 금리', '%', 0.1], ['years', '대출 기간', '년', 1], ['target', '목표 집값 (선택)', '억', 0.1]],
  loan: [['principal', '대출 원금', '억', 0.1], ['rate', '연 이자율', '%', 0.1], ['years', '상환 기간', '년', 1]],
  compare: [['price', '매매 가격', '억', 0.1], ['deposit', '전세보증금', '억', 0.1], ['cash', '시작 자기자본', '억', 0.1], ['budget', '월 주거·투자 예산', '만', 10], ['rate', '주택대출 금리', '%', 0.1], ['loanYears', '주택대출 기간', '년', 1], ['years', '비교 기간', '년', 1], ['growth', '연 집값 상승률', '%', 0.1], ['invest', '연 투자 수익률', '%', 0.1], ['buyCost', '매수 부대비용률', '%', 0.1], ['maint', '매매 월 유지비', '만', 1], ['rent', '전세 월 추가 주거비', '만', 1]],
  move: [['sale', '지금 집 매도가', '억', 0.1], ['oldDebt', '돌려줄 전세금 + 갚을 대출', '억', 0.1], ['saleCost', '매도 비용·세금', '만', 10], ['cash', '더 넣을 현금', '억', 0.1], ['buy', '새 집 매수가', '억', 0.1], ['newLoan', '새 대출', '억', 0.1], ['rate', '새 대출 금리', '%', 0.1], ['years', '대출 기간', '년', 1]],
};
const toIn = (v, u) => (v == null ? '' : u === '억' ? +(v / 1e8).toFixed(2) : u === '만' ? Math.round(v / 1e4) : v);
const fromIn = (x, u) => (u === '억' ? x * 1e8 : u === '만' ? x * 1e4 : x);

/** 도구 기본값: 내 숫자(me)에서 채워요 */
export function toolDefaults(v) {
  const s = saleNet(v), cash = Math.max(0, s.net + v.stocks + v.gym), price = v.goal || 8e8;
  const pay = monthlyPayment(Math.max(0, price * 1.03 - cash), RATE, 30), budget = Math.ceil((pay + 80e4) / 1e5) * 1e5;
  return {
    plan: { cash: Math.max(0, s.net + v.stocks + v.gym), income: v.income, existing: 0, rate: RATE, years: 30, target: v.goal || null, reg: true, first: false },
    loan: { principal: 6e8, rate: RATE, years: 30 },
    compare: { price, deposit: Math.min(cash, Math.round(price * 0.55 / 1e7) * 1e7), cash, budget, rate: RATE, loanYears: 30, years: 10, growth: 2, invest: 4, buyCost: 3, maint: 30e4, rent: 0 },
    move: { sale: v.sellPrice, oldDebt: v.jeonse + v.secured, saleCost: brokerFee(v.sellPrice), cash: v.stocks + v.gym, buy: v.goal || 12e8, newLoan: 6e8, rate: RATE, years: 30 },
  };
}

const field = (grp, [k, label, u, step], val) => `<div class="h-field"><label for="t-${grp}-${k}">${label}</label>
  <div class="h-ctl"><input id="t-${grp}-${k}" type="number" inputmode="decimal" step="${step}" value="${toIn(val, u)}" data-t="${grp}.${k}" data-u="${u}"><span class="unit">${u === '억' ? '억원' : u === '만' ? '만원' : u}</span></div></div>`;
const metric = (label, value, tone = '') => `<div class="h-metric ${tone}"><small>${label}</small><strong>${value}</strong></div>`;
const mw = v => (Math.abs(v) < 1e8 ? `${Math.round(v / 1e4).toLocaleString()}만원` : wonw(v));

export function renderTools(root, { panel = 'plan', t, only = null }, nav) {
  let body = '';
  if (panel === 'plan') {
    const p = t.plan, r = planCalc(p), tg = r.target;
    body = `<div class="card"><h2>어느 정도 집을 살 수 있을까?</h2><p class="note">한국 대출 규칙(LTV·가격대 상한·스트레스 DSR)으로 계산해요.</p>
      <div class="h-form">${F.plan.map(f => field('plan', f, p[f[0]])).join('')}
        <div class="h-field"><label>지역</label><div class="h-toggle"><button class="${p.reg ? 'on' : ''}" data-tg="plan.reg.1">규제지역</button><button class="${!p.reg ? 'on' : ''}" data-tg="plan.reg.0">비규제</button></div></div>
        <div class="h-field"><label>생애최초</label><div class="h-toggle"><button class="${p.first ? 'on' : ''}" data-tg="plan.first.1">예</button><button class="${!p.first ? 'on' : ''}" data-tg="plan.first.0">아니오</button></div></div></div>
      <div class="h-result"><div class="h-result-title">이 조건에서 살 수 있는 최대 집값 (84㎡ 부대비용 기준)</div><div class="h-result-value">${wonw(r.max)}</div>
        <div class="h-grid2">${metric('대출', wonw(r.loan))}${metric('월 원리금', mw(r.monthly))}${metric('부대비용', mw(r.costs))}${metric('대출을 막는 것', LOCK[r.lock] || r.lock)}</div>
        ${tg ? `<div class="h-notice ${tg.gap < 0 ? 'warn' : ''}">목표 ${wonw(p.target)}: ${tg.gap < 0 ? `${mw(-tg.gap)} 부족해요` : `${mw(tg.gap)} 여유가 있어요`} · 대출 ${wonw(tg.loan.amount)}, 월 ${mw(tg.monthly)}</div>` : ''}</div>
      <p class="h-muted">규제지역 = 2026년 서울 전역·경기 일부 기준 규칙. 수도권 비규제는 LTV 70%·상한 6억 가정. 은행 심사·담보평가는 반영하지 않아요. 쓸 수 있는 현금 기본값 = 지금 집 팔고 남는 돈 + 주식 + 사업체 정리 자금.</p></div>`;
  } else if (panel === 'loan') {
    const l = t.loan, r = loanCalc(l);
    body = `<div class="card"><h2>주택담보대출 계산기</h2><p class="note">원리금균등상환 기준이에요.</p>
      <div class="h-form">${F.loan.map(f => field('loan', f, l[f[0]])).join('')}</div>
      <div class="h-result"><div class="h-result-title">월 원리금</div><div class="h-result-value">${mw(r.monthly)}</div>
        <div class="h-grid2">${metric('총 상환액', wonw(r.total))}${metric('총 이자', wonw(r.interest))}${metric('5년 뒤 잔액', wonw(r.bal5))}${metric('1년 상환액', mw(r.monthly * 12))}</div>
        <div class="h-notice">금리가 1%p 오르면 월 ${mw(r.plus1)} · 지금보다 ${mw(r.plus1 - r.monthly)} 늘어요</div></div>
      <p class="h-muted">고정금리·매월 같은 금액 상환 가정. 수수료·중도상환은 빼고 계산해요.</p></div>`;
  } else if (panel === 'compare') {
    const c = t.compare, r = compareCalc(c);
    body = `<div class="card"><h2>전세 vs 매매</h2><p class="note">같은 시작 자금과 월 예산으로 ${c.years}년 뒤 순자산을 비교해요.</p>
      <div class="h-form">${F.compare.map(f => field('compare', f, c[f[0]])).join('')}</div>
      <div class="h-result"><div class="h-result-title">${c.years}년 뒤 예상 순자산</div>
        ${r.error ? `<div class="h-notice warn">${esc(r.error)}</div>` : `
        <div class="h-grid2">${metric('매매', wonw(r.buyNet), r.buyNet >= r.rentNet ? 'pos' : '')}${metric('전세', wonw(r.rentNet), r.rentNet > r.buyNet ? 'pos' : '')}${metric('매매 월 원리금', mw(r.buyPayment))}${metric('끝날 때 대출 잔액', wonw(r.debt))}</div>
        <div class="h-notice">${r.buyNet >= r.rentNet ? '매매' : '전세'}가 ${wonw(Math.abs(r.buyNet - r.rentNet))} 더 많아요. 집값 상승률·투자 수익률 가정에 따라 바뀌어요.</div>`}</div>
      <p class="h-muted">전세금 전액 반환, 금리·수익률 고정, 남는 월 예산은 투자한다고 가정. 매매는 부대비용·유지비·남은 대출 반영. 세금·매도비용은 빼고 계산해요.</p></div>`;
  } else {
    const m = t.move, r = moveCalc(m);
    body = `<div class="card"><h2>갈아타기 자금 흐름</h2><p class="note">지금 집을 팔고 새 집으로 옮길 때 돈이 남는지 봐요.</p>
      <div class="h-form">${F.move.map(f => field('move', f, m[f[0]])).join('')}</div>
      <div class="h-result"><div class="h-result-title">매수 뒤 남는 돈</div><div class="h-result-value" style="color:${r.left < 0 ? 'var(--bad)' : 'var(--green)'}">${wonw(r.left)}</div>
        <div class="h-grid2">${metric('지금 집 팔고 남는 돈', wonw(r.saleNet))}${metric('더 넣을 현금', wonw(m.cash))}${metric('새 집 총비용', wonw(r.buyTotal))}${metric('새 대출 월 원리금', mw(r.monthly))}</div>
        <div class="h-notice ${r.left < 0 ? 'warn' : ''}">${r.left < 0 ? `${mw(-r.left)} 더 필요해요.` : `계산상 ${mw(r.left)}이 남아요.`} 취득세·중개보수(84㎡ 기준)는 새 집 총비용에 들어 있어요. 양도세는 매도 비용에 직접 넣어 주세요.</div></div>
      <p class="h-muted">기본값은 MY의 내 숫자에서 가져왔어요(매도가 ${won(m.sale)}·전세금+담보대출·주식·목표가). 새 대출은 은행 한도를 따로 확인하세요.</p></div>`;
  }
  root.innerHTML = `<section class="screen tools">
    <button class="h-back" data-act="home"><svg><use href="#i-back"/></svg>홈</button>
    <div class="page-head"><h1>내집마련 도구</h1></div>${say('money', '숫자를 바꾸면 바로 다시 계산할게요!')}
    <div class="seg tool-tabs" style="grid-template-columns:repeat(${only ? only.length : 4},1fr)">${PANELS.filter(([k]) => !only || only.includes(k)).map(([k, l]) => `<button class="${k === panel ? 'on' : ''}" data-panel="${k}">${l}</button>`).join('')}</div>
    ${body}
    <button class="h-btn sub" data-act="reset">내 숫자로 다시 채우기</button>
  </section>`;
  root.querySelector('[data-act="home"]').onclick = () => nav.home();
  root.querySelector('[data-act="reset"]').onclick = () => nav.resetTools(panel);
  root.querySelectorAll('[data-panel]').forEach(b => (b.onclick = () => nav.setToolPanel(b.dataset.panel)));
  root.querySelectorAll('[data-tg]').forEach(b => (b.onclick = () => { const [g, k, v] = b.dataset.tg.split('.'); nav.setTool(g, k, v === '1'); }));
  root.querySelectorAll('[data-t]').forEach(i => (i.onchange = () => {
    const [g, k] = i.dataset.t.split('.'); const x = i.value.trim() === '' ? null : +i.value;
    if (x != null && !Number.isFinite(x)) return;
    nav.setTool(g, k, x == null ? (k === 'target' ? null : 0) : i.dataset.u === '%' ? x : Math.max(0, fromIn(x, i.dataset.u)));
  }));
}
