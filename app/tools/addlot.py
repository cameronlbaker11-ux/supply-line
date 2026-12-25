# python3 app/tools/addlot.py : draws the parking lot (lot.ground, lot.house, lot.pumps) and its icon (icon.lot) and adds them to the art. Run again, it draws them anew
import os, struct, zlib, random
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/')
lines=[l for l in open(D+'art.txt').read().splitlines() if not l.startswith('lot.') and not l.startswith('icon.lot')]
raw=open(D+'art.z','rb').read(); r=zlib.decompress(raw[8:]); W,H,C,N=struct.unpack('<4i',r[:16]); cols=bytearray(r[16:16+C*N*4]); ix=bytearray(r[16+C*N*4:])
NAT={'n':13,'m':5,'k':9,'L':145} # colours that change with the nation
P={'#':(31,29,30),'a':(70,69,72),'A':(62,61,64),'s':(80,79,82),'l':(196,186,150),'y':(190,154,62),'c':(142,140,134),'C':(112,110,106),'e':(172,170,162),'w':(206,202,188),'v':(152,148,138),
   'r':(112,60,50),'R':(92,48,42),'q':(132,76,62),'g':(58,74,86),'G':(92,114,126),'d':(82,60,42),'h':(24,23,26),'t':(170,172,166),'T':(124,126,122),'u':(88,90,90),'o':(196,96,44),'x':(44,40,40),'S':(20,22,26,90),'z':(54,52,56)}
rnd=random.Random(9)
def grid(w,h): return [['.']*w for _ in range(h)]
def box(g,x0,y0,x1,y1,c):
    for y in range(max(0,y0),min(len(g),y1)):
        for x in range(max(0,x0),min(len(g[0]),x1)): g[y][x]=c
