# python3 app/tools/addfactory.py : draws the factory of the three later eras (factory.e.0 to .2) over the first one, so that it keeps its shape: two stacks, a hall of three bays, the office and the crane yard. Run again, it draws them anew
import os, struct, zlib
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/')
lines=[l for l in open(D+'art.txt').read().splitlines() if not l.startswith('factory.e.')]
raw=open(D+'art.z','rb').read(); r=zlib.decompress(raw[8:]); W,H,C,N=struct.unpack('<4i',r[:16]); cols=bytearray(r[16:16+C*N*4]); ix=bytearray(r[16+C*N*4:])
P={'#':(24,27,31),'0':(74,72,68),'1':(104,101,94),'2':(132,128,118),'3':(158,153,140),'4':(184,178,162),   # concrete
   'a':(50,57,63),'b':(68,77,84),'c':(88,98,105),'d':(112,122,128),'e':(140,149,152),                         # steel
   'w':(196,198,190),'v':(166,170,166),'V':(138,143,142),                                                      # pale sheet
   'g':(44,62,74),'G':(66,92,106),'l':(112,146,156),'y':(176,146,74),'Y':(120,98,50),                          # glass, lamps, crane
   'r':(128,58,48),'s':(34,46,72),'S':(50,68,102),'h':(18,20,24)}
NAT={'n':13,'m':5,'k':9,'L':145}; K=dict(NAT)
for k,c in P.items(): K[k]=C+len(K)-4; cols+=bytes((*c,255))*N
x0,y0,w,h,ox,oy=map(int,next(l for l in lines if l.startswith('factory ')).split()[1:7])
def first(): return [[struct.unpack_from('<H',ix,((y0+y)*W+x0+x)*2)[0] for x in range(w)] for y in range(h)]
def col(i,t=4): return tuple(cols[(i*N+t)*4:(i*N+t)*4+4])
def nat(i): return col(i,1)!=col(i,4) or col(i,2)!=col(i,5)
def box(g,a,b,c,d,k):
    for y in range(max(0,b),min(h,d)):
        for x in range(max(0,a),min(w,c)): g[y][x]=K[k] if k!='.' else 0
def recolour(g,rule,area=(0,0,99,99)):
    for y in range(h):
        for x in range(w):
            i=g[y][x]
            if i and i<C and area[0]<=x<area[2] and area[1]<=y<area[3] and not nat(i) and col(i)[3]==255:
                k=rule(*col(i)[:3])
                if k: g[y][x]=K[k]
