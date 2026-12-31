# le immagini della «Scuola di Atene» per il quarto capitolo: si lancia dopo atene-raddrizza.py, con la stessa cartella
import numpy as np, os, sys
from PIL import Image, ImageDraw, ImageFilter
S=sys.argv[1]+'/'; F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','')
ins=Image.open(S+'insieme.jpg').convert('RGB')      # le misure qui sotto sono in «pixel di 1920» (la foto ne ha 3840)
def salva(im,n,q=84):
    im.save(F+n,'WEBP',quality=q,method=6); print(n,im.size,os.path.getsize(F+n)//1024,'KB')
Y0,Y1=190,1310
salva(ins.crop((0,2*Y0,3840,2*Y1)).resize((2880,1680),Image.LANCZOS),'atene-insieme.webp',79)
salva(ins.crop((1330,1950,2030,2630)).resize((1750,1700),Image.LANCZOS).filter(ImageFilter.UnsharpMask(3,60,2)),'atene-eraclito.webp',84)
salva(ins.crop((640,620,1640,2620)).resize((1500,3000),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2,50,2)),'atene-apollo.webp',82)
salva(Image.open(S+'pitagora2x.png'),'atene-pitagora.webp',84)
# ---- per il volo. Le figure (di mezzo, e vicine), a mano; e quello che c'è dietro di loro
mezzo=[(172,1003),(172,905),(185,850),(200,790),(225,770),(270,762),(300,775),(310,766),(340,766),(345,800),(370,840),(392,850),(388,768),(419,779),(466,785),(470,763),(489,760),(499,764),(505,752),(534,746),(546,752),(550,768),(556,763),(575,763),(586,775),(589,802),(597,787),(610,767),(632,764),(647,773),(648,794),(662,810),(671,804),(669,773),(683,764),(700,767),(705,785),(710,781),(727,779),(731,775),(745,772),(757,781),(762,798),(776,816),(793,810),(794,792),(808,787),(819,789),(821,779),(833,776),(843,774),(858,776),(863,792),(871,796),(875,800),(876,781),(882,777),(889,783),(890,800),(890,818),(899,808),(906,798),(907,775),(923,768),(940,773),(945,796),(960,808),(974,801),(987,796),(984,769),(999,764),(1017,768),(1021,791),(1030,804),(1040,820),(1046,816),(1048,800),(1060,796),(1063,777),(1077,774),(1085,776),(1099,778),(1105,775),(1120,778),(1122,769),(1136,762),(1153,767),(1156,789),(1175,798),(1183,802),(1185,781),(1200,777),(1216,780),(1224,778),(1239,779),(1243,798),(1245,805),(1257,802),(1273,808),(1277,826),(1302,830),(1323,857),(1327,845),(1330,833),(1343,824),(1372,824),(1384,835),(1392,820),(1385,788),(1400,778),(1425,782),(1462,798),(1490,865),(1513,808),(1538,763),(1560,755),(1582,773),(1602,813),(1617,848),(1650,773),(1675,767),(1720,769),(1750,800),(1764,900),(1764,1003)]
sin=[(160,1296),(160,925),(190,903),(207,912),(227,947),(240,940),(270,912),(300,902),(352,912),(357,938),(364,957),(380,949),(397,962),(404,980),(430,982),(455,962),(487,962),(503,985),(525,1000),(540,962),(568,942),(573,925),(583,897),(607,897),(619,920),(622,912),(650,905),(673,922),(692,937),(733,967),(758,1000),(758,1030),(753,1050),(772,1040),(800,1030),(822,1025),(842,1010),(868,1026),(884,1032),(908,1062),(918,1082),(972,1122),(972,1222),(900,1240),(888,1245),(820,1280),(780,1270),(700,1296)]
dio=[(982,1034),(1050,1006),(1066,981),(1085,967),(1103,987),(1113,1007),(1165,1036),(1185,1026),(1193,1035),(1245,1096),(1190,1138),(1090,1134),(1050,1084),(985,1064)]
des=[(1260,1296),(1270,1160),(1292,1058),(1318,1007),(1380,992),(1410,982),(1437,987),(1447,1002),(1460,972),(1490,962),(1517,977),(1532,998),(1558,1006),(1542,960),(1542,927),(1570,922),(1592,932),(1597,985),(1612,960),(1622,898),(1645,890),(1662,902),(1666,930),(1680,902),(1707,902),(1718,925),(1764,895),(1764,1296)]
k=1.5; W,H=int(1920*k*.5)*2,int((Y1-Y0)*k); T=lambda P:[(x*k,(y-Y0)*k) for x,y in P]
m1=Image.new('L',(W,H)); ImageDraw.Draw(m1).polygon(T(mezzo),fill=255)
m0=Image.new('L',(W,H),255); d=ImageDraw.Draw(m0); d.ellipse(tuple(np.array([958-789,990-789-Y0,958+789,990+789-Y0])*k),fill=0); d.rectangle((166*k,885*k-Y0*k,1764*k,1292*k-Y0*k),fill=0)
for p in (sin,dio,des): d.polygon(T(p),fill=255)
al=lambda m,a,b:Image.fromarray(np.clip((np.asarray(m.filter(ImageFilter.GaussianBlur(a)),float)/255-b)/(1-2*b),0,1).__mul__(255).astype('uint8'))
ma=[al(m,2.2,.1) for m in (m0,m1)]
def vuoti(c,m):      # riempie i vuoti dai più piccoli ai più grandi
    if min(m.shape)<3: s=m.sum(); return np.broadcast_to((c*m[...,None]).sum((0,1))/max(s,1e-6),c.shape).copy()
    hh,ww=(m.shape[0]+1)//2,(m.shape[1]+1)//2; pad=lambda z:np.pad(z,((0,hh*2-z.shape[0]),(0,ww*2-z.shape[1]))+((0,0),)*(z.ndim-2),mode='edge'); mm=pad(m).reshape(hh,2,ww,2).mean((1,3)); cc=pad(c*m[...,None]).reshape(hh,2,ww,2,3).mean((1,3))/np.maximum(mm,1e-6)[...,None]; b=vuoti(cc,np.minimum(1,mm*4)); u=np.stack([np.asarray(Image.fromarray(b[...,i].astype('float32')).resize((ww*2,hh*2),Image.BICUBIC)) for i in range(3)],-1)[:m.shape[0],:m.shape[1]]; return u*(1-m[...,None])+c*m[...,None]
