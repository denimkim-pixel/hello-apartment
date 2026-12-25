"""홈 화면 아이콘 만들기: python3 tools/icon/build.py  (tools/icon/appicon.svg → site/*.png)
전신 소라게(매미님 원본). maskable만 조금 작게 넣어 동그랗게 잘려도 다리가 남게 해요."""
import asyncio, re, pathlib
from playwright.async_api import async_playwright
R = pathlib.Path(__file__).resolve().parents[2]
ART = re.sub(r'^<svg[^>]*>|</svg>\s*$', '', (R / 'tools/icon/appicon.svg').read_text().strip())
OUT = [('apple-touch-icon.png', 180, 1), ('icon-192.png', 192, 1), ('icon-512.png', 512, 1), ('icon-maskable-512.png', 512, .84)]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page()
        for f, px, k in OUT:
            await pg.set_viewport_size({'width': px, 'height': px})
            await pg.set_content(f'<style>body{{margin:0}}svg{{display:block}}</style><svg xmlns="http://www.w3.org/2000/svg" width="{px}" height="{px}" viewBox="0 0 200 200"><rect width="200" height="200" fill="#FFDE79"/><g transform="translate({100-100*k} {100-100*k}) scale({k})">{ART}</g></svg>')
            await pg.screenshot(path=str(R / 'site' / f))
        await b.close()
asyncio.run(main())
