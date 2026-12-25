// 헬로! 내집마련 — 상태·화면 전환·저장
import { FLOWS } from './screens/steps.js';
import { renderForm } from './screens/form.js';
import { renderResult } from './screens/result.js';
import { renderCart, CART_MAX } from './screens/cart.js';
import { renderRoom } from './screens/room.js';
import { renderChecklist } from './screens/checklist.js';
import { renderBank } from './screens/bank.js';
import { BUY, MOVE } from './data/procedures.js';
import { renderSave, BUDGET_DEFAULT } from './screens/save.js';
import { renderOnboard, renderPrologue, renderRewind, renderChapter, PROFILE_DEFAULT } from './screens/onboard.js';
import { renderJourney, projection, STAGES } from './screens/journey.js';
import { pickRungs, simulateLadder } from './calc/ladder.js';
import { renderMap, renderGu, renderComplex } from './screens/explore.js';
import { renderMe, applyLabels, findWatch } from './screens/me.js';
import { renderMy } from './screens/my.js';
import { renderTools, toolDefaults } from './screens/tools.js';
import { renderCycle } from './screens/cycle.js';
import { CMP_DEFAULT } from './screens/compare.js';
import { renderReport, reportActions, REP_DEFAULT } from './screens/report.js';
import { runTutorial, afterSplash, appReady } from './tutorial.js';
import { clearFiles } from './photos.js';
import { renderReady, readyCount, READY_DEFAULT } from './screens/ready.js';
import { renderRoad, ROAD_DEFAULT } from './screens/road.js';
import { SCENARIOS, applyScnText, scenarioBuy, scenarioMax } from './calc/me.js';
const { ME } = await import('./data/me.js').catch(() => import('./data/me.sample.js'));
applyScnText(ME.scn); applyLabels(ME.labels);
import { COMPLEXES } from './data/homes.js';
import { tradeUp, affordable, tradeUpMax, gapFor } from './calc/plan.js';
import { EOK, MAN } from './rules-2026.js';

const KEY = 'hello-apartment:v1';
const root = document.getElementById('app');

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ region: state.region, values: state.saved, cart: state.cart, rooms: state.rooms, plan: state.plan, profile: state.profile, seen: state.seen, dates: state.dates, checks: state.checks, budget: state.budget, budgetFrom: state.budgetFrom, size: state.size, mode: state.mode, me: state.me, meVer: ME_VER, tools: state.tools, cands: state.cands, scn: state.scn, road: state.road, ready: state.ready, reports: state.reports, tuto: state.tuto, cycleTab: state.cycleTab, cmp: { ...state.cmp, adding: false, q: '' } }));
  } catch { /* 저장 불가 환경 */ }
};

