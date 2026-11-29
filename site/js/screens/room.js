// 🛋 집 꾸미기 — 템플릿 평면도 쿼터뷰(아이소메트릭)
import { won, esc } from '../format.js';
import { MAN } from '../rules-2026.js';
import { popSound } from '../sfx.js';

const TW = 34, TH = 17, ZH = 17; // 타일 가로·세로, 높이 1칸

// 템플릿 평면도 (실제 단지 평면 아님) [이름, x, y, w, d, 바닥색]
const PLANS = {
  59: { w: 12, d: 8, rooms: [
    ['거실', 0, 0, 5, 5, '#F3D9B1'], ['주방', 5, 0, 3, 5, '#E9EEF2'], ['안방', 8, 0, 4, 5, '#E8C9A0'],
    ['작은방', 0, 5, 4, 3, '#EED2AE'], ['욕실', 4, 5, 3, 3, '#CFE6EE'], ['현관', 7, 5, 5, 3, '#D9D4CC']] },
  84: { w: 16, d: 10, rooms: [
    ['거실', 0, 0, 6, 6, '#F3D9B1'], ['주방', 6, 0, 4, 6, '#E9EEF2'], ['안방', 10, 0, 6, 6, '#E8C9A0'],
    ['작은방1', 0, 6, 5, 4, '#EED2AE'], ['작은방2', 5, 6, 4, 4, '#F0DDBF'], ['욕실', 9, 6, 3, 4, '#CFE6EE'], ['현관', 12, 6, 4, 4, '#D9D4CC']] },
};

// 가구 카탈로그 (가격은 예시) [종류, 이름, 이모지, w, d, h, 색, 가격(만원)]
export const CATALOG = [
  ['sofa', '소파', '🛋', 3, 1, 1, '#7FA7E0', 120], ['bed', '침대', '🛏', 2, 3, 1, '#F2A7B5', 90],
  ['table', '식탁', '🍽', 2, 1, 1, '#C99A6B', 60], ['tv', 'TV장', '📺', 2, 1, 1, '#5B6478', 45],
  ['desk', '책상', '💻', 2, 1, 1, '#B98D63', 25], ['closet', '옷장', '🚪', 2, 1, 3, '#E7D3B5', 80],
  ['fridge', '냉장고', '🧊', 1, 1, 3, '#DDE6EE', 150], ['shelf', '책장', '📚', 1, 2, 3, '#C79B6E', 15],
  ['rug', '러그', '🟫', 3, 2, 0, '#9FD3B6', 20], ['plant', '화분', '🪴', 1, 1, 2, '#6CC08B', 5],
  ['lamp', '조명', '💡', 1, 1, 2, '#FFE58A', 10], ['chair', '안락의자', '🪑', 1, 1, 1, '#F0B37E', 35],
].map(([kind, name, emoji, w, d, h, color, price]) => ({ kind, name, emoji, w, d, h, color, price }));
const byKind = k => CATALOG.find(c => c.kind === k);

const P = (x, y, z = 0) => [(x - y) * TW / 2, (x + y) * TH / 2 - z * ZH];
const pts = arr => arr.map(([x, y, z]) => P(x, y, z).map(n => n.toFixed(1)).join(',')).join(' ');

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}

// 둥근 상자: 같은 색 굵은 테두리 + round join 으로 모서리를 뭉툭하게
function box(x, y, z, w, d, h, color, extra = '') {
  const top = [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]];
  const left = [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]];
  const right = [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]];
  const f = (p, c) => `<polygon points="${pts(p)}" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round" ${extra}/>`;
  return (h > 0 ? f(left, shade(color, 0.82)) + f(right, shade(color, 0.68)) : '') + f(top, color);
}

