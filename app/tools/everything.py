# python3 tools/everything.py : every texture in the game on two sheets, into supply-line/art. One pose of whatever is drawn from many sides, every kind and every age of everything
import os,re,struct,sys,zlib
from PIL import Image,ImageDraw,ImageFont
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/'); OUT=os.path.join(D,'../../art/'); TEAM=5
r=zlib.decompress(open(D+'art.z','rb').read()[8:]); W,H,C,N=struct.unpack('<4i',r[:16]); cols=r[16:16+C*N*4]; o=16+C*N*4; ix=memoryview(r[o:o+W*H*2]).cast('H'); M={l.split()[0]:list(map(int,l.split()[1:])) for l in open(D+'art.txt')}
def pic(n):
    x,y,w,h=M[n][:4]; b=bytearray()
    for j in range(h):
        for i in range(w): k=(ix[(y+j)*W+x+i]*N+TEAM-1)*4; b+=cols[k:k+4]
    return Image.frombytes('RGBA',(w,h),bytes(b))
NO=('ic.','icons.','special.','wall','hq','rocks','train.flat','rigOld','boreOld','tankerA'); G={}
for n in M:
    if not n.startswith(NO): G.setdefault(re.sub(r'(\.\d+)+$','',n),[]).append(n)
for L in G.values(): L.sort(key=lambda n:[int(z) if z.isdigit() else 0 for z in n.split('.')])
SPIN={16,32,48,64,96,160}
def some(k):
    L=G[k]; n=len(L)
    if k=='armour': return ['armour.0.2','armour.1.2']
    if k=='trucks': return ['trucks.0.2','trucks.1.2']
    if k.startswith('train.box'): return [x for x in L if x.endswith('.2')]
    if k in('samTop','rackTop'): return [x for x in L if x.endswith('.2')][:5]
    if n in SPIN or k in('bigGun','ship.cruiser'):
        ages=n//32 if k.startswith('e_') and n==96 else 3 if k.startswith('e_') and n==48 else 1; per=n//ages; at=0 if 'ship' in k else per//8 if k not in('trucks','tanker','gun','plant','folk') else 2
        if k.startswith('men') : return L[1:2]
        return [L[a*per+at] for a in range(ages)]
    if k=='range': return L[:12]
    if k=='fog': return []
    return L
NAME={'aa':'Anti-air mount','aaGun':'Anti-air guns','bigGun':'Heavy cannon barrel','casemate':'Coastal cannon base','heavy':'Heavy cannon base','rack':'Missile battery base','rackTop':'Missile battery top','samPad':'SAM base','samTop':'SAM launcher','fort':'Forward base','mass':'Mass depot','fuelSilo':'Fuel silo','aid.house':'Field hospital','mast.tower':'Radio station','power':'Power plant','lot.ground':'Parking lot','lot.house':'Parking office','lot.pumps':'Fuel pumps','yard.house':'City depot','yard.apron':'City depot yard','droneHub':'Drone hub','station':'Train depot','stationv':'Upright train depot','hub':'Logistics hub','pit':'Mine workings','dig':'Mine','rig':'Oil rig','bore':'Oil derrick','silo':'Missile silo','factory.e':'Factory, later ages','cityHall':'City hall','hall':'Town hall','pad':'Helipad','strip8':'Airbase runways','strip':'Airfield runway','airstrip':'Airstrip','pole':'Electric pole','hull':'Tank hull','top':'Tank turret','hullL':'Light tank hull','topL':'Light tank turret','supply':'Cargo plane','flattop':'Aircraft carrier','battle':'Battleship','sub':'Submarine','under':'Submarine below water','tankship':'Tanker ship','lifter':'Cargo plane','heli':'Gunship','truckFull':'Loaded truck','truck':'Truck','trucks':'Truck','tanker':'Fuel truck','tankerA':'Armoured fuel truck','armour':'Armoured truck','flakCar':'AA truck','flakTop':'AA truck guns','gun':'Artillery','engine':'Train engine','medics':'Support','engineers':'Builders','sappers':'Field engineers','heavies':'Heavy','demos':'Demolition','artillery':'Gun crew','boat':'Landing boat','folk':'City people','haul':'Porters','pile':'Goods','bubble':'Goods bubbles','range':'Mountain ranges','peaks':'Peaks','wood':'Woods','plant':'Plants','char':'Burnt ground','mine':'Land mine','seamine':'Sea mine','site':'Building site','rust':'Old wreck','drone1':'Short drone','drone2':'Long drone','chute':'Parachute','wreck':'Tank wreck','turret':'Emplacement gun','nest':'Emplacement','aagun':'Anti-air guns','aid':'Field hospital','mast':'Radio station','plant_':'Power plant','atom':'Uranium','nuke':'Nuclear arms','pipe':'Gas line','poles':'Electric poles','lot':'Parking lot','fuelsilo':'Fuel silo','launcher':'Missile battery','town':'House','rail':'Track','dronehub':'Drone hub','sam':'SAM site','coastal':'Coastal cannon','flakcar':'AA truck','ltank':'Light tank','blocker':'Vehicle blocker','home1':'House, fifties','home2':'House, seventies','home3':'House, today','fill0':'City blocks, start','fill1':'City blocks, fifties','fill2':'City blocks, seventies','fill3':'City blocks, today','works':'Workshops','seamines':'Sea mines','mines':'Land mines'}
OWN={'icon.man_heavy':'Heavy','mark.heavy':'Heavy','icon.mine':'Mine','icon.heavy':'Heavy cannon','icon.cargo':'Cargo ship','ship.cargo':'Cargo ship','train.box':'Train wagon','train.tank':'Train tank wagon','icon.man_sapper':'Field engineers','mark.sapper':'Field engineers','icon.man_demo':'Demolition','mark.demo':'Demolition','well':'Oil pump','civ.office':'Offices','civ.hall':'City hall, later ages','up.lot':'Parking office','e_carrier':'Troop carrier','carrier':'Troop carrier','icon.u_carrier':'Troop carrier'}
def label(k):
    if k in OWN: return OWN[k]
    if k in NAME: return NAME[k]
    q=re.sub(r'^(civ\.|up\.|e_ship\.|e_|ship2?\.|planes2?\.|men2?\.|icon\.(man_|u_)?|mark\.|train\.|dead\.)','',k); q='Power plant' if k=='icon.plant' else NAME.get(q,q.replace('.',' ')); return q[0].upper()+q[1:]
