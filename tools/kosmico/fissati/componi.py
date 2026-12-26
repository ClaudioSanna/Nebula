# I tre post fissati di Kosmico, passo 2. Uso, dalla cartella di lavoro (dopo scritte.cjs): python3 -I componi.py ['{"via":0.8}']
# Serve scaricati/via8k.jpg: la mappa «8k_stars_milky_way» di www.solarsystemscope.com/textures (CC BY 4.0). Le stelle vengono da kosmico/data/stars.bin (HYG, CC BY-SA 4.0).
# Esce pano-1.jpg, pano-2.jpg, pano-3.jpg (1080×1350: Ko, smi, co) e la scena intera. I tre riquadri si sovrappongono di 68 pixel: la griglia del profilo taglia 34 pixel per lato e la parola torna intera.
import json,os,sys,numpy as np
from PIL import Image,ImageFilter
Image.MAX_IMAGE_PIXELS=None; M=json.load(open('metri.json')); W,H=M['W'],M['H']; O=dict(gradi=84.0,b0=1.0,via=0.8,fuori='pano',semi=1); O.update(json.loads(sys.argv[1]) if len(sys.argv)>1 else {})
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055)
hexl=lambda h:lin(np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])); mis=lambda e0,e1,x:(lambda t:t*t*(3-2*t))(np.clip((x-e0)/(e1-e0),0,1))
def sfoca(a,r):   # sfocatura larga: si fa in piccolo, con la trasformata
    k=max(1,int(r/5)); im=Image.fromarray(a.astype(np.float32)); q=np.asarray(im.resize((W//k,H//k),Image.BOX) if k>1 else im,dtype=np.float32); m=int(4*r/k)+2; q=np.pad(q,m,mode='edge'); f=lambda n:np.exp(-2*(np.pi*np.fft.fftfreq(n)*r/k)**2); fr=np.exp(-2*(np.pi*np.fft.rfftfreq(q.shape[1])*r/k)**2)
    q=np.fft.irfft2(np.fft.rfft2(q)*f(q.shape[0])[:,None]*fr[None],q.shape).astype(np.float32)[m:-m,m:-m]; return np.asarray(Image.fromarray(q).resize((W,H),Image.BICUBIC),dtype=np.float32) if k>1 else q
def maschera(n): return np.asarray(Image.open(n).convert('L').resize((W,H),Image.BOX),dtype=np.float32)/255
T=[maschera(f't{i}.png') for i in range(3)]; C=maschera('claim.png'); P=np.clip(sum(T),0,1); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); s=W/O['gradi']; X0,Y0=W/2,H/2+O['b0']*s
# 1. il chiarore della Via Lattea: la mappa libera senza le sue stelle, poi tinta coi blu di Kosmico
a=Image.open('scaricati/via8k.jpg').convert('RGB').transpose(Image.FLIP_TOP_BOTTOM); w,h=a.size; g=w/360; x1=w/2-O['gradi']/2*g; y1=h/2-Y0/s*g; c=a.crop((int(x1),int(y1),int(x1+O['gradi']*g),int(y1+H/s*g)))
c=c.filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(2.2)); v=np.asarray(c.resize((W,H),Image.BICUBIC),dtype=np.float32)/255
L=(v*[.25,.5,.25]).sum(2); n=np.clip((L-.009)/.125,0,1)**.95; hue=np.clip(v/(L[...,None]+.02),0,1.7); sc=[(0,'#04050a'),(.14,'#0a1026'),(.34,'#1a2a5c'),(.62,'#3f59a6'),(1,'#7e97dc')]; xs=[q[0] for q in sc]; tinta=np.stack([np.interp(n,xs,[hexl(q[1])[k] for q in sc]) for k in range(3)],2); via=tinta*(.82+.18*hue)*O['via']
notte=np.clip(1-np.hypot((xx-X0)/(W*.62),(yy-H*.52)/(H*1.05)),0,1)[...,None]; B=hexl('#05060a')+hexl('#16204a')*notte*.55+via
B*=(1-.45*mis(.45,1.05,np.hypot((xx-X0)/(W/2),(yy-H/2)/(H/2)*.62)))[...,None]
# 2. le stelle: quelle vere del catalogo, più una polvere finissima dove la Via Lattea è più luminosa
St=np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../kosmico/data/stars.bin'),'<f4').reshape(-1,8).astype(float); G=np.array([[-.0548755604162154,-.873437090234885,-.4838350155487132],[.4941094278755837,-.4448296299600112,.7469822444972189],[-.8676661490190047,-.1980763734312015,.4559837761750669]]); r=np.linalg.norm(St[:,:3],axis=1); k=r>1e-3; St,r=St[k],r[k]; ga=(St[:,:3]/r[:,None])@G.T; l=np.degrees(np.arctan2(ga[:,1],ga[:,0])); b=np.degrees(np.arcsin(ga[:,2])); m=St[:,6]+5*np.log10(r/10); px,py=X0-l*s,Y0-b*s; k=(px>-60)&(px<W+60)&(py>-60)&(py<H+60)&(m<10.6); px,py,m,ci=px[k],py[k],m[k],St[k,7]
def colore(bv): 
    t=4600*(1/(.92*np.clip(bv,-.3,2)+1.7)+1/(.92*np.clip(bv,-.3,2)+.62)); u=np.clip(t/100,20,300); R=np.where(u<=66,255,329.7*np.clip(u-60,1e-3,None)**-.1332); V=np.where(u<=66,99.47*np.log(u)-161.12,288.12*np.clip(u-60,1e-3,None)**-.0755); Z=np.where(u>=66,255,138.52*np.log(np.clip(u-10,1,None))-305.04); q=lin(np.clip(np.stack([R,V,Z],-1)/255,0,1)); return q/q.max(-1,keepdims=True)
S=np.zeros((H,W,3),np.float32)
def punto(x,y,sig,amp,col):
    e=int(np.ceil(sig*4)); i0,i1,j0,j1=max(0,int(y)-e),min(H,int(y)+e+1),max(0,int(x)-e),min(W,int(x)+e+1)
    if i0>=i1 or j0>=j1: return
    gy=np.exp(-((np.arange(i0,i1)-y)**2)/(2*sig*sig)); gx=np.exp(-((np.arange(j0,j1)-x)**2)/(2*sig*sig)); S[i0:i1,j0:j1]+=(amp*gy[:,None]*gx)[...,None]*col
K=colore(ci); K=K/K.mean(1,keepdims=True).clip(.5); K=np.clip(K,0,1.35)
for x,y,mm,q in zip(px,py,m,K):
    sig=.8+.27*max(0,5.6-mm); amp=min(1.5,1.25*10**(-.4*(mm-5.4)*.62)); punto(x,y,sig,amp,.45+.55*q)
    if mm<4.6: punto(x,y,sig*3.2,.13*(4.8-mm)**.6,q); 
    if mm<3: punto(x,y,sig*9,.035*(3.4-mm),q)
rng=np.random.default_rng(7); pes=np.clip(n,0,1)**1.3+.05; idx=rng.choice(W*H,size=O.get('polvere',90000),p=(pes/pes.sum()).ravel()); 
for q in idx: punto(q%W+rng.random(),q//W+rng.random(),.66,.022+.15*rng.random()**5,np.array([.86,.92,1.1]) if rng.random()<.7 else np.array([1.1,.95,.75]))
calma=1-.98*np.clip(sfoca(np.clip(sfoca(C,16)*5,0,1),12)*1.15,0,1)
if O.get('anteprima'):   # con la frase più grande si allarga anche la zona senza stelle: una stella a fine riga sembrerebbe un punto
    q=np.asarray(Image.fromarray((C*255).astype(np.uint8)).resize((W//8,H//8),Image.BOX).point(lambda v:255 if v>20 else 0).filter(ImageFilter.MaxFilter(15)).resize((W,H),Image.BICUBIC),dtype=np.float32)/255; calma=1-.97*np.clip(sfoca(q,18),0,1)
if O.get('quiete'):   # e niente stelle attaccate alle lettere della parola
    q=np.asarray(Image.fromarray((P*255).astype(np.uint8)).resize((W//8,H//8),Image.BOX).point(lambda v:255 if v>20 else 0).filter(ImageFilter.MaxFilter(7)).resize((W,H),Image.BICUBIC),dtype=np.float32)/255; calma*=1-.97*np.clip(sfoca(q,10),0,1)
S*=calma[...,None]
# 3. la luce che nasce sulla linea
u=O.get('u',1)   # quanto è grande la parola rispetto ai post (1): la luce la segue
yl=M['riga']; xl=(M['sx']+M['dx'])/2; d=np.hypot((xx-xl)/1.55,yy-yl); sopra=1-.72*np.exp(-(abs(xx-xl)/(560*u))**2)*mis(-5,5,yy-yl); luce=(np.exp(-d/(34*u))[...,None]*np.array([1.5,1.32,1.0])+np.exp(-d/(125*u))[...,None]*np.array([.60,.37,.13])+np.exp(-d/(330*u))[...,None]*np.array([.036,.027,.050]))*sopra[...,None]
ombra=1-.38*sfoca(P,30*u); vic=np.exp(-d/(230*u))[...,None]; B=B*(1-vic*.55)+B.sum(2,keepdims=True)*np.array([.42,.33,.24])*vic*.55; terra=1-O.get('terra',.66)*np.exp(-(abs(xx-xl)/(640*u*O.get('buio',1)))**2)*mis(-3,3,yy-yl)*(1-.35*mis(60*u,420*u,yy-yl)); B=B*terra[...,None]; S*=(.45+.55*terra)[...,None]; A=(B+S)*ombra[...,None]+luce
# la linea d'oro, lunga quanto la parola
sp=O.get('spess',12*u); riga=np.clip(sp/2-np.hypot(np.maximum(abs(xx-xl)-(M['dx']-M['sx'])/2+sp/2,0),yy-yl)+.5,0,1); cal=np.exp(-abs(xx-xl)/(210*u)); oro=hexl('#efcb72')*(1-cal[...,None])+np.array([1,.93,.76])*cal[...,None]; A=A*(1-riga[...,None])+oro*riga[...,None]
alone=np.exp(-abs(yy-yl)/(7*u))*np.clip(np.minimum(xx-M['sx'],M['dx']-xx)/(60*u),0,1); A+=(alone*(1-riga))[...,None]*(hexl('#e8c46a')*(.10+.35*cal[...,None]))
# 4. le lettere: bianche, scaldate dalla luce al centro, un filo più fredde lontano
D=np.hypot((xx-xl)/1.25,yy-yl); cw=(np.exp(-(D/(330*u))**2)*.95)[...,None]; let=hexl('#f3f5fb')*(1-cw)+hexl('#ffe3a6')*cw; lo=mis(430*u,1080*u,D)[...,None]*.62; let=let*(1-lo)+hexl('#ccd5f0')*lo
bagl=(sfoca(P,12*u)*.022+sfoca(P,60*u)*.035)[...,None]*np.array([.75,.85,1.15]); A+=bagl
cl=hexl('#dfe3f0')
def esci(let_mask,x0=0,x1=W):
    q=A[:,x0:x1]; m1=let_mask[:,x0:x1,None]; q=q*(1-m1)+let[:,x0:x1]*m1; m2=C[:,x0:x1,None]; q=q*(1-m2)+cl*m2; z=srgb(np.clip(q,0,1)); z=z+np.random.default_rng(3).normal(0,1.15/255,z.shape[:2])[...,None]; return Image.fromarray((np.clip(z,0,1)*255+.5).astype(np.uint8))
if O.get('anteprima'): esci(P).resize(tuple(O.get('misura',(1200,630))),Image.LANCZOS).save(O['anteprima'],quality=O.get('q',88)); print('immagine unica:',O['anteprima'],round(os.path.getsize(O['anteprima'])/1024),'KB'); sys.exit()
esci(P).save(O['fuori']+'.png')
for i in range(3): esci(T[i],1012*i,1012*i+1080).save(f"{O['fuori']}-{i+1}.jpg",quality=95,subsampling=0)
im=Image.open(O['fuori']+'.png'); im.resize((1552,675),Image.LANCZOS).save(O['fuori']+'-piccolo.jpg',quality=90); print('fatto',len(px),'stelle vere')
