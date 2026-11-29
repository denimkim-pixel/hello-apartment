// 헬로! 내집마련 — 상태·화면 전환·저장
import { FLOWS } from './screens/steps.js';
import { renderStart } from './screens/start.js';
import { renderForm } from './screens/form.js';
import { renderResult } from './screens/result.js';
import { renderCompare, DEFAULT_CANDS } from './screens/compare.js';
import { renderMap, renderGu, renderComplex } from './screens/explore.js';
import { COMPLEXES } from './data/sample.js';
import { tradeUp, affordable, tradeUpMax, gapFor } from './calc/plan.js';
import { EOK } from './rules-2026.js';

const KEY = 'hello-apartment:v1';
const root = document.getElementById('app');

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ values: state.saved, cands: state.cands, budget: state.budget, size: state.size, mode: state.mode }));
  } catch { /* 저장 불가 환경 */ }
};

const stored = load();
const state = {
  screen: 'start',          // start | form | result | compare | map | gu | complex
  mode: stored.mode || null, // afford | tradeup
  step: 0,
  saved: stored.values || {},
  cands: stored.cands || {},
  budget: stored.budget || null,
  budgetFrom: stored.budget ? 'manual' : null,
  size: stored.size || 84,
  gu: null, complexId: null,
  filters: {},
};

const calcMode = () => state.mode || 'afford';
const values = (m = calcMode()) => ({ ...FLOWS[m].defaults, ...(state.saved[m] || {}) });
const cands = () => state.cands[calcMode()] || DEFAULT_CANDS.map(c => ({ ...c }));
const compute = () => (state.mode === 'afford' ? affordable(values()) : tradeUp(values()));
const setCands = list => { state.cands[calcMode()] = list; save(); render(); };

function budgetFromCalc() {
  const m = calcMode();
  return m === 'afford' ? affordable(values(m)).maxPrice : tradeUpMax(values(m));
}

const SOURCE = {
  calc: () => (calcMode() === 'tradeup' ? '갈아타기 계산 결과로 정했어요. 슬라이더로 바꿔 보세요.' : '첫 집 계산 결과로 정했어요. 슬라이더로 바꿔 보세요.'),
  manual: () => '직접 정한 예산이에요. 계산기로 정확히 구할 수 있어요.',
};

const nav = {
  get budgetSource() { return SOURCE[state.budgetFrom || 'calc'](); },
  home() { state.screen = 'start'; render(); },
  start(mode) { state.mode = mode; state.step = 0; state.screen = 'form'; save(); render(); },
  set(k, v) { state.saved[state.mode] = { ...(state.saved[state.mode] || {}), [k]: v }; save(); },
  back() { if (state.step === 0) nav.home(); else { state.step--; render(); } },
  next() {
    if (state.step < FLOWS[state.mode].steps.length - 1) { state.step++; render(); }
    else { state.screen = 'result'; render(); }
  },
  edit() { if (!state.mode) state.mode = 'afford'; state.step = 0; state.screen = 'form'; render(); },
  result() { if (!state.mode) return nav.edit(); state.screen = 'result'; render(); },
  compare() { state.screen = 'compare'; render(); },
  setCand(i, f, v) { const l = cands(); l[i] = { ...l[i], [f]: v }; setCands(l); },
  addCand() { const l = cands(); const last = l[l.length - 1]; l.push({ name: `후보 ${String.fromCharCode(65 + l.length)}`, price: last ? last.price : 10 * EOK, area: 84 }); setCands(l); },
  delCand(i) { const l = cands(); l.splice(i, 1); setCands(l); },
  addCandFrom(c, size, price) {
    let l = cands().filter(x => x.name !== c.name);
    l.push({ name: c.name.replace(' 예시', ' '), price, area: size });
    if (l.length > 4) l = l.slice(-4);
    state.cands[calcMode()] = l; save(); nav.compare();
  },

  // 탐색
  openMap(fromCalc) {
    if (fromCalc || !state.budget) { state.budget = budgetFromCalc(); state.budgetFrom = 'calc'; }
    state.screen = 'map'; save(); render();
  },
  openGu(gu) { state.gu = gu; state.screen = 'gu'; render(); },
  openComplex(id) { state.complexId = id; state.screen = 'complex'; render(); },
  setBudget(b) { state.budget = b; state.budgetFrom = 'manual'; save(); render(); },
  setSize(s) { state.size = s; save(); render(); },
  toggleFilter(k) { state.filters[k] = !state.filters[k]; render(); },
};

function render() {
  const s = { mode: state.mode, step: state.step, values: state.mode ? values() : null };
  const ex = { budget: state.budget, size: state.size, gu: state.gu, filters: state.filters };
  switch (state.screen) {
    case 'start': renderStart(root, nav); break;
    case 'form': renderForm(root, s, nav); break;
    case 'result': renderResult(root, s, compute(), nav); break;
    case 'compare': renderCompare(root, { ...s, mode: calcMode(), values: values(), cands: cands() }, nav); break;
    case 'map': renderMap(root, ex, nav); break;
    case 'gu': renderGu(root, ex, nav); break;
    case 'complex': {
      const c = COMPLEXES.find(x => x.id === state.complexId);
      const price = c.price[state.size];
      renderComplex(root, { ...ex, complex: c, gap: gapFor(calcMode(), values(), price, state.size) }, nav);
      break;
    }
  }
  window.scrollTo(0, 0);
}

document.getElementById('home-btn').onclick = () => nav.home();
document.getElementById('map-btn').onclick = () => nav.openMap(false);
render();
