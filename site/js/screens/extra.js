// 🧩 시장 지표 카드 5개 (전세가율·입주·미분양·부담·대출)
import { EXTRA, EXTRA_CHECKED } from '../data/extra.js';

const bars = b => { const mx = Math.max(...b.map(x => x[1]));
  return `<div class="ex-bars">${b.map(([y, v], i) => `<div><b>${(v / 1e4).toFixed(1)}만</b><i style="height:${Math.round(v / mx * 70)}px" class="${i === b.length - 1 ? 'on' : ''}"></i><span>${y}</span></div>`).join('')}</div>`; };
export function extraCards() {
  return `${EXTRA.map(x => `<div class="card ex">
      <h3>${x.icon} ${x.name} <small>${x.ask}</small></h3>
      <div class="ex-n"><span>${x.bigLabel}</span><strong>${x.big}</strong><small>${x.sub}</small></div>
      ${x.bars ? bars(x.bars) : ''}
      <p class="ex-e">${x.easy}</p>
      <details><summary>어떻게 읽나요?</summary><p>${x.how}</p></details>
      <p class="note">${x.asOf} · ${x.src}</p></div>`).join('')}
    <p class="source">위 5개는 발표 자료를 보고 직접 옮긴 숫자예요(${EXTRA_CHECKED.replaceAll('-', '.')} 확인). 자동으로 바뀌지 않아요.</p>`;
}
