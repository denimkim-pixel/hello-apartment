// 🌤 쉬운 시장 보기 — 한 줄 결론 + 지표 5개 (공개판)
import { temperature } from '../calc/goal.js';
import { load, series, PHASE } from './cycle.js';
import { perch } from '../mascot.js';
import { extraCards } from './extra.js';
import { EXTRA, NEWS } from '../data/extra.js';

const REG = { seoul: '서울', gyeonggi: '경기', incheon: '인천' };
const SAY = { up1: '집값도 거래도 늘었어요', up2: '집값은 올랐지만 거래는 줄었어요', top: '집값은 멈췄고 거래는 줄었어요', down: '집값도 거래도 줄었어요', bot1: '집값은 내렸지만 거래는 늘었어요', bot2: '집값은 멈췄고 거래는 늘었어요' };
const p1 = v => `${Math.abs(v * 100).toFixed(1)}%`;
export async function summary(reg = 'seoul') {
  const d = await load(); if (!d) return null;
  const n = series(d, reg).at(-1), ph = PHASE[n.ph];
  return { icon: ph[0], title: `${+n.m.slice(5)}월까지 ${SAY[n.ph]}`, text: `6개월 동안 값은 ${p1(n.pc)} ${n.pc >= 0 ? '오르고' : '내리고'} 거래는 ${p1(n.vc)} ${n.vc >= 0 ? '늘었어요' : '줄었어요'} (${n.m.replace('-', '년 ')}월까지)` };
}
export async function renderEasy(root, { reg = 'seoul' }, nav, tabs) {
  const s = await summary(reg), cyc = await load(), T = cyc ? temperature(cyc, reg) : null;
  root.innerHTML = `<section class="screen easy">${perch('<h1>지금 시장은?</h1><p>어려운 지표를 쉬운 말로 풀었어요</p>', 'market')}${tabs}
    <div class="seg rtabs">${Object.entries(REG).map(([k, l]) => `<button class="${k === reg ? 'on' : ''}" data-reg="${k}">${l}</button>`).join('')}</div>
    ${s ? `<div class="card ez"><p>${REG[reg]} 아파트</p><h2>${s.icon} ${s.title}</h2><p>${s.text}</p>${reg === 'seoul' ? `<p class="ez-news">${NEWS.text} <small>(${NEWS.src})</small></p>` : ''}<p class="note">지나온 흐름이에요. 앞으로 오를지 내릴지를 알려 주지는 않아요.</p></div>` : '<p class="note center">시장 자료를 불러오지 못했어요.</p>'}
    ${T ? `<div class="card"><h3>시장 온도</h3><p class="rdy-t">${T.now.cold ? '차가워요' : T.now.dd > -0.03 ? '고점 부근이에요' : '중간이에요'}</p><div class="h-grid2"><div class="h-metric"><small>앞선 고점보다</small><strong>${Math.round(T.now.dd * 100)}%</strong></div><div class="h-metric"><small>거래량 (평소의)</small><strong>${Math.round(T.now.v * 100)}%</strong></div></div><p class="note">${T.now.m.replace('-', '년 ')}월 기준. 값이 고점보다 10% 넘게 내리고 거래가 평소의 60% 아래면 차갑다고 봐요. 2018년 뒤로 그런 달은 ${T.cold}개월이었어요.</p></div>` : ''}
    <div class="card"><h3>다섯 가지만 보면 돼요</h3>${EXTRA.map(x => `<div class="h-list-row"><b>${x.icon} ${x.ask}</b><p class="ez-l">${x.easy}</p></div>`).join('')}</div>
    <details class="ez-more"><summary>숫자로 자세히 보기</summary>${extraCards()}</details>
    <p class="source">집값과 거래: 국토교통부 아파트매매 실거래가, 같은 단지끼리 비교</p></section>`;
  root.querySelectorAll('[data-reg]').forEach(b => (b.onclick = () => nav.setReg(b.dataset.reg)));
}
