// 📝 임장 보고서 — 단지를 고르면 시세는 자동, 현장 평가는 눌러서, 다 쓰면 글로 공유 (개인판·공개판 공용)
import { COMPLEXES, REGIONS, AS_OF, tileByKey } from '../data/homes.js';
import { metrics } from './explore.js';
import { won, wonw, pct, esc } from '../format.js';
import { MAX_FILES, listFiles, putFile, delFile, delFilesOf, addFile } from '../photos.js';
import { mascot, say } from '../mascot.js';

export const REP_DEFAULT = { mode: 'list', id: null, q: '' };
const ITEMS = [['walk', '🚇 역까지 걷기', '실제로 걸어 본 느낌'], ['slope', '⛰ 언덕', '평평하면 좋음'], ['noise', '🔊 소음', '도로·철도·학교'], ['light', '☀️ 햇빛·동 간격', '앞 동에 가리는지'], ['park', '🚗 주차', '저녁에 자리가 있는지'], ['care', '🧹 관리 상태', '외벽·현관·분리수거장'], ['shop', '🛒 마트·병원', '걸어서 갈 수 있는지'], ['school', '🏫 학교·통학길', '큰길을 건너는지'], ['mood', '🌙 밤 분위기', '밤길이 괜찮은지']];
const LV = [[2, '좋음'], [1, '보통'], [0, '아쉬움']];
const WHEN = ['평일 낮', '평일 저녁', '주말'];
const FEEL = [['again', '다시 가 보고 싶다'], ['hold', '더 고민해 본다'], ['no', '후보에서 뺀다']];
const today = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const find = r => (r.cid ? COMPLEXES.find(c => c.id === r.cid) : null);
const count = r => LV.map(([v]) => ITEMS.filter(([k]) => r.r[k] === v).length);
const labelOf = c => { const R = REGIONS[c.gu.split(':')[0]]; return `${R ? R.label : ''} ${c.guName} ${c.dong || ''}`.replace(/\s+/g, ' ').trim(); };

export function newReport(c, size) {
  const s = c ? (c.price[size] != null ? size : c.price[59] != null ? 59 : 84) : size;
  return { id: Date.now().toString(36), cid: c ? c.id : null, name: c ? c.name : '', place: c ? labelOf(c) : '', year: c ? c.year : null, size: s,
    price: c ? c.price[s] : null, asOf: c ? AS_OF : null, date: today(), when: null, station: '', min: '', ask: null, r: {}, good: '', bad: '', feel: null };
}
function facts(r, parts) {
  const c = find(r), out = [], base = r.price;
  if (base != null) out.push(['최근 실거래 중간값', wonw(base)]);
  if (r.ask) out.push(['현장 호가', wonw(r.ask) + (base ? ` (실거래보다 ${pct(Math.abs(r.ask / base - 1), 0)} ${r.ask >= base ? '높음' : '낮음'})` : '')]);
  if (c && c.price[r.size] != null) {
    const m = metrics(c, r.size), tile = tileByKey(c.gu), mid = tile && tile[r.size === 59 ? 'p59' : 'p84'];
    if (mid) out.push([`${c.guName} ${r.size}㎡ 중간`, `${wonw(mid)} (이 단지가 ${pct(Math.abs(c.price[r.size] / mid - 1), 0)} ${c.price[r.size] >= mid ? '비쌈' : '쌈'})`]);
    if (m.g5 != null) out.push(['5년 변화', pct(m.g5, 0)]);
    if (m.drop != null) out.push(['고점 뒤 가장 많이 빠진 폭', pct(m.drop, 0)]);
    out.push(['최근 3년 거래', c.t3 == null ? '자료 없음' : `${c.t3}건`]);
  }
  const p = r.ask || base, b = p && parts ? parts(p, r.size) : null;
  if (b) out.push([r.ask ? '호가로 사면' : '실거래가로 사면', b.gap >= 0 ? `${wonw(b.gap)} 남음` : `${wonw(-b.gap)} 모자람`]);
  return out;
}
function headline(r) {
  const [g, , b] = count(r), n = Object.keys(r.r).length;
  if (!n) return '아직 현장 평가가 없어요';
  return `좋음 ${g}개, 아쉬움 ${b}개${n < ITEMS.length ? ` (${ITEMS.length}개 중 ${n}개 평가)` : ''}`;
}
export function toText(r, parts) {
  const pick = v => ITEMS.filter(([k]) => r.r[k] === v).map(([, l]) => l.replace(/^\S+\s/, '')).join(', ');
  return [`[임장 보고서] ${r.name}`, `${r.place ? r.place + ' · ' : ''}${r.size}㎡${r.year ? ` · ${r.year}년` : ''}`, `${r.date.replaceAll('-', '.')}${r.when ? ' ' + r.when : ''}${r.station ? ` · ${r.station}${r.min ? ` 걸어서 ${r.min}분` : ''}` : ''}`, '',
    `■ 한 줄: ${headline(r)}${r.feel ? ` · ${FEEL.find(f => f[0] === r.feel)[1]}` : ''}`, '', '■ 숫자', ...facts(r, parts).map(([a, b]) => `- ${a}: ${b}`), '', '■ 현장',
    ...LV.map(([v, l]) => [l, pick(v)]).filter(x => x[1]).map(([l, t]) => `- ${l}: ${t}`), ...(r.good ? ['', '■ 마음에 든 점', r.good] : []), ...(r.bad ? ['', '■ 걸리는 점', r.bad] : []), ...(r.asOf ? ['', `실거래 출처: 국토교통부 (${r.asOf} 기준)`] : [])].join('\n');
}

