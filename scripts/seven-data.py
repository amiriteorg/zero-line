"""Rebuild the second gallery's tables from the downloads listed in examples/seven."""
import csv
import datetime
import io
import json
from statistics import mean
import re
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

source = Path(sys.argv[1])
output = Path("examples/seven")


def write(name, columns, rows):
    with (output / (name + ".csv")).open("w") as file:
        writer = csv.writer(file, lineterminator="\n")
        writer.writerow(columns)
        writer.writerows(rows)


def bank(name):
    with zipfile.ZipFile(source / (name + ".zip")) as files:
        def read(prefix):
            file = next(n for n in files.namelist() if n.startswith(prefix))
            return csv.reader(io.StringIO(files.read(file).decode("utf-8-sig")))
        economies = {r[0] for r in read("Metadata_Country") if r[1]}
        rows = read("API_")
        for _ in range(4):
            next(rows)
        dates = next(rows)[4:]
        return {(r[1], int(y)): (r[0], float(v)) for r in rows if r[1] in economies
                for y, v in zip(dates, r[4:]) if y and v}


income = bank("gdp")
life = bank("life")
pairs = sorted(income.keys() & life.keys())
windows = (range(1960, 1965), range(2020, 2025))
def gain(c):
    early, late = [mean(life[c,y][1] for y in years) for years in windows]
    return late-early
eligible = {c for c,y in pairs if all((c,i) in income and (c,i) in life for years in windows for i in years)}
top = max(eligible, key=gain)
print(len(pairs), len(eligible), top, gain(top), [mean(income[top,y][1] for y in years) for years in windows])
write("income", ["Country", "Year", "GDP per person · 2015 US$", "Life expectancy · years"],
      [[life[k][0], k[1], round(income[k][1]), round(life[k][1], 2)] for k in pairs])

ice = {}
for r in list(csv.reader((source / "ice.csv").open()))[2:]:
    y, m, d = map(int, r[:3])
    if y >= 1988:
        ice[y, m, d] = float(r[3])
dates = [datetime.date(2024, 1, 1) + datetime.timedelta(days=i) for i in range(366)]
years = list(range(1988, 2027))
print(len(ice), min((v, k) for k,v in ice.items()))
write("ice", ["Day", *years], [[d.strftime("%b %d"), *[ice.get((y,d.month,d.day)) for y in years]] for d in dates])

table = re.sub(r"\s+", " ", re.sub("<[^>]+>", " ", (source / "seats.html").read_text()))
names = re.search("Country (EPP .*? NI) Total", table)[1].replace('S&amp;D','S&D').replace('The Left','Left').split()
counts = re.search(r" EU ((?:\d+ ){9})\d+ Share", table)[1].split()
# Political groups from left to right. The non-attached are listed separately.
order = ["Left", "S&D", "Greens/EFA", "Renew", "EPP", "ECR", "PfE", "ESN", "NI"]
colours = ["#ae2248", "#eb4840", "#248538", "#33a9ec", "#1055ab", "#4085a3", "#103967", "#312b41", "#89888c"]
write("seats", ["Group", "Seats", "Colour"],
      [["The Left" if n == "Left" else n, counts[names.index(n)], c] for n, c in zip(order, colours)])
print(list(zip(names, counts)))

flow = json.loads((source / "flows.json").read_text())
partners, countries = [flow["dimension"][key]["category"]["index"] for key in ["partner","geo"]]
capitals = dict(FR="Paris", CH="Bern", AT="Vienna", SI="Ljubljana", ME="Podgorica", MT="Valletta", EL="Athens")
def amount(code):
    return flow["value"][str(partners[code]*len(countries)+countries["IT"])]
write("power", ["From", "To", "GWh", "Origin", "Destination"],
      [[flow["dimension"]["partner"]["category"]["label"][c], "Italy", amount(c), capitals[c], "Rome"]
       for c in sorted(capitals, key=amount, reverse=True)])

def noaa(dataset):
    with (source / ("co2_"+dataset+"_mlo.csv")).open() as f:
        return list(csv.DictReader(row for row in f if not row.startswith("#")))
months = noaa("mm")
annual = noaa("annmean")[-1]
print(len(months), "months, annual mean", annual)
write("co2", ["Month", "CO₂ (ppm)"], [
    [r["year"]+"-"+r["month"].zfill(2)+"-01", r["average"]] for r in months])
# Retain a path per cyclone, including the first and last fix. Use the
# reporting agency's wind when available, otherwise the US estimate.
storms = defaultdict(list)
for row in csv.reader((source / "storms.csv").open()):
    if row[7] != "TS" or int(row[6][:4]) < 1980:
        continue
    wind = row[10].strip() or row[23].strip()
    storms[row[0]].append((row[6], float(row[9]), float(row[8]), int(wind) if wind else None))
tracks = []
for sid, points in storms.items():
    peak = max((w or 0) for _,_,_,w in points)
    if peak < 34:
        continue
    path = " ".join(f"{round(((x+180)%360-180)*10)}/{round(y*10)}/{v or 0}" for j,(date,x,y,v) in enumerate(points)
                    if j in (0,len(points)-1) or date[11:13] in ("00","06","12","18") or v == peak)
    tracks.append([sid, points[0][0][:4], peak, path])
print(len(storms),len(tracks),sum(len(t[-1].split()) for t in tracks))
write("storms", ["Storm","Year","Wind","Path"], tracks)
