# python3 tools/addpole.py : draws the electric poles, one for each way a line can run, and adds them to the art. Run again, it draws them anew
import os, struct, sys, zlib
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import addwar5 as A
from addwar5 import grid,box,D,W,H,C,N,cols,ix
from addpower import stump
lines=[l for l in open(D+'art.txt').read().splitlines() if not l.startswith('pole.')]
ARM=((11,0),(6,-7),(9,-5),(9,5)); GW,GH,OX,OY,TOP=31,58,15,52,36   # half an arm, and how high it hangs
def pole(k):
    ax,ay=ARM[k]; g=grid(GW,GH)
    for i in range(13):                                # its shadow, down and to the right
        for q in range(2): g[min(GH-1,OY-1+i*4//13+q)][min(GW-1,OX+2+i)]='!'
    box(g,OX-3,OY-46,OX+3,OY+2,'#'); box(g,OX-2,OY-45,OX+2,OY+1,'d'); box(g,OX-2,OY-45,OX,OY+1,'D')
    for y in (OY-1,OY,OY+1): g[y][OX+1]='d'
    c=OY-TOP; n=max(abs(ax),abs(ay)); pts=[(round(OX+ax*i/n),round(c+ay*i/n)) for i in range(-n,n+1)]
    def stroke(P,r,ch):
        for x,y in P: box(g,x-r[0],y-r[1],x+r[2],y+r[3],ch)
    if ax:                                             # two braces up to the arm
        for s in (-1,1):
            B=[(round(OX+s*ax*.55*i/7),round(c+8-(8-s*ay*.55)*i/7)) for i in range(2,8)]; stroke(B,(1,1,2,2),'#'); stroke(B,(0,0,1,1),'D')
    stroke(pts,(2,2,2,3),'#'); stroke(pts,(1,1,1,2),'d'); stroke(pts,(1,1,1,0),'D')
    def cup(x,y): box(g,x-2,y-7,x+2,y,'#'); box(g,x-1,y-6,x+1,y-1,'w'); box(g,x-1,y-3,x+1,y-2,'V')
    ends=sorted([(OX-ax,c-ay),(OX+ax,c+ay)],key=lambda p:p[1])
    for x,y in ends: cup(x,y-0)
    cup(OX,OY-45); return g
if __name__=='__main__':
    base={}
    for k,c in A.P.items(): base[k]=len(cols)//(N*4); cols+=bytes((*c,255) if len(c)==3 else c)*N
    base.update(A.NAT); add=bytearray(); y0=H; out=[]
    for name,g,ox,oy in [('pole.%d'%k,pole(k),OX,OY) for k in range(4)]+[('pole.4',stump(),9,12)]:
        h=len(g)+2; part=bytearray(h*W*2)
        for y,row in enumerate(g):
            for x,c in enumerate(row):
                if c!='.': struct.pack_into('<H',part,((y+1)*W+x+1)*2,(c if c>=C else base['!']) if isinstance(c,int) else base[c])
        add+=part; out.append('%s %d %d %d %d %d %d'%(name,1,y0+1,len(g[0]),len(g),ox,oy)); y0+=h
    K=len(cols)//(N*4); r2=struct.pack('<4i',W,y0,K,N)+bytes(cols)+bytes(ix)+bytes(add); z=zlib.compress(r2,9); open(D+'art.z','wb').write(struct.pack('<q',len(r2))+z); open(D+'art.txt','w').write('\n'.join(lines)+'\n'+'\n'.join(out)+'\n'); print(W,y0,K,N)