// 사진 묶음 그리기 (edit이면 설명·지우기까지)
const urls = new Set();
const freeUrls = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); };
const link = b => { const u = URL.createObjectURL(b); urls.add(u); return u; };
async function drawFiles(root, r, edit, nav) {
  const box = root.querySelector('[data-files]'); if (!box) return;
  let fs = []; try { fs = await listFiles(r.id); } catch { box.innerHTML = '<p class="note">이 브라우저에서는 사진을 저장할 수 없어요.</p>'; return; }
  if (!box.isConnected) return;
  const card = root.querySelector('[data-fcard]'); if (!edit && card) card.hidden = !fs.length;
  box.innerHTML = fs.map(f => { const u = link(f.blob), cap = esc(f.cap || '');
    return `<figure class="rp-f">${f.kind === 'pdf' ? `<a class="rp-pdf" href="${u}" target="_blank" rel="noopener"><b>PDF</b><span>${esc(f.name)}</span></a>` : `<button class="rp-img" data-big="${u}" data-cap="${cap}" aria-label="크게 보기"><img src="${u}" alt="${cap || '임장 사진'}"></button>`}
      ${edit ? `<input type="text" maxlength="40" value="${cap}" data-cap-id="${f.id}" placeholder="설명 (예: 주차장)" aria-label="사진 설명"><button class="rp-x" data-fx="${f.id}" aria-label="지우기">✕</button>` : cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`; }).join('');
  box.querySelectorAll('[data-big]').forEach(b => (b.onclick = () => { const o = document.createElement('div'); o.className = 'rp-big'; o.innerHTML = `<img src="${b.dataset.big}" alt=""><p></p><button class="h-btn sub">닫기</button>`; o.querySelector('p').textContent = b.dataset.cap; o.onclick = () => o.remove(); document.body.append(o); }));
  if (!edit) return;
  box.querySelectorAll('[data-cap-id]').forEach(i => (i.onchange = () => { const f = fs.find(x => x.id === i.dataset.capId); f.cap = i.value.trim(); putFile(f).catch(() => nav.toast('설명을 저장하지 못했어요')); }));
  box.querySelectorAll('[data-fx]').forEach(b => (b.onclick = async () => { if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = '지울까요?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.arm; b.textContent = '✕'; } }, 2500); return; } await delFile(b.dataset.fx); nav.editReport(r.id, { files: fs.length - 1 }, true); drawFiles(root, r, true, nav); }));
  const inp = root.querySelector('[data-addf]');
  inp.onchange = async () => { const list = [...inp.files]; inp.value = ''; let n = fs.length, err = null; const st = root.querySelector('[data-fst]'); 
    for (const x of list) { if (n >= MAX_FILES) { err = `${MAX_FILES}개까지 넣을 수 있어요`; break; } st.textContent = '사진을 정리하는 중…'; try { await addFile(r.id, x); n++; } catch (e) { err = e.message; } }
    st.textContent = ''; nav.editReport(r.id, { files: n }, true); if (err) nav.toast(err); drawFiles(root, r, true, nav); };
}

export function renderReport(root, { st, reports, saved = [], size, parts }, nav) {
  freeUrls();
  const cur = reports.find(r => r.id === st.id), $ = q => root.querySelectorAll(q);
  const back = t => `<button class="h-back" data-back><svg><use href="#i-back"/></svg>${t}</button>`;
  if (st.mode === 'pick') {
    const row = c => `<div class="h-list-row cand" data-pick="${esc(c.id)}" role="button" tabindex="0"><div class="details"><strong>${esc(c.name)}</strong><small>${esc(labelOf(c))} · ${c.year}년</small></div><div class="price">${won(c.price[size] ?? c.price[59] ?? c.price[84])}</div></div>`;
    const mine = [...new Set(saved)].map(id => COMPLEXES.find(c => c.id === id)).filter(Boolean).slice(0, 8);
    root.innerHTML = `<section class="screen rep">${back('보고서')}<div class="page-head"><h1>어디를 보셨어요?</h1><p>단지를 고르면 시세가 자동으로 들어가요.</p></div>${say('look', '어느 집을 보고 왔어요? 시세는 제가 찾아 둘게요!')}
      <div class="card"><div class="h-field"><label for="rq">단지나 동네 이름</label><div class="h-ctl"><input id="rq" type="search" autocomplete="off" placeholder="예: 신도림 대림2" value="${esc(st.q)}"></div></div><div data-hits></div></div>
      ${mine.length ? `<div class="card" data-mine><h3>담아 둔 집</h3>${mine.map(row).join('')}</div>` : ''}</section>`;
    const q = root.querySelector('#rq'), hits = root.querySelector('[data-hits]');
    const bind = () => $('[data-pick]').forEach(b => (b.onclick = () => nav.addReport(newReport(COMPLEXES.find(c => c.id === b.dataset.pick), size))));
    const run = () => { const w = q.value.trim().split(/\s+/).filter(Boolean); if (!w.length) { hits.innerHTML = ''; return; }
      const l = COMPLEXES.filter(c => { const s = `${labelOf(c)} ${c.name}`; return w.every(x => s.includes(x)); }).sort((a, b) => (b.t3 || 0) - (a.t3 || 0)).slice(0, 12);
      hits.innerHTML = `${l.map(row).join('') || '<p class="note">거래가 적은 단지는 목록에 없을 수 있어요.</p>'}<button class="h-btn sub" data-own style="margin-top:12px">'${esc(q.value.trim())}' 이름으로 직접 쓰기</button>`;
      hits.querySelector('[data-own]').onclick = () => nav.addReport({ ...newReport(null, size), name: q.value.trim().slice(0, 40) }); bind(); };
    q.oninput = run; run(); bind();
    root.querySelector('[data-back]').onclick = () => nav.setRep({ mode: 'list' });
    return;
  }
  if (st.mode === 'edit' && cur) {
    root.innerHTML = `<section class="screen rep">${back('보고서')}<div class="page-head"><h1>${esc(cur.name)}</h1><p>${esc(cur.place || '직접 입력한 단지')} · 쓰는 대로 저장돼요</p></div>
      <div class="card"><h3>언제, 어떻게 갔나요</h3><div class="h-form">
        <div class="h-field"><label for="r-date">날짜</label><div class="h-ctl"><input id="r-date" type="date" data-f="date" value="${cur.date}"></div></div>
        <div class="h-field"><label for="r-size">면적</label><div class="h-toggle">${[59, 84].map(s => `<button class="${cur.size === s ? 'on' : ''}" data-sz="${s}">${s}㎡</button>`).join('')}</div></div>
        <div class="h-field full"><label>시간대</label><div class="h-toggle">${WHEN.map(w => `<button class="${cur.when === w ? 'on' : ''}" data-when="${w}">${w}</button>`).join('')}</div></div>
        <div class="h-field"><label for="r-st">가까운 역</label><div class="h-ctl"><input id="r-st" type="text" maxlength="20" data-f="station" value="${esc(cur.station)}" placeholder="예: 신도림역"></div></div>
        <div class="h-field"><label for="r-min">걸어서</label><div class="h-ctl"><input id="r-min" type="number" inputmode="numeric" min="0" data-f="min" value="${esc(cur.min)}"><span class="unit">분</span></div></div>
        <div class="h-field full"><label for="r-ask">부동산에서 들은 호가 (선택)</label><div class="h-ctl"><input id="r-ask" type="number" inputmode="decimal" step="0.1" min="0" data-f="ask" value="${cur.ask ? +(cur.ask / 1e8).toFixed(2) : ''}"><span class="unit">억원</span></div></div></div></div>
      <div class="card"><h3>직접 보니 어땠나요</h3><p class="note">안 본 항목은 비워 두세요. 다시 누르면 지워져요.</p>
        ${ITEMS.map(([k, l, h]) => `<div class="rp-i"><div><b>${l}</b><small>${h}</small></div><div class="rp-s">${LV.map(([v, t]) => `<button class="v${v} ${cur.r[k] === v ? 'on' : ''}" data-r="${k}" data-v="${v}" aria-pressed="${cur.r[k] === v}">${t}</button>`).join('')}</div></div>`).join('')}</div>
      <div class="card"><h3>사진과 자료</h3><p class="note">현장 사진, 평면도, 시세 캡처, PDF를 ${MAX_FILES}개까지 넣어요.</p><div class="rp-files" data-files></div>
        <label class="h-btn sub rp-add"><svg><use href="#i-plus"/></svg>사진·자료 넣기<input type="file" accept="image/*,application/pdf" multiple data-addf></label><p class="note" data-fst role="status"></p></div>
      <div class="card"><h3>남기고 싶은 말</h3><div class="h-field"><label for="r-good">마음에 든 점</label><textarea id="r-good" rows="3" maxlength="500" data-f="good">${esc(cur.good)}</textarea></div>
        <div class="h-field" style="margin-top:12px"><label for="r-bad">걸리는 점</label><textarea id="r-bad" rows="3" maxlength="500" data-f="bad">${esc(cur.bad)}</textarea></div>
        <h3 style="margin-top:18px">지금 마음은</h3><div class="rp-feel">${FEEL.map(([k, l]) => `<button class="chip ${cur.feel === k ? 'on' : ''}" data-feel="${k}">${l}</button>`).join('')}</div></div>
      <button class="h-btn" data-done>보고서 보기</button></section>`;
    root.querySelector('[data-back]').onclick = () => nav.setRep({ mode: 'list' });
    root.querySelector('[data-done]').onclick = () => nav.setRep({ mode: 'view' });
    $('[data-f]').forEach(i => (i.oninput = () => { const k = i.dataset.f; if (k === 'date' && !i.value) return; nav.editReport(cur.id, { [k]: k === 'ask' ? (+i.value > 0 ? +i.value * 1e8 : null) : i.value }, true); }));
    $('[data-sz]').forEach(b => (b.onclick = () => { const s = +b.dataset.sz, c = find(cur); nav.editReport(cur.id, { size: s, price: c ? c.price[s] : null }); }));
    $('[data-when]').forEach(b => (b.onclick = () => nav.editReport(cur.id, { when: cur.when === b.dataset.when ? null : b.dataset.when })));
    $('[data-r]').forEach(b => (b.onclick = () => { const r = { ...cur.r }, v = +b.dataset.v; if (r[b.dataset.r] === v) delete r[b.dataset.r]; else r[b.dataset.r] = v; nav.editReport(cur.id, { r }); }));
    $('[data-feel]').forEach(b => (b.onclick = () => nav.editReport(cur.id, { feel: cur.feel === b.dataset.feel ? null : b.dataset.feel })));
    drawFiles(root, cur, true, nav);
    return;
  }
  if (st.mode === 'view' && cur) {
    const gr = LV.map(([v, l]) => [v, l, ITEMS.filter(([k]) => cur.r[k] === v)]).filter(x => x[2].length);
    root.innerHTML = `<section class="screen rep">${back('보고서')}
      <article class="h-hero"><p>임장 보고서 · ${cur.date.replaceAll('-', '.')}${cur.when ? ' ' + cur.when : ''}</p><h2>${esc(cur.name)}</h2><p>${esc(cur.place)}${cur.place ? ' · ' : ''}${cur.size}㎡${cur.year ? ` · ${cur.year}년` : ''}${cur.station ? `<br>${esc(cur.station)}${cur.min ? ` 걸어서 ${esc(cur.min)}분` : ''}` : ''}</p>
        <div class="rp-head">${headline(cur)}${cur.feel ? `<br>${FEEL.find(f => f[0] === cur.feel)[1]}` : ''}</div></article>
      ${say(cur.feel === 'no' ? 'worry' : 'happy', cur.feel === 'no' ? '안 맞는 집을 걸러낸 것도 큰 수확이에요.' : '직접 걸어 본 기록이라 든든해요!')}
      <div class="card"><h3>숫자로 보면</h3>${facts(cur, parts).map(([a, b]) => `<div class="h-list-row h-row"><span>${a}</span><b style="text-align:right">${b}</b></div>`).join('') || '<p class="note">시세 자료가 없는 단지예요. 호가를 넣어 보세요.</p>'}</div>
      ${gr.length ? `<div class="card"><h3>직접 보니</h3>${gr.map(([v, l, x]) => `<div class="rp-g v${v}"><b>${l}</b><p>${x.map(i => i[1]).join(' · ')}</p></div>`).join('')}</div>` : ''}
      <div class="card" data-fcard hidden><h3>사진과 자료</h3><div class="rp-files" data-files></div></div>
      ${cur.good || cur.bad ? `<div class="card">${cur.good ? `<h3>마음에 든 점</h3><p class="rp-t">${esc(cur.good)}</p>` : ''}${cur.bad ? `<h3>걸리는 점</h3><p class="rp-t">${esc(cur.bad)}</p>` : ''}</div>` : ''}
      <button class="h-btn" data-share>공유하기</button><div class="h-split" style="margin-top:10px"><button class="h-btn sub" data-edit>고치기</button><button class="h-btn danger" data-del>지우기</button></div>
      <textarea class="rp-copy" readonly hidden rows="10" aria-label="보고서 글"></textarea>
      <p class="source">시세는 보고서를 쓴 때의 국토교통부 실거래 중간값${cur.asOf ? ` (${cur.asOf} 기준)` : ''}이에요. 평가는 직접 느낀 점이라 집의 가치를 매기는 점수가 아니에요.</p></section>`;
    root.querySelector('[data-back]').onclick = () => nav.setRep({ mode: 'list' });
    root.querySelector('[data-edit]').onclick = () => nav.setRep({ mode: 'edit' });
    root.querySelector('[data-del]').onclick = () => nav.delReport(cur.id);
    drawFiles(root, cur, false, nav);
    let pics = []; listFiles(cur.id).then(l => { pics = l.map((f, i) => new File([f.blob], f.kind === 'pdf' ? `report-${i + 1}.pdf` : `photo-${i + 1}.jpg`, { type: f.blob.type })); }).catch(() => {});
    root.querySelector('[data-share]').onclick = async () => {
      const t = toText(cur, parts);
      try { if (navigator.share) { const d = { text: t, files: pics }; await navigator.share(pics.length && navigator.canShare && navigator.canShare(d) ? d : { text: t }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(t); nav.toast('복사했어요. 카톡에 붙여 넣으세요'); }
      catch { const a = root.querySelector('.rp-copy'); a.hidden = false; a.value = t; a.focus(); a.select(); nav.toast('아래 글을 길게 눌러 복사하세요'); }
    };
    return;
  }
  const dots = r => { const [g, m, b] = count(r); return `<span class="rp-bar">${'<i class="v2"></i>'.repeat(g)}${'<i class="v1"></i>'.repeat(m)}${'<i class="v0"></i>'.repeat(b)}</span>`; };
  root.innerHTML = `<section class="screen rep">${back('홈')}<div class="page-head"><h1>임장 보고서</h1><p>${reports.length ? `${reports.length}곳을 기록했어요. 나란히 놓고 비교해 보세요.` : '가 본 집을 남겨 두면 나중에 비교하기 쉬워요.'}</p></div>
    <button class="h-btn" data-new style="margin-bottom:14px"><svg><use href="#i-plus"/></svg>새 보고서 쓰기</button>
    ${reports.map(r => `<button class="st-pick rp-c" data-v="${r.id}"><b>${esc(r.name)}</b><small>${r.date.replaceAll('-', '.')} · ${r.size}㎡ · ${r.ask ? `호가 ${won(r.ask)}` : r.price ? `실거래 ${won(r.price)}` : '시세 없음'}${r.files ? ` · 사진·자료 ${r.files}개` : ''}</small>${dots(r)}<small>${headline(r)}${r.feel ? ` · ${FEEL.find(f => f[0] === r.feel)[1]}` : ''}</small></button>`).join('')}
    ${reports.length ? '' : `<div class="card"><div class="mc-c">${mascot('note', 170)}</div><h3>이렇게 써요</h3><p class="rp-t">① 단지를 고르면 시세가 자동으로 들어가요<br>② 걸으면서 9가지를 좋음·보통·아쉬움으로 누르고 사진을 넣어요<br>③ 다 쓰면 글로 만들어 카톡으로 보낼 수 있어요</p></div>`}</section>`;
  root.querySelector('[data-back]').onclick = () => nav.home();
  root.querySelector('[data-new]').onclick = () => nav.setRep({ mode: 'pick', q: '' });
  $('[data-v]').forEach(b => (b.onclick = () => nav.setRep({ mode: 'view', id: b.dataset.v })));
}

/** 두 판의 nav에 붙이는 공용 동작. get/set은 보고서 목록과 화면 상태를 읽고 써요 */
export function reportActions({ S, save, render, go, toast }) {
  let armed = null;
  return {
    openReports() { S.rep = { ...REP_DEFAULT }; go(); },
    writeReport(cid, size) { this.addReport(newReport(COMPLEXES.find(c => c.id === cid), size)); },
    setRep(p) { S.rep = { ...S.rep, ...p }; go(); },
    addReport(r) { if (S.reports.length >= 100) return toast('100개까지 쓸 수 있어요'); S.reports = [r, ...S.reports]; S.rep = { mode: 'edit', id: r.id, q: '' }; save(); go(); },
    editReport(id, p, quiet) { S.reports = S.reports.map(r => (r.id === id ? { ...r, ...p } : r)); save(); if (!quiet) render(false); },
    delReport(id) { if (armed !== id) { armed = id; toast('한 번 더 누르면 지워요'); return; } armed = null; S.reports = S.reports.filter(r => r.id !== id); delFilesOf(id).catch(() => {}); S.rep = { ...REP_DEFAULT }; save(); go(); toast('지웠어요'); },
  };
}
