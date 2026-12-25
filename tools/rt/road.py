# 원자료 → 후보 동네 추적 파일(road.json): 월별 같은단지 지수(단지 고정효과) · 거래량 · 단지 고르기
# 기준(백테스트와 같음): 같은 구·같은 면적 안에서 ① 12개월 거래가 중간보다 많고 ② 최근 2년 상승이 중간보다 작은 단지
import json,glob,math,statistics as st,collections,sys
sys.path.insert(0,'.'); from codes import SEOUL,INCHEON,GYEONGGI
OUT='/home/claude/hello-apartment/site/js/data/real/road.json'
c2={c:('seoul',n) for n,c in SEOUL.items()}; c2.update({c:('incheon',n) for n,c in INCHEON.items()}); c2.update({c:('gyeonggi',n) for n,cs in GYEONGGI.items() for c in cs})
W=lambda c,d,by:(c,d) in (('41131','창곡동'),('41450','학암동')) or (c=='11710' and d in('장지동','거여동') and 2013<=by<=2020)
# 추적할 동네 (키는 areas.json과 같게)
CAND={'dong:11530:개봉동':('11530',['개봉동']),'dong:11500:염창동':('11500',['염창동']),'dong:11500:등촌동':('11500',['등촌동']),'dong:11500:가양동':('11500',['가양동']),
 'dong:11500:마곡동':('11500',['마곡동']),'dong:11470:신정동':('11470',['신정동']),'dong:11530:신도림동':('11530',['신도림동']),'dong:11560:문래동':None,
 'dong:41210:철산동':('41210',['철산동']),'dong:11620:봉천동':('11620',['봉천동']),'dong:41173:평촌동':('41173',['평촌동']),'dong:41131:야탑동':None,
 'dong:41135:야탑동':('41135',['야탑동']),'dong:41135:정자동':('41135',['정자동']),'dong:11560:신길동':('11560',['신길동']),'custom:당산':('11560',['당산동','당산동1가','당산동2가','당산동3가','당산동4가','당산동5가','당산동6가']),'custom:위례':'W','incheon:송도':('28185',['송도동'])}
def bk(a):
    a=float(a); return 59 if 52<=a<67 else 84 if 76<=a<90 else None
MS=[(y,m) for y in range(2017,2027) for m in range(1,13)]; MI={x:i for i,x in enumerate(MS)}
FULL=MI[(2026,10)]   # 신고 기한(30일)이 지난 마지막 달
rows=collections.defaultdict(list); info={}
for f in glob.glob('raw/*.json'):
    code=f.split('/')[1].split('_')[0]
    if code not in c2: continue
    for r in json.load(open(f)):
        if r['cdealType'].strip()=='O': continue
        b=bk(r['excluUseAr'])
        if not b: continue
        u=(r['aptSeq'],b); t=MI[(int(r['dealYear']),int(r['dealMonth']))]
        rows[u].append((t,int(r['dealAmount'].replace(',',''))))
        info[u]=(code,r['umdNm'].strip(),r['aptNm'],int(r['buildYear'] or 0))
GU=collections.defaultdict(list)
for u,(c,d,n,by) in info.items(): GU[(c2[c],u[1])].append(u)
def win(u,a,b): return [p for t,p in rows[u] if a<=t<=b]
NOW=FULL
feat={}
for k,us in GU.items():
    tmp=[]
    for u in us:
        n=win(u,NOW-11,NOW); o=win(u,NOW-35,NOW-24)
        feat[u]=dict(v=len(n),mom=math.log(st.median(n)/st.median(o)) if len(n)>=3 and len(o)>=2 else None)
        if len(n)>=3: tmp.append(u)
    if not tmp: continue
    mv=st.median(feat[u]['v'] for u in tmp); mm=[feat[u]['mom'] for u in tmp if feat[u]['mom'] is not None]
    mm=st.median(mm) if mm else 0
    for u in tmp: feat[u].update(ok=feat[u]['v']>mv and feat[u]['mom'] is not None and feat[u]['mom']<mm,mm=mm,mv=mv)
def fe(us):   # 월·단지 이원 고정효과(교대 평균) → 3개월 이동 지수
    d=[(u,t,math.log(p)) for u in us if len(rows[u])>=4 for t,p in rows[u]]
    a={u:0. for u,_,_ in d}; m=collections.defaultdict(float); by_u=collections.defaultdict(list); by_t=collections.defaultdict(list)
    for u,t,p in d: by_u[u].append((t,p)); by_t[t].append((u,p))
    for _ in range(60):
        for u,l in by_u.items(): a[u]=st.fmean(p-m[t] for t,p in l)
        for t,l in by_t.items(): m[t]=st.fmean(p-a[u] for u,p in l)
    out=[]
    for i in range(len(MS)):
        w=[(m[j],len(by_t[j])) for j in range(max(0,i-2),i+1) if j in by_t]; n=sum(x[1] for x in w)
        out.append(math.exp(sum(x*y for x,y in w)/n) if n>=8 else None)
    b=next((x for x in out if x),None)
    return [round(x/b*100,1) if x else None for x in out],[len(by_t.get(i,())) for i in range(len(MS))]
res={'months':[f'{y}-{m:02d}' for y,m in MS][:FULL+1],'full':'2026-10','fetched':'2026-12-25','areas':{}}
for k,v in CAND.items():
    if v is None: continue
    us=[u for u,(c,d,n,by) in info.items() if (W(c,d,by) if v=='W' else c==v[0] and d in v[1])]
    idx,vol=fe(us); size={}
    for b in (59,84):
        q=[]
        for u in us:
            if u[1]!=b: continue
            p=win(u,NOW-5,NOW+2)
            if p: q.append((st.median(p),len(p)))
        q.sort(); n=sum(x[1] for x in q); acc=0
        for p,c in q:
            acc+=c
            if acc>=n/2: size[b]=[round(p/100),n]; break
    cx=[]
    for u in us:
        f=feat[u]; p6=win(u,NOW-5,NOW+2)
        if f['v']<6 or len(p6)<3 or f['mom'] is None: continue
        i=info[u]
        cx.append(dict(id=u[0],s=u[1],n=i[2],d=i[1],y=i[3],p=round(st.median(p6)/100),n6=len(p6),lo=round(min(p6)/100),v=f['v'],m2=round((math.exp(f['mom'])-1)*100),g2=round((math.exp(f['mm'])-1)*100),ok=bool(f.get('ok'))))
    cx.sort(key=lambda x:(-x['ok'],-x['v']))
    res['areas'][k]={'i':idx[:FULL+1],'v':vol[:FULL+1],'p':size,'cx':cx[:14]+[c for c in cx[14:] if 1300<=c['p']<=1600]}
    i=idx[:FULL+1]; v6=sum(vol[FULL-5:FULL+1]); v0=sum(vol[FULL-11:FULL-5])
    print(k,size,'6m %.1f%% 12m %.1f%% 36m %.1f%% 고점비 %.1f%%'%tuple((i[-1]/x-1)*100 if x else float('nan') for x in (i[-7],i[-13],i[-37],max([x for x in i[24:72] if x] or [1]))),'거래',v6,v0,'픽',[(c['n'],c['s'],c['p'],c['m2'],c['g2'],c['v']) for c in cx if c['ok']][:5])
json.dump(res,open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
import os; print(os.path.getsize(OUT)//1024,'KB')
