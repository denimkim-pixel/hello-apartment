"""홈 화면 아이콘 만들기: python3 tools/icon/build.py  (site/img/face.svg → site/*.png)
일반 아이콘은 얼굴을 크게, maskable은 동그랗게 잘려도 안전하게(가운데 80% 원 안) 놓아요."""
import asyncio, re, pathlib
from playwright.async_api import async_playwright
R = pathlib.Path(__file__).resolve().parents[2]
FACE = re.sub(r'^<svg[^>]*>|</svg>\s*$', '', (R / 'site/img/face.svg').read_text().strip())
BG = '#FFDE79'
def svg(px, k, bg=BG):  # k: 그림이 차지하는 비율, 그림의 실제 범위 가운데(100, 100)를 아이콘 가운데로
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{px}" height="{px}" viewBox="0 0 200 200"><rect width="200" height="200" fill="{bg}"/><g transform="translate({100-100*k} {100-100*k}) scale({k})">{FACE}</g></svg>'
OUT = [('apple-touch-icon.png', 180, .8), ('icon-192.png', 192, .8), ('icon-512.png', 512, .8), ('icon-maskable-512.png', 512, .72)]
async def main(out=OUT, to=R / 'site', bg=BG):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page()
        for f, px, k in out:
            await pg.set_viewport_size({'width': px, 'height': px})
            await pg.set_content(f'<style>body{{margin:0}}svg{{display:block}}</style>{svg(px, k, bg)}')
            await pg.screenshot(path=str(to / f))
        await b.close()
if __name__ == '__main__': asyncio.run(main())
