# python3 app/tools/addchute.py : draws the parachute and adds it to the art (or replaces nothing if it is there already)
import os, struct, zlib, math
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/')
T=open(D+'art.txt').read()
if any(l.startswith('planes2.chute ') for l in T.splitlines()): raise SystemExit('already there')
raw=open(D+'art.z','rb').read(); r=zlib.decompress(raw[8:]); W,H,C,N=struct.unpack('<4i',r[:16]); cols=bytearray(r[16:16+C*N*4]); ix=bytearray(r[16+C*N*4:]); assert len(ix)==W*H*2
w,h=34,38; P={'o':(38,40,34),'a':(226,218,192),'b':(196,186,156),'c':(160,150,122),'d':(126,118,96),'l':(58,58,48)}
g=[['.']*w for _ in range(h)]; cx=16.5
for y in range(17):
    half=16.4*math.sqrt(max(0,1-((16-y)/16.6)**2))
    for x in range(w):
        dx=x-cx
        if abs(dx)>half: continue
        u=dx/max(half,.01); panel=int((u+1)*3.5); edge=abs(dx)>half-1.05
        low=15 if panel%2 else 16                                  # a scalloped hem
        if y>low: continue
        c='o' if edge or y==low or y==0 else ('b' if panel%2 else 'a')
        if c!='o' and u>.45: c={'a':'b','b':'c'}[c]
        if c!='o' and y>low-3: c={'a':'b','b':'c','c':'d'}[c]
        g[y][x]=c
for x0 in (1,9,16,24,32):
    for y in range(16,h):
        k=(y-16)/(h-16); x=round(x0+(16.5-x0)*k)
        if g[y][x]=='.': g[y][x]='l'
base={}
for k,c in P.items(): base[k]=C+len(base); cols+=bytes((*c,255))*N
add=bytearray((h+2)*W*2)
for y in range(h):
    for x in range(w):
        if g[y][x]!='.': struct.pack_into('<H',add,((y+1)*W+x+1)*2,base[g[y][x]])
r2=struct.pack('<4i',W,H+h+2,C+len(P),N)+bytes(cols)+bytes(ix)+bytes(add); z=zlib.compress(r2,9)
head=raw[:8]; print('header',head,len(r),struct.unpack('<2i',head)); a,b=struct.unpack('<2i',head)
head=struct.pack('<2i',*(len(r2) if v==len(r) else len(z) if v==len(raw)-8 else v for v in (a,b)))
open(D+'art.z','wb').write(head+z); open(D+'art.txt','w').write(T.rstrip('\n')+'\nplanes2.chute %d %d %d %d %d %d\n'%(1,H+1,w,h,17,h+4)); print(W,H+h+2,C+len(P),N)
