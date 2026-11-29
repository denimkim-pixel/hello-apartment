import { acquisitionTaxRate, ACQ, BROKER_TABLE, BROKER_VAT } from '../rules-2026.js';

export function brokerFee(price) {
  const row = BROKER_TABLE.find(r => price < r.under);
  let fee = price * row.rate;
  if (row.max) fee = Math.min(fee, row.max);
  return Math.round(fee * (1 + BROKER_VAT));
}

export function acquisitionTax(price, area) {
  const rate = acquisitionTaxRate(price);
  const main = price * rate;
  const edu = main * ACQ.eduRatio;
  const rural = area > ACQ.ruralArea ? price * ACQ.ruralRate : 0;
  return { rate, main: Math.round(main), edu: Math.round(edu), rural: Math.round(rural), total: Math.round(main + edu + rural) };
}

/** 살 집에 들어가는 돈 (대출 빼기 전) */
export function buyCosts({ price, area, legal = 0, moving = 0, interior = 0 }) {
  const tax = acquisitionTax(price, area);
  const broker = brokerFee(price);
  const extras = legal + moving + interior;
  return { price, tax, broker, extras, total: price + tax.total + broker + extras };
}