# contro il cielo il contorno delle teste si cerca pixel per pixel: il cielo è chiaro, capelli e vesti no
g_=np.asarray(ins.crop((0,2*Y0,3840,2*Y1)).resize((W,H),Image.LANCZOS).convert('L').filter(ImageFilter.GaussianBlur(.7)),float); dentro_=np.asarray(m1.filter(ImageFilter.MinFilter(23)),float)/255; zona=np.zeros((H,W)); zona[int((740-Y0)*k):int((835-Y0)*k),int(889*k):int(1041*k)]=1
key=np.clip((206-g_)/34,0,1); a_=np.asarray(ma[1],float)/255; a_=np.where(zona>0,np.minimum(a_,np.maximum(key,dentro_)),a_); ma[1]=Image.fromarray((a_*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8))
# lo sfondo senza figure: le pareti e i pilastri continuano in giù (le verticali dell'architettura sono verticali anche nel dipinto), e sotto c'è il pavimento
A=np.asarray(ins.crop((0,2*Y0,3840,2*Y1)).resize((W,H),Image.LANCZOS),float).copy(); O0=A.copy(); M=np.asarray(m1)>0; M|=np.asarray(m0)>0; top=(np.asarray(m1)>0); yy,xx=np.mgrid[0:H,0:W]; X=(xx+.5)/k; Yv=(yy+.5)/k+Y0
for x in range(W):
    q=np.where(top[:,x])[0]
    if not len(q): continue
    y=q[0]; pr=A[max(0,y-26):max(1,y-5),x].copy(); n=len(pr); idx=np.arange(H-y); r=(idx//n)%2; ii=np.where(r==0,n-1-idx%n,idx%n); A[y:,x]=pr[ii]*.35+pr.mean(0)*.65
B=np.asarray(Image.fromarray(A.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.5)),float); A=np.where(M[...,None],np.where((np.cumsum(top,0)>0)[...,None],B,A),O0)
gx=(X-963)/np.maximum(Yv-804,1)*.62; gz=.62*300/np.maximum(Yv-804,1); ck=((np.floor(gx*2.2+.5)+np.floor(np.log(gz)*4.4))%2); fl=np.where(ck[...,None]>0,[196,188,184],[158,137,140]); al_=np.where(np.abs(gx)<1,1,0)*(gz<2.9)*(Yv>860); fl=fl*(.93+.07*np.sin(X*3.1)*np.sin(Yv*2.3))[...,None]
fm=np.asarray(Image.fromarray(((al_>0)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)),float)/255; A=np.where(M[...,None]&(top|(np.asarray(m0)>0))[...,None],A*(1-fm[...,None])+fl*fm[...,None],A)
# dietro alle figure vicine: i gradini che le circondano, sfumati
sotto=(np.asarray(m0)>0)&(Yv>1000)&(X>170)&(X<1762)&(Yv<1291); buchi=np.asarray(Image.fromarray(((M&(Yv>1000))*255).astype('uint8')).filter(ImageFilter.MaxFilter(9)))>0; buono=((~buchi)&(Yv>1000)&(X>170)&(X<1762)&(Yv<1291)).astype(float); lo=int((1000-Y0)*k); hi=int((1291-Y0)*k); Q=vuoti(O0[lo:hi],buono[lo:hi]); sf=np.asarray(Image.fromarray(((sotto|(np.asarray(m1)>0)&(Yv>1000))*255).astype('uint8')).filter(ImageFilter.GaussianBlur(3)),float)[lo:hi,:,None]/255; sf=np.where(M[lo:hi,:,None],1,sf); A[lo:hi]=np.where((X[lo:hi]>172)[...,None]&(X[lo:hi]<1760)[...,None],A[lo:hi]*(1-sf)+Q*sf,A[lo:hi])
oltre=Image.new('L',(W,H)); d=ImageDraw.Draw(oltre); arco=[(893,900),(893,768)]+[(965+74*np.cos(a),769-74*np.sin(a)) for a in np.linspace(np.pi*.97,np.pi*.03,40)]+[(1037,768),(1037,900)]; d.polygon(T(arco),fill=255); ma.append(al(oltre,1.3,.1))
fondo=Image.fromarray(A.clip(0,255).astype('uint8')); salva(fondo.resize((W*2//3,H*2//3),Image.LANCZOS),'atene-fondo.webp',82)
Image.merge('RGB',ma).resize((W*2//3,H*2//3),Image.LANCZOS).save(F+'atene-maschere.webp','WEBP',lossless=True,method=6); print('maschere',os.path.getsize(F+'atene-maschere.webp')//1024,'KB')
# il cielo sotto l'ultimo arco, continuato fuori dall'arco: dentro è quello di Raffaello, fuori lo stesso azzurro e nuvole dello stesso colore
cx,cy,lx,ly=965,770,150,120; kk=5.3333; w,h=1600,1280; bx=(cx-lx,cy-ly,cx+lx,cy+ly); C=np.asarray(ins.crop(tuple(int(2*v) for v in bx)).resize((w,h),Image.LANCZOS),float)
mk=Image.new('L',(w,h)); U=lambda P:[((x-bx[0])*kk,(y-bx[1])*kk) for x,y in P]; d=ImageDraw.Draw(mk); d.polygon(U([(896,900),(896,770)]+[(965+71*np.cos(a),768-71*np.sin(a)) for a in np.linspace(np.pi*.97,np.pi*.03,40)]+[(1034,770),(1034,776),(896,776)]),fill=255); d.polygon(U([(x,y-7) for x,y in mezzo]),fill=0); mb=mk.filter(ImageFilter.MinFilter(31))
K=(np.asarray(mb)>0).astype(float)
b=vuoti(C,K); ys=(np.arange(h)+.5)/h; giù=np.clip((ys-.14)/.42,0,1)[:,None,None]; alto_=C[int(h*.22):int(h*.26),int(w*.45):int(w*.56)].mean((0,1)); basso_=np.array([205,200,232.]); liscio=alto_*(1-giù)+basso_*giù
r=np.random.default_rng(5)
def rum(sx,sy): z=r.random((int(h/sy)+3,int(w/sx)+3)).astype('float32'); return np.asarray(Image.fromarray(z).resize((w,h),Image.BICUBIC))
f=rum(330,95)*.5+rum(150,44)*.28+rum(70,20)*.15+rum(30,9)*.07; nu=np.clip((f-.52)/.13,0,1)[...,None]*.8; pen=(rum(60,3)-.5)[...,None]*9+(rum(5,4)-.5)[...,None]*7
fuori=liscio*(1-nu)+np.array([226,216,222])*nu+pen; dist=np.asarray(Image.fromarray((K*255).astype('uint8')).filter(ImageFilter.GaussianBlur(110)),float)[...,None]/255; mix=np.clip(dist*2.6,0,1); mix=mix*mix*(3-2*mix); fuori=fuori*(1-mix)+(b*(1-.6*nu)+np.array([226,216,222])*.6*nu+pen)*mix
kf=np.asarray(mk.filter(ImageFilter.MinFilter(25)).filter(ImageFilter.GaussianBlur(11)),float)[...,None]/255; O=fuori*(1-kf)+C*kf; salva(Image.fromarray(O.clip(0,255).astype('uint8')),'atene-cielo.webp',84)
a=Image.open(F+'atene-fondo.webp').resize((1300,758)); o=Image.new('RGB',(2600,1500)); o.paste(a,(0,0)); o.paste(Image.open(F+'atene-maschere.webp').resize((1300,758)),(1300,0)); o.paste(Image.open(F+'atene-cielo.webp').resize((1300,731)),(0,762)); o.paste(Image.open(S+'cfr.jpg').crop((0,0,1200,1400)).resize((632,738)),(1310,762)); o.paste(Image.open(F+'atene-eraclito.webp').resize((620,602)),(1960,762)); o.save(S+'foglio.jpg',quality=88)
