// 내 집과 담은 집 비교 — 동네 비교 화면의 맨 위. 숫자는 모두 단지별 실거래 자료에서 계산해요.
import { YEARS, AS_OF, fewNote } from '../data/homes.js';
import { metrics } from './explore.js';
import { chart } from './compare.js';
import { homeOf, placeOf } from './myhome.js';
import { say } from '../mascot.js';
import { won, wonw, esc, josa } from '../format.js';

const COL = ['#24694f', '#c8553d', '#b58b2a', '#7a5aa8'], MAX = 4;
const pc = v => (v == null ? '자료 없음' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v * 100).toFixed(0)}%`);
/** 비교할 집 목록: 내 집이 맨 앞, 그다음 최근에 담은 순서 */
export function homeList(home, saved) {
  const m = homeOf(home), l = saved.slice().reverse().map(x => homeOf({ cid: x.cid, size: x.size })).filter(Boolean).filter(x => !(m && x.c.id === m.c.id && x.size === m.size));
  return [...(m ? [{ ...m, mine: true }] : []), ...l].map(x => ({ ...x, id: `${x.c.id}:${x.size}` }));
}
export function homeCompare(el, { home, saved, pick, gap }, nav) {
  const all = homeList(home, saved);
  if (all.length < 2) {
    const m = all[0];
    el.innerHTML = `<div class="hc-empty">${say('empty', !m ? '비교할 집을 담아 주세요. 제가 나란히 놓아 드릴게요.' : m.mine ? '내 집은 준비됐어요. 비교할 집을 담아 주세요.' : '한 곳을 더 담으면 비교해 드릴게요.', 120)}<button class="h-btn" data-hc="map">집 고르러 가기</button>${m && m.mine ? '' : '<button class="h-btn sub" data-hc="home">내 집 등록하기</button>'}</div>`;
  } else {
    const on = (pick || []).filter(id => all.some(x => x.id === id)), ids = on.length ? on : all.slice(0, MAX).map(x => x.id);
    const sel = all.filter(x => ids.includes(x.id)), col = Object.fromEntries(sel.map((x, i) => [x.id, COL[i]])), me = sel.find(x => x.mine);
    const g5 = x => { const y = x.c.hist[x.size]?.[4]; return y ? x.price / y - 1 : null; }, pk = x => { const k = metrics(x.c, x.size).peak; return k ? x.price / k - 1 : null; };
    const known = sel.filter(x => g5(x) != null), top = known.slice().sort((a, b) => g5(b) - g5(a))[0];
    const head = known.length < 2 ? '아래에서 하나씩 비교해 보세요' : me && g5(me) != null ? (top === me ? `5년 동안 내 집이 가장 많이 올랐어요 (${pc(g5(me))})` : `5년 동안 내 집은 ${pc(g5(me))}, ${josa(top.c.name, '은', '는')} ${pc(g5(top))}`) : `5년 동안 ${josa(top.c.name, '이', '가')} 가장 많이 올랐어요 (${pc(g5(top))})`;
    el.innerHTML = `<div class="card hc"><h3>${me ? '내 집과 담은 집' : '담은 집끼리'}</h3><p class="hc-head">${esc(head)}</p>
      ${all.length > 2 ? `<div class="hc-pick" role="group" aria-label="비교할 집 고르기">${all.map(x => `<button data-hp="${esc(x.id)}" aria-pressed="${!!col[x.id]}" style="--c:${col[x.id] || '#c9d2c8'}"><i></i>${x.mine ? '내 집' : esc(x.c.name)}</button>`).join('')}</div>` : ''}
      ${chart(sel.map(x => ({ color: col[x.id], data: (x.c.hist[x.size] || []).map((v, i, a) => (i === a.length - 1 ? x.price : v)) })), YEARS, YEARS[0], { fmt: v => `${(v / 1e8).toFixed(1)}`, ref: null })}
      <p class="note">단위 억원 · 점선은 거래가 없던 해를 이은 부분</p>
      ${sel.map(x => { const d = me && x !== me ? x.price - me.price : null, b = !x.mine && gap ? gap(x.price, x.size) : null;
        return `<button class="hc-row" data-hx="${esc(x.c.id)}" data-s="${x.size}" style="--c:${col[x.id]}"><span class="hc-n"><i></i><b>${esc(x.c.name)}</b>${x.mine ? '<em>내 집</em>' : ''}</span><small>${esc(placeOf(x.c))} · ${x.size}㎡ · ${x.c.year}년${x.c.hh ? ` · ${x.c.hh.toLocaleString()}세대` : ''}</small>
        <span class="hc-g"><span><small>요즘 시세</small><b>${won(x.price)}</b></span><span><small>5년 전보다</small><b>${pc(g5(x))}</b></span><span><small>19~22년 고점보다</small><b>${pc(pk(x))}</b></span></span>
        ${d == null && b == null ? '' : `<span class="hc-t">${d == null ? '' : d === 0 ? '내 집과 같은 값이에요. ' : `내 집보다 ${wonw(Math.abs(d))} ${d > 0 ? '비싸요' : '싸요'}. `}${b == null ? '' : b >= 0 ? `사고 ${wonw(b)} 남아요.` : `사려면 ${wonw(-b)} 모자라요.`}</span>`}${x.c.few ? `<span class="hc-t">${fewNote(x.c)}</span>` : ''}</button>`; }).join('')}
      <p class="note">지나온 흐름이에요. 앞으로 오를지 내릴지를 알려 주지는 않아요. 국토교통부 실거래가 ${esc(AS_OF || '')}까지, 최근 12개월 중간값.</p></div>
      <div class="section-top"><h2>그 집들이 있는 동네</h2></div>`;
    el.querySelectorAll('[data-hp]').forEach(b => (b.onclick = () => { const id = b.dataset.hp, has = ids.includes(id);
      if (has && ids.length <= 2) return nav.toast('두 곳 이상 골라 주세요'); if (!has && ids.length >= MAX) return nav.toast('네 곳까지 비교할 수 있어요. 하나를 먼저 빼 주세요');
      nav.setHomeCmp(has ? ids.filter(x => x !== id) : [...ids, id]); }));
    el.querySelectorAll('[data-hx]').forEach(b => (b.onclick = () => nav.openComplexAt(b.dataset.hx, +b.dataset.s)));
  }
  el.querySelectorAll('[data-hc]').forEach(b => (b.onclick = () => (b.dataset.hc === 'map' ? nav.tab('map') : nav.openHome())));
}
