// 🧮 계산 도구 — 구매 가능 금액(한국 대출 규칙) · 대출 · 전세 vs 매매 · 갈아타기 자금 흐름
// 입력·출력 단위: 원 (화면에서 억·만원으로 바꿔 보여줘요)
import { loanLimit, monthlyPayment } from './loan.js';
import { buyCosts } from './buy.js';
import { LOAN } from '../rules-2026.js';

// 남은 대출 잔액 (원리금균등, k개월 상환 후)
export function balance(principal, ratePct, years, months) {
  const n = Math.round(years * 12), k = Math.min(n, Math.max(0, Math.round(months))), r = ratePct / 1200;
  if (k >= n || principal <= 0) return 0;
  if (r === 0) return principal * (1 - k / n);
  return Math.max(0, monthlyPayment(principal, ratePct, years) * (1 - Math.pow(1 + r, -(n - k))) / r);
}

// 대출: 규제지역은 앱의 2026 규칙(LTV·가격대 상한·스트레스 DSR), 비규제는 LTV 70%(생애최초 80%) + DSR
function loanAt(p, price) {
  const existingAnnual = (p.existing || 0) * 12;
  if (p.reg) return loanLimit({ price, income: p.income, existingAnnual, ratePct: p.rate, years: p.years, firstHome: p.first });
  const stress = p.rate + LOAN.stressAdd;
  const room = Math.max(0, p.income * LOAN.dsr - existingAnnual);
  const byDsr = room <= 0 ? 0 : (room / 12) * (1 - Math.pow(1 + stress / 1200, -p.years * 12)) / (stress / 1200);
  const byLtv = price * (p.first ? 0.8 : 0.7);
  const amount = Math.floor(Math.min(byLtv, byDsr) / 1e6) * 1e6;
  return { amount, binding: byLtv <= byDsr ? 'ltv' : 'dsr' };
}
export function planCalc(p) {
  const area = p.area || 84;
  const at = price => {
    const loan = loanAt(p, price), costs = buyCosts({ price, area }).total - price;
    return { loan, costs, gap: p.cash + loan.amount - price - costs };
  };
  let lo = 0, hi = 60e8;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (at(mid).gap >= 0) lo = mid; else hi = mid; }
  const max = Math.floor(lo / 1e6) * 1e6, m = at(max);
  const t = p.target ? at(p.target) : null;
  return { max, loan: m.loan.amount, lock: m.loan.binding, costs: m.costs, monthly: monthlyPayment(m.loan.amount, p.rate, p.years),
    target: t && { ...t, monthly: monthlyPayment(t.loan.amount, p.rate, p.years) } };
}

export function loanCalc(l) {
  const m = monthlyPayment(l.principal, l.rate, l.years), total = m * l.years * 12;
  return { monthly: m, total, interest: Math.max(0, total - l.principal), bal5: balance(l.principal, l.rate, l.years, 60), plus1: monthlyPayment(l.principal, l.rate + 1, l.years) };
}

// 월 복리(연 실효수익률 → 월), 월말 적립
function compound(initial, contribution, annualPct, months) {
  const r = Math.pow(1 + annualPct / 100, 1 / 12) - 1;
  if (Math.abs(r) < 1e-12) return initial + contribution * months;
  const f = Math.pow(1 + r, months);
  return initial * f + contribution * (f - 1) / r;
}
export function compareCalc(c) {
  const cost = c.price * c.buyCost / 100, months = c.years * 12;
  if (c.cash < c.deposit) return { error: '전세보증금이 시작 자기자본보다 커요. 전세대출은 이 비교에 넣지 않았어요.' };
  if (c.cash < cost) return { error: '자기자본이 매수 부대비용보다 적어요.' };
  const equity = Math.min(c.price, c.cash - cost), principal = c.price - equity;
  const buyInvest = Math.max(0, c.cash - cost - equity);
  const buyPayment = monthlyPayment(principal, c.rate, c.loanYears);
  const active = Math.min(months, c.loanYears * 12), buyBudget = c.budget - c.maint - buyPayment, rentBudget = c.budget - c.rent;
  if (buyBudget < -1 || rentBudget < -1) return { error: '월 주거·투자 예산이 주거비보다 적어요. 예산을 늘리거나 매매가를 낮춰 보세요.' };
  const buyFin = compound(compound(buyInvest, buyBudget, c.invest, active), c.budget - c.maint, c.invest, months - active);
  const property = c.price * Math.pow(1 + c.growth / 100, c.years);
  const debt = balance(principal, c.rate, c.loanYears, months);
  const buyNet = property - debt + buyFin;
  const rentNet = c.deposit + compound(c.cash - c.deposit, rentBudget, c.invest, months);
  return { buyNet, rentNet, buyPayment, principal, debt, property };
}

export function moveCalc(m) {
  const saleNet = m.sale - m.oldDebt - m.saleCost;
  const buyTotal = buyCosts({ price: m.buy, area: m.area || 84 }).total;
  return { saleNet, buyTotal, buyCost: buyTotal - m.buy, left: saleNet + m.cash + m.newLoan - buyTotal, monthly: monthlyPayment(m.newLoan, m.rate, m.years) };
}
