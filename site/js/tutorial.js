// 👉 튜토리얼 — 내집이가 화면 아래에서 한 장씩 알려 줘요. 처음 한 번만 뜨고, 내 정보에서 다시 볼 수 있어요.
import { mascot } from './mascot.js';
export function runTutorial(steps, onEnd) {
  document.getElementById('tuto')?.remove();
  const box = document.createElement('div'); box.id = 'tuto'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '사용법');
  document.body.append(box); let i = 0;
  const mark = t => document.querySelectorAll('.h-nav [data-tab]').forEach(b => b.classList.toggle('tuto-on', b.dataset.tab === t));
  const end = () => { mark(null); box.remove(); document.removeEventListener('keydown', key); onEnd && onEnd(); };
  const key = e => { if (e.key === 'Escape') end(); };
  const draw = () => { const s = steps[i], last = i === steps.length - 1; mark(s.tab || null);
    box.innerHTML = `<div class="tu-c" tabindex="-1"><div class="tu-m">${mascot(s.pose, 150)}</div><h2>${s.title}</h2><p>${s.text}</p>
      <div class="tu-d" aria-label="${steps.length}장 중 ${i + 1}장">${steps.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <button class="h-btn" data-n>${last ? s.go || '시작하기' : '다음'}</button><div class="tu-b">${i ? '<button class="link" data-p>이전</button>' : '<span></span>'}${last ? '<span></span>' : '<button class="link" data-x>건너뛰기</button>'}</div></div>`;
    box.querySelector('[data-n]').onclick = () => { if (last) end(); else { i++; draw(); } };
    const p = box.querySelector('[data-p]'), x = box.querySelector('[data-x]'); if (p) p.onclick = () => { i--; draw(); }; if (x) x.onclick = end; box.querySelector('.tu-c').focus({ preventScroll: true }); };
  document.addEventListener('keydown', key); draw();
}
/** 첫 화면이 사라진 뒤 실행 */
export function afterSplash(fn) { document.getElementById('splash') ? document.addEventListener('splash-done', fn, { once: true }) : fn(); }
export function appReady() { document.body.dataset.ready = '1'; document.dispatchEvent(new Event('app-ready')); }