big=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',40); sm=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',19); used=set()
def take(f,drop=()):
    L=[k for k in G if k not in used and f(k) and not k.startswith(tuple(drop) or ('\0',))]; used.update(L); return L
def sheet(name,secs,width,bg=(88,106,64)):
    im=Image.new('RGB',(width,20000),bg); d=ImageDraw.Draw(im); y=44
    for title,s,keys in secs:
        if not keys: continue
        d.text((44,y),title,font=big,fill=(242,236,216)); y+=66; row=[]; x=44
        def flush():
            global _; nonlocal y,x,row
            if not row: return
            h=max(p.height for X,ps,t,w in row for p in ps)
            for X,ps,t,w in row:
                a=X+(w-sum(p.width for p in ps)-14*(len(ps)-1))//2
                for p in ps: im.paste(p,(int(a),y+h-p.height),p); a+=p.width+14
                d.text((X+(w-d.textlength(t,font=sm))/2,y+h+8),t,font=sm,fill=(242,236,216))
            y+=h+54; row=[]; x=44
        for k in keys:
            t,ps=(k,None) if isinstance(k,str) else k
            if ps is None: ps=[pic(n) for n in some(k)]; t=label(k); ps=[p.resize((p.width*s,p.height*s),0) for p in ps]
            while ps:
                c=1; w=ps[0].width
                while c<len(ps) and w+14+ps[c].width<=width-88: w+=14+ps[c].width; c+=1
                now,ps=ps[:c],ps[c:]; w=max(w,int(d.textlength(t,font=sm)))
                if x+w>width-44: flush()
                row.append((x,now,t,w)); x+=w+36
        flush(); y+=22
    im.crop((0,0,width,y)).save(OUT+name,optimize=True); print(name,width,y)
S=D+'../build/shots/'; land=[(t,[Image.open(S+f).convert('RGBA').crop(c)]) for t,f,c in (('Meadow and woods','bio_e.png',(700,300,1120,520)),('Jungle','ura.png',(300,250,720,470)),('Desert','nkfar.png',(60,180,480,400)),('Snow','bio_snow.png',(700,300,1120,520)),('Sea and shore','bio_b.png',(700,300,1120,520)))]
up=take(lambda k:k.startswith('up.')); icons=take(lambda k:k.startswith('icon.')); marks=take(lambda k:k.startswith('mark.')); men=take(lambda k:k.startswith(('men','dead')))
ships=take(lambda k:k.startswith(('ship','e_ship')) or k in('boat','under')); planes=take(lambda k:k.startswith('planes') or k in('e_fighter','e_bomber','e_lifter','e_scout','e_heli'))
cars=take(lambda k:k.startswith(('e_','train')) or k in('hull','top','hullL','topL','carrier','trucks','tanker','tankerA','armour','flakCar','flakTop','gun','wreck'))
city=take(lambda k:k.startswith('civ') or k in('house','hall','city','cityHall','folk','haul'))
nature=take(lambda k:k in('trees','peaks','range','wood','plant','crater','pile','bubble','mine','seamine','site','rust','pole','well'))
rest=take(lambda k:k not in('logo','fog')); 
sheet('all-1-buildings-and-world.png',[('Buildings',2,rest),('Upright buildings',2,up),('Cities through the ages',2,city),('Ground',1,land),('Nature and small things',2,nature)],3400)
sheet('all-2-units-and-icons.png',[('Soldiers, and the fallen',4,men),('Vehicles and trains: first form, then each later age',3,cars),('Aircraft',3,planes),('Ships',2,ships),('Icons',4,icons),('Badges and title',4,marks+['logo'])],3400,(74,84,56))
