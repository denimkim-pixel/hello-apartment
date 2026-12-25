// 집 찾기 필터 — 조건을 한 곳에서 정해요. 자료가 있는 조건만 화면에 나와요(need).
// 세대수(hh)·주차(park, 세대당)·용적률(far)·건폐율(bcr)·전세(jeonse, 면적별 원)는 자료를 받으면 homes.js가 채우고, 그때 저절로 나타나요.
import { COMPLEXES } from './data/homes.js';
import { won, esc } from './format.js';

const age = c => 2026 - c.year, g = (o, t) => o != null && t(o), ratio = (c, s) => (c.jeonse?.[s] ? c.jeonse[s] / c.price[s] : null);
const gapOf = (c, s) => (c.jeonse?.[s] ? c.price[s] - c.jeonse[s] : null);
export const GROUPS = [
  { k: 'hh', t: '세대수', s: '큰 단지는 편의시설이 많고 거래가 잦은 편이에요', need: c => c.hh, o: [['300', '300세대 이상', c => g(c.hh, v => v >= 300)], ['500', '500세대 이상', c => g(c.hh, v => v >= 500)], ['1000', '1,000세대 이상', c => g(c.hh, v => v >= 1000)], ['2000', '2,000세대 이상', c => g(c.hh, v => v >= 2000)]] },
  { k: 'sub', t: '지하철역까지 걸어서', s: '자료가 있는 단지만 골라져요', need: c => c.sub, o: [['5', '5분 이내', c => g(c.sub, v => v.min <= 5)], ['10', '10분 이내', c => g(c.sub, v => v.min <= 10)], ['15', '15분 이내', c => g(c.sub, v => v.min <= 15)], ['20', '20분 이내', c => g(c.sub, v => v.min <= 20)]] },
  { k: 'age', t: '입주한 지', o: [['5', '5년 이내', c => age(c) <= 5], ['10', '10년 이내', c => age(c) <= 10], ['15', '15년 이내', c => age(c) <= 15], ['20', '20년 이내', c => age(c) <= 20], ['o20', '20년 넘음', c => age(c) > 20], ['o30', '30년 넘음', c => age(c) > 30]] },
  { k: 'park', t: '주차', s: '한 세대가 쓸 수 있는 자리', need: c => c.park, o: [['1', '1대 이상', c => g(c.park, v => v >= 1)], ['1.2', '1.2대 이상', c => g(c.park, v => v >= 1.2)], ['1.5', '1.5대 이상', c => g(c.park, v => v >= 1.5)]] },
  { k: 'far', t: '용적률', s: '낮을수록 건물 사이가 넓고 재건축에 유리한 편이에요', need: c => c.far, o: [['150', '150% 이하', c => g(c.far, v => v <= 150)], ['200', '200% 이하', c => g(c.far, v => v <= 200)], ['250', '250% 이하', c => g(c.far, v => v <= 250)], ['300', '300% 이하', c => g(c.far, v => v <= 300)]] },
  { k: 'bcr', t: '건폐율', s: '낮을수록 빈 땅과 조경이 많은 편이에요', need: c => c.bcr, o: [['15', '15% 이하', c => g(c.bcr, v => v <= 15)], ['20', '20% 이하', c => g(c.bcr, v => v <= 20)], ['25', '25% 이하', c => g(c.bcr, v => v <= 25)]] },
  { k: 'jr', t: '전세가율', s: '집값에서 전세가 차지하는 비율', need: c => c.jeonse?.[59] || c.jeonse?.[84], o: [['50', '50% 이상', (c, s) => g(ratio(c, s), v => v >= .5)], ['60', '60% 이상', (c, s) => g(ratio(c, s), v => v >= .6)], ['70', '70% 이상', (c, s) => g(ratio(c, s), v => v >= .7)]] },
  { k: 'gap', t: '집값에서 전세를 뺀 금액', s: '흔히 갭이라고 불러요. 세입자가 사는 집을 살 때 드는 돈이에요', need: c => c.jeonse?.[59] || c.jeonse?.[84], o: [['1', '1억 이하', (c, s) => g(gapOf(c, s), v => v <= 1e8)], ['2', '2억 이하', (c, s) => g(gapOf(c, s), v => v <= 2e8)], ['3', '3억 이하', (c, s) => g(gapOf(c, s), v => v <= 3e8)], ['5', '5억 이하', (c, s) => g(gapOf(c, s), v => v <= 5e8)]] },
  { k: 'vol', t: '3년 동안 거래', o: [['10', '10건 이상', c => c.t3 >= 10], ['30', '30건 이상', c => c.t3 >= 30], ['100', '100건 이상', c => c.t3 >= 100]] },
  { k: 'g5', t: '5년 전보다', o: [['dn', '내렸어요', (c, s, m) => g(m.g5, v => v < 0)], ['up', '올랐어요', (c, s, m) => g(m.g5, v => v > 0)], ['20', '20% 넘게 올랐어요', (c, s, m) => g(m.g5, v => v >= .2)], ['50', '50% 넘게 올랐어요', (c, s, m) => g(m.g5, v => v >= .5)]] },
  { k: 'pk', t: '2019~22년 고점보다', o: [['over', '넘었어요', (c, s, m) => m.back], ['under', '아직 낮아요', (c, s, m) => m.peak != null && !m.back], ['u10', '10% 넘게 낮아요', (c, s, m) => m.peak != null && c.price[s] / m.peak - 1 <= -.1], ['u20', '20% 넘게 낮아요', (c, s, m) => m.peak != null && c.price[s] / m.peak - 1 <= -.2]] },
  { k: 'firm', t: '값이 내리던 때', o: [['15', '15% 넘게 안 빠졌어요', (c, s, m) => m.drop != null && m.drop > -.15]] },
];
const shown = () => GROUPS.filter(x => !x.need || COMPLEXES.some(x.need));
const opt = (k, v) => GROUPS.find(x => x.k === k)?.o.find(x => x[0] === v);
const EOK = 1e8;
/** 이 집이 조건에 모두 맞는지 */
export function pass(c, size, budget, f, m) {
  const p = c.price[size]; if (p == null) return false;
  if (f.inb && p > budget) return false;
  if (f.min != null && p < f.min || f.max != null && p > f.max) return false;
  if (f.solid && c.few) return false;
  for (const x of GROUPS) if (f[x.k] && !opt(x.k, f[x.k])?.[2](c, size, m)) return false;
  return true;
}
/** 켜 둔 조건 목록 [키, 말] */
export function active(f) {
  const o = [];
  if (f.inb) o.push(['inb', '예산 안']);
  if (f.min != null || f.max != null) o.push(['price', f.min == null ? `${won(f.max)} 이하` : f.max == null ? `${won(f.min)} 이상` : `${won(f.min)}~${won(f.max)}`]);
  for (const x of GROUPS) { const q = f[x.k] && opt(x.k, f[x.k]); if (q) o.push([x.k, { hh: '', sub: '역까지 ', age: '입주 ', park: '주차 ', far: '용적률 ', bcr: '건폐율 ', jr: '전세가율 ', gap: '집값−전세 ', vol: '거래 ', g5: '5년 전보다 ', pk: '고점보다 ', firm: '하락 때 ' }[x.k] + q[1]]); }
  if (f.solid) o.push(['solid', '거래 적은 집 빼기']);
  return o;
}
export const without = (f, k) => { const n = { ...f }; if (k === 'price') { delete n.min; delete n.max; } else delete n[k]; return n; };

