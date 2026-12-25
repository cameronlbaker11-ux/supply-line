# python3 app/tools/allart.py [nation] : labelled sheets of all the art, into supply-line/art
import os, struct, sys, zlib
from PIL import Image, ImageDraw, ImageFont
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/'); OUT=os.path.join(D,'../../art/'); TEAM=int(sys.argv[1]) if len(sys.argv)>1 else 5
r=zlib.decompress(open(D+'art.z','rb').read()[8:]); W,H,C,N=struct.unpack('<4i',r[:16]); cols=r[16:16+C*N*4]; o=16+C*N*4; ix=memoryview(r[o:o+W*H*2]).cast('H'); M={l.split()[0]:list(map(int,l.split()[1:])) for l in open(D+'art.txt')}
def pic(L):
    P=[(M[n],x-M[n][4],y-M[n][5]) for n,x,y in L]; x0=min(p[1] for p in P); y0=min(p[2] for p in P); im=Image.new('RGBA',(max(p[1]+p[0][2] for p in P)-x0,max(p[2]+p[0][3] for p in P)-y0))
    for p,X,Y in P:
        b=bytearray()
        for j in range(p[3]):
            for i in range(p[2]): k=(ix[(p[1]+j)*W+p[0]+i]*N+TEAM-1)*4; b+=cols[k:k+4]
        im.alpha_composite(Image.frombytes('RGBA',(p[2],p[3]),bytes(b)),(X-x0,Y-y0))
    return im
big=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',34); sm=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',19)
def sheet(name,secs,width=1800,bg=(95,113,67)):
    im=Image.new('RGB',(width,6000),bg); d=ImageDraw.Draw(im); y=30
    for title,s,items in secs:
        d.text((36,y),title,font=big,fill=(242,236,216)); y+=58; row=[]; x=36
        def flush():
            nonlocal y,row,x
            if not row: return
            h=max(p.height for _,p,_ in row)
            for X,p,t in row:
                w=max(p.width,d.textlength(t,font=sm)); im.paste(p,(int(X+(w-p.width)/2),y+h-p.height),p); d.text((X+(w-d.textlength(t,font=sm))/2,y+h+8),t,font=sm,fill=(242,236,216))
            y+=h+52; row=[]; x=36
        for t,L in items:
            if t=='/': flush(); continue
            L=[(q,0,0) if isinstance(q,str) else q for q in (L if isinstance(L,list) else [L])]; p=pic(L); p=p.resize((p.width*s,p.height*s),0); w=max(p.width,d.textlength(t,font=sm))
            if x+w>width-30: flush()
            row.append((x,p,t)); x+=w+34
        flush(); y+=14
    im.crop((0,0,width,y)).save(OUT+name,optimize=True); print(name,width,y)
E3=['1943','1950s','1970s','Today']
sheet('1-buildings.png',[('Buildings',2,[('Depot','depot.4' if 'depot.4' in M else 'depot'),('Forward base','fort.4' if 'fort.4' in M else 'fort'),('Mass depot','mass'),('Barracks','barracks'),('Factory','factory'),('Refinery','refinery'),('Oil well','well.0'),('Ore mine','pit.0'),('Nitre mine','pit.1'),('Rare earth mine','pit.2'),('Fuel silo','fuelSilo'),('Train depot','station'),('Logistics hub','hub'),('Airstrip hangar','hangar'),('Helipad','pad'),('Drone hub','droneHub'),('Harbour','harbour'),('Port','port'),('Anti-air guns',['aa',('aaGun.2',0,-6)]),('Heavy cannon',['heavy',('bigGun.2',0,-6)]),('Coastal cannon',['casemate',('bigGun.2',4,-6)]),('SAM site',['samPad',('samTop.4.2',0,-8)]),('Missile battery',['rack',('rackTop.4.2',0,-8)]),('Missile silo','silo.0'),('Silo, open','silo.1'),('Emplacement',['nest',('turret.1',0,-6)]),('Bunker','bunker'),('Tank trap','blocker')])])
R=['home','market','works','clinic','flats','church','office','park','hall']; NM=['House','Market','Workshop','Clinic','Flats','Church','Offices','Park','City hall']; S=[]
for e in range(4):
    L=[]
    for k,n in zip(R,NM):
        if k=='home': L+=[('House','house.0.%d'%i if e==0 else 'civ.home%d.%d'%(e,i)) for i in range(4)]
        elif k=='hall': L.append((n,'cityHall' if e==0 else 'civ.hall.%d'%(e-1)))
        else: L.append((n,'civ.%s.%d'%(k,e)))
    L+=[('/','')]+[(t,'civ.fill%d.%d'%(e,i)) for i,t in enumerate([['Brownstones','Brownstones','Brownstones','Walk-up','Apartments','Walk-up','Apartments'],['Brownstones','Brownstones','Walk-up','Apartments','Walk-up','Tower','Tower'],['Brownstones','Walk-up','Slab','Apartments','Tower','High slab','Tower'],['Brownstones','Block','Apartments','Glass tower','Tower','Skyscraper','Skyscraper']][e])]
    S.append((['Cities, at the start','Cities, the fifties','Cities, the seventies','Cities, today'][e],3,L))
