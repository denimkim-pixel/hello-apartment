// 시나리오 묶음: 무주택 "살 수 있는 집값" / 갈아타기
import { EOK, WARNINGS, CGT } from '../rules-2026.js';
import { loanLimit } from './loan.js';
import { buyCosts } from './buy.js';
import { sellProceeds } from './sell.js';

function loanFor(price, s, firstHome) {
  return loanLimit({
    price, income: s.income, existingAnnual: s.existingAnnual,
    ratePct: s.ratePct, years: s.years, firstHome,
  });
}

/** 갈아타기 */
export function tradeUp(s) {
  const sell = sellProceeds({
    sale: s.salePrice, cost: s.saleCost, acquired: s.acquired, sold: s.soldDate,
    livedYears: s.livedYears, needLive: s.needLive, deposit: s.deposit, debt: s.saleDebt,
  });
  const buy = buyCosts({ price: s.buyPrice, area: s.area, legal: s.legal, moving: s.moving, interior: s.interior });
  const loan = loanFor(s.buyPrice, s, false);
  const extra = s.extraCash || 0;
  const have = sell.net + extra;
  const need = buy.total - loan.amount;
  const gap = have - need;

  const warnings = [];
  if (s.salePrice > CGT.exemptLimit && sell.cgt.exemptOk) warnings.push(WARNINGS.over12);
  if (!sell.cgt.exemptOk && sell.cgt.gain > 0) warnings.push('비과세 요건(2년 보유, 필요하면 2년 거주)을 못 채워 양도세가 커졌어요. 매도 시점을 바꿔 보세요.');
  if (s.buyPrice > 14 * EOK && s.buyPrice <= 16 * EOK) warnings.push(WARNINGS.near15);
  if (s.tenantSale) warnings.push(WARNINGS.tenantSale);
  warnings.push(WARNINGS.multiHome, WARNINGS.taxReform);

  return { kind: 'tradeup', sell, buy, loan, extra, have, need, gap, warnings };
}

/** 무주택: 살 수 있는 최대 집값 (이분 탐색) */
export function affordable(s) {
  const cash = s.cash + (s.extraCash || 0);
  const fits = price => {
    const buy = buyCosts({ price, area: s.area, legal: s.legal, moving: s.moving, interior: s.interior });
    const loan = loanFor(price, s, s.firstHome);
    return cash + loan.amount - buy.total;
  };
  let lo = 0, hi = 40 * EOK;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid) >= 0) lo = mid; else hi = mid;
  }
  const maxPrice = Math.floor(lo / 1_000_000) * 1_000_000;
  const buy = buyCosts({ price: maxPrice, area: s.area, legal: s.legal, moving: s.moving, interior: s.interior });
  const loan = loanFor(maxPrice, s, s.firstHome);

  // 목표 집값이 있으면 그 집 기준 부족액
  let target = null;
  if (s.targetPrice > 0) {
    const tb = buyCosts({ price: s.targetPrice, area: s.area, legal: s.legal, moving: s.moving, interior: s.interior });
    const tl = loanFor(s.targetPrice, s, s.firstHome);
    target = { price: s.targetPrice, buy: tb, loan: tl, gap: cash + tl.amount - tb.total };
  }

  const warnings = [];
  if (s.firstHome) warnings.push('생애최초 LTV 70%는 자격(본인·배우자 주택 소유 이력 없음 등)과 전입 의무 확인이 필요해요.');
  warnings.push('서울은 토지거래허가구역이라 허가 후 4개월 안에 입주해 2년 살아야 해요.');

  return { kind: 'afford', cash, maxPrice, buy, loan, target, warnings };
}

/** 갈아타기: 모자라지 않게 살 수 있는 최대 매수가 */
export function tradeUpMax(s) {
  let lo = 0, hi = 40 * EOK;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (tradeUp({ ...s, buyPrice: mid }).gap >= 0) lo = mid; else hi = mid;
  }
  return Math.floor(lo / 1_000_000) * 1_000_000;
}

/** 특정 집값 기준 남는/모자란 돈 */
export function gapFor(mode, s, price, area) {
  if (mode === 'tradeup') return tradeUp({ ...s, buyPrice: price, area }).gap;
  return affordable({ ...s, targetPrice: price, area }).target.gap;
}
