# python3 tools/addpower.py : draws the power plant, the electric poles and the uranium pit by hand and adds them to the art. Run again, it draws them anew
import os, struct, sys, zlib, colorsys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import addwar5 as A
from addwar5 import grid,box,roof,wall,D,W,H,C,N,cols,ix,raw,r
MINE=('power.house ','pole.','dig.3 '); lines=[l for l in open(D+'art.txt').read().splitlines() if not l.startswith(MINE)]
SH=C+list(A.P).index('!')
def tall(g,x,y): box(g,x,y,x+7,y+15,'#'); box(g,x+1,y+1,x+6,y+13,'g'); box(g,x+1,y+1,x+6,y+5,'G'); box(g,x+3,y+1,x+4,y+13,'#'); box(g,x+1,y+7,x+6,y+8,'#'); box(g,x,y+13,x+7,y+15,'c'); box(g,x,y+14,x+7,y+15,'C')
def stack(g,x,y0,y1):                                  # a chimney of its own, on a stone foot
    box(g,x-2,y1-7,x+13,y1,'#'); box(g,x-1,y1-6,x+12,y1-1,'c'); box(g,x-1,y1-6,x+12,y1-4,'e'); box(g,x-1,y1-2,x+12,y1-1,'C')
    for y in range(y0,y1-6):
        a=0 if y>(y0+y1)//2 else 1; box(g,x+a,y,x+11-a,y+1,'#')
        for q in range(x+a+1,x+10-a): f=(q-x)/11; g[y][q]='e' if f<.3 else 'c' if f<.62 else 'C'
    box(g,x,y0,x+11,y0+4,'#'); box(g,x+1,y0+1,x+10,y0+3,'U'); box(g,x+2,y0+1,x+9,y0+2,'h')
    for q in range(x+2,x+9): g[y0+8][q]=g[y0+9][q]='R'; g[y0+10][q]='R'
def plant():
    w,h=94,98; g=grid(w,h)
    for y in range(58,86):
        for x in range(56,92-(y<62)*3-(y>82)*4): g[y][x]=SH
    stack(g,62,2,74); stack(g,77,8,80)
    roof(g,2,36,60,58); box(g,14,33,48,41,'#'); box(g,15,34,47,40,'u')                          # the long lantern along the ridge
    for x in range(17,44,5): box(g,x,35,x+4,39,'G'); box(g,x,37,x+4,39,'g')
    wall(g,4,58,58,80); box(g,4,76,58,80,'#'); box(g,5,76,57,79,'c'); box(g,5,78,57,79,'C')
    for x in (8,18,37,47): tall(g,x,60)
    box(g,26,60,36,80,'#'); box(g,27,61,35,79,'d'); box(g,30,61,31,79,'#'); box(g,27,63,35,66,'g'); box(g,24,79,38,82,'#'); box(g,25,79,37,81,'e')
    for x in (62,73):                                  # two transformers, with their insulators
        box(g,x,82,x+9,93,'#'); box(g,x+1,83,x+8,92,'T'); box(g,x+1,83,x+8,85,'t'); [box(g,q,86,q+1,92,'u') for q in range(x+2,x+8,2)]; [box(g,q,78,q+2,83,'#') or box(g,q,79,q+1,82,'w') for q in (x+1,x+6)]
    A.take(g,'barracks',20,47,34,58,2,83); A.take(g,'barracks',20,47,34,58,14,84)
    box(g,30,84,42,94,'#'); box(g,31,85,41,93,'D'); box(g,31,88,41,89,'d'); box(g,35,85,36,93,'d')
    return g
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
    for name,g,ox,oy in (('power.house',plant(),46,56),('pole.0',pole(),9,31),('pole.1',stump(),9,12),('dig.3',dig,p[4],p[5])):
        h=len(g)+2; part=bytearray(h*W*2)
        for y,row in enumerate(g):
            for x,c in enumerate(row):
                if c!='.': struct.pack_into('<H',part,((y+1)*W+x+1)*2,(base['!'] if c==SH else c) if isinstance(c,int) else base[c])
        add+=part; out.append('%s %d %d %d %d %d %d'%(name,1,y0+1,len(g[0]),len(g),ox,oy)); y0+=h
    K=len(cols)//(N*4); r2=struct.pack('<4i',W,y0,K,N)+bytes(cols)+bytes(ix)+bytes(add); z=zlib.compress(r2,9); open(D+'art.z','wb').write(struct.pack('<q',len(r2))+z); open(D+'art.txt','w').write('\n'.join(lines)+'\n'+'\n'.join(out)+'\n'); print(W,y0,K,N)
