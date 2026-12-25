# 실제 경계 지도 만들기 → site/js/data/real/map.json, dong-*.json
# 구·시 경계: vuski/admdongkor ver20261001 (통계청 SGIS, 공공누리 1유형 · CC BY 4.0)
# 법정동 경계: KnellBalm/kr-admin-geojson (국가공간정보포털 2023-07) · 북쪽 육지: Natural Earth
# 쓰는 법: python3 tools/map/build.py <자료 폴더>   (폴더에 dong.geojson, kr/emd.geojson, ne/nk.json)
import json,sys,math,re,collections,os
import shapely
from shapely.geometry import shape,box,MultiPolygon,Polygon
from shapely.ops import unary_union,linemerge,polylabel
G=sys.argv[1]; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../site/js/data/real')
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../rt')); from codes import SEOUL,INCHEON,GYEONGGI
LON0,LAT1,K=126.0,38.4,11100; CX=math.cos(math.radians(37.5))
proj=lambda g: shapely.transform(g,lambda a: __import__('numpy').c_[(a[:,0]-LON0)*CX*K,(LAT1-a[:,1])*K])
polys=lambda g:[p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and p.area>0]
def path(g,minA=0):
    o=[]
    for p in polys(g):
        if p.area<minA: continue
        for r in [p.exterior,*p.interiors]:
            c=[(round(x),round(y)) for x,y in r.coords[:-1]]; c=[a for i,a in enumerate(c) if a!=c[i-1]]
            if len(c)<3: continue
            s=f'M{c[0][0]} {c[0][1]}l'; s+=' '.join(f'{b[0]-a[0]} {b[1]-a[1]}' for a,b in zip(c,c[1:])); o.append(s.replace(' -','-')+'z')
    return ''.join(o)
def lab(g):
    m=max(polys(g),key=lambda p:p.area); q=polylabel(m,tolerance=max(3,m.area**.5/60)); return [round(q.x),round(q.y)],[round(v) for v in m.bounds]
adm=collections.defaultdict(list); BB=box(125.9,36.7,128.0,38.4)
for f in json.load(open(f'{G}/dong.geojson'))['features']:
    p=f['properties']; g=shape(f['geometry'])
    if g.intersects(BB): adm[p['sgg']].append((p['adm_nm'].split()[-1],g))
def inch(tile,n,sgg):
    if sgg=='28200': return '구월' if n.startswith('구월') else '논현·서창' if re.match('논현|서창|남촌',n) else '간석·만수'
    if sgg=='28185': return '송도' if n.startswith('송도') else '연수'
    if sgg=='28275': return '청라' if n.startswith('청라') else '서해'
    return tile
grp=collections.defaultdict(list); used=set()
for n,c in SEOUL.items(): grp['seoul:'+n]+= [g for _,g in adm[c]]; used.add(c)
for n,cs in GYEONGGI.items():
    for c in cs: assert adm[c],c; grp['gyeonggi:'+n]+=[g for _,g in adm[c]]; used.add(c)
for n,c in INCHEON.items():
    used.add(c)
    for dn,g in adm[c]: grp['incheon:'+inch(n,dn,c)].append(g)
SIDO={'11','28','41'}
for c,v in adm.items():
    if c not in used: grp[('ctx:' if c[:2] in SIDO else 'far:')+c]+=[g for _,g in v]
keys=list(grp); raw=[proj(unary_union([x.buffer(0) for x in grp[k]])) for k in keys]
simp=dict(zip(keys,shapely.coverage_simplify(raw,6)))
rawd=dict(zip(keys,raw))
name={c:v for c,v in {'41250':'동두천','41500':'이천','41550':'안성','41650':'포천','41670':'여주','41800':'연천','41820':'가평','41830':'양평','28710':'강화','28720':''}.items()}
gu={}
for k in keys:
    if k[:4] in('ctx:','far:'): continue
    l,b=lab(simp[k]); gu[k]=[path(simp[k],300),*l,*b]
