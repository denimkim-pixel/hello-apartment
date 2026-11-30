import sys, os, json, re, time, concurrent.futures as cf
sys.path.insert(0,'/home/claude/rt'); from codes import SEOUL, INCHEON, GYEONGGI; from api import get, total
RAW='/home/claude/rt/raw'; os.makedirs(RAW, exist_ok=True)
F=['aptSeq','aptNm','umdNm','jibun','buildYear','excluUseAr','dealAmount','dealYear','dealMonth','floor','cdealType']
def parse(x):
    out=[]
    for it in re.findall(r'<item>(.*?)</item>', x, re.S):
        d={f:(re.search(f'<{f}>(.*?)</{f}>', it, re.S) or [None,''])[1].strip() for f in F}
        out.append(d)
    return out
def job(code, ym):
    p=f'{RAW}/{code}_{ym}.json'
    if os.path.exists(p): return 0
    x=get(code, ym); items=parse(x); n=total(x); page=1
    while len(items) < n:
        page+=1; items+=parse(get(code, ym, page=page))
    json.dump(items, open(p,'w'), ensure_ascii=False); return 1
region=sys.argv[1]; deadline=time.time()+float(sys.argv[2]) if len(sys.argv)>2 else 1e18
codes={'seoul':list(SEOUL.values()),'incheon':list(INCHEON.values()),'gyeonggi':[c for cs in GYEONGGI.values() for c in cs]}[region]
months=[f'{y}{m:02d}' for y in range(2017,2027) for m in range(1,13) if (y,m)<=(2026,11)]
todo=[(c,ym) for c in codes for ym in months if not os.path.exists(f'{RAW}/{c}_{ym}.json')]
print('todo', len(todo), flush=True); t0=time.time(); done=0; err=0
with cf.ThreadPoolExecutor(int(os.environ.get('W','4'))) as ex:
    futs={}
    it=iter(todo)
    for _ in range(int(os.environ.get('W','4'))*2):
        t=next(it,None); 
        if t: futs[ex.submit(job,*t)]=t
    while futs:
        d,_=cf.wait(futs, return_when=cf.FIRST_COMPLETED)
        for f in d:
            t=futs.pop(f)
            try: done+=f.result()
            except Exception as e:
                err+=1; print('ERR',t,str(e)[:120], flush=True)
                if 'LIMIT' in str(e) or "'22'" in str(e): print('DAILY LIMIT'); sys.exit(2)
            if time.time()<deadline:
                n=next(it,None)
                if n: futs[ex.submit(job,*n)]=n
print(f'done {done} err {err} in {time.time()-t0:.0f}s', flush=True)
