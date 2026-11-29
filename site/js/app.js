// 헬로! 아파트 — 상태·화면 전환·저장
import { FLOWS } from './screens/steps.js';
import { renderStart } from './screens/start.js';
import { renderForm } from './screens/form.js';
import { renderResult } from './screens/result.js';
import { renderCompare, DEFAULT_CANDS } from './screens/compare.js';
import { tradeUp, affordable } from './calc/plan.js';

const KEY = 'hello-apartment:v1';
const root = document.getElementById('app');

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ values: state.saved, cands: state.cands })); } catch { /* 저장 불가 환경 */ } };

const stored = load();
const state = {
  screen: 'start',          // start | form | result | compare
  mode: null,               // afford | tradeup
  step: 0,
  saved: stored.values || {},
  cands: stored.cands || {},  // 모드별 후보 목록
};

const values = () => ({ ...FLOWS[state.mode].defaults, ...(state.saved[state.mode] || {}) });
const cands = () => state.cands[state.mode] || DEFAULT_CANDS.map(c => ({ ...c }));
const compute = () => (state.mode === 'afford' ? affordable(values()) : tradeUp(values()));
const setCands = list => { state.cands[state.mode] = list; save(); render(); };

const nav = {
  home() { state.screen = 'start'; render(); },
  start(mode) { state.mode = mode; state.step = 0; state.screen = 'form'; render(); },
  set(k, v) { state.saved[state.mode] = { ...(state.saved[state.mode] || {}), [k]: v }; save(); },
  back() { if (state.step === 0) nav.home(); else { state.step--; render(); } },
  next() {
    if (state.step < FLOWS[state.mode].steps.length - 1) { state.step++; render(); }
    else { state.screen = 'result'; render(); }
  },
  edit() { state.step = 0; state.screen = 'form'; render(); },
  result() { state.screen = 'result'; render(); },
  compare() { state.screen = 'compare'; render(); },
  setCand(i, f, v) { const l = cands(); l[i] = { ...l[i], [f]: v }; setCands(l); },
  addCand() { const l = cands(); const last = l[l.length - 1]; l.push({ name: `후보 ${String.fromCharCode(65 + l.length)}`, price: last ? last.price : 10e8, area: 84 }); setCands(l); },
  delCand(i) { const l = cands(); l.splice(i, 1); setCands(l); },
};

function render() {
  const s = { mode: state.mode, step: state.step, values: state.mode ? values() : null };
  if (state.screen === 'start') renderStart(root, nav);
  else if (state.screen === 'form') renderForm(root, s, nav);
  else if (state.screen === 'result') renderResult(root, s, compute(), nav);
  else renderCompare(root, { ...s, cands: cands() }, nav);
  window.scrollTo(0, 0);
}

document.getElementById('home-btn').onclick = () => nav.home();
render();
