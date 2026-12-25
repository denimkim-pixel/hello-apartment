# 원자료 → 단지별 요약 JSON (가격 단위: 만원)
import json, glob, os, sys, statistics, collections
sys.path.insert(0,'/home/claude/rt'); from codes import SEOUL, INCHEON, GYEONGGI
OUT=sys.argv[1] if len(sys.argv)>1 else '/home/claude/hello-apartment/site/js/data/real'
os.makedirs(OUT, exist_ok=True)
YEARS=list(range(2017,2027))
NOW=(2026,12)
def bucket(a):
    a=float(a)
    return 59 if 52<=a<67 else 84 if 76<=a<90 else None
def months_ago(y,m): return (NOW[0]-y)*12+(NOW[1]-m)
regions={'seoul':{n:[c] for n,c in SEOUL.items()}, 'incheon':{n:[c] for n,c in INCHEON.items()}, 'gyeonggi':GYEONGGI}
summary={}
# 인천은 구가 커서 생활권으로 나눠요 (동 → 타일 이름)
SPLIT={'연수':{'송도동':'송도'},'서해':{'청라동':'청라','경서동':'청라'},
 '남동':{'구월동':'구월','논현동':'논현·서창','고잔동':'논현·서창','서창동':'논현·서창','남촌동':'논현·서창','도림동':'논현·서창','간석동':'간석·만수','만수동':'간석·만수'}}
for region, areas in regions.items():
    cxs=[]; tiles={}
    for name, codes in areas.items():
        rows=[r for c in codes for f in glob.glob(f'raw/{c}_*.json') for r in json.load(open(f))]
        if not rows: continue
        by=collections.defaultdict(list)
        for r in rows:
            if r['cdealType'].strip()=='O': continue
            b=bucket(r['excluUseAr'])
            try: price=int(r['dealAmount'].replace(',','')); y=int(r['dealYear']); m=int(r['dealMonth'])
            except: continue
            by[r['aptSeq']].append((b,price,y,m,r))
        p84s=[]; p59s=[]
        for seq, ts in by.items():
            last=max(ts, key=lambda t:(t[2],t[3]))[4]
            out={'id':seq,'n':last['aptNm'],'d':last['umdNm'],'y':int(last['buildYear'] or 0),'t3':sum(1 for t in ts if months_ago(t[2],t[3])<36)}
            ok=False
            for b in (59,84):
                s=[t for t in ts if t[0]==b]
                if not s: continue
                hist=[]
                for yr in YEARS:
                    v=[t[1] for t in s if t[2]==yr]
                    hist.append(int(statistics.median(v)) if v else None)
                recent=[t[1] for t in s if months_ago(t[2],t[3])<12] or [t[1] for t in s if months_ago(t[2],t[3])<24]
                if not recent: continue
                out[f'p{b}']=int(statistics.median(recent)); out[f'h{b}']=hist
                (p84s if b==84 else p59s).append(out[f'p{b}']); ok=True
            # 거래가 적은 단지: 사는 집을 찾을 수 있게 넣되 few 표시를 달고, 동네 중간값에는 쓰지 않아요
            rec=sum(1 for t in ts if t[0] and months_ago(t[2],t[3])<24); main=len(ts)>=20 and out['t3']>=5
            if ok and not main and rec>=(1 if out['y']>=2015 else 2):
                z=max((t[2],t[3]) for t in ts if t[0]); out['few']=1; out['l']=f'{z[0]}-{z[1]:02d}'
            if ok and (main or 'few' in out):
                # 단위: 백만원
                for b in (59,84):
                    if f'p{b}' in out:
                        out[f'p{b}']=round(out[f'p{b}']/100); out[f'h{b}']=[None if v is None else round(v/1000) for v in out[f'h{b}']]
                cxs.append({**out,'g':SPLIT.get(name,{}).get(out['d'],'간석·만수' if name=='남동' else name)})
    for name in sorted({c['g'] for c in cxs}):
        mine=[c for c in cxs if c['g']==name and 'few' not in c]
        def wmed(key):
            pts=sorted((c[key], max(1,c['t3'])) for c in mine if key in c)
            if not pts: return None
            half=sum(w for _,w in pts)/2; acc=0
            for v,w in pts:
                acc+=w
                if acc>=half: return v
        tiles[name]={'p84':wmed('p84'),'p59':wmed('p59'),'n':len(mine)}
    json.dump({'asOf':f'{NOW[0]}-{NOW[1]:02d}','unit':1000000,'hunit':10000000,'tiles':tiles,'cx':cxs}, open(f'{OUT}/{region}.json','w'), ensure_ascii=False, separators=(',',':'))
    summary[region]=(len(cxs), os.path.getsize(f'{OUT}/{region}.json')//1024)
print(summary)
