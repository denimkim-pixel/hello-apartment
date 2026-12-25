// 헬로! 내집마련 — 누구나 빈 상태에서 시작해요. 넣은 숫자는 이 기기에만 저장하고 코드에는 개인 값을 두지 않아요.
import { affordable } from './calc/plan.js';
import { brokerFee } from './calc/buy.js';
import { COMPLEXES } from './data/homes.js';
import { renderMap, renderGu, renderComplex } from './screens/explore.js';
import { renderCycle } from './screens/cycle.js';
import { CMP_DEFAULT, autoAreas } from './screens/compare.js';
import { homeCompare, homeList } from './screens/homecmp.js';
import { homeOf, renderMyHome } from './screens/myhome.js';
import { renderTools, toolDefaults } from './screens/tools.js';
import { renderEasy, summary } from './screens/easymarket.js';
import { renderReport, reportActions, REP_DEFAULT } from './screens/report.js';
import { runTutorial, afterSplash, appReady } from './tutorial.js';
import { setPhotoStore, clearFiles } from './photos.js';
import { needMore } from './calc/goal.js';
import { renderFeed } from './screens/feed.js';
import { renderFeedback } from './screens/feedback.js';
import { renderPlan, PLAN_DEFAULT } from './screens/plan.js';
import { toBackup, fromBackup } from './backup.js';
import { EMPTY, renderStart, renderHome, renderSaved, renderInfo } from './screens/start.js';

const KEY = 'hello-naejip:public:v1', root = document.getElementById('app');
setPhotoStore('hello-naejip-public-photos');
const TUTO = [
  { pose: 'hello', title: '안녕하세요, 내집이예요!', text: '저도 더 좋은 집으로 이사하고 싶은 소라게예요. 하나씩 같이 해 볼게요!' },
  { pose: 'happy', tab: 'home', title: '먼저 내 예산부터', text: '모은 돈과 소득을 넣으면 살 수 있는 집값을 알려 드려요. 목표 집을 정하면 얼마가 모자란지도 계산할게요.' },
  { pose: 'look', tab: 'feed', title: '피드에서 한 장씩', text: '위로 넘기면 다음 집과 부동산 소식이 나와요. 마음에 들면 두 번 톡톡 눌러 담으세요. 동네로 찾고 싶으면 집 찾기의 지도를 열면 돼요.' },
  { pose: 'note', tab: 'home', title: '가 보고 남기기', text: '집을 보러 가면 임장 보고서에 사진과 느낀 점을 남겨 보세요. 시세는 제가 채워 둘게요. 하나씩 끝낼 때마다 제 집도 자라요.' },
  { pose: 'hello', tab: 'market', title: '시장도 쉬운 말로', text: '어려운 지표는 쉬운 말로 풀었어요. 자, 이제 시작해 볼까요?', go: '시작하기' },
];
// 예전 기록에는 전세금 칸이 없고 '갚을 돈' 하나였어요 → 전세금 0으로 두면 합계는 그대로예요
const fixP = p => (p.mode === 'move' && p.income != null && p.jeonse == null ? { ...p, jeonse: 0 } : p);
let store = {}; try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { store = {}; }
let canSave = true; try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); } catch { canSave = false; }
const S = { screen: null, p: fixP({ ...EMPTY, ...(store.p || {}) }), done: !!store.done, tuto: !!store.tuto, skipped: !!store.skipped, saved: store.saved || [], home: homeOf(store.home) ? store.home : null, hc: null, homeBack: 'my', checks: store.checks || {}, plan: { ...PLAN_DEFAULT, ...(store.plan || {}) }, reports: store.reports || [], rep: { ...REP_DEFAULT },
  size: store.size || 59, region: store.region || 'seoul', manual: store.manual || null, feed: store.feed || 'in', seen: store.seen || [], from: null, filters: {}, sort: 'asc', gu: null, cx: null,
  mtab: 'easy', reg: 'seoul', cmp: { ...CMP_DEFAULT }, tools: null, panel: 'loan' };
const save = () => { try { const { p, done, skipped, saved, home, checks, plan, size, region, manual, reports, tuto, feed, seen } = S; localStorage.setItem(KEY, JSON.stringify({ p, done, skipped, saved, home, checks, plan, size, region, manual, reports, tuto, feed, seen })); } catch { /* 저장 불가 */ } };