function furniture(it, sel) {
  const c = byKind(it.kind);
  const [w, d] = it.rot ? [c.d, c.w] : [c.w, c.d];
  const { x, y } = it, m = 0.08;
  let g = '';
  switch (it.kind) {
    case 'sofa': g = box(x + m, y + m, 0, w - 2 * m, d - 2 * m, 0.5, c.color) + (it.rot ? box(x + m, y + m, 0.5, 0.3, d - 2 * m, 0.6, c.color) : box(x + m, y + m, 0.5, w - 2 * m, 0.3, 0.6, c.color)); break;
    case 'bed': g = box(x + m, y + m, 0, w - 2 * m, d - 2 * m, 0.45, '#FFFFFF') + box(x + m, y + (it.rot ? m : d * 0.35), 0.45, it.rot ? w * 0.65 : w - 2 * m, it.rot ? d - 2 * m : d * 0.6, 0.12, c.color)
      + (it.rot ? box(x + w * 0.7, y + 0.2, 0.45, 0.45, d - 0.4, 0.2, '#FFF6E0') : box(x + 0.2, y + 0.15, 0.45, w - 0.4, 0.5, 0.2, '#FFF6E0')); break;
    case 'table': case 'desk': g = box(x + m, y + m, 0.75, w - 2 * m, d - 2 * m, 0.15, c.color) + box(x + 0.2, y + d - 0.35, 0, 0.15, 0.15, 0.75, shade(c.color, 0.8)) + box(x + w - 0.35, y + d - 0.35, 0, 0.15, 0.15, 0.75, shade(c.color, 0.8)); break;
    case 'plant': g = box(x + 0.3, y + 0.3, 0, 0.4, 0.4, 0.45, '#D98C5F') + `<circle cx="${P(x + 0.5, y + 0.5, 1.15)[0]}" cy="${P(x + 0.5, y + 0.5, 1.15)[1]}" r="${TW * 0.36}" fill="${c.color}"/>`
      + `<circle cx="${P(x + 0.5, y + 0.5, 1.15)[0] - 5}" cy="${P(x + 0.5, y + 0.5, 1.15)[1] - 5}" r="${TW * 0.14}" fill="#9BE0B0"/>`; break;
    case 'lamp': g = box(x + 0.45, y + 0.45, 0, 0.1, 0.1, 1.5, '#8A8F9C') + `<circle cx="${P(x + 0.5, y + 0.5, 1.75)[0]}" cy="${P(x + 0.5, y + 0.5, 1.75)[1]}" r="${TW * 0.3}" fill="${c.color}"/>`; break;
    case 'rug': g = box(x + m, y + m, 0, w - 2 * m, d - 2 * m, 0.03, c.color); break;
    case 'chair': g = box(x + 0.12, y + 0.12, 0, 0.76, 0.76, 0.45, c.color) + box(x + 0.12, y + 0.12, 0.45, 0.76, 0.2, 0.5, c.color); break;
    default: g = box(x + m, y + m, 0, w - 2 * m, d - 2 * m, c.h, c.color);
  }
  const foot = sel ? `<polygon points="${pts([[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]])}" class="foot"/>` : '';
  return `<g class="fur ${sel ? 'sel' : ''}" data-fid="${it.fid}">${foot}${g}</g>`;
}

function stage(plan, items, selId) {
  // 바닥
  const floors = plan.rooms.map(([n, x, y, w, d, col]) => box(x, y, 0, w, d, 0, col) +
    `<text x="${P(x + w / 2, y + d / 2)[0]}" y="${P(x + w / 2, y + d / 2)[1] + 4}" class="rname" text-anchor="middle">${n}</text>`).join('');
  // 벽: 바깥 뒷벽(높게) + 방 경계(낮게)
  const W = plan.w, D = plan.d, wallH = 2.4, low = 0.35, t = 0.15;
  let walls = box(0, -t, 0, W, t, wallH, '#FFF7EC') + box(-t, 0, 0, t, D, wallH, '#FFF7EC');
  plan.rooms.forEach(([, x, y, w, d]) => {
    if (y > 0) walls += box(x, y - t / 2, 0, w, t, low, '#FFFFFF');
    if (x > 0) walls += box(x - t / 2, y, 0, t, d, low, '#FFFFFF');
  });
  // 창문 (거실 뒷벽)
  walls += `<polygon points="${pts([[1, 0, 0.9], [4, 0, 0.9], [4, 0, 2], [1, 0, 2]])}" fill="#BFE6FF" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/>`;
  const sorted = [...items].sort((a, b) => (a.x + a.y) - (b.x + b.y) || (a.kind === 'rug' ? -1 : 1));
  const furn = sorted.map(it => furniture(it, it.fid === selId)).join('');

  const minX = P(0, D)[0] - 10, maxX = P(W, 0)[0] + 10, minY = P(0, 0, wallH)[1] - 10, maxY = P(W, D)[1] + 12;
  return `<svg class="iso" viewBox="${minX} ${minY} ${maxX - minX} ${maxY - minY}" data-stage>
    <g data-floor>${floors}</g>${walls}${furn}</svg>`;
}

const PREFER = { bed: ['안방', '작은방1', '작은방'], closet: ['안방', '작은방1', '작은방'], desk: ['작은방2', '작은방1', '작은방'],
  fridge: ['주방'], table: ['주방'], shelf: ['작은방2', '작은방1', '거실'] };
const dims = it => { const c = byKind(it.kind); return it.rot ? [c.d, c.w] : [c.w, c.d]; };

// 겹치지 않는 자리 찾기 (러그는 위에 올려도 됨)
function freeSpot(plan, items, c) {
  const rooms = [...plan.rooms].sort((a, b) => {
    const pref = PREFER[c.kind] || ['거실'];
    const ia = pref.indexOf(a[0]), ib = pref.indexOf(b[0]);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  }).filter(r => !['욕실', '현관'].includes(r[0]));
  const solid = items.filter(it => it.kind !== 'rug' || c.kind === 'rug');
  const hit = (x, y) => solid.some(it => {
    const [w, d] = dims(it);
    return x < it.x + w && x + c.w > it.x && y < it.y + d && y + c.d > it.y;
  });
  for (const [, rx, ry, rw, rd] of rooms)
    for (let y = ry; y + c.d <= ry + rd; y++)
      for (let x = rx; x + c.w <= rx + rw; x++)
        if (!hit(x, y)) return { x, y };
  return { x: Math.floor((plan.w - c.w) / 2), y: Math.floor((plan.d - c.d) / 2) };
}

