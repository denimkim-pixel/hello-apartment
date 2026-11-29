// 🎬 엔딩 — 선택지와 엔딩별 프롤로그 장면 (밝은 톤, 오리지널 그림)
import { EOK } from '../rules-2026.js';

export const ENDINGS = {
  first: { emoji: '🌱', title: '아직 몰라요, 첫 집부터', price: 9 * EOK, area: 59, sky: ['#FFE9C7', '#CFEFFF'],
    line: '작아도 괜찮아. 처음으로 내 이름이 적힌 현관문.' },
  commute: { emoji: '🚇', title: '직장 30분', price: 12 * EOK, area: 84, sky: ['#FFF3D6', '#BDE6FF'],
    line: '출근길 30분. 이제 저녁이 있는 삶.' },
  school: { emoji: '🎒', title: '학군지 입성', price: 16 * EOK, area: 84, sky: ['#FFF6DA', '#C9F0DA'],
    line: '아이가 걸어서 학교에 간다. 학원가까지 5분.' },
  river: { emoji: '🌉', title: '한강뷰', price: 20 * EOK, area: 84, sky: ['#FFD9B8', '#BFE3FF'],
    line: '거실 창 가득 한강이 흐른다.' },
  gangnam: { emoji: '🏙', title: '강남입성', price: 24 * EOK, area: 84, sky: ['#FFC9A8', '#C7D8FF'],
    line: '드디어 강남. 창밖으로 도시 불빛이 반짝인다.' },
  custom: { emoji: '✏️', title: '내 맘대로', price: 12 * EOK, area: 84, sky: ['#FFF0D0', '#D4EEFF'],
    line: '내가 고른 동네, 내가 고른 집.' },
};

