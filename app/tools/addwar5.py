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
    take(g,'barracks',34,40,62,57,1,48); take(g,'barracks',34,40,48,57,29,49); take(g,'barracks',20,47,34,58,63,52)
    box(g,49,53,62,59,'#'); box(g,50,54,61,58,'D'); box(g,51,55,60,57,'v'); box(g,51,55,53,57,'e'); box(g,48,54,49,55,'d'); box(g,48,57,49,58,'d'); box(g,62,54,63,55,'d'); box(g,62,57,63,58,'d')
    return g
def mast():
    w,h=46,104; g=grid(w,h); X=23
    def ln(x0,y0,x1,y1,c):
        n=max(abs(x1-x0),abs(y1-y0))
        for i in range(n+1):
            x,y=round(x0+(x1-x0)*i/n),round(y0+(y1-y0)*i/n)
            if g[y][x]=='.': g[y][x]=c
    for y in range(6,82):                              # the lattice, wider towards its foot
        a=2+(y-6)//18; g[y][X-a-1]=g[y][X+a+1]='#'; g[y][X-a]=g[y][X+a]='t' if y%9 else 'x'
        p=(y-6)%8; q=round(-a+1+(2*a-2)*p/7)
        if 0<=p<8: g[y][X+q]='T'; g[y][X-q]='U'
        if p==0:
            for x in range(X-a+1,X+a): g[y][x]='T'
    box(g,X-1,0,X+2,6,'#'); g[1][X]=g[2][X]='o'; box(g,X,3,X+1,6,'t')
    for y,s in ((14,7),(24,9)): box(g,X-s,y-1,X+s+1,y+2,'#'); box(g,X-s+1,y,X+s,y+1,'e')
    ln(X-4,36,2,96,'U'); ln(X+4,36,43,96,'U')
    # the hut
    box(g,6,70,40,101,'#'); roof(g,4,68,42,84); box(g,7,84,39,85,'k')
    for y in range(85,100):
        for x in range(7,39): g[y][x]='C' if y%5==4 or (x+(y//5%2)*4)%8==0 else 'c'
    box(g,9,86,20,94,'#'); box(g,10,87,19,93,'g'); box(g,10,87,19,89,'G'); box(g,14,87,15,93,'#'); box(g,9,94,20,95,'e'); box(g,27,86,35,100,'#'); box(g,28,87,34,100,'d'); box(g,29,88,33,92,'g')
    box(g,33,61,40,69,'#'); box(g,34,62,39,68,'c'); box(g,35,63,38,67,'C'); g[65][36]='#'     # a dish on the roof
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
def iconMast():
    V={}; b(V,0,0,0,24,18,2,'zsS'); b(V,3,8,2,21,16,10,lambda x,y,z:'Lnm' if z>8 else 'hhh' if y==15 and 12<x<17 else 'gGg' if y==15 and 5<x<10 and 4<z<8 else 'ecC')
    for z in range(2,32):
        a=max(1,4-z//8)
        for x,y in ((11-a,4),(11+a,4)): V[(x,y,z)]='ttT'
        if z%5==0: b(V,11-a,4,z,12+a,5,z+1,'eeT')
    b(V,6,4,24,17,5,26,'eeT'); b(V,10,4,32,13,5,35,'ooo'); return solid(V)
if __name__=='__main__':
    base={}
    for k,c in P.items(): base[k]=C+len(base); cols+=bytes((*c,255) if len(c)==3 else c)*N
    base.update(NAT); add=bytearray(); y0=H; out=[]; I,J=iconAid(),iconMast()
    for name,g,ox,oy in (('aid.house',aid(),40,36),('mast.tower',mast(),23,84),('icon.aid',I,len(I[0])//2,len(I)//2),('icon.mast',J,len(J[0])//2,len(J)//2)):
        h=len(g)+2; part=bytearray(h*W*2)
        for y,row in enumerate(g):
            for x,c in enumerate(row):
                if c!='.': struct.pack_into('<H',part,((y+1)*W+x+1)*2,c if isinstance(c,int) else base[c])
        add+=part; out.append('%s %d %d %d %d %d %d'%(name,1,y0+1,len(g[0]),len(g),ox,oy)); y0+=h
    r2=struct.pack('<4i',W,y0,C+len(P),N)+bytes(cols)+bytes(ix)+bytes(add); z=zlib.compress(r2,9); a,c=struct.unpack('<2i',raw[:8])
    head=struct.pack('<2i',*(len(r2) if v==len(r) else len(z) if v==len(raw)-8 else v for v in (a,c)))
    open(D+'art.z','wb').write(head+z); open(D+'art.txt','w').write('\n'.join(lines)+'\n'+'\n'.join(out)+'\n'); print(W,y0,C+len(P),N)
