# python3 app/tools/addhaul.py : draws the townsman with a loaded handcart (haul.0-1 to the right, haul.2-3 to the left) and adds it to the art. Run again, it draws it anew
import os, struct, zlib
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/')
lines=[l for l in open(D+'art.txt').read().splitlines() if not l.startswith('haul.')]
raw=open(D+'art.z','rb').read(); r=zlib.decompress(raw[8:]); W,H,C,N=struct.unpack('<4i',r[:16]); cols=bytearray(r[16:16+C*N*4]); ix=bytearray(r[16+C*N*4:])
P={'#':(18,22,30),'h':(94,64,46),'f':(232,178,132),'c':(98,104,92),'C':(74,80,72),'p':(62,52,44),'t':(188,142,78),'T':(150,106,56),'b':(104,78,46),'B':(78,56,34),'w':(128,120,106),'k':(44,42,42),'S':(20,22,26,90)}
A=['..##............','.#hh#...######..','.#hff#.#tttttt#.','.#hhf#.#TTTTTT#.','#ccc##.#bBbbBb#.','#ccCff########..','#ccC#.#wBBBBBB#.','.#pp#..##kk###..','#p#p#...#ww#....','.#.#.....##.....']
B=A[:8]+['.#pp#...#ww#....','..##.....##.....']
if __name__=='__main__':
    base={}
    for k,c in P.items(): base[k]=C+len(base); cols+=bytes((*c,255) if len(c)==3 else c)*N
    add=bytearray(); y0=H; out=[]
    for name,g,ox in (('haul.0',A,7),('haul.1',B,7),('haul.2',[l[::-1] for l in A],8),('haul.3',[l[::-1] for l in B],8)):
        h=len(g)+2; part=bytearray(h*W*2)
        for y,row in enumerate(g):
            for x,c in enumerate(row):
                if c!='.': struct.pack_into('<H',part,((y+1)*W+x+1)*2,base[c])
        add+=part; out.append('%s %d %d %d %d %d %d'%(name,1,y0+1,len(g[0]),len(g),ox,9)); y0+=h
    r2=struct.pack('<4i',W,y0,C+len(P),N)+bytes(cols)+bytes(ix)+bytes(add); z=zlib.compress(r2,9); a,b=struct.unpack('<2i',raw[:8])
    head=struct.pack('<2i',*(len(r2) if v==len(r) else len(z) if v==len(raw)-8 else v for v in (a,b)))
    open(D+'art.z','wb').write(head+z); open(D+'art.txt','w').write('\n'.join(lines)+'\n'+'\n'.join(out)+'\n'); print(W,y0,C+len(P),N)
