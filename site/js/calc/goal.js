// 🎯 목표 집까지 — 모자란 돈, 채우는 데 걸리는 시간, 시장 온도
/** 매달 모아서 모자란 돈을 채우는 데 걸리는 개월 수. 집값과 대출 조건이 그대로라고 봐요. */
export function monthsToFill(gap, perMonth) {
  if (gap >= 0) return 0;
  return perMonth > 0 ? Math.ceil(-gap / perMonth) : null;
}
/** 어떤 값이 얼마나 늘어야 ok(x)가 되는지 step 단위로 올려 찾아요. 상한까지도 안 되면 null */
export function needMore(ok, max, step) {
  if (ok(0)) return 0; if (!ok(max)) return null;
  let lo = 0, hi = Math.ceil(max / step); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ok(m * step)) hi = m; else lo = m; }
  return hi * step;
}
export const span = m => (m == null ? '' : m < 12 ? `${m}개월` : `${Math.floor(m / 12)}년${m % 12 ? ` ${m % 12}개월` : ''}`);
/** 차가운 달: 가격이 앞선 고점보다 10% 이상 낮고, 3개월 거래가 평균의 60% 이하 */
export function temperature(d, reg = 'seoul') {
  const r = d[reg], n = d.months.length - 2, avg = r.vol.slice(0, n).reduce((a, b) => a + b, 0) / n;
  let pk = 0; const pts = [];
  for (let t = 0; t < n; t++) {
    if (r.idx[t] == null) continue;
    pk = Math.max(pk, r.idx[t]); if (t < 12) continue;
    const dd = r.idx[t] / pk - 1, v = (r.vol[t] + r.vol[t - 1] + r.vol[t - 2]) / 3 / avg;
    pts.push({ m: d.months[t], dd, v, cold: dd <= -0.1 && v <= 0.6 });
  }
  return { now: pts.at(-1), cold: pts.filter(p => p.cold).length };
}
