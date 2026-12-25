// 👤 MY — 내 숫자 · 데이터 관리 · 앱 정보
import { ME_FIELDS } from './me.js';
import { esc } from '../format.js';

const toIn = (v, u) => (u === '억' ? +(v / 1e8).toFixed(2) : Math.round(v / 1e4));
const fromIn = (x, u) => (u === '억' ? x * 1e8 : x * 1e4);

export function renderMy(root, { ME, v, saved }, nav) {
  const need = new Set(ME.need || []);
  root.innerHTML = `
    <section class="screen my">
      <div class="page-head"><h1>MY</h1><p>내 자산과 목표를 설정해요. 홈·지도·도구가 이 숫자로 계산돼요.</p></div>
      <article class="card"><div class="h-row"><h2 style="margin:0">내 숫자</h2><span class="h-chip" style="background:var(--light);color:var(--green)"><svg style="width:13px;height:13px"><use href="#i-lock"/></svg>이 앱에만 저장</span></div>
        <div class="h-form">${ME_FIELDS.map(([k, label, u]) => `<div class="h-field"><label for="m-${k}">${label}${need.has(k) ? '<i>가정값</i>' : ''}</label>
          <div class="h-ctl ${need.has(k) ? 'need' : ''}"><input id="m-${k}" type="number" inputmode="decimal" step="${u === '억' ? '0.1' : '100'}" value="${toIn(v[k] || 0, u)}" data-k="${k}" data-u="${u}"><span class="unit">${u === '억' ? '억원' : '만원'}</span></div></div>`).join('')}</div>
        <p class="h-muted" style="margin:12px 0 0">노란 칸은 제가 가정한 값이에요. 실제 숫자로 바꾸면 홈의 시나리오·지도 예산·도구 기본값이 다시 계산돼요.</p>
        <button class="h-btn sub" data-act="defaults" style="margin-top:10px">처음 값으로 되돌리기</button></article>

      <article class="card"><h3>데이터 관리</h3><p class="note">백업 파일로 다른 기기나 다음 버전에 옮길 수 있어요. 보고서 사진은 용량이 커서 백업에 들어가지 않아요.</p>
        <div class="h-split"><button class="h-btn sub" data-act="export">JSON 백업</button><button class="h-btn sub" data-act="import">JSON 가져오기</button></div>
        <input type="file" accept=".json,application/json" data-file hidden>
        <button class="h-btn danger" data-act="reset" style="margin-top:10px">모든 기록 지우기</button>
        <p class="h-muted" style="margin:8px 0 0">${saved ? '이 브라우저에 자동 저장되고 있어요.' : '이 환경에서는 저장이 안 될 수 있어요. 백업을 권해요.'}</p></article>

      <article class="card"><h3>앱 정보</h3><p class="note">헬로! 내집마련 · 1.0.1 개인판 (로드맵 + 준비 점검 + 임장 보고서 + 실거래가 지도 + 동네 비교 + 계산 도구)</p>
        <p class="h-muted" style="margin:8px 0 0">시세: 국토교통부 아파트매매 실거래가(2017.1~2026.12). 로그인·서버 전송 없이 동작해요. 사파리에서 공유 → 홈 화면에 추가하면 앱처럼 쓸 수 있어요.</p>
        <button class="h-btn sub" data-act="tuto" style="margin-top:10px">사용법 다시 보기</button>
        <button class="h-btn sub" data-act="game" style="margin-top:10px">예전 게임 모드 (7단계 여정)</button></article>
    </section>`;
  root.querySelectorAll('[data-k]').forEach(i => (i.onchange = () => { const x = +i.value; if (Number.isFinite(x)) nav.setMe(i.dataset.k, Math.max(0, fromIn(x, i.dataset.u))); }));
  const file = root.querySelector('[data-file]');
  root.querySelector('[data-act="defaults"]').onclick = () => nav.resetMe();
  root.querySelector('[data-act="export"]').onclick = () => nav.exportData();
  root.querySelector('[data-act="import"]').onclick = () => file.click();
  file.onchange = async () => { const f = file.files[0]; if (f) nav.importData(await f.text()); file.value = ''; };
  root.querySelector('[data-act="reset"]').onclick = () => nav.resetAll();
  root.querySelector('[data-act="tuto"]').onclick = () => nav.tutorial();
  root.querySelector('[data-act="game"]').onclick = () => nav.journey();
}
