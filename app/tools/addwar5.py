# python3 app/tools/addwar5.py : draws the field hospital, the radio station, their icons and add them to the art. Run again, it draws them anew
import os, struct, zlib, random
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/'); MINE=('aid.','mast.','icon.aid','icon.mast')
lines=[l for l in open(D+'art.txt').read().splitlines() if not l.startswith(MINE)]
raw=open(D+'art.z','rb').read(); r=zlib.decompress(raw[8:]); W,H,C,N=struct.unpack('<4i',r[:16]); cols=bytearray(r[16:16+C*N*4]); ix=bytearray(r[16+C*N*4:])
NAT={'n':13,'m':5,'k':9,'L':145}
P={'#':(31,29,30),'c':(142,140,134),'C':(112,110,106),'e':(172,170,162),'w':(214,210,196),'v':(176,172,158),'V':(146,142,128),'r':(112,60,50),'R':(92,48,42),'q':(132,76,62),'g':(58,74,86),'G':(92,114,126),'d':(82,60,42),'D':(112,84,56),'x':(178,44,40),'X':(136,34,34),
   's':(128,116,92),'S':(116,104,82),'z':(140,128,102),'t':(170,172,166),'u':(88,90,90),'U':(62,64,66),'o':(236,84,60),'T':(124,126,122),'h':(24,23,26),'!':(20,24,16,90)}
rnd=random.Random(5)
def grid(w,h): return [['.']*w for _ in range(h)]
def box(g,x0,y0,x1,y1,c):
    for y in range(max(0,y0),min(len(g),y1)):
        for x in range(max(0,x0),min(len(g[0]),x1)): g[y][x]=c
def yard(w,h):
    g=grid(w,h)
    for y in range(h):
        for x in range(w):
            d=min(x,y,w-1-x,h-1-y)
            if min(x,w-1-x)+min(y,h-1-y)<3 or (d==0 and rnd.random()<.45): continue
            g[y][x]=rnd.choice('sssssSSz')
    return g
def cross(g,x,y,s):                                    # a white square with a red cross, s wide
    box(g,x-1,y-1,x+s+1,y+s+1,'#'); box(g,x,y,x+s,y+s,'w'); a=s//3; box(g,x+a,y+1,x+s-a,y+s-1,'x'); box(g,x+1,y+a,x+s-1,y+s-a,'x')
def tent(g,x0,y0,w,h):                                 # a long canvas tent, its ridge across, open at the front
    m=y0+h//2
    for y in range(y0,y0+h):
        k=0 if y>y0+1 else 2-(y-y0)
        for x in range(x0+k,x0+w-k):
            e=x in(x0+k,x0+w-1-k) or y in(y0,y0+h-1)
            c='#' if e else 'w' if y<m-1 else 'v' if y<m+3 else 'V' if y>y0+h-5 else 'v'
            if not e and (x-x0)%12==11: c='V' if c!='V' else 'C'
            g[y][x]=c
    box(g,x0+1,m-1,x0+w-1,m,'V')
OLD={l.split()[0]:list(map(int,l.split()[1:])) for l in lines}
def take(g,name,x0,y0,x1,y1,X,Y):                      # a piece of a building that is there already, pixel for pixel
    p=OLD[name]; m=memoryview(ix).cast('H')
    for y in range(y0,y1):
        for x in range(x0,x1):
            v=m[(p[1]+y)*W+p[0]+x]
            if v and cols[(C0(v))*4+3]==255 and 0<=Y+y-y0<len(g) and 0<=X+x-x0<len(g[0]): g[Y+y-y0][X+x-x0]=v
def C0(v): return v*N
def roof(g,x0,y0,x1,y1):                               # boards in the nation's colour, laid in rows, with a few loose ones
    box(g,x0,y0,x1,y1,'#')
    for y in range(y0+1,y1-1):
        for x in range(x0+1,x1-1):
            k=(y-y0-1)%6; g[y][x]='m' if k==5 or (x-x0)%9==8 else 'n'
            if k==4 and rnd.random()<.3 or y>=y1-3: g[y][x]='m'
    for x in range(x0+1,x1-1): g[y0+1][x]='m'
