Borders of countries from [Natural Earth](https://www.naturalearthdata.com/), which is in the public domain: 1:50 million and 1:110 million, read on
31 December 2026 from https://github.com/nvkelso/natural-earth-vector, rounded to three decimals and with fewer columns. Kosovo has no ISO code there:
its `ISO_A3_EH` is `-99` and its `ADM0_A3` is `KOS`, while the example tables call it `XKX`.

The offline town list in `src/motion/towns.js` combines [Natural Earth
populated places](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson)
at 1:110 million and 1:10 million, in the public domain, retrieved 1 January 2027.
The finer file contains 7,342 records. We selected national capitals, places
with POP_MAX of at least one million and the Danish towns, with local and ASCII
spellings and the English name Copenhagen. The table stores longitude first,
rounded to four decimal places. For duplicate names we kept the larger city.
Use explicit coordinates for other towns or to disambiguate a name.

Three additional Danish locations (Horsens, Kolding and Randers) are from
[GeoNames](https://download.geonames.org/export/dump/DK.zip), features 2619771,
2618528 and 2615006, downloaded 1 January 2027 and rounded to four decimal
places under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The lake rings in `lakes.json` are Natural Earth 1:50 million
[physical lakes](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_lakes.geojson),
public domain, downloaded 1 January 2027. We retained features classified
as Lake and rounded to three decimal places. The globe uses a sphere of
mean radius 6371.0088 km. Distances and the local scale are approximate.
