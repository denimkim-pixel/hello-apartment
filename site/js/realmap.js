// 실제 경계 지도 — 외부 지도 서비스 없이 시·군·구와 법정동 경계를 직접 그려요. 끌기·두 손가락 확대·버튼 확대.
const get = f => fetch(new URL(`./data/real/${f}.json`, import.meta.url)).then(r => (r.ok ? r.json() : null)).catch(() => null);
let _map; const _dong = {}, _view = {};
export const loadMap = () => (_map ??= get('map'));
export const loadDong = r => (_dong[r] ??= get('dong-' + r));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const union = bs => [Math.min(...bs.map(b => b[0])), Math.min(...bs.map(b => b[1])), Math.max(...bs.map(b => b[2])), Math.max(...bs.map(b => b[3]))];
// 처음 보여 줄 범위: 외곽의 넓은 시보다 아파트가 많은 가운데를 크게
const FOCUS = { gyeonggi: ['고양', '남양주', '용인', '시흥', '수원'], incheon: ['검단', '계양', '부평', '송도', '청라'] };

/**
 * el: 그릴 곳 · areas: { 'seoul:구로': {cls, name, val} } · focus: 지역 이름 또는 'seoul:구로'
 * dongs: { 이름: {cls, val, n} } (구 안쪽 지도일 때) · onArea(key) · onDong(name) · sel: 고른 동
 */
