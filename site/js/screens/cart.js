// 🛒 장바구니 — 쇼핑하듯 담고, 영수증처럼 보고, 나란히 비교
import { tradeUp, affordable } from '../calc/plan.js';
import { won, esc } from '../format.js';
import { printerSound } from '../sfx.js';

let lastPrinted = null; // 같은 영수증을 다시 그릴 땐 출력 효과 생략

export const CART_MAX = 10;
const COMPARE_MAX = 4;

// 집 한 채를 "상품"으로 계산
export function itemCalc(mode, v, it) {
  if (mode === 'tradeup') {
    const r = tradeUp({ ...v, buyPrice: it.price, area: it.area });
    return { price: it.price, extras: r.buy.total - it.price, loan: r.loan, need: r.need, wallet: r.have, gap: r.gap, buy: r.buy, sell: r.sell, extra: r.extra };
  }
  const t = affordable({ ...v, targetPrice: it.price, area: it.area }).target;
  return { price: it.price, extras: t.buy.total - it.price, loan: t.loan, need: t.buy.total - t.loan.amount, wallet: v.cash + (v.extraCash || 0), gap: t.gap, buy: t.buy, cash: v.cash, extra: v.extraCash || 0 };
}

const tags = it => [
  it.walk != null && it.walk <= 5 ? '🚇 역세권' : '',
  it.households >= 1000 ? '🏢 대단지' : '',
  it.year && 2026 - it.year <= 10 ? '✨ 신축' : '',
].filter(Boolean).map(t => `<i>${t}</i>`).join('');

const R = (label, val, cls = '') => `<div class="r-row ${cls}"><span>${label}</span><b>${val}</b></div>`;
const plus = v => won(v);
const minus = v => (v ? '−' + won(v) : '0원');

function receipt(mode, v, it, c) {
  const b = c.buy, t = b.tax, ok = c.gap >= 0;
  const now = new Date();
  const stamp = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
  const wallet = mode === 'tradeup'
    ? [R('팔 집 매도가', plus(c.sell.sale)),
       c.sell.deposit ? R('　전세 보증금 반환', minus(c.sell.deposit), 'sub') : '',
       c.sell.debt ? R('　묶인 대출 상환', minus(c.sell.debt), 'sub') : '',
       R('　매도 중개보수', minus(c.sell.broker), 'sub'),
       R(`　양도세 (${c.sell.cgt.mode})`, minus(c.sell.cgt.tax), 'sub'),
       c.extra ? R('보탤 돈', plus(c.extra)) : ''].join('')
    : [R('모은 돈', plus(c.cash)), c.extra ? R('보탤 돈', plus(c.extra)) : ''].join('');

  return `<div class="receipt" data-key="${esc(it.id)}|${Math.round(c.gap)}">
    <p class="r-shop">헬로! 내집마련 마트</p>
    <p class="r-meta">${stamp} · 장바구니 영수증 · 참고용</p>
    <p class="r-sec">구매 품목</p>
    ${R(`${esc(it.name)} ${it.area}㎡`, plus(c.price), 'item')}
    <p class="r-sec">부대비용</p>
    ${R(`취득세 ${(t.rate * 100).toFixed(2)}%`, plus(t.main))}
    ${R('지방교육세', plus(t.edu))}
    ${t.rural ? R('농어촌특별세', plus(t.rural)) : ''}
    ${R('중개보수 (부가세 포함)', plus(b.broker))}
    ${v.legal ? R('법무사·채권 할인', plus(v.legal)) : ''}
    ${v.moving ? R('이사·입주청소', plus(v.moving)) : ''}
    ${v.interior ? R('인테리어', plus(v.interior)) : ''}
    ${R('합계', plus(b.total), 'tot')}
    <p class="r-sec">결제</p>
    ${R(`주택담보대출 (${v.years}년 할부)`, minus(c.loan.amount), 'disc')}
    ${R('지금 낼 현금', plus(c.need), 'tot')}
    <p class="r-sec">${mode === 'tradeup' ? '내 지갑 (팔 집에서 나오는 돈)' : '내 지갑'}</p>
    ${wallet}
    ${R('쓸 수 있는 돈', plus(c.wallet), 'tot')}
    <div class="r-res ${ok ? 'g' : 'b'}">${ok ? `🎉 결제 가능! ${won(c.gap)} 남아요` : `😅 ${won(-c.gap)} 모자라요`}</div>
    <p class="r-note">할부금 월 ${won(c.loan.monthly)} × ${v.years * 12}개월 · 금리 ${v.ratePct}%</p>
    <div class="barcode" aria-hidden="true"></div>
    <p class="r-meta">세금은 세무사, 대출은 은행에서 꼭 확인하세요</p>
  </div>`;
}

