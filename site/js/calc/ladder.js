// 🪜 집 사다리 — 0 전월세 → 1 첫 집 → 2 점프 → 3 엔딩
// 대략 시뮬레이션: 월 저축(연봉 상승만큼 증가) + 수익률, 집값 상승, 2년 실거주 후 갈아타기.
import { EOK } from '../rules-2026.js';
import { loanLimit } from './loan.js';
import { buyCosts, brokerFee } from './buy.js';

const round = (v, step = 0.5 * EOK) => Math.round(v / step) * step;

/** 엔딩까지 사다리 칸 정하기 (오늘 가격 기준) — 지금 살 수 있는 집값(affordNow)이 크면 칸이 줄어요
 *  지금 바로 엔딩 가능 → [엔딩] / 엔딩의 45% 이상 가능 → [첫 집, 엔딩] / 그 밖 → [첫 집, 점프, 엔딩] */
export function pickRungs(endPrice, affordNow) {
  if (affordNow >= endPrice) return [endPrice];
  if (affordNow >= endPrice * 0.45) {
    const p1 = round(Math.min(endPrice * 0.8, Math.max(affordNow * 1.05, endPrice * 0.55)));
    return p1 < endPrice - 0.5 * EOK ? [p1, endPrice] : [endPrice];
  }
  const p1 = round(Math.max(endPrice * 0.3, affordNow * 1.1));
  const p2 = round(Math.sqrt(p1 * endPrice));
  return [p1, Math.max(p2, p1 + 0.5 * EOK), endPrice];
}

export function rungLabels(n) {
  return n === 1 ? ['엔딩'] : n === 2 ? ['첫 집', '엔딩'] : ['첫 집', '점프', '엔딩'];
}

/**
 * @param {object} a wallet, monthlySave, income(연, 세전), rungs[3], area, years(대출 만기), ratePct,
 *                   growthPct(집값), raisePct(연봉·저축), returnPct(굴리기), firstHome
 * @returns {object} steps: [{k, month}], 각 단계 도달 월(없으면 null)
 */
export function simulateLadder(a) {
  const g = a.growthPct / 100, raise = a.raisePct / 100, r = a.returnPct / 100 / 12;
  const priceAt = (p, m) => p * Math.pow(1 + g, m / 12);
  const incomeAt = m => a.income * Math.pow(1 + raise, m / 12);
  const needAt = (p, m, first) => {
    const loan = loanLimit({ price: p, income: incomeAt(m), ratePct: a.ratePct, years: a.years, firstHome: first }).amount;
    return { need: buyCosts({ price: p, area: a.area, legal: 3e6, moving: 3e6 }).total - loan, loan };
  };

  const n = a.rungs.length;
  let cash = a.wallet, k = 0, held = 0, debt = 0;
  const hits = [0, ...a.rungs.map(() => null)];
  for (let m = 1; m <= 600 && k < n; m++) {
    cash = cash * (1 + r) + a.monthlySave * Math.pow(1 + raise, Math.floor((m - 1) / 12));
    held++;
    if (k === 0) {
      const p = priceAt(a.rungs[0], m), { need, loan } = needAt(p, m, a.firstHome);
      if (cash >= need) { cash -= need; debt = loan; k = 1; held = 0; hits[1] = m; }
    } else if (held >= 24) {
      const sale = priceAt(a.rungs[k - 1], m);
      const left = debt * Math.max(0, 1 - held / (a.years * 12));      // 원금 대충 균등 상환
      const have = cash + sale - brokerFee(sale) - left;
      const p = priceAt(a.rungs[k], m), { need, loan } = needAt(p, m, false);
      if (have >= need) { cash = have - need; debt = loan; k++; held = 0; hits[k] = m; }
    }
  }
  return { hits, reached: k };
}

export const yearAfter = m => (m == null ? null : new Date(new Date().setMonth(new Date().getMonth() + m)).getFullYear());
