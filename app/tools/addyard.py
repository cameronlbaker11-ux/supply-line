# python3 app/tools/addyard.py : draws the loading depot of a city (yard.house) and the ground before it (yard.apron) and adds them to the art. Run again, it draws them anew on top of the old ones
import os, struct, zlib, random
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/')
lines=[l for l in open(D+'art.txt').read().splitlines()]; had={l.split()[0]:l.split() for l in lines if l.startswith('yard.')}; lines=[l for l in lines if not l.startswith('yard.')]
raw=open(D+'art.z','rb').read(); r=zlib.decompress(raw[8:]); W,H,C,N=struct.unpack('<4i',r[:16]); cols=bytearray(r[16:16+C*N*4]); ix=bytearray(r[16+C*N*4:])
# colours that change with the nation, borrowed from the barracks and the factory
NAT={'n':13,'m':5,'k':9,'L':145}
P={'#':(31,29,30),'o':(214,104,44),'O':(168,74,34),'q':(236,140,72),'w':(206,202,188),'W':(180,176,162),'v':(152,148,138),'b':(44,44,50),'B':(66,66,74),'d':(224,220,206),'D':(192,188,176),
   'y':(222,176,54),'Y':(166,122,36),'c':(142,140,134),'C':(112,110,106),'e':(168,166,158),'r':(118,138,156),'R':(78,94,110),'a':(70,69,72),'A':(62,61,64),'s':(80,79,82),'l':(150,132,70),
   'p':(186,142,94),'P':(152,110,68),'t':(204,164,116),'u':(116,80,52),'i':(196,186,160),'I':(150,142,122),'h':(24,23,26),'S':(20,22,26,90)}
def grid(w,h): return [['.']*w for _ in range(h)]
def box(g,x0,y0,x1,y1,c):
    for y in range(y0,y1):
        for x in range(x0,x1):
            if 0<=y<len(g) and 0<=x<len(g[0]): g[y][x]=c
random.seed(4)
def house():
    w,h=82,48; g=grid(w,h)
    # the hall itself, 18..67, its roof in the nation's colour
    x0,x1=19,69; box(g,x0-1,0,x1+1,42,'#'); box(g,x0,1,x1,16,'n')
    for y in range(1,16):
        for x in range(x0,x1):
            if (x-x0)%7==6: g[y][x]='m'
            if y in(1,): g[y][x]='L'
            if y>=13: g[y][x]='m' if (x-x0)%7!=6 else 'k'
    box(g,x0+30,4,x0+37,9,'#'); box(g,x0+31,5,x0+36,8,'v'); box(g,x0+31,5,x0+36,6,'w')   # a vent
    box(g,x0-2,16,x1+2,21,'#'); box(g,x0-1,17,x1+1,18,'q'); box(g,x0-1,18,x1+1,20,'o')            # the canopy
    box(g,x0,20,x1,21,'O'); box(g,x0,21,x1,36,'w'); box(g,x0,21,x1,23,'v')
    for y in range(24,36,4): box(g,x0,y,x1,y+1,'W')
    for k in range(3):                                                                             # three docks
        a=x0+2+k*16; box(g,a,22,a+14,36,'b'); box(g,a,22,a+14,25,'B'); box(g,a+1,24,a+13,25,'b'); box(g,a+3,26,a+11,36,'d')
        for y in (28,31,34): box(g,a+3,y,a+11,y+1,'D')
        box(g,a+3,26,a+11,27,'I')
    for a in (x0,x0+16,x0+32,x1-1): box(g,a,20,a+1,36,'o')                                          # pillars
    box(g,x0,36,x1,42,'c'); box(g,x0,36,x1,37,'e'); box(g,x0,40,x1,42,'C'); box(g,x0-1,42,x1+1,43,'#')
    for k in range(3): a=x0+3+k*16; box(g,a,38,a+2,41,'h'); box(g,a+10,38,a+12,41,'h')               # rubber buffers
    for a in (x0,x0+16,x0+32,x1-2): box(g,a,33,a+2,41,'y'); box(g,a+1,33,a+2,41,'Y'); box(g,a,41,a+2,42,'#')
    # the orange trailer on the left, its back open
    box(g,0,12,17,40,'#'); box(g,1,13,16,24,'o'); box(g,1,13,16,14,'q')
    for y in range(16,24,3): box(g,2,y,15,y+1,'O')
    box(g,1,24,16,37,'O'); box(g,1,24,2,37,'q'); box(g,3,25,14,36,'I'); box(g,3,25,14,28,'h'); box(g,3,28,5,36,'i'); box(g,12,28,14,36,'i'); box(g,5,28,12,33,'u'); box(g,5,33,12,36,'P')
    for y in (30,33): box(g,3,y,5,y+1,'b'); box(g,12,y,14,y+1,'b')
    box(g,5,29,9,34,'p'); box(g,5,29,9,30,'t'); box(g,1,37,16,39,'b'); g[37][2]=g[37][14]='O'; box(g,2,39,5,44,'h'); box(g,12,39,15,44,'h'); box(g,3,40,4,43,'B'); box(g,13,40,14,43,'B')
    # the ramp on the right
    box(g,70,20,82,45,'#'); box(g,71,21,81,44,'c')
    for y in range(21,44): 
        if (y-21)%4==3: box(g,73,y,79,y+1,'C')
    box(g,71,21,73,44,'e'); box(g,79,21,81,44,'C')
    for a in (71,79):
        for y in range(17,42,6): box(g,a,y,a+1,y+6,'R'); 
        box(g,a+1,16,a+2,41,'r')
    box(g,71,16,81,17,'r')
    return g
