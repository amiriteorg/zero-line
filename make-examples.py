"""Makes the example tables from Ember's yearly electricity data (CC BY 4.0). Run: python3 -I make-examples.py release_generation_yearly_global.csv"""
import csv, pathlib, sys

rows = list(csv.DictReader(open(sys.argv[1], encoding="utf-8")))
at = {(r["Area"], int(r["Year"]), r["Electricity source"]): r for r in rows}
out = pathlib.Path(__file__).parent / "examples"
SHARE, TWH, CO2 = "Share of generation (%)", "Generation (TWh)", "Emissions intensity (gCO2e/kWh)"


def number(area, year, source, field=SHARE, digits=1):
    row = at.get((area, year, source))
    return "" if row is None or row[field] == "" else f"{float(row[field]):.{digits}f}"


def table(name, head, body, **how):
    with open(out / name, "w", newline="", encoding=how.pop("encoding", "utf-8")) as file:
        write = csv.writer(file, lineterminator="\n", **how)
        write.writerows([head, *body])


some = ["Denmark", "Germany", "Spain", "United Kingdom", "Sweden", "Poland", "France", "Norway"]
europe = sorted({r["Area"] for r in rows if r["Continent"] == "Europe"})
now = [a for a in europe if number(a, 2025, "Wind and solar")]
eu = sorted({r["Area"] for r in rows if r["EU member"] == "True"})
code = {r["Area"]: r["ISO 3 code"] for r in rows}
table("wind-and-solar-by-year.csv", ["Year", *some], [[y, *(number(a, y, "Wind and solar") for a in some)] for y in range(2000, 2026)])
table("ten-years.csv", ["Country", "2015", "2025"], [[a, number(a, 2015, "Wind and solar"), number(a, 2025, "Wind and solar")] for a in eu])
kinds = ["Wind", "Solar", "Hydro", "Bioenergy", "Other renewables", "Nuclear", "Gas", "Coal", "Other fossil"]
table("mix-2025.csv", ["Country", *kinds], [[a, *(number(a, 2025, k) for k in kinds)] for a in some])
table("denmark-by-source.csv", ["Year", *[k for k in kinds if k != "Nuclear"]], [[y, *(number("Denmark", y, k, TWH, 2) for k in kinds if k != "Nuclear")] for y in range(2000, 2026)])
total = lambda a: at[(a, 2025, "Total generation")]
table("carbon.csv", ["Country", "Wind and solar, %", "CO2 per kWh, g", "Electricity made, TWh"], [[a, number(a, 2025, "Wind and solar"), f"{float(total(a)[CO2]):.0f}", f"{float(total(a)[TWH]):.1f}"] for a in now])
names = {"Czechia": "Czech Republic", "Bosnia Herzegovina": "Bosnia and Herzegovina", "United Kingdom": "UK", "North Macedonia": "Macedonia"}  # as people write them
table("map-of-europe.csv", ["Country", "Wind and solar, %"], [[names.get(a, a), number(a, 2025, "Wind and solar")] for a in now])
table("all-countries.csv", ["Country", "Code", "Wind and solar, %", "CO2 per kWh, g", *[str(y) for y in range(2000, 2026)]], [[a, code[a], number(a, 2025, "Wind and solar"), f"{float(total(a)[CO2]):.0f}", *(number(a, y, "Wind and solar") for y in range(2000, 2026))] for a in now])
comma = lambda v: v.replace(".", ",")
danish = lambda v: "" if v == "" else f"{float(v):,.1f}".replace(",", " ").replace(".", ",").replace(" ", ".")
with open(out / "from-a-danish-spreadsheet.csv", "w", encoding="cp1252", newline="") as file:  # semicolons, decimal commas, dots for thousands, dates, a title above and a note below
    file.write("Elproduktion i Danmark;;;\n;;;\nDato;Vind og sol (GWh);Al el (GWh);Andel\n")
    for y in range(2015, 2026):
        wind, every = (float(at[("Denmark", y, k)][TWH]) * 1000 for k in ("Wind and solar", "Total generation"))
        file.write(f"31-12-{y};{danish(str(wind))};{danish(str(every))};{comma(number('Denmark', y, 'Wind and solar'))} %\n")
    file.write(";;;\nKilde: Ember;;;\n")