const cashOf = p => (p.mode === 'move' ? p.sale - (p.jeonse || 0) - p.debt - brokerFee(p.sale) + p.cash : p.cash);
const args = (area, target = 0, o = {}) => { const g = S.plan, tg = o.together ?? g.together; return { cash: Math.max(0, (S.done ? cashOf(S.p) : 0) + (tg ? g.pCash || 0 : 0) + (o.cash || 0)), extraCash: 0, firstHome: S.p.mode === 'buy' && S.p.first === true, targetPrice: target, income: (S.done ? S.p.income : 0) + (tg ? g.pIncome || 0 : 0) + (o.income || 0), existingAnnual: 0, ratePct: 5, years: 30, area, legal: 2e6, moving: 2e6, interior: 0 }; };
/** 목표 집 계산: over로 돈·소득을 바꿔 볼 수 있어요 */
const goalCalc = (price, over) => { const a = args(S.size, price, over), r = affordable(a); return { gap: r.target.gap, cash: a.cash, loan: r.target.loan.amount, monthly: r.target.loan.monthly, max: r.maxPrice }; };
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
/** 갈아타기: 지금 집과 비교해 어디까지 갈 수 있는지 */
function moveInfo(r) {
  const p = S.p; if (!S.done || p.mode !== 'move' || !p.sale) return null;
  const net = p.sale - (p.jeonse || 0) - p.debt - brokerFee(p.sale), raw = cashOf(p), ok = o => goalCalc(p.sale, o).gap >= 0, inc = args(S.size).income;
  const more = r.max < p.sale ? needMore(x => ok({ income: x }), 5e8, 1e6) : 0;
  return { net, jeonse: p.jeonse || 0, owed: (p.jeonse || 0) + p.debt, diff: r.max - p.sale, short: raw < 0 ? -raw : 0, partner: S.plan.together, needIncome: more ? inc + more : null, needCash: r.max < p.sale ? needMore(x => ok({ cash: x }), p.sale * 2, 1e6) : 0 };
}
const budget = () => S.manual || (S.done ? Math.max(1e8, result().max) : 6e8);