export async function realMap(el, { areas, focus, dongs, sel, onArea, onDong, viewKey }) {
  const inner = focus.includes(':'), region = focus.split(':')[0];
  const [M, D] = await Promise.all([loadMap(), inner ? loadDong(region) : null]);
  if (!el.isConnected) return;
  if (!M || (inner && !D?.[focus.split(':')[1]])) { el.classList.add('rm-fail'); el.innerHTML = '<p>지도를 불러오지 못했어요. 아래 목록으로 찾아 주세요.</p>'; return; }
  const G = M.gu, box = k => G[k].slice(3);
  const B = inner ? box(focus) : union(Object.keys(G).filter(k => k.startsWith(region + ':') && (!FOCUS[region] || FOCUS[region].includes(k.split(':')[1]))).map(box));
  const all = union(Object.keys(G).map(box));
  const dl = inner ? D[focus.split(':')[1]] : [];
  const area = ([k, g]) => { const a = areas[k] || {}; return `<path class="rm-a ${a.cls || 'none'}${inner ? ' dim' : k.startsWith(region + ':') ? '' : ' other'}" d="${g[0]}" data-gu="${esc(k)}" ${inner ? '' : `role="button" tabindex="0" aria-label="${esc(a.name)} ${esc(a.val || '자료 없음')}"`}/>`; };
  el.innerHTML = `<svg class="rm-svg" aria-label="${inner ? '동네' : '시·구'} 지도"><g class="rm-w">
      <path class="rm-land" d="${M.nk}${M.far}"/>${M.ctx.map(c => `<path class="rm-land" d="${c[1]}"/>`).join('')}
      ${Object.entries(G).filter(([k]) => k !== focus).map(area).join('')}
      ${inner ? `<path class="rm-base" d="${G[focus][0]}"/>` + [...dl].sort((a, b) => (a[0] === sel) - (b[0] === sel)).map(d => { const v = dongs[d[0]]; return `<path class="rm-d ${v ? v.cls : 'none'}${sel === d[0] ? ' sel' : ''}" d="${d[1]}" ${v ? `data-dong="${esc(d[0])}" role="button" tabindex="0" aria-label="${esc(d[0])} ${esc(v.val)} ${v.n}곳"` : ''}/>`; }).join('') : ''}
      <path class="rm-river" d="${M.river}"/>${inner ? `<path class="rm-edge" d="${G[focus][0]}"/>` : ''}
    </g><g class="rm-l"></g></svg>
    <div class="rm-z"><button data-z="1" aria-label="지도 확대">＋</button><button data-z="-1" aria-label="지도 축소">－</button><button data-z="0" aria-label="처음 크기로">⤢</button></div>`;
  const svg = el.querySelector('svg'), W = svg.querySelector('.rm-w'), L = svg.querySelector('.rm-l');
  let w = el.clientWidth, h = el.clientHeight;
  // 라벨: 큰 곳부터 놓고 겹치면 숨겨요(확대하면 나타나요)
  const LB = inner
    ? [...dl.filter(d => dongs[d[0]]).map(d => ({ x: d[2], y: d[3], t: d[0], v: dongs[d[0]].val, p: 1e6 + dongs[d[0]].n + (sel === d[0] ? 1e6 : 0), c: dongs[d[0]].cls })),
       ...Object.entries(G).filter(([k]) => k !== focus).map(([k, g]) => ({ x: g[1], y: g[2], t: areas[k]?.name || k.split(':')[1], p: 1, c: 'ctx' }))]
    : [...Object.entries(G).map(([k, g]) => ({ x: g[1], y: g[2], t: k.split(':')[1], v: areas[k]?.val, c: areas[k]?.cls || 'none',
        o: !k.startsWith(region + ':'), p: (k.startsWith(region + ':') ? 1e6 : 0) + Math.sqrt((g[5] - g[3]) * (g[6] - g[4])) })), ...M.ctx.filter(c => c[0]).map(c => ({ x: c[2], y: c[3], t: c[0], p: 0, c: 'ctx' }))];
  LB.push({ x: 8290, y: 9520, t: '한강', p: 2e5, c: 'water', river: 1 });
  LB.sort((a, b) => b.p - a.p);
  L.innerHTML = LB.map(l => `<g class="rm-t ${l.c}${l.o ? ' oth' : ''}"><text y="${l.v ? -3 : 4}">${esc(l.t)}</text>${l.v ? `<text class="v" y="13">${esc(l.v)}</text>` : ''}</g>`).join('');
  const nodes = [...L.children]; LB.forEach(l => { l.w = Math.max(l.t.length * 13.5, l.v ? l.v.length * 8.4 : 0) + 4; l.h = l.v ? 32 : 17; });
  const pad = 12, fit = () => { const k = Math.min((w - pad * 2) / (B[2] - B[0]), (h - pad * 2) / (B[3] - B[1])); return { k, x: w / 2 - k * (B[0] + B[2]) / 2, y: h / 2 - k * (B[1] + B[3]) / 2 }; };
  let base = fit(); const key = viewKey || focus; let v = _view[key]?.w === w ? { ..._view[key].v } : { ...base }, raf = 0;
  const clamp = () => {
    const lo = Math.min(base.k, Math.min(w / (all[2] - all[0]), h / (all[3] - all[1]))); v.k = Math.min(Math.max(v.k, inner ? base.k * .6 : lo), base.k * 8);
    const cx = (w / 2 - v.x) / v.k, cy = (h / 2 - v.y) / v.k, nx = Math.min(Math.max(cx, all[0]), all[2]), ny = Math.min(Math.max(cy, all[1]), all[3]);
    v.x = w / 2 - nx * v.k; v.y = h / 2 - ny * v.k;
  };
  const draw = () => { raf = 0; clamp();
    W.setAttribute('transform', `translate(${v.x} ${v.y}) scale(${v.k})`);
    const put = [[w - 60, h - 160, w, h]]; LB.forEach((l, i) => { const x = l.x * v.k + v.x, y = l.y * v.k + v.y, r = [x - l.w / 2, y - l.h / 2, x + l.w / 2, y + l.h / 2];
      const ok = r[2] > 0 && r[0] < w && r[3] > 0 && r[1] < h && !put.some(p => r[0] < p[2] && r[2] > p[0] && r[1] < p[3] && r[3] > p[1]);
      nodes[i].style.display = ok ? '' : 'none'; if (ok) { put.push(r); nodes[i].setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); } });
    _view[key] = { w, v: { ...v } }; el.classList.toggle('zoomed', v.k > base.k * 1.05);
  };
  const go = () => { raf ||= requestAnimationFrame(draw); };
  const zoom = (f, cx = w / 2, cy = h / 2) => { const k0 = v.k, x0 = v.x, y0 = v.y; v.k *= f; clamp(); const r = v.k / k0; v.x = cx - (cx - x0) * r; v.y = cy - (cy - y0) * r; go(); };
  // 손가락: 확대하지 않았을 때 한 손가락 위아래는 화면 넘기기, 확대하면 지도 끌기
  const P = new Map(); let moved = false, start = null;
  const at = e => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  svg.addEventListener('pointerdown', e => { P.set(e.pointerId, at(e)); if (P.size === 1) { moved = false; start = at(e); } });
  svg.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; const a = P.get(e.pointerId), b = at(e);
    if (!moved && Math.hypot(b[0] - start[0], b[1] - start[1]) < 7 && P.size < 2) return;
    if (!moved) { moved = true; try { svg.setPointerCapture(e.pointerId); } catch {} }
    if (P.size === 1) { v.x += b[0] - a[0]; v.y += b[1] - a[1]; go(); }
    else { const o = [...P].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]);
      v.x += (b[0] - a[0]) / 2; v.y += (b[1] - a[1]) / 2; if (d0 > 5) zoom(d1 / d0, (b[0] + o[0]) / 2, (b[1] + o[1]) / 2); }
    P.set(e.pointerId, b); });
  const up = e => P.delete(e.pointerId); svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up); svg.addEventListener('pointerleave', e => { if (!svg.hasPointerCapture?.(e.pointerId)) up(e); });
  svg.addEventListener('wheel', e => { if (!e.ctrlKey && !el.classList.contains('zoomed') && e.deltaY > 0) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, ...at(e)); }, { passive: false });
  const pick = t => { if (t.dataset?.dong) onDong?.(t.dataset.dong); else if (t.dataset?.gu) onArea?.(t.dataset.gu); };
  svg.addEventListener('click', e => { if (moved) { moved = false; return; } pick(e.target); });
  svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e.target); } });
  el.querySelectorAll('[data-z]').forEach(b => (b.onclick = () => { if (b.dataset.z === '0') { v = { ...base }; go(); } else zoom(b.dataset.z === '1' ? 1.7 : 1 / 1.7); }));
  const ro = new ResizeObserver(() => { if (!el.isConnected) return ro.disconnect(); if (el.clientWidth && el.clientWidth !== w) { w = el.clientWidth; h = el.clientHeight; base = fit(); v = { ...base }; go(); } }); ro.observe(el);
  draw(); el.dataset.ready = '1';
}