const TUTO = [
  { pose: 'hello', title: '안녕하세요, 내집이예요!', text: '갈아타기 준비, 옆에서 같이 할게요! 어디에 뭐가 있는지만 짧게 알려 드릴게요.' },
  { pose: 'happy', tab: 'home', title: '홈에서 로드맵과 준비 점검', text: '목표 집값까지 모자란 돈, 지켜볼 동네를 봐요. 준비 점검을 채울수록 제 집도 자랄 거예요.' },
  { pose: 'look', tab: 'map', title: '내집맵에서 단지 찾기', text: '예산 안 단지를 찾아 담고, 단지 화면에서 바로 임장 보고서를 써요.' },
  { pose: 'note', tab: 'home', title: '임장 보고서', text: '시세는 자동으로 채워져요. 현장에서는 사진을 넣고 느낀 점만 누르세요.' },
  { pose: 'hello', tab: 'my', title: '내 숫자는 MY에서', text: '숫자가 바뀌면 MY에서 고쳐 주세요. 이 사용법도 거기서 다시 볼 수 있어요.', go: '시작하기' },
];
const ME_VER = 3; // 개인 기본값이 바뀌면 올려서 예전 저장값을 버려요
const stored = load();
let canSave = true; try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); } catch { canSave = false; }
const state = {
  screen: 'me', // 앱을 열면 내 갈아타기 판 (7단계 여정은 일반용으로 숨김)
  me: { ...ME.v, ...(stored.meVer === ME_VER ? stored.me || {} : {}) }, scn: stored.scn || 'solo', game: false,
  tools: null, toolPanel: 'plan', cands: stored.cands || [],
  tuto: !!stored.tuto, reports: stored.reports || [], rep: { ...REP_DEFAULT },
  ready: { ...READY_DEFAULT, ...(stored.ready || {}) },
  road: { ...ROAD_DEFAULT, ...(stored.road || {}) },
  cycleTab: stored.cycleTab || 'all', cmp: { ...CMP_DEFAULT, ...ME.cmp, ...(stored.cmp || {}), rank: { ...CMP_DEFAULT.rank, ...((stored.cmp || {}).rank || {}) } },
  profile: stored.profile || null,
  draft: { ...PROFILE_DEFAULT }, obStep: 0,
  seen: stored.seen || {},     // 퀘스트용 방문 기록
  dates: stored.dates || (() => { const d = n => { const t = new Date(); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10); }; return { permit: d(30), close: d(90) }; })(),
  checks: stored.checks || {},
  mode: stored.mode || null, // afford | tradeup
  step: 0,
  saved: stored.values || {},
  cart: stored.cart || [],
  cartSel: null, cartTab: 'list',
  rooms: stored.rooms || {}, roomId: null, roomSel: null,
  plan: { ...BUDGET_DEFAULT, ...(stored.plan || {}) },
  budget: stored.budget || null,
  budgetFrom: stored.budgetFrom || null,
  size: stored.size || 84,
  region: stored.region || 'seoul',
  gu: null, complexId: null,
  filters: {},
};
state.tools = stored.meVer === ME_VER && stored.tools ? stored.tools : toolDefaults(state.me);

const calcMode = () => state.mode || (!state.game && ME.tradeup ? 'tradeup' : 'afford');
const values = (m = calcMode()) => ({ ...FLOWS[m].defaults, ...(m === 'tradeup' && !state.game && ME.tradeup ? ME.tradeup(state.me) : {}), ...(state.saved[m] || {}) });
const compute = () => (state.mode === 'afford' ? affordable(values()) : tradeUp(values()));
const cartId = (cid, size) => `${cid}:${size}`;
const inCart = (cid, size) => state.cart.some(x => x.id === cartId(cid, size));
function updateBadge() { const n = document.getElementById('cart-n'); if (n) { n.textContent = state.cart.length || ''; n.hidden = !state.cart.length; } }

function budgetFromCalc() {
  const m = calcMode();
  return m === 'afford' ? affordable(values(m)).maxPrice : tradeUpMax(values(m));
}

const SOURCE = {
  calc: () => (calcMode() === 'tradeup' ? '갈아타기 계산 결과로 정했어요. 슬라이더로 바꿔 보세요.' : '첫 집 계산 결과로 정했어요. 슬라이더로 바꿔 보세요.'),
  manual: () => '직접 정한 예산이에요. 계산기로 정확히 구할 수 있어요.',
  scn: () => { const sc = SCENARIOS.find(x => x.id === state.scn); return `'${sc ? sc.title : ''}' 시나리오 기준이에요. 내 판에서 숫자를 바꿀 수 있어요.`; },
};

let tapAt = 0;
document.addEventListener('pointerdown', () => { tapAt = Date.now(); }, true);
let fidN = Date.now();

// 퀘스트 체크
function flags() {
  const f = { ...state.seen };
  const mine = state.cart.filter(x => !['first', 'end'].includes(x.id)).length;
  f.cart1 = mine >= 1;
  f.cart2 = mine >= 2;
  f.deco = Object.values(state.rooms).some(l => l.length > 0);
  f.belt = Object.values(state.plan.on || {}).some(Boolean);
  f.gu3 = (state.seen.gus || []).length >= 3;
  const half = list => { const l = list.filter(x => !x.tradeup || (state.profile && state.profile.mode === 'tradeup')); return l.filter(x => state.checks[x.id]).length >= Math.ceil(l.length / 2); };
  f.buyHalf = half(BUY);
  f.decoNew = (state.rooms[targetId()] || []).length >= 3;
  f.moveHalf = half(MOVE);
  return f;
}
const mark = k => { if (!state.seen[k]) { state.seen[k] = true; save(); } };
function ladder() {
  const p = state.profile || state.draft;
  const A = affordable({ ...FLOWS.afford.defaults, cash: p.wallet, income: p.income, firstHome: p.mode === 'afford' }).maxPrice;
  const rungs = p.rungs || pickRungs(p.dream.price, A);   // 게임 시작 때 정한 사다리는 고정
  const sim = simulateLadder({ wallet: p.wallet, monthlySave: p.monthlySave, income: p.income, rungs, area: p.dream.area, years: 30, ratePct: 4.5,
    growthPct: state.plan.growthPct ?? 2, raisePct: state.plan.raisePct ?? 3, returnPct: state.plan.returnPct ?? 3, firstHome: p.mode === 'afford' });
  return { rungs, hits: sim.hits };
}
const proj = (price) => projection(state.profile || state.draft, FLOWS.afford.defaults, price);

