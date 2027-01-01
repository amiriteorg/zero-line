# The second gallery

Downloaded on 1 January 2027. Supply these original files to
`python3 scripts/seven-data.py out/seven`. Independently recount the downloads
with `python3 scripts/proof/sources.py out/seven`. The latter also reads a
second Parliament source. Neither program is required by the offline pages.

* [storms.csv](https://www.ncei.noaa.gov/data/international-best-track-archive-for-climate-stewardship-ibtracs/v04r01/access/csv/ibtracs.since1980.list.v04r01.csv)
  is NOAA NCEI IBTrACS v04r01 (Knapp et al., DOI 10.25921/82ty-9e16),
  public domain, including provisional records. We counted distinct IDs
  with a tropical fix (NATURE TS) at or above 34 knots since January 1980.
  Use WMO wind where reported and USA wind otherwise. Reporting periods
  differ across agencies. There are 4,103 tracks. Each row holds the ID,
  first tropical year, peak wind and ordered longitude/latitude/wind triples.
  Coordinates are tenths of a degree. A zero wind code means unavailable.
  Keep six-hour fixes, both ends and every peak. Paths are for orientation.
* [gdp.zip](https://api.worldbank.org/v2/en/indicator/NY.GDP.PCAP.KD?downloadformat=csv)
  and [life.zip](https://api.worldbank.org/v2/en/indicator/SP.DYN.LE00.IN?downloadformat=csv)
  are World Bank World Development Indicators, 16 December 2026,
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep every
  economy with a region and both measures in a year. Round to dollars and
  hundredths of a year. The largest absolute change between adjacent years
  in this intersection is 38.59 in the Central African Republic.
  The [indicator API](https://api.worldbank.org/v2/country/CAF/indicator/SP.DYN.LE00.IN?format=json&per_page=100)
  also reports 18.818 in 2022 and 57.408 in 2023. Treat this as a change
  in the published estimates. The figures alone cannot explain the jump.
* [ice.csv](https://noaadata.apps.nsidc.org/NOAA/G02135/north/daily/data/N_seaice_extent_daily_v4.0.csv)
  is Fetterer, F., Knowles, K., Meier, W. N., Savoie, M., Windnagel, A. K.
  & Stafford, T. (2025). Sea Ice Index (G02135, Version 4). National Snow
  and Ice Data Center. [DOI](https://doi.org/10.7265/a98x-0f50).
  Northern Hemisphere daily extent in millions of square kilometres from
  1988, with gaps left empty. Accessed 1 January 2027. The
  [data policy](https://nsidc.org/data/data-policies) directs users to the
  [dataset terms](https://nsidc.org/data/g02135/versions/4), which require
  citation and list no further restriction.
* [seats.html](https://www.europarl.europa.eu/meps/en/search/table)
  and the [separate roster, seats.xml](https://www.europarl.europa.eu/meps/en/full-list/xml)
  (served as JSON), © European Union 2027, European Parliament.
  [Reuse with attribution and source URL](https://www.europarl.europa.eu/legal-notice/en/).
  The nine counts are occupied seats in the table's column order.
  Left abbreviates The Left. No individual names are included.
* [flows.json](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_ti_eh?lang=en&time=2024&siec=E7000&unit=GWH)
  is Eurostat nrg_ti_eh, electricity imported by Italy in 2024, GWh.
  © European Union 2026, [CC BY 4.0](https://commission.europa.eu/legal-notice_en).
  Keep all positive individual partners. Arrows join national capitals
  from [Natural Earth](../../maps/README.md), public domain. They show
  trading direction, not the physical locations of transmission lines.
* Daylight is our geometric approximation at the Reykjavik latitude in
  [latitude.csv](../data/latitude.csv). Declination has amplitude 23.44°
  and maximum on day 172. The sun's centre must clear a level horizon.
  No refraction, terrain or twilight. Values rounded to 0.01 hour. CC0.
