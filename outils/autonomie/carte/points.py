#!/usr/bin/env python3
"""Fabrique carte/poi/ : points utiles et noms de lieux de toute l'Europe, embarqués dans l'application.

Usage : python3 -I points.py        (environ 5 minutes ; les réponses sont gardées dans carte/out/)
Pour rafraîchir les données, supprimez carte/out/ puis relancez.

Sources : OpenStreetMap via QLever (ODbL 1.0), refuges.info (CC BY-SA 2.0),
GeoNames (CC BY 4.0), Natural Earth (domaine public). QLever limite le temps de
calcul par heure : le script attend de lui-même quand le service le demande.
"""
import sys,os,re,json,gzip,math,collections,datetime,zipfile,time,subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__)));os.makedirs('out/q',exist_ok=True)
UA='carnet-autonomie-build/1.2'
def curl(u,f,*a):
    if not os.path.exists(f):subprocess.run(['curl','-sfL','-m','300','-A',UA,*a,u,'-o',f+'.t'],check=True);os.rename(f+'.t',f)
NE='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
curl(NE+'ne_10m_admin_0_countries.geojson','out/ne10.json');curl(NE+'ne_10m_populated_places.geojson','out/pp.json')
curl('https://download.geonames.org/export/dump/cities500.zip','out/c500.zip')
curl('https://www.refuges.info/api/bbox?bbox=-32,27,60,82&format=geojson&nb_points=all','out/refuges.json')
P='PREFIX geof: <http://www.opengis.net/def/function/geosparql/> PREFIX osmkey: <https://www.openstreetmap.org/wiki/Key:> PREFIX geo: <http://www.opengis.net/ont/geosparql#> PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> PREFIX osm: <https://www.openstreetmap.org/> PREFIX osm2rdfgeom: <https://osm2rdf.cs.uni-freiburg.de/rdf/geom#> PREFIX osm2rdf: <https://osm2rdf.cs.uni-freiburg.de/rdf#> '
# Catégories OpenStreetMap et attributs conservés
C={'dw':('amenity','drinking_water'),'wp':('amenity','water_point'),'sh':('amenity','shelter'),'ho':('amenity','hospital'),'ph':('amenity','pharmacy'),'fi':('amenity','fire_station'),'po':('amenity','police'),'fo':('amenity','fountain'),'to':('amenity','toilets'),'fu':('amenity','fuel'),'sp':('natural','spring'),'ca':('natural','cave_entrance'),'ww':('man_made','water_well'),'ta':('man_made','water_tap'),'ah':('tourism','alpine_hut'),'wh':('tourism','wilderness_hut'),'cs':('tourism','camp_site'),'de':('emergency','defibrillator'),'em':('emergency','phone'),'mr':('emergency','mountain_rescue')}
EX={'dw':['seasonal','drinking_water:legal','check_date','drinking_water'],'wp':['drinking_water','seasonal','check_date'],'sh':['shelter_type','capacity','fireplace','ele','drinking_water'],'ho':['emergency','phone'],'ph':['opening_hours','phone'],'fi':['phone'],'po':['phone'],'fo':['drinking_water','seasonal'],'to':['fee','opening_hours'],'fu':['opening_hours','brand'],'sp':['drinking_water','seasonal','intermittent','ele','check_date'],'ca':['ele'],'ww':['drinking_water','pump','check_date'],'ta':['drinking_water','seasonal'],'ah':['ele','capacity','beds','phone','opening_hours','drinking_water','fireplace','disused','check_date'],'wh':['ele','capacity','beds','fireplace','drinking_water','check_date','reservation'],'cs':['phone','capacity','drinking_water','opening_hours','backcountry'],'de':['indoor','defibrillator:location','opening_hours','phone'],'em':['phone'],'mr':['phone']}
def ask(s,out):
    for _ in range(12):
        subprocess.run(['curl','-s','-m','300','-A',UA,'-H','Accept: text/tab-separated-values','--data-urlencode','query='+P+s,'https://qlever.dev/api/osm-planet','-o',out+'.t'])
        b=open(out+'.t','rb').read(3000) if os.path.exists(out+'.t') else b''
        if b[:1]==b'?':os.rename(out+'.t',out);return
        m=re.search(rb'retry in (\d+)s',b);time.sleep(int(m[1])+5 if m else 30)
    raise SystemExit('Échec : '+out+' '+b[:300].decode(errors='replace'))
