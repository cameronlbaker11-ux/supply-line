# python3 tools/addturned.py : draws the power plant and every building turned upright (tools/art9.js) and adds them to the art. Run after addpower.py; run again, it draws them anew
import json, os, struct, subprocess, sys, zlib
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); D=R+'/data/'; T=R+'/build/tu/all'
if '-k' not in sys.argv: subprocess.check_call(['node',R+'/tools/turned.js',T])
MINE=('up.','power ','toll '); lines=[l for l in open(D+'art.txt').read().splitlines() if not l.startswith(MINE)]
raw=open(D+'art.z','rb').read(); r=zlib.decompress(raw[8:]); W,H,C,N=struct.unpack('<4i',r[:16]); cols=bytearray(r[16:16+C*N*4]); ix=r[16+C*N*4:]
L=json.load(open(T+'.json')); px=open(T+'.raw','rb').read(); one=sum(w*h*4 for _,w,h,_,_ in L); table={bytes(cols[i*N*4:(i+1)*N*4]):i for i in range(C)}; P=[]; o=0
for n,w,h,ox,oy in L:
    im={}
    for i in range(w*h):
        if not any(px[t*one+o+i*4+3] for t in range(N)): continue
        k=b''.join(bytes((px[q]&254,px[q+1]&254,px[q+2]&254,px[q+3])) for q in (t*one+o+i*4 for t in range(N)))
        j=table.get(k)
        if j is None: j=table[k]=len(cols)//(N*4); cols+=k
        im[(i%w,i//w)]=j
    o+=w*h*4; x0=min(x for x,_ in im); y0=min(y for _,y in im); x1=max(x for x,_ in im)+1; y1=max(y for _,y in im)+1; P.append((n,im,x0,y0,x1-x0,y1-y0,ox-x0,oy-y0))
def old(n): # a picture that is there already, as the numbers of its colours
    q=next(l.split() for l in lines if l.startswith(n+' ')); X,Y,w,h,ox,oy=map(int,q[1:7]); v=memoryview(ix).cast('H'); return {(x,y):v[(Y+y)*W+X+x] for y in range(h) for x in range(w) if v[(Y+y)*W+X+x]},w,h,ox,oy
def turned(im,cut=None): return {(y,x):j for (x,y),j in im.items() if not(cut and cut[0]<=x<cut[2] and cut[1]<=y<cut[3])}
for n in ('strip','strip8','lot.ground'): im,w,h,ox,oy=old(n); P.append(('up.'+n,turned(im),0,0,h,w,oy,ox))
im,w,h,ox,oy=old('airstrip'); t=turned(im); S=(106,0,130,19) # the little tent beside it stays upright: grass-worn earth goes where it lay, and it is set down again
for x in range(S[0],S[2]):
    for y in range(3,S[3]): t[(y,x)]=im[(60+(x-S[0]),max(4,y))] if (60+(x-S[0]),max(4,y)) in im else im[(70,8)]
for (x,y),j in im.items():
    if S[0]<=x<S[2] and y<S[3]:
        r_,g_,b_,a_=cols[(j*N+4)*4:(j*N+4)*4+4]
        if not(r_>g_>b_ and 70<r_<150 and 12<r_-b_<70 and g_-b_>18) or a_<200: t[(x-S[0],y+S[0]-2)]=j
P.append(('up.airstrip',t,0,0,h,w,oy,ox))
im,w,h,ox,oy=old('lot.pumps'); t={} # the pumps stand one before the other on a kerb that runs away from us
E=lambda c:next(j for j in table.values() if bytes(cols[(j*N+4)*4:(j*N+4)*4+3])==bytes(c)); K={k:E(c) for k,c in (('#',(31,29,30)),('e',(172,170,162)),('C',(112,110,106)))}
for y in range(0,72):
    for x in range(4,18): t[(x,y+18)]=K['#'] if x in(4,17) or y in(0,71) else K['C'] if x>13 or y>68 else K['e']
for k in range(3):
    for (x,y),j in im.items():
        if 12+19*k<=x<24+19*k and y<20: t[(x-19*k-12+6,y+6+22*k+4)]=j
P.append(('up.lot.pumps',t,0,0,20,92,10,52))
P.sort(key=lambda p:-p[5]); x=0; y=1; row=0; at=[]
for p in P:
    if x+p[4]+1>W: x=0; y+=row+1; row=0
    at.append((x,y)); x+=p[4]+1; row=max(row,p[5])
add=bytearray((y+row+1)*W*2); out=[]
for p,(x,y) in zip(P,at):
    for (a,b),j in p[1].items(): struct.pack_into('<H',add,((y+b-p[3])*W+x+a-p[2])*2,j)
    out.append('%s %d %d %d %d %d %d'%(p[0],x,H+y,p[4],p[5],p[6],p[7]))
K=len(cols)//(N*4); r2=struct.pack('<4i',W,H+len(add)//(W*2),K,N)+bytes(cols)+ix+bytes(add); z=zlib.compress(r2,9); open(D+'art.z','wb').write(struct.pack('<q',len(r2))+z); open(D+'art.txt','w').write('\n'.join(lines+out)+'\n'); print(len(P),'pictures',W,H+len(add)//(W*2),K,N)
