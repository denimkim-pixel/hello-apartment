# 앱 아이콘(크림 바탕 진녹색 집)
import cairosvg,sys
def svg(pad): 
    s=512-2*pad; k=s/24
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#24684d"/><g transform="translate({pad},{pad}) scale({k})"><path d="M3 11 12 3.5 21 11v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" fill="#f5f6ef"/><path d="M9.5 21v-6.5h5V21z" fill="#cce5a3"/></g></svg>'
for f,z,p in [('icon-192.png',192,90),('icon-512.png',512,90),('icon-maskable-512.png',512,130),('apple-touch-icon.png',180,90)]:
    cairosvg.svg2png(svg(p).encode(),write_to='site/'+f,output_width=z,output_height=z)