def apron():
    w,h=82,30; g=grid(w,h)
    for y in range(h):
        for x in range(w):
            edge=(x<2 and y>h-3) or (x>w-3 and y>h-3)
            if edge: continue
            g[y][x]='a' if random.random()<.8 else random.choice('As')
    for x in range(w):
        if x%26==25:
            for y in range(h): g[y][x]='A'
    for a in (18,34,50,66):                                                                        # lines between the bays
        for y in range(1,21): 
            if y%6!=5: g[y][a+1]='l'
    # flattened boxes, and a cart
    box(g,71,8,81,16,'#'); box(g,72,9,80,11,'t'); box(g,72,11,80,12,'P'); box(g,71,12,80,13,'p'); box(g,72,13,80,14,'P'); box(g,72,14,80,15,'p'); box(g,74,9,75,11,'P')
    box(g,1,17,15,22,'#'); box(g,2,18,14,20,'v'); box(g,2,20,14,21,'P'); box(g,2,22,4,24,'h'); box(g,11,22,13,24,'h'); box(g,2,12,3,18,'o'); box(g,5,12,6,18,'o'); box(g,2,12,6,13,'o'); box(g,7,14,13,18,'#'); box(g,8,15,12,17,'p'); box(g,8,15,12,16,'t')
    return g
base={}
for k,c in P.items(): base[k]=C+len(base); cols+=bytes((*c,255) if len(c)==3 else c)*N
base.update(NAT); add=bytearray(); y0=H; out=[]
for name,g,ox,oy in (('yard.house',house(),41,30),('yard.apron',apron(),41,0)):
    h=len(g)+2; part=bytearray(h*W*2)
    for y,row in enumerate(g):
        for x,c in enumerate(row):
            if c!='.': struct.pack_into('<H',part,((y+1)*W+x+1)*2,base[c])
    add+=part; out.append('%s %d %d %d %d %d %d'%(name,1,y0+1,len(g[0]),len(g),ox,oy)); y0+=h
r2=struct.pack('<4i',W,y0,C+len(P),N)+bytes(cols)+bytes(ix)+bytes(add); z=zlib.compress(r2,9); a,b=struct.unpack('<2i',raw[:8])
head=struct.pack('<2i',*(len(r2) if v==len(r) else len(z) if v==len(raw)-8 else v for v in (a,b)))
open(D+'art.z','wb').write(head+z); open(D+'art.txt','w').write('\n'.join(lines)+'\n'+'\n'.join(out)+'\n'); print(W,y0,C+len(P),N)
