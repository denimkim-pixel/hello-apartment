// ✅ 준비 점검 — 결정하기 전에 미리 정해 둔 기준을 확인하고, 임장 노트를 쌓아요
import { toGoal, temperature, judge, areaKey } from '../calc/ready.js';
import { atLevel } from '../calc/road.js';
import { growth } from '../mascot.js';
import { won, esc } from '../format.js';

export const READY_DEFAULT = { checks: {}, maxPay: 2500000, pins: [], notes: [] };
let CYC = null;
async function load() {
  if (CYC) return CYC;
  try { const r = await fetch(new URL('../data/real/cycle.json', import.meta.url)); CYC = r.ok ? await r.json() : null; } catch { CYC = null; }
  return CYC;
}
const man = x => `${Math.round(x / 1e4).toLocaleString()}만원`;

/** 홈에 보여 줄 [끝낸 수, 전체] */
export function readyCount({ ME, v, road, st, reports = [] }) {
  const R = ME.road, C = ME.ready; if (!R || !C) return null;
  const lv = R.levels.find(l => l.id === road.lv) || R.levels[0], j = judge({ g: toGoal(atLevel(v, lv), road.sib, road.size), st, reports });
  const ks = ['money', 'pay', 'know', ...C.manual.map(m => m[0])]; return [ks.filter(k => j[k]).length, ks.length];
}
export async function renderReady(root, { ME, v, road, st, reports = [] }, nav) {
  const R = ME.road, C = ME.ready, d = await load();
  if (!R || !C) { root.innerHTML = '<section class="screen"><p class="note center">점검 항목이 없어요.</p></section>'; return; }
  const lv = R.levels.find(l => l.id === road.lv) || R.levels[0], g = toGoal(atLevel(v, lv), road.sib, road.size);
  const j = judge({ g, st, reports }), T = d ? temperature(d) : null, who = road.sib ? R.sibShort : '혼자';
  const items = [
    ['money', `${won(v.goal)} 집을 살 돈이 된다`, `${who} · ${lv.name} 예산: ${j.money ? `${won(g.gap)} 남아요` : `${won(-g.gap)} 모자라요`}`],
    ['pay', '월 상환액이 정해 둔 한도 안이다', `예상 ${man(g.monthly)} · 내 한도 ${man(st.maxPay)}`],
    ['know', '세 번 이상 가 본 동네다', j.visits ? `가장 많이 간 동네 ${j.visits}번` : '임장 노트와 보고서로 세어요'],
    ...C.manual,
  ];
  const n = items.filter(([k]) => j[k]).length, next = items.find(([k]) => !j[k]);
  const areas = R.areas, nm = k => (areas.find(a => a.k === k) || {}).n1 || '기타';
  const cnt = k => st.notes.filter(x => x.k === k).length + reports.filter(r => areaKey(r) === k).length;

  root.innerHTML = `<section class="screen ready">
    <button class="h-back" data-act="home"><svg><use href="#i-back"/></svg>홈</button>
    <div class="page-head"><h1>준비 점검</h1></div>${growth(n, items.length)}<p class="mc-next">${n === items.length ? '정해 둔 기준을 모두 채웠어요. 진지하게 검토할 때예요.' : `${items.length}개 중 ${n}개 준비됐어요. 다음은 "${esc(next[1])}"`}</p>

    <div class="card rdy">${items.map(([k, t, s]) => {
      const auto = ['money', 'pay', 'know'].includes(k), on = j[k];
      return `<${auto ? 'div' : 'button'} class="rdy-i ${on ? 'on' : ''}" ${auto ? '' : `data-ck="${k}" aria-pressed="${on}"`}><i>${on ? '✓' : ''}</i><span><b>${esc(t)}</b><small>${esc(s)}${auto ? '' : ' · 눌러서 체크'}</small></span></${auto ? 'div' : 'button'}>`; }).join('')}
      <div class="h-field" style="margin-top:14px"><label for="maxpay">내가 감당할 월 상환 한도</label><div class="h-ctl"><input id="maxpay" type="number" inputmode="numeric" step="10" value="${Math.round(st.maxPay / 1e4)}"><span class="unit">만원</span></div></div>
      <button class="h-btn sub" data-act="road" style="margin-top:12px">로드맵에서 조건 바꾸기</button></div>

    ${T ? `<div class="card"><h3>서울 시장 온도</h3>
      <p class="rdy-t">${T.now.cold ? '차가워요' : T.now.dd > -0.03 ? '고점 부근이에요' : '중간이에요'}</p>
      <div class="h-grid2"><div class="h-metric"><small>앞선 고점 대비</small><strong>${(T.now.dd * 100).toFixed(0)}%</strong></div><div class="h-metric"><small>거래량 (평균 대비)</small><strong>${Math.round(T.now.v * 100)}%</strong></div></div>
      <p class="note">${T.now.m.replace('-', '년 ')}월 기준. 값이 고점보다 10% 넘게 내리고 거래가 평균의 60% 아래인 달을 "차가움"으로 봐요. 2018년 이후로는 ${T.first.m.replace('-', '.')}~${T.last.m.replace('-', '.')} 사이 한 차례(${T.cold.length}개월)뿐이라, 다음에도 똑같이 온다는 뜻은 아니에요.</p></div>` : ''}

    <div class="card"><h3>지켜볼 동네 <small>두 곳까지</small></h3>
      <div class="chips rdy-p">${areas.map(a => `<button class="chip ${st.pins.includes(a.k) ? 'on' : ''}" data-pin="${a.k}">${esc(a.n1)}${cnt(a.k) ? ` ${cnt(a.k)}회` : ''}</button>`).join('')}</div>
      <p class="note">고른 동네는 로드맵 맨 위에 올라와요.</p></div>

    <div class="card"><h3>임장 노트</h3><button class="h-btn sub" data-rep style="margin:4px 0 14px">단지별로 자세히 쓰기 · 임장 보고서${reports.length ? ` ${reports.length}개` : ''}</button>
      <form class="h-form" data-note>
        <div class="h-field"><label for="n-k">동네</label><div class="h-ctl"><select id="n-k">${[...areas].sort((a, b) => st.pins.includes(b.k) - st.pins.includes(a.k)).map(a => `<option value="${a.k}">${esc(a.n1)}</option>`).join('')}</select></div></div>
        <div class="h-field"><label for="n-d">날짜</label><div class="h-ctl"><input id="n-d" type="date" value="${new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10)}"></div></div>
        <div class="h-field full"><label for="n-t">본 단지와 느낀 점</label><textarea id="n-t" rows="3" maxlength="400" placeholder="예: 역에서 8분, 언덕 없음, 호가 14.5억"></textarea></div>
        <button class="h-btn" style="grid-column:1/-1" type="submit">노트 저장</button></form>
      ${st.notes.map(x => `<div class="h-list-row rdy-n"><div><strong>${esc(nm(x.k))}</strong> <small>${esc(x.d.replaceAll('-', '.'))}</small><p>${esc(x.t)}</p></div><button class="circle-button" data-dn="${esc(x.id)}" aria-label="노트 삭제"><svg><use href="#i-trash"/></svg></button></div>`).join('') || '<p class="note">아직 노트가 없어요. 세 번 쌓이면 "가 본 동네"로 체크돼요.</p>'}</div>

    <div class="card"><h3>${esc(C.lessonTitle)}</h3><div class="h-steps">${C.lesson.map(([a, b]) => `<div><strong>${esc(a)}</strong><p class="note" style="margin:2px 0 0">${esc(b)}</p></div>`).join('')}</div></div>
    <p class="source">점검은 스스로 정한 기준을 확인하는 용도예요. 시장 온도 출처: 국토교통부 아파트매매 실거래가, 같은 단지 비교 지수.</p>
  </section>`;
  const $ = q => root.querySelectorAll(q);
  root.querySelector('[data-act="home"]').onclick = () => nav.home();
  root.querySelector('[data-act="road"]').onclick = () => nav.openRoad();
  root.querySelector('[data-rep]').onclick = () => nav.openReports();
  root.querySelector('#maxpay').onchange = e => { const x = +e.target.value; if (x > 0) nav.setReady({ maxPay: x * 1e4 }); };
  $('[data-ck]').forEach(b => (b.onclick = () => nav.setReady({ checks: { ...st.checks, [b.dataset.ck]: !st.checks[b.dataset.ck] } })));
  $('[data-pin]').forEach(b => (b.onclick = () => { const k = b.dataset.pin; if (!st.pins.includes(k) && st.pins.length >= 2) return nav.toast('두 곳까지예요. 하나를 먼저 빼 주세요'); nav.setReady({ pins: st.pins.includes(k) ? st.pins.filter(x => x !== k) : [...st.pins, k] }); }));
  $('[data-dn]').forEach(b => (b.onclick = () => nav.delNote(b.dataset.dn)));
  root.querySelector('[data-note]').onsubmit = e => {
    e.preventDefault(); const t = root.querySelector('#n-t').value.trim(), dt = root.querySelector('#n-d').value;
    if (!t || !dt) return nav.toast('날짜와 느낀 점을 적어 주세요');
    nav.setReady({ notes: [{ id: Date.now().toString(36), k: root.querySelector('#n-k').value, d: dt, t }, ...st.notes] }); nav.toast('노트를 저장했어요');
  };
}
