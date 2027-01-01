"""Recount independently of the extractor. Use the original files, never the app."""
import collections
import csv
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
for name,y,x,v in rows:
    assert abs(gdp[name,y]-float(x))<=.5 and abs(life[name,y]-float(v))<.005001
keys=set(gdp)&set(life)
jump=max((abs(life[n,str(int(y)-1)]-life[n,y]),n,y) for n,y in keys if (n,str(int(y)-1)) in keys)
assert jump[1:]==("Central African Republic","2023") and round(jump[0],2)==38.59
print("11343 pairs, 213 economies, largest annual change",jump)

with (root/"ice.csv").open() as file:
    original = [float(r[3]) for r in csv.reader(file) if r[0].isdecimal() and int(r[0])>=1988]
values = [float(v) for row in table("ice") for v in row[1:] if v]
assert sorted(values)==sorted(original) and min(values)==3.34
print(len(values),"daily Arctic values, minimum",min(values))

members=json.loads((root/"seats.xml").read_text())["list"]
counts=collections.Counter(m["politicalGroupLabel"] for m in members)
assert sorted(counts.values())==sorted(int(r[1]) for r in table("seats"))
assert len({m["persId"] for m in members})==717
print("717 unique Parliament members, nine group counts",sorted(counts.values()))

j=json.loads((root/"flows.json").read_text())
italy=j["dimension"]["geo"]["category"]["index"]["IT"]
values=[v for i,v in j["value"].items() if int(i)%j["size"][4]==italy and v]
imports=[float(r[2]) for r in table("power")]
assert sorted(imports)==sorted(values)[:-1] and abs(sum(imports)-max(values))<.001
print(len(imports),"partners, total GWh",sum(imports),"top two share",sum(sorted(imports)[-2:])/sum(imports))

lat=math.radians(float(Path("examples/data/latitude.csv").read_text().splitlines()[1].split(",")[1]))
# Sample the sun's altitude every minute on the model's longest day.
minutes=sum(math.sin(lat)*math.sin(math.radians(23.44))+math.cos(lat)*math.cos(math.radians(23.44))*math.cos(i*math.pi/720)>0 for i in range(1440))
days=table("daylight")
assert len(days)==365 and abs(max(float(r[1]) for r in days)-minutes/60)<.02
print("365 days, solstice",minutes,"minutes")
