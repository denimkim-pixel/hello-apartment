// 헬로! 내집마련 — 상태·화면 전환·저장
import { FLOWS } from './screens/steps.js';
import { renderStart } from './screens/start.js';
import { renderForm } from './screens/form.js';
import { renderResult } from './screens/result.js';
import { renderCart, CART_MAX } from './screens/cart.js';
import { renderRoom } from './screens/room.js';
import { renderSave, BUDGET_DEFAULT } from './screens/save.js';
import { renderMap, renderGu, renderComplex } from './screens/explore.js';
import { COMPLEXES } from './data/sample.js';
import { tradeUp, affordable, tradeUpMax, gapFor } from './calc/plan.js';
import { EOK } from './rules-2026.js';

const KEY = 'hello-apartment:v1';
const root = document.getElementById('app');

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ values: state.saved, cart: state.cart, rooms: state.rooms, plan: state.plan, budget: state.budget, size: state.size, mode: state.mode }));
  } catch { /* 저장 불가 환경 */ }
};

const stored = load();
const state = {
  screen: 'start',          // start | form | result | compare | map | gu | complex
  mode: stored.mode || null, // afford | tradeup
  step: 0,
  saved: stored.values || {},
  cart: stored.cart || [],
  cartSel: null, cartTab: 'list',
  rooms: stored.rooms || {}, roomId: null, roomSel: null,
  plan: { ...BUDGET_DEFAULT, ...(stored.plan || {}) },
  budget: stored.budget || null,
  budgetFrom: stored.budget ? 'manual' : null,
  size: stored.size || 84,
  gu: null, complexId: null,
  filters: {},
};

const calcMode = () => state.mode || 'afford';
const values = (m = calcMode()) => ({ ...FLOWS[m].defaults, ...(state.saved[m] || {}) });
const compute = () => (state.mode === 'afford' ? affordable(values()) : tradeUp(values()));
const cartId = (cid, size) => `${cid}:${size}`;
const inCart = (cid, size) => state.cart.some(x => x.id === cartId(cid, size));
function updateBadge() { const n = document.getElementById('cart-n'); n.textContent = state.cart.length || ''; n.hidden = !state.cart.length; }

function budgetFromCalc() {
  const m = calcMode();
  return m === 'afford' ? affordable(values(m)).maxPrice : tradeUpMax(values(m));
}

const SOURCE = {
  calc: () => (calcMode() === 'tradeup' ? '갈아타기 계산 결과로 정했어요. 슬라이더로 바꿔 보세요.' : '첫 집 계산 결과로 정했어요. 슬라이더로 바꿔 보세요.'),
  manual: () => '직접 정한 예산이에요. 계산기로 정확히 구할 수 있어요.',
};

let tapAt = 0;
document.addEventListener('pointerdown', () => { tapAt = Date.now(); }, true);
let fidN = Date.now();

const nav = {
  lastTap: () => Date.now() - tapAt < 1000,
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
  compare() { nav.openCart(); },
  openCart() { state.screen = 'cart'; render(); },
  toggleCart(cid, goCart) {
    const id = cartId(cid, state.size);
    if (inCart(cid, state.size)) state.cart = state.cart.filter(x => x.id !== id);
    else {
      const c = COMPLEXES.find(x => x.id === cid);
      if (state.cart.length >= CART_MAX) state.cart.shift();
      state.cart.push({ id, cid, name: c.name, price: c.price[state.size], area: state.size, walk: c.walk, households: c.households, year: c.year,
        cmp: state.cart.filter(x => x.cmp).length < 4 });
      state.cartSel = id;
    }
    save();
    if (goCart) nav.openCart(); else render(false);
  },
  removeCart(id) { state.cart = state.cart.filter(x => x.id !== id); save(); render(false); },
  pickCart(id) { state.cartSel = id; render(false); },
  toggleCmp(id) {
    const it = state.cart.find(x => x.id === id);
    if (!it.cmp && state.cart.filter(x => x.cmp).length >= 4) { render(false); return; }
    it.cmp = !it.cmp; save(); render(false);
  },
  cartTab(t) { state.cartTab = t; render(false); },

  // 모으기
  openSave() { state.screen = 'save'; render(); },
  setPlan(patch) { state.plan = { ...state.plan, ...patch }; save(); render(false); },

  // 집 꾸미기
  openRoom(id) { state.roomId = id; state.roomSel = null; state.screen = 'room'; render(); },
  roomItems() { return state.rooms[state.roomId] || []; },
  setRoom(list) { state.rooms[state.roomId] = list; save(); render(false); },
  roomAdd(it) { const fid = String(fidN++); state.roomSel = fid; nav.setRoom([...nav.roomItems(), { ...it, fid }]); },
  roomSelect(fid) { state.roomSel = fid; render(false); },
  roomMove(fid, x, y) { nav.roomUpdate(fid, { x, y }); },
  roomUpdate(fid, patch) { nav.setRoom(nav.roomItems().map(x => (x.fid === fid ? { ...x, ...patch } : x))); },
  roomDelete(fid) { state.roomSel = null; nav.setRoom(nav.roomItems().filter(x => x.fid !== fid)); },
  roomApply(total) {
    const m = calcMode();
    state.saved[m] = { ...(state.saved[m] || {}), interior: total };
    save(); state.screen = 'cart'; state.cartSel = state.roomId; render();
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

function render(top = true) {
  const y = window.scrollY;
  const s = { mode: state.mode, step: state.step, values: state.mode ? values() : null };
  const ex = { budget: state.budget, size: state.size, gu: state.gu, filters: state.filters, inCart };
  switch (state.screen) {
    case 'start': renderStart(root, nav); break;
    case 'form': renderForm(root, s, nav); break;
    case 'result': renderResult(root, s, compute(), nav); break;
    case 'cart': renderCart(root, { mode: calcMode(), values: values(), cart: state.cart, sel: state.cartSel, tab: state.cartTab }, nav); break;
    case 'room': {
      const item = state.cart.find(x => x.id === state.roomId);
      if (!item) { state.screen = 'cart'; return render(); }
      renderRoom(root, { item, items: nav.roomItems(), selId: state.roomSel, size: item.area }, nav);
      break;
    }
    case 'save': {
      const item = state.cart.find(x => x.id === state.cartSel) || state.cart[0] || null;
      renderSave(root, { mode: calcMode(), values: values(), item, b: state.plan }, nav);
      break;
    }
    case 'map': renderMap(root, ex, nav); break;
    case 'gu': renderGu(root, ex, nav); break;
    case 'complex': {
      const c = COMPLEXES.find(x => x.id === state.complexId);
      const price = c.price[state.size];
      renderComplex(root, { ...ex, complex: c, gap: gapFor(calcMode(), values(), price, state.size) }, nav);
      break;
    }
  }
  updateBadge();
  window.scrollTo(0, top ? 0 : y);
}

document.getElementById('home-btn').onclick = () => nav.home();
document.getElementById('map-btn').onclick = () => nav.openMap(false);
document.getElementById('cart-btn').onclick = () => nav.openCart();
render();
