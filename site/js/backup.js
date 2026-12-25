// 💾 백업 파일 만들기·읽기. 옛 개인판 백업(version 2)도 새 형식으로 바꿔 읽어요.
import { COMPLEXES } from './data/homes.js';
import { homeOf } from './screens/myhome.js';
import { newReport } from './screens/report.js';

const num = (v, d = null) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : d);
const str = (v, n = 60) => (typeof v === 'string' ? v.slice(0, n) : '');
const list = (v, n) => (Array.isArray(v) ? v.slice(0, n).filter(x => x && typeof x === 'object') : []);
const ID = /^[\w:.-]{1,60}$/;

export const savedOf = (cid, size) => { const c = COMPLEXES.find(x => x.id === cid); return c && c.price[size] != null ? { id: `${cid}:${size}`, cid, name: c.name, dong: `${c.guName} ${c.dong || ''}`.trim(), size, year: c.year, price: c.price[size] } : null; };
const report = r => { const b = newReport(null, 59), o = {}; if (!ID.test(r.id || '')) return null;
  const rates = {}; Object.entries(r.r || {}).forEach(([k, v]) => { if (/^[a-z]+$/.test(k) && [0, 1, 2].includes(v)) rates[k] = v; });
  Object.assign(o, b, { id: r.id, cid: ID.test(r.cid || '') ? r.cid : null, name: str(r.name), place: str(r.place), year: num(r.year), size: r.size === 84 ? 84 : 59, price: num(r.price), asOf: str(r.asOf, 20) || null,
    date: /^\d{4}-\d\d-\d\d$/.test(r.date) ? r.date : b.date, when: str(r.when, 10) || null, station: str(r.station, 30), min: num(+r.min) && r.min !== '' ? r.min : '', ask: num(r.ask), r: rates, good: str(r.good, 1000), bad: str(r.bad, 1000), feel: ['again', 'hold', 'no'].includes(r.feel) ? r.feel : null });
  return o; };
const dates = v => list(v, 30).filter(x => /^\d{4}-\d\d(-\d\d)?$/.test(x.d)).map((x, i) => ({ id: `d${i}${Date.now().toString(36)}`, d: x.d, t: str(x.t, 60) }));

export const toBackup = S => JSON.stringify({ app: 'hello-naejip', version: 3, savedAt: new Date().toISOString(), p: S.p, plan: S.plan, saved: S.saved.map(x => [x.cid, x.size]), home: S.home ? [S.home.cid, S.home.size] : null, checks: S.checks, reports: S.reports }, null, 2);

export function fromBackup(text) {
  const d = JSON.parse(text); if (!d || d.app !== 'hello-naejip') throw Error('다른 파일');
  if (d.version === 3) {
    const p = d.p || {}, g = d.plan || {}, checks = {}; Object.entries(d.checks || {}).forEach(([k, v]) => { if (/^[a-z]+$/.test(k)) checks[k] = !!v; });
    return { p: { mode: p.mode === 'move' ? 'move' : p.mode === 'buy' ? 'buy' : null, cash: num(p.cash), income: num(p.income), sale: num(p.sale), jeonse: num(p.jeonse), debt: num(p.debt), first: typeof p.first === 'boolean' ? p.first : null },
      plan: { goal: num(g.goal), goalName: str(g.goalName), pCash: num(g.pCash), pIncome: num(g.pIncome), together: !!g.together, perMonth: num(g.perMonth), maxPay: num(g.maxPay), dates: dates(g.dates) },
      saved: (Array.isArray(d.saved) ? d.saved : []).slice(0, 20).map(x => savedOf(x[0], x[1])).filter(Boolean), home: Array.isArray(d.home) && homeOf({ cid: d.home[0], size: d.home[1] }) ? { cid: d.home[0], size: d.home[1] } : null, checks, reports: list(d.reports, 200).map(report).filter(Boolean) };
  }
  if (!d.me) throw Error('다른 파일');
  const m = d.me, n = k => num(m[k], 0);
  const notes = list(d.ready && d.ready.notes, 200).map((x, i) => report({ id: `n${i}${ID.test(x.id || '') ? x.id : ''}`, name: `${str(x.k).split(':').pop()} 노트`, place: str(x.k).split(':').pop(), date: x.d, good: x.t })).filter(Boolean);
  return { p: { mode: 'move', sale: n('sellPrice'), jeonse: n('jeonse'), debt: n('secured'), cash: n('stocks') + n('gym'), income: n('income'), first: null },
    plan: { goal: num(m.goal), goalName: '', pCash: num(m.sibCash), pIncome: num(m.sibIncome), together: false, perMonth: null, maxPay: num(d.ready && d.ready.maxPay), dates: [] },
    saved: list(d.cart, 20).map(x => { const [c, s] = String(x.cid || x.id || '').split(':'); return savedOf(c, +(x.area || x.size || s) || 59); }).filter(Boolean), home: null, checks: {}, reports: [...list(d.reports, 200).map(report).filter(Boolean), ...notes] };
}
