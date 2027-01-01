# The first six exhibits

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
  hundredths of a year. Compare five-year means in 1960–64 and 2020–24.
  Oman gained 40.9132 years among 105 economies with both series in all
  ten years. It also led all 215 with complete life expectancy endpoints.
  Mean income changed from $2,612 to $18,005 in constant 2015 US dollars.
* [ice.csv](https://noaadata.apps.nsidc.org/NOAA/G02135/north/daily/data/N_seaice_extent_daily_v4.0.csv)
  is Fetterer, F., Knowles, K., Meier, W. N., Savoie, M., Windnagel, A. K.
  & Stafford, T. (2025). Sea Ice Index (G02135, Version 4). National Snow
  and Ice Data Center. [DOI](https://doi.org/10.7265/a98x-0f50).
  Northern Hemisphere daily extent in millions of square kilometres from
  1988, with gaps left empty. Observations began in October 1978 at
  two-day intervals. Daily sampling began in 1987. Accessed 1 January 2027. The
  [data policy](https://nsidc.org/data/data-policies) directs users to the
  [dataset terms](https://nsidc.org/data/g02135/versions/4), which require
  citation and list no further restriction.
* [seats.html](https://www.europarl.europa.eu/meps/en/search/table)
  and the [separate roster, seats.xml](https://www.europarl.europa.eu/meps/en/full-list/xml)
  (served as JSON), © European Union 2027, European Parliament.
  [Reuse with attribution and source URL](https://www.europarl.europa.eu/legal-notice/en/).
  The [Chambers](https://www.europarl.europa.eu/plenary/en/hemicycle.html)
  link to the [Brussels plan](https://www.europarl.europa.eu/sedcms/pubfile/HEMICYCLE/PLAN_BRU.pdf)
  of 11 November and [Strasbourg plan](https://www.europarl.europa.eu/sedcms/pubfile/HEMICYCLE/PLAN_STR.pdf)
  of 14 December 2026. Both show the same political group order. Unattached
  members occupy different positions in the two plans. The diagram groups
  them last, like the [Parliament election results](https://results.elections.europa.eu/en/european-results/2024-2029/),
  whose identifying colours guided the palette. Adjacent reds and blues
  have different lightness. Counts are occupied seats. A majority here means
  359 of 717 occupied seats. The example combination is hypothetical.
* [flows.json](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_ti_eh?lang=en&time=2024&siec=E7000&unit=GWH)
  is Eurostat nrg_ti_eh, electricity imported by Italy in 2024, GWh.
  © European Union 2026, [CC BY 4.0](https://commission.europa.eu/legal-notice_en).
  Keep all positive individual partners. Arrows join national capitals
  from [Natural Earth](../../maps/README.md), public domain. They show
  trading direction, not the physical locations of transmission lines.
* [co2_mm_mlo.csv](https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_mm_mlo.csv)
  and [co2_annmean_mlo.csv](https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_annmean_mlo.csv)
  are NOAA Global Monitoring Laboratory atmospheric CO₂ trends, public
  domain, downloaded 1 January 2027. Credit to C. David Keeling, Scripps
  Institution of Oceanography, for March 1958 through April 1974. NOAA
  interpolates missing months and used Maunakea from December 2022 to
  4 July 2023 during the eruption interruption. The chart uses all 825
  monthly means through November 2026 and the official 2025 annual mean,
  427.35 parts per million.
