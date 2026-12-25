// 🏠 마스코트 '홈이' — 지붕을 쓴 작은 집, 굴뚝엔 새싹. 직접 그린 캐릭터라 어디든 써도 돼요.
export const MASCOT = '홈이';
const INK = '#2b3a30';
const FACE = {
  hello: `<circle cx="82" cy="118" r="5.5" fill="${INK}"/><circle cx="118" cy="118" r="5.5" fill="${INK}"/><path d="M90 129q10 11 20 0" fill="#c8553d" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`,
  happy: `<path d="M75 119q7-9 14 0M111 119q7-9 14 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M88 128q12 15 24 0z" fill="#c8553d" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`,
  look: `<circle cx="85" cy="117" r="5.5" fill="${INK}"/><circle cx="121" cy="117" r="5.5" fill="${INK}"/><path d="M96 131q7 5 14 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
};
const ARM = `fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"`;
const POSE = {
  hello: `<path d="M50 135q-14 8-16 20" ${ARM}/><g class="mc-wave"><path d="M150 128q18-8 20-30" ${ARM}/><circle cx="171" cy="95" r="6" fill="#fffaf0" stroke="${INK}" stroke-width="4"/></g>`,
  happy: `<path d="M50 128q-16-10-18-28M150 128q16-10 18-28" ${ARM}/><path d="M22 78l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM182 72l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#e9b949"/>`,
  look: `<path d="M50 135q-14 8-16 20M150 135q10 0 16-6" ${ARM}/><path d="M170 124l14 18" stroke="#8a5a2b" stroke-width="8" stroke-linecap="round"/><circle cx="160" cy="108" r="19" fill="#d8ecf0" fill-opacity=".8" stroke="${INK}" stroke-width="5"/><path d="M150 103q4-7 10-7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  note: `<path d="M50 135q-14 8-16 20M150 132q12 2 16 10" ${ARM}/><g transform="rotate(8 168 140)"><rect x="150" y="118" width="38" height="48" rx="5" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="160" y="112" width="18" height="10" rx="4" fill="#e9b949" stroke="${INK}" stroke-width="3"/><path d="M158 134l4 4 7-8M158 150l4 4 7-8" fill="none" stroke="#3f8f68" stroke-width="3.5" stroke-linecap="round"/><path d="M174 136h7M174 152h7" stroke="#b9c5b8" stroke-width="3" stroke-linecap="round"/></g>`,
};
export function mascot(pose = 'hello', size = 140) {
  const face = pose === 'note' ? 'happy' : pose;
  return `<svg class="mascot" viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="마스코트 ${MASCOT}" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="100" cy="188" rx="54" ry="7" fill="${INK}" opacity=".12"/>
    <path d="M82 170v13M118 170v13" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M74 185h11M115 185h11" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
    <rect x="128" y="38" width="17" height="34" rx="3" fill="#e2b27a" stroke="${INK}" stroke-width="4"/>
    <g class="mc-leaf"><path d="M136 38V24" stroke="#3f8f68" stroke-width="4" stroke-linecap="round"/><path d="M136 27q-13 1-15-11 13-2 15 11zM136 23q0-12 13-13 1 12-13 13z" fill="#7fbf6b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>
    <path d="M50 92h100v66q0 16-16 16H66q-16 0-16-16z" fill="#fffaf0" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M93 35q7-6 14 0l58 50q8 9-4 11H39q-12-2-4-11z" fill="#3f8f68" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M58 82h20M90 82h20M122 82h20M76 67h18M106 67h18" stroke="#2f7352" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="70" cy="130" rx="8" ry="5" fill="#f2a58e" opacity=".75"/><ellipse cx="130" cy="130" rx="8" ry="5" fill="#f2a58e" opacity=".75"/>
    ${FACE[face] || FACE.hello}
    <path d="M89 174v-13q0-11 11-11t11 11v13z" fill="#e2b27a" stroke="${INK}" stroke-width="4"/><circle cx="106" cy="163" r="2" fill="${INK}"/>
    ${POSE[pose] || POSE.hello}</svg>`;
}
