"""Recount independently of the extractor. Use the original files, never the app."""
import collections
import csv
import datetime
import io
import json
import statistics
import sys
import zipfile
from pathlib import Path

root = Path(sys.argv[1])
def table(name):
    with open("examples/seven/"+name+".csv") as file:
        return list(csv.reader(file))[1:]

named = set()
storms = collections.defaultdict(int)
with (root/"storms.csv").open() as file:
    for row in csv.DictReader(file):
        if row["NATURE"] == "TS" and row["ISO_TIME"] >= "1980":
            if row["NAME"] == "HAIYAN" and row["ISO_TIME"].startswith("2013"):
                named.add(row["SID"])
            wind = row["WMO_WIND"].strip() or row["USA_WIND"].strip() or 0
            storms[row["SID"]] = max(int(wind), storms[row["SID"]])
tracks = table("storms")
assert len(tracks) == 4103 and {r[0]: int(r[2]) for r in tracks} == {k:v for k,v in storms.items() if v>=34}
assert all(-1800<=int(p.split('/')[0])<=1800 and -900<=int(p.split('/')[1])<=900 for r in tracks for p in r[3].split())
assert all(max(int(p.split("/")[2]) for p in r[3].split()) == int(r[2]) for r in tracks)
assert named=={"2013306N07162"} and named.issubset({r[0] for r in tracks})
assert max(int(r[1]) for r in tracks)==2026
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
def ends(data, name):
    return [statistics.fmean(data[name, str(first+i)] for i in range(5)) for first in (1960, 2020)]
gains = {}
for country in {n for n,y in life}:
    try:
        start, end = ends(life, country)
    except KeyError:
        continue
    gains[country] = end-start
matched = {name for name in gains if all((name,str(first+i)) in gdp for first in (1960,2020) for i in range(5))}
assert len(gains)==215 and len(matched)==105 and max(matched,key=gains.get)=='Oman'
assert max(gains, key=gains.get)=="Oman" and round(gains["Oman"], 2)==40.91
assert [round(x,2) for x in ends(life,"Oman")]==[37.47,78.38]
assert [round(x) for x in ends(gdp,"Oman")]==[2612,18005]
print("11343 pairs, 213 economies,",len(gains),"complete life windows. Oman",ends(life,"Oman"),ends(gdp,"Oman"))

with (root/"ice.csv").open() as file:
    original = {datetime.date(*map(int,r[:3])):float(r[3]) for r in csv.reader(file) if r[0].isdecimal() and int(r[0])>=1988}
with open('examples/seven/ice.csv') as file:
    rows = csv.DictReader(file)
    calendar = {datetime.datetime.strptime(day+' '+year,'%b %d %Y').date():float(value)
                for row in rows for day in [row.pop('Day')] for year,value in row.items() if value}
assert calendar==original and max(calendar).year==2026
assert min(original,key=original.get)==datetime.date(2012,9,16)
values = [float(v) for row in table("ice") for v in row[1:] if v]
assert sorted(values)==sorted(original.values()) and min(values)==3.34
print(len(values),"daily Arctic values, minimum",min(values))

members=json.loads((root/"seats.xml").read_text())["list"]
counts=collections.Counter(m["politicalGroupLabel"] for m in members)
assert sorted(counts.values())==sorted(int(r[1]) for r in table("seats"))
names = ['The Left','Socialists and Democrats','Greens/European','Renew Europe',"People's Party",'Conservatives and Reformists','Patriots for Europe','Sovereign Nations','Non-attached']
assert [r[0] for r in table('seats')]==['The Left','S&D','Greens/EFA','Renew','EPP','ECR','PfE','ESN','NI']
assert len({r[2] for r in table('seats')})==9
assert sum(counts.values())//2+1==359
assert sum(n for group,n in counts.items() if any(k in group for k in names[1:2]+names[3:5]))==396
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

def observations(file):
    return [r for r in csv.reader((root/file).read_text().splitlines()) if r and r[0].isdigit()]
monthly=observations("co2_mm_mlo.csv")
annual=observations("co2_annmean_mlo.csv")
assert len(monthly)==825 and monthly[0][:2]==['1958','3'] and monthly[-1][:2]==['2026','11']
assert table("co2")==[[f"{year}-{int(month):02}-01",value] for year,month,_,value,*rest in monthly]
last=max(annual,key=lambda r:int(r[0]))
assert last[:2]==["2025","427.35"]
assert len([r for r in monthly if r[0]==last[0]])==12
print(len(monthly),"monthly values, last full year and official mean",last[:2])
