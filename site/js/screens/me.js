// 🙋 내 갈아타기 판 — 내 집·숫자·시나리오·관심 단지·일정을 한 화면에
import { SCENARIOS, saleNet, scenarioMax, scenarioBuy } from '../calc/me.js';
import { COMPLEXES } from '../data/homes.js';
import { won, esc } from '../format.js';
import { EOK } from '../rules-2026.js';

const FIELDS = [
  ['sellPrice', '개봉 예상 매도가', '억'],
  ['jeonse', '돌려줄 전세금', '억'],
  ['secured', '튼튼론 잔액 (개봉 담보)', '억'],
  ['stocks', '주식에서 넣을 돈', '억'],
  ['gym', '체육관 매도 + 보증금', '억'],
  ['income', '내 연소득 (대출 심사용)', '만'],
  ['sibCash', '동생이 넣을 돈', '억'],
  ['sibIncome', '동생 연소득', '만'],
];
const toIn = (v, u) => (u === '억' ? +(v / EOK).toFixed(2) : Math.round(v / 1e4));
const fromIn = (x, u) => (u === '억' ? x * EOK : x * 1e4);

export function findWatch(ME) {
  return ME.watch.map(([n, d, memo]) => ({ c: COMPLEXES.find(x => x.name === n && x.dong === d), n, memo })).filter(w => w.c);
}

