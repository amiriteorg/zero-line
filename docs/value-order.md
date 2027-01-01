# Which marks can be compared?

Run `node --test tests/value-order.test.js`. For each comparison, the test
pairs observations from the input with coordinates or lengths from the
finished drawing at 390 and 1440 pixels. It ignores tooltips and internal
scale factors. The rail check covers every year. The SVG motion proof
also decodes the forty country traces using the printed zero and top ticks.

| Kind | What to compare and what can mislead |
| --- | --- |
| Climb | The old vertical offsets reversed the rail order. All curves now rise from one visible zero so a higher point means a larger value. |
| Lines | Higher points mean larger values on one vertical scale. Missing values break lines by default. |
| Area | The upper edge uses the line scale. Filled areas extend to zero. |
| Small multiples | Compare distance above each drawn zero. Independent panels label their own axes and warn that scales differ. |
| Bars | All tips use the same horizontal axis. A negative bar extends left. |
| Paired bars | Both bars in a pair start at the same zero as the other pairs. |
| Columns | Height is measured from the zero of each labelled panel. |
| Grouped columns | Adjacent bars share zero and the same units per pixel. |
| Stacked columns | Compare segment heights for parts and stack endpoints for totals. Positive and negative stacks grow apart. |
| Stacked bars | Segment lengths give shares of each row. Equal lengths can represent different absolute amounts. |
| Arrows | The two endpoints share a horizontal scale. Length is change, not the final amount. |
| Connected dots | The endpoints share one horizontal scale, including when observations are packed vertically. |
| Zero | Horizontal position is the value. Vertical displacement only prevents collisions. |
| Rank over time | First is at the top. Equal ranks share a height. Rank gaps do not measure gaps in the original values. |
| Waterfall | Compare lengths for changes and horizontal endpoints for running balances. Totals start at zero. |
| Population pyramid | The two drawn origins mirror one another. Equal lengths mean equal amounts. |
| Distribution | Compare bins by horizontal interval and count dots for frequency. Points inside a bin do not encode finer order. |
| Stream | Thickness gives amount or share. Comparing the upper edges alone compares cumulative levels. |
| Flow | Unequal node counts used to taper ribbons. A common thickness scale now covers both ends. |
| Year circle | Distance from the zero ring is linear in the value. Month-to-month steps interpolate radius and angle. |
| Circular bars | Compare radial length from the zero ring. Negative readings extend inward. |
| Scatter plot | Both position axes are labelled separately. Compare the same coordinate between points. |
| Parliament | Each occupied seat is one dot. The order of groups is the seating order. |
| Pie | A part is its angle out of one full turn. Slice position is categorical. |
| Ring | Compare angles or lengths along the same radius. Rounding can affect the sum of labels. |
| Lights | Count lights for shares to one part in a thousand. Rounding can produce ties. |
| Map of places | Symbol area gives amount unless the key names a threshold. The earthquake map uses two sizes for the groups below and above its cutoff. |
| Map of a place | Size encodes magnitude and colour distinguishes signs. Geography determines position. |
| Globe | Route width represents volume. The horizon can hide destinations, so a route list accompanies the view. |
| Map | Colour encodes the measure. Region area is geographic. |
| Reader table | Read the formatted cells. Sorting determines row position and rounding can hide small differences. |
