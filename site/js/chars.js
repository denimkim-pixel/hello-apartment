// 동글동글 캐릭터 (헬로 시리즈 오리지널)
const SKIN = '#FFD9B8', BLUSH = '#FF9FA8';

export function person(x, y, s, { shirt, hair, long }) {
  const r = 15 * s;
  return `<g transform="translate(${x},${y})">
    <ellipse cx="0" cy="${34 * s}" rx="${16 * s}" ry="${4 * s}" fill="#0002"/>
    <rect x="${-12 * s}" y="${8 * s}" width="${24 * s}" height="${24 * s}" rx="${11 * s}" fill="${shirt}"/>
    ${long ? `<rect x="${-r}" y="${-r * 0.9}" width="${2 * r}" height="${r * 1.9}" rx="${r}" fill="${hair}"/>` : ''}
    <circle cx="0" cy="0" r="${r}" fill="${SKIN}"/>
    <path d="M${-r},${-1 * s} a${r},${r} 0 0 1 ${2 * r},0 q${-r * 0.6},${-r * 0.55} ${-r},${-r * 0.2} q${-r * 0.5},${r * 0.3} ${-r},${r * 0.2}z" fill="${hair}"/>
    <circle cx="${-5 * s}" cy="${2 * s}" r="${1.9 * s}" fill="#3A2A20"/><circle cx="${5 * s}" cy="${2 * s}" r="${1.9 * s}" fill="#3A2A20"/>
    <circle cx="${-9 * s}" cy="${7 * s}" r="${2.6 * s}" fill="${BLUSH}" opacity=".7"/><circle cx="${9 * s}" cy="${7 * s}" r="${2.6 * s}" fill="${BLUSH}" opacity=".7"/>
    <path d="M${-3 * s},${8 * s} q${3 * s},${3 * s} ${6 * s},0" stroke="#3A2A20" stroke-width="${1.4 * s}" fill="none" stroke-linecap="round"/>
  </g>`;
}

const heart = (x, y, s) => `<path transform="translate(${x},${y}) scale(${s})" d="M0,4 C-6,-3 -12,3 0,12 C12,3 6,-3 0,4z" fill="#FF7A90"/>`;

// type: solo | couple | family
export function cast(type, { happy = true, w = 140 } = {}) {
  const A = { shirt: '#7FA7E0', hair: '#4A3426' }, B = { shirt: '#F2A7B5', hair: '#5A3A2A', long: true }, K = { shirt: '#FFD45C', hair: '#4A3426' };
  let g = '';
  if (type === 'solo') g = person(70, 46, 1.25, A) + `<g transform="translate(104,82)"><ellipse rx="11" ry="8" fill="#F6A04D"/><circle cx="9" cy="-7" r="7" fill="#F6A04D"/><path d="M5,-13 l2,-5 l3,5z M10,-13 l3,-5 l2,6z" fill="#F6A04D"/></g>`;
  if (type === 'couple') g = person(48, 46, 1.15, A) + person(94, 46, 1.15, B);
  if (type === 'family') g = person(36, 44, 1.1, A) + person(104, 44, 1.1, B) + person(70, 62, 0.75, K);
  const hearts = happy ? heart(70, 4, 0.9) + heart(30, 12, 0.6) + heart(112, 14, 0.6) : '';
  return `<svg class="cast" viewBox="0 0 140 100" width="${w}" aria-hidden="true">${hearts}${g}</svg>`;
}

export const HOUSEHOLD = {
  solo: { label: '혼자', desc: '나만의 첫 집', mine: '내 집' },
  couple: { label: '둘이', desc: '신혼·예비부부', mine: '우리 집' },
  family: { label: '아이와 함께', desc: '아이 방이 필요해요', mine: '우리 집' },
};
