// 🌱 첫 화면 — 시세 자료를 불러오는 동안 내집이가 인사해요. 누르면 바로 넘어가요.
import { mascot, mascotFace } from './mascot.js';
const mk = document.querySelector('.brand-mark'); if (mk) { mk.innerHTML = mascotFace(40); mk.classList.add('mc-logo'); }
const el = document.getElementById('splash'), t0 = Date.now();
if (el) {
  el.querySelector('.sp-m').innerHTML = mascot('hello', 230);
  let ready = false, tapped = false, gone = false;
  const hide = () => { if (gone || !ready) return; gone = true; el.classList.add('bye'); setTimeout(() => { el.remove(); document.dispatchEvent(new Event('splash-done')); }, 260); };
  const plan = () => { if (ready) setTimeout(hide, tapped ? 0 : Math.max(0, 1300 - (Date.now() - t0))); };
  el.onclick = () => { tapped = true; plan(); };
  const ok = () => { ready = true; plan(); };
  if (document.body.dataset.ready) ok(); else document.addEventListener('app-ready', ok);
  setTimeout(() => { if (!ready) el.querySelector('.sp-t').innerHTML = '불러오는 데 시간이 걸려요.<br><button onclick="location.reload()">다시 열기</button>'; }, 12000);
}
