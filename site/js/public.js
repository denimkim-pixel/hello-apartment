// 헬로! 내집마련 공개판 — 빈 상태에서 시작하는 쉬운 버전. 개인 값(data/me.js)은 불러오지 않아요.
import { affordable } from './calc/plan.js';
import { brokerFee } from './calc/buy.js';
import { COMPLEXES } from './data/homes.js';
import { renderMap, renderGu, renderComplex } from './screens/explore.js';
import { renderCycle } from './screens/cycle.js';
import { CMP_DEFAULT } from './screens/compare.js';
import { renderTools, toolDefaults } from './screens/tools.js';
import { renderEasy, summary } from './screens/easymarket.js';
import { renderReport, reportActions, REP_DEFAULT } from './screens/report.js';
import { runTutorial, afterSplash, appReady } from './tutorial.js';
import { setPhotoStore, clearFiles } from './photos.js';
import { EMPTY, renderStart, renderHome, renderSaved, renderInfo } from './screens/start.js';

const KEY = 'hello-naejip:public:v1', root = document.getElementById('app');
setPhotoStore('hello-naejip-public-photos');
const TUTO = [
  { pose: 'hello', title: '안녕하세요, 내집이예요!', text: '저도 더 좋은 집으로 이사하고 싶은 소라게예요. 하나씩 같이 해 볼게요!' },
  { pose: 'happy', tab: 'home', title: '먼저 내 예산부터', text: '모은 돈과 소득을 넣으면 살 수 있는 집값과 한 달에 갚을 돈을 알려 드려요.' },
  { pose: 'look', tab: 'map', title: '지도에서 집 찾기', text: '초록색이 내 예산 안이에요. 마음에 드는 집은 담아 두고 비교해요.' },
  { pose: 'note', tab: 'home', title: '가 보고 남기기', text: '집을 보러 가면 임장 보고서에 사진과 느낀 점을 남겨 보세요. 시세는 제가 채워 둘게요. 하나씩 끝낼 때마다 제 집도 자라요.' },
  { pose: 'hello', tab: 'market', title: '시장도 쉬운 말로', text: '어려운 지표는 쉬운 말로 풀었어요. 자, 이제 시작해 볼까요?', go: '시작하기' },
];
let store = {}; try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { store = {}; }
let canSave = true; try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); } catch { canSave = false; }
const S = { screen: null, p: { ...EMPTY, ...(store.p || {}) }, done: !!store.done, tuto: !!store.tuto, skipped: !!store.skipped, saved: store.saved || [], checks: store.checks || {}, reports: store.reports || [], rep: { ...REP_DEFAULT },
  size: store.size || 59, region: store.region || 'seoul', manual: store.manual || null, filters: {}, sort: 'asc', gu: null, cx: null,
  mtab: 'easy', reg: 'seoul', cmp: { ...CMP_DEFAULT }, tools: null, panel: 'loan' };
const save = () => { try { const { p, done, skipped, saved, checks, size, region, manual, reports, tuto } = S; localStorage.setItem(KEY, JSON.stringify({ p, done, skipped, saved, checks, size, region, manual, reports, tuto })); } catch { /* 저장 불가 */ } };

const cashOf = p => (p.mode === 'move' ? p.sale - p.debt - brokerFee(p.sale) + p.cash : p.cash);
const args = (area, target = 0) => ({ cash: S.done ? cashOf(S.p) : 0, extraCash: 0, firstHome: S.p.mode === 'buy' && S.p.first === true, targetPrice: target, income: S.done ? S.p.income : 0, existingAnnual: 0, ratePct: 5, years: 30, area, legal: 2e6, moving: 2e6, interior: 0 });
const LOCK_TXT = { ltv: '집값 비율(LTV)', cap: '집값별 상한', dsr: '소득(DSR)' };
function parts(price, area) {
  const a = args(area, price), t = affordable(a).target;
  return { cash: a.cash, loan: t.loan.amount, monthly: t.loan.monthly, costs: t.buy.total - price, gap: t.gap, lock: LOCK_TXT[t.loan.binding] || t.loan.binding };
}
function result() {
  if (!S.done) return null;
  const r = affordable(args(S.size));
  return { max: r.maxPrice, cash: r.cash, loan: r.loan.amount, monthly: r.loan.monthly, lock: r.loan.binding, costs: r.buy.total - r.maxPrice };
}
const budget = () => S.manual || (S.done ? Math.max(1e8, result().max) : 6e8);