sheet('2-cities.png',S,2440)
T=[('Rifles','men.rifles'),('Builders','men.engineers'),('Field engineers','men2.sappers'),('Commandos','men.commandos'),('Heavy','men2.heavies'),('Demolition','men2.demos'),('Support','men2.medics'),('Sniper','men2.snipers'),('Commander','men2.commander'),('Gun crew','men.artillery')]
def eras(n,base,later,d,fit=None):
    L=[]
    for e in range(4): L.append((n+', '+['start','era 2','era 3','today'][e], (base if e==0 else [('e_%s.%d.%d'%(q[0],e-1,d),q[1],q[2]) for q in later])))
    return L
V=[]
for n,b,l in [('Light tank',['hullL.4',('topL.4',0,-5)],[('hullL',0,0),('topL',0,-5)]),('Tank',['hull.4',('top.4',0,-6)],[('hull',0,0),('top',0,-6)]),('Troop carrier',['carrier.4'],[('carrier',0,0)]),('AA truck',['flakCar.4',('flakTop.4',-6,-9)],[('flakCar',0,0),('flakTop',-6,-9)])]: V+=eras(n,b,l,4)
for n,b,l in [('Convoy',['trucks.1.2'],[('truckFull',0,0)]),('Fuel truck',['tanker.2' if 'tanker.2' in M else 'tanker.0.2'],[('tanker',0,0)]),('Artillery',['gun.2'],[('gun',0,0)])]: V+=eras(n,b,l,2)
V.append(('Armoured convoy','armour.1.2' if 'armour.1.2' in M else 'armour.2')); V.append(('Armoured, empty','armour.0.2'))
sheet('3-troops-and-vehicles.png',[('Troops',7,[(n,k+'.0.1') for n,k in T]),('Vehicles through the eras',4,V)])
Q=[]
def pick(*n):
    for z in n:
        if z in M: return z
    raise KeyError(n)
for n,k in [('Fighter','fighter'),('Bomber','bomber'),('Cargo plane','lifter'),('Scout','scout'),('Gunship','heli')]: Q+=eras(n,[pick('planes2.%s.4'%k,'planes.%s.4'%k,'planes.%s.4'%{'lifter':'supply'}.get(k,k))],[(k,0,0)],4)
Q+=[('Short drone','planes2.drone1.4'),('Long drone','planes2.drone2.4')]
B=[('Cargo ship','ship.cargo.0'),('Tanker','ship.tankship.0'),('Transport','ship.transport.0')]
for n,k in [('Gunboat','gunboat'),('Destroyer','destroyer'),('Submarine','sub'),('Battleship','battle'),('Aircraft carrier','flattop')]: B+=eras(n,[pick('ship2.%s.0'%k,'ship.%s.0'%k)],[('ship.'+k,0,0)],0)
sheet('4-planes-and-ships.png',[('Aircraft through the eras',3,Q),('Ships through the eras',3,B)],2200)
mk={'commander':'commander','demo':'demo','heavy':'heavy','rifles':'rifles','sapper':'sapper','sniper':'sniper','support':'support','builder':'builder','commando':'commando'}
I=sorted(k for k in M if k.startswith('icon.')); NAME={'aagun':'Anti-air guns','airbase':'Airbase','battle':'Battleship','blocker':'Tank trap','cargo':'Cargo ship','coastal':'Coastal cannon','dronehub':'Drone hub','flattop':'Aircraft carrier','fort':'Forward base','fuelsilo':'Fuel silo','heavy':'Heavy cannon','hub':'Logistics hub','launcher':'Missile battery','mass':'Mass depot','mines':'Land mines','nest':'Emplacement','pad':'Helipad','rail':'Track','rig':'Oil well','sam':'SAM site','seamines':'Sea mines','silo':'Missile silo','station':'Train depot','sub':'Submarine','tankship':'Tanker','town':'House','transport':'Transport','man_heavy':'Heavy','man_demo':'Demolition','man_sapper':'Field engineer','u_bomber':'Bomber','u_carrier':'Troop carrier','u_drone1':'Short drone','u_drone2':'Long drone','u_flakcar':'AA truck','u_gun':'Artillery','u_heli':'Gunship','u_lifter':'Cargo plane','u_ltank':'Light tank','u_tanker':'Fuel truck','u_truck':'Convoy'}
def nm(k):
    q=k[5:].split('.'); n=NAME.get(q[0],q[0].replace('man_','').replace('u_','').capitalize()); return n+(' '+str(int(q[1])+1) if len(q)>1 else '')
I=[k for k in I if not ('drone' in k and '.u_' in k and k[-1]!='0')]
sheet('5-icons.png',[('Soldiers',4,[(nm(k),k) for k in I if 'man_' in k]),('Vehicles and aircraft',4,[(nm(k),k) for k in I if '.u_' in k]),('Buildings, ships and ways',4,[(nm(k),k) for k in I if 'man_' not in k and '.u_' not in k])],1800,(76,82,54))
