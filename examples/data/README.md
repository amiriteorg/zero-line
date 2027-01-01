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
  The gallery uses `oecd.csv`, the 38 current members of the OECD, with observations
  for 1961, each decade from 1970 to 2020 and 2024. Israel has no 1960 value.
  Ranking the full-precision values puts South Korea 36th in 1961
  (54.47685366 years) and sixth in 2024 (83.62926829). The three highest in
  2024 were Switzerland (84.40731707), Sweden (84.06341463) and Japan
  (84.03634146). The spread is 0.37097561 years. Chart data keep five decimals.

  The earlier `life.csv` contains six countries at decade intervals and in 2024.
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
  `fertility.csv` includes the 216 countries and territories with both a 1960
  and a 2024 value. We excluded World Bank aggregates and the West Bank and
  Gaza, which lacks an observation for one of the years. In 215 of the 216
  pairs the latter value is smaller. South Korea went from 5.994 to 0.748
  births per woman. `births.csv` retains the five earlier examples.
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

## Earthquakes

The [USGS earthquake catalogue](https://earthquake.usgs.gov/fdsnws/event/1/query?format=csv&starttime=1900-01-01&endtime=2027-01-01&minmagnitude=8&eventtype=earthquake&orderby=magnitude)
is US government data in the public domain. The 1 January 2027 extract
in `earthquakes.csv` retains origin time in UTC, latitude, longitude, magnitude
and catalogue ID. We queried earthquakes of magnitude 8 or greater from
1 January 1900 up to 1 January 2027. The 100 returned events span 1903–2025.
Their coordinates trace the boundary of the Pacific. Five reached magnitude 9
or greater, in 1952, 1960, 1964, 2004 and 2011. Sorting all magnitudes and
averaging the 50th and 51st yields 8.135. The largest was 9.5 on 22 May 1960.
The map and distribution identify events by UTC date and minute. The largest
event carries the place and date instead. USGS lists catalogue entry
`official19600522191120_30` as the Great Chilean Earthquake at Valdivia.
Bins include their lower limit and exclude their upper limit.

## Earlier daylight example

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
