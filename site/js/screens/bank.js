// 🏦 은행 상담 롤플레잉 — 창구 직원과 대화하며 내 대출 한도 알아보기
import { won, esc } from '../format.js';
import { MAN } from '../rules-2026.js';
import { loanLimit } from '../calc/loan.js';
import { person, cast } from '../chars.js';
import { popSound } from '../sfx.js';

let typer = null;

function teller() {
  return `<svg class="teller" viewBox="0 0 360 200" aria-hidden="true">
    <defs><linearGradient id="bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3F4FF"/><stop offset="1" stop-color="#FFF6DA"/></linearGradient></defs>
    <rect width="360" height="200" fill="url(#bk)"/>
    <rect x="20" y="20" width="110" height="60" rx="8" fill="#fff" opacity=".8"/><text x="75" y="46" text-anchor="middle" font-size="13" font-weight="700" fill="#4A6FB5" font-family="IBM Plex Sans KR,sans-serif">헬로은행</text>
    <text x="75" y="66" text-anchor="middle" font-size="10" fill="#6B7A99" font-family="IBM Plex Sans KR,sans-serif">주택담보대출 상담</text>
    <rect x="250" y="28" width="80" height="36" rx="6" fill="#4A6FB5"/><text x="290" y="52" text-anchor="middle" font-size="16" font-weight="700" fill="#FFE58A" font-family="IBM Plex Mono,monospace">No.07</text>
    <g>${person(180, 92, 1.6, { shirt: '#4A6FB5', hair: '#3A2A20', long: true })}</g>
    <rect x="166" y="114" width="28" height="10" rx="3" fill="#fff"/>
    <rect x="0" y="150" width="360" height="50" fill="#C99A6B"/><rect x="0" y="146" width="360" height="8" fill="#E0B07E"/>
    <rect x="120" y="128" width="40" height="22" rx="3" fill="#F4F1E8"/><rect x="200" y="132" width="34" height="18" rx="3" fill="#2E3A55"/>
  </svg>`;
}

// 대화 흐름: say(ctx) 대사, opts 선택지 [라벨, 상태 변경]
const SCRIPT = [
  { say: c => `안녕하세요, 헬로은행입니다 😊 주택담보대출 상담이시죠? 어떤 집을 보고 계세요?`,
    opts: c => [[`${won(c.price)}짜리 ${c.area}㎡예요`, {}]] },
  { say: c => c.mode === 'tradeup'
      ? '지금 집이 한 채 있으시네요. 그럼 새 집 대출이 나간 뒤 6개월 안에 기존 집을 처분하겠다는 약정을 쓰셔야 해요.'
      : '혹시 본인이나 배우자분이 예전에 집을 가져 본 적 있으세요?',
    opts: c => c.mode === 'tradeup' ? [['네, 팔 계획이에요', { first: false }]]
      : [['아니요, 처음이에요', { first: true }], ['예전에 있었어요', { first: false }]] },
  { say: c => c.first
      ? `생애최초시면 집값의 70%까지 볼 수 있어요. 다만 수도권은 대출 상한이 있어서 15억 이하 집은 최대 6억이에요.`
      : `서울은 규제지역이라 집값의 40%까지예요. 그리고 15억 이하 집은 최대 6억, 15억이 넘으면 4억까지만 돼요.`,
    opts: () => [['알겠어요', {}]] },
  { say: c => `소득은 어떻게 되세요? 원천징수영수증으로 확인할게요. 연 ${won(c.income)} 맞으시죠?`,
    opts: () => [['네, 맞아요', {}]] },
  { say: () => '다른 대출이 있으세요? 신용대출이나 자동차 할부 같은 거요.',
    opts: () => [['없어요', { other: 0 }], ['신용대출 월 30만쯤', { other: 30 * MAN * 12 }], ['자동차 할부 월 50만쯤', { other: 50 * MAN * 12 }]] },
  { say: c => c.other
      ? `그 상환액도 소득 대비로 같이 계산돼요(DSR 40%). 잔금 전에 정리하시면 한도가 늘 수 있어요.`
      : `좋아요! 다른 빚이 없으면 한도 계산이 훨씬 유리해요.`,
    opts: () => [['금리는 어떻게 골라요?', {}]] },
  { say: () => `금리는 변동, 5년 주기형, 고정이 있어요. 심사할 때는 앞으로 금리가 오를 걸 대비해서 수도권은 금리를 더 얹어서(스트레스 DSR) 계산해요. 주기형·고정은 덜 얹혀서 한도가 조금 나을 수 있어요.`,
    opts: () => [['변동으로 할게요', { rate: 'var' }], ['5년 주기형으로', { rate: 'mix' }], ['고정이 마음 편해요', { rate: 'fix' }]] },
  { say: () => '만기는요? 길수록 매달 내는 돈이 줄고 한도도 늘지만, 이자는 더 많이 내요.',
    opts: () => [['30년', { years: 30 }], ['40년', { years: 40 }]] },
];

