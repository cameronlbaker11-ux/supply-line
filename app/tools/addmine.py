# python3 app/tools/addmine.py : the small mine (dig.0-2: ore, nitre, rare earth) and the small oil well (bore, boreOld), put together from the pixels of the big ones at the same pixel size. Run again, it draws them anew
import os, struct, zlib, math, random
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/')
lines=[l for l in open(D+'art.txt').read().splitlines() if l.split()[0].split('.')[0] not in ('dig','bore','boreOld')]
T={l.split()[0]:list(map(int,l.split()[1:])) for l in lines if len(l.split())>=7}
raw=open(D+'art.z','rb').read(); r=zlib.decompress(raw[8:]); W,H,C,N=struct.unpack('<4i',r[:16]); cols=bytearray(r[16:16+C*N*4]); ix=bytearray(r[16+C*N*4:])
def pic(n): x,y,w,h=T[n][:4]; return [[struct.unpack_from('<H',ix,((y+b)*W+x+a)*2)[0] for a in range(w)] for b in range(h)]
def rgb(i): return tuple(cols[(i*N+4)*4:(i*N+4)*4+4])
def near(c,among): return min(among,key=lambda i:sum((a-b)**2 for a,b in zip(rgb(i),c)))
def hx(s): return tuple(int(s[k:k+2],16) for k in (1,3,5))
def cut(p,x0,y0,x1,y1,skip): return [[0 if p[y][x] in skip or rgb(p[y][x])[3]<255 else p[y][x] for x in range(x0,x1)] for y in range(y0,min(y1,len(p)))]
def lay(g,s,x0,y0):
    for y,row in enumerate(s):
        for x,c in enumerate(row):
            if c and 0<=y+y0<len(g) and 0<=x+x0<len(g[0]): g[y+y0][x+x0]=c
def tidy(s): # drops specks that hang loose
    h,w=len(s),len(s[0]); seen=set(); best=[]
    for y in range(h):
        for x in range(w):
            if s[y][x] and (x,y) not in seen:
                st=[(x,y)]; seen.add((x,y)); me=[]
                while st:
                    a,b=st.pop(); me.append((a,b))
                    for i in (-1,0,1):
                        for j in (-1,0,1):
                            q=(a+i,b+j)
                            if 0<=q[0]<w and 0<=q[1]<h and s[q[1]][q[0]] and q not in seen: seen.add(q); st.append(q)
                if len(me)>len(best): best=me
    keep=set(best); return [[s[y][x] if (x,y) in keep else 0 for x in range(w)] for y in range(h)]