for c,(k,v) in C.items():
    h='?s osmkey:%s "%s" . '%(k,v)
    for a in ['_g','name','access']+EX[c]:
        f='out/q/%s.%s'%(c,a.replace(':','_'))
        if os.path.exists(f):continue
        ask('SELECT ?s ?c WHERE { %s ?s geo:hasGeometry/geo:asWKT ?w BIND(geof:centroid(?w) AS ?c) }'%h if a=='_g' else 'SELECT ?s ?v WHERE { %s ?s <https://www.openstreetmap.org/wiki/Key:%s> ?v }'%(h,a),f);print(f,flush=True)
Q,OUT='out/q','poi'
CC='AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO SM RS SK SI ES SE CH TR UA GB VA FO GI GG JE IM AX SJ RU GE AM AZ'.split()
FIX={'-99':{'France':'FR','Norway':'NO','Kosovo':'XK','N. Cyprus':'CY'}}
def iso(p):
    c=p.get('ISO_A2_EH') or p.get('ISO_A2')
    return FIX['-99'].get(p['NAME'],'') if c in('-99',None) else c
W,E=-32,60
# Cases de 0,1 degré situées en Europe, avec une marge pour les côtes et les îles
ne=json.load(open('out/ne10.json'));G=set()
def fill(ring):
    pts=[(x*10,y*10) for x,y in ring];lo=math.floor(min(p[1] for p in pts));hi=math.ceil(max(p[1] for p in pts))
    for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
        n=int(max(abs(x1-x0),abs(y1-y0))*2)+1
        for i in range(n+1):G.add((math.floor(x0+(x1-x0)*i/n),math.floor(y0+(y1-y0)*i/n)))
    for r in range(lo,hi):
        y=r+.5;xs=sorted(x0+(y-y0)/(y1-y0)*(x1-x0) for (x0,y0),(x1,y1) in zip(pts,pts[1:]) if (y0<=y)!=(y1<=y))
        for a,b in zip(xs[::2],xs[1::2]):
            for c in range(math.floor(a),math.floor(b)+1):G.add((c,r))
for f in ne['features']:
    if iso(f['properties']) not in CC:continue
    g=f['geometry']
    for poly in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
        x=[p[0] for p in poly[0]];y=[p[1] for p in poly[0]]
        if min(x)>E or max(x)<W or max(y)<27 or min(y)>82:continue
        fill(poly[0])
G|={(x+i,y+j) for x,y in list(G) for i in(-1,0,1) for j in(-1,0,1)}
eu=lambda la,lo:W<lo<E and 27<la<82 and (math.floor(lo*10),math.floor(la*10)) in G
def tsv(f):
    if not os.path.exists(f):raise SystemExit('manque '+f)
    with open(f,encoding='utf8',errors='replace') as h:
        next(h)
        for l in h:
            a=l.rstrip('\n').split('\t')
            if len(a)==2:yield a[0][31:-1],a[1]
def val(v):
    m=re.match(r'^"((?:[^"\\]|\\.)*)"',v);v=m[1] if m else v
    return re.sub(r'\s+',' ',v.replace('\\"','"').replace('\\n',' ').replace('\\t',' ').replace('\\\\','\\')).replace('|','/').strip()
def cat(c,*keys):
    P={}
    for i,w in tsv(f'{Q}/{c}._g'):
        m=re.search(r'\(([-\d.e]+) ([-\d.e]+)\)',w)
        if m:
            la,lo=float(m[2]),float(m[1])
            if eu(la,lo):P[i]=(la,lo)
    A={i:{} for i in P}
    for k in('name','access')+keys:
        for i,v in tsv(f'{Q}/{c}.{k.replace(":","_")}'):
            if i in A:A[i][k]=val(v)
    return [(i,P[i],A[i]) for i in P]
R=collections.defaultdict(dict);st=collections.Counter()
clean=lambda s,n=60:s.replace(';',',')[:n]
def num(v,lo,hi):
    m=re.match(r'^(-?\d+)(?:[.,]\d+)?\s*m?$',v or '');return int(m[1]) if m and lo<=int(m[1])<=hi else None
def add(k,i,p,t,at,name=None):
    ac=t.get('access','')
    if ac in('private','no','military'):st['prive '+k]+=1;return
    a=[]
    if at.get('p') is not None:a.append('p'+at['p'])
    for q in 'tnefombs':
        if at.get(q) is not None:a.append(q+str(at[q]))
    if at.get('u'):a.append('u')
    if ac=='customers':a.append('xc')
    elif ac=='permit':a.append('xp')
    if at.get('h'):a.append('h'+clean(at['h'],70))
    if at.get('i'):a.append('i')
    if at.get('l'):a.append('l'+clean(at['l'],90))
    if at.get('c') is not None:a.append('c'+clean(at['c'],60))
    if at.get('a'):a.append('a'+clean(at['a'],20))
    d=t.get('check_date','')
    if re.match(r'^20[12]\d-\d\d',d) and d[:7]<=time.strftime('%Y-%m'):a.append('d'+d[:7])
    if at.get('z'):a.append('z'+at['z'])
    n=(name if name is not None else t.get('name','')) or ''
    R[k][i]=(p,';'.join(a),n[:60]);st[k]+=1