// 지금 챕터가 향하는 집(장바구니 아이템 id)
function targetId() {
  const p = state.profile; if (!p || !p.rungs) return 'end';
  const ch = Math.min(p.chapter || 0, p.rungs.length - 1);
  return p.rungs.length > 1 && ch === 0 ? 'first' : 'end';
}

function startGame() {
  const p = state.profile;
  const m = p.mode;
  state.mode = m;
  state.saved[m] = { ...(state.saved[m] || {}), income: p.income,
    ...(m === 'afford' ? { cash: p.wallet, firstHome: true, targetPrice: p.dream.price, area: p.dream.area } : {}) };
  const lad = ladder();
  p.rungs = lad.rungs; p.chapter = 0;
  state.cart = state.cart.filter(x => !['dream', 'first', 'end'].includes(x.id));
  const endItem = { id: 'end', name: '엔딩 집', price: lad.rungs[lad.rungs.length - 1], area: p.dream.area, cmp: true };
  if (lad.rungs.length > 1) state.cart.unshift({ id: 'first', name: '첫 집 목표', price: lad.rungs[0], area: p.dream.area, cmp: true }, endItem);
  else state.cart.unshift(endItem);
  state.cartSel = state.cart[0].id;
  const spend = Object.values(state.plan.spend).reduce((a, b) => a + b, 0) * MAN;
  state.plan = { ...state.plan, income: p.monthlySave + spend };
  state.budget = affordable({ ...FLOWS.afford.defaults, cash: p.wallet, income: p.income, firstHome: m === 'afford' }).maxPrice;
  state.budgetFrom = 'calc';
  save();
}

let resetArmed = false, noteArmed = null;
// 지도 예산 계산식: 이 가격의 집을 살 때 내 돈·대출·부대비용
const LOCK_TXT = { ltv: '집값 비율(LTV)', cap: '가격대별 상한', dsr: '소득(DSR)', wanted: '희망액', none: '추가 구입 대출 불가' };
function budgetParts(price, size) {
  const sc = state.budgetFrom === 'scn' && SCENARIOS.find(x => x.id === state.scn);
  if (sc && sc.region) { const b = scenarioBuy(sc, state.me, price, size); return { ...b, lock: LOCK_TXT[b.lock] || b.lock }; }
  const m = calcMode(), v = values(m);
  if (m === 'tradeup') {
    const r = tradeUp({ ...v, buyPrice: price, area: size });
    return { cash: r.have, loan: r.loan.amount, costs: r.buy.total - price, gap: r.gap, lock: LOCK_TXT[r.loan.binding] };
  }
  const t = affordable({ ...v, targetPrice: price, area: size }).target;
  return { cash: v.cash + (v.extraCash || 0), loan: t.loan.amount, costs: t.buy.total - price, gap: t.gap, lock: LOCK_TXT[t.loan.binding] };
}

