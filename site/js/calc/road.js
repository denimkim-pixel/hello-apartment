// 🧭 로드맵 계산 — 준비 수준(보수·기준·최대)별로 닿는 집값과 동네 판정
import { SCENARIOS, saleNet, scenarioBuy, scenarioMax, RATE, YEARS } from './me.js';
import { monthlyPayment } from './loan.js';

/** 수준별 가감(delta)을 내 숫자에 더해요 */
export function atLevel(v, lv) {
  const out = { ...v };
  for (const [k, d] of Object.entries((lv && lv.d) || {})) out[k] = Math.max(0, (v[k] || 0) + d);
  return out;
}
const pick = (sib, size) => ({ ...SCENARIOS.find(s => s.id === (sib ? 'sib' : 'solo')), size });

export function reach(v, sib, size) {
  const sc = pick(sib, size), max = scenarioMax(sc, v), b = scenarioBuy(sc, v, max, size);
  return { max, ...b, home: saleNet(v).net, monthly: b.loan ? monthlyPayment(b.loan, RATE, YEARS) : 0 };
}
/** 한 가지만 바꿨을 때 살 수 있는 집값이 얼마나 달라지나 */
export function levers(v, sib, size) {
  const now = reach(v, sib, size).max, up = p => reach({ ...v, ...p }, sib, size).max - now;
  return [
    ['지금 집을 1억 더 비싸게 팔면', up({ sellPrice: v.sellPrice + 1e8 })],
    ['주식을 1억 더 넣으면', up({ stocks: v.stocks + 1e8 })],
    ['연소득이 1,000만원 늘면', up({ income: v.income + 1e7 })],
    ['내 소득이 없으면', up({ income: 0 })],
  ];
}
/** 동네 판정: 대표가가 예산의 5% 이내면 닿는 곳(동네 안에 더 싼 단지가 있으므로) */
export function tier(price, max) {
  const over = price - max;
  return over <= max * 0.05 ? 'in' : over <= 2e8 ? 'near' : 'watch';
}
export function trend(a, home) {
  const i = a.i, L = i.length - 1, ch = (x, k) => (x[L] && x[L - k] ? x[L] / x[L - k] - 1 : null);
  const s = (f, t) => a.v.slice(f, t).reduce((p, c) => p + c, 0);
  const v6 = s(L - 5, L + 1), v0 = s(L - 11, L - 5);
  return { m6: ch(i, 6), y1: ch(i, 12), y3: ch(i, 36), v6, v0, vc: v0 ? v6 / v0 - 1 : null, thin: v6 < 30 || v0 < 30 || i[L] == null,
    vsHome3: home && ch(home.i, 36) != null && ch(i, 36) != null ? (1 + ch(i, 36)) / (1 + ch(home.i, 36)) - 1 : null };
}
