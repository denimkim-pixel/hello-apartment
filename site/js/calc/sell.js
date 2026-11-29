import { CGT } from '../rules-2026.js';
import { brokerFee } from './buy.js';

export function yearsBetween(fromISO, toISO) {
  const a = new Date(fromISO), b = new Date(toISO);
  if (isNaN(a) || isNaN(b) || b < a) return 0;
  let y = b.getFullYear() - a.getFullYear();
  const anniv = new Date(a); anniv.setFullYear(a.getFullYear() + y);
  if (anniv > b) y -= 1;
  return y;
}

function progressiveTax(base) {
  if (base <= 0) return 0;
  const [, rate, ded] = CGT.brackets.find(([lim]) => base <= lim);
  return base * rate - ded;
}

/**
 * 1세대1주택 양도소득세 (지방소득세 포함)
 * @param {object} p sale, cost(취득가+필요경비), acquired(ISO), sold(ISO), livedYears, needLive(취득 당시 조정지역)
 */
export function capitalGainsTax(p) {
  const hold = yearsBetween(p.acquired, p.sold);
  const lived = p.livedYears || 0;
  const gain = p.sale - p.cost;
  const exemptOk = hold >= CGT.minHoldYears && (!p.needLive || lived >= 2);
  const out = { hold, gain, exemptOk, taxableGain: 0, deductionRate: 0, base: 0, tax: 0, mode: '' };
  if (gain <= 0) { out.mode = '차익 없음'; return out; }

  let taxableGain = gain;
  if (exemptOk) {
    if (p.sale <= CGT.exemptLimit) { out.mode = '비과세'; return out; }
    taxableGain = gain * (p.sale - CGT.exemptLimit) / p.sale;
    out.mode = '12억 초과분 과세';
  } else {
    out.mode = '비과세 요건 미충족';
  }

  // 장기보유특별공제
  let dr = 0;
  if (hold >= 3) {
    if (exemptOk && lived >= 2) {
      const h = Math.min(hold, 10) * CGT.oneHome.holdPerYear;
      const l = Math.min(lived, 10) * CGT.oneHome.livePerYear;
      dr = Math.min(h, CGT.oneHome.cap) + Math.min(l, CGT.oneHome.cap);
    } else {
      dr = Math.min(hold * CGT.general.perYear, CGT.general.cap);
    }
  }
  const afterDed = taxableGain * (1 - dr);
  const base = Math.max(0, afterDed - CGT.basicDeduction);

  let national;
  if (hold < 1) national = base * CGT.shortRates.under1;
  else if (hold < 2) national = base * CGT.shortRates.under2;
  else national = progressiveTax(base);
  const tax = national * (1 + CGT.localTaxRatio);

  return { ...out, taxableGain: Math.round(taxableGain), deductionRate: dr, base: Math.round(base), tax: Math.round(tax) };
}

/** 팔 집에서 손에 남는 돈 */
export function sellProceeds(p) {
  const cgt = capitalGainsTax(p);
  const broker = brokerFee(p.sale);
  const deposit = p.deposit || 0;
  const debt = p.debt || 0;
  const net = p.sale - deposit - debt - broker - cgt.tax;
  return { sale: p.sale, deposit, debt, broker, cgt, net };
}
