// 단지 찾기 — 띄어쓰기나 이름 순서가 달라도 찾아요(예: '개봉호반써밋' → 호반써밋개봉)
import { COMPLEXES } from './data/homes.js';

const REG = { seoul: '서울', gyeonggi: '경기', incheon: '인천' };
const norm = s => s.normalize('NFC').toLowerCase().replace(/이편한/g, 'e편한').replace(/서밋/g, '써밋').replace(/더샾/g, '더샵').replace(/에스케이/g, 'sk').replace(/엘지/g, 'lg').replace(/[\s()\[\]·.,\-_'"]/g, '');
let IDX = null;
const index = () => (IDX ??= COMPLEXES.map(c => ({ c, n: norm(c.name), s: norm(`${REG[c.gu.split(':')[0]]}${c.guName}${c.dong || ''}|${c.name}`) })));
/** 말을 두 글자 이상 조각으로 나눠 모두 들어 있으면 같은 집으로 봐요 */
function pieces(w, s) {
  const ok = Array(w.length + 1).fill(false); ok[0] = true;
  for (let i = 0; i < w.length; i++) if (ok[i]) for (let j = i + 2; j <= w.length; j++) { if (!s.includes(w.slice(i, j))) break; ok[j] = true; }
  return ok[w.length];
}
export function findHomes(q, n = 12) {
  const w = q.trim().split(/\s+/).map(x => norm(x).replace(/(.{2,})아파트$/, '$1')).filter(Boolean).map(x => x.slice(0, 30)); if (!w.length) return [];
  const all = w.join(''), out = [];
  for (const x of index()) { const a = w.every(t => x.s.includes(t)); if (a || w.every(t => pieces(t, x.s))) out.push([x.n === all ? 3 : x.n.includes(all) ? 2 : a ? 1 : 0, x.c]); }
  return out.sort((a, b) => b[0] - a[0] || (b[1].t3 || 0) - (a[1].t3 || 0)).slice(0, n).map(x => x[1]);
}
