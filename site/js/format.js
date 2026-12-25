import { EOK, MAN } from './rules-2026.js';

// 원 → "3.35억", "1,155만", "0원"
export function won(v, { sign = false } = {}) {
  const s = sign ? (v > 0 ? '+' : v < 0 ? '−' : '') : (v < 0 ? '−' : '');
  const a = Math.abs(v);
  if (a >= EOK) {
    const e = a / EOK;
    const txt = e >= 10 ? e.toFixed(1) : e.toFixed(2);
    return s + txt.replace(/\.?0+$/, '') + '억';
  }
  if (a >= MAN) return s + Math.round(a / MAN).toLocaleString('ko-KR') + '만';
  return a === 0 ? '0원' : s + Math.round(a).toLocaleString('ko-KR') + '원';
}

export const pct = (r, d = 1) => (r * 100).toFixed(d).replace(/\.0$/, '') + '%';

export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** 끝에 '원'까지 붙인 금액 (0원, 5,000만원, 1.2억원) */
export const wonw = v => { const t = won(v); return t.endsWith('원') ? t : t + '원'; };
/** 받침에 맞는 와/과 */
export const wa = s => { const c = s.charCodeAt(s.length - 1) - 0xac00; return s + (c >= 0 && c <= 11171 && c % 28 ? '과' : '와'); };

/** 받침에 맞는 조사 붙이기: josa('목동', '은', '는'). 한글로 끝나지 않으면 숫자 읽는 소리로 골라요 */
export const josa = (s, a, b) => { const t = s.replace(/[)\]\s]+$/, ''), ch = t.at(-1) || '', c = ch.charCodeAt(0) - 0xac00; return s + ((c >= 0 && c <= 11171 ? c % 28 : /[013678LMNR]/i.test(ch)) ? a : b); };
