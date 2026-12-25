# 원자료 → 동네별 연간(12개월 창) 같은단지 가격지수 · 표본 수 · 현재 대표가
# 창: 전년 12월 ~ 그해 11월 (마지막 창 = 2025-12 ~ 2026-11)
import json, glob, math, statistics, collections, sys
sys.path.insert(0,'.'); from codes import SEOUL, INCHEON, GYEONGGI
OUT='/home/claude/hello-apartment/site/js/data/real/areas.json'
ENDS=list(range(2017,2027)); MINP=5; MINT=30; MIN_DONG=150
SPLIT={'연수':{'송도동':'송도'},'서해':{'청라동':'청라','경서동':'청라'},
 '남동':{'구월동':'구월','논현동':'논현·서창','고잔동':'논현·서창','서창동':'논현·서창','남촌동':'논현·서창','도림동':'논현·서창'}}
code2={}
for n,c in SEOUL.items(): code2[c]=('seoul',n)
for n,c in INCHEON.items(): code2[c]=('incheon',n)
for n,cs in GYEONGGI.items():
    for c in cs: code2[c]=('gyeonggi',n)
def bucket(a):
    a=float(a); return 59 if 52<=a<67 else 84 if 76<=a<90 else None
def win(y,m):  # 12월은 다음 해 창
    e=y+1 if m==12 else y
    return ENDS.index(e) if e in ENDS else None
WIRYE_NOTE='성남 창곡동·하남 학암동 전체 + 송파 장지동·거여동 중 2013~2020년 준공 단지'
def is_wirye(code,d,by):
    if (code,d) in (('41131','창곡동'),('41450','학암동')): return True
    return code=='11710' and d in ('장지동','거여동') and 2013<=by<=2020
trades=[]   # (areas, unit, size, w, price)
wirye=collections.Counter(); dongtot=collections.Counter()
for f in glob.glob('raw/*.json'):
    code=f.split('/')[1].split('_')[0]
    if code not in code2: continue
    reg,gu=code2[code]
    for r in json.load(open(f)):
        if r['cdealType'].strip()=='O': continue
        b=bucket(r['excluUseAr'])
        if not b: continue
        try: p=int(r['dealAmount'].replace(',','')); w=win(int(r['dealYear']),int(r['dealMonth'])); by=int(r['buildYear'] or 0)
        except: continue
        if w is None: continue
        d=r['umdNm'].strip()
        tile=SPLIT.get(gu,{}).get(d, '간석·만수' if gu=='남동' else gu) if reg=='incheon' else gu
        ak=[f'{reg}:{tile}', f'dong:{code}:{d}']
        if is_wirye(code,d,by): ak.append('custom:위례'); wirye[r['aptNm']]+=1
        dongtot[f'dong:{code}:{d}']+=1
        trades.append((ak, r['aptSeq']+':'+str(b), b, w, p))
print('trades',len(trades))
keep=lambda k: not k.startswith('dong:') or dongtot[k]>=MIN_DONG
# 묶기: area -> size -> unit -> w -> [prices]
G=collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(list))))
for ak,u,b,w,p in trades:
    for a in ak:
        if keep(a):
            G[a]['all'][u][w].append(p); G[a][str(b)][u][w].append(p)
def series(units):
    med={u:{w:statistics.median(v) for w,v in ws.items()} for u,ws in units.items()}
    cnt=[sum(len(ws.get(w,[])) for ws in units.values()) for w in range(len(ENDS))]
    idx=[None]*len(ENDS); pairs=[0]*len(ENDS); start=None
    for w in range(len(ENDS)):
        nu=sum(1 for m in med.values() if w in m)
        if start is None:
            if nu>=MINP and cnt[w]>=MINT: start=w; idx[w]=100.0; pairs[w]=nu
            continue
        prev=max(i for i in range(w) if idx[i] is not None)
        # 거래량 가중 중간값: 작은 나홀로 단지가 많은 동네에서 대단지 흐름이 묻히지 않게 (2026-12-25 변경)
        rs=[(math.log(m[w]/m[prev]),min(len(units[u][w]),len(units[u][prev]))) for u,m in med.items() if w in m and prev in m]
        pairs[w]=len(rs)
        if len(rs)>=MINP and cnt[w]>=MINT:
            rs.sort(); half=sum(c for _,c in rs)/2; acc=0
            for v,c in rs:
                acc+=c
                if acc>=half: break
            idx[w]=idx[prev]*math.exp(v)
    # 현재 대표가: 마지막 창 단지별 중간값의 거래량 가중 중간값 (백만원)
    pts=sorted((m[len(ENDS)-1], len(units[u][len(ENDS)-1])) for u,m in med.items() if len(ENDS)-1 in m)
    p0=None
    if pts:
        half=sum(w for _,w in pts)/2; acc=0
        for v,wt in pts:
            acc+=wt
            if acc>=half: p0=round(v/100); break
    return {'i':[None if v is None else round(v,1) for v in idx],'n':pairs,'t':cnt,'p':p0}
LABEL={}
out=[]
for a,sz in G.items():
    if a.startswith('dong:'):
        _,code,d=a.split(':'); reg,gu=code2[code]; typ='dong'; label=f'{d} · {gu}'
    elif a=='custom:위례': reg,typ,label='mix','custom','위례신도시'
    else:
        reg,gu=a.split(':'); typ={'seoul':'gu','gyeonggi':'si','incheon':'life'}[reg]; label=gu
    s={k:series(v) for k,v in sz.items()}
    if not any(x is not None for x in s['all']['i']): continue
    out.append({'k':a,'l':label,'ty':typ,'r':reg,'s':s})
print('areas',len(out), collections.Counter(o['ty'] for o in out))
json.dump({'asOf':'2026-11','fetched':'2026-12-25','ends':ENDS,'win':'전년 12월~그해 11월','minPairs':MINP,'minTrades':MINT,'minDong':MIN_DONG,
  'wirye':{'rule':WIRYE_NOTE,'cx':[n for n,_ in wirye.most_common()]},'areas':out},open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
import os; print(os.path.getsize(OUT)//1024,'KB')
