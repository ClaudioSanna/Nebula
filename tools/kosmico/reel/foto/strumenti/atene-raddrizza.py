# raddrizza la foto ravvicinata del gruppo di Pitagora sulla vista di fronte
import sys
import numpy as np
from PIL import Image, ImageFilter
S=sys.argv[1]+'/'      # la cartella con le due fotografie, insieme.jpg e pitagora.jpg (vedi LEGGIMI.md); ci si scrive anche pitagora2x.png
ins=Image.open(S+'insieme.jpg').convert('RGB'); pit=Image.open(S+'pitagora.jpg').convert('RGB')
P=[((1190.3,1836),(2005,618)),((1202,2311),(2253,2172)),((1256.5,2334),(2513,2298)),((1496.6,2096),(3228,1438)),((1362,2155),(2825,1613)),((745,2247),(67,1882)),((940,1893),(1075,691)),((981.6,1983.5),(1191,962)),((1145,1698),(1796,269)),((1030,2301),(1478,2150)),((725,1730),(250,215))]
def fit(A,B,w=None):
    M=[];
    for (x,y),(u,v) in zip(A,B): M.append([x,y,1,0,0,0,-u*x,-u*y,-u]); M.append([0,0,0,x,y,1,-v*x,-v*y,-v])
    M=np.array(M,float); 
    if w is not None: M*=np.repeat(w,2)[:,None]
    n=np.diag([1/1000,1/1000,1,1/1000,1/1000,1,1/1e6,1/1e6,1/1000]); _,_,V=np.linalg.svd(M@n); h=n@V[-1]; return (h/h[8]).reshape(3,3)
def ap(H,X): X=np.asarray(X,float); q=np.c_[X,np.ones(len(X))]@H.T; return q[:,:2]/q[:,2:]
A=np.array([p[0] for p in P]); B=np.array([p[1] for p in P]); H=fit(A,B); print('primo',np.abs(ap(H,A)-B).max(1).round())
x0,y0,x1,y1=680,1640,1640,2560; g=np.asarray(ins.convert('L').crop((x0,y0,x1,y1)),float)
def warp(H,k=1,im=pit,box=(x0,y0,x1,y1)):
    T=np.array([[1/k,0,box[0]],[0,1/k,box[1]],[0,0,1]]); M=H@T; M=M/M[2,2]; return im.transform((int((box[2]-box[0])*k),int((box[3]-box[1])*k)),Image.PERSPECTIVE,tuple(M.flatten()[:8]),Image.BICUBIC)
for giro,(R,L) in enumerate([(16,40),(8,32),(6,32),(5,32)]):
    w=np.asarray(warp(H).convert('L').filter(ImageFilter.GaussianBlur(.8)),float); XA=[];XB=[];sc=[]
    for cy in range(L+R,g.shape[0]-L-R,36):
        for cx in range(L+R,g.shape[1]-L-R,36):
            a=w[cy-L:cy+L,cx-L:cx+L]
            if (w[cy-L-R:cy+L+R,cx-L-R:cx+L+R]<=1).mean()>.02 or a.std()<9: continue
            an=(a-a.mean())/a.std(); W=g[cy-L-R:cy+L+R,cx-L-R:cx+L+R]; V=np.lib.stride_tricks.sliding_window_view(W,(2*L,2*L)); m=V.mean((2,3)); s=V.std((2,3)); c=np.einsum('ijkl,kl->ij',V,an)/(4*L*L)/s; j=np.unravel_index(c.argmax(),c.shape)
            if c[j]>.72 and 0<j[0]<2*R and 0<j[1]<2*R:
                f=lambda l,m,r:(l-r)/(2*(l-2*m+r)); dy=j[0]-R+f(c[j[0]-1,j[1]],c[j],c[j[0]+1,j[1]]); dx=j[1]-R+f(c[j[0],j[1]-1],c[j],c[j[0],j[1]+1])
                XA.append((x0+cx+dx,y0+cy+dy)); XB.append((x0+cx,y0+cy)); sc.append(np.hypot(dx,dy))
    XA=np.array(XA); XB=ap(H,XB); H=fit(XA,XB)
    for _ in range(5): r=np.hypot(*(ap(H,XA)-XB).T)/3; H=fit(XA,XB,1/(1+(r/1.0)**2))
    r=np.hypot(*(ap(H,XA)-XB).T)/3; print(giro,len(XA),'spostamento medio',np.mean(sc).round(2),'residuo mediano',np.median(r).round(2),'90%',np.percentile(r,90).round(2))
box=(680,1880,1620,2560); k=2; wa=warp(H,k,box=box); base=ins.crop(box).resize(wa.size,Image.LANCZOS)
val=warp(H,k,Image.new('L',pit.size,255),box); val=Image.fromarray(np.where(np.asarray(val)>250,255,0).astype('uint8'))
v=np.asarray(val.filter(ImageFilter.GaussianBlur(50)),float)/255; al=np.clip((v-.55)/.42,0,1)*(np.asarray(val)>0); al=al*al*(3-2*al)
a=np.asarray(wa,float); b=np.asarray(base,float); m=(np.asarray(val,float)/255)[...,None]
def sf(x,r): n=max(1,int(r)); return np.stack([np.asarray(Image.fromarray(x[...,i].astype('float32')).resize((x.shape[1]//n,x.shape[0]//n),Image.BOX).resize((x.shape[1],x.shape[0]),Image.BICUBIC)) for i in range(x.shape[2])],-1)
g1=sf(a*m,60)/np.maximum(sf(m,60),.02); g2=sf(b*m,60)/np.maximum(sf(m,60),.02); a2=np.clip(a*np.clip((g2+8)/(g1+8),.4,3.5),0,255)
o=b*(1-al[...,None])+a2*al[...,None]; Image.fromarray(o.astype('uint8')).save(S+'pitagora2x.png'); print(o.shape)
Image.fromarray(np.vstack([o[200:900,300:1500],b[200:900,300:1500]]).astype('uint8')).save(S+'cfr.jpg',quality=88)
