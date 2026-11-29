// ✍️ 사기 / 🏡 입주 — 날짜 두 개로 마감일 자동 계산되는 체크리스트
import { BUY, MOVE, fmt } from '../data/procedures.js';
import { esc } from '../format.js';
import { popSound } from '../sfx.js';

const META = {
  buy: { emoji: '✍️', title: '사기', lead: '서울 아파트는 허가를 먼저 받고 계약해요. 날짜 두 개만 넣으면 마감일을 계산해 드려요.', list: BUY },
  move: { emoji: '🏡', title: '입주', lead: '신고 기한과 실거주 의무를 놓치지 않게 챙겨요.', list: MOVE },
};

export function renderChecklist(root, { kind, dates, checks, mode }, nav) {
  const m = META[kind];
  const items = m.list.filter(s => !s.tradeup || mode === 'tradeup');
  const done = items.filter(s => checks[s.id]).length;
  const today = new Date(); today.setHours(0, 0, 0, 0);

  const rows = items.map((s, i) => {
    const w = s.at(dates);
    const soon = w && w[1] && (w[1] - today) / 864e5;
    const tag = !w ? '' : `<span class="due ${soon != null && soon < 0 && !checks[s.id] ? 'late' : soon != null && soon < 14 ? 'near' : ''}">${esc(w[0])}${w[1] ? ' · ' + fmt(w[1]) : ''}</span>`;
    return `<li class="${checks[s.id] ? 'ok' : ''} ${s.title.startsWith('⚠️') ? 'warn' : ''}">
      <label><input type="checkbox" data-ck="${s.id}" ${checks[s.id] ? 'checked' : ''}><i>${i + 1}</i></label>
      <div><b>${esc(s.title)}</b>${tag}<p>${esc(s.desc)}</p></div></li>`;
  }).join('');

  root.innerHTML = `
    <section class="screen check">
      <h2>${m.emoji} ${m.title} <span class="count">${done}/${items.length}</span></h2>
      <p class="lead">${m.lead}</p>
      <div class="card dates">
        <label class="srow"><span>🏛 토지거래허가 신청일</span><input type="date" data-d="permit" value="${esc(dates.permit || '')}"></label>
        <label class="srow"><span>🔑 잔금일 (입주일)</span><input type="date" data-d="close" value="${esc(dates.close || '')}"></label>
      </div>
      <div class="prog"><i style="width:${Math.round(done / items.length * 100)}%"></i></div>
      <ol class="steps">${rows}</ol>
      <p class="fine">서울 아파트(토지거래허가구역·규제지역) 기준 참고용이에요 · 규칙이 자주 바뀌니 구청·은행·법무사에게 꼭 확인하세요.</p>
    </section>`;

  root.querySelectorAll('[data-d]').forEach(el => (el.onchange = () => nav.setDates({ [el.dataset.d]: el.value })));
  root.querySelectorAll('[data-ck]').forEach(el => (el.onchange = () => { if (el.checked) popSound(); nav.setCheck(el.dataset.ck, el.checked); }));
}
