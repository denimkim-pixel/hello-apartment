// 내 갈아타기 시나리오 계산 — 개인 상황(ME.v)을 받아 시나리오별 현금·대출·살 수 있는 집값을 내요.
import { loanLimit, principalFromMonthly } from './loan.js';
import { brokerFee, buyCosts } from './buy.js';
import { LOAN, EOK } from '../rules-2026.js';

const RATE = 4.5, YEARS = 30;

// 개봉 팔고 손에 남는 돈 (1세대1주택 비과세 12억 이하 가정)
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

export const SCENARIOS = [
  { id: 'solo', icon: '🧍', title: '혼자 갈아타기', when: '2029년 1월 · 개봉 전세 만기',
    region: 'seoul', size: 59,
    cash: v => saleNet(v).net + v.stocks + v.gym,
    income: v => v.income, reg: true,
    pros: ['개봉 비과세로 팔고 깔끔하게 1주택', '재취업 소득이 있으면 대출 최대'],
    cons: ['튼튼론을 갚아야 개봉을 팔 수 있어요', '서울은 토허 → 2년 실거주 의무', '재취업이 전제'] },
  { id: 'sib', icon: '👬', title: '동생과 공동명의', when: '2028년 4월~ · 동생 광명 만기 후',
    region: 'seoul', size: 84,
    cash: v => saleNet(v).net + v.gym + v.sibCash,
    income: v => v.income + v.sibIncome, reg: true,
    pros: ['두 채 팔아 한 단계 위 급지', '주식은 거의 안 빼도 됨(체육관 매도 자금)'],
    cons: ['2년 같이 실거주해야 함', '나중에 지분 정리·현금화 약속을 미리 문서로', '두 집 매도 타이밍 맞추기'] },
  { id: 'inc', icon: '🏠', title: '개봉 두고 부평·계양 한 채', when: '2027년~ · 만수동 다음 거처',
    region: 'incheon', size: 84,
    cash: v => v.stocks,
    income: v => v.income, reg: false,
    pros: ['살 집이 생기고 개봉은 계속 보유', '경매로 사면 시세보다 싸게'],
    cons: ['2주택이 됨 → 개봉 비과세는 일시적 2주택 기한 안에 팔아야 유지', '주식 투자금이 줄어듦', '세무사 확인 필수'] },
  { id: 'home', icon: '🔑', title: '개봉에 직접 들어가 살기', when: '2029년 1월 · 전세 만기 후',
    region: null,
    cash: v => v.stocks,
    pros: ['월세 0 · 이사 끝', '튼튼론 그대로 유지'],
    cons: ['전세금 4.4억을 주식에서 빼거나 주식담보대출로', '2029년 1월 전까지는 묵시적 갱신이라 입주 불가'] },
];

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
