# 흰 바탕 지우기 → 같은 틀로 자르기 → 480px webp
import cv2,numpy as np,os
N='hello happy worry money look note market empty key home1 home2 home4 face'.split(); A={}
for n in N:
    im=cv2.imread(n+'.png'); h,w=im.shape[:2]; light=(im.min(2)>222).astype(np.uint8)
    cnt,lab,st,_=cv2.connectedComponentsWithStats(light,connectivity=4)
    edge=set(lab[0])|set(lab[-1])|set(lab[:,0])|set(lab[:,-1]); edge.discard(0)
    bg=np.isin(lab,list(edge)).astype(np.uint8)
    inner=[(int(st[i][4]),tuple(int(v) for v in st[i][:2])) for i in range(1,cnt) if i not in edge and st[i][4]>400]
    print(n,'안쪽 흰 영역',inner)
    for sx,sy in {'look':[(400,912)],'key':[(287,459),(568,670)],'money':[(552,648)],'market':[(548,632)]}.get(n,[]):
        for i in range(1,cnt):
            if tuple(st[i][:2])==(sx,sy): bg[lab==i]=1
    bg=cv2.dilate(bg,np.ones((3,3),np.uint8),iterations=2)
    a=cv2.GaussianBlur(255-bg*255,(3,3),0); A[n]=np.dstack([im,a])
bb=[]
for n in N[:-1]: ys,xs=np.where(A[n][...,3]>30); bb.append((xs.min(),ys.min(),xs.max(),ys.max()))
b=np.array(bb); x0,y0,x1,y1=b[:,0].min(),b[:,1].min(),b[:,2].max(),b[:,3].max(); print(x0,y0,x1,y1)
s=max(x1-x0,y1-y0)+24; cx=(x0+x1)//2; X=cx-s//2; Y=y1+12-s
os.makedirs('out',exist_ok=True); os.makedirs('png',exist_ok=True)
def crop(a,X,Y,s,z):
    p=np.zeros((s,s,4),np.uint8); H,W=a.shape[:2]; xa,ya=max(X,0),max(Y,0); xb,yb=min(X+s,W),min(Y+s,H); p[ya-Y:yb-Y,xa-X:xb-X]=a[ya:yb,xa:xb]
    f=p.astype(np.float32); f[...,:3]*=f[...,3:]/255; r=cv2.resize(f,(z,z),interpolation=cv2.INTER_AREA); al=np.maximum(r[...,3:],1e-3); r[...,:3]=np.where(r[...,3:]>0,r[...,:3]*255/al,0); return np.clip(r,0,255).astype(np.uint8)
from PIL import Image
for n in N:
    if n=='face':
        ys,xs=np.where(A[n][...,3]>30); t=max(xs.max()-xs.min(),ys.max()-ys.min())+16; r=(((xs.min()+xs.max())//2)-t//2,((ys.min()+ys.max())//2)-t//2,t)
    else: r=(X,Y,s)
    for d,z in (('png',1024),('out',480)):
        m=crop(A[n],*r,z); I=Image.fromarray(cv2.cvtColor(m,cv2.COLOR_BGRA2RGBA))
        I.save(f'png/{n}.png') if d=='png' else I.save(f'out/{n}.webp',quality=86,method=6)
