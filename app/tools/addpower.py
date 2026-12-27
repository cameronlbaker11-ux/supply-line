# python3 tools/addpower.py : draws the electric poles and the uranium pit by hand and adds them to the art. Run again, it draws them anew
import os, struct, sys, zlib, colorsys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import addwar5 as A
from addwar5 import grid,box,roof,wall,D,W,H,C,N,cols,ix,raw,r
MINE=('power.house ','pole.','dig.3 '); lines=[l for l in open(D+'art.txt').read().splitlines() if not l.startswith(MINE)]
SH=C+list(A.P).index('!')
def pole():                                            # a tarred pole with one crossarm and three insulators
    g=grid(17,34); [g[y].__setitem__(x,SH) for y,x in ((30,10),(30,11),(30,12),(31,11),(31,12),(31,13),(31,14),(30,13))]
    box(g,7,2,11,33,'#'); box(g,8,3,10,32,'d'); box(g,8,3,9,32,'D'); box(g,0,6,17,10,'#'); box(g,1,7,16,9,'D'); box(g,1,8,16,9,'d')
    for x in (1,7,13): box(g,x,2,x+4,7,'#'); box(g,x+1,3,x+3,6,'w'); box(g,x+1,5,x+3,6,'V')
    return g
def stump():
    g=grid(24,14); box(g,3,3,7,13,'#'); box(g,4,4,6,12,'d'); box(g,4,4,5,12,'D'); g[3][4]='D'; box(g,8,8,22,12,'#'); box(g,9,9,21,11,'D'); box(g,9,10,21,11,'d'); box(g,18,5,21,14,'#'); box(g,19,6,20,13,'d'); return g
if __name__=='__main__':
    base={}
    for k,c in A.P.items(): base[k]=len(cols)//(N*4); cols+=bytes((*c,255) if len(c)==3 else c)*N
    base.update(A.NAT); add=bytearray(); y0=H; out=[]; off=[base['!']]
    m=memoryview(ix).cast('H'); p=dict((l.split()[0],list(map(int,l.split()[1:]))) for l in lines)['dig.2']; new={}; dig=grid(p[2],p[3])
    for y in range(p[3]):
        for x in range(p[2]):
            v=m[(p[1]+y)*W+p[0]+x]
            if not v: continue
            q=v*N*4; R,G,B,a=cols[q:q+4]; h,s,l=colorsys.rgb_to_hsv(R/255,G/255,B/255)
            if y>p[3]*.58 and .4<h<.62 and s>.2:
                if v not in new: c=colorsys.hsv_to_rgb(.205,min(1,s*1.5),min(1,l*1.12)); new[v]=len(cols)//(N*4); cols+=bytes((*(int(z*255) for z in c),a))*N
                v=new[v]
            dig[y][x]=v
    print('uranium colours',len(new))
    for name,g,ox,oy in (('pole.0',pole(),9,31),('pole.1',stump(),9,12),('dig.3',dig,p[4],p[5])):
        h=len(g)+2; part=bytearray(h*W*2)
        for y,row in enumerate(g):
            for x,c in enumerate(row):
                if c!='.': struct.pack_into('<H',part,((y+1)*W+x+1)*2,(base['!'] if c==SH else c) if isinstance(c,int) else base[c])
        add+=part; out.append('%s %d %d %d %d %d %d'%(name,1,y0+1,len(g[0]),len(g),ox,oy)); y0+=h
    K=len(cols)//(N*4); r2=struct.pack('<4i',W,y0,K,N)+bytes(cols)+bytes(ix)+bytes(add); z=zlib.compress(r2,9); open(D+'art.z','wb').write(struct.pack('<q',len(r2))+z); open(D+'art.txt','w').write('\n'.join(lines)+'\n'+'\n'.join(out)+'\n'); print(W,y0,K,N)
