// 넷리파이 묶기: 사이트 이름에 따라 개인판 또는 공개판을 dist/에 만들어요.
// hello-naejip-my → 개인판(팀 로그인으로 잠근 사이트에서만) · 그 밖의 이름 → 공개판(개인 값 없음)
import { cpSync, rmSync, existsSync } from 'node:fs';
if (process.env.SITE_NAME === 'hello-naejip-my') {
  if (!existsSync('site/js/data/me.js')) throw Error('개인 값 파일(me.js)이 저장소에 아직 없어요. 저장소를 비공개로 바꾼 뒤 넣어요.');
  rmSync('dist', { recursive: true, force: true }); cpSync('site', 'dist', { recursive: true });
  console.log('개인판을 묶었어요');
} else await import('./build-public.mjs');
