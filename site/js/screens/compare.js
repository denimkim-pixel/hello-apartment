// 🏘 동네 비교 — 같은 단지·같은 면적 기준 지수로 동네끼리, 내 동네와 목표 동네의 격차를 봐요
import { esc, wa } from '../format.js';

const COLORS = ['#C8553D', '#1B8A6B', '#B58B2A', '#7A5AA8'];
const TYPE = { gu: '서울 구', si: '경기 시', life: '인천 생활권', dong: '동', custom: '묶음' };
const SIZE = { all: '59+84㎡', 59: '59㎡', 84: '84㎡' };
export const CMP_DEFAULT = {
  sel: ['seoul:송파', 'seoul:노원', 'gyeonggi:성남', 'incheon:송도'],
  start: 2017, size: 'all', mine: 'seoul:노원', target: 'seoul:송파', gsize: '59',
  rank: { type: 'gu', per: 3, size: 'all', dir: -1 }, q: '', adding: false,
};

let DATA = null, BY = null;
async function load() {
  if (DATA) return DATA;
  try { const r = await fetch(new URL('../data/real/areas.json', import.meta.url)); DATA = r.ok ? await r.json() : null; } catch { DATA = null; }
  if (DATA) BY = Object.fromEntries(DATA.areas.map(a => [a.k, a]));
  return DATA;
}

/** 내 집·담은 집이 있는 동네를 골라요(동 자료가 없으면 구·시) */
export async function autoAreas(homes) {
  if (!homes.length || !(await load())) return {};
  const dong = homes.map(h => { const k = `dong:${h.c.id.split('-')[0]}:${(h.c.dong || '').split(' ')[0]}`; return BY[k] ? k : h.c.gu; }), gu = homes.map(h => h.c.gu);
  const sel = [...new Set([...dong, ...(new Set(dong).size < 2 ? gu : [])])].filter(k => BY[k]).slice(0, 4);
  return sel.length < 2 ? {} : { sel, mine: sel[0], target: sel[1], gsize: String(homes[0].size) };
}

const pct = (v, d = 1) => (v == null ? '—' : `${v >= 0 ? '+' : ''}${(v * 100).toFixed(d)}%`);
const eok = v => `${(v / 100).toFixed(1)}억`; // v: 백만원
// 빈 해는 앞뒤 값으로 이어 그리고(점선), 실제 값은 실선
function fill(a) {
  const h = [...a], f = a.map(v => v == null);
  for (let i = 0; i < h.length; i++) if (h[i] == null) {
    let p = i - 1; while (p >= 0 && a[p] == null) p--;
    let n = i + 1; while (n < h.length && a[n] == null) n++;
    h[i] = p < 0 || n >= h.length ? null : a[p] + (a[n] - a[p]) * (i - p) / (n - p);
  }
  return { v: h, f };
}
function stats(s) {
  const i = s.i, L = i.length - 1;
  const r = k => (i[L] != null && i[L - k] != null ? i[L] / i[L - k] - 1 : null);
  const pk = [2, 3, 4, 5].filter(j => i[j] != null);
  let peak = null, fromPeak = null, mdd = null;
  if (pk.length && i[L] != null) {
    const pi = pk.reduce((a, b) => (i[b] > i[a] ? b : a));
    peak = i[pi]; fromPeak = i[L] / peak - 1;
    const after = i.slice(pi + 1).filter(v => v != null);
    mdd = after.length ? Math.min(...after) / peak - 1 : null;
  }
  return { y1: r(1), y3: r(3), y5: r(5), fromPeak, mdd, n: s.n[L], t: s.t[L] };
}