def ramp(v,s,lo,hi): return s[max(0,min(len(s)-1,int((v-lo)/(hi-lo)*len(s))))]
def isbrick(r,g,b): return r>g*1.3 and r>b*1.25 and r-g>16
def isgold(r,g,b): return r>b*1.6 and g>b*1.2 and not isbrick(r,g,b)
def stack(g,x,top,foot,wd,shades,band):
    box(g,x-1,top,x+wd+1,foot+1,'#')
    for k in range(wd): box(g,x+k,top+1,x+k+1,foot,shades[min(len(shades)-1,k*len(shades)//wd)])
    box(g,x+1,top+1,x+wd-1,top+3,'h')
    for a,k in band:
        for j in range(wd): box(g,x+j,top+a,x+j+1,top+a+3,k[min(len(k)-1,j*len(k)//wd)])
def wall(g,top,foot,shades):
    box(g,0,top-1,44,foot+1,'#'); box(g,1,top,43,foot,shades[1]); box(g,1,top,43,top+1,shades[0]); box(g,1,foot-2,43,foot,shades[2])
def door(g,a,top,foot,c,d):
    box(g,a,top,a+11,foot,'#'); box(g,a+1,top+1,a+10,foot,c)
    for y in range(top+2,foot,2): box(g,a+1,y,a+10,y+1,d)
def glass(g,a,b,c,d,every=0):
    box(g,a,b,c,d,'#'); box(g,a+1,b+1,c-1,d-1,'G'); box(g,a+1,b+1,c-1,b+2,'l'); box(g,a+1,d-2,c-1,d-1,'g')
    if every:
        for x in range(a+every,c-1,every): box(g,x,b+1,x+1,d-1,'a')
def crane(g,ramp_):
    recolour(g,lambda r,gg,b: ramp(r,ramp_,60,230) if isgold(r,gg,b) else None,(58,26,80,75))
def era1():                                                                   # concrete stacks and walls, the saw-tooth roof in lighter sheet
    g=first(); recolour(g,lambda r,gg,b: ramp(r,'0123',50,140) if isbrick(r,gg,b) else None,(0,0,44,68))
    recolour(g,lambda r,gg,b: ramp(gg,'bcdev',34,112) if 0<=b-r<30 and gg>36 and gg<130 else None,(0,27,44,53))
    wall(g,55,67,'421'); glass(g,2,57,15,64,4); glass(g,30,57,42,64,4); door(g,17,56,67,'b','a')
    old=first()
    for y in range(64,h):                                                     # the goods in front stay in front
        for x in range(0,44):
            i=old[y][x]
            if i and (y>=67 or x<16 and y>=66-(x>4)*2 and isgold(*col(i)[:3]) or 33<=x and y>=67): g[y][x]=i
    crane(g,'aYyy'); return g
def flat(g,edge,top,face,shades):                                              # a flat roof seen from above, with its rim
    box(g,0,25,44,56,'#'); box(g,1,26,43,52,face); box(g,1,26,43,27,edge); box(g,1,26,2,52,edge); box(g,42,27,43,52,shades[0]); box(g,1,52,43,55,shades[1]); box(g,1,52,43,53,edge)
def front(g):
    old=first()
    for y in range(66,h):
        for x in range(0,44):
            i=old[y][x]
            if i and y>=67: g[y][x]=i
def era2():                                                                   # sheet steel: a flat roof with three long ventilators, striped steel stacks
    g=first(); box(g,0,0,44,28,'.'); flat(g,'e','c','c','bb')
    for x in range(4,42,3): box(g,x,27,x+1,52,'b')
    for a in (5,18,31):
        box(g,a-1,33,a+9,49,'#'); box(g,a,34,a+8,48,'d'); box(g,a,34,a+3,48,'e'); box(g,a+6,34,a+8,48,'b')
        for y in range(36,48,3): box(g,a,y,a+8,y+1,'c')
        box(g,a,46,a+8,48,'a')
    box(g,1,53,43,55,'n'); box(g,1,54,43,55,'m')
    stack(g,6,0,31,8,'edcb',((5,'wwvV'),(8,'rrrr'),(11,'wwvV'))); stack(g,19,6,31,8,'edcb',((5,'wwvV'),(8,'rrrr'),(11,'wwvV')))
    wall(g,56,67,'dcb'); 
    for x in range(3,43,2): box(g,x,57,x+1,65,'b')
    glass(g,2,57,16,61); glass(g,29,57,42,61); door(g,17,57,67,'y','Y'); front(g)
    recolour(g,lambda r,gg,b: ramp((r+gg+b)/3,'1234',45,170) if not (b>r+8) else None,(45,51,58,66)); crane(g,'aabd'); return g
def era3():                                                                   # white sheet, glass and sun panels, with slim flues
    g=first(); box(g,0,0,44,28,'.'); flat(g,'w','v','v','VV')
    for a in (3,17,31):
        n=11 if a<31 else 10
        for b in (31,42):
            box(g,a,b,a+n,b+8,'#'); box(g,a+1,b+1,a+n-1,b+7,'s'); box(g,a+1,b+1,a+n-1,b+2,'S')
            for x in range(a+3,a+n-1,3): box(g,x,b+1,x+1,b+7,'S')
            box(g,a+1,b+4,a+n-1,b+5,'S')
    box(g,1,53,43,55,'n'); box(g,1,53,43,54,'L')
    for x,t in ((7,0),(20,6)): stack(g,x,t,30,3,'wvV',((6,'nnm'),)); stack(g,x+4,t+3,30,3,'wvV',((3,'nnm'),))
    wall(g,56,67,'wvV'); glass(g,2,57,17,66,5); glass(g,28,57,42,66,5); door(g,17,57,67,'V','b'); front(g)
    recolour(g,lambda r,gg,b: ramp((r+gg+b)/3,'Vvww',45,150) if not (b>r+8) else None,(45,51,58,66)); crane(g,'bVvw'); return g
if __name__=='__main__':
    y1=H; out=[]; add=bytearray()
    for n,g in enumerate((era1(),era2(),era3())):
        part=bytearray((h+2)*W*2)
        for y,row in enumerate(g):
            for x,i in enumerate(row):
                if i: struct.pack_into('<H',part,((y+1)*W+x+1)*2,i)
        add+=part; out.append('factory.e.%d %d %d %d %d %d %d'%(n,1,y1+1,w,h,ox,oy)); y1+=h+2
    r2=struct.pack('<4i',W,y1,C+len(P),N)+bytes(cols)+bytes(ix)+bytes(add); z=zlib.compress(r2,9); a,b=struct.unpack('<2i',raw[:8])
    head=struct.pack('<2i',*(len(r2) if v==len(r) else len(z) if v==len(raw)-8 else v for v in (a,b)))
    open(D+'art.z','wb').write(head+z); open(D+'art.txt','w').write('\n'.join(lines)+'\n'+'\n'.join(out)+'\n'); print(W,y1,C+len(P),N)
