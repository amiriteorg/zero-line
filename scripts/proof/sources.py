"""Recount independently of the extractor. Use the original files, never the app."""
import collections
import csv
import datetime
import io
import json
import math
import sys
import zipfile
from pathlib import Path

root = Path(sys.argv[1])
def table(name):
    with open("examples/seven/"+name+".csv") as file:
        return list(csv.reader(file))[1:]

storms = collections.defaultdict(int)
with (root/"storms.csv").open() as file:
    for row in csv.DictReader(file):
        if row["NATURE"] == "TS" and row["ISO_TIME"] >= "1980":
            wind = row["WMO_WIND"].strip() or row["USA_WIND"].strip() or 0
            storms[row["SID"]] = max(int(wind), storms[row["SID"]])
tracks = table("storms")
assert len(tracks) == 4103 and {r[0]: int(r[2]) for r in tracks} == {k:v for k,v in storms.items() if v>=34}
assert all(-1800<=int(p.split('/')[0])<=1800 and -900<=int(p.split('/')[1])<=900 for r in tracks for p in r[3].split())
assert all(max(int(p.split("/")[2]) for p in r[3].split()) == int(r[2]) for r in tracks)
print("4103 tropical storm IDs and all peak winds")

def bank(key):
    z = zipfile.ZipFile(root/(key+".zip"))
    def stream(name):
        return io.TextIOWrapper(z.open(next(n for n in z.namelist() if n.startswith(name))), encoding="utf-8-sig")
    countries = {r["Country Code"] for r in csv.DictReader(stream("Metadata_Country")) if r["Region"]}
    data = stream("API")
    for i in range(4):
        next(data)
    return {(r["Country Name"],y):float(r[y]) for r in csv.DictReader(data) if r["Country Code"] in countries
            for y in r if y and y.isdecimal() and r[y]}
gdp, life = bank("gdp"),bank("life")
rows = table("income")
assert len(rows)==len(set(gdp)&set(life))==11343
assert {(r[0],r[1]) for r in rows}==set(gdp)&set(life)
assert len({r[0] for r in rows})==213
for name,y,x,v in rows:
    assert abs(gdp[name,y]-float(x))<=.5 and abs(life[name,y]-float(v))<.005001
keys=set(gdp)&set(life)
jump=max((abs(life[n,str(int(y)-1)]-life[n,y]),n,y) for n,y in keys if (n,str(int(y)-1)) in keys)
assert jump[1:]==("Central African Republic","2023") and round(jump[0],2)==38.59
print("11343 pairs, 213 economies, largest annual change",jump)

with (root/"ice.csv").open() as file:
    original = {datetime.date(*map(int,r[:3])):float(r[3]) for r in csv.reader(file) if r[0].isdecimal() and int(r[0])>=1988}
with open('examples/seven/ice.csv') as file:
    rows = csv.DictReader(file)
    calendar = {datetime.datetime.strptime(day+' '+year,'%b %d %Y').date():float(value)
                for row in rows for day in [row.pop('Day')] for year,value in row.items() if value}
assert calendar==original
assert min(original,key=original.get)==datetime.date(2012,9,16)
values = [float(v) for row in table("ice") for v in row[1:] if v]
assert sorted(values)==sorted(original.values()) and min(values)==3.34
print(len(values),"daily Arctic values, minimum",min(values))

members=json.loads((root/"seats.xml").read_text())["list"]
counts=collections.Counter(m["politicalGroupLabel"] for m in members)
assert sorted(counts.values())==sorted(int(r[1]) for r in table("seats"))
names = ["People's Party",'Socialists and Democrats','Patriots for Europe','Conservatives and Reformists','Renew Europe','Greens/European','The Left','Sovereign Nations','Non-attached']
assert [r[0] for r in table('seats')]==['EPP','S&D','PfE','ECR','Renew','Greens/EFA','Left','ESN','NI']
assert [int(r[1]) for r in table('seats')]==[sum(n for name,n in counts.items() if part in name) for part in names]
assert len({m["persId"] for m in members})==717
print("717 unique Parliament members, nine group counts",sorted(counts.values()))

j=json.loads((root/"flows.json").read_text())
italy=j["dimension"]["geo"]["category"]["index"]["IT"]
values=[v for i,v in j["value"].items() if int(i)%j["size"][4]==italy and v]
imports=[float(r[2]) for r in table("power")]
assert sorted(imports)==sorted(values)[:-1] and abs(sum(imports)-max(values))<.001
partners=j['dimension']['partner']['category']
byName={partners['label'][key]:j['value'].get(str(index*j['size'][4]+italy)) for key,index in partners['index'].items()}
assert all(byName[r[0]]==float(r[2]) and r[1]=='Italy' for r in table('power'))
assert {r[0] for r in table('power')[:2]}=={'France','Switzerland'}
assert round(100*sum(imports[:2])/sum(imports))==78
print(len(imports),"partners, total GWh",sum(imports),"top two share",sum(sorted(imports)[-2:])/sum(imports))

lat=math.radians(float(Path("examples/data/latitude.csv").read_text().splitlines()[1].split(",")[1]))
# Sample the sun's altitude every minute on the model's longest day.
minutes=sum(math.sin(lat)*math.sin(math.radians(23.44))+math.cos(lat)*math.cos(math.radians(23.44))*math.cos(i*math.pi/720)>0 for i in range(1440))
days=table("daylight")
assert len(days)==365 and abs(max(float(r[1]) for r in days)-minutes/60)<.02
print("365 days, solstice",minutes,"minutes")
