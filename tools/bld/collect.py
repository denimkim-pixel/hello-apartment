"""세대수·주차·용적률(건축물대장), 전세(전월세 실거래), 난방·복도(공동주택 기본) 받기.
쓰는 법: python3 collect.py kapt|recap|title|rent|basic [제한초]   키는 ~/.secrets/bld.env (코드에 넣지 않아요)"""
import os,sys,json,re,time,glob,collections,threading,urllib.request,urllib.parse,urllib.error,concurrent.futures as cf
sys.path.insert(0,'/home/claude/rt'); from codes import SEOUL,INCHEON,GYEONGGI
K=urllib.parse.quote(urllib.parse.unquote(open(os.path.expanduser('~/.secrets/bld.env')).read().split('=',1)[1].strip()),safe='')
O='/home/claude/rt/bld'; REAL=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../site/js/data/real')
SGG=[*SEOUL.values(),*INCHEON.values(),*[c for v in GYEONGGI.values() for c in v]]
END=time.time()+float(sys.argv[2] if len(sys.argv)>2 else 550)
class Limit(Exception): pass
def get(u,tries=30):
    # 연결이 자주 끊겨서 짧게 기다리고 여러 번 시도해요. 정상 표시(resultCode 00)가 없는 답은 빈 자료로 치지 않고 다시 받아요
    for i in range(tries):
        if time.time()>END+40: raise RuntimeError('시간 끝')
        try:
            t=urllib.request.urlopen('https://apis.data.go.kr/1613000/'+u+'&serviceKey='+K,timeout=12 if 'AptRent' in u else 7).read().decode('utf8','replace')
            if re.search(r'resultCode\W+0+\W',t) and ('totalCount' in t or '"item"' in t): return t
            err='이상한 답 '+t[:100]
        except urllib.error.HTTPError as e:
            t=e.read().decode('utf8','replace')
            if 'PER_SECOND' in t: time.sleep(2+i*.3); err='초당 제한'; continue
            if 'LIMITED' in t or e.code==429: raise Limit(t[:200])
            err=f'HTTP {e.code} {t[:120]}'
        except Exception as e: err=str(e)
        time.sleep(.4)
    raise RuntimeError(err)
def items(x):
    if '<resultCode>' in x and not re.search(r'<resultCode>0+</resultCode>',x): raise RuntimeError(x[:200])
    return [{k:v.strip() for k,v in re.findall(r'<(\w+)>([^<]*)</\1>',b)} for b in re.findall(r'<item>(.*?)</item>',x,re.S)], int((re.search(r'<totalCount>(\d+)',x) or [0,0])[1])
def paged(base,rows=100):
    out=[];p=1
    while 1:
        a,n=items(get(f'{base}&numOfRows={rows}&pageNo={p}')); out+=a
        if not a or len(out)>=n: return out
        p+=1
def run(jobs,fn,w=int(os.environ.get('W','28'))):
    jobs=[j for j in jobs if not os.path.exists(f'{O}/{j[0]}.json')]; print('남은 일',len(jobs),flush=True); done=err=0; stop=threading.Event()
    def one(j):
        if stop.is_set() or time.time()>END: return None
        try: r=fn(*j[1:])
        except Limit as e: stop.set(); print('하루 한도',e,flush=True); return None
        json.dump(r,open(f'{O}/{j[0]}.json.tmp','w'),ensure_ascii=False); os.rename(f'{O}/{j[0]}.json.tmp',f'{O}/{j[0]}.json'); return 1
    with cf.ThreadPoolExecutor(w) as ex:
        for f in cf.as_completed([ex.submit(one,j) for j in jobs]):
            try: done+=f.result() or 0
            except Exception as e:
                err+=1
                if err<6: print('ERR',str(e)[:160].replace(K,'***'),flush=True)
    print('받음',done,'실패',err,flush=True)
def cxs(): return [c for r in('seoul','gyeonggi','incheon') for c in json.load(open(f'{REAL}/{r}.json'))['cx']]
def lots():
    J={}
    for f in glob.glob('/home/claude/rt/raw/*.json'):
        for r in json.load(open(f)): J[r['aptSeq']]=(r['umdNm'],r['jibun'])
    return J
def codes():
    """(시군구, 동 이름) → 법정동 10자리. 공동주택 목록이 먼저, 없으면 경계 자료, 그래도 없으면 같은 이름이 하나뿐인 곳"""
    M={};B=collections.defaultdict(set)
    for f in json.load(open('/home/claude/geo/kr/emd.geojson'))['features']:
        p=f['properties']; M[(p['EMD_CD'][:5],p['EMD_KOR_NM'])]=p['EMD_CD']+'00'
    for f in glob.glob(f'{O}/kapt-*.json'):
        for a in json.load(open(f)):
            n=a['as3'] or ''; b=a['bjdCode']; M[(b[:5],(n+' '+a['as4']).strip() if a['as4'] else n)]=b
    # 2026년에 나뉜 인천·화성: 단지 번호는 옛 구, 건축물대장은 새 구 코드예요
    OLD={'28260':('28275','28290'),'28110':('28125','28155'),'28140':('28125',),'41590':('41591','41593','41595','41597')}
    M={k:b for k,b in M.items() if k[0] not in OLD}; U=collections.defaultdict(set)
    for (g,n),b in M.items(): U[(g[:4],n)].add(b)
    class T(dict):  # 구가 새로 생긴 화성·부천 등은 앞 네 자리가 같고 이름이 하나뿐인 곳으로
        def __missing__(self,k):
            for g in OLD.get(k[0],()):
                if (g,k[1]) in self: return self[(g,k[1])]
            v=U.get((k[0][:4],k[1]),()); return next(iter(v)) if len(v)==1 else None
        def get(self,k,d=None): return self[k]
    return T(M)