export function renderMe(root, { ME, v, scn }, nav) {
  const s = saleNet(v);
  const active = SCENARIOS.find(x => x.id === scn);
  const need = new Set(ME.need || []);

  const cards = SCENARIOS.map(sc => {
    const cash = sc.cash(v);
    let main;
    if (sc.region) {
      const max = scenarioMax(sc, v);
      const b = scenarioBuy(sc, v, max, sc.size);
      main = `<div class="sc-num"><span>${sc.size}㎡ 기준 살 수 있는 집값</span><b>${won(max)}</b>
        <small>현금 ${won(cash)} + 대출 ${won(b.loan)} − 부대비용 ${won(b.costs)}</small></div>
        <button class="${sc.id === scn ? 'primary' : 'ghost'} sc-go" data-scn="${sc.id}">🗺 ${sc.region === 'seoul' ? '서울' : '인천'} 지도에서 보기</button>`;
    } else {
      const back = ME.home.jeonseNow || v.jeonse, lack = back - cash;
      main = `<div class="sc-num"><span>필요한 현금 (전세금 반환)</span><b>${won(back)}</b>
        <small>${lack > 0 ? `주식 넣을 돈보다 ${won(lack)} 더 필요` : '주식 넣을 돈으로 가능'}</small></div>`;
    }
    return `<div class="card sc ${sc.id === scn ? 'on' : ''}">
      <div class="sc-head"><span class="sc-ic">${sc.icon}</span><div><b>${sc.title}</b><small>${sc.when}</small></div></div>
      ${main}
      <ul class="pc">${sc.pros.map(t => `<li class="p">${esc(t)}</li>`).join('')}${sc.cons.map(t => `<li class="c">${esc(t)}</li>`).join('')}</ul>
    </div>`;
  }).join('');

  const budget = active && active.region ? scenarioMax(active, v) : null;
  const watch = findWatch(ME).map(({ c, memo }) => {
    const size = c.price[59] != null && (!active || active.size === 59 || c.price[84] == null) ? 59 : 84;
    const p = c.price[size];
    const f = budget == null ? '' : p <= budget ? 'in' : p <= budget * 1.1 ? 'near' : 'out';
    return `<div class="w-row ${f}" data-cx="${c.id}" data-size="${size}" role="button" tabindex="0">
      <div><b>${esc(c.name)}</b><small>${esc(c.dong)} · ${c.year}년 · ${size}㎡${memo ? ' · ' + esc(memo) : ''}</small></div>
      <div class="w-p"><b>${won(p)}</b>${budget != null ? `<em>${p <= budget ? `${won(budget - p)} 여유` : `${won(p - budget)} 부족`}</em>` : ''}</div></div>`;
  }).join('');

  root.innerHTML = `
    <section class="screen me">
      <h2>🙋 ${esc(ME.name)} 갈아타기 판</h2>

      <div class="card mine">
        <h3>🏢 지금 내 집</h3>
        <div class="mine-top"><b>${esc(ME.home.name)}</b><span>${ME.home.area}㎡ · 최근 실거래 ${won(ME.home.lastDeal)} (${ME.home.lastDealYm})</span></div>
        ${ME.home.note ? `<p class="note">${esc(ME.home.note)}</p>` : ''}
        <div class="sale">
          <div><span>팔면</span><b>${won(v.sellPrice)}</b></div><i>−</i>
          <div><span>전세금</span><b>${won(v.jeonse)}</b></div><i>−</i>
          <div><span>튼튼론</span><b>${v.secured ? won(v.secured) : '?'}</b></div><i>=</i>
          <div class="res"><span>손에 남는 돈</span><b>${won(s.net)}</b></div>
        </div>
        <p class="note">중개보수 ${won(s.fee)} 뺐어요 · 1주택 비과세 가정${s.overTax ? ' · 12억 넘는 부분은 양도세가 있어요' : ''}${v.sellPrice > ME.home.lastDeal * 1.1 ? ` · 최근 실거래(${won(ME.home.lastDeal)})보다 높게 잡혀 있어요` : ''}</p>
      </div>

      <details class="card nums" ${need.size ? 'open' : ''}>
        <summary>✏️ 내 숫자 고치기 ${need.size ? '<em>가정값 있음</em>' : ''}</summary>
        <div class="fields">${FIELDS.map(([k, label, u]) => `<label class="${need.has(k) ? 'need' : ''}"><span>${label}${need.has(k) ? ' <i>확인</i>' : ''}</span>
          <div><input type="number" inputmode="decimal" step="${u === '억' ? '0.1' : '100'}" value="${toIn(v[k], u)}" data-k="${k}" data-u="${u}"><em>${u === '억' ? '억' : '만원'}</em></div></label>`).join('')}</div>
        <p class="note">"확인" 표시는 제가 가정한 값이에요. 실제 숫자로 바꾸면 아래가 다 다시 계산돼요.</p>
      </details>

      <button class="ghost allbtn" data-act="cycle">🔄 지금 시장은 어디쯤? · 시장 사이클 보기</button>
      <h3 class="sec">🧭 갈아타기 시나리오</h3>
      ${cards}
      <p class="note">대출은 금리 4.5%·30년, 서울은 규제지역(LTV 40%·15억 이하 6억 한도·DSR 40%) 기준 · 인천 2주택은 LTV 60% 가정 · 세금·대출은 세무사·은행 확인 필수</p>

      <div class="card"><h3>⭐ 관심 단지 ${active && budget ? `<small>· ${esc(active.title)} 예산 ${won(budget)} 기준</small>` : ''}</h3>
        <div class="wlist">${watch}</div></div>

      <div class="card"><h3>📅 내 일정</h3>
        <ol class="tl">${ME.dates.map(([d, t]) => `<li><b>${d.replace('-', '.')}</b><span>${esc(t)}</span></li>`).join('')}</ol></div>

      <p class="center"><button class="link" data-act="game">일반용 7단계 여정 보기 ›</button></p>
    </section>`;

  root.querySelectorAll('[data-k]').forEach(i => (i.onchange = () => nav.setMe(i.dataset.k, fromIn(+i.value || 0, i.dataset.u))));
  root.querySelectorAll('[data-scn]').forEach(b => (b.onclick = () => nav.useScenario(b.dataset.scn)));
  root.querySelectorAll('[data-cx]').forEach(r => (r.onclick = () => nav.openWatch(r.dataset.cx, +r.dataset.size)));
  root.querySelector('[data-act="cycle"]').onclick = () => nav.openCycle();
  root.querySelector('[data-act="game"]').onclick = () => nav.journey();
}
