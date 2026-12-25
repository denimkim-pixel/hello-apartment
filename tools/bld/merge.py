"""받은 자료를 단지에 합치기: python3 merge.py  (rt/build.py를 다시 돌린 뒤에는 이것도 다시 돌려요)
hh 세대수 · pk 세대당 주차 · fa 용적률 · bc 건폐율 · j59/j84 전세 중간값(백만원, 최근 12개월)"""
import sys,json,glob,os,re,collections,statistics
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
# 지하철: K-apt 상세(관리사무소가 적은 값). sm 걸어서 몇 분 이내(99는 20분 넘음) · sl 노선 · st 역
MT=json.load(open(f'{c.O}/match.json')); MIN={'5분이내':5,'5~10분이내':10,'10~15분이내':15,'15~20분이내':20,'20분초과':99}
FIX={a:b for t in '''성내=잠실나루 서울=서울역 광명4거리=광명사거리 구로디지털=구로디지털단지 길음4=길음 남한산성=남한산성입구 대모산=대모산입구 둔촌=둔촌동 둥촌=등촌 디지털미디어씨티=디지털미디어시티
 뚝섬유원=자양 뚝섬유원지=자양 미아삼거리=미아사거리 방학열=방학 상완십리=상왕십리 상일=상일동 강일동=강일 선능=선릉 성북=광운대 성신여대=성신여대입구 소사역5번출구=소사 숙대입구=숙대입구 신대방3거리=신대방삼거리
 원인제=원인재 인천지하철동막막=동막 인천지하철동춘=동춘 제기=제기동 중미=증미 정부과천청사=정부과천청사 과천정부청사=정부과천청사 청량리행=청량리 태릉=태릉입구 총신대=총신대입구 홍제전철=홍제 효창공원=효창공원앞 돗바위=독바위 개포동=개포동 외대=외대앞 당고개=불암산 신중=신중동 캠퍼스타운=캠퍼스타운'''.split() for a,b in [t.split('=')]}
DROP=re.compile('지하철|메트로|도시철도|공항철도|서해선|분당선|수인선|전철|병무청|여성회관|창작지대|도화|무학제|걸포북|영등포시5|봉산변')
def subway(i):
    f=f"{c.O}/detail-{MT.get(i)}.json"
    d=json.load(open(f)) if i in MT and os.path.exists(f) else {}; m=MIN.get(d.get('kaptdWtimesub') or '')
    if not m: return {}
    if m==99: return {'sm':m}
    li=[]
    for v in re.split(r'[,/]',d.get('subwayLine') or ''):
        v={'분당선':'수인분당선','수인선':'수인분당선'}.get(v.strip(),v.strip()); v and v not in li and li.append(v)
    st=[]
    for v in re.split(r'[,/·]',re.sub(r'\(.*?\)','',d.get('subwayStation') or '')):
        v=re.sub(r'역$','',v.strip()); v=FIX.get(v,v)
        if v=='신천' and i[:5]=='11710': v='잠실새내'
        if v=='시흥' and i[:5]=='11545': v='금천구청'
        if DROP.search(v): continue
        re.fullmatch(r'[가-힣0-9]{2,10}',v) and '호선' not in v and v not in st and st.append(v)
    o={'sm':m}
    if li: o['sl']='·'.join(li[:4])
    if st: o['st']='·'.join(v if v.endswith('역') else v+'역' for v in st[:2])
    return o
lot=collections.Counter((x['id'][:5],*J[x['id']]) for x in c.cxs())
for reg in('seoul','gyeonggi','incheon'):
    p=f'{c.REAL}/{reg}.json'; D=json.load(open(p))
    for x in D['cx']:
        for k in('hh','pk','fa','bc','j59','j84','sh','sm','sl','st'): x.pop(k,None)
        q=subway(x['id']); x.update(q); S['지하철']+=bool(q)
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
