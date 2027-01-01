# What to see first

* Storms. A mesh of luminous threads should make the still belt at the equator feel surprisingly empty.
* Income and life expectancy. Watch one country's exceptional detour through a crowd that mostly moves together.
* Arctic ice. A winter maximum and the distance between summer minima should be legible before the dates.
* Parliament. See how far even the largest group is from governing alone.
* Cross-border flows. Follow the thickest route to understand where the exchange is concentrated.
* Daylight. A single thin curve under a large number should make the length of a northern summer day feel tangible.

## Checks planned before drawing

Compare the globe with a great-circle distance and the flat data with projected polygon areas at eight bearings, including the seam and the poles. Check mouse, touch and keyboard movement, motion preference, frame intervals, rotated exports, local scale and the zoom limit. Read back GPX time and GeoJSON geometry.

Inspect the plotted observations on both sides of a missing year, the fitted equation and reference coordinates. Count every seat and the majority split. Test incomplete wholes and check the zero radius in positive and signed series. Read the popup order, value format, small chart and accessible text after keyboard and pointer input. Follow safe link targets in the markup. Decode GIF frames and compare a selected still. Recount each gallery file independently of the drawing code, check all first suggestions, compare final labels against headings, inspect both themes across widths and engines, measure built bytes and plant faults in disposable copies.

## What the finished pictures show

* **Storms** leave a dark, almost empty strip across the Pacific, even on a phone. Turning uses a shorter path in each storm’s peak wind colour. At rest the colours follow the recorded fixes.
* **Income** needs both ends of the jump to remain visible when the clock stops in 2024. The blue line connects the two labelled estimates, with smaller grey points behind them. The estimates alone cannot explain the jump.
* **Ice** is easiest to compare on the lower left. The 2012 low is marked there. The winters on the far side of the zero ring form a tighter band.
* **Seats** need a gap around each dot at phone width. The central aisle makes it possible to see how far the largest group falls short of a majority.
* **Electricity** shows two similarly heavy routes. Keeping the map still as the arrows grow makes their origins easier to follow.
* **Daylight** lets the number take most of the headline space. The same number at the peak of the thin line connects it to the longest day.

## Repeating the checks

Run `node scripts/gallery.mjs`, `npm run build` and `npm test -- --test-concurrency=1`.
Run the following browser checks one at a time with `node scripts/proof/NAME.mjs`.
Choose the engine with `ZERO_LINE_BROWSER=chrome`, `firefox` or `webkit`.
Set `FIREFOX_PATH` to an available Firefox executable when needed.

| Name | Observations |
| --- | --- |
| atlas | SVG layers, signed points, paths, keyboard, touch where supported, GPX, GeoJSON, offline reader and rotation rate in Chrome |
| marks | Place details by touch where supported, mouse and keyboard, dismissal and dragging |
| seven | Calendar gaps, guides, names, whole checks, seats, circles, link safety, selected fields, decoded GIF and still |
| exhibits | Six editable links, labels, dot count, dimensions and both themes at three widths. Chrome also emulates reduced motion. |
| storms | Chrome canvas paints on the full storm dataset, at desktop width and with 4× CPU slowdown at 390 pixels |
| first | Existing first choices for the supplied tables |
| gallery and gallery-views | Original gallery geometry, navigation and editing |

The [source instructions](../examples/seven/README.md) describe the separate recount.
The rotation timings count canvas repaints during a drag. A slowed desktop browser cannot measure performance on physical phone hardware.