/** 필터 창. list: 지금 보는 지역의 단지, onDone(filters, size) */
export function openFilters({ list, size, budget, filters, where, metrics }, onDone) {
  let f = { ...filters }, s = size; const back = document.activeElement;
  const el = document.createElement('div'); el.className = 'fl-wrap'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '필터');
  const chip = (k, v, t) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="false">${t}</button>`;
  const v = x => (x == null ? '' : +(x / EOK).toFixed(2));
  el.innerHTML = `<div class="fl"><div class="fl-h"><h2>필터</h2><button type="button" class="fl-x" data-x aria-label="닫기">닫기</button></div><div class="fl-b">
    <section><h3>크기</h3><div class="fl-c">${[[59, '25평 (59㎡)'], [84, '34평 (84㎡)']].map(([k, t]) => chip('size', k, t)).join('')}</div></section>
    <section><h3>가격</h3><div class="fl-c">${chip('inb', '1', `내 예산 안 (${won(budget)})`)}</div>
      <div class="fl-p"><div class="h-ctl"><input type="number" inputmode="decimal" min="0" step="any" data-min value="${v(f.min)}" placeholder="최소" aria-label="최소 가격"><span class="unit">억원</span></div><i>~</i><div class="h-ctl"><input type="number" inputmode="decimal" min="0" step="any" data-max value="${v(f.max)}" placeholder="최대" aria-label="최대 가격"><span class="unit">억원</span></div></div></section>
    ${shown().map(x => `<section><h3>${x.t}</h3>${x.s ? `<p>${x.s}</p>` : ''}<div class="fl-c">${x.o.map(q => chip(x.k, q[0], esc(q[1]))).join('')}</div></section>`).join('')}
    <section><h3>시세가 또렷한 집</h3><div class="fl-c">${chip('solid', '1', '거래 적은 집 빼기')}</div></section>
    </div><div class="fl-f"><button type="button" class="h-btn sub" data-clr>모두 지우기</button><button type="button" class="h-btn" data-ok></button></div></div>`;
  const draw = () => {
    el.querySelectorAll('[data-k]').forEach(b => { const { k, v: q } = b.dataset; b.setAttribute('aria-pressed', k === 'size' ? +q === s : k === 'inb' || k === 'solid' ? !!f[k] : f[k] === q); });
    const n = list.reduce((a, c) => a + (c.price[s] != null && pass(c, s, budget, f, metrics(c, s)) ? 1 : 0), 0), ok = el.querySelector('[data-ok]');
    ok.textContent = n ? `${where} ${n.toLocaleString()}곳 보기` : '맞는 집이 없어요'; ok.disabled = !n;
  };
  const close = () => { el.remove(); document.body.classList.remove('fl-on'); document.removeEventListener('keydown', key); back?.isConnected && back.focus?.(); };
  const key = e => { if (e.key === 'Escape') close(); };
  const money = i => { const x = i.value.trim(); return x === '' || !Number.isFinite(+x) || +x < 0 ? null : +x * EOK; };
  el.onclick = e => {
    if (e.target === el || e.target.closest('[data-x]')) return close();
    if (e.target.closest('[data-clr]')) { f = {}; el.querySelectorAll('input').forEach(i => (i.value = '')); return draw(); }
    if (e.target.closest('[data-ok]')) { close(); return onDone(f, s); }
    const b = e.target.closest('[data-k]'); if (!b) return; const { k, v: q } = b.dataset;
    if (k === 'size') s = +q; else if (k === 'inb' || k === 'solid') f[k] ? delete f[k] : (f[k] = true); else f[k] === q ? delete f[k] : (f[k] = q);
    draw();
  };
  el.oninput = () => { const a = money(el.querySelector('[data-min]')), b = money(el.querySelector('[data-max]')); a == null ? delete f.min : (f.min = a); b == null ? delete f.max : (f.max = b); draw(); };
  document.addEventListener('keydown', key); document.body.classList.add('fl-on'); document.body.append(el); draw(); el.querySelector('[data-x]').focus();
}
