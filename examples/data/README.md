# Gallery data and headline checks

Files here are extracts, read on 1 January 2027. The gallery is built from these
files and the two existing Ember tables. No data service is used at run time.
The tests in `tests/collection.test.js` read the extracts independently of the
chart calculations and check the headlines in the HTML.

## World Development Indicators

The [World Bank API](https://api.worldbank.org/v2/) reported an update on
16 December 2026 for these extracts. The data are licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Each link below
identifies the indicator. For the rail series the Bank credits the International
Union of Railways (Railisa) and the OECD. The demographic series include UN
population estimates. The extracts retain the source precision. Display
values are rounded separately.

- [Life expectancy at birth](https://data.worldbank.org/indicator/SP.DYN.LE00.IN).
  `life.csv` contains six countries at decade intervals and in 2024.
  Sorting by years of life from high to low puts South Korea sixth in 1960
  (53.79756) and third in 2024 (83.62927). Japan led in 2024 at 84.03634.
  Subtracting the third value from the first gives 0.40707 years.
- [Population shares by sex and age](https://data.worldbank.org/indicator/SP.POP.80UP.FE.5Y).
  `japan.csv` uses Japan, 1960–2025, and codes `SP.POP.0004.MA.5Y` through
  `SP.POP.80UP.MA.5Y` and their FE equivalents. The denominator for each
  side is that sex’s total population. In 2025 the 80+ female share was
  13.02487194%, or 13% rounded to the nearest whole percentage point.
- [Rail passenger distance](https://data.worldbank.org/indicator/IS.RRS.PASG.KM).
  `rail.csv` covers four European countries from 1995 through 2020. UK
  passenger-kilometres in millions rose from 37,200 to 82,550.43 in 2019.
  Dividing gives 2.219 times the starting figure. The gallery divides
  the raw figures by 1,000 to show billions.
- [Total fertility rate](https://data.worldbank.org/indicator/SP.DYN.TFRT.IN).
  `births.csv` contains births per woman in five countries. The South
  Korean observations were 5.994 in 1960 and 0.748 in 2024.
- [Urban population share](https://data.worldbank.org/indicator/SP.URB.TOTL.IN.ZS).
  `cities.csv` contains the world series for 1960–2024. The first value
  over 50% is 50.4155% in 2007, up from 49.8728% in 2006. The rural
  share is the complement of the urban share.

## Temperature

[NASA GISS, GISTEMP v4, global land and ocean](https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv),
US government data in the public domain. The server dated the file
28 December 2026. `temperature.csv` keeps the calendar year column J-D
for the 146 complete years from 1880 through 2025. The maximum is
1.28 °C above the 1951–80 mean, in 2024. December 2026 was missing.

## Daylight

[Natural Earth populated places](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_populated_places_simple.geojson),
public domain, snapshot of 1 January 2027. `latitude.csv` keeps the latitudes
of five cities. For a level horizon and a solar declination of 23.44°,
the June solstice day length in hours is
`24 × acos(−tan(latitude) × tan(23.44°)) / π` with acos in radians.
Subtract from 24 for December. The estimates ignore refraction, elevation
and the radius of the sun. Reykjavík gives 20.466 hours in June. Nairobi
gives 11.926 hours in June and 12.074 in December.

## Electricity

[Ember, Yearly Electricity Data](https://ember-energy.org/data/yearly-electricity-data/),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), snapshot of
31 December 2026. The original extracts are one directory up.

- In `denmark-by-source.csv`, coal fell from 16.67 to 0.82 TWh, a drop
  of 15.85 TWh. Wind rose from 4.24 to 19.05 TWh, a gain of 14.81 TWh.
  The sum of the eight columns fell from 35.85 in 2000 to 33.18 in 2025.
  Other combines hydro, other renewables and other fossil generation.
- In `carbon.csv`, 591 divided by 36 gives 16.42 for Poland relative
  to Sweden. Sorting the 40 carbon intensities and averaging positions
  20 and 21 gives 236 grams of CO₂ per kilowatt-hour.