export function roomTotal(items) {
  return items.reduce((s, it) => s + byKind(it.kind).price * MAN, 0);
}

export function renderRoom(root, { item, items, selId, size }, nav) {
  const plan = PLANS[size >= 84 ? 84 : 59];
  const sel = items.find(x => x.fid === selId);
  const total = roomTotal(items);
  const cat = CATALOG.map(c => `<button class="cat" data-kind="${c.kind}"><span>${c.emoji}</span><b>${c.name}</b><em>${c.price}만</em></button>`).join('');

  root.innerHTML = `
    <section class="screen room">
      <p class="crumb"><button class="link" data-act="cart">← 장바구니</button></p>
      <h2>🛋 ${esc(item.name)} 꾸미기</h2>
      <p class="lead">${plan === PLANS[84] ? '84' : '59'}㎡ 템플릿 평면도 · 가구를 고르고 바닥을 톡 눌러 옮겨요</p>
      <div class="stage-wrap">${stage(plan, items, selId)}</div>
      <div class="selbar ${sel ? '' : 'hint'}">${sel
        ? `<span>${byKind(sel.kind).emoji} ${byKind(sel.kind).name} · ${byKind(sel.kind).price}만</span>
           <button data-act="rot">↻ 돌리기</button><button data-act="del">🗑 빼기</button><button data-act="done">✓</button>`
        : '<span>👇 아래에서 가구를 골라 보세요</span>'}</div>
      <div class="catalog">${cat}</div>
      <div class="room-sum card">
        <div class="b-top"><span>인테리어 장바구니 (${items.length}개)</span><b>${won(total)}</b></div>
        <button class="primary" data-act="apply">🧾 영수증 인테리어에 반영</button>
        <p class="note">가구 가격은 예시예요. 반영하면 모든 영수증의 인테리어 항목이 이 금액으로 바뀌어요.</p>
      </div>
      <p class="sample">평면도는 흔한 구조를 본뜬 예시예요. 실제 단지 평면과 달라요.</p>
    </section>`;

  const svg = root.querySelector('[data-stage]');
  svg.addEventListener('click', e => {
    const f = e.target.closest('[data-fid]');
    if (f) { nav.roomSelect(f.dataset.fid); return; }
    if (!sel) return;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const tx = (p.x / (TW / 2) + p.y / (TH / 2)) / 2, ty = (p.y / (TH / 2) - p.x / (TW / 2)) / 2;
    const c = byKind(sel.kind), [w, d] = sel.rot ? [c.d, c.w] : [c.w, c.d];
    const x = Math.max(0, Math.min(plan.w - w, Math.round(tx - w / 2)));
    const y = Math.max(0, Math.min(plan.d - d, Math.round(ty - d / 2)));
    nav.roomMove(sel.fid, x, y);
  });
  root.querySelectorAll('[data-kind]').forEach(b => (b.onclick = () => {
    const c = byKind(b.dataset.kind);
    popSound();
    nav.roomAdd({ kind: c.kind, ...freeSpot(plan, items, c), rot: 0 });
  }));
  const act = (k, fn) => root.querySelector(`[data-act="${k}"]`)?.addEventListener('click', fn);
  act('rot', () => {
    const c = byKind(sel.kind), [w, d] = !sel.rot ? [c.d, c.w] : [c.w, c.d];
    nav.roomUpdate(sel.fid, { rot: sel.rot ? 0 : 1, x: Math.min(sel.x, plan.w - w), y: Math.min(sel.y, plan.d - d) });
  });
  act('del', () => nav.roomDelete(sel.fid));
  act('done', () => nav.roomSelect(null));
  act('apply', () => nav.roomApply(total));
  act('cart', () => nav.openCart());
}

// 프롤로그용: 미리 꾸며진 집
const PRESET = {
  59: [['rug', 1, 1], ['sofa', 1, 0], ['tv', 1, 3], ['plant', 4, 0], ['table', 5, 1], ['fridge', 7, 0], ['bed', 9, 1], ['lamp', 8, 0], ['desk', 0, 6]],
  84: [['rug', 1, 1], ['sofa', 1, 0], ['tv', 1, 4], ['plant', 5, 0], ['lamp', 0, 0], ['table', 7, 2], ['fridge', 9, 0], ['bed', 12, 1], ['closet', 14, 0], ['desk', 0, 7], ['chair', 4, 3], ['shelf', 5, 6]],
};
export function sceneSVG(area) {
  const key = area >= 84 ? 84 : 59;
  const items = PRESET[key].map(([kind, x, y], i) => ({ kind, x, y, rot: 0, fid: 'p' + i }));
  return stage(PLANS[key], items, null);
}
