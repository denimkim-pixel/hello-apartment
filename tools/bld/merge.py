"""받은 자료를 단지에 합치기: python3 merge.py  (rt/build.py를 다시 돌린 뒤에는 이것도 다시 돌려요)
hh 세대수 · pk 세대당 주차 · fa 용적률 · bc 건폐율 · j59/j84 전세 중간값(백만원, 최근 12개월)"""
import sys,json,glob,os,collections,statistics
sys.argv=['merge','none','1']
import collect as c
J=c.lots();M=c.codes(); num=lambda v:float(v or 0)
def park(r):
    t=num(r['totPkngCnt']); return t or sum(num(r[k]) for k in('indrMechUtcnt','oudrMechUtcnt','indrAutoUtcnt','oudrAutoUtcnt'))
rent=collections.defaultdict(lambda:{'n':[],'a':[]})
for f in glob.glob(f'{c.O}/rent-*.json'):
    for r in json.load(open(f)):
        try: a=float(r['excluUseAr']);d=int(r['deposit'].replace(',',''));m=int((r['monthlyRent'] or '0').replace(',',''))
        except ValueError: continue
        b=59 if 52<=a<67 else 84 if 76<=a<90 else None
        if b and m==0 and d>0: x=rent[(r['aptSeq'],b)]; x['a'].append(d); '갱신' in r['contractType'] or x['n'].append(d)
S=collections.Counter(); odd=[]
lot=collections.Counter((x['id'][:5],*J[x['id']]) for x in c.cxs())
for reg in('seoul','gyeonggi','incheon'):
    p=f'{c.REAL}/{reg}.json'; D=json.load(open(p))
    for x in D['cx']:
        for k in('hh','pk','fa','bc','j59','j84','sh'): x.pop(k,None)
        r,b,z=c.pick(x,J,M); hh=pk=fa=bc=0
        if r: hh=num(r['hhldCnt']);pk=park(r);fa=num(r['vlRat']);bc=num(r['bcRat']);S['총괄']+=1
        elif b and z:
            f=f'{c.O}/title-{b}-{z[0]}-{z[1]}-{z[2]}.json'
            t=[q for q in (json.load(open(f)) if os.path.exists(f) else []) if num(q['hhldCnt'])>0 and q['mainAtchGbCd']!='1']
            if t:
                hh=sum(num(q['hhldCnt']) for q in t); v=[park(q) for q in t]; pk=v[0] if len(set(v))==1 else sum(v)
                if len(t)==1: fa=num(t[0]['vlRat']);bc=num(t[0]['bcRat'])
                S['표제부']+=1
        if hh<1: S['없음']+=1
        elif x['t3']>hh*.5 and x['y']<2022: S['의심(거래가 세대수보다 많음)']+=1; odd.append((x['n'],x['d'],hh,x['t3'])); hh=pk=0
        if hh>=1:
            x['hh']=int(hh)
            if lot[(x['id'][:5],*J[x['id']])]>1: x['sh']=1  # 같은 번지의 단지를 합친 숫자
            q=round(pk/hh,2)
            if .1<=q<=4: x['pk']=q; S['주차']+=1
        if 40<=fa<=1500: x['fa']=round(fa); S['용적률']+=1
        if 3<=bc<=90: x['bc']=round(bc); S['건폐율']+=1
        for s in(59,84):
            v=rent.get((x['id'],s)); a=v and (v['n'] if len(v['n'])>=2 else v['a'])
            if a and len(a)>=2 and f'p{s}' in x and .15<=statistics.median(a)/100/x[f'p{s}']<=1.1: x[f'j{s}']=round(statistics.median(a)/100); S[f'전세{s}']+=1
    json.dump(D,open(p,'w'),ensure_ascii=False,separators=(',',':'))
print(dict(S)); print('의심',odd[:15])
