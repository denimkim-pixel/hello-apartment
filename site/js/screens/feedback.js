// 의견 보내기 — 넷리파이 Forms로 보내요. index.html의 숨은 form(name="feedback")과 칸 이름이 같아야 해요.
// 사용자의 숫자(모은 돈·소득 등)는 절대 넣지 않아요. 보내는 것은 화면에 적힌 것뿐이에요.
import { mascot, perch } from '../mascot.js';
import { esc } from '../format.js';
import { VERSION } from '../version.js';

const KINDS = ['불편해요', '숫자가 이상해요', '이런 게 있으면 좋겠어요', '좋아요'];
const WHERE = ['홈', '피드', '집 찾기', '시장', '임장 보고서', '다른 곳'];
const HINT = { 불편해요: '어디서 막혔는지 적어 주세요', '숫자가 이상해요': '어느 아파트나 화면의 숫자인지 적어 주세요', '이런 게 있으면 좋겠어요': '있으면 자주 쓸 것 같은 기능을 적어 주세요', 좋아요: '어떤 점이 좋았는지 적어 주세요' };
const blank = () => ({ kind: '', where: '', text: '', state: '' });
let D = blank(); // 다른 화면에 다녀와도 쓰던 글이 남아 있게

async function send() {
  if (/claude/.test(location.hostname)) throw new Error('preview'); // 미리보기에는 받는 곳이 없어요
  const body = new URLSearchParams({ 'form-name': 'feedback', kind: D.kind, where: D.where, message: D.text.trim(), version: VERSION, 'bot-field': '' });
  const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() });
  if (!r.ok) throw new Error(String(r.status));
}

export function renderFeedback(root, nav) {
  const back = '<button class="h-back" data-back><svg><use href="#i-back"/></svg>내 정보</button>';
  if (D.state === 'done') {
    root.innerHTML = `<section class="screen">${back}<div class="empty-box fb-done">${mascot('happy', 170)}<h2>잘 받았어요, 고마워요!</h2><p>하나씩 읽고 앱을 고칠 때 쓸게요.</p><button class="h-btn" data-home>홈으로</button><button class="h-btn sub" data-more>하나 더 보내기</button></div></section>`;
    root.querySelector('[data-back]').onclick = () => { D = blank(); nav.tab('my'); };
    root.querySelector('[data-home]').onclick = () => { D = blank(); nav.home(); };
    root.querySelector('[data-more]').onclick = () => { D = blank(); renderFeedback(root, nav); };
    return;
  }
  const chips = (k, list) => `<div class="fb-chips" role="group" aria-labelledby="fb-${k}">${list.map(v => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${D[k] === v}">${v}</button>`).join('')}</div>`;
  root.innerHTML = `<section class="screen">${back}${perch('<h1>의견 보내기</h1><p>한 줄이어도 큰 도움이 돼요</p>', 'hello')}
    <div class="card fb">
      <h3 id="fb-kind">어떤 의견인가요?</h3>${chips('kind', KINDS)}
      <h3 id="fb-where">어느 화면이었나요? <small>안 골라도 돼요</small></h3>${chips('where', WHERE)}
      <h3><label for="fb-text">자세히 알려 주세요</label></h3>
      <textarea id="fb-text" rows="5" maxlength="1000" placeholder="${HINT[D.kind] || '느낀 그대로 편하게 적어 주세요'}">${esc(D.text)}</textarea>
      <p class="fb-err" role="alert" ${D.state === 'fail' ? '' : 'hidden'}>보내지 못했어요. 쓴 글은 그대로 있으니 인터넷을 확인하고 다시 눌러 주세요.</p>
      <button class="h-btn" data-send>보내기</button>
      <p class="note">적은 글과 앱 버전이 Netlify라는 서비스로 전달되고, 접속 주소(IP) 같은 기본 기록이 함께 남아요. 모은 돈, 소득, 담은 집은 보내지 않아요. 이름을 받지 않아 답장은 못 드리니 이름이나 전화번호는 적지 마세요.</p>
    </div></section>`;
  const t = root.querySelector('#fb-text'), btn = root.querySelector('[data-send]');
  t.oninput = () => { D.text = t.value; };
  root.querySelector('[data-back]').onclick = () => nav.tab('my');
  root.querySelectorAll('[data-k]').forEach(b => (b.onclick = () => {
    const { k, v } = b.dataset; D[k] = D[k] === v ? '' : v;
    root.querySelectorAll(`[data-k="${k}"]`).forEach(x => x.setAttribute('aria-pressed', x.dataset.v === D[k]));
    if (k === 'kind') t.placeholder = HINT[D.kind] || '느낀 그대로 편하게 적어 주세요';
  }));
  btn.onclick = async () => {
    if (!D.kind) return nav.toast('어떤 의견인지 골라 주세요');
    if (D.text.trim().length < 2) { nav.toast('내용을 한 줄만 적어 주세요'); return t.focus(); }
    btn.disabled = true; btn.textContent = '보내는 중';
    try { await send(); D = { ...blank(), state: 'done' }; } catch { D.state = 'fail'; }
    if (!btn.isConnected) return; // 그사이 다른 화면으로 갔으면 그대로 둬요
    renderFeedback(root, nav); if (D.state === 'done') window.scrollTo(0, 0); else D.state = '';
  };
}