def pot(t,d=None):
    v=t.get('drinking_water',''),t.get('drinking_water:legal','')
    if v[0] in('yes','treated'):return '1'
    if v[0]=='no':return '0'
    return d
sea=lambda t:'' if t.get('seasonal','no') not in('no','') or t.get('intermittent')=='yes' else None
dis=lambda t:'' if t.get('disused')=='yes' else None
for i,p,t in cat('dw','seasonal','drinking_water:legal','check_date','drinking_water'):add('w',i,p,t,{'p':pot(t,'1'),'s':sea(t)})
for i,p,t in cat('wp','drinking_water','seasonal','check_date'):add('w',i,p,t,{'p':pot(t,'1'),'s':sea(t)})
for i,p,t in cat('ta','drinking_water','seasonal'):
    if i not in R['w']:add('w',i,p,t,{'p':pot(t),'s':sea(t)})
for i,p,t in cat('fo','drinking_water','seasonal'):
    if pot(t)=='1' and i not in R['w']:add('w',i,p,t,{'p':'1','s':sea(t)})
for i,p,t in cat('sp','drinking_water','seasonal','intermittent','ele','check_date'):
    if i not in R['w']:add('s',i,p,t,{'p':pot(t),'s':sea(t),'e':num(t.get('ele'),1,4800)})
for i,p,t in cat('ww','drinking_water','pump','check_date'):
    if i not in R['w']:add('k',i,p,t,{'p':pot(t)})
fire=lambda t:{'yes':'1','no':'0'}.get(t.get('fireplace'))
eau=lambda t:{'yes':'1','no':'0'}.get(t.get('drinking_water'))
for c,k in(('ah','h'),('wh','c')):
    for i,p,t in cat(c,'ele','capacity','beds','fireplace','drinking_water','check_date',*(['phone','opening_hours','disused'] if c=='ah' else [])):
        add(k,i,p,t,{'e':num(t.get('ele'),1,4800),'n':num(t.get('capacity') or t.get('beds'),1,900),'f':fire(t),'o':eau(t),'h':t.get('opening_hours'),'a':t.get('phone'),'c':dis(t)})
T={'basic_hut':'b','lean_to':'l','weather_shelter':'w','picnic_shelter':'p','gazebo':'p','rock_shelter':'r'}
for i,p,t in cat('sh','shelter_type','capacity','fireplace','ele','drinking_water'):
    y=t.get('shelter_type')
    if (y and y not in T) or i in R['h'] or i in R['c']:continue
    if not y:st['abri sans type']+=1
    add('c' if y=='basic_hut' else 'a',i,p,t,{'t':T.get(y),'n':num(t.get('capacity'),1,200),'f':fire(t),'o':eau(t),'e':num(t.get('ele'),1,4800)})
for i,p,t in cat('cs','phone','capacity','drinking_water','opening_hours','backcountry'):add('t',i,p,t,{'o':eau(t),'h':t.get('opening_hours'),'a':t.get('phone')})
for i,p,t in cat('ho','emergency','phone'):add('H',i,p,t,{'u':t.get('emergency')=='yes','a':t.get('phone')})
for i,p,t in cat('ph','opening_hours','phone'):add('P',i,p,t,{'h':t.get('opening_hours'),'a':t.get('phone')})
for i,p,t in cat('de','indoor','defibrillator:location','opening_hours','phone'):add('D',i,p,t,{'i':t.get('indoor')=='yes','l':t.get('defibrillator:location'),'h':t.get('opening_hours')})
for c in('em','mr'):
    for i,p,t in cat(c,'phone'):add('S',i,p,t,{'a':t.get('phone')})
for c,k in(('fi','F'),('po','L')):
    for i,p,t in cat(c,'phone'):add(k,i,p,t,{'a':t.get('phone')})