export function renderBank(root, { ctx, step }, nav) {
  clearInterval(typer);
  if (step >= SCRIPT.length) return renderResult(root, ctx, nav);
  const node = SCRIPT[step];
  const text = node.say(ctx);
  root.innerHTML = `
    <section class="screen bank">
      <p class="crumb">🏦 은행 상담 롤플레잉 · ${step + 1}/${SCRIPT.length + 1}</p>
      <div class="bank-stage">${teller()}</div>
      <div class="dialog bank-d"><small>상담원</small><p data-line></p></div>
      <div class="opts">${node.opts(ctx).map(([label], i) => `<button class="opt" data-o="${i}">${esc(label)}</button>`).join('')}</div>
      <div class="me-row">${cast(ctx.who, { happy: false, w: 70 })}<span>나</span></div>
    </section>`;
  const el = root.querySelector('[data-line]'); let k = 0;
  typer = setInterval(() => { el.textContent = text.slice(0, ++k); if (k >= text.length) clearInterval(typer); }, 28);
  root.querySelector('.bank-d').onclick = () => { clearInterval(typer); el.textContent = text; };
  root.querySelectorAll('[data-o]').forEach(b => (b.onclick = () => {
    popSound(); const [, patch] = node.opts(ctx)[+b.dataset.o]; nav.bankNext(patch);
  }));
}

function renderResult(root, c, nav) {
  const rate = c.ratePct + (c.rate === 'var' ? 0.2 : c.rate === 'fix' ? 0.3 : 0);
  const loan = loanLimit({ price: c.price, income: c.income, existingAnnual: c.other || 0, ratePct: rate, years: c.years || 30, firstHome: !!c.first });
  const bind = loan.locks.find(l => l.key === loan.binding);
  const why = { ltv: '집값 대비 비율(LTV)', cap: '집값별 대출 상한', dsr: '소득 대비 상환 부담(DSR)' }[loan.binding] || '';
  const tip = loan.binding === 'dsr'
    ? (c.other ? '다른 대출을 먼저 갚으면 한도가 늘어요.' : '만기를 늘리거나 부부 소득을 합치면 한도가 늘 수 있어요.')
    : '이 한도는 소득을 늘려도 더 안 올라가요. 모자란 돈은 내 돈으로 채워야 해요.';
  root.innerHTML = `
    <section class="screen bank">
      <p class="crumb">🏦 은행 상담 롤플레잉 · 결과</p>
      <div class="bank-stage">${teller()}</div>
      <div class="dialog bank-d"><small>상담원</small><p>고객님 예상 한도는 <b>${won(loan.amount)}</b>이에요. <b>${why}</b>에 걸렸어요. ${tip}</p></div>
      <div class="card">
        <div class="b-top"><span>예상 한도</span><b>${won(loan.amount)}</b></div>
        <ul class="locks">${loan.locks.map(l => `<li class="${l.key === loan.binding ? 'on' : ''}"><span>${l.key === loan.binding ? '🔒' : '🔓'} ${esc(l.label)}</span><b>${won(l.amount)}</b></li>`).join('')}</ul>
        <p class="big-line">월 상환 <b>${won(loan.monthly)}</b> · 금리 ${rate.toFixed(1)}% · ${c.years || 30}년 (예시 금리)</p>
      </div>
      <div class="card"><h3>📄 챙겨 갈 서류</h3><ul class="docs">
        <li>신분증 · 주민등록등본 · 가족관계증명서</li>
        <li>소득 증빙: 원천징수영수증(직장인) / 소득금액증명원(사업자)</li>
        <li>재직증명서 또는 사업자등록증</li>
        <li>매매계약서 · 토지거래허가증 (허가 후)</li>
        <li>등기부등본 (은행에서 확인하기도 해요)</li></ul></div>
      <div class="card"><h3>⚠️ 대출 조건</h3><ul class="docs">
        <li>수도권·규제지역 주담대는 원칙적으로 6개월 안에 전입해야 해요 (토지거래허가 대상 주택은 허가의 실거주 의무로 대신)</li>
        ${c.mode === 'tradeup' ? '<li>1주택자는 기존 집을 6개월 안에 처분하겠다는 약정이 붙어요</li>' : ''}
        <li>은행 2~3곳에 받아 보고 금리·한도를 비교하세요. 같은 날 같은 사람도 은행마다 달라요</li></ul></div>
      <div class="actions col">
        <button class="primary" data-act="done">✅ 상담 끝! 여정으로</button>
        <button class="ghost" data-act="again">다른 선택으로 다시 상담</button>
      </div>
      <p class="fine">게임용 시뮬레이션이에요. 실제 한도·금리는 은행 심사로 정해져요.</p>
    </section>`;
  nav.markBank();
  root.querySelector('[data-act="done"]').onclick = () => nav.journey();
  root.querySelector('[data-act="again"]').onclick = () => nav.openBank();
}