export function chart(series, ends, start, { h = 210, fmt = v => Math.round(v), ref = 100 } = {}) {
  const s0 = ends.indexOf(start), labels = ends.slice(s0);
  const sets = series.map(x => ({ ...x, ...fill(x.data.slice(s0)) }));
  const all = sets.flatMap(x => x.v).filter(v => v != null).concat(ref != null ? [ref] : []);
  if (!all.length) return '<p class="note">표시할 값이 없어요.</p>';
  let mx = Math.max(...all), mn = Math.min(...all); const pad = (mx - mn) * 0.1 || 5; mx += pad; mn -= pad;
  const W = 340, L = 40, R = 46, T = 12, B = 22;
  const x = i => L + (labels.length > 1 ? i / (labels.length - 1) : 0.5) * (W - L - R), y = v => T + (1 - (v - mn) / (mx - mn)) * (h - T - B);
  const grid = [mn + pad, (mn + mx) / 2, mx - pad].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${L - 5}" y="${y(v) + 4}" class="axis" text-anchor="end">${fmt(v)}</text>`).join('');
  const xs = labels.map((l, i) => `<text x="${x(i)}" y="${h - 5}" class="axis" text-anchor="middle">'${String(l).slice(2)}</text>`).join('');
  const lines = sets.map(sx => {
    let solid = '', dash = '';
    for (let i = 1; i < sx.v.length; i++) {
      if (sx.v[i - 1] == null || sx.v[i] == null) continue;
      const seg = `M${x(i - 1).toFixed(1)},${y(sx.v[i - 1]).toFixed(1)}L${x(i).toFixed(1)},${y(sx.v[i]).toFixed(1)}`;
      if (sx.f[i - 1] || sx.f[i]) dash += seg; else solid += seg;
    }
    const li = sx.v.length - 1 - [...sx.v].reverse().findIndex(v => v != null);
    const dots = sx.v.map((v, i) => (v != null && !sx.f[i] ? `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.6" fill="${sx.color}"/>` : '')).join('');
    return `<path d="${solid}" stroke="${sx.color}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="${dash}" stroke="${sx.color}" stroke-width="2" stroke-dasharray="3 4" fill="none"/>${dots}
      ${li >= 0 && sx.v[li] != null ? `<text x="${x(li) + 6}" y="${y(sx.v[li]) + 4}" class="endlab" fill="${sx.color}">${fmt(sx.v[li])}</text>` : ''}`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${h}" class="cchart cmpchart">${grid}${ref != null && ref >= mn && ref <= mx ? `<line x1="${L}" x2="${W - R}" y1="${y(ref)}" y2="${y(ref)}" class="ref"/>` : ''}${lines}${xs}</svg>`;
}

// 격차: 그 해 가격 = 현재 대표가 × (그 해 지수 ÷ 최근 지수)
function priceLine(a, size) {
  const s = a && a.s[size];
  if (!s || s.p == null || s.i.at(-1) == null) return null;
  const { v, f } = fill(s.i);
  return { v: v.map(x => (x == null ? null : (s.p * x) / s.i.at(-1))), f };
}
function gapInfo(mine, target, size) {
  const A = priceLine(mine, size), B = priceLine(target, size);
  if (!A || !B) return null;
  const gap = B.v.map((b, i) => (b == null || A.v[i] == null ? null : b - A.v[i]));
  const ratio = B.v.map((b, i) => (b == null || A.v[i] == null ? null : b / A.v[i]));
  const L = gap.length - 1, k = L - 3;
  if (gap[k] == null) return { gap, ratio, A, B, verdict: null };
  const dr = ratio[L] / ratio[k] - 1, dg = Math.abs(gap[L]) - Math.abs(gap[k]);
  const verdict = Math.abs(dr) < 0.03 ? 'same' : (ratio[L] >= 1 ? dr > 0 : dr < 0) ? 'wide' : 'narrow';
  return { gap, ratio, A, B, dg, dr, verdict, est: A.f[k] || B.f[k] || A.f[L] || B.f[L] };
}

export async function renderCompare(root, st, nav) {
  const d = await load();
  if (!d) { root.querySelector('.cmp-body').innerHTML = '<p class="note center">동네 비교 데이터(areas.json)가 없어요.</p>'; return; }
  const ends = d.ends, cmp = st;
  const sel = cmp.sel.filter(k => BY[k]);
  const missing = cmp.sel.filter(k => !BY[k]);
  const color = k => COLORS[sel.indexOf(k)] || '#C3CDDD';
  const mine = BY[cmp.mine], target = BY[cmp.target];
  const g = gapInfo(mine, target, cmp.gsize);
  const name = a => (a ? esc(a.l.split(' · ')[0]) : '?');

  // 결론 한 줄
  let head;
  if (!mine || !target) head = '내 동네와 목표 동네를 골라 주세요.';
  else if (!g) head = `${name(mine)}·${name(target)}의 ${SIZE[cmp.gsize]} 가격을 비교할 거래가 부족해요.`;
  else if (!g.verdict) head = `3년 전 값이 없어 격차 변화를 계산할 수 없어요.`;
  else {
    const amt = `${Math.abs(g.dg / 100).toFixed(1)}억`, r3 = g.ratio.at(-4).toFixed(2), r0 = g.ratio.at(-1).toFixed(2);
    const moneyWide = g.dg > 0;
    if (g.verdict === 'same') head = `최근 3년, ${wa(name(mine))} ${name(target)} 격차는 비슷해요 · 금액 차이 ${amt} ${moneyWide ? '늘어남' : '줄어듦'}, 배율 ${r3}→${r0}배`;
    else if ((g.verdict === 'wide') === moneyWide) head = `최근 3년, ${wa(name(mine))} ${name(target)} 격차는 ${amt} ${moneyWide ? '벌어졌어요' : '좁혀졌어요'} · 배율 ${r3}→${r0}배`;
    else head = `최근 3년, ${wa(name(mine))} ${name(target)} 금액 차이는 ${amt} ${moneyWide ? '늘었지만' : '줄었지만'} 배율은 ${r3}→${r0}배로 ${g.verdict === 'wide' ? '벌어졌어요' : '좁혀졌어요'}`;
  }

  const startOpts = ends.slice(0, -3).map(y => `<option value="${y}" ${y === cmp.start ? 'selected' : ''}>${y}년</option>`).join('');
  const s0 = ends.indexOf(cmp.start);
  const series = sel.map(k => {
    const s = BY[k].s[cmp.size]; if (!s) return null;
    const base = s.i[s0];
    return { color: color(k), data: s.i.map(v => (v == null || base == null ? null : (v / base) * 100)), k, base };
  }).filter(Boolean);
  const noBase = series.filter(x => x.base == null).map(x => BY[x.k].l);

  const rows = sel.map(k => {
    const a = BY[k], s = a.s[cmp.size];
    if (!s) return `<div class="arow" style="--c:${color(k)}"><b>${esc(a.l)}</b><p class="note">${SIZE[cmp.size]} 거래 없음</p></div>`;
    const t = stats(s), lowS = s.i.at(-1) == null;
    return `<div class="arow" style="--c:${color(k)}">
      <div class="arow-h"><b>${esc(a.l)}</b><small>${TYPE[a.ty]} · 최근 해 같은 단지 쌍 ${t.n}곳·${t.t.toLocaleString()}건${lowS ? ' · <em>표본 부족</em>' : ''}</small></div>
      <div class="agrid">
        <div><span>1년</span><b class="${t.y1 >= 0 ? 'up' : 'dn'}">${pct(t.y1)}</b></div>
        <div><span>3년</span><b class="${t.y3 >= 0 ? 'up' : 'dn'}">${pct(t.y3)}</b></div>
        <div><span>5년</span><b class="${t.y5 >= 0 ? 'up' : 'dn'}">${pct(t.y5)}</b></div>
        <div><span>19~22 고점 대비</span><b class="${t.fromPeak >= 0 ? 'up' : 'dn'}">${pct(t.fromPeak)}</b></div>
        <div><span>고점 후 최대 하락</span><b class="dn">${pct(t.mdd)}</b></div>
        <div><span>현재 대표가</span><b>${s.p ? eok(s.p) : '—'}</b></div>
      </div></div>`;
  }).join('');

  // 순위
  const R = cmp.rank, L = ends.length - 1;
  const pool = d.areas.filter(a => R.type === 'all' || a.ty === R.type);
  let excluded = 0;
  const ranked = pool.map(a => {
    const s = a.s[R.size]; const i = s && s.i;
    if (!i || i[L] == null || i[L - R.per] == null) { excluded++; return null; }
    return { a, v: i[L] / i[L - R.per] - 1 };
  }).filter(Boolean).sort((x, y) => (R.dir < 0 ? y.v - x.v : x.v - y.v));
  const rankHtml = ranked.slice(0, R.more ? 40 : 10).map((r, n) => `<button class="rk ${sel.includes(r.a.k) ? 'on' : ''}" data-addk="${r.a.k}">
      <em>${n + 1}</em><span>${esc(r.a.l)}</span><b class="${r.v >= 0 ? 'up' : 'dn'}">${pct(r.v)}</b></button>`).join('') || '<p class="note">조건에 맞는 동네가 없어요.</p>';

  // 동네 추가 검색
  const q = (cmp.q || '').trim();
  const hits = cmp.adding ? d.areas.filter(a => !sel.includes(a.k) && (!q || a.l.includes(q))).sort((a, b) => (q ? b.l.startsWith(q) - a.l.startsWith(q) : 0) || (a.ty === 'dong') - (b.ty === 'dong') || a.l.localeCompare(b.l)).slice(0, 40) : [];

  const gapSel = (key, val) => `<select data-g="${key}">${sel.map(k => `<option value="${k}" ${k === val ? 'selected' : ''}>${esc(BY[k].l)}</option>`).join('')}</select>`;
  const gapChart = g ? chart([{ color: '#B58B2A', data: g.gap }], ends, ends[0], { fmt: v => `${(v / 100).toFixed(1)}`, ref: null, h: 170 }) : '';

  root.querySelector('.cmp-body').innerHTML = `
    <div class="card verdict ${g && g.verdict ? g.verdict : ''}"><span class="vtag">${g && g.verdict ? { wide: '↔ 벌어지는 중', narrow: '→← 좁혀지는 중', same: '＝ 비슷' }[g.verdict] : '격차'}</span><p>${head}</p>
      <small>${SIZE[cmp.gsize]} · 각 해는 전년 12월~그해 11월 · 기준월 ${esc(d.asOf)}${g && g.est ? ' · 일부 연도는 앞뒤 값으로 채운 추정' : ''}</small></div>

    <div class="chips sel">${sel.map(k => `<span class="chip on" style="--c:${color(k)}"><i></i>${esc(BY[k].l)}<button data-rm="${k}" aria-label="빼기">✕</button></span>`).join('')}
      ${sel.length < 4 ? `<button class="chip add" data-adding>＋ 동네 추가</button>` : ''}</div>
    ${missing.length ? `<p class="note warn">${missing.map(esc).join(', ')}: 데이터가 없어요.</p>` : ''}
    ${cmp.adding ? `<div class="card picker"><input type="search" placeholder="구·시·동 이름 (예: 목동, 분당, 청라)" value="${esc(q)}" data-q autofocus>
      <div class="hits">${hits.map(a => `<button data-addk="${a.k}">${esc(a.l)} <small>${TYPE[a.ty]}</small></button>`).join('') || '<p class="note">없어요. 동은 10년 거래 150건 이상만 있어요.</p>'}</div></div>` : ''}

    <div class="card"><h3>가격 지수 <small>${cmp.start}년 = 100</small></h3>
      <div class="ctl"><div class="seg">${['all', '59', '84'].map(z => `<button class="${z === cmp.size ? 'on' : ''}" data-size="${z}">${SIZE[z]}</button>`).join('')}</div>
        <select data-start aria-label="시작 연도">${startOpts}</select></div>
      ${chart(series, ends, cmp.start)}
      ${noBase.length ? `<p class="note warn">${noBase.map(esc).join(', ')}: ${cmp.start}년 표본이 부족해 이 시작 연도로는 못 그려요.</p>` : ''}
      <p class="note">실선 = 실제 거래로 계산 · 점선 = 거래가 적은 해를 앞뒤 값으로 이은 부분</p></div>

    <div class="card"><h3>비교 <small>${SIZE[cmp.size]}</small></h3>${rows}</div>

    <div class="card gapc"><h3>갈아타기 격차</h3>
      <div class="gsel"><label>내 동네${gapSel('mine', cmp.mine)}</label><label>목표${gapSel('target', cmp.target)}</label></div>
      <div class="seg">${['59', '84'].map(z => `<button class="${z === cmp.gsize ? 'on' : ''}" data-gsize="${z}">${z}㎡</button>`).join('')}</div>
      ${g ? `<div class="gnow"><div><span>지금 차이</span><b>${eok(g.gap.at(-1))}</b></div><div><span>배율</span><b>${g.ratio.at(-1).toFixed(2)}배</b></div><div><span>3년 전</span><b>${g.gap.at(-4) != null ? eok(g.gap.at(-4)) : '—'}</b></div></div>
        ${gapChart}
        <div class="ratios">${ends.map((y, i) => (g.ratio[i] == null ? '' : `<span class="${g.A.f[i] || g.B.f[i] ? 'est' : ''}">'${String(y).slice(2)} <b>${g.ratio[i].toFixed(2)}</b></span>`)).join('')}</div>
        <p class="note">세로 = 목표 − 내 동네 (억) · 아래 숫자 = 배율 · 기울어진 글씨 = 추정 연도<br>그 해 가격 = 최근 12개월 대표가 × 그 해 지수 ÷ 최근 지수 (단지 구성 변화 영향을 빼려고)</p>`
    : `<p class="note">이 면적으로는 두 동네 중 한 곳의 거래가 부족해요.</p>`}</div>

    <div class="card"><h3>상승률 순위</h3>
      <div class="ctl wrap">
        <select data-r="type">${[['gu', '서울 구'], ['si', '경기 시'], ['life', '인천 생활권'], ['dong', '동'], ['all', '전체']].map(([v, l]) => `<option value="${v}" ${v === R.type ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select data-r="per">${[1, 3, 5].map(p => `<option value="${p}" ${p === R.per ? 'selected' : ''}>${p}년</option>`).join('')}</select>
        <select data-r="size">${['all', '59', '84'].map(z => `<option value="${z}" ${z === R.size ? 'selected' : ''}>${SIZE[z]}</option>`).join('')}</select>
        <button class="ghost" data-dir>${R.dir < 0 ? '많이 오른 순 ↓' : '적게 오른 순 ↑'}</button></div>
      <div class="rks">${rankHtml}</div>${ranked.length > 10 ? `<button class="ghost more" data-more>${R.more ? '접기' : `더 보기 · 전체 ${ranked.length}곳`}</button>` : ''}
      <p class="note">표본 부족 ${excluded}곳 제외 (기준: 그 해 같은 단지·면적 쌍 ${d.minPairs}곳 이상, 거래 ${d.minTrades}건 이상) · 눌러서 비교에 추가</p></div>

    <p class="source">출처: 국토교통부 아파트매매 실거래가 (해제 거래 제외, 2017.1~${esc(d.asOf)}) · 같은 단지·같은 면적(59㎡=52~67, 84㎡=76~90)의 해마다 중간값 변화율의 거래량 가중 중간값을 이어 붙인 지수 · 위례 = ${esc(d.wirye.rule)} · 동 단위는 10년 거래 ${d.minDong}건 이상만</p>`;

  const $ = s => root.querySelectorAll(s);
  $('[data-rm]').forEach(b => (b.onclick = () => nav.setCmp({ sel: cmp.sel.filter(k => k !== b.dataset.rm) })));
  $('[data-adding]').forEach(b => (b.onclick = () => nav.setCmp({ adding: true, q: '' })));
  $('[data-addk]').forEach(b => (b.onclick = () => { const k = b.dataset.addk; if (cmp.sel.includes(k)) return; nav.setCmp({ sel: [...cmp.sel.filter(x => BY[x]).slice(-3), k].slice(-4), adding: false }); }));
  const qi = root.querySelector('[data-q]');
  if (qi) { qi.oninput = () => nav.setCmp({ q: qi.value }, true); qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); }
  $('[data-size]').forEach(b => (b.onclick = () => nav.setCmp({ size: b.dataset.size })));
  $('[data-start]').forEach(s => (s.onchange = () => nav.setCmp({ start: +s.value })));
  $('[data-gsize]').forEach(b => (b.onclick = () => nav.setCmp({ gsize: b.dataset.gsize })));
  $('[data-g]').forEach(s => (s.onchange = () => nav.setCmp({ [s.dataset.g]: s.value })));
  $('[data-r]').forEach(s => (s.onchange = () => nav.setCmp({ rank: { ...R, [s.dataset.r]: s.dataset.r === 'per' ? +s.value : s.value } })));
  $('[data-more]').forEach(b => (b.onclick = () => nav.setCmp({ rank: { ...R, more: !R.more } })));
  $('[data-dir]').forEach(b => (b.onclick = () => nav.setCmp({ rank: { ...R, dir: -R.dir } })));
}
