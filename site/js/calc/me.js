// 내 갈아타기 시나리오 계산 — 개인 상황(ME.v)을 받아 시나리오별 현금·대출·살 수 있는 집값을 내요.
import { loanLimit, principalFromMonthly } from './loan.js';
import { brokerFee, buyCosts } from './buy.js';
import { LOAN, EOK } from '../rules-2026.js';

export const RATE = 5, YEARS = 30; // 2026.12.15 5대 은행 주담대 변동 4.47~6.51%

// 지금 집 팔고 손에 남는 돈 (1세대1주택 비과세 12억 이하 가정)
export function saleNet(v) {
  const fee = brokerFee(v.sellPrice);
  return { fee, net: v.sellPrice - fee - v.jeonse - v.secured, overTax: v.sellPrice > 12 * EOK };
}

// 비규제지역(인천) 2주택: LTV 60% · 가격 상한 없음 · DSR 그대로
function loanNonReg(price, income) {
  const byLtv = price * 0.6;
  const byDsr = principalFromMonthly(income * LOAN.dsr / 12, RATE + LOAN.stressAdd, YEARS);
  const amount = Math.floor(Math.min(byLtv, byDsr) / 1e6) * 1e6;
  return { amount, binding: byLtv <= byDsr ? 'ltv' : 'dsr' };
}

// 문구는 일반형. 내 사정에 맞는 문구는 data/me.js의 scn에서 덮어써요(공개 저장소에 안 올라감).
export const SCENARIOS = [
  { id: 'solo', icon: '🧍', short: '혼자', title: '혼자 갈아타기', when: '', region: 'seoul', size: 59, reg: true,
    cash: v => saleNet(v).net + v.stocks + v.gym, income: v => v.income, pros: [], cons: [] },
  { id: 'sib', icon: '👬', short: '공동', title: '가족과 공동명의', when: '', region: 'seoul', size: 84, reg: true,
    cash: v => saleNet(v).net + v.gym + v.stocks + v.sibCash, income: v => v.income + v.sibIncome, pros: [], cons: [] },
  { id: 'inc', icon: '🏠', short: '한 채 더', title: '지금 집 두고 한 채 더', when: '', region: 'incheon', size: 84, reg: false,
    cash: v => v.stocks, income: v => v.income, pros: [], cons: [] },
  { id: 'home', icon: '🔑', short: '입주', title: '내 집에 들어가 살기', when: '', region: null,
    cash: v => v.stocks, pros: [], cons: [] },
];
export function applyScnText(map) { SCENARIOS.forEach(s => Object.assign(s, (map || {})[s.id])); }

/** 시나리오가 특정 가격의 집을 살 때 */
export function scenarioBuy(sc, v, price, area) {
  const cash = sc.cash(v), income = sc.income(v);
  const loan = sc.reg
    ? loanLimit({ price, income, ratePct: RATE, years: YEARS, firstHome: false })
    : loanNonReg(price, income);
  const costs = buyCosts({ price, area }).total - price;
  return { cash, loan: loan.amount, lock: loan.binding, costs, gap: cash + loan.amount - price - costs };
}

/** 살 수 있는 최대 집값 (이분 탐색) */
export function scenarioMax(sc, v, area = sc.size || 84) {
  if (!sc.region) return null;
  let lo = 0, hi = 60 * EOK;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (scenarioBuy(sc, v, mid, area).gap >= 0) lo = mid; else hi = mid;
  }
  return Math.floor(lo / 1e6) * 1e6;
}