def pick(c,J,M,R={}):
    """단지의 총괄표제부: (행, 지번) 없으면 None"""
    b=M.get((c['id'][:5],J[c['id']][0])); z=parse_bunji(J[c['id']][1])
    if not b or not z: return None,b,z
    f=f'{O}/recap-{b}.json'
    if b not in R and os.path.exists(f): R[b]=json.load(open(f))
    m=[r for r in R.get(b,[]) if (r['platGbCd'],r['bun'],r['ji'])==z and int(float(r['hhldCnt'] or 0))>0]
    return (max(m,key=lambda r:('공동주택' in r['mainPurpsCdNm'],float(r['hhldCnt']))) if m else None),b,z
def parse_bunji(j):
    m=re.fullmatch(r'(산)?\s*(\d+)(?:-(\d+))?',j.strip()); return ('1' if m[1] else '0',m[2].zfill(4),(m[3] or '0').zfill(4)) if m else None
if __name__=='__main__':
    w=sys.argv[1]
    if w=='kapt':
        def f(c):
            o=[];p=1
            while 1:
                b=json.loads(get(f'AptListService4/getSigunguAptList4?sigunguCode={c}&numOfRows=500&pageNo={p}'))['response']['body']; a=b.get('items') or []; o+=a
                if not a or len(o)>=int(b['totalCount']): return o
                p+=1
        run([(f'kapt-{c}',c) for c in SGG],f)
    elif w=='rent':
        ym=[f'{y}{m:02d}' for y,m in [(2026,m) for m in range(1,13)]]
        def f(c,m): return [{k:r.get(k,'') for k in('aptSeq','excluUseAr','deposit','monthlyRent','contractType')} for r in paged(f'RTMSDataSvcAptRent/getRTMSDataSvcAptRent?LAWD_CD={c}&DEAL_YMD={m}',1000)]
        run([(f'rent-{c}-{m}',c,m) for c in SGG for m in ym],f)
    else:
        J=lots();M=codes();C=cxs()
        KEEP=('bun','ji','platGbCd','bldNm','splotNm','hhldCnt','fmlyCnt','hoCnt','totPkngCnt','indrMechUtcnt','oudrMechUtcnt','indrAutoUtcnt','oudrAutoUtcnt','vlRat','bcRat','mainPurpsCdNm','etcPurps','mainAtchGbCd','grndFlrCnt','useAprDay','mainBldCnt','bylotCnt')
        at=lambda c:M.get((c['id'][:5],J[c['id']][0]))
        if w=='recap':
            D=sorted({at(c) for c in C if at(c)}); print('동',len(D),'코드 없음',sum(not at(c) for c in C))
            run([(f'recap-{b}',b) for b in D],lambda b:[{k:r.get(k,'') for k in KEEP} for r in paged(f'BldRgstHubService/getBrRecapTitleInfo?sigunguCd={b[:5]}&bjdongCd={b[5:]}')])
        elif w=='title':
            need=[]
            for c in C:
                m,b,z=pick(c,J,M)
                if not m and b and z and os.path.exists(f'{O}/recap-{b}.json'): need.append((b,*z))
            need=sorted(set(need)); print('따로 받을 지번',len(need))
            run([(f'title-{b}-{g}-{n}-{j}',b,g,n,j) for b,g,n,j in need],lambda b,g,n,j:[{k:r.get(k,'') for k in KEEP} for r in paged(f'BldRgstHubService/getBrTitleInfo?sigunguCd={b[:5]}&bjdongCd={b[5:]}&platGbCd={g}&bun={n}&ji={j}')])
        elif w=='basic':
            L=json.load(open(f'{O}/kneed.json')); run([(f'basic-{k}',k) for k in L],lambda k:json.loads(get(f'AptBasisInfoServiceV6/getAphusBassInfoV6?kaptCode={k}'))['response']['body']['item'])
        elif w=='detail':
            L=sorted(set(json.load(open(f'{O}/match.json')).values())); F=('kaptName','subwayLine','subwayStation','kaptdWtimesub','kaptdWtimebus')
            def f(k): r=json.loads(get(f'AptBasisInfoServiceV6/getAphusDtlInfoV6?kaptCode={k}'))['response']['body']['item']; return {x:r.get(x) for x in F}
            run([(f'detail-{k}',k) for k in L],f)
