# python3 app/tools/addmine.py : the small mine (dig.0-2: ore, nitre, rare earth) and the small oil well (bore, boreOld), put together from the pixels of the big ones at the same pixel size. Run again, it draws them anew
import os, struct, zlib, math, random
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/')
lines=[l for l in open(D+'art.txt').read().splitlines() if l.split()[0].split('.')[0] not in ('dig','bore','boreOld')]
T={l.split()[0]:list(map(int,l.split()[1:])) for l in lines if len(l.split())>=7}
raw=open(D+'art.z','rb').read(); r=zlib.decompress(raw[8:]); W,H,C,N=struct.unpack('<4i',r[:16]); cols=bytearray(r[16:16+C*N*4]); ix=bytearray(r[16+C*N*4:])
def pic(n): x,y,w,h=T[n][:4]; return [[struct.unpack_from('<H',ix,((y+b)*W+x+a)*2)[0] for a in range(w)] for b in range(h)]
def rgb(i): return tuple(cols[(i*N+4)*4:(i*N+4)*4+4])
def near(c,among): return min(among,key=lambda i:sum((a-b)**2 for a,b in zip(rgb(i),c)))
def hx(s): return tuple(int(s[k:k+2],16) for k in (1,3,5))
def cut(p,x0,y0,x1,y1,skip): return [[0 if p[y][x] in skip or rgb(p[y][x])[3]<255 else p[y][x] for x in range(x0,x1)] for y in range(y0,min(y1,len(p)))]
def lay(g,s,x0,y0):
    for y,row in enumerate(s):
        for x,c in enumerate(row):
            if c and 0<=y+y0<len(g) and 0<=x+x0<len(g[0]): g[y+y0][x+x0]=c
def tidy(s): # drops specks that hang loose
    h,w=len(s),len(s[0]); seen=set(); best=[]
    for y in range(h):
        for x in range(w):
            if s[y][x] and (x,y) not in seen:
                st=[(x,y)]; seen.add((x,y)); me=[]
                while st:
                    a,b=st.pop(); me.append((a,b))
                    for i in (-1,0,1):
                        for j in (-1,0,1):
                            q=(a+i,b+j)
                            if 0<=q[0]<w and 0<=q[1]<h and s[q[1]][q[0]] and q not in seen: seen.add(q); st.append(q)
                if len(me)>len(best): best=me
    keep=set(best); return [[s[y][x] if (x,y) in keep else 0 for x in range(w)] for y in range(h)]
def disc(p,cx,cy,rx,ry): return [[p[y][x] if ((x-cx)/rx)**2+((y-cy)/ry)**2<=1 else 0 for x in range(int(cx-rx),int(cx+rx)+1)] for y in range(int(cy-ry),min(len(p),int(cy+ry)+1))]
def mine(k):
    p=pic('pit.%d'%k); used={c for row in p for c in row if c and rgb(c)[3]==255}
    dirt=[near(hx(c),used) for c in DIRT]; dark=near(hx('#33291d'),used); ore=[near(hx(c),used) for c in ORE[k]]
    w,h=86,87; g=[[0]*w for _ in range(h)]; CX,CY=44,60; R=[(36,22),(27,15.5),(17,9)]; S=5; rnd=random.Random(k+3); n=[[rnd.random() for _ in range(w)] for _ in range(h)]
    wob=lambda a:1+.035*math.sin(a*3+k)+.025*math.sin(a*5+1)
    def ins(x,y,i,dy): X,Y=(x-CX)/R[i][0],(y-CY-dy)/R[i][1]; return math.hypot(X,Y)<wob(math.atan2(Y,X))
    for y in range(h):
        for x in range(w):
            N2=(n[y][x]-.5)*1.1+(n[y//2][x//2]-.5)*1.1; sh=lambda s:dirt[max(0,min(5,round(s+N2*.8)))]
            if not ins(x,y,0,0):
                if math.hypot((x-CX)/(R[0][0]+3),(y-CY)/(R[0][1]+3))+(n[y//2][x//2]-.5)*.06<1: g[y][x]=sh(4.6)
                continue
            for i in range(3):
                if not ins(x,y,i,i*S): break
                if not ins(x,y,i,(i+1)*S): g[y][x]=dark if not ins(x,y-1,i,i*S) else ore[2] if (x*2+y)%13<3 or (k==1 and (x+y*3)%11<2) else sh(.9-(x%9==0)); break
                g[y][x]=(ore[int(n[y][x]*3)] if n[y//2][x//2]>.55 else sh(1.6)) if i==2 else sh(3.7-i*.9)
    skip=set(dirt)|{dark}
    lay(g,tidy(cut(p,0,6,38,48,skip)),1,5); lay(g,tidy(cut(p,38,0,68,48,skip)),39,0)
    lay(g,disc(p,30.5,62.5,9,7.6),1,58); lay(g,disc(p,23.5,84.5,9.4,7.2),6,72); lay(g,disc(p,88.5,92.5,11.2,9.8),47,66); lay(g,disc(p,108,94,10.6,8.8),64,69)
    return g,41,52
def well(name):
    p=pic(name); g=[r[:] for r in cut(p,0,0,43,97,set())]
    for y in range(36,len(g)):                                     # without the tank
        for x in range(37 if y<58 else 42,43): g[y][x]=0
        if 58<=y<85: g[y][41]=p[y][4]; g[y][40]=p[y][6] if y<59 else g[y][39]
    return g,18,70
DIRT=['#4d3f29', '#5c4b31', '#6b583a', '#7a6644', '#89744f', '#97825b']
ORE=[['#a4613c','#c07b4c','#7a4429'],['#d9d3bd','#f0ecdc','#aaa38a'],['#4f8f8a','#7cc7ba','#35645f']]
add=bytearray(); y0=H; out=[]
for name,(g,ox,oy) in [('dig.%d'%k,mine(k)) for k in range(3)]+[('bore',well('rig')),('boreOld',well('rigOld'))]:
    h=len(g)+2; part=bytearray(h*W*2)
    for y,row in enumerate(g):
        for x,c in enumerate(row):
            if c: struct.pack_into('<H',part,((y+1)*W+x+1)*2,c)
    add+=part; out.append('%s %d %d %d %d %d %d'%(name,1,y0+1,len(g[0]),len(g),ox,oy)); y0+=h
r2=struct.pack('<4i',W,y0,C,N)+bytes(cols)+bytes(ix)+bytes(add); z=zlib.compress(r2,9); a,b=struct.unpack('<2i',raw[:8])
head=struct.pack('<2i',*(len(r2) if v==len(r) else len(z) if v==len(raw)-8 else v for v in (a,b)))
open(D+'art.z','wb').write(head+z); open(D+'art.txt','w').write('\n'.join(lines)+'\n'+'\n'.join(out)+'\n'); print(W,y0,C,N)
