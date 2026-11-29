import { LOAN } from '../rules-2026.js';

// 원리금균등 월 상환액
export function monthlyPayment(principal, ratePct, years) {
  const n = years * 12;
  const r = ratePct / 100 / 12;
  if (principal <= 0) return 0;
  if (r === 0) return principal / n;
  return principal * r / (1 - Math.pow(1 + r, -n));
}

// 월 상환액 → 빌릴 수 있는 원금
export function principalFromMonthly(monthly, ratePct, years) {
  const n = years * 12;
  const r = ratePct / 100 / 12;
  if (monthly <= 0) return 0;
  if (r === 0) return monthly * n;
  return monthly * (1 - Math.pow(1 + r, -n)) / r;
}

export function priceCap(price) {
  return LOAN.caps.find(c => price <= c.upTo).cap;
}

/**
 * 대출 한도 = 자물쇠 3개 중 가장 낮은 값
 * @param {object} p price, income(연), existingAnnual(기존 대출 연 원리금), ratePct, years, firstHome, wanted(희망액, 선택)
 */
export function loanLimit(p) {
  const stressRate = p.ratePct + LOAN.stressAdd;
  const ltvRate = p.firstHome ? LOAN.ltvFirstHome : LOAN.ltv;
  const byLtv = p.price * ltvRate;
  const byCap = priceCap(p.price);
  const room = Math.max(0, p.income * LOAN.dsr - (p.existingAnnual || 0));
  const byDsr = principalFromMonthly(room / 12, stressRate, p.years);

  const locks = [
    { key: 'ltv', label: `LTV ${Math.round(ltvRate * 100)}%`, amount: byLtv },
    { key: 'cap', label: '가격대별 상한', amount: byCap },
    { key: 'dsr', label: `DSR ${LOAN.dsr * 100}% (심사금리 ${stressRate.toFixed(1)}%)`, amount: byDsr },
  ];
  let amount = Math.min(byLtv, byCap, byDsr);
  let binding = locks.reduce((a, b) => (b.amount < a.amount ? b : a)).key;
  if (p.wanted != null && p.wanted >= 0 && p.wanted < amount) {
    amount = p.wanted;
    binding = 'wanted';
  }
  amount = Math.floor(amount / 1_000_000) * 1_000_000; // 백만원 단위 내림

  // LTV·상한까지 다 받으려면 필요한 연소득
  const structural = Math.min(byLtv, byCap);
  const needIncome = (monthlyPayment(structural, stressRate, p.years) * 12 + (p.existingAnnual || 0)) / LOAN.dsr;

  const monthly = monthlyPayment(amount, p.ratePct, p.years);
  const stress = [0, 1, 2].map(add => {
    const m = monthlyPayment(amount, p.ratePct + add, p.years);
    return { add, monthly: m, ofIncome: p.income > 0 ? (m * 12) / p.income : null };
  });

  return { amount, binding, locks, stressRate, needIncome, monthly, stress };
}
