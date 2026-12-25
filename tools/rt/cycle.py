# 원자료 → 시장 사이클 지표 (월별 거래량, 같은단지 가격지수, 신고가 비중)
import json, glob, math, statistics, collections, sys
sys.path.insert(0,'.'); from codes import SEOUL, INCHEON, GYEONGGI
OUT='/home/claude/hello-apartment/site/js/data/real/cycle.json'
REG={'seoul':[c for c in SEOUL.values()],'gyeonggi':[c for cs in GYEONGGI.values() for c in cs],'incheon':list(INCHEON.values())}
months=[f'{y}-{m:02d}' for y in range(2017,2027) for m in range(1,13) if (y,m)<=(2026,12)]
def bucket(a):
    a=float(a); return 59 if 52<=a<67 else 84 if 76<=a<90 else (int(a//10)*10)
out={'months':months,'asOf':'2026-12','full':'2026-10','note':'신고 기한 30일 → 최근 1~2개월은 덜 집계됨'}
for reg,codes in REG.items():
    trades=[]
    for c in codes:
        for f in glob.glob(f'raw/{c}_*.json'):
            for r in json.load(open(f)):
                if r['cdealType'].strip()=='O': continue
                try: p=int(r['dealAmount'].replace(',','')); ym=f"{int(r['dealYear'])}-{int(r['dealMonth']):02d}"
                except: continue
                trades.append((ym,0,r['aptSeq']+':'+str(bucket(r['excluUseAr'])),p))
    trades.sort()
    vol=collections.Counter(t[0] for t in trades)
    # 같은 단지·면적 기준선(전체기간 중간값) 대비 비율의 월 중간값 → 지수
    base={}
    for ym,d,k,p in trades: base.setdefault(k,[]).append(p)
    base={k:statistics.median(v) for k,v in base.items() if len(v)>=5}
    rel=collections.defaultdict(list)
    for ym,d,k,p in trades:
        if k in base: rel[ym].append(math.log(p/base[k]))
    idx=[math.exp(statistics.median(rel[m])) if len(rel[m])>=30 else None for m in months]
    b0=idx[0]; idx=[None if v is None else round(v/b0*100,1) for v in idx]
    # 신고가 비중: 직전 최고가 이상 거래 (그 단지·면적 이전 거래 3건 이상)
    hi={}; cnt=collections.Counter(); newhi=collections.Counter(); seen=collections.Counter()
    for ym,d,k,p in trades:
        if seen[k]>=3:
            cnt[ym]+=1
            if p>=hi[k]: newhi[ym]+=1
        hi[k]=max(hi.get(k,0),p); seen[k]+=1
    out[reg]={'vol':[vol[m] for m in months],'idx':idx,'high':[round(newhi[m]/cnt[m]*100,1) if cnt[m]>=30 else None for m in months]}
    print(reg, len(trades), out[reg]['idx'][-14:], out[reg]['vol'][-6:], out[reg]['high'][-6:])
json.dump(out,open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