export function renderCart(root, { mode, values: v, cart, sel, tab }, nav) {
  if (!cart.length) {
    root.innerHTML = `<section class="screen cart">
      <h2>🛒 장바구니</h2>
      <div class="empty card"><p class="big-emoji">🛒</p><p>아직 담은 집이 없어요.</p>
        <p class="note">지도에서 마음에 드는 집을 가볍게 담아 보세요. 담는 건 공짜예요.</p>
        <button class="primary" data-act="shop">🗺 집 구경하러 가기</button></div>
    </section>`;
    root.querySelector('[data-act="shop"]').onclick = () => nav.openMap(false);
    return;
  }

  const items = cart.map(it => ({ it, c: itemCalc(mode, v, it) }));
  const cur = items.find(x => x.it.id === sel) || items[0];
  const checked = items.filter(x => x.it.cmp).slice(0, COMPARE_MAX);

  const cards = items.map(({ it, c }) => `
    <div class="pcard ${it.id === cur.it.id ? 'sel' : ''}" data-pick="${esc(it.id)}">
      <div class="p-thumb ${c.gap >= 0 ? 'g' : 'b'}">${it.area >= 84 ? '🏠' : '🏡'}<small>${it.area}㎡</small></div>
      <div class="p-body">
        <b class="p-name">${esc(it.name)}</b>
        <div class="p-tags">${tags(it)}</div>
        <p class="p-price">${won(c.price)}</p>
        <p class="p-month">월 ${won(c.loan.monthly)} 할부 · <span class="${c.gap >= 0 ? 'g' : 'b'}">${c.gap >= 0 ? `${won(c.gap)} 여유` : `${won(-c.gap)} 부족`}</span></p>
      </div>
      <div class="p-side">
        <label class="cmpbox"><input type="checkbox" data-cmp="${esc(it.id)}" ${it.cmp ? 'checked' : ''}><span>비교</span></label>
        <button class="x" data-del="${esc(it.id)}" aria-label="빼기">✕</button>
      </div>
    </div>`).join('');

  const th = checked.map(({ it }) => `<th>${esc(it.name)}</th>`).join('');
  const line = (label, f) => `<tr><td>${label}</td>${checked.map(x => `<td>${f(x)}</td>`).join('')}</tr>`;
  const table = checked.length >= 2 ? `<div class="scroll"><table class="cmp"><thead><tr><th></th>${th}</tr></thead><tbody>
      ${line('상품 금액', x => won(x.c.price))}
      ${line('배송비', x => won(x.c.extras))}
      ${line('할부(대출)', x => won(x.c.loan.amount))}
      ${line('월 할부금', x => won(x.c.loan.monthly))}
      ${line('지금 낼 현금', x => won(x.c.need))}
      ${line('여유/부족', x => `<b class="${x.c.gap >= 0 ? 'g' : 'b'}">${x.c.gap >= 0 ? '+' : '−'}${won(Math.abs(x.c.gap))}</b>`)}
      ${line('특징', x => tags(x.it).replace(/<\/?i>/g, ' ') || '—')}
    </tbody></table></div>` : '<p class="note center">비교 체크를 2개 이상 켜면 나란히 볼 수 있어요.</p>';

  const okCount = items.filter(x => x.c.gap >= 0).length;

  root.innerHTML = `
    <section class="screen cart">
      <h2>🛒 장바구니 <span class="count">${cart.length}</span></h2>
      <p class="lead">${okCount ? `지금 바로 결제 가능한 집 <b>${okCount}</b>채` : '아직 결제 가능한 집은 없어요. 꿈은 담아 둬도 돼요 ✨'}</p>
      <div class="seg tabs">${[['list', '담은 집'], ['cmp', `비교 ${checked.length}`]].map(([k, t]) => `<button class="${tab === k ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>
      ${tab === 'cmp' ? `<div class="card">${table}</div>` : `<div class="plist">${cards}</div>
      <div class="printer"><div class="slot"><span>헬로! POS</span><i class="led"></i><button class="reprint" data-act="print">🧾 출력</button></div>
        <div class="paper-win">${receipt(mode, v, cur.it, cur.c)}</div></div>
      <div class="duo"><button class="primary deco" data-act="save">📅 이 집 D-day</button>
      <button class="ghost deco" data-act="room">🛋 꾸며 보기</button></div>`}
      <div class="actions col">
        <button class="ghost" data-act="shop">🗺 더 구경하기</button>
        <button class="ghost" data-act="edit">내 지갑·대출 조건 고치기</button>
      </div>
    </section>`;

  const rc = root.querySelector('.receipt');
  const print = sound => {
    if (!rc) return;
    rc.classList.remove('printing'); void rc.offsetWidth; rc.classList.add('printing');
    root.querySelector('.printer').classList.add('busy');
    setTimeout(() => root.querySelector('.printer')?.classList.remove('busy'), 2100);
    if (sound) printerSound(2000, 22);
    lastPrinted = rc.dataset.key;
  };
  if (rc && rc.dataset.key !== lastPrinted) print(nav.lastTap());
  root.querySelector('[data-act="print"]')?.addEventListener('click', () => print(true));
  root.querySelector('[data-act="room"]')?.addEventListener('click', () => nav.openRoom(cur.it.id));
  root.querySelector('[data-act="save"]')?.addEventListener('click', () => { nav.pickCart(cur.it.id); nav.openSave(); });

  root.querySelectorAll('[data-pick]').forEach(el => el.addEventListener('click', e => {
    if (e.target.closest('[data-cmp],[data-del],.cmpbox')) return;
    nav.pickCart(el.dataset.pick);
  }));
  root.querySelectorAll('[data-cmp]').forEach(el => (el.onchange = () => nav.toggleCmp(el.dataset.cmp)));
  root.querySelectorAll('[data-del]').forEach(el => (el.onclick = () => nav.removeCart(el.dataset.del)));
  root.querySelectorAll('[data-tab]').forEach(el => (el.onclick = () => nav.cartTab(el.dataset.tab)));
  root.querySelector('[data-act="shop"]').onclick = () => nav.openMap(false);
  root.querySelector('[data-act="edit"]').onclick = () => nav.edit();
}
