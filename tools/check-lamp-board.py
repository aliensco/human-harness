"""Run with a lamp export directory. Requires gerbonara and shapely."""
import json
import sys
from itertools import combinations
from pathlib import Path
from zipfile import ZipFile

from gerbonara import ExcellonFile, GerberFile
from shapely.geometry import LineString, Point, box
from shapely.ops import unary_union

root = Path(sys.argv[1])
pads = json.loads((root / 'HH-L1-nets.json').read_text())['pads']
with ZipFile(root / 'HH-L1-Gerber.zip') as archive:
    layers = {name.split('.')[-1]: (ExcellonFile if name.endswith('drl') else GerberFile)
              .from_string(archive.read(name).decode()).objects for name in archive.namelist()}

def shape(o):
    if hasattr(o, 'x1'):
        return LineString([(o.x1,o.y1),(o.x2,o.y2)]).buffer(o.aperture.diameter/2)
    if hasattr(o.aperture,'w'):
        return box(*sum(o.bounding_box(),()))
    return Point(o.x,o.y).buffer(o.aperture.diameter/2)

assert len(layers['GKO'])==4
assert {(o.x1,o.y1) for o in layers['GKO']}=={(0,0),(0,26),(36,0),(36,26)}
assert len(layers['GTP'])==9
assert len(layers['drl'])==20
assert {(o.x,o.y,o.aperture.diameter) for o in layers['drl']}=={
    (p['x'],round(26-p['y'],3),p['bore']) for p in pads if p.get('bore')}
silk=unary_union(list(map(shape,layers['GTO'])))
mask=unary_union(list(map(shape,layers['GTS'])))
print('Silk to mask',silk.distance(mask))
assert silk.disjoint(mask)
nets={}
for side in ['GTL','GBL']:
    copper=unary_union(list(map(shape,layers[side])))
    assert box(.3,.3,35.7,25.7).contains(copper)
    clearance=min(a.distance(b) for a,b in combinations(copper.geoms,2))
    print(side,len(copper.geoms),'islands, min gap',round(clearance,3))
    assert clearance>=.2
    for island in copper.geoms:
        members=[p for p in pads if (side=='GTL' or p.get('bore')) and island.contains(Point(p['x'],26-p['y']))]
        names={p['net'] for p in members}
        assert len(names)==1, names
        name=names.pop()
        group={p['id'] for p in members}
        for prev in nets.get(name,[])[:]:
            if group & prev:
                group.update(prev)
                nets[name].remove(prev)
        nets.setdefault(name,[]).append(group)
for net,groups in nets.items():
    assert groups==[{p['id'] for p in pads if p['net']==net}], (net,groups)
assert set(nets)=={p['net'] for p in pads}
print('Connectivity OK',len(nets),'nets including isolated pads')
