// 헬로! 아파트 — 상태·화면 전환·저장
import { FLOWS } from './screens/steps.js';
import { renderStart } from './screens/start.js';
import { renderForm } from './screens/form.js';
import { renderResult } from './screens/result.js';
import { renderCard } from './screens/broadcast.js';
import { tradeUp, affordable } from './calc/plan.js';

const KEY = 'hello-apartment:v1';
const root = document.getElementById('app');

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ values: state.saved, hidden: state.hidden })); } catch { /* 저장 불가 환경 */ } };

const stored = load();
const state = {
  screen: 'start',          // start | form | result | card
  mode: null,               // afford | tradeup
  step: 0,
  saved: stored.values || {}, // 모드별 입력값
  hidden: stored.hidden ?? true,
};

const values = () => ({ ...FLOWS[state.mode].defaults, ...(state.saved[state.mode] || {}) });
const compute = () => (state.mode === 'afford' ? affordable(values()) : tradeUp(values()));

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
  card() { state.screen = 'card'; render(); },
  setHidden(h) { state.hidden = h; save(); render(); },
};

function render() {
  const s = { mode: state.mode, step: state.step, values: state.mode ? values() : null, hidden: state.hidden };
  if (state.screen === 'start') renderStart(root, nav);
  else if (state.screen === 'form') renderForm(root, s, nav);
  else if (state.screen === 'result') renderResult(root, s, compute(), nav);
  else renderCard(root, s, compute(), nav);
  window.scrollTo(0, 0);
}

document.getElementById('home-btn').onclick = () => nav.home();
render();