let armed = false, tT, market = null;
const nav = {
  toast(m) { const t = document.getElementById('h-toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('show'), 2400); },
  start() { S.screen = 'start'; render(); },
  setProfile(o, done) { S.p = { ...S.p, ...o }; if (done) { S.done = true; S.manual = null; S.tools = null; S.screen = 'home'; } save(); render(!!done || 'mode' in o); },
  skip() { S.skipped = true; save(); nav.tab('map'); },
  tab(t) { S.screen = t; render(); },
  home() { nav.tab('home'); },
  tutorial() { runTutorial(TUTO, () => { S.tuto = true; save(); }); },
  check(k) { S.checks = { ...S.checks, [k]: !S.checks[k] }; save(); render(false); },
  reset() { if (!armed) { armed = true; nav.toast('한 번 더 누르면 모두 지워요'); setTimeout(() => (armed = false), 3000); return; }
    armed = false; try { localStorage.removeItem(KEY); } catch { /* 없음 */ } clearFiles().catch(() => {});
    Object.assign(S, { p: { ...EMPTY }, done: false, skipped: false, saved: [], checks: {}, reports: [], manual: null, tools: null, size: 59, region: 'seoul', screen: 'start' }); render(); nav.toast('모두 지웠어요'); },
  // 지도·단지 화면이 쓰는 함수
  budgetParts: parts,
  get budgetSource() { return S.done && !S.manual ? '내 숫자로 계산한 예산이에요. 막대를 움직여 바꿔 볼 수 있어요.' : '직접 정한 예산이에요. 내 숫자를 넣으면 정확히 계산해요.'; },
  get cartN() { return S.saved.length; },
  setBudget(b) { S.manual = b; save(); render(false); },
  setSize(s) { S.size = s; save(); render(false); },
  setRegion(r) { S.region = r; save(); render(false); },
  openMap() { nav.tab('map'); },
  openGu(g) { S.gu = g; S.screen = 'gu'; render(); },
  openInBudget() { S.manual = null; S.filters = { inb: true }; S.sort = 'desc'; nav.openGu(`${S.region}:*`); },
  openComplex(id) { S.cx = id; S.screen = 'complex'; render(); },
  openComplexAt(id, s) { S.size = s; nav.openComplex(id); },
  toggleFilter(k) { S.filters[k] = !S.filters[k]; render(false); }, clearFilters() { S.filters = {}; render(false); }, setSort(k) { S.sort = k; render(false); },
  openCart() { S.screen = 'saved'; render(); },
  toggleCart(cid) { const id = `${cid}:${S.size}`, c = COMPLEXES.find(x => x.id === cid);
    if (S.saved.some(x => x.id === id)) return nav.unsave(id);
    if (S.saved.length >= 20) return nav.toast('20곳까지 담을 수 있어요');
    S.saved = [...S.saved, { id, cid, name: c.name, dong: `${c.guName} ${c.dong || ''}`.trim(), size: S.size, year: c.year, price: c.price[S.size] }]; save(); render(false); nav.toast('담았어요'); },
  unsave(id) { S.saved = S.saved.filter(x => x.id !== id); save(); render(false); },
  // 시장
  setReg(r) { S.reg = r; render(false); }, setCycleReg(r) { S.reg = r; render(false); }, setCycleTab() {},
  setMtab(t) { S.mtab = t; render(); }, setCmp(p) { S.cmp = { ...S.cmp, ...p }; render(false); }, openCycle() { nav.tab('market'); },
  // 계산기
  openTools(p) { S.panel = p; S.screen = 'tools'; render(); }, setToolPanel(p) { S.panel = p; render(false); },
  setTool(g, k, v) { S.tools = { ...S.tools, [g]: { ...S.tools[g], [k]: v } }; render(false); }, resetTools(g) { S.tools = { ...S.tools, [g]: defaults()[g] }; render(false); },
};
Object.assign(nav, reportActions({ S, save, render, toast: nav.toast, go: () => { S.screen = 'report'; render(); } }));
function defaults() {
  const p = S.p, mv = S.done && p.mode === 'move';
  return toolDefaults({ sellPrice: mv ? p.sale : 0, jeonse: mv ? p.debt : 0, secured: 0, stocks: S.done ? p.cash : 3e8, gym: 0, income: S.done ? p.income : 6e7, goal: budget() });
}
const mtabs = () => `<div class="seg mtabs">${[['easy', '쉽게'], ['all', '그래프'], ['cmp', '동네 비교']].map(([k, l]) => `<button class="${k === S.mtab ? 'on' : ''}" data-mt="${k}">${l}</button>`).join('')}</div>`;
async function renderMarket() {
  if (S.mtab === 'easy') await renderEasy(root, { reg: S.reg }, nav, mtabs());
  else {
    await renderCycle(root, { reg: S.reg, tab: S.mtab, cmp: S.cmp, pub: true }, nav);
    const h = root.querySelector('.page-head'); if (h && !root.querySelector('.mtabs')) h.insertAdjacentHTML('afterend', mtabs());
  }
  root.querySelectorAll('[data-mt]').forEach(b => (b.onclick = () => nav.setMtab(b.dataset.mt)));
}
function render(top = true) {
  const y = window.scrollY, b = budget(), ex = { budget: b, size: S.size, region: S.region, gu: S.gu, filters: S.filters, sort: S.sort, inCart: (c, s) => S.saved.some(x => x.id === `${c}:${s}`) };
  document.body.dataset.screen = S.screen;
  const up = () => window.scrollTo(0, top ? 0 : y);
  switch (S.screen) {
    case 'start': renderStart(root, { p: S.p }, nav); break;
    case 'home': { const r = result(); renderHome(root, { p: S.p, r, budget: r ? r.max : 0, size: S.size, region: S.region, saved: S.saved, checks: S.checks, reports: S.reports, market }, nav); break; }
    case 'map': renderMap(root, ex, nav); break;
    case 'gu': renderGu(root, ex, nav); break;
    case 'complex': { const c = COMPLEXES.find(x => x.id === S.cx); if (!c || c.price[S.size] == null) { S.screen = 'map'; return render(); } renderComplex(root, { ...ex, complex: c, gap: parts(c.price[S.size], S.size).gap }, nav);
      if (!S.done) { root.querySelector('.mc-cx')?.remove(); const h = root.querySelector('.hero'); if (h) { h.className = 'hero compact'; h.innerHTML = '<p class="hero-k">내 숫자를 넣으면</p><p class="hero-n sm">살 수 있는지 알려 드려요</p><button class="h-btn sub" data-go>숫자 넣기</button>'; h.querySelector('[data-go]').onclick = () => nav.start(); } } break; }
    case 'saved': renderSaved(root, { saved: S.saved, parts, hasBudget: S.done }, nav); break;
    case 'report': renderReport(root, { st: S.rep, reports: S.reports, saved: S.saved.map(x => x.cid), size: S.size, parts: S.done ? parts : null }, nav); break;
    case 'market': renderMarket().then(up); break;
    case 'tools': S.tools = S.tools || defaults(); renderTools(root, { panel: S.panel, t: S.tools, only: ['loan', 'compare'] }, nav); break;
    default: renderInfo(root, { p: S.done ? S.p : EMPTY, canSave }, nav);
  }
  if (!S.done && S.screen === 'map') { const eq = root.querySelector('.budget .eq'), er = root.querySelector('.budget .eq-res'); if (eq) eq.remove(); if (er) er.remove(); const sp = root.querySelector('.budget .b-top span'); if (sp) sp.textContent = '이 가격까지 보기'; }
  if (!S.done && S.screen === 'gu') { const e = root.querySelector('.budget .b-top em'); if (e) e.remove(); }
  const cur = { start: 'home', gu: 'map', complex: 'map', saved: 'map', tools: 'my', report: 'home' }[S.screen] || S.screen;
  document.querySelectorAll('.h-nav [data-tab]').forEach(n => { const on = n.dataset.tab === cur; n.classList.toggle('active', on); on ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current'); });
  up();
}
document.getElementById('home-btn').onclick = () => nav.tab(S.done || S.skipped ? 'home' : 'start');
document.getElementById('my-btn').onclick = () => nav.tab('my');
document.querySelectorAll('.h-nav [data-tab]').forEach(b => (b.onclick = () => nav.tab(b.dataset.tab === 'home' && !S.done && !S.skipped ? 'start' : b.dataset.tab)));
S.screen = S.done || S.skipped ? 'home' : 'start';
render();
appReady();
if (!S.tuto && !S.done) afterSplash(() => nav.tutorial());
summary('seoul').then(m => { market = m; if (S.screen === 'home') render(false); });
