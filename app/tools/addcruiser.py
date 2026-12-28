# python3 tools/addcruiser.py : draws the missile cruiser (tools/art3.js) and two icons (tools/art7.js) and adds it to the art. Run again, it draws it anew
import json, os, struct, subprocess, sys, zlib
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); D=R+'/data/'; T=R+'/build/cr'
if '-k' not in sys.argv: subprocess.check_call(['node',R+'/tools/cruiser.js',T])
MINE=('ship.transport.','icon.transport ','ship2.cruiser.','e_ship.cruiser.','icon.cruiser ','icon.flattop ','icon.aid ','icon.mast ','icon.plant ','icon.pipe ','icon.poles ','icon.atom ','icon.nuke ','icon.toll ','icon.farm ','planes2.heli.','e_heli.0.','e_heli.1.')+tuple('icon.u_%s.'%k for k in ('fighter','bomber','lifter','scout','heli','drone1','drone2','truck','tanker','gun','carrier','ltank','tank','flakcar'))+tuple('mark.%s '%k for k in ('fighter','bomber','lifter','scout','heli','drone1','drone2','truck','tanker','gun','carrier','ltank','tank','flakcar','train','cargo','tankship','transport','gunboat','destroyer','sub','cruiser','battle','flattop')); lines=[l for l in open(D+'art.txt').read().splitlines() if not l.startswith(MINE)]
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
P.sort(key=lambda p:-p[5]); x=0; y=1; row=0; at=[]
for p in P:
    if x+p[4]+1>W: x=0; y+=row+1; row=0
    at.append((x,y)); x+=p[4]+1; row=max(row,p[5])
add=bytearray((y+row+1)*W*2); out=[]
for p,(x,y) in zip(P,at):
    for (a,b),j in p[1].items(): struct.pack_into('<H',add,((y+b-p[3])*W+x+a-p[2])*2,j)
    out.append('%s %d %d %d %d %d %d'%(p[0],x,H+y,p[4],p[5],p[6],p[7]))
K=len(cols)//(N*4); r2=struct.pack('<4i',W,H+len(add)//(W*2),K,N)+bytes(cols)+ix+bytes(add); z=zlib.compress(r2,9); open(D+'art.z','wb').write(struct.pack('<q',len(r2))+z); open(D+'art.txt','w').write('\n'.join(lines+out)+'\n'); print(len(P),'pictures',W,H+len(add)//(W*2),K,N)