ctx=[[name.get(k[4:],''),path(simp[k],300),*lab(simp[k])[0]] for k in keys if k[:4]=='ctx:']
far=path(unary_union([simp[k] for k in keys if k[:4]=='far:']).simplify(25),2000)
nk=proj(shape(json.load(open(f'{G}/ne/nk.json'))).buffer(0).intersection(box(125.5,37.5,128.2,38.6)))
# 한강: 강 한가운데를 지나는 구·시 경계선을 이어 만든 중심선
S=lambda *n:[('seoul:' if x in SEOUL else 'gyeonggi:')+x for x in n]
north=S('파주','고양','은평','마포','용산','성동','광진','중랑','구리','남양주'); south=S('김포','강서','양천','영등포','동작','서초','강남','송파','강동','하남')
segs=[]
for a in north:
    for b in south:
        i=simp[a].boundary.intersection(simp[b].boundary)
        for x in (i.geoms if hasattr(i,'geoms') else [i]):
            if x.geom_type=='LineString': segs.append(x); 
river=linemerge(unary_union(segs)); L=[l for l in (river.geoms if hasattr(river,'geoms') else [river])]
print('river',[(round(l.length/100,1),[round(v) for v in (*l.coords[0],*l.coords[-1])]) for l in L])
rp=''.join('M'+' '.join(f'{round(x)} {round(y)}' for x,y in l.coords) for l in L if l.length>60)
json.dump({'src':'구·시 경계 통계청 SGIS(가공 vuski/admdongkor, CC BY 4.0) · 동 경계 국가공간정보포털','gu':gu,'ctx':ctx,'far':far,'nk':path(nk.simplify(15),500),'river':rp},open(f'{R}/map.json','w'),ensure_ascii=False,separators=(',',':'))
# 법정동
emd=[(f['properties'],proj(shape(f['geometry']).buffer(0))) for f in json.load(open(f'{G}/kr/emd.geojson'))['features'] if f['properties']['CTPRVN_CD'] in SIDO]
YJ={'중산동','운남동','운서동','운북동','을왕동','남북동','덕교동','무의동'}; GD={'검단동','마전동','당하동','원당동','불로동','대곡동','금곡동','왕길동','오류동'}
SP={'구월동':'구월','논현동':'논현·서창','고잔동':'논현·서창','서창동':'논현·서창','남촌동':'논현·서창','도림동':'논현·서창'}
def tile(p):
    s,n=p['SGG_NM'],p['EMD_KOR_NM']
    if p['CTPRVN_CD']=='11': return 'seoul:'+('중구' if s=='중구' else s[:-1])
    if p['CTPRVN_CD']=='41':
        c=s.split()[0][:-1]; return 'gyeonggi:'+c if c in GYEONGGI else None
    t={'중구':'영종' if n in YJ else '제물포','동구':'제물포','미추홀구':'미추홀','연수구':'송도' if n=='송도동' else '연수','남동구':SP.get(n,'간석·만수'),'부평구':'부평','계양구':'계양','서구':'검단' if n in GD else '청라' if n in('청라동','경서동') else '서해'}.get(s)
    return t and 'incheon:'+t
D=collections.defaultdict(list)
for p,g in emd:
    t=tile(p)
    if t: D[t].append((p['EMD_KOR_NM'],p['SIG_CD'],g))
miss=collections.Counter(); tot=0
for r in ('seoul','gyeonggi','incheon'):
    cx=json.load(open(f'{R}/{r}.json'))['cx']; have={(k,n) for k,v in D.items() for n,_,_ in v}
    for c in cx:
        tot+=1; k=(f"{r}:{c['g']}",c['d'].split()[0])
        if k not in have: miss[k]+=1
    out={}
    for k,v in D.items():
        if not k.startswith(r+':'): continue
        by=collections.defaultdict(list)
        for n,s,g in v: by[n].append(g)
        out[k.split(':')[1]]=[[n,path(u:=unary_union(gs),60),*lab(u)[0]] for n,gs in by.items()]
        dup=[n for n in by if len(by[n])>1]
        if dup: print('같은 이름',k,dup)
    json.dump(out,open(f'{R}/dong-{r}.json','w'),ensure_ascii=False,separators=(',',':'))
print('단지',tot,'못 맞춘 단지',sum(miss.values()),miss.most_common(40))
for f in('map','dong-seoul','dong-gyeonggi','dong-incheon'): print(f,os.path.getsize(f'{R}/{f}.json')//1024,'KB')