def ground():
    w,h=98,82; g=grid(w,h)
    for y in range(h):
        for x in range(w):
            d=min(x,y,w-1-x,h-1-y); corner=min(x,w-1-x)+min(y,h-1-y)
            if corner<3: continue
            g[y][x]='a' if rnd.random()<.8 else rnd.choice('As')
            if d<2 and not (17<=y<60): g[y][x]='e' if d==0 else 'c'          # the kerb, open at both ends of the lanes
    for y in (16,60):                                                         # edges of the two lanes
        for x in range(3,w-3):
            if x%8<5: g[y][x]='y'
    for x0,y in ((8,26),(8,50),(82,26),(82,50)):                              # arrows on the ground
        for k in range(6): g[y][x0+k]='l'
        for k in range(1,3): g[y-k][x0+5-k]=g[y+k][x0+5-k]='l'
    for k in range(6): box(g,2+k*19-(k==5),62,3+k*19-(k==5),79,'l')           # five places to park
    for x,y,n in ((30,24,7),(57,53,8),(46,71,5),(66,70,4)):                   # old oil
        for _ in range(n*3): a,b=x+rnd.randint(-n//2,n//2),y+rnd.randint(-1,1); g[b][a]='A'
    return g
def house():
    w,h=96,31; g=grid(w,h)
    # the office: a flat brick hut under a roof in the nation's colour
    box(g,3,2,37,30,'#'); box(g,4,3,36,14,'n'); box(g,4,3,36,4,'L'); box(g,4,12,36,14,'m')
    for x in range(10,36,7): box(g,x,4,x+1,14,'m')
    box(g,4,14,36,15,'k'); box(g,25,5,32,10,'#'); box(g,26,6,31,9,'v'); box(g,26,6,31,7,'w')
    for y in range(15,29):
        for x in range(4,36): g[y][x]='R' if y%3==2 else 'q' if (x+(y//3%2)*3)%6==0 else 'r'
    box(g,7,18,20,25,'#'); box(g,8,19,19,24,'g'); box(g,13,19,14,24,'#'); box(g,8,19,13,20,'G'); box(g,14,19,19,20,'G'); box(g,7,25,20,26,'e')
    box(g,24,18,31,29,'#'); box(g,25,19,30,29,'d'); box(g,26,20,29,23,'g'); box(g,29,25,30,26,'y'); box(g,4,28,24,29,'C')
    # the tank, lying on two cradles
    box(g,47,9,84,25,'#'); box(g,45,11,86,23,'#')
    for y in range(10,24):
        c='t' if y<12 else 'e' if y<14 else 't' if y<17 else 'T' if y<21 else 'u'
        box(g,47 if 11<=y<23 else 48,y,84 if 11<=y<23 else 83,y+1,c)
    for y in range(12,22): g[y][46]='T'; g[y][84]='u'
    box(g,60,10,71,24,'n'); box(g,60,10,71,12,'L'); box(g,60,19,71,24,'m')
    for x in (54,77): box(g,x,10,x+1,24,'u')
    box(g,50,25,56,29,'#'); box(g,51,25,55,28,'C'); box(g,75,25,81,29,'#'); box(g,76,25,80,28,'C')
    box(g,63,6,68,10,'#'); box(g,64,7,67,10,'T'); box(g,64,7,67,8,'e')
    for y in range(20,29): g[y][88]='#'; g[y][89]='T'; g[y][90]='#'
    box(g,85,19,91,20,'#'); box(g,87,16,92,19,'#'); box(g,88,17,91,18,'o')
    # barrels by the wall
    for x,c in ((38,'o'),(42,'g')): box(g,x,20,x+5,30,'#'); box(g,x+1,21,x+4,29,c); box(g,x+1,21,x+4,22,'T'); box(g,x+1,25,x+4,26,'x')
    return g
def pumps():
    w,h=70,24; g=grid(w,h)
    box(g,1,16,69,23,'#'); box(g,0,17,70,22,'#'); box(g,1,17,69,20,'e'); box(g,1,20,69,22,'C')
    for x in range(12,69,14): g[18][x]=g[19][x]='c'
    for x in (12,31,50):
        box(g,x,1,x+9,20,'#'); box(g,x+1,2,x+8,5,'n'); box(g,x+1,2,x+8,3,'L'); box(g,x+1,5,x+8,19,'w'); box(g,x+7,5,x+8,19,'v'); box(g,x+2,6,x+7,10,'#'); box(g,x+3,7,x+6,9,'G'); box(g,x+1,12,x+8,14,'m'); box(g,x+1,18,x+8,19,'v')
        for y in range(8,17): g[y][x+10]='h'
        g[7][x+9]=g[17][x+9]='h'; g[8][x+9]='o'
    for x in (3,65): box(g,x-1,9,x+3,19,'#'); box(g,x,10,x+2,18,'y'); box(g,x,12,x+2,14,'x')                 # posts at both ends
    return g
def icon():
    V={}
    def b(x0,y0,z0,x1,y1,z1,c):
        for x in range(x0,x1):
            for y in range(y0,y1):
                for z in range(z0,z1): V[(x,y,z)]=c(x,y,z) if callable(c) else c
    b(0,0,0,30,22,3,lambda x,y,z:'asz' if z<2 or not(y>11 and x%9==4) else 'lll'); b(4,3,3,14,9,18,lambda x,y,z:'Lnm' if z>14 else 'xxx' if 8<z<13 and y==8 and 5<x<12 else 'wwv'); b(15,5,6,17,7,15,'xxh')
    b(20,2,3,22,4,16,'uuu'); b(17,2,14,27,4,22,lambda x,y,z:'wlv' if y==3 and ((x in(20,21)) or (x in(22,23) and z in(20,17)) or (x==24 and z in(18,19))) and 15<z<21 else 'Lnm')
    pts={}
    for (x,y,z) in sorted(V,key=lambda p:(p[2],p[1],p[0])):
        c=V[(x,y,z)]; top=(x,y,z+1) not in V; front=(x,y+1,z) not in V; side=(x+1,y,z) not in V
        if not(top or front or side): continue
        X=.93*x-.3*y; Y=.26*x+.6*y-.82*z; k=c[1] if front and not top else c[0] if top else c[2]
        for dx in (0,.5):
            for dy in (0,.5): 
                q=(round(X+dx),round(Y+dy)); d=y*2+z+x*.2
                if q not in pts or pts[q][0]<=d: pts[q]=(d,k)
    x0=min(p[0] for p in pts)-1; y0=min(p[1] for p in pts)-1; w=max(p[0] for p in pts)-x0+2; h=max(p[1] for p in pts)-y0+2; g=grid(w,h)
    for (x,y),(d,k) in pts.items(): g[y-y0][x-x0]=k
    o=[r2[:] for r2 in g]
    for y in range(h):
        for x in range(w):
            if g[y][x]=='.' and any(0<=y+j<h and 0<=x+i<w and g[y+j][x+i]!='.' for i,j in ((1,0),(-1,0),(0,1),(0,-1))): o[y][x]='#'
    return o
if __name__=='__main__':
    base={}
    for k,c in P.items(): base[k]=C+len(base); cols+=bytes((*c,255) if len(c)==3 else c)*N
    base.update(NAT); add=bytearray(); y0=H; out=[]; I=icon()
    for name,g,ox,oy in (('lot.ground',ground(),49,41),('lot.house',house(),48,30),('lot.pumps',pumps(),35,20),('icon.lot',I,len(I[0])//2,len(I)//2)):
        h=len(g)+2; part=bytearray(h*W*2)
        for y,row in enumerate(g):
            for x,c in enumerate(row):
                if c!='.': struct.pack_into('<H',part,((y+1)*W+x+1)*2,base[c])
        add+=part; out.append('%s %d %d %d %d %d %d'%(name,1,y0+1,len(g[0]),len(g),ox,oy)); y0+=h
    r2=struct.pack('<4i',W,y0,C+len(P),N)+bytes(cols)+bytes(ix)+bytes(add); z=zlib.compress(r2,9); a,b=struct.unpack('<2i',raw[:8])
    head=struct.pack('<2i',*(len(r2) if v==len(r) else len(z) if v==len(raw)-8 else v for v in (a,b)))
    open(D+'art.z','wb').write(head+z); open(D+'art.txt','w').write('\n'.join(lines)+'\n'+'\n'.join(out)+'\n'); print(W,y0,C+len(P),N)