let armed = false, tT, market = null;
const nav = {
  toast(m) { const t = document.getElementById('h-toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('show'), 2400); },
  start() { S.screen = 'start'; render(); },
  setProfile(o, done) { S.p = { ...S.p, ...o }; if (done) { S.done = true; try { navigator.storage?.persist?.(); } catch { /* 없음 */ } S.manual = null; S.tools = null; S.screen = 'home'; } save(); render(!!done || 'mode' in o); },
  skip() { S.skipped = true; save(); nav.tab('map'); },
  tab(t) { S.from = null; S.screen = t; render(); },
  setFeed(o) { if (o.mode) S.feed = o.mode; if (o.region) S.region = o.region; if (o.size) S.size = o.size; save(); render(); },
  setFeedOpen() { S.manual = null; S.feed = 'in'; save(); nav.tab('feed'); },
  openFromFeed(id) { S.from = 'feed'; S.cx = id; S.screen = 'complex'; render(); },
  home() { nav.tab('home'); },
  // 내 집
  openHome() { if (S.screen !== 'myhome') S.homeBack = S.screen; S.screen = 'myhome'; render(); },
  closeHome() { S.screen = S.homeBack; render(); },
  setHome(h) { const had = S.home; S.home = h; S.hc = null; S.cmp = { ...S.cmp, touched: false }; const m = homeOf(h);
    if (m && S.p.mode === 'move' && S.p.sale == null) S.p = { ...S.p, sale: m.price }; save();
    if (h) { S.screen = S.homeBack; render(); nav.toast(had ? '내 집을 바꿨어요' : '내 집을 등록했어요'); } else { render(false); nav.toast('등록을 지웠어요'); } },
  homePrice() { const m = homeOf(S.home); if (!m) return; S.p = { ...S.p, sale: m.price }; S.manual = null; S.tools = null; save(); render(false); nav.toast('판매 가격을 시세로 바꿨어요'); },
  openCompare() { S.mtab = 'cmp'; nav.tab('market'); },
  setHomeCmp(ids) { S.hc = ids; render(false); },
  openFeedback() { S.screen = 'feedback'; render(); },
  tutorial() { runTutorial(TUTO, () => { S.tuto = true; save(); }); },
  openPlan() { S.screen = 'plan'; render(); },
  setPlan(o, size) { S.plan = { ...S.plan, ...o }; if (size) S.size = size; if ('together' in o || 'pCash' in o || 'pIncome' in o) { S.manual = null; S.tools = null; } save(); render(false); },
  mapAt(b) { S.manual = b; save(); nav.tab('map'); },
  exportData() { const text = toBackup(S); try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = 'hello-naejip-backup.json'; document.body.append(a); a.click(); a.remove(); nav.toast('백업 파일을 만들었어요'); } catch { nav.toast('백업 파일을 만들지 못했어요'); } },
  importData(text) { try { const d = fromBackup(text); Object.assign(S, d, { p: fixP({ ...EMPTY, ...d.p }), plan: { ...PLAN_DEFAULT, ...d.plan }, done: d.p.mode != null && d.p.income != null && d.p.cash != null, skipped: true, manual: null, tools: null, screen: 'home' }); save(); render(); nav.toast('백업을 불러왔어요'); } catch { nav.toast('이 앱의 백업 파일이 아니에요'); } },
  check(k) { S.checks = { ...S.checks, [k]: !S.checks[k] }; save(); render(false); },
  reset() { if (!armed) { armed = true; nav.toast('한 번 더 누르면 모두 지워요'); setTimeout(() => (armed = false), 3000); return; }
    armed = false; try { localStorage.removeItem(KEY); } catch { /* 없음 */ } clearFiles().catch(() => {});
    Object.assign(S, { p: { ...EMPTY }, done: false, skipped: false, saved: [], home: null, hc: null, cmp: { ...CMP_DEFAULT }, checks: {}, plan: { ...PLAN_DEFAULT }, reports: [], manual: null, tools: null, feed: 'in', seen: [], size: 59, region: 'seoul', screen: 'start' }); render(); nav.toast('모두 지웠어요'); },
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
  openComplex(id) { S.from = null; S.cx = id; S.screen = 'complex'; render(); },
  openComplexAt(id, s) { S.size = s; nav.openComplex(id); },
  setFilters(f, size, quiet) { S.filters = f; if (size) { S.size = size; save(); } if (!quiet) render(false); }, clearFilters() { S.filters = {}; render(false); }, setSort(k) { S.sort = k; render(false); },
  openCart() { S.screen = 'saved'; render(); },
  toggleCart(cid) { const id = `${cid}:${S.size}`, c = COMPLEXES.find(x => x.id === cid);
    if (S.saved.some(x => x.id === id)) return nav.unsave(id);
    if (S.saved.length >= 20) return nav.toast('20곳까지 담을 수 있어요');
    S.saved = [...S.saved, { id, cid, name: c.name, dong: `${c.guName} ${c.dong || ''}`.trim(), size: S.size, year: c.year, price: c.price[S.size] }]; S.cmp.touched = false; S.hc = null; save(); render(false); if (S.screen !== 'feed') nav.toast('담았어요'); },
  unsave(id) { S.saved = S.saved.filter(x => x.id !== id); S.cmp.touched = false; save(); render(false); },
  // 시장
  setReg(r) { S.reg = r; render(false); }, setCycleReg(r) { S.reg = r; render(false); }, setCycleTab() {},
  setMtab(t) { S.mtab = t; render(); }, setCmp(p) { const t = 'sel' in p || 'mine' in p || 'target' in p; S.cmp = { ...(t ? S.cmpNow || S.cmp : S.cmp), ...p, touched: t || S.cmp.touched }; render(false); }, openCycle() { nav.tab('market'); },
  // 계산기
  openTools(p) { S.panel = p; S.screen = 'tools'; render(); }, setToolPanel(p) { S.panel = p; render(false); },
  setTool(g, k, v) { S.tools = { ...S.tools, [g]: { ...S.tools[g], [k]: v } }; render(false); }, resetTools(g) { S.tools = { ...S.tools, [g]: defaults()[g] }; render(false); },
};
Object.assign(nav, reportActions({ S, save, render, toast: nav.toast, go: () => { S.screen = 'report'; render(); } }));
function defaults() {
  const p = S.p, mv = S.done && p.mode === 'move';
  const a = args(S.size); return toolDefaults({ cash: S.done ? a.cash : 3e8, income: S.done ? a.income : 6e7, sale: mv ? p.sale : 0, debt: mv ? (p.jeonse || 0) + p.debt : 0, extra: S.done ? p.cash : 3e8, goal: S.plan.goal || budget(), first: S.done && p.mode === 'buy' && p.first === true });
}
const mtabs = () => `<div class="seg mtabs">${[['easy', '쉽게'], ['all', '그래프'], ['cmp', '동네 비교']].map(([k, l]) => `<button class="${k === S.mtab ? 'on' : ''}" data-mt="${k}">${l}</button>`).join('')}</div>`;
async function renderMarket() {
  if (S.mtab === 'easy') await renderEasy(root, { reg: S.reg }, nav, mtabs());
  else {
    const hs = S.mtab === 'cmp' ? homeList(S.home, S.saved) : [];
    S.cmpNow = S.cmp.touched ? S.cmp : { ...S.cmp, ...(await autoAreas(hs)) };
    if (S.screen !== 'market') return;
    await renderCycle(root, { reg: S.reg, tab: S.mtab, cmp: S.cmpNow, pub: true }, nav);
    if (S.screen !== 'market') return;
    const hb = root.querySelector('[data-homes]'); if (hb) homeCompare(hb, { home: S.home, saved: S.saved, pick: S.hc, gap: S.done ? (v, s) => parts(v, s).gap : null }, nav);
    const h = root.querySelector('.page-head'); if (h && !root.querySelector('.mtabs')) h.insertAdjacentHTML('afterend', mtabs());
  }
  root.querySelectorAll('[data-mt]').forEach(b => (b.onclick = () => nav.setMtab(b.dataset.mt)));
}
function render(top = true) {
  const y = window.scrollY, b = budget(), ex = { budget: b, size: S.size, region: S.region, gu: S.gu, filters: S.filters, sort: S.sort, inCart: (c, s) => S.saved.some(x => x.id === `${c}:${s}`) };
  document.body.dataset.screen = S.screen;
  const up = () => window.scrollTo(0, top ? 0 : y);
  switch (S.screen) {
    case 'start': renderStart(root, { p: S.p, home: S.home }, nav); break;
    case 'home': { const r = result(); renderHome(root, { p: S.p, r, budget: r ? r.max : 0, size: S.size, region: S.region, saved: S.saved, checks: S.checks, reports: S.reports, market, plan: S.plan, mv: r ? moveInfo(r) : null, goal: r && S.plan.goal ? goalCalc(S.plan.goal) : null }, nav); break; }
    case 'feed': renderFeed(root, { mode: S.feed, size: S.size, region: S.region, budget: b, done: S.done, home: S.home, saved: S.saved, seen: S.seen, seenNow: () => S.seen, gap: (p, s) => parts(p, s).gap, isSaved: c => S.saved.some(x => x.id === `${c}:${S.size}`), savedN: () => S.saved.length,
      onSeen: id => { if (S.seen.at(-1) === id) return; S.seen = [...S.seen.filter(x => x !== id), id].slice(-800); save(); } }, nav); break;
    case 'map': renderMap(root, ex, nav); break;
    case 'gu': renderGu(root, ex, nav); break;
    case 'complex': { const c = COMPLEXES.find(x => x.id === S.cx); if (!c || c.price[S.size] == null) { S.screen = 'map'; return render(); } renderComplex(root, { ...ex, complex: c, gap: parts(c.price[S.size], S.size).gap }, nav);
      if (!S.done) { root.querySelector('.mc-cx')?.remove(); const h = root.querySelector('.hero'); if (h) { h.className = 'hero compact'; h.innerHTML = '<p class="hero-k">내 숫자를 넣으면</p><p class="hero-n sm">살 수 있는지 알려 드려요</p><button class="h-btn sub" data-go>숫자 넣기</button>'; h.querySelector('[data-go]').onclick = () => nav.start(); } } break; }
    case 'plan': renderPlan(root, { plan: S.plan, size: S.size, saved: S.saved, calc: goalCalc, done: S.done }, nav); break;
    case 'saved': renderSaved(root, { saved: S.saved, parts, hasBudget: S.done }, nav); break;
    case 'report': renderReport(root, { st: S.rep, reports: S.reports, saved: S.saved.map(x => x.cid), size: S.size, parts: S.done ? parts : null }, nav); break;
    case 'market': renderMarket().then(up); break;
    case 'tools': S.tools = S.tools || defaults(); renderTools(root, { panel: S.panel, t: S.tools }, nav); break;
    case 'myhome': renderMyHome(root, { home: S.home, back: { start: '돈 알려주기', feed: '피드', market: '동네 비교' }[S.homeBack] || '내 정보' }, nav); break;
    case 'feedback': renderFeedback(root, nav); break;
    default: renderInfo(root, { p: S.done ? S.p : EMPTY, home: S.home, canSave }, nav);
  }
  if (S.screen === 'complex' && S.from === 'feed') { const l = root.querySelector('[data-act="gu"]'); if (l) { l.textContent = '← 피드'; l.onclick = () => nav.tab('feed'); } }
  if (!S.done && S.screen === 'map') { const eq = root.querySelector('.budget .eq'), er = root.querySelector('.budget .eq-res'); if (eq) eq.remove(); if (er) er.remove(); const sp = root.querySelector('.budget .b-top span'); if (sp) sp.textContent = '이 가격까지 보기'; }
  if (!S.done && S.screen === 'gu') { const e = root.querySelector('.budget .b-top em'); if (e) e.remove(); }
  const cur = { start: 'home', gu: 'map', complex: S.from === 'feed' ? 'feed' : 'map', saved: 'map', tools: 'my', feedback: 'my', myhome: { start: 'home', feed: 'feed', market: 'market' }[S.homeBack] || 'my', report: 'home', plan: 'home' }[S.screen] || S.screen;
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