def wall(g,x0,y0,x1,y1):
    box(g,x0,y0,x1,y1,'#')
    for y in range(y0,y1-1):
        for x in range(x0+1,x1-1): g[y][x]='k' if y==y0 else 'R' if (y-y0)%4==3 else 'q' if (x+((y-y0)//4)*4)%9==0 else 'r'
def pane(g,x,y): box(g,x,y,x+7,y+8,'#'); box(g,x+1,y+1,x+6,y+6,'g'); box(g,x+1,y+1,x+6,y+3,'G'); box(g,x,y+6,x+7,y+8,'c'); box(g,x,y+7,x+7,y+8,'C')
def aid():
    w,h=100,66; g=grid(w,h); s=C+list(P).index('!')
    for y in range(18,34):                             # the shadow it throws to the right
        for x in range(75,75+22-(y<21)*3-(y>31)*3): g[y][x]='!'
    for x in (14,62): box(g,x,3,x+7,12,'#'); box(g,x+1,4,x+6,11,'U'); box(g,x+1,4,x+6,6,'u')
    roof(g,2,8,78,30); wall(g,4,30,76,42)
    for x in (9,20,54,65): pane(g,x,32)
    # the porch, of stone, with its own gable and the cross
    for y in range(14):                                # a gable roof
        a=2+y; box(g,40-a-1,2+y,40+a+1,3+y,'#'); box(g,40-a,2+y,40+a,3+y,'m' if y%4==3 else 'n')
    box(g,28,16,52,44,'#'); box(g,29,16,51,43,'c')
    for y in range(17,43):
        for x in range(29,51): g[y][x]='C' if y%5==4 or (x+(y//5%2)*4)%8==0 else 'c'
    box(g,24,14,56,17,'#'); box(g,25,15,55,16,'m'); box(g,29,17,51,18,'C')
    box(g,35,18,46,29,'#'); box(g,36,19,45,28,'v'); box(g,39,20,42,27,'X'); box(g,37,22,44,25,'X')
    box(g,33,31,47,44,'#'); box(g,34,32,46,43,'d'); box(g,40,32,41,43,'#'); box(g,35,33,39,37,'g'); box(g,42,33,46,37,'g'); box(g,30,43,50,46,'#'); box(g,31,43,49,45,'e'); box(g,31,44,49,45,'C')
    # two field tents like those at the barracks, sandbags, and a stretcher
    take(g,'barracks',34,41,62,57,1,49); take(g,'barracks',34,41,48,57,29,50); take(g,'barracks',20,47,34,58,63,52)
    box(g,49,53,62,59,'#'); box(g,50,54,61,58,'D'); box(g,51,55,60,57,'v'); box(g,51,55,53,57,'e'); box(g,48,54,49,55,'d'); box(g,48,57,49,58,'d'); box(g,62,54,63,55,'d'); box(g,62,57,63,58,'d')
    return g
def mast():                                            # a squat steel mast on its own footing, beside a low brick hut with the radio room
    w,h=78,88; g=grid(w,h); M=grid(w,h); cx=54
    for y in range(62,74):                             # shadows to the right
        for x in range(63,76-(y<64)*2-(y>71)*3): g[y][x]='!'
    def leg(y): return 2+(y-10)*7//62
    for y in range(8,74):                              # four legs, the back pair darker, with cross braces between
        a=leg(y)
        for x in (cx-a,cx-a+1): M[y][x]='T' if x==cx-a else 'u'
        for x in (cx+a-1,cx+a): M[y][x]='u'
    for y0,y1 in ((22,36),(36,53),(53,73)):
        a,b_=leg(y0),leg(y1); n=y1-y0
        for k in range(n+1):
            f=k/n; l=round(cx-a+(b_+a)*f); r_=round(cx+a-(b_+a)*f)
            for x in (l,r_): M[y0+k][x]='u'
        box(M,cx-a,y0,cx+a+1,y0+2,'T')
    for x0,y,x1 in ((cx-9,12,cx+10),(cx-6,19,cx+7)): box(M,x0,y,x1,y+2,'T'); box(M,x0,y+1,x1,y+2,'u'); [box(M,x,y-2,x+2,y+3,'u') for x in (x0,x1-2)]
    box(M,cx,1,cx+1,9,'T')
    for y in range(h):
        for x in range(w):
            if M[y][x]!='.': continue
            if any(0<=y+b<h and 0<=x+a<w and M[y+b][x+a]!='.' for a,b in ((1,0),(-1,0),(0,1),(0,-1))): g[y][x]='#'
    for y in range(h):
        for x in range(w):
            if M[y][x]!='.': g[y][x]=M[y][x]
    box(g,cx-13,71,cx+14,79,'#'); box(g,cx-12,72,cx+13,78,'c'); box(g,cx-12,72,cx+13,74,'e'); box(g,cx-12,77,cx+13,78,'C')
    # the hut
    box(g,31,44,37,55,'#'); box(g,32,45,36,54,'U'); box(g,32,45,36,47,'u')
    roof(g,1,50,41,65); wall(g,3,65,39,79); box(g,4,75,38,78,'c'); box(g,4,77,38,78,'C')
    for x in range(8,38,8): box(g,x,75,x+1,78,'C')
    pane(g,7,66); pane(g,28,66)
    box(g,15,58,27,61,'#'); box(g,16,59,26,60,'m'); box(g,16,61,26,79,'#'); box(g,17,61,25,79,'c'); box(g,18,65,24,79,'#'); box(g,19,66,23,78,'d'); box(g,19,67,23,70,'g')
    for a,b_ in ((0,46),(1,44),(2,43),(3,43),(4,44),(5,46)): box(g,8+a*2,b_,10+a*2,50,'t' if a<3 else 'u')     # a dish on the roof, turned to the sky
    for a,b_ in ((0,46),(1,44),(2,43),(3,43),(4,44),(5,46)): box(g,8+a*2,b_-1,10+a*2,b_,'#')
    box(g,7,46,8,50,'#'); box(g,20,46,21,50,'#'); box(g,8,49,20,50,'#'); box(g,13,46,15,48,'#'); box(g,12,50,16,53,'#')
    # by the door: a cable drum, a box and sandbags
    box(g,28,80,37,87,'#'); box(g,29,81,36,86,'D'); box(g,29,83,36,84,'d'); box(g,32,81,33,86,'d'); take(g,'barracks',20,47,34,58,1,78)
    return g
def solid(V):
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
    o=[a[:] for a in g]
    for y in range(h):
        for x in range(w):
            if g[y][x]=='.' and any(0<=y+j<h and 0<=x+i<w and g[y+j][x+i]!='.' for i,j in ((1,0),(-1,0),(0,1),(0,-1))): o[y][x]='#'
    return o
def b(V,x0,y0,z0,x1,y1,z1,c):
    for x in range(x0,x1):
        for y in range(y0,y1):
            for z in range(z0,z1): V[(x,y,z)]=c(x,y,z) if callable(c) else c
def iconAid():
    V={}; b(V,0,0,0,30,20,2,'zsS')
    for x in range(4,28):                              # a tent with a cross on the slope that faces us
        for y in range(3,18):
            t=int(16-abs(y-10)*1.7)
            for z in range(2,2+max(1,t)):
                k='zsS'
                if y>=10 and 9<=x<23 and 3<=z<15: k='vvV'
                if y>=10 and ((14<=x<18 and 4<=z<14) or (11<=x<21 and 7<=z<11)): k='XXX'
                V[(x,y,z)]=k
    return solid(V)
def iconMast():                                        # the hut, and the mast beside it
    V={}; b(V,0,2,0,26,17,2,'zsS'); b(V,1,6,2,14,15,8,lambda x,y,z:'Lnm' if z>6 else 'hhh' if y==14 and 6<x<10 else 'qrR'); b(V,17,6,2,25,14,4,'ecC')
    for z in range(4,23):
        a=max(1,3-(z-4)//6)
        for x in (21-a,21+a): V[(x,9,z)]='ttT'; V[(x,10,z)]='ttT'
        if z%5==3: b(V,21-a,9,z,22+a,11,z+1,'eeT')
    b(V,17,9,20,26,11,21,'eeT'); b(V,21,9,23,22,11,25,'ooo'); return solid(V)
if __name__=='__main__':
    base={}
    for k,c in P.items(): base[k]=C+len(base); cols+=bytes((*c,255) if len(c)==3 else c)*N
    base.update(NAT); add=bytearray(); y0=H; out=[]; I,J=iconAid(),iconMast()
    for name,g,ox,oy in (('aid.house',aid(),40,36),('mast.tower',mast(),35,68),('icon.aid',I,len(I[0])//2,len(I)//2),('icon.mast',J,len(J[0])//2,len(J)//2)):
        h=len(g)+2; part=bytearray(h*W*2)
        for y,row in enumerate(g):
            for x,c in enumerate(row):
                if c!='.': struct.pack_into('<H',part,((y+1)*W+x+1)*2,c if isinstance(c,int) else base[c])
        add+=part; out.append('%s %d %d %d %d %d %d'%(name,1,y0+1,len(g[0]),len(g),ox,oy)); y0+=h
    r2=struct.pack('<4i',W,y0,C+len(P),N)+bytes(cols)+bytes(ix)+bytes(add); z=zlib.compress(r2,9); a,c=struct.unpack('<2i',raw[:8])
    head=struct.pack('<2i',*(len(r2) if v==len(r) else len(z) if v==len(raw)-8 else v for v in (a,c)))
    open(D+'art.z','wb').write(head+z); open(D+'art.txt','w').write('\n'.join(lines)+'\n'+'\n'.join(out)+'\n'); print(W,y0,C+len(P),N)