for i,p,t in cat('to','fee','opening_hours'):add('W',i,p,t,{'h':t.get('opening_hours')})
for i,p,t in cat('fu','opening_hours','brand'):add('C',i,p,t,{'h':t.get('opening_hours')},t.get('name') or t.get('brand',''))
for i,p,t in cat('ca','ele'):add('G',i,p,t,{'e':num(t.get('ele'),1,4800)})
# refuges.info : source distincte, chaque point garde son identifiant et donc sa licence
yn=lambda v:{'Oui':'1','Non':'0'}.get(v)
for f in json.load(open('out/refuges.json'))['features']:
    p=f['properties'];lo,la=f['geometry']['coordinates'];ty=p['type']['valeur'];I={k:v.get('valeur') for k,v in p.get('info_comp',{}).items()}
    k={"point d'eau":'s','cabane non gardée':'c','refuge gardé':'h',"gîte d'étape":'h','abri naturel':'a','bâtiment à investiguer':'a'}.get(ty)
    if not k or not eu(la,lo):continue
    e=(p.get('etat') or {}).get('valeur') or '';hot=[yn(I.get('poele')),yn(I.get('cheminee'))]
    add(k,'r%d'%f['id'],(la,lo),{},{'t':{'abri naturel':'i','bâtiment à investiguer':'v'}.get(ty),'n':num(str((p.get('places') or {}).get('valeur') or ''),1,900),'e':num(str(p['coord'].get('alt') or ''),1,4800),'f':'1' if '1' in hot else '0' if '0' in hot else None,'o':yn(I.get('eau')),'m':'1' if yn(I.get('manque_un_mur'))=='1' else None,'b':'1' if yn(I.get('couvertures'))=='1' else None,'c':e if e else None,'z':str(f['id'])},p['nom'][:1].upper()+p['nom'][1:])
    st['refuges.info']+=1
os.makedirs(OUT,exist_ok=True)
for f in os.listdir(OUT):os.remove(OUT+'/'+f)
gz=lambda s:gzip.compress(s.encode(),9,mtime=0)
C=collections.defaultdict(lambda:collections.defaultdict(list))
for k in R:
    for (la,lo),a,n in R[k].values():C[(math.floor((la+90)/2),math.floor((lo+180)/2))][k].append((round(la*1e5),round(lo*1e5),a,n))
size=collections.Counter()
for (y,x),K in C.items():
    o=[]
    for k in K:
        o.append('>'+k);a=l=0
        for la,lo,at,n in sorted(K[k]):
            o.append(f'{la-a} {lo-l}'+(f'|{at}|{n}' if n else f'|{at}' if at else ''));a,l=la,lo
    open(f'{OUT}/c{y}_{x}.bin','wb').write(gz('\n'.join(o)))
for k in R:size[k]=len(gz('\n'.join('%d %d|%s|%s'%(round(p[0]*1e5),round(p[1]*1e5),a,n) for p,a,n in sorted(R[k].values()))))>>10
# Localités (GeoNames, CC BY 4.0), avec les noms français des grandes villes (Natural Earth, domaine public)
L=[]
for f in json.load(open('out/pp.json'))['features']:
    p=f['properties'];lo,la=f['geometry']['coordinates']
    if p.get('ISO_A2') in CC and p.get('NAME_FR') and eu(la,lo):L.append((p['POP_MAX'] or 0,p['NAME_FR'],p['ISO_A2'],la,lo))
seen={(n,c) for _,n,c,_,_ in L}
for l in zipfile.ZipFile('out/c500.zip').read('cities500.txt').decode().split('\n'):
    f=l.split('\t')
    if len(f)>14 and f[8] in CC and eu(float(f[4]),float(f[5])) and (f[1],f[8]) not in seen:L.append((int(f[14]),f[1],f[8],float(f[4]),float(f[5])))
L.sort(key=lambda t:-t[0]);open(OUT+'/lieux.bin','wb').write(gz('\n'.join(f"{n.replace('|',' ')}|{c}|{round(la*1000)}|{round(lo*1000)}" for _,n,c,la,lo in L)))
cells=sorted(f[:-4] for f in os.listdir(OUT) if f[0]=='c');n=sum(len(v) for v in R.values());m=datetime.date.today()
MO='janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()
open(OUT+'/info.bin','wb').write(gz(json.dumps({'kind':'points-europe','n':n,'date':f'{m.day} {MO[m.month-1]} {m.year}','cells':cells,'source':'© contributeurs OpenStreetMap, ODbL 1.0 (openstreetmap.org/copyright) ; refuges.info, CC BY-SA 2.0 ; GeoNames, CC BY 4.0 ; Natural Earth'},ensure_ascii=False)))
print(n,len(cells),'cases',sum(os.path.getsize(OUT+'/'+f) for f in os.listdir(OUT))>>10,'Ko, max',max((os.path.getsize(OUT+'/'+f)>>10,f) for f in os.listdir(OUT)),len(L),'lieux');print(st);print(size)
