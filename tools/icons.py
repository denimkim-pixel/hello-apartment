# 앱 아이콘: 진녹색 바탕에 마스코트 홈이
import cairosvg,subprocess
m=subprocess.check_output(['node','--input-type=module','-e',"import('./site/js/mascot.js').then(x=>console.log(x.mascot('happy',512)))"],text=True)
inner=m[m.index('>')+1:m.rindex('</svg>')]
def svg(p): s=512-2*p; return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#cfe3b4"/><g transform="translate({p},{p-6}) scale({s/200})">{inner}</g></svg>'
for f,z,p in [('icon-192.png',192,36),('icon-512.png',512,36),('icon-maskable-512.png',512,84),('apple-touch-icon.png',180,36)]:
    cairosvg.svg2png(svg(p).encode(),write_to='site/'+f,output_width=z,output_height=z)
