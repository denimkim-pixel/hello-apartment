// 내 집 등록 — 단지와 면적만 이 기기에 저장해요(S.home = { cid, size }). 비교와 뉴스가 이걸 보고 맞춰져요.
import { COMPLEXES, fewNote } from '../data/homes.js';
import { findHomes } from '../search.js';
import { perch } from '../mascot.js';
import { won, wonw, esc } from '../format.js';

export const homeOf = h => { const c = h && COMPLEXES.find(x => x.id === h.cid); return c && c.price[h.size] != null ? { c, size: h.size, price: c.price[h.size] } : null; };
export const placeOf = c => `${c.guName}${c.dong ? ' ' + c.dong : ''}`;
const REG = { seoul: '서울', gyeonggi: '경기', incheon: '인천' }, PY = { 59: '25평', 84: '34평' };

export function renderMyHome(root, { home, back }, nav) {
  let pick = null;
  root.innerHTML = `<section class="screen"><button class="h-back" data-back><svg><use href="#i-back"/></svg>${back}</button>${perch(`<h1>${home ? '내 집 바꾸기' : '내 집 등록하기'}</h1><p>요즘 시세와 동네 소식을 챙겨 드려요</p>`, 'home3')}
    <div class="card"><div class="h-field"><label for="mh-q">단지나 동네 이름</label><div class="h-ctl"><input id="mh-q" type="search" autocomplete="off" placeholder="예: 신도림 대림2"></div></div><div data-hits><p class="note" style="margin-top:12px">서울·경기·인천 아파트 중 전용 59㎡와 84㎡ 안팎을 찾을 수 있어요.</p></div></div></section>`;
  const q = root.querySelector('#mh-q'), box = root.querySelector('[data-hits]');
  const run = () => {
    const w = q.value.trim().split(/\s+/).filter(Boolean); if (!w.length) { box.innerHTML = ''; return; }
    const l = findHomes(q.value);
    box.innerHTML = l.map(c => `<button class="mh-row" data-pick="${esc(c.id)}" aria-expanded="${pick === c.id}"><b>${esc(c.name)}</b><small>${REG[c.gu.split(':')[0]]} ${esc(placeOf(c))} · ${c.year}년</small></button>
      ${pick === c.id ? `<div class="mh-size">${[59, 84].filter(s => c.price[s] != null).map(s => `<button class="h-btn" data-size="${s}">${PY[s]} (${s}㎡) · ${won(c.price[s])}</button>`).join('')}<p class="note">내 집과 가까운 크기를 누르면 등록돼요.</p></div>` : ''}`).join('') || '<p class="note" style="margin-top:12px">찾는 집이 없어요. 최근 거래가 적거나 크기가 많이 다르면 목록에 없을 수 있어요.</p>';
    box.querySelectorAll('[data-pick]').forEach(b => (b.onclick = () => { pick = pick === b.dataset.pick ? null : b.dataset.pick; run(); }));
    box.querySelectorAll('[data-size]').forEach(b => (b.onclick = () => nav.setHome({ cid: pick, size: +b.dataset.size })));
  };
  q.oninput = () => { pick = null; run(); };
  root.querySelector('[data-back]').onclick = () => nav.closeHome();
}

/** 내 정보에 놓는 카드 */
export function homeCard(home, p) {
  const h = homeOf(home);
  if (!h) return `<div class="card"><h3>내 집</h3><p class="note">지금 가진 집을 등록하면 요즘 시세를 알려 드리고, 담은 집과 비교하고, 그 동네 소식을 먼저 보여 드려요.</p><button class="h-btn" data-mh="pick">내 집 등록하기</button></div>`;
  const y = h.c.hist[h.size]?.[4], g = y ? h.price / y - 1 : null, sale = p.mode === 'move' ? p.sale : null, d = sale ? h.price - sale : 0;
  return `<div class="card"><h3>내 집</h3><div class="mh-now"><strong>${esc(h.c.name)}</strong><small>${esc(placeOf(h.c))} · ${h.size}㎡ · ${h.c.year}년${h.c.hh ? ` · ${h.c.hh.toLocaleString()}세대` : ''}</small></div>
    <div class="h-grid2"><div class="h-metric"><small>요즘 시세</small><strong>${won(h.price)}</strong></div>${g == null ? '' : `<div class="h-metric"><small>5년 전보다</small><strong>${g >= 0 ? '+' : '−'}${Math.abs(g * 100).toFixed(0)}%</strong></div>`}</div>
    ${h.c.few ? `<p class="note" style="margin-top:12px">${fewNote(h.c)}</p>` : ''}
    ${sale && Math.abs(d) >= 1e7 ? `<p class="note" style="margin-top:12px">넣어 둔 판매 가격 ${wonw(sale)}은 요즘 시세보다 ${wonw(Math.abs(d))} ${d > 0 ? '낮아요' : '높아요'}. 층과 상태에 따라 다를 수 있어요.</p><button class="h-btn sub" data-mh="price">판매 가격을 시세로 바꾸기</button>` : ''}
    <button class="h-btn" data-mh="cmp" style="margin-top:12px">담은 집과 비교하기</button><div class="h-split" style="margin-top:8px"><button class="h-btn sub" data-mh="pick">다른 집으로 바꾸기</button><button class="h-btn sub" data-mh="del">등록 지우기</button></div></div>`;
}
export const bindHome = (root, nav) => root.querySelectorAll('[data-mh]').forEach(b => (b.onclick = () => ({ pick: nav.openHome, price: nav.homePrice, cmp: nav.openCompare, del: () => nav.setHome(null) })[b.dataset.mh]()));
