// 피드 — 한 화면에 하나씩, 위로 넘기며 보는 화면. 집 숫자는 모두 실거래 자료에서 계산하고, 뉴스는 data/news.json(직접 쓴 요약 + 원문 링크)에서 읽어요.
import { COMPLEXES, REGIONS, tileByKey, filled, since, YEARS, AS_OF } from '../data/homes.js';
import { metrics } from './explore.js';
import { loadMap, loadDong } from '../realmap.js';
import { mascot } from '../mascot.js';
import { homeList } from './homecmp.js';
import { won, wonw, esc } from '../format.js';

const N = 24, THEMES = ['forest', 'cream', 'sage', 'clay', 'ink'];
export const MODES = [['in', '예산 안'], ['news', '뉴스'], ['near', '조금 위'], ['new', '새 아파트'], ['hot', '거래 많은'], ['all', '모두']];
const POSE = { 집값: 'look', 전세: 'worry', 전월세: 'worry', 세금: 'note', 대출: 'money', 청약: 'key', 공급: 'happy' }; // 소식 종류에 맞는 내집이
const KEEP = 45; // 이보다 오래된 소식은 피드에서 빼요(일)
const RAW = await fetch(new URL('../data/news.json', import.meta.url)).then(r => (r.ok ? r.json() : null)).catch(() => null);
const WEEK = RAW?.week && Date.now() - Date.parse(RAW.week.asOf) < 21 * 864e5 ? RAW.week : null; // 구별 주간 변동은 3주가 지나면 쓰지 않아요
const NEWS = (RAW ? RAW.items.filter(x => /^https?:/.test(x.url) && Date.now() - Date.parse(x.d) < KEEP * 864e5).sort((a, b) => b.d.localeCompare(a.d)) : []);
const day = d => { const n = Math.floor((Date.now() + 9 * 36e5) / 864e5) - Date.parse(d) / 864e5; return n <= 0 ? '오늘' : n === 1 ? '어제' : n < 7 ? `${n}일 전` : `${+d.slice(5, 7)}월 ${+d.slice(8)}일`; };
const P = v => `${Math.abs(Math.round(v * 100))}%`;
let F = null; // 지금 넘기고 있는 묶음 { key, cards, at, score, tries }

