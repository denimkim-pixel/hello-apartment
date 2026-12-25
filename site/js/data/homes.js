// 🏢 실제 아파트 데이터 — 국토교통부 아파트매매 실거래가 상세 자료를 단지별로 요약한 파일(real/*.json)
// 파일이 없으면 예시 데이터(sample.js)로 대신해요.
import * as sample from './sample.js';
import { EOK } from '../rules-2026.js';

export const YEARS = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
let MAN = 10000;

async function load(region) {
  try {
    const r = await fetch(new URL(`./real/${region}.json`, import.meta.url));
    return r.ok ? r.json() : null;
  } catch { return null; }
}
const loaded = await Promise.all(['seoul', 'gyeonggi', 'incheon'].map(load));
const real = loaded.every(Boolean);
let HU = MAN;
if (real && loaded[0].unit) { MAN = loaded[0].unit; HU = loaded[0].hunit || MAN; }

export const IS_SAMPLE = !real;
export const AS_OF = real ? loaded[0].asOf : null;

let REGIONS_, COMPLEXES_;
if (!real) {
  REGIONS_ = sample.REGIONS;
  COMPLEXES_ = sample.COMPLEXES.map(c => ({ ...c, hist: { 84: c.hist, 59: c.hist.map(v => Math.round(v * 0.78)) } }));
} else {
  const keys = ['seoul', 'gyeonggi', 'incheon'];
  REGIONS_ = Object.fromEntries(keys.map((r, i) => {
    const d = sample.RAW[r], t = loaded[i].tiles;
    return [r, { label: d.label, cols: d.cols, rows: d.rows, tiles: d.tiles.map(([name, col, row]) => ({
      key: `${r}:${name}`, region: r, name, col, row,
      p84: t[name] && t[name].p84 ? t[name].p84 * MAN : null, p59: t[name] && t[name].p59 ? t[name].p59 * MAN : null, count: t[name] ? t[name].n : 0,
    })) }];
  }));
  const won = v => (v == null ? null : v * MAN);
  COMPLEXES_ = keys.flatMap((r, i) => loaded[i].cx.map(c => ({
    id: c.id, gu: `${r}:${c.g}`, guName: c.g, name: c.n, dong: c.d, year: c.y, t3: c.t3, few: !!c.few, last: c.l || null,
    hh: c.hh || null, park: c.pk || null, far: c.fa || null, bcr: c.bc || null, shared: !!c.sh, sub: c.sm ? { min: c.sm, line: c.sl || '', st: c.st || '' } : null, jeonse: { 59: won(c.j59), 84: won(c.j84) },
    price: { 59: won(c.p59), 84: won(c.p84) },
    hist: { 59: (c.h59 || []).map(v => (v == null ? null : v * HU)), 84: (c.h84 || []).map(v => (v == null ? null : v * HU)) },
  })));
}

export const REGIONS = REGIONS_;
export const COMPLEXES = COMPLEXES_;
export const ALL_TILES = Object.values(REGIONS).flatMap(r => r.tiles);
export const tileByKey = k => ALL_TILES.find(t => t.key === k) || ALL_TILES.find(t => t.name === k);
export const guComplexes = key => COMPLEXES.filter(c => c.gu === key);

/** 첫 거래가 있는 해의 순서. 그 전은 '없던 집'이라 그리지도 비교하지도 않아요 */
export const since = raw => Math.max(0, (raw || []).findIndex(v => v != null));
/** 거래가 적은 집에 붙이는 안내 */
export const fewNote = c => (c.few ? `거래가 적은 집이에요(최근 3년 ${c.t3}건, 마지막 ${+c.last.slice(0, 4)}년 ${+c.last.slice(5)}월). 시세가 실제와 다를 수 있어요.` : '');
// 빈 해(거래 없음)는 앞뒤 값으로 채워 선을 그려요
export function filled(hist) {
  const h = [...(hist || [])];
  if (!h.some(v => v != null)) return null;
  for (let i = 0; i < h.length; i++) if (h[i] == null) {
    let a = i - 1; while (a >= 0 && h[a] == null) a--;
    let b = i + 1; while (b < h.length && h[b] == null) b++;
    h[i] = a < 0 ? h[b] : b >= h.length ? h[a] : h[a] + (h[b] - h[a]) * (i - a) / (b - a);
  }
  return h;
}
export const _EOK = EOK;
