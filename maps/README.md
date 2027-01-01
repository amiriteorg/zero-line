Borders of countries from [Natural Earth](https://www.naturalearthdata.com/), which is in the public domain: 1:50 million and 1:110 million, read on
31 December 2026 from https://github.com/nvkelso/natural-earth-vector, rounded to three decimals and with fewer columns. Kosovo has no ISO code there:
its `ISO_A3_EH` is `-99` and its `ADM0_A3` is `KOS`, while the example tables call it `XKX`.

The offline town list in `src/motion/towns.js` uses names and coordinates from
[Natural Earth populated places, 1:110 million](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_populated_places_simple.geojson),
public domain, retrieved 1 January 2027. We selected large cities and several
European capitals and rounded longitude and latitude to four decimal places.
Provide coordinates for other places or to disambiguate a name.
