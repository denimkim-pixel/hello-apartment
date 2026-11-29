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

// 금액 숨기기: 숫자를 ●로
export const hide = s => s.replace(/[0-9]/g, '●');
