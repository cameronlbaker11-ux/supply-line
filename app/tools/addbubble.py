# python3 app/tools/addbubble.py : draws the bubbles that rise where something is produced (bubble.0-8 in the order of Mat, bubble.9 rations) and adds them to the art. Run again, it draws them anew
import os, struct, zlib
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/')
lines=[l for l in open(D+'art.txt').read().splitlines() if not l.startswith('bubble.')]
raw=open(D+'art.z','rb').read(); r=zlib.decompress(raw[8:]); W,H,C,N=struct.unpack('<4i',r[:16]); cols=bytearray(r[16:16+C*N*4]); ix=bytearray(r[16+C*N*4:])
P={'#':(24,27,24),'p':(222,214,188),'P':(190,180,150),'k':(44,42,42),'t':(188,142,78),'T':(150,106,56),'b':(104,78,46),'g':(72,168,146),'G':(48,118,106),'w':(240,240,228),'s':(150,162,172),'S':(106,118,130),'r':(206,98,72),'R':(150,66,52),'y':(214,176,84),'u':(96,148,196),'U':(64,102,146),'d':(58,56,66),'D':(36,34,42),'o':(176,106,64),'O':(124,72,46),'n':(168,164,144),'N':(122,118,102),'c':(94,160,146),'C':(62,114,106)}
I=[['.........','.........','bbbbbbbbb','btttTtttb','btttTtttb','bTTTbTTTb','btttTtttb','bTTTbTTTb','bbbbbbbbb'],
['....k....','...kgk...','...kgk...','..kgggk..','.kgwgggk.','.kgwggGk.','.kgggGGk.','..kgGGk..','...kkk...'],
['.........','...kkkkk.','..kssssSk','.kkkkkkSk','kssssskSk','kswwsskk.','kssssSk..','kkkkkkk..','.........'],
['....k....','...krk...','..krrRk..','..krrRk..','..kyyyk..','..kyyyk..','..kyyyk..','..kyyyk..','..kkkkk..'],
['.k.k.k.k.','kkkkkkkkk','.kuuuuUk.','kkuwwuUkk','.kuwwuUk.','kkuuuuUkk','.kUUUUUk.','kkkkkkkkk','.k.k.k.k.'],
['....k....','...kdk...','...kdk...','..kdddk..','.kdwdddk.','.kdwddDk.','.kdddDDk.','..kdDDk..','...kkk...'],
['.........','...kkk...','..kook...','.kowook..','.koooOkk.','kookoOook','kooOkooOk','kOOOkOOOk','kkkkkkkkk'],
['.........','...kkk...','..kwnk...','.kwwnnk..','.kwnnNkk.','knnkwnnnk','knnNknnNk','kNNNkNNNk','kkkkkkkkk'],
['....k....','...kck...','..kwcCk..','..kwcCk..','.kkwcCkk.','kckwcCkck','kcCkcCkCk','kcCkcCkCk','kkkkkkkkk'],
['.........','..kkkkk..','.ktttttk.','ktwttwttk','kttttttTk','kttttttTk','.ktttttk.','.kTTTTTk.','.kkkkkkk.']]
def bubble(i):
    g=['.'+'#'*13+'.']+['#'+'p'*13+'#']+['#p'+' '*0+'p'+''.join('p' if c=='.' else c for c in r)+'pp#' for r in i]+['#'+'P'*13+'#','.'+'#'*5+'PPP'+'#'*5+'.','.....#P#.......'.replace('#P#','#PP#')[:15],'......##.......']
    return [r.ljust(15,'.')[:15] for r in g]
if __name__=='__main__':
    base={}
    for k,c in P.items(): base[k]=C+len(base); cols+=bytes((*c,255) if len(c)==3 else c)*N
    add=bytearray(); y0=H; out=[]
    for name,g,ox in [('bubble.%d'%n,bubble(i),7) for n,i in enumerate(I)]:
        h=len(g)+2; part=bytearray(h*W*2)
        for y,row in enumerate(g):
            for x,c in enumerate(row):
                if c!='.': struct.pack_into('<H',part,((y+1)*W+x+1)*2,base[c])
        add+=part; out.append('%s %d %d %d %d %d %d'%(name,1,y0+1,len(g[0]),len(g),ox,len(g))); y0+=h
    r2=struct.pack('<4i',W,y0,C+len(P),N)+bytes(cols)+bytes(ix)+bytes(add); z=zlib.compress(r2,9); a,b=struct.unpack('<2i',raw[:8])
    head=struct.pack('<2i',*(len(r2) if v==len(r) else len(z) if v==len(raw)-8 else v for v in (a,b)))
    open(D+'art.z','wb').write(head+z); open(D+'art.txt','w').write('\n'.join(lines)+'\n'+'\n'.join(out)+'\n'); print(W,y0,C+len(P),N)