const nav = {
  budgetParts,
  // 게임 시작·여정
  setProfile(patch, silent) { state.draft = { ...state.draft, ...patch }; if (!silent) render(false); },
  onboardStep(i) { state.obStep = Math.max(0, i); render(); },
  prologue() { if (!state.profile) state.profile = { ...state.draft }; save(); state.screen = 'prologue'; render(); },
  rewind() { state.screen = 'rewind'; render(); },
  startGame() { startGame(); state.screen = 'journey'; render(); },
  journey() { state.game = true; state.screen = state.profile ? 'journey' : 'onboard'; render(); },
  openBank() {
    const p = state.profile, lad = ladder(), ch = Math.min(p.chapter || 0, lad.rungs.length - 1);
    state.bank = { step: 0, ctx: { price: lad.rungs[ch], area: p.dream.area, mode: p.mode, income: p.income, who: p.who, ratePct: 4.5, years: 30, first: p.mode === 'afford' } };
    state.screen = 'bank'; render();
  },
  bankNext(patch) { state.bank.ctx = { ...state.bank.ctx, ...patch }; state.bank.step++; render(); },
  markBank() { mark('bank'); },
  nextChapter() { state.screen = 'chapter'; render(); },
  startChapter(wallet, monthlySave) {
    const p = state.profile;
    Object.assign(p, { chapter: (p.chapter || 0) + 1, wallet, monthlySave, mode: 'tradeup' });
    const d = n => { const t = new Date(); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10); };
    Object.assign(state, { seen: {}, checks: {}, dates: { permit: d(30), close: d(90) }, openStage: null, mode: 'tradeup', budget: null });
    state.plan = { ...state.plan, on: {} };
    prevFlags = null;
    save(); state.screen = 'journey'; render();
  },
  openStage(i) { state.openStage = state.openStage === i ? null : i; render(false); },
  go(t) {
    if (t === 'map') nav.openMap(false);
    else if (t === 'cart') nav.openCart();
    else if (t === 'save') nav.openSave();
    else if (t === 'calc') nav.start(state.profile.mode);
    else if (t === 'buy' || t === 'move') { state.screen = t; render(); }
    else if (t === 'bank') nav.openBank();
    else if (t === 'room') { const id = targetId(); if (state.cart.some(x => x.id === id)) nav.openRoom(id); else nav.openCart(); }
  },
  resetProfile() {
    if (!resetArmed) { resetArmed = true; document.querySelector('[data-act="reset"]').textContent = '한 번 더 누르면 초기화'; return; }
    resetArmed = false;
    // 완전 초기화: 퀘스트·장바구니·체크리스트·꾸미기·가계부·계산 입력까지 모두
    const d = n => { const t = new Date(); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10); };
    Object.assign(state, {
      profile: null, draft: { ...PROFILE_DEFAULT }, obStep: 0, screen: 'onboard', mode: null, step: 0,
      saved: {}, cart: [], cartSel: null, cartTab: 'list', rooms: {}, roomId: null, roomSel: null,
      plan: { ...BUDGET_DEFAULT, on: {} }, seen: {}, checks: {}, dates: { permit: d(30), close: d(90) },
      budget: null, budgetFrom: null, gu: null, complexId: null, filters: {}, openStage: null, region: 'seoul',
    });
    prevFlags = null; clearTimeout(toastT); document.getElementById('toast').hidden = true;
    try { localStorage.removeItem(KEY); } catch { /* 저장 불가 환경 */ }
    save(); render();
  },
  lastTap: () => Date.now() - tapAt < 1000,
  get cartN() { return state.cart.filter(x => !['first', 'end', 'dream'].includes(x.id)).length; },
  get budgetSource() { return SOURCE[state.budgetFrom || 'calc'](); },
  home() { state.screen = 'me'; render(); },
  tab(t) {
    if (t === 'home') state.screen = 'me';
    else if (t === 'map') { if (!state.budget) { state.budgetFrom = 'scn'; nav.syncScn(); } state.screen = 'map'; }
    else if (t === 'market') state.screen = 'cycle';
    else state.screen = 'my';
    render();
  },
  setScn(id) { state.scn = id; if (state.budgetFrom === 'scn') nav.syncScn(); save(); render(false); },
  tutorial() { runTutorial(TUTO, () => { state.tuto = true; save(); }); },
  openReady() { state.screen = 'ready'; render(); },
  setReady(p) { state.ready = { ...state.ready, ...p }; save(); render(false); },
  delNote(id) { if (noteArmed !== id) { noteArmed = id; nav.toast('한 번 더 누르면 노트를 지워요'); return; } noteArmed = null; nav.setReady({ notes: state.ready.notes.filter(x => x.id !== id) }); },
  openRoad() { state.screen = 'road'; render(); },
  setRoad(p) { state.road = { ...state.road, ...p }; save(); render(false); },
  roadMap(b, size) { state.budget = b; state.budgetFrom = 'manual'; state.size = size; state.screen = 'map'; save(); render(); },
  openTools(panel) { state.toolPanel = panel || state.toolPanel; state.screen = 'tools'; render(); },
  setToolPanel(p) { state.toolPanel = p; render(false); },
  setTool(g, k, v) { state.tools = { ...state.tools, [g]: { ...state.tools[g], [k]: v } }; save(); render(false); },
  resetTools(g) { state.tools = { ...state.tools, [g]: toolDefaults(state.me)[g] }; save(); render(false); nav.toast('내 숫자로 다시 채웠어요'); },
  resetMe() { state.me = { ...ME.v }; state.tools = toolDefaults(state.me); if (state.budgetFrom === 'scn') nav.syncScn(); save(); render(false); nav.toast('처음 값으로 되돌렸어요'); },
  addCand(c) { if (state.cands.length >= 50) return nav.toast('관심 단지는 50개까지예요'); state.cands = [...state.cands, { ...c, id: Date.now().toString(36) }]; save(); render(false); nav.toast('관심 단지에 추가했어요'); },
  delCand(id) { state.cands = state.cands.filter(c => c.id !== id); save(); render(false); },
  toast(msg) { const t = document.getElementById('h-toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(hToastT); hToastT = setTimeout(() => t.classList.remove('show'), 2200); },
  exportData() {
    const data = { app: 'hello-naejip', version: 2, savedAt: new Date().toISOString(), me: state.me, tools: state.tools, cands: state.cands, cart: state.cart, scn: state.scn, cmp: state.cmp, road: state.road, ready: state.ready, reports: state.reports };
    const text = JSON.stringify(data, null, 2);
    try {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = 'hello-naejip-backup.json';
      document.body.append(a); a.click(); a.remove(); nav.toast('백업 파일을 만들었어요');
    } catch { navigator.clipboard && navigator.clipboard.writeText(text).then(() => nav.toast('백업 내용을 복사했어요')); }
  },
  importData(text) {
    try {
      const d = JSON.parse(text); if (d.app !== 'hello-naejip' || !d.me) throw 0;
      Object.assign(state, { me: { ...ME.v, ...d.me }, tools: d.tools || toolDefaults({ ...ME.v, ...d.me }), cands: Array.isArray(d.cands) ? d.cands.slice(0, 50) : [], cart: Array.isArray(d.cart) ? d.cart : state.cart, scn: d.scn || state.scn, road: { ...state.road, ...(d.road || {}) }, ready: { ...state.ready, ...(d.ready || {}) }, reports: Array.isArray(d.reports) ? d.reports : state.reports, cmp: { ...state.cmp, ...(d.cmp || {}) } });
      save(); render(false); nav.toast('백업을 불러왔어요');
    } catch { nav.toast('이 앱의 백업 파일이 아니에요'); }
  },
  resetAll() {
    if (!resetArmed) { resetArmed = true; nav.toast('한 번 더 누르면 모두 지워요'); setTimeout(() => (resetArmed = false), 3000); return; }
    resetArmed = false;
    try { localStorage.removeItem(KEY); } catch { /* 저장 불가 */ } clearFiles().catch(() => {});
    Object.assign(state, { me: { ...ME.v }, cands: [], cart: [], scn: 'solo', reports: [], ready: { ...READY_DEFAULT }, road: { ...ROAD_DEFAULT }, cmp: { ...CMP_DEFAULT, ...ME.cmp }, budget: null, budgetFrom: 'scn' });
    state.tools = toolDefaults(state.me); nav.syncScn(); save(); render(); nav.toast('모두 지웠어요');
  },
  setMe(k, val) { state.me = { ...state.me, [k]: val }; if (state.budgetFrom === 'scn') nav.syncScn(); save(); render(false); },
  syncScn() { const sc = SCENARIOS.find(x => x.id === state.scn); if (sc && sc.region) { state.budget = scenarioMax(sc, state.me); state.size = sc.size; } },
  useScenario(id) {
    const sc = SCENARIOS.find(x => x.id === id); state.scn = id; state.budgetFrom = 'scn';
    nav.syncScn(); state.region = sc.region; state.screen = 'map'; save(); render();
  },
  openCycle(tab) { if (tab) state.cycleTab = tab; state.screen = 'cycle'; render(); },
  setCycleReg(r) { state.cycleReg = r; render(false); },
  setCycleTab(t) { state.cycleTab = t; save(); render(); },
  setCmp(patch) { state.cmp = { ...state.cmp, ...patch }; save(); render(false); },
  openWatch(id, size) { state.size = size; nav.openComplex(id); },
  start(mode) { state.mode = mode; state.step = 0; state.screen = 'form'; save(); render(); },
  set(k, v) { state.saved[state.mode] = { ...(state.saved[state.mode] || {}), [k]: v }; save(); },
  back() { if (state.step === 0) nav.home(); else { state.step--; render(); } },
  next() {
    if (state.step < FLOWS[state.mode].steps.length - 1) { state.step++; render(); }
    else { state.screen = 'result'; mark('calc'); render(); }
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
      state.cart.push({ id, cid, name: c.name, price: c.price[state.size], area: state.size, year: c.year, t3: c.t3,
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
  cartTab(t) { state.cartTab = t; if (t === 'cmp') mark('cmp'); render(false); },

  // 사기·입주 체크리스트
  setDates(patch) { state.dates = { ...state.dates, ...patch }; mark('buyDate'); save(); render(false); },
  setCheck(id, v) { state.checks = { ...state.checks, [id]: v }; save(); render(false); },

  // 모으기
  openSave() { state.screen = 'save'; render(); },
  setPlan(patch) { state.plan = { ...state.plan, ...patch }; mark('budget'); save(); render(false); },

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
  setRegion(r) { state.region = r; save(); render(false); },
  openGu(gu) { state.gu = gu; const g = new Set(state.seen.gus || []); g.add(gu); state.seen.gus = [...g]; save(); state.screen = 'gu'; render(); },
  openComplex(id) { state.complexId = id; mark('cx'); state.screen = 'complex'; render(); },
  setBudget(b) { state.budget = b; state.budgetFrom = 'manual'; save(); render(); },
  setSize(s) { state.size = s; save(); render(); },
  toggleFilter(k) { state.filters[k] = !state.filters[k]; render(); },
  clearFilters() { state.filters = {}; render(); },
  setSort(k) { state.sort = k; render(); },
};

Object.assign(nav, reportActions({ S: state, save, render, toast: m => nav.toast(m), go: () => { state.screen = 'report'; render(); } }));

// 퀘스트 완료 알림
const QLABEL = Object.fromEntries(STAGES.flatMap(st => st.quests.map(([k, label]) => [k, label])));
let prevFlags = null, toastT, hToastT;
function questToast() {
  if (!state.profile) return;
  const f = flags();
  if (prevFlags) {
    const newly = Object.keys(QLABEL).filter(k => f[k] && !prevFlags[k]);
    if (newly.length && state.screen !== 'journey') {
      const t = document.getElementById('toast');
      t.innerHTML = `<b>퀘스트 완료!</b><span>${QLABEL[newly[0]]}</span><button>여정 보기 →</button>`;
      t.hidden = false; t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop');
      t.querySelector('button').onclick = () => { t.hidden = true; nav.journey(); };
      clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 5000);
      popSoundSafe();
    }
  }
  prevFlags = f;
}
function popSoundSafe() { try { if (nav.lastTap()) import('./sfx.js').then(m => m.popSound()); } catch { /* 무음 */ } }

function render(top = true) {
  const y = window.scrollY;
  document.body.dataset.screen = state.screen;
  const s = { mode: state.mode, step: state.step, values: state.mode ? values() : null };
  const ex = { budget: state.budget, budgetFrom: state.budgetFrom, size: state.size, gu: state.gu, filters: state.filters, sort: state.sort, inCart, region: state.region };
  switch (state.screen) {
    case 'onboard': renderOnboard(root, { step: state.obStep, p: state.draft }, nav); break;
    case 'prologue': renderPrologue(root, { p: state.profile, lad: ladder() }, nav); break;
    case 'rewind': renderRewind(root, { p: state.profile, lad: ladder() }, nav); break;
    case 'chapter': renderChapter(root, { p: state.profile, lad: ladder() }, nav); break;
    case 'bank': renderBank(root, state.bank, nav); break;
    case 'journey': { const lad = ladder(); renderJourney(root, { p: state.profile, proj: proj(lad.rungs[Math.min(state.profile.chapter || 0, lad.rungs.length - 1)]), lad, flags: flags(), open: state.openStage }, nav); break; }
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
    case 'buy': case 'move': renderChecklist(root, { kind: state.screen, dates: state.dates, checks: state.checks, mode: state.profile ? state.profile.mode : 'afford' }, nav); break;
    case 'me': renderMe(root, { ME, v: state.me, scn: state.scn, cands: state.cands, ready: readyCount({ ME, v: state.me, road: state.road, st: state.ready, reports: state.reports }) }, nav); break;
    case 'ready': renderReady(root, { ME, v: state.me, road: state.road, st: state.ready, reports: state.reports }, nav); break;
    case 'report': renderReport(root, { st: state.rep, reports: state.reports, saved: [...state.cart.map(x => x.cid), ...findWatch(ME).map(w => w.c.id)].filter(Boolean), size: state.size, parts: budgetParts }, nav); break;
    case 'road': renderRoad(root, { ME, v: state.me, st: state.road, pins: state.ready.pins, ids: new Set(COMPLEXES.map(c => c.id)) }, nav); break;
    case 'my': renderMy(root, { ME, v: state.me, saved: canSave }, nav); break;
    case 'tools': renderTools(root, { panel: state.toolPanel, t: state.tools }, nav); break;
    case 'cycle': renderCycle(root, { reg: state.cycleReg || 'seoul', tab: state.cycleTab || 'all', cmp: state.cmp }, nav); break;
    case 'map': renderMap(root, ex, nav); break;
    case 'gu': renderGu(root, ex, nav); break;
    case 'complex': {
      const c = COMPLEXES.find(x => x.id === state.complexId);
      const price = c.price[state.size];
      renderComplex(root, { ...ex, complex: c, gap: budgetParts(price, state.size).gap }, nav);
      break;
    }
  }
  updateBadge();
  const TAB = { me: 'home', tools: 'home', road: 'home', ready: 'home', report: 'home', map: 'map', gu: 'map', complex: 'map', cart: 'map', room: 'map', save: 'map', form: 'map', result: 'map', cycle: 'market' };
  const cur = TAB[state.screen] || 'my';
  document.querySelectorAll('.h-nav [data-tab]').forEach(b => { const on = b.dataset.tab === cur; b.classList.toggle('active', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  const fab = document.getElementById('fab');
  fab.hidden = state.game ? (!state.profile || ['journey', 'onboard', 'prologue', 'rewind', 'chapter'].includes(state.screen)) : state.screen === 'me';
  fab.textContent = state.game ? '여정으로' : '내 판';
  if (['journey', 'chapter', 'prologue', 'rewind', 'onboard'].includes(state.screen)) { clearTimeout(toastT); document.getElementById('toast').hidden = true; }
  if (state.game) questToast();
  window.scrollTo(0, top ? 0 : y);
}

document.getElementById('home-btn').onclick = () => nav.home();
document.getElementById('my-btn').onclick = () => nav.tab('my');
document.querySelectorAll('.h-nav [data-tab]').forEach(b => (b.onclick = () => nav.tab(b.dataset.tab)));
// 처음 온 사람은 기본 프로필(내 돈 1억·연봉 7천)로 바로 시작
// 게임 모드 항목(첫 집 목표·엔딩 집)은 장바구니에서 빼고 시작 — 게임 모드에 들어가면 다시 생겨요
state.cart = state.cart.filter(x => !['first', 'end', 'dream'].includes(x.id));
// 지도 예산은 기본으로 지금 고른 시나리오 기준
if (!stored.budgetFrom || stored.budgetFrom === 'scn' || stored.meVer !== ME_VER) { state.budgetFrom = 'scn'; nav.syncScn(); save(); }
render();
appReady();
if (!state.tuto) afterSplash(() => nav.tutorial());
