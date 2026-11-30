import os, time, urllib.request, urllib.parse, re
KEY=os.environ.get('MOLIT_KEY') or open(os.path.expanduser('~/.secrets/molit.env')).read().split('=',1)[1].strip()
U='https://apis.data.go.kr/1613000/RTMSDataSvcAptTradeDev/getRTMSDataSvcAptTradeDev'
def get(code, ym, rows=1000, page=1, tries=6):
    q=urllib.parse.urlencode({'serviceKey':KEY,'LAWD_CD':code,'DEAL_YMD':ym,'numOfRows':rows,'pageNo':page})
    for i in range(tries):
        try:
            x=urllib.request.urlopen(U+'?'+q,timeout=60).read().decode()
            if '<resultCode>000</resultCode>' in x: return x
            code_m=re.search(r'<resultCode>(\w+)</resultCode>',x) or re.search(r'returnReasonCode>(\d+)',x)
            raise RuntimeError('API '+(code_m.group(1) if code_m else x[:200]))
        except RuntimeError as e:
            if '22' in str(e) or 'LIMIT' in str(e): raise
            last=e
        except Exception as e:
            last=e
        time.sleep(1.5*(i+1))
    raise last
def total(x): m=re.search(r'<totalCount>(\d+)',x); return int(m.group(1)) if m else 0
