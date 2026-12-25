// ✅ 준비 점검 계산 — 목표 집값까지 부족액·월 상환·시장 온도
import { SCENARIOS, scenarioBuy, RATE, YEARS } from './me.js';
import { monthlyPayment } from './loan.js';

export function toGoal(v, sib, size, goal = v.goal) {
  const b = scenarioBuy(SCENARIOS.find(s => s.id === (sib ? 'sib' : 'solo')), v, goal, size);
  return { ...b, monthly: b.loan ? monthlyPayment(b.loan, RATE, YEARS) : 0 };
}
// 차가운 달: 가격이 앞선 고점보다 10% 이상 낮고, 3개월 거래가 평균의 60% 이하
export function temperature(d, reg = 'seoul') {
  const r = d[reg], n = d.months.length - 2, avg = r.vol.slice(0, n).reduce((a, b) => a + b, 0) / n;
  let pk = 0; const pts = [];
  for (let t = 0; t < n; t++) {
    if (r.idx[t] == null) continue;
    pk = Math.max(pk, r.idx[t]); if (t < 12) continue;
    const dd = r.idx[t] / pk - 1, v = (r.vol[t] + r.vol[t - 1] + r.vol[t - 2]) / 3 / avg;
    pts.push({ m: d.months[t], dd, v, cold: dd <= -0.1 && v <= 0.6 });
  }
  const cold = pts.filter(p => p.cold);
  return { now: pts.at(-1), cold, first: cold[0], last: cold.at(-1) };
}
/** 점검 항목 판정. manual = 직접 체크, 나머지는 숫자로 계산 */
/** 보고서의 단지가 어느 추적 동네인지 */
export function areaKey(r) {
  const d = String(r.place || '').split(' ').pop(), code = String(r.cid || '').slice(0, 5);
  if (d === '송도동') return 'incheon:송도';
  if (d === '창곡동' || d === '학암동') return 'custom:위례';
  return d.startsWith('당산동') ? 'custom:당산' : `dong:${code}:${d}`;
}
export function judge({ g, st, reports = [] }) {
  const max = Math.max(0, ...Object.values([...st.notes, ...reports.map(r => ({ k: areaKey(r) }))].reduce((m, n) => ({ ...m, [n.k]: (m[n.k] || 0) + 1 }), {})));
  return { money: g.gap >= 0, pay: g.monthly > 0 && g.monthly <= st.maxPay, know: max >= 3, visits: max,
    income: !!st.checks.income, debt: !!st.checks.debt, ask: !!st.checks.ask, calm: !!st.checks.calm };
}