const sun = (x, y) => `<circle cx="${x}" cy="${y}" r="26" fill="#FFE58A" opacity=".95"/><circle cx="${x}" cy="${y}" r="40" fill="#FFE58A" opacity=".25"/>`;
const cloud = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})" fill="#fff" opacity=".9"><circle cx="0" cy="0" r="12"/><circle cx="14" cy="-6" r="15"/><circle cx="30" cy="0" r="11"/><rect x="0" y="0" width="30" height="11"/></g>`;
const tree = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><rect x="-3" y="0" width="6" height="14" rx="2" fill="#B5835A"/><circle cx="0" cy="-6" r="13" fill="#7FCB93"/><circle cx="-5" cy="-10" r="5" fill="#A6E3B5"/></g>`;

function tower(x, w, h, c, win = '#FFF3B0') {
  let wins = '';
  for (let yy = 240 - h + 10; yy < 228; yy += 14) for (let xx = x + 6; xx < x + w - 6; xx += 10) wins += `<rect x="${xx}" y="${yy}" width="5" height="7" rx="1" fill="${win}" opacity=".85"/>`;
  return `<rect x="${x}" y="${240 - h}" width="${w}" height="${h}" rx="6" fill="${c}"/>${wins}`;
}

// 1장면: 동네 바깥 풍경
export function sceneOutside(key) {
  const e = ENDINGS[key];
  const sky = `<defs><linearGradient id="sk-${key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${e.sky[1]}"/><stop offset="1" stop-color="${e.sky[0]}"/></linearGradient></defs>
    <rect width="360" height="240" fill="url(#sk-${key})"/>`;
  let body = '';
  if (key === 'gangnam') {
    body = sun(290, 70) + cloud(40, 50) + cloud(200, 34, .8)
      + tower(10, 46, 120, '#8FA6D9') + tower(60, 40, 170, '#7B92CC') + tower(104, 52, 140, '#A3B6E6') + tower(160, 38, 205, '#6E86C4')
      + tower(202, 50, 150, '#93A9DD') + tower(256, 42, 185, '#7F96CF') + tower(302, 52, 130, '#A9BBE8')
      + `<rect y="226" width="360" height="14" fill="#9AD1A8"/>`;
  } else if (key === 'river') {
    body = sun(70, 80) + cloud(220, 44) + tower(0, 60, 110, '#A9BBE8') + tower(64, 44, 90, '#C3CFF0') + tower(250, 50, 120, '#A9BBE8') + tower(304, 56, 95, '#C3CFF0')
      + `<rect y="150" width="360" height="90" fill="#7EC8F0"/>`
      + Array.from({ length: 8 }, (_, i) => `<path d="M${i * 48},${180 + (i % 2) * 18} q12,-6 24,0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`).join('')
      + `<path d="M-10,150 Q90,95 190,150 Q290,95 380,150" stroke="#F07F6C" stroke-width="6" fill="none"/><rect y="148" width="360" height="8" fill="#E9EEF2"/>`;
  } else if (key === 'school') {
    body = sun(300, 60) + cloud(60, 44) + tree(30, 214) + tree(330, 210, 1.2)
      + `<rect x="80" y="110" width="200" height="116" rx="8" fill="#FFE1B8"/><rect x="150" y="76" width="60" height="44" rx="6" fill="#FFD08A"/>
         <circle cx="180" cy="98" r="11" fill="#fff"/><path d="M180,91 v7 h6" stroke="#6E86C4" stroke-width="2.5" fill="none" stroke-linecap="round"/>
         <rect x="210" y="40" width="3" height="40" fill="#8A8F9C"/><path d="M213,42 h24 l-6,7 l6,7 h-24z" fill="#F07F6C"/>`
      + Array.from({ length: 6 }, (_, i) => `<rect x="${96 + (i % 3) * 66}" y="${130 + Math.floor(i / 3) * 40}" width="38" height="24" rx="4" fill="#BFE6FF"/>`).join('')
      + `<rect x="166" y="190" width="28" height="36" rx="4" fill="#B5835A"/><rect y="226" width="360" height="14" fill="#9AD1A8"/>`;
  } else if (key === 'commute') {
    body = sun(80, 64) + cloud(230, 50) + tower(240, 50, 140, '#A3B6E6') + tower(294, 60, 175, '#8FA6D9') + tower(0, 48, 100, '#C3CFF0')
      + `<rect y="190" width="360" height="50" fill="#E9EEF2"/><rect y="200" width="360" height="5" fill="#B9C2D0"/>
         <rect x="50" y="150" width="210" height="48" rx="16" fill="#7FCB93"/><rect x="50" y="176" width="210" height="8" fill="#5BAF76"/>
         ${[70, 115, 160, 205].map(x => `<rect x="${x}" y="158" width="32" height="18" rx="4" fill="#E3F6FF"/>`).join('')}
         <circle cx="150" cy="92" r="30" fill="#fff" stroke="#6E86C4" stroke-width="5"/><text x="150" y="100" text-anchor="middle" font-size="20" font-weight="700" fill="#6E86C4" font-family="IBM Plex Mono, monospace">30'</text>`;
  } else {
    body = sun(290, 64) + cloud(50, 46) + cloud(180, 30, .7) + tree(40, 214) + tree(310, 214, 1.1)
      + `<rect x="110" y="100" width="140" height="126" rx="10" fill="#FFE1B8"/>`
      + Array.from({ length: 9 }, (_, i) => `<rect x="${124 + (i % 3) * 40}" y="${114 + Math.floor(i / 3) * 34}" width="28" height="22" rx="4" fill="#BFE6FF"/>`).join('')
      + `<rect x="165" y="200" width="30" height="26" rx="4" fill="#B5835A"/><rect y="226" width="360" height="14" fill="#9AD1A8"/>`;
  }
  return `<svg class="scene" viewBox="0 0 360 240" aria-hidden="true">${sky}${body}</svg>`;
}

// 3장면: 열쇠
export function sceneKey(key) {
  const e = ENDINGS[key];
  return `<svg class="scene" viewBox="0 0 360 240" aria-hidden="true">
    <defs><radialGradient id="kg" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#FFF6DA"/><stop offset="1" stop-color="${e.sky[1]}"/></radialGradient></defs>
    <rect width="360" height="240" fill="url(#kg)"/>
    ${Array.from({ length: 12 }, (_, i) => `<rect x="${178}" y="${20}" width="4" height="60" rx="2" fill="#FFE58A" opacity=".6" transform="rotate(${i * 30} 180 120)"/>`).join('')}
    <rect x="120" y="60" width="120" height="160" rx="10" fill="#C99A6B"/><rect x="130" y="70" width="100" height="150" rx="6" fill="#E0B07E"/>
    <circle cx="214" cy="150" r="6" fill="#FFE58A"/>
    <g transform="translate(180,128) rotate(-20)"><circle cx="0" cy="0" r="22" fill="#FFD45C" stroke="#E0A92E" stroke-width="4"/><circle cx="0" cy="0" r="8" fill="#E0B07E"/>
      <rect x="18" y="-5" width="60" height="10" rx="4" fill="#FFD45C"/><rect x="58" y="4" width="8" height="12" rx="2" fill="#FFD45C"/><rect x="70" y="4" width="8" height="9" rx="2" fill="#FFD45C"/></g>
    <text x="180" y="44" text-anchor="middle" font-size="22" font-weight="700" fill="#5A3A2A" font-family="IBM Plex Sans KR, sans-serif">${e.emoji} ${e.title}</text>
  </svg>`;
}