const rankMap = {};
function rank(c) { const k = c.gu; if (!rankMap[k]) { rankMap[k] = {}; COMPLEXES.filter(x => x.gu === k).sort((a, b) => (b.t3 || 0) - (a.t3 || 0)).forEach((x, i) => (rankMap[k][x.id] = i + 1)); } return rankMap[k][c.id]; }
/** 집마다 가장 눈에 띄는 사실 하나 */
export function hook(c, s) {
  const p = c.price[s], m = metrics(c, s), peak = m.peak, t = tileByKey(c.gu), mid = t && t[s === 59 ? 'p59' : 'p84'], age = 2026 - c.year, o = [];
  if (c.year && age <= 5) o.push(age < 1 ? '올해 지은 새 아파트예요' : `지은 지 ${age}년 된 새 아파트예요`);
  if (rank(c) <= 3) o.push(`${c.guName}에서 거래가 ${['가장', '두 번째로', '세 번째로'][rank(c) - 1]} 많았어요`);
  if (peak && p / peak - 1 <= -.1) o.push(`2019~2022년 고점보다 ${P(p / peak - 1)} 낮아요`);
  if (m.back && m.drop != null && m.drop <= -.15) o.push(`${P(m.drop)} 내렸다가 고점을 되찾았어요`);
  if (m.g5 != null && m.g5 >= .3) o.push(`5년 사이 ${P(m.g5)} 올랐어요`);
  if (m.g5 != null && m.g5 <= -.03) o.push(`5년 전보다 ${P(m.g5)} 낮아요`);
  if (mid && p / mid - 1 <= -.15) o.push(`${c.guName} 중간값보다 ${won(mid - p)} 낮아요`);
  if (mid && p / mid - 1 >= .3) o.push(`${c.guName} 중간값보다 ${won(p - mid)} 높아요`);
  if (!o.length) o.push(`최근 3년 동안 ${c.t3 || 0}번 거래됐어요`);
  let x = 0; for (const ch of c.id) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return o[x % o.length];
}
function pool({ mode, size, region, budget }) {
  return COMPLEXES.filter(c => { const p = c.price[size]; if (p == null || !c.gu.startsWith(region + ':') || (c.t3 || 0) < 10 || !c.hist[size]?.some(v => v != null)) return false;
    return mode === 'in' ? p <= budget && p >= budget * .5 : mode === 'near' ? p > budget && p <= budget * 1.2 : mode === 'new' ? 2026 - c.year <= 10 : mode === 'hot' ? c.t3 >= 60 : true; });
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** 이 소식이 내 집·담은 집과 얼마나 가까운지. [점수, 이유] */
function near(x, hs) {
  let best = [0, ''], me = hs.some(h => h.mine);
  const put = (n, t) => { if (n > best[0]) best = [n, t]; };
  for (const a of x.at || []) {
    if (a === 'own') { if (me) put(3, '집이 있다면'); continue; }
    for (const h of hs) if (h.c.gu === a) put(h.mine ? 6 : 5, `${h.mine ? '내 집' : '담은 집'} 동네`); else if (h.c.gu.split(':')[0] === a) put(h.mine ? 2 : 1, `${h.mine ? '내 집' : '담은 집'}이 있는 ${REGIONS[a].label}`);
  }
  return best;
}
/** 내 집·담은 집이 있는 동네마다 소식 한 장 */
function local(hs) {
  const g = {}; hs.forEach(h => (g[h.c.gu] ??= []).push(h));
  return Object.values(g).slice(0, 5).map(l => { const h = l[0], c = h.c, r = c.gu.split(':')[0], w = WEEK?.v[c.gu], gu = r === 'seoul' && !c.guName.endsWith('구') ? c.guName + '구' : c.guName, nm = w?.l || gu;
    const q = `${r === 'seoul' ? '' : REGIONS[r].label + ' '}${gu} ${(c.dong || '').split(' ')[0]} 아파트`.replace(/\s+/g, ' ').trim();
    const who = l.slice(0, 2).map(x => `${x.mine ? '내 집 ' : ''}${x.c.name} ${x.size}㎡는 요즘 ${wonw(x.price)}`).join(', ');
    return { t: 'near', id: `l:${c.gu}:${w ? WEEK.asOf : AS_OF}`, tag: h.mine ? '내 집 동네' : '담은 집 동네', sub: w ? `${+WEEK.asOf.slice(5, 7)}월 ${+WEEK.asOf.slice(8)}일 기준` : gu, w, pose: h.mine ? 'home3' : 'look',
      big: w ? `${w.v > 0 ? '+' : w.v < 0 ? '−' : ''}${Math.abs(w.v).toFixed(2)}%` : won(h.price), title: w ? `${nm} 아파트값이 이번 주 ${w.v > 0 ? '올랐어요' : w.v < 0 ? '내렸어요' : '그대로예요'}`.replace('이번 주', '한 주 사이') : `${c.name}, ${hook(c, h.size)}`,
      text: w ? `${who}에 거래돼요. 변동률은 ${WEEK.by} 조사예요.` : `${gu} ${h.mine ? '내 집' : '담은 집'}의 최근 12개월 실거래 중간값이에요.`, q }; });
}
function build(o, seen) {
  const hs = homeList(o.home, o.saved || []), loc = local(hs), rel = NEWS.map(x => { const [n, why] = near(x, hs); return { t: 'news', x, n, why }; }).sort((a, b) => b.n - a.n || b.x.d.localeCompare(a.x.d));
  const idOf = x => (x.t === 'near' ? x.id : 'n:' + x.x.id);
  const mix = [...loc, ...rel], news = [...mix.filter(x => !seen.includes(idOf(x))), ...mix.filter(x => seen.includes(idOf(x)))];
  if (o.mode === 'news') return [...mix, { t: 'end', n: 0, k: mix.length, hs: hs.length }];
  const all = pool(o), fresh = all.filter(c => !seen.includes(c.id)), src = shuffle((fresh.length >= 8 ? fresh : all).slice()), out = []; let last = '', n = 0;
  while (src.length && n < N) { let i = src.findIndex(c => c.gu !== last); if (i < 0) i = 0; const c = src.splice(i, 1)[0]; last = c.gu; n++;
    out.push({ t: n % 6 === 4 ? 'quiz' : 'cx', c }); }
  if (!n) return [{ t: 'end', n: 0, k: 0 }];
  let k = 0; for (let i = 2; news.length && i < out.length; i += 5) { out.splice(i, 0, news.shift()); k++; }
  out.push({ t: 'end', n, k }); return out;
}
function choices(p) { const f = shuffle([[.72, 1.3], [.75, .87], [1.16, 1.34]])[0], r = v => (Math.round(v / 1e7) + Math.floor(Math.random() * 10) - 5 + (Math.random() < .5 ? .5 : 0)) * 1e7; return shuffle([p, r(p * f[0]), r(p * f[1])]); }

const ic = n => `<svg><use href="#i-${n}"/></svg>`;
async function mapArt(c) { const [r, g] = c.gu.split(':'); const [M, D] = await Promise.all([loadMap(), loadDong(r)]); const G = M?.gu[c.gu], L = D?.[g]; if (!G || !L) return '';
  const dn = (c.dong || '').split(' ')[0], d = L.find(x => x[0] === dn), [x0, y0, x1, y1] = G.slice(3), w = x1 - x0, h = y1 - y0, R = Math.max(w, h);
  return `<svg class="fd-map" viewBox="${x0 - w * .06} ${y0 - h * .06} ${w * 1.12} ${h * 1.12}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${L.map(x => `<path d="${x[1]}" class="${x === d ? 'me' : ''}"/>`).join('')}${d ? `<circle class="pulse" cx="${d[2]}" cy="${d[3]}" r="${R * .03}"/><circle class="pin" cx="${d[2]}" cy="${d[3]}" r="${R * .016}"/>` : ''}</svg>`; }
function chart(c, s) { const s0 = since(c.hist[s]), h = filled(c.hist[s]).slice(s0); if (h.length < 2) return ''; const mx = Math.max(...h), mn = Math.min(...h) * .92, pt = h.map((v, i) => [8 + i * 324 / (h.length - 1), 74 - (v - mn) / (mx - mn || 1) * 60]), e = pt.at(-1);
  return `<svg class="fd-ch" viewBox="0 0 340 96" role="img" aria-label="10년 시세 흐름"><path class="ar" d="M8 80L${pt.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}L332 80Z"/><path class="ln" pathLength="1" d="M${pt.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}"/><circle cx="${e[0]}" cy="${e[1].toFixed(1)}" r="5"/><text x="8" y="94">${YEARS[s0]} · ${won(h[0])}</text><text x="332" y="94" text-anchor="end">2026</text></svg>`; }
function count(el, v) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t0 = performance.now(), f = t => { if (!el.isConnected) return; const k = Math.min(1, (t - t0) / 520), e = 1 - (1 - k) ** 3; el.textContent = won(k < 1 ? Math.round(v * (.7 + .3 * e) / 1e6) * 1e6 : v); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }

function mark(b, isSaved) { b.querySelectorAll('[data-save]').forEach(q => { const on = isSaved(q.dataset.save); q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); q.lastElementChild.textContent = on ? '담음' : '담기'; }); }
export function renderFeed(root, o, nav) {
  const key = [o.mode, o.size, o.region, Math.round(o.budget / 1e6)].join('|'), S = o.size;
  const sig = `${o.home ? o.home.cid + o.home.size : ''}|${o.mode === 'news' ? (o.saved || []).map(x => x.id).join() : ''}`;
  if (!F || F.key !== key || F.renew || (F.sig !== sig && !root.querySelector('.feed'))) F = { key, sig, cards: build(o, o.seen), at: 0, score: 0, tries: 0 };
  const box0 = root.querySelector('.feed');
  if (box0 && box0.dataset.key === key && box0._f === F) { mark(box0, o.isSaved); return; } // 담기만 바뀐 경우
  const verdict = c => { if (!o.done) return '<button class="fd-v" data-num>내 돈으로 살 수 있을까? 숫자 넣기</button>'; const g = o.gap(c.price[S], S); return `<span class="fd-v ${g >= 0 ? 'ok' : ''}">${g >= 0 ? `사고 ${wonw(g)} 남아요` : `${wonw(-g)} 모자라요`}</span>`; };
  const rail = c => `<div class="fd-rail"><button data-save="${c.id}" aria-label="담기">${ic('heart')}<span>담기</span></button><button data-go="${c.id}" aria-label="자세히">${ic('chart')}<span>자세히</span></button><button data-gu="${esc(c.gu)}" aria-label="동네 지도">${ic('map')}<span>동네</span></button></div>`;
  const place = c => `${REGIONS[c.gu.split(':')[0]].label} ${c.guName}${c.dong ? ' ' + c.dong : ''}`;
  const html = (x, i) => {
    if (x.t === 'end') return x.k && !x.n ? `<div class="fd-end">${mascot('note', 170)}<h2>소식을 다 봤어요</h2><p>${NEWS[0] ? `가장 새 소식은 ${day(NEWS[0].d)} 거예요.` : ''}${x.hs ? '' : ' 내 집을 등록하거나 집을 담으면 그 동네 소식을 먼저 보여 드려요.'}</p><button class="h-btn" data-homes>집 보러 가기</button>${o.home ? '' : '<button class="h-btn sub" data-myhome>내 집 등록하기</button>'}</div>` : x.n ? `<div class="fd-end">${mascot('happy', 170)}<h2>${x.n}곳${x.k ? `과 소식 ${x.k}개를` : '을'} 봤어요</h2><p>${F.tries ? `시세 맞히기 ${F.tries}문제 중 ${F.score}개 맞혔어요. ` : ''}담은 집은 ${o.savedN()}곳이에요.</p><button class="h-btn" data-more>새로운 집 더 보기</button><button class="h-btn sub" data-saved>담은 집 비교하기</button></div>`
      : `<div class="fd-end">${mascot('empty', 170)}<h2>보여 줄 집이 없어요</h2><p>위에서 다른 조건이나 지역을 골라 주세요.</p></div>`;
    if (x.t === 'near') return `<div class="fd-news"><p class="fd-tag"><b>${x.tag}</b>${esc(x.sub)}</p><div class="fd-face">${mascot(x.pose, 220)}</div><p class="fd-big">${esc(x.big)}</p><h2>${esc(x.title)}</h2><p class="fd-txt">${esc(x.text)}</p><div class="fd-links"><a href="https://search.naver.com/search.naver?where=news&sort=1&query=${encodeURIComponent(x.q)}" target="_blank" rel="noopener">네이버에서 동네 뉴스 찾기 ${ic('chevron')}</a>${x.w ? `<a class="min" href="${esc(x.w.url)}" target="_blank" rel="noopener">출처 ${esc(x.w.src)}</a>` : ''}</div></div>`;
    if (x.t === 'news') { const w = x.x; return `<div class="fd-news"><p class="fd-tag"><b>${esc(w.tag)}</b>${day(w.d)}${x.why ? `<em>${esc(x.why)}</em>` : ''}</p><div class="fd-face">${mascot(POSE[w.tag] || 'hello', 220)}</div><p class="fd-big">${esc(w.big)}</p><h2>${esc(w.title)}</h2><p class="fd-txt">${esc(w.text)}</p><a href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.src)}에서 원문 보기 ${ic('chevron')}</a></div>`; }
    const c = x.c, p = c.price[S], quiz = x.t === 'quiz' && !x.ans;
    return `<div class="fd-art">${x.art || ''}</div><div class="fd-body">${x.t === 'quiz' && x.ans ? mascot(x.ans === p ? 'happy' : 'worry', 96) : ''}<p class="fd-hook">${quiz ? '이 집, 요즘 얼마에 거래될까요?' : esc(x.t === 'quiz' ? (x.ans === p ? '정답이에요!' : `아쉬워요. ${won(p)}이에요`) : hook(c, S))}</p>
      ${quiz ? '' : chart(c, S)}
      <div class="fd-info"><small>${esc(place(c))}</small><h2>${esc(c.name)}</h2><p>${S}㎡ · ${c.year}년 · 3년 거래 ${c.t3}건</p>
      ${quiz ? `<div class="fd-ask">${mascot('look', 118)}</div><div class="fd-q">${(x.opt ??= choices(p)).map(v => `<button data-ans="${v}">${won(v)}</button>`).join('')}</div>` : `<div class="fd-p"><b data-price="${p}">${won(p)}</b>${verdict(c)}</div>`}</div></div>${quiz ? '' : rail(c)}`;
  };
  root.innerHTML = `<section class="feed" data-key="${key}" tabindex="0" aria-label="피드">
    <div class="fd-top"><div class="fd-modes">${MODES.map(([k, l]) => `<button class="${k === o.mode ? 'on' : ''}" data-mode="${k}">${l}</button>`).join('')}</div>
      <button class="fd-reg" ${o.mode === 'news' ? 'hidden' : ''} data-reg aria-label="지역 바꾸기">${REGIONS[o.region].label} · ${S === 59 ? '25평' : '34평'}</button></div>
    <div class="fd-scroll">${F.cards.map((x, i) => `<article class="fd ${x.t === 'end' ? 'cream' : THEMES[i % THEMES.length]}" data-i="${i}"></article>`).join('')}</div>
    <div class="fd-bar"><i></i></div></section>`;
  const box = root.querySelector('.feed'), sc = box.querySelector('.fd-scroll'), arts = [...sc.children]; box._f = F;
  const fill = i => { const el = arts[i], x = F.cards[i]; if (!el || el.dataset.on) return; el.dataset.on = 1; el.innerHTML = html(x, i); mark(box, o.isSaved);
    if (x.c && !x.art) mapArt(x.c).then(a => { x.art = a; const q = el.querySelector('.fd-art'); if (q) q.innerHTML = a; }); };
  const redraw = i => { delete arts[i].dataset.on; fill(i); };
  const show = i => { F.at = i; [i - 1, i, i + 1, i + 2].forEach(fill); arts.forEach((a, k) => { a.classList.toggle('live', k === i); if (Math.abs(k - i) > 4 && a.dataset.on) { delete a.dataset.on; a.innerHTML = ''; } });
    const x = F.cards[i], b = arts[i].querySelector('[data-price]'); if (b) count(b, +b.dataset.price); if (x.t === 'end') redraw(i); else o.onSeen(x.t === 'near' ? x.id : x.t === 'news' ? 'n:' + x.x.id : x.c.id);
    box.querySelector('.fd-bar i').style.width = `${(i + 1) / arts.length * 100}%`; };
  function step(d) { arts[Math.min(arts.length - 1, Math.max(0, F.at + d))].scrollIntoView({ behavior: 'smooth' }); }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && box.isConnected) { const i = +e.target.dataset.i; if (!arts[i].classList.contains('live')) show(i); } }), { root: sc, threshold: .6 });
  [F.at, F.at + 1].forEach(fill); sc.scrollTop = arts[F.at].offsetTop; arts.forEach(a => io.observe(a));
  const save = (id, pop) => { const had = o.isSaved(id); if (pop && had) return; nav.toggleCart(id); try { navigator.vibrate?.(12); } catch { /* 없음 */ } };
  let tap = 0, tx = 0, ty = 0;
  sc.onclick = e => { const b = e.target.closest('button');
    if (b) { const d = b.dataset; if (d.save) save(d.save); else if (d.go) nav.openFromFeed(d.go); else if (d.gu) nav.openGu(d.gu); else if ('num' in d) nav.start(); else if ('more' in d) { F = null; box._f = null; renderFeed(root, { ...o, seen: o.seenNow() }, nav); } else if ('saved' in d) nav.openCart(); else if ('homes' in d) nav.setFeed({ mode: 'in' }); else if ('myhome' in d) nav.openHome();
      else if (d.ans) { const i = +b.closest('.fd').dataset.i, x = F.cards[i]; x.ans = +d.ans; F.tries++; if (x.ans === x.c.price[S]) F.score++; redraw(i); arts[i].classList.remove('live'); void arts[i].offsetWidth; arts[i].classList.add('live'); }
      return; }
    const now = Date.now(), a = e.target.closest('.fd'), x = a && F.cards[+a.dataset.i];
    if (now - tap < 320 && Math.hypot(e.clientX - tx, e.clientY - ty) < 40 && x?.c && (x.t === 'cx' || x.ans)) { tap = 0; save(x.c.id, true); const h = document.createElement('div'), r = a.getBoundingClientRect(); h.className = 'fd-pop'; h.style.left = `${e.clientX - r.left}px`; h.style.top = `${e.clientY - r.top}px`; h.innerHTML = ic('heart'); a.append(h); setTimeout(() => h.remove(), 800); }
    else { tap = now; tx = e.clientX; ty = e.clientY; } };
  box.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === ' ' && e.target === box) { e.preventDefault(); step(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); step(-1); } };
  box.querySelectorAll('[data-mode]').forEach(b => (b.onclick = () => nav.setFeed({ mode: b.dataset.mode })));
  box.querySelector('[data-reg]').onclick = () => { const p = box.querySelector('.fd-pick'); if (p) return p.remove(); const d = document.createElement('div'); d.className = 'fd-pick';
    d.innerHTML = `<div class="seg">${Object.entries(REGIONS).map(([k, r]) => `<button class="${k === o.region ? 'on' : ''}" data-r="${k}">${r.label}</button>`).join('')}</div><div class="seg">${[59, 84].map(s => `<button class="${s === S ? 'on' : ''}" data-s="${s}">${s === 59 ? '25평 (59㎡)' : '34평 (84㎡)'}</button>`).join('')}</div><p>시세: 국토교통부 실거래가 ${esc(AS_OF || '')} 기준, 최근 12개월 중간값. 핀은 단지가 있는 동네예요.</p>`;
    d.onclick = e => { const b = e.target.closest('button'); if (b) b.dataset.r ? nav.setFeed({ region: b.dataset.r }) : nav.setFeed({ size: +b.dataset.s }); }; box.append(d); };
}