def disc(p,cx,cy,rx,ry): return [[p[y][x] if ((x-cx)/rx)**2+((y-cy)/ry)**2<=1 else 0 for x in range(int(cx-rx),int(cx+rx)+1)] for y in range(int(cy-ry),min(len(p),int(cy+ry)+1))]
def mine(k): # a yard with a clean edge, a stepped pit cut in stone, and ore in a few big lumps; the shed, the tower and the cart are the ones of the big mine
    p=pic('pit.%d'%k); plain=[i for i in range(1,C) if rgb(i)[3]==255 and all(bytes(cols[(i*N+t)*4:(i*N+t)*4+4])==bytes(cols[(i*N+4)*4:(i*N+4)*4+4]) for t in range(N))]
    q=lambda s: near(hx(s),plain); ink=q('#1a1c1f'); yard,yardL,yardD=q('#7d6a49'),q('#917d58'),q('#5f5038'); lip,lipD=q('#a29c8c'),q('#7c766a'); wall=[q('#5d574e'),q('#4a453e'),q('#38342f')]; step=[q('#8a7450'),q('#6d5b40')]; floor=q('#4c4131'); ore=[q(c) for c in ORE[k]]
    used={c for row in p for c in row if c and rgb(c)[3]==255}; skip={near(hx(c),used) for c in DIRT}|{near(hx('#33291d'),used)}
    w,h=88,90; YT=40; g=[[0]*w for _ in range(h)]
    def put(x,y,c):
        if 0<=x<w and 0<=y<h: g[y][x]=c
    def inside(x,y,a,b,c,d,r): # a box with cut corners
        if not (a<=x<c and b<=y<d): return False
        e=min(x-a,c-1-x); f=min(y-b,d-1-y); return e+f>=r
    for y in range(h):
        for x in range(w):
            if inside(x,y,1,YT,87,89,7): put(x,y,q('#3a3226') if not all(inside(x+a,y+b,1,YT,87,89,7) for a,b in ((1,0),(-1,0),(0,1),(0,-1))) else yardD if not inside(x,y+3,1,YT,87,89,7) else yardL if not inside(x,y-2,1,YT,87,89,7) else yard)
    # the pit: a stone lip, then two steps down, each with an upright face at the back
    P=[(21,52,75,84,9),(28,57,68,80,8),(35,62,61,77,6)]
    for n,(a,b,c,d,r) in enumerate(P):
        for y in range(b,d):
            for x in range(a,c):
                if not inside(x,y,a,b,c,d,r): continue
                edge=not all(inside(x+e,y+f,a,b,c,d,r) for e,f in ((1,0),(-1,0),(0,1),(0,-1)))
                if n==0 and edge: put(x,y,lip if y<(b+d)/2 else lipD); continue
                back=not inside(x,y-5,a,b,c,d,r)
                put(x,y,wall[n] if back else floor if n==2 else step[n])
                if back and not inside(x,y-(2 if n==0 else 1),a,b,c,d,r): put(x,y,ink)
                elif back and (x+n*4)%9==0: put(x,y,wall[min(2,n+1)])
    for a,b,c in ((40,69,5),(48,72,6),(44,60,4),(33,64,3),(60,62,4),(31,56,4),(56,55,5)): # the seam shows in the floor and the faces
        for x in range(a,a+c): put(x,b,ore[1]); put(x,b+1,ore[0]); 
        for x in range(a+1,a+c): put(x,b+2,ore[2])
    def lump(cx,cy,r): # one big stone of ore
        for y in range(-r,r+1):
            for x in range(-r-1,r+2):
                d=abs(x)*.9+abs(y)
                if d<=r*1.35 and abs(y)<=r-0 and abs(x)<=r+1: 
                    rim=not all(abs(x+e)*.9+abs(y+f)<=r*1.35 and abs(y+f)<=r and abs(x+e)<=r+1 for e,f in ((1,0),(-1,0),(0,1),(0,-1)))
                    put(cx+x,cy+y,ink if rim else ore[1] if y<0 and x<r//2 else ore[2] if y>=r-2 or x>r-2 else ore[0])
    def dark(x0,y0,x1,y1):
        for y in range(y0,y1):
            for x in range(x0,x1):
                if 0<=y<h and 0<=x<w and g[y][x]==yard: g[y][x]=yardD
    dark(3,46,46,50); dark(44,46,74,50)
    # the winding house and the tower over the shaft: outlined, brick on a stone foot, the roof in the nation's colour, like the factory and the houses
    nat={'n':13,'m':5,'k':9,'L':145}; br,brL,brD=q('#7d4536'),q('#945645'),q('#5e3329'); st,stL,stD=q('#8c867a'),q('#aaa496'),q('#66625a'); gl,glL=q('#2c3e4a'),q('#5d7f8c'); wd,wdL,wdD=q('#8a6238'),q('#a87c4a'),q('#5c3f24'); sl,slL,slD=q('#5c666e'),q('#8b959b'),q('#3b434a')
    def box(x0,y0,x1,y1,c):
        for y in range(y0,y1):
            for x in range(x0,x1): put(x,y,c)
    def framed(x0,y0,x1,y1,c): box(x0,y0,x1,y1,ink); box(x0+1,y0+1,x1-1,y1-1,c)
    dark(5,47,48,51); dark(48,47,82,51)
    framed(31,3,39,24,br); box(32,4,34,23,brL); box(37,4,38,23,brD); framed(30,2,40,7,st); box(31,3,39,4,stL)            # the chimney
    framed(5,29,43,49,br); box(6,30,8,48,brL); box(6,44,42,48,st); box(6,44,42,45,stL); box(6,47,42,48,stD); box(6,30,42,32,brD)     # walls
    for x in (9,31): framed(x,33,x+9,42,gl); box(x+1,34,x+4,37,glL); box(x+4,34,x+5,41,ink); box(x-1,42,x+10,43,stL)
    framed(20,33,29,48,wdD); box(21,34,28,35,stL); box(24,35,25,47,ink); box(21,35,22,47,wd)
    framed(3,13,45,31,nat['n']); box(4,14,44,15,nat['L']); box(4,27,44,30,nat['k'])                                         # roof
    for x in range(8,44,6): box(x,16,x+1,29,nat['m'])
    box(4,29,44,30,stL); box(31,13,39,17,br); box(31,13,32,17,ink); box(38,13,39,17,ink); box(32,13,34,16,brL); box(31,17,39,18,nat['m'])
    def beam(xa,ya,xb,yb): # a square timber, three wide between two dark lines
        n=max(abs(xb-xa),abs(yb-ya))
        L=[(round(xa+(xb-xa)*i/n),round(ya+(yb-ya)*i/n)) for i in range(n+1)]
        for x,y in L: box(x-2,y,x+3,y+1,ink)
        for x,y in L: put(x-1,y,wdL); put(x,y,wd); put(x+1,y,wdD)
    framed(53,34,77,49,br); box(54,35,56,48,brL); box(54,45,76,48,st); box(54,45,76,46,stL); framed(60,37,70,48,ink); box(61,38,69,39,stD); framed(51,29,79,37,nat['n']); box(52,30,78,31,nat['L']); box(52,34,78,36,nat['k'])   # the house over the shaft
    beam(59,12,53,48); beam(71,12,77,48); box(65,10,66,30,slL)
    for y in (18,27): box(56,y-1,75,y+3,ink); box(57,y,74,y+1,wdL); box(57,y+1,74,y+2,wd)
    box(55,10,76,15,ink); box(56,11,75,12,wdL); box(56,12,75,14,wd)                                                       # the head, and the wheel on it
    for y in range(-8,9):
        for x in range(-8,9):
            d=math.hypot(x,y)
            if d<8.4: put(65+x,6+y+2,ink if d>7.3 or 4.2<d<5.2 else sl if d>=5.2 and y>0 else slL if d>=5.2 else stL if x==0 or y==0 else 0 if d>1.6 else ink)
    for y in range(-4,5):
        for x in range(-4,5):
            if 1.6<math.hypot(x,y)<=4.2 and x and y: put(65+x,8+y,slD)
    for x,y,r in ((76,66,5),(82,71,4),(72,74,6),(81,79,5),(64,81,4)): lump(x,y,r)
    dark(3,71,20,74); lay(g,disc(p,30.5,62.5,9,7.6),4,60)
    for y in (77,81): 
        for x in range(4,24): put(x,y,wall[1])
    for x in range(5,24,4):
        for y in range(76,83): put(x,y,yardD if y not in (77,81) else wall[1])
    return g,43,54
def well(old): # the derrick: four stout legs with a few braces, a cabin at its foot and a crown in the nation's colour, on a yard with a clean edge. Left behind, it has rusted. The pump is drawn over its right side
    plain=[i for i in range(1,C) if rgb(i)[3]==255 and all(bytes(cols[(i*N+t)*4:(i*N+t)*4+4])==bytes(cols[(i*N+4)*4:(i*N+4)*4+4]) for t in range(N))]
    q=lambda s: near(hx(s),plain); ink=q('#1a1c1f'); yard,yardL,yardD,rim=q('#7d6a49'),q('#917d58'),q('#5f5038'),q('#3a3226'); oil,oilL=q('#17181c'),q('#343a48')
    sl,slL,slD=(q('#7a5238'),q('#96684a'),q('#573826')) if old else (q('#6c767d'),q('#9aa3a7'),q('#454e55'))
    nn,nL,nk=(q('#8a5636'),q('#a66f48'),q('#5e3a26')) if old else (13,145,9); wl,wlL,wlD=(q('#6b5a48'),q('#7f6c57'),q('#4c4033')) if old else (q('#8c867a'),q('#aaa496'),q('#66625a')); gl=q('#23292e') if old else q('#5d7f8c')
    w,h=62,100; g=[[0]*w for _ in range(h)]
    def put(x,y,c):
        if 0<=x<w and 0<=y<h: g[y][x]=c
    def box(x0,y0,x1,y1,c):
        for y in range(y0,y1):
            for x in range(x0,x1): put(x,y,c)
    def framed(x0,y0,x1,y1,c): box(x0,y0,x1,y1,ink); box(x0+1,y0+1,x1-1,y1-1,c)
    def inside(x,y): e=min(x-1,60-x); f=min(y-60,97-y); return e>=0 and f>=0 and e+f>=6
    for y in range(h):
        for x in range(w):
            if inside(x,y): put(x,y,rim if not all(inside(x+a,y+b) for a,b in ((1,0),(-1,0),(0,1),(0,-1))) else yardD if not inside(x,y+3) else yardL if not inside(x,y-2) else yard)
    for y in range(86,96): # a spill, kept to the yard
        for x in range(4,26):
            d=math.hypot((x-14)/10.5,(y-91)/4.4); 
            if d<1: put(x,y,oilL if 90>y>87 and 9<x<15 else oil)
    box(3,82,36,85,yardD)
    def line(xa,ya,xb,yb,wide,cs):
        n=max(abs(xb-xa),abs(yb-ya)); L=[(round(xa+(xb-xa)*i/n),round(ya+(yb-ya)*i/n)) for i in range(n+1)]
        if len(cs)>1 and wide:
            for x,y in L: box(x-2,y,x+3,y+1,ink)
            for x,y in L: put(x-1,y,cs[0]); put(x,y,cs[1]); put(x+1,y,cs[2])
        else:
            for x,y in L: put(x,y,cs[0]); put(x+1,y,cs[0])
    at=lambda y,s: round(18.5+s*(4.5+(y-18)*(9.5/64)))          # where a leg is at that height
    rows=[18,38,60,82]
    for a,b in zip(rows,rows[1:]):                                  # one cross of braces in each stage
        if a<60: line(at(a,-1),a,at(b,1),b,0,[slD]); line(at(a,1),a,at(b,-1),b,0,[slD])
    box(18,18,20,64,ink); box(18,18,19,64,slL)
    line(at(18,-1),18,at(83,-1),83,1,[slL,sl,slD]); line(at(18,1),18,at(83,1),83,1,[slL,sl,slD])
    for y in (38,60): framed(at(y,-1)-3,y-2,at(y,1)+4,y+3,sl); box(at(y,-1)-2,y-1,at(y,1)+3,y,slL)
    framed(9,66,29,85,wl); box(10,67,12,84,wlL); box(10,81,28,84,wlD); framed(16,71,23,84,ink); box(17,72,22,73,wlD); framed(11,71,15,77,gl); framed(24,71,28,77,gl)   # the cabin
    framed(7,60,31,69,nn); box(8,61,30,62,nL); box(8,66,30,68,nk)
    framed(10,8,28,19,nn); box(11,9,27,10,nL); box(11,15,27,18,nk); framed(13,3,25,9,sl); box(14,4,24,5,slL)                          # the crown
    if not old: box(18,0,20,4,ink)
    return g,19,72
DIRT=['#4d3f29', '#5c4b31', '#6b583a', '#7a6644', '#89744f', '#97825b']
ORE=[['#a4613c','#c07b4c','#7a4429'],['#d9d3bd','#f0ecdc','#aaa38a'],['#4f8f8a','#7cc7ba','#35645f']]
add=bytearray(); y0=H; out=[]
for name,(g,ox,oy) in [('dig.%d'%k,mine(k)) for k in range(3)]+[('bore',well(False)),('boreOld',well(True))]:
    h=len(g)+2; part=bytearray(h*W*2)
    for y,row in enumerate(g):
        for x,c in enumerate(row):
            if c: struct.pack_into('<H',part,((y+1)*W+x+1)*2,c)
    add+=part; out.append('%s %d %d %d %d %d %d'%(name,1,y0+1,len(g[0]),len(g),ox,oy)); y0+=h
r2=struct.pack('<4i',W,y0,C,N)+bytes(cols)+bytes(ix)+bytes(add); z=zlib.compress(r2,9); a,b=struct.unpack('<2i',raw[:8])
head=struct.pack('<2i',*(len(r2) if v==len(r) else len(z) if v==len(raw)-8 else v for v in (a,b)))
open(D+'art.z','wb').write(head+z); open(D+'art.txt','w').write('\n'.join(lines)+'\n'+'\n'.join(out)+'\n'); print(W,y0,C,N)
