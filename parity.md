# Coverage for article writers

Datawrapper's help is the longest list we know of what people do with a chart program. This page goes through all 638 lines of the index of
[their documentation](https://www.datawrapper.de/docs), as it was on 31 December 2026, in order, and says what Zero Line can do. The titles are
theirs. Headings, introductions and articles are in the list too, and marked. We only read the index for this, not each page. Zero Line has nothing to do with Datawrapper.

A **can** entry covers the task in the evidence column. The named check shows
the supported case. **Partly** means a limitation affects the task.
**Cannot** means the editor lacks it, including deliberate exclusions such as
tracking and dual axes. **Does not apply** covers index material, advice,
accounts, plans and team administration. These counts describe the index. They do not measure a percentage of either product.

- **can** 192
- **partly** 125
- **cannot** 132
- **does not apply** 189

## Next ten gaps for a weekly article

Rank reflects how often a task recurs and how easily a mistake can change what a reader sees.

1. Include a source link for an individual observation.
2. Let the writer choose a scatter axis range and logarithmic scale.
3. Put section headings between groups of bars.
4. Normalize vertical stacks to 100 percent.
5. Display dates using a chosen pattern.
6. Let writers position and resize the inset map.
7. Combine nearby place symbols and show each member on inspection.
8. Set column widths in a reader table.
9. Disable sorting for specific table columns.
10. Add miniature columns inside a table.

## Recent changes

Writers can now set the fields and precision for an inspected mark, pin
scatter labels and remove regions before fitting the map. See
`tests/inspect.test.js`, `tests/scatter-time.test.js` and `tests/atlas.test.js`.

## Previous ten

Writers can now choose series and focus, set field formats, group small categories,
order bars and columns, add uncertainty whiskers, move regional labels with
values, highlight categories, compare bars with a target or mean, group table
headings and inspect a distribution before plotting. See `tests/desk.test.js`
and `scripts/proof/desk.mjs` for the supported cases.

## Inventory

| Line | Title | Status | Scope and evidence |
| ---: | --- | --- | --- |
| 1 | ## accessibility | does not apply | Section heading |
| 2 | Section introduction | does not apply | Introduction to the section |
| 3 | Creating accessible visualizations | can | Description, keyboard access and a complete data table (`scripts/proof/job9.mjs`) |
| 4 | Accessible visualizations | can | Description, keyboard access and a complete data table (`scripts/proof/job9.mjs`) |
| 5 | How we make sure our visualizations are accessible | partly | Automated checks cover selected issues only |
| 6 | Alternativ descriptions (alt text) | can | Suggest and edit the chart description (`scripts/proof/job9.mjs`) |
| 7 | How to write good alternative descriptions for your data visualizations | can | Suggest and edit the chart description (`scripts/proof/job9.mjs`) |
| 8 | Dynamic font scaling | can | Reflow at twice the root font size (`scripts/proof/job9.mjs`) |
| 9 | How to let readers increase the font size in visualizations | can | Reflow at twice the root font size (`scripts/proof/job9.mjs`) |
| 10 | Color contrast requirements | can | Measure label and mark contrast (`scripts/proof/job9.mjs`) |
| 11 | Blog Why the WCAG contrast requirements are flawed | does not apply | Editorial advice or personal accounts |
| 12 | Designing for colorblindness | partly | Checks and repairs selected chart colours |
| 13 | Datawrapper’s colorblind check | can | Report confusable colours and repair them (`scripts/proof/job9.mjs`) |
| 14 | How to use Datawrapper’s automatic colorblind check | can | Report confusable colours and repair them (`scripts/proof/job9.mjs`) |
| 15 | What colorblind readers see | cannot | No simulated reader preview |
| 16 | Blog Red, green & brown, pink, turquoise & grey, purple & blue: How red-blind and green-blind people perceive them. | does not apply | Editorial advice or personal accounts |
| 17 | Do's and dont's when designing for colorblind readers | does not apply | Editorial advice or personal accounts |
| 18 | Blog How to ensure red-/green-/blue-blind readers can read your data visualizations. | does not apply | Editorial advice or personal accounts |
| 19 | Colorblindness experiences | does not apply | Editorial advice or personal accounts |
| 20 | Blog Ten people on what it's like to be colorblind | does not apply | Editorial advice or personal accounts |
| 21 | ## annotations-interactivity | does not apply | Section heading |
| 22 | Section introduction | does not apply | Introduction to the section |
| 23 | Annotations | can | Add several data notes with a numbered list on narrow charts (`scripts/proof/job5.mjs`) |
| 24 | Text annotations | can | Add several data notes with a numbered list on narrow charts (`scripts/proof/job5.mjs`) |
| 25 | How to create text annotations | can | Add several data notes with a numbered list on narrow charts (`scripts/proof/job5.mjs`) |
| 26 | Aligned annotations | partly | Anchored to a point only |
| 27 | How to align annotations to a chart grid | partly | Anchored to a point only |
| 28 | Moving the title into the chart | cannot | Title stays above the plot |
| 29 | Blog A weekly chart about integrating the title into the chart by using the annotation feature | does not apply | Editorial advice or personal accounts |
| 30 | Text in data visualizations | can | Title, note and comparison labels (`scripts/proof/job5.mjs`) |
| 31 | Blog Title, descriptions, annotations: how to make your data visualizations easier to read | does not apply | Editorial advice or personal accounts |
| 32 | Fix my chart: Map annotations | cannot | No map callouts |
| 33 | Blog An advice column for all your data visualization questions | does not apply | Editorial advice or personal accounts |
| 34 | Range highlights & reference lines | can | Move a band and reference line (`scripts/proof/job5.mjs`) |
| 35 | How to create range highlights and reference lines | can | Move a band and reference line (`scripts/proof/job5.mjs`) |
| 36 | Tooltips | can | Line readout by pointer or touch (`scripts/proof/job8.mjs`) |
| 37 | How to create tooltips | can | Line readout by pointer or touch (`scripts/proof/job8.mjs`) |
| 38 | Customizing tooltips | can | Choose fields, order and decimal places (`tests/inspect.test.js`, `scripts/proof/seven.mjs`) |
| 39 | How to customize tooltips | can | Choose fields, order and decimal places (`tests/inspect.test.js`, `scripts/proof/seven.mjs`) |
| 40 | Charts in tooltips | can | Add a line or bars for the selected series history (`tests/inspect.test.js`, `scripts/proof/seven.mjs`) |
| 41 | How to add charts to tooltips | can | Add a line or bars for the selected series history (`tests/inspect.test.js`, `scripts/proof/seven.mjs`) |
| 42 | Missing data in tooltips | partly | Missing values get a dash only |
| 43 | How to deal with missing data in tooltips | partly | Missing values get a dash only |
| 44 | Advanced ways to add interactivity | partly | Search, sort and inspection only |
| 45 | HTML & CSS | cannot | No custom markup in chart fields |
| 46 | How to use HTML & CSS in Datawrapper | cannot | No custom markup in chart fields |
| 47 | Inserting images | cannot | No image insertion |
| 48 | How to insert images almost anywhere | cannot | No image insertion |
| 49 | Tabs & drop-downs | cannot | No reader-controlled view switch |
| 50 | How to add tabs and drop-downs to your visualizations | cannot | No reader-controlled view switch |
| 51 | Tab & drop-down alternatives | partly | Small multiples and searchable tables |
| 52 | Alternatives to tabs and drop-down menus in your visualizations | partly | Small multiples and searchable tables |
| 53 | Disclosure widgets | cannot | No reader disclosure control |
| 54 | How to add a disclosure widget to show and hide details | cannot | No reader disclosure control |
| 55 | Anchor links | cannot | No authored hyperlinks |
| 56 | How to add anchor links in Datawrapper visualizations | cannot | No authored hyperlinks |
| 57 | Inserting links | can | Web links on the title, subtitle and notes (`tests/inspect.test.js`, `scripts/proof/seven.mjs`) |
| 58 | How to insert links in Datawrapper visualizations | can | Web links on the title, subtitle and notes (`tests/inspect.test.js`, `scripts/proof/seven.mjs`) |
| 59 | External tooltips | cannot | Readouts confined to the chart |
| 60 | How to create external tooltips | cannot | Readouts confined to the chart |
| 61 | Fixing tooltips in older choropleth and symbol maps | does not apply | Legacy files from another product |
| 62 | How to fix tooltips in older choropleth and symbol maps | does not apply | Legacy files from another product |
| 63 | ## bar-charts | does not apply | Section heading |
| 64 | Section introduction | does not apply | Introduction to the section |
| 65 | Bar chart | can | Ranked horizontal bars (`scripts/proof/job3.mjs`) |
| 66 | Show more examples | does not apply | Navigation or illustration |
| 67 | Edit | does not apply | Navigation or illustration |
| 68 | Stacked bar chart | can | Normalised horizontal stacks (`scripts/proof/job3.mjs`) |
| 69 | Grouped bar chart | can | Paired bars per category (`scripts/proof/job3.mjs`) |
| 70 | Split bar chart | partly | Mirrored age bands only |
| 71 | Split bars as population pyramid | can | Mirror age bands by sex and follow them through time (`tests/kinds.test.js`) |
| 72 | Bullet bar chart | partly | Target line without range bands |
| 73 | How to create a bar chart | can | Ranked horizontal bars (`scripts/proof/job3.mjs`) |
| 74 | How to create a grouped bar chart | can | Paired bars per category (`scripts/proof/job3.mjs`) |
| 75 | How to create a bullet bar chart | partly | Target line without range bands |
| 76 | How to create a stacked bar chart | can | Normalised horizontal stacks (`scripts/proof/job3.mjs`) |
| 77 | How to create a split bar chart | partly | Mirrored age bands only |
| 78 | Population pyramid | can | Mirror age bands by sex and follow them through time (`tests/kinds.test.js`) |
| 79 | How to create a population pyramid | can | Mirror age bands by sex and follow them through time (`tests/kinds.test.js`) |
| 80 | Styling | does not apply | Subsection heading |
| 81 | Confidence intervals | can | Draw whiskers from lower and upper columns (`tests/desk.test.js`) |
| 82 | How to show confidence intervals in Datawrapper bar charts | can | Draw whiskers from lower and upper columns (`tests/desk.test.js`) |
| 83 | Grouping bars | partly | Paired values only, no section headers |
| 84 | How to group bars in a bar chart | partly | Paired values only, no section headers |
| 85 | Overlays | partly | Whiskers on both kinds and one guide on bars |
| 86 | How to add overlays to bar charts and column charts | partly | Whiskers on both kinds and one guide on bars |
| 87 | ## choropleth-symbol-maps | does not apply | Section heading |
| 88 | Section introduction | does not apply | Introduction to the section |
| 89 | Choropleth map | can | Regional values mapped to fills (`scripts/proof/job7.mjs`) |
| 90 | Show more examples | does not apply | Navigation or illustration |
| 91 | Edit | does not apply | Navigation or illustration |
| 92 | Symbol map | can | Scale place circles by area from coordinates or a town list (`tests/kinds.test.js`) |
| 93 | Symbol map with arrows | can | From and To columns produce weighted great-circle arrows (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 94 | Choropleth maps | can | Regional values mapped to fills (`scripts/proof/job7.mjs`) |
| 95 | How to create a choropleth map | can | Regional values mapped to fills (`scripts/proof/job7.mjs`) |
| 96 | Dos and don’ts for choropleth maps | partly | Area-preserving projection and missing-data hatch |
| 97 | Blog When to use them and how to design them better | does not apply | Editorial advice or personal accounts |
| 98 | Symbols on choropleth maps | can | Symbols above a country fill driven by the same value (`tests/atlas.test.js`) |
| 99 | How to show symbols on choropleth maps | can | Symbols above a country fill driven by the same value (`tests/atlas.test.js`) |
| 100 | Pattern overlay | partly | Hatching only for missing values |
| 101 | How to add a pattern overlay to choropleth maps | partly | Hatching only for missing values |
| 102 | Live-updating choropleth map | cannot | No live map feeds |
| 103 | How to create a live-updating choropleth map | cannot | No live map feeds |
| 104 | Symbol maps | can | Scale place circles by area from coordinates or a town list (`tests/kinds.test.js`) |
| 105 | How to create a symbol map | can | Scale place circles by area from coordinates or a town list (`tests/kinds.test.js`) |
| 106 | Arrow map | can | From and To columns produce weighted great-circle arrows (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 107 | How to create an arrow map | can | From and To columns produce weighted great-circle arrows (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 108 | Grouping nearby symbols | cannot | No clustering or cluster tooltips |
| 109 | How to group nearby symbols | cannot | No clustering or cluster tooltips |
| 110 | Tooltips for grouped symbols | cannot | No clustering or cluster tooltips |
| 111 | How to create tooltips for grouped symbols | cannot | No clustering or cluster tooltips |
| 112 | Live-updating symbol map | cannot | No live map feeds |
| 113 | How to create a live-updating symbol map | cannot | No live map feeds |
| 114 | Negative values | can | Symbol area follows magnitude with a separate sign key (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 115 | How to show negative values in symbol maps | can | Symbol area follows magnitude with a separate sign key (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 116 | Styling | does not apply | Subsection heading |
| 117 | Map labels | can | Label regions automatically where names fit (`scripts/proof/job7.mjs`) |
| 118 | How to add map labels | can | Label regions automatically where names fit (`scripts/proof/job7.mjs`) |
| 119 | Label and value | can | Move selected region names with their values (`tests/desk.test.js`) |
| 120 | How to display both label and value on choropleth maps | can | Move selected region names with their values (`tests/desk.test.js`) |
| 121 | Interpolations | partly | Quantiles and thresholds only |
| 122 | Blog Quantiles, natural, custom – which option is the best for your map? | does not apply | Editorial advice or personal accounts |
| 123 | Stepped color scales | can | Custom breaks update fills and key (`scripts/proof/job7.mjs`) |
| 124 | How to customize stepped color scales | can | Custom breaks update fills and key (`scripts/proof/job7.mjs`) |
| 125 | Color legend | partly | Automatic key, editable thresholds only |
| 126 | How to customize your color legend | partly | Automatic key, editable thresholds only |
| 127 | Basemap & data | does not apply | Subsection heading |
| 128 | Custom maps | can | Import polygon GeoJSON (`scripts/proof/job7.mjs`) |
| 129 | How to upload your own map | can | Import polygon GeoJSON (`scripts/proof/job7.mjs`) |
| 130 | Map projections | partly | Globe, local flat view and regional projections with fixed choices |
| 131 | Map projections used in Datawrapper maps | partly | Globe, local flat view and regional projections with fixed choices |
| 132 | Custom basemaps | partly | Replace borders with one polygon layer |
| 133 | How to create a custom basemap with different borders or multiple layers | partly | Replace borders with one polygon layer |
| 134 | Hiding regions | can | Omit named areas and refit the remaining regions (`tests/atlas.test.js`) |
| 135 | How to hide regions on a map | can | Omit named areas and refit the remaining regions (`tests/atlas.test.js`) |
| 136 | How to use your own language/spellings for region names | partly | Resolve input aliases only |
| 137 | Geocoding | partly | Offline place names and coordinates, no street addresses |
| 138 | How to make sure symbols appear in the correct location when you upload place names/addresses | partly | Offline place names and coordinates, no street addresses |
| 139 | Connecting to Google Sheets | cannot | No remote spreadsheet connection |
| 140 | How to connect your choropleth map to Google Sheets | cannot | No remote spreadsheet connection |
| 141 | ZIP codes | cannot | No postal boundary lookup |
| 142 | How to work with ZIP codes | cannot | No postal boundary lookup |
| 143 | ## colors | does not apply | Section heading |
| 144 | Section introduction | does not apply | Introduction to the section |
| 145 | Picking colors | can | Pick and correct line colours (`scripts/proof/job9.mjs`) |
| 146 | How to pick colors in Datawrapper | can | Pick and correct line colours (`scripts/proof/job9.mjs`) |
| 147 | Choosing colors for data visualization | partly | Contrast advice only |
| 148 | Blog A first overview with the most important do's and dont's | does not apply | Editorial advice or personal accounts |
| 149 | Beautiful colors | does not apply | Editorial advice or personal accounts |
| 150 | Blog How to pick more good-looking colors for your data visualizations | does not apply | Editorial advice or personal accounts |
| 151 | Gradients | partly | Fixed table heat scale |
| 152 | Color palette tool | cannot | No palette editor |
| 153 | How to use the color palette tool | cannot | No palette editor |
| 154 | Stepped color scales | can | Custom breaks update fills and key (`scripts/proof/job7.mjs`) |
| 155 | How to customize stepped color scales | can | Custom breaks update fills and key (`scripts/proof/job7.mjs`) |
| 156 | Interpolations | partly | Quantiles and thresholds only |
| 157 | Blog Quantiles, natural, custom – which option is the best for your map? | does not apply | Editorial advice or personal accounts |
| 158 | Sequential vs. diverging color scales | partly | Sequential map colours only |
| 159 | Blog When to use which one | does not apply | Editorial advice or personal accounts |
| 160 | Classed vs. unclassed color scales | partly | Map breaks and continuous table shading |
| 161 | Quantitative vs. qualitative color scales | partly | Numeric map and series colours are fixed by type |
| 162 | Color key | can | Automatic keys for stacks (`scripts/proof/job3.mjs`) |
| 163 | Color legend | partly | Automatic key, editable thresholds only |
| 164 | How to customize your color legend | partly | Automatic key, editable thresholds only |
| 165 | Title as color key | can | Colour a series name in the heading after checking contrast (`tests/inspect.test.js`, `scripts/proof/seven.mjs`) |
| 166 | How to turn your title into a color key | can | Colour a series name in the heading after checking contrast (`tests/inspect.test.js`, `scripts/proof/seven.mjs`) |
| 167 | Custom color key with HTML | cannot | No custom key markup |
| 168 | How to create a custom color key | cannot | No custom key markup |
| 169 | Color keys | can | Automatic keys for stacks (`scripts/proof/job3.mjs`) |
| 170 | Blog How to design useful (and fun!) color keys | does not apply | Editorial advice or personal accounts |
| 171 | Reminding readers of colors | can | Labels reuse line colours (`scripts/proof/job2.mjs`) |
| 172 | Blog Tooltips, annotations, colorkeys | does not apply | Editorial advice or personal accounts |
| 173 | Advanced guides | does not apply | Subsection heading |
| 174 | 10 ways to use fewer colors | can | Highlight one among 25 series (`tests/editor.test.js`) |
| 175 | Blog How to not overwhelm readers with >10 colors | does not apply | Editorial advice or personal accounts |
| 176 | Colors for data vis style guides | cannot | No saved colour guides |
| 177 | Blog A (very!) detailed guide. This is our longest blog post on the topic. | does not apply | Editorial advice or personal accounts |
| 178 | Colors for gender data | partly | Manual line colours only |
| 179 | Blog Alternatives to pink and blue, with lots of examples | does not apply | Editorial advice or personal accounts |
| 180 | Colors for political parties | partly | Manual line colours only |
| 181 | Blog An essential guide for election reporting, with lots of examples | does not apply | Editorial advice or personal accounts |
| 182 | Emphasizing with colors | can | Highlight one line and mute the rest (`scripts/proof/job2.mjs`) |
| 183 | Blog How to use color to highlight what you want readers to see | does not apply | Editorial advice or personal accounts |
| 184 | Colors for race, ethnicity, and world regions | partly | Manual line colours only |
| 185 | Blog How not to make people uncomfortable, with lots of examples | does not apply | Editorial advice or personal accounts |
| 186 | Color scales | can | Round, equal-count and custom classes (`scripts/proof/job7.mjs`) |
| 187 | Blog An overview of sequential vs. diverging, classed vs. unclassed, and quantiative vs. qualitative | does not apply | Editorial advice or personal accounts |
| 188 | Tools for picking colors | partly | Line colour picker only |
| 189 | Blog A collection of tools that help you deal with color gradients and categorical colors | does not apply | Editorial advice or personal accounts |
| 190 | Creating color palettes | cannot | No palette editor |
| 191 | Blog Tools and approaches for finding, coming up with, and extending a color palette | does not apply | Editorial advice or personal accounts |
| 192 | ## column-charts | does not apply | Section heading |
| 193 | Section introduction | does not apply | Introduction to the section |
| 194 | Column chart | can | Single series columns with localised axis ticks (`tests/numbers.test.js`) |
| 195 | Show more examples | does not apply | Navigation or illustration |
| 196 | Edit | does not apply | Navigation or illustration |
| 197 | Stacked column chart | can | Vertical stacks by year (`scripts/proof/job3.mjs`) |
| 198 | Stacked columns to 100% | cannot | No automatic vertical normalisation |
| 199 | Multiple columns | can | Group series side by side with a slot for each value (`scripts/proof/job3.mjs`) |
| 200 | Grouped columns | can | Group series side by side with a slot for each value (`scripts/proof/job3.mjs`) |
| 201 | Column chart with comparison columns | cannot | No special comparison overlay |
| 202 | How to create a column chart | can | Single series columns with localised axis ticks (`tests/numbers.test.js`) |
| 203 | Grouped column chart | can | Group series side by side with a slot for each value (`scripts/proof/job3.mjs`) |
| 204 | How to create a grouped column chart | can | Group series side by side with a slot for each value (`scripts/proof/job3.mjs`) |
| 205 | Multiple column chart | can | Group series side by side with a slot for each value (`scripts/proof/job3.mjs`) |
| 206 | How to create a multiple column chart | can | Group series side by side with a slot for each value (`scripts/proof/job3.mjs`) |
| 207 | How to create a stacked column chart | can | Vertical stacks by year (`scripts/proof/job3.mjs`) |
| 208 | Dos and don’ts for stacked column charts | partly | Zero baseline, no editorial review |
| 209 | Blog What to consider when creating stacked column charts | does not apply | Editorial advice or personal accounts |
| 210 | Styling | does not apply | Subsection heading |
| 211 | Confidence intervals | can | Draw whiskers from lower and upper columns (`tests/desk.test.js`) |
| 212 | How to show confidence intervals in Datawrapper column charts | can | Draw whiskers from lower and upper columns (`tests/desk.test.js`) |
| 213 | No y-axis truncation | can | Bars and stacks start at zero (`scripts/proof/job3.mjs`) |
| 214 | Why our column and bar charts start at zero (or below) | can | Bars and stacks start at zero (`scripts/proof/job3.mjs`) |
| 215 | Overlays | partly | Whiskers on both kinds and one guide on bars |
| 216 | How to add overlays to bar charts and column charts | partly | Whiskers on both kinds and one guide on bars |
| 217 | ## displaying-data | does not apply | Section heading |
| 218 | Section introduction | does not apply | Introduction to the section |
| 219 | Modifying your data | can | Correct cells and retain the original (`scripts/proof/job1.mjs`) |
| 220 | Changing your data | can | Correct cells and retain the original (`scripts/proof/job1.mjs`) |
| 221 | How & where to change your data in Datawrapper | can | Correct cells and retain the original (`scripts/proof/job1.mjs`) |
| 222 | Changing, correcting & deleting data | can | Edit cells or remove rows and columns before publication (`scripts/proof/job1.mjs`) |
| 223 | How to change, correct & delete data in step 2 | can | Edit cells or remove rows and columns before publication (`scripts/proof/job1.mjs`) |
| 224 | Transposing a dataset | can | Swap rows and columns (`scripts/proof/job1.mjs`) |
| 225 | How (and why) to transpose a dataset | can | Swap rows and columns (`scripts/proof/job1.mjs`) |
| 226 | Calculating in added columns | can | Add a difference or share column that updates after correction (`scripts/proof/job1.mjs`) |
| 227 | How to calculate in added columns | can | Add a difference or share column that updates after correction (`scripts/proof/job1.mjs`) |
| 228 | Histogram (min, max, median, mean) | can | Plot individual observations and inspect extremes, mean and median (`tests/desk.test.js`) |
| 229 | How to read a histogram, min, max, median & mean | can | Plot individual observations and inspect extremes, mean and median (`tests/desk.test.js`) |
| 230 | Formatting & displaying your data | does not apply | Subsection heading |
| 231 | Output locale | can | Set output language and punctuation (`tests/choices.test.js`) |
| 232 | How to set the output locale | can | Set output language and punctuation (`tests/choices.test.js`) |
| 233 | Working with dates | can | Recognise slash dates, months and quarters (`tests/import.test.js`) |
| 234 | How to work with dates in line charts, area charts, and scatter plots | partly | Elapsed time in lines and areas only |
| 235 | Date formats to display | partly | Automatic date labels, no custom patterns |
| 236 | Date formats you can display in Datawrapper | partly | Automatic date labels, no custom patterns |
| 237 | Number formats in Datawrapper | can | Group digits and preserve column precision (`tests/numbers.test.js`) |
| 238 | Number formats you can display in Datawrapper | can | Group digits and preserve column precision (`tests/numbers.test.js`) |
| 239 | Superscript, subscript, footnotes | partly | Separate plain-text footnote without superscript or subscript (`scripts/proof/job10.mjs`) |
| 240 | How to use superscript, subscript, and footnotes in Datawrapper | partly | Separate plain-text footnote without superscript or subscript (`scripts/proof/job10.mjs`) |
| 241 | Frequently asked questions | does not apply | Subsection heading |
| 242 | My chart looks weird. More like art. | can | Swap rows and columns (`scripts/proof/job1.mjs`) |
| 243 | Copy link to this question | does not apply | Navigation or illustration |
| 244 | Does it look like this? | does not apply | Navigation or illustration |
| 245 | Illustration record | does not apply | Navigation or illustration |
| 246 | Transpose instructions | can | Swap rows and columns (`scripts/proof/job1.mjs`) |
| 247 | guide on transposing. | can | Swap rows and columns (`scripts/proof/job1.mjs`) |
| 248 | ## dot-plots | does not apply | Section heading |
| 249 | Section introduction | does not apply | Introduction to the section |
| 250 | Dot plot | can | Paired dots, ranges and directional arrows (`scripts/proof/job4.mjs`) |
| 251 | Show more examples | does not apply | Navigation or illustration |
| 252 | Edit | does not apply | Navigation or illustration |
| 253 | Range plot | can | Paired dots, ranges and directional arrows (`scripts/proof/job4.mjs`) |
| 254 | Arrow plot | can | Paired dots, ranges and directional arrows (`scripts/proof/job4.mjs`) |
| 255 | How to create a dot plot | can | Paired dots, ranges and directional arrows (`scripts/proof/job4.mjs`) |
| 256 | How to create a range plot | can | Paired dots, ranges and directional arrows (`scripts/proof/job4.mjs`) |
| 257 | How to create an arrow plot | can | Paired dots, ranges and directional arrows (`scripts/proof/job4.mjs`) |
| 258 | ## dual-axis-waterfall-charts | does not apply | Section heading |
| 259 | Section introduction | does not apply | Introduction to the section |
| 260 | Dual-axis chart combining line and area | cannot | One scale by design |
| 261 | Show more examples | does not apply | Navigation or illustration |
| 262 | Edit | does not apply | Navigation or illustration |
| 263 | Dual-axis chart combining lines and columns | cannot | One scale by design |
| 264 | Dual-axis chart combining line and stacked columns | cannot | One scale by design |
| 265 | Waterfall chart | can | Show additions and subtractions and check a closing balance (`tests/kinds.test.js`) |
| 266 | Waterfall chart with subtotal | can | Detect running totals at any step and confirm ambiguous rows at import (`tests/kinds.test.js`) |
| 267 | Dual-axis charts | cannot | One scale by design |
| 268 | Dual-axis chart | cannot | One scale by design |
| 269 | How to create a dual-axis chart | cannot | One scale by design |
| 270 | Dos and don’ts for dual-axis charts | cannot | One scale by design |
| 271 | Blog When to use them (and when not!) and how to design them better | does not apply | Editorial advice or personal accounts |
| 272 | Waterfall charts | can | Show additions and subtractions and check a closing balance (`tests/kinds.test.js`) |
| 273 | How to create a waterfall chart | can | Show additions and subtractions and check a closing balance (`tests/kinds.test.js`) |
| 274 | Dos and don’ts for waterfall charts | partly | Validate a closing total, no editorial guidance |
| 275 | Blog When to use them and how to design them better | does not apply | Editorial advice or personal accounts |
| 276 | ## embedding-charts | does not apply | Section heading |
| 277 | Section introduction | does not apply | Introduction to the section |
| 278 | Changing the size | can | Article redraws at its container width (`scripts/proof/job8.mjs`) |
| 279 | How to change the size of your embedded visualizations | can | Article redraws at its container width (`scripts/proof/job8.mjs`) |
| 280 | Dark mode | can | Follows reader colour scheme (`scripts/proof/job8.mjs`) |
| 281 | How to enable Dark mode in embedded visualizations | can | Follows reader colour scheme (`scripts/proof/job8.mjs`) |
| 282 | Embedding on different platforms | does not apply | Subsection heading |
| 283 | PowerPoint (interactive) | cannot | No presentation add-in |
| 284 | How to embed interactive visualizations in PowerPoint | cannot | No presentation add-in |
| 285 | PowerPoint (static) | partly | Static PNG available, slide integration untested |
| 286 | How to embed visualizations in PowerPoint presentations | partly | Static PNG available, slide integration untested |
| 287 | Script embed | can | Standalone script and fallback drawing (`scripts/proof/job8.mjs`) |
| 288 | Developer How to embed your visualizations as web components | cannot | No custom element |
| 289 | Medium articles | partly | Image upload possible, embeds unverified |
| 290 | How to embed visualizations in Medium articles | partly | Image upload possible, embeds unverified |
| 291 | Substack posts | partly | Image upload possible, embeds unverified |
| 292 | How to embed visualizations in Substack posts | partly | Image upload possible, embeds unverified |
| 293 | Notion | partly | Image upload possible, embeds unverified |
| 294 | How to embed visualizations in Notion | partly | Image upload possible, embeds unverified |
| 295 | AMP articles | cannot | No AMP component |
| 296 | Developer How to embed visualizations in AMP articles | cannot | No AMP component |
| 297 | WordPress | partly | Needs inline scripts and styles |
| 298 | How to embed interactive visualizations in WordPress | partly | Needs inline scripts and styles |
| 299 | Advanced | does not apply | Subsection heading |
| 300 | SEO | partly | Text and data present, indexing unverified |
| 301 | How SEO-friendly are Datawrapper embeds? | partly | Text and data present, indexing unverified |
| 302 | Chart view statistics | cannot | No tracking |
| 303 | How to get statistics on chart views | cannot | No tracking |
| 304 | Custom embed code | cannot | Fixed embed template |
| 305 | Developer How to set up a custom embed code template in Datawrapper | cannot | Fixed embed template |
| 306 | Self-hosting | can | Self-contained local HTML (`scripts/proof/job8.mjs`) |
| 307 | How to self-host your Datawrapper visualizations | can | Self-contained local HTML (`scripts/proof/job8.mjs`) |
| 308 | Custom image download file name | cannot | Fixed export filenames |
| 309 | How to customize image download file name | cannot | Fixed export filenames |
| 310 | Embedding code with Javascript | can | JavaScript redraws a static fallback (`scripts/proof/job8.mjs`) |
| 311 | Why our embed code comes with Javascript | can | JavaScript redraws a static fallback (`scripts/proof/job8.mjs`) |
| 312 | Printing Datawrapper embeds | partly | PDF available, no article print stylesheet |
| 313 | How to make articles with Datawrapper embeds print nicely | partly | PDF available, no article print stylesheet |
| 314 | Styling embedded visualizations | partly | Inherits root size and colour scheme |
| 315 | Developer Render flags: Enfore dark mode, disable interactivity, hide your logo, etc. | cannot | No render flag API |
| 316 | ## exporting-charts | does not apply | Section heading |
| 317 | Section introduction | does not apply | Introduction to the section |
| 318 | PNG export | can | Two raster sizes with transparency (`scripts/proof/job10.mjs`) |
| 319 | How to download your visualization as a PNG | can | Two raster sizes with transparency (`scripts/proof/job10.mjs`) |
| 320 | PDF export | can | Measured vector page and text (`scripts/proof/job10.mjs`) |
| 321 | How to download your visualization as a PDF | can | Measured vector page and text (`scripts/proof/job10.mjs`) |
| 322 | SVG export | can | Editable chart SVG (`scripts/proof/job10.mjs`) |
| 323 | How to download your visualization as an SVG | can | Editable chart SVG (`scripts/proof/job10.mjs`) |
| 324 | Your chart as a GIF | can | Looping GIF up to 480 pixels, 150 frames and 8 MB (`tests/gif.test.js`, `scripts/proof/seven.mjs`) |
| 325 | How to create a GIF of your chart/map | can | Looping GIF up to 480 pixels, 150 frames and 8 MB (`tests/gif.test.js`, `scripts/proof/seven.mjs`) |
| 326 | Exporting PNGs/PDFs automatically | cannot | No automated publishing |
| 327 | How to set up automatic Image Publishing | cannot | No automated publishing |
| 328 | ## getting-started | does not apply | Section heading |
| 329 | ## line-area-charts | does not apply | Section heading |
| 330 | Section introduction | does not apply | Introduction to the section |
| 331 | Line chart | can | Eight lines and shared-scale panels (`scripts/proof/job2.mjs`) |
| 332 | Show more examples | does not apply | Navigation or illustration |
| 333 | Edit | does not apply | Navigation or illustration |
| 334 | Area chart | can | Area fills under series (`scripts/proof/job2.mjs`) |
| 335 | Multiple lines chart | can | Eight lines and shared-scale panels (`scripts/proof/job2.mjs`) |
| 336 | Line chart as bump chart | can | Compute descending ranks with shared places for ties (`tests/kinds.test.js`) |
| 337 | Line chart as slope chart | partly | Two dates possible, no paired endpoint labels |
| 338 | Line chart with confidence interval | can | Shade supplied bounds with breaks at missing limits (`scripts/proof/job2.mjs`) |
| 339 | How to create a line chart | can | Eight lines and shared-scale panels (`scripts/proof/job2.mjs`) |
| 340 | Dos and don’ts for line charts | partly | Suggest lines for time series |
| 341 | Blog When to use them (vs. area charts or column charts) and how to improve them | does not apply | Editorial advice or personal accounts |
| 342 | Multiple line chart | can | Eight lines and shared-scale panels (`scripts/proof/job2.mjs`) |
| 343 | How to create a multiple line chart | can | Eight lines and shared-scale panels (`scripts/proof/job2.mjs`) |
| 344 | Dos and don’ts for small multiple line charts | partly | Panels share a scale |
| 345 | Blog When to use them (vs. normal line charts), and how to create better ones | does not apply | Editorial advice or personal accounts |
| 346 | How to create an area chart | can | Area fills under series (`scripts/proof/job2.mjs`) |
| 347 | Dos and don’ts for area charts | partly | Zero baseline, no stacking |
| 348 | Blog When to use them and how to make them more useful to your readers | does not apply | Editorial advice or personal accounts |
| 349 | Slope chart | partly | Two dates possible, no paired endpoint labels |
| 350 | How to create a slope chart | partly | Two dates possible, no paired endpoint labels |
| 351 | Bump chart | can | Compute descending ranks with shared places for ties (`tests/kinds.test.js`) |
| 352 | How to create a bump chart | can | Compute descending ranks with shared places for ties (`tests/kinds.test.js`) |
| 353 | Styling | does not apply | Subsection heading |
| 354 | Confidence intervals | can | Shade supplied bounds with breaks at missing limits (`scripts/proof/job2.mjs`) |
| 355 | How to show confidence intervals in Datawrapper line charts | can | Shade supplied bounds with breaks at missing limits (`scripts/proof/job2.mjs`) |
| 356 | Missing data in line charts | can | Leave gaps or connect valid points (`scripts/proof/job2.mjs`) |
| 357 | How to deal with missing data in line charts | can | Leave gaps or connect valid points (`scripts/proof/job2.mjs`) |
| 358 | Combining line and bar charts | cannot | No mixed marks |
| 359 | How to combine line and bar charts in Datawrapper | cannot | No mixed marks |
| 360 | ## live-updating-visualizations | does not apply | Section heading |
| 361 | Section introduction | does not apply | Introduction to the section |
| 362 | Overview | cannot | No live data feeds |
| 363 | Live-updates with Datawrapper: An overview | cannot | No live data feeds |
| 364 | Live-updating options | cannot | No live data feeds |
| 365 | Options for live-updating visualizations | cannot | No live data feeds |
| 366 | Live-updating choropleth map | cannot | No remote map refresh |
| 367 | How to create a live-updating choropleth map | cannot | No remote map refresh |
| 368 | Live-updating symbol map | cannot | No remote map refresh |
| 369 | How to create a live-updating symbol map | cannot | No remote map refresh |
| 370 | Live-updating chart or table | cannot | No live data feeds |
| 371 | How to create a live-updating chart or table | cannot | No live data feeds |
| 372 | With JSON data | cannot | No live JSON input |
| 373 | How to create a live-updating visualization with JSON data | cannot | No live JSON input |
| 374 | Live-updating table with mini-charts | cannot | Table graphics use local snapshots |
| 375 | How to create a live-updating table with mini-columns, sparklines and heatmaps | cannot | Table graphics use local snapshots |
| 376 | Chart with live-updating metadata | cannot | No metadata refresh |
| 377 | How to create a chart with live-updating metadata | cannot | No metadata refresh |
| 378 | Connecting to Google Sheets | cannot | No remote spreadsheet connection |
| 379 | How to connect your choropleth map to Google Sheets | cannot | No remote spreadsheet connection |
| 380 | Connecting your chart or table | cannot | No remote spreadsheet connection |
| 381 | How to connect your chart or table to Google Sheets | cannot | No remote spreadsheet connection |
| 382 | Automatic updates | cannot | No remote spreadsheet connection |
| 383 | How to set up automatic updates on a Google Sheet | cannot | No remote spreadsheet connection |
| 384 | How to create live-updating visualizations using Google Sheets | cannot | No remote spreadsheet connection |
| 385 | API | cannot | No public chart API |
| 386 | API overview | cannot | No public chart API |
| 387 | What you can do with our API and how to use it | cannot | No public chart API |
| 388 | Getting Started | cannot | No public chart API |
| 389 | Developer A high level overview of Datawrapper’s API and how to get going | cannot | No public chart API |
| 390 | Creating a chart | cannot | No public chart API |
| 391 | Developer A detailed tutorial on creating a chart with our API | cannot | No public chart API |
| 392 | Integrations | cannot | No integration SDK |
| 393 | Getting Started with Integrations | cannot | No integration SDK |
| 394 | Developer An overview of how to get started with Integrations with Datawrapper | cannot | No integration SDK |
| 395 | How to let your users create visualizations from presets | partly | Built-in examples only |
| 396 | Developer A tutorial on creating visualizations from presets | partly | Built-in examples only |
| 397 | ## locator-maps | does not apply | Section heading |
| 398 | Section introduction | does not apply | Introduction to the section |
| 399 | Locator map | can | Choose a centre and zoom with a scale and world inset, including at 390 pixels (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 400 | Show more examples | does not apply | Navigation or illustration |
| 401 | Edit | does not apply | Navigation or illustration |
| 402 | Locator map (globe projection) | can | Orthographic globe with a movable camera (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 403 | Locator map with arrows | can | From and To columns produce weighted great-circle arrows (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 404 | How to create a locator map | can | Choose a centre and zoom with a scale and world inset, including at 390 pixels (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 405 | Adding markers | can | Paste towns or coordinates with values (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 406 | How to add markers | can | Paste towns or coordinates with values (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 407 | Moving around & resizing | partly | Set a centre and zoom up to 36×. Globe also turns by dragging. No free cropping. |
| 408 | How to move around and set the size of your locator map | partly | Set a centre and zoom up to 36×. Globe also turns by dragging. No free cropping. |
| 409 | Changing the design | partly | Theme, labels and shading with a fixed base map |
| 410 | How to change the design of your locator map | partly | Theme, labels and shading with a fixed base map |
| 411 | Map key & annotations | partly | Sign and track keys are automatic. No free placement of notes. |
| 412 | How to add a map key and annotate your locator map | partly | Sign and track keys are automatic. No free placement of notes. |
| 413 | PDF & SVG export | partly | SVG export checked for local maps. PDF available without a dedicated map test. |
| 414 | How to export your locator maps as PDFs & SVGs | partly | SVG export checked for local maps. PDF available without a dedicated map test. |
| 415 | Keyboard shortcuts | partly | Globe rotation, stop and reset keys. Flat views use form controls. |
| 416 | How to use keyboard shortcuts in locator maps | partly | Globe rotation, stop and reset keys. Flat views use form controls. |
| 417 | Importing markers to your map | does not apply | Subsection heading |
| 418 | Styling markers beforehand | does not apply | Subsection heading |
| 419 | How to style your markers before importing them to Datawrapper | cannot | No area marker groups |
| 420 | Importing markers | can | Paste towns or coordinates with values (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 421 | How to import markers into locator maps | can | Paste towns or coordinates with values (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 422 | Regions as area markers | can | Named GeoJSON polygon layers (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 423 | How to add regions as area markers | can | Named GeoJSON polygon layers (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 424 | Grouping area markers | cannot | No area marker groups |
| 425 | How to group area markers before importing them | cannot | No area marker groups |
| 426 | Custom borders | partly | Polygon borders for choropleths only |
| 427 | How to add custom borders to locator maps | partly | Polygon borders for choropleths only |
| 428 | Drawing circles | can | One distance circle around the centre in kilometres (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 429 | How to draw circles for locator maps | can | One distance circle around the centre in kilometres (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 430 | Straight lines as curves | can | Great-circle paths with optional separation for opposite directions (`tests/atlas.test.js`) |
| 431 | Why straight lines in your locator map are shown as curves | can | Great-circle paths with optional separation for opposite directions (`tests/atlas.test.js`) |
| 432 | Styling your markers | does not apply | Subsection heading |
| 433 | Styling point markers | partly | Value controls area and sign controls colour. Shape is fixed. |
| 434 | How to style point markers | partly | Value controls area and sign controls colour. Shape is fixed. |
| 435 | Styling area & line markers | partly | Measured tracks have a colour scale. Area style is fixed. |
| 436 | How to style area & line markers | partly | Measured tracks have a colour scale. Area style is fixed. |
| 437 | Styling arrow markers | partly | Frame town or country routes and vary width by amount. Arrowhead shape is fixed. |
| 438 | How to style arrow markers | partly | Frame town or country routes and vary width by amount. Arrowhead shape is fixed. |
| 439 | Adding icons | cannot | No icon library |
| 440 | How to add icons to locator maps | cannot | No icon library |
| 441 | Organizing your markers | cannot | No marker management |
| 442 | How to organize your markers | cannot | No marker management |
| 443 | Multi-editing markers | cannot | No marker management |
| 444 | How to edit multiple markers at once | cannot | No marker management |
| 445 | Copying & pasting marker styles | cannot | No marker management |
| 446 | How to copy & paste marker styles | cannot | No marker management |
| 447 | Styling your map | does not apply | Subsection heading |
| 448 | Tooltips | partly | Ordered fields for markers. No independent region readout. |
| 449 | How to create tooltips in locator maps | partly | Ordered fields for markers. No independent region readout. |
| 450 | Mobile viewport | can | Choose a centre and zoom with a scale and world inset, including at 390 pixels (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 451 | How to make locator maps look good on mobile devices | can | Choose a centre and zoom with a scale and world inset, including at 390 pixels (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 452 | Custom inset maps | partly | A world inset locates the centre. Its position and scale are fixed. |
| 453 | How to add custom inset maps | partly | A world inset locates the centre. Its position and scale are fixed. |
| 454 | Shaded relief | cannot | No terrain shading |
| 455 | How to show shaded relief in locator maps | cannot | No terrain shading |
| 456 | No zoom | does not apply | Behaviour of another locator product |
| 457 | Why it’s not possible to zoom in published locator maps | does not apply | Behaviour of another locator product |
| 458 | ## organizing-visualizations | does not apply | Section heading |
| 459 | Section introduction | does not apply | Introduction to the section |
| 460 | Your account | does not apply | Account management |
| 461 | Profile picture & name | does not apply | Account management |
| 462 | How to change your profile picture and name | does not apply | Account management |
| 463 | Sign-in methods | does not apply | Account management |
| 464 | Sign-in methods and security controls | does not apply | Account management |
| 465 | Two-factor authentication (2FA) | does not apply | Account management |
| 466 | How to set up two-factor authentication | does not apply | Account management |
| 467 | Organizing visualizations in your Archive | partly | Save individual files, no archive |
| 468 | Organizing lots of visualizations | partly | Save individual files, no archive |
| 469 | Ideas for better organizing lots of charts | partly | Save individual files, no archive |
| 470 | Restoring a past version | partly | Undo or reopen a manually saved copy |
| 471 | How to restore a past version of your visualization | partly | Undo or reopen a manually saved copy |
| 472 | Your Archive | cannot | No built-in library or folders |
| 473 | How to see, search, and sort visualization in your Archive | cannot | No built-in library or folders |
| 474 | Organizing folders | cannot | No built-in library or folders |
| 475 | How to create, rename, move, delete, and duplicate folders | cannot | No built-in library or folders |
| 476 | Organizing visualizations | partly | Save separate project files manually |
| 477 | How to move, copy, and duplicate visualizations | partly | Save separate project files manually |
| 478 | Deleting & restoring visualizations | cannot | No archive or recycle bin |
| 479 | How to delete and restore visualizations | cannot | No archive or recycle bin |
| 480 | Locale & custom field | cannot | No archive or recycle bin |
| 481 | How to display the locale and a custom field in your Archive | cannot | No archive or recycle bin |
| 482 | Datawrapper plans | does not apply | Subscription plans |
| 483 | Pro plan | does not apply | Subscription plans |
| 484 | Getting started with your Pro plan | does not apply | Subscription plans |
| 485 | Business plan | does not apply | Subscription plans |
| 486 | Getting started with your Business plan | does not apply | Subscription plans |
| 487 | Enterprise plan | does not apply | Subscription plans |
| 488 | Getting started with your Enterprise plan | does not apply | Subscription plans |
| 489 | Brand customization | partly | Save type and accent, no logos or custom font loading (`scripts/proof/job9.mjs`) |
| 490 | Custom themes | can | Save and apply named local themes using built-in type and colours (`scripts/proof/job9.mjs`) |
| 491 | How to get a custom design theme for your visualizations | can | Save and apply named local themes using built-in type and colours (`scripts/proof/job9.mjs`) |
| 492 | Custom fields | cannot | No custom project metadata |
| 493 | How (and why) to set up custom fields | cannot | No custom project metadata |
| 494 | Disabling features for your team | does not apply | Team administration |
| 495 | How to disable certain visualization features | does not apply | Team administration |
| 496 | ## pie-donut-charts | does not apply | Section heading |
| 497 | Section introduction | does not apply | Introduction to the section |
| 498 | Pie chart | can | Two to six rounded shares or amounts in one unit (`tests/revision.test.js`, `scripts/proof/imports.mjs`) |
| 499 | Show more examples | does not apply | Navigation or illustration |
| 500 | Edit | does not apply | Navigation or illustration |
| 501 | Multiple pies chart | cannot | One whole per chart. Multiple circular panels are unavailable. |
| 502 | Donut chart | can | Two to six rounded shares or amounts in one unit (`tests/revision.test.js`, `scripts/proof/imports.mjs`) |
| 503 | Multiple donuts chart | cannot | One whole per chart. Multiple circular panels are unavailable. |
| 504 | Election donut | partly | A semicircle with one dot per seat, group colours and a majority line. No segmented election ring. |
| 505 | How to create a pie chart | can | Two to six rounded shares or amounts in one unit (`tests/revision.test.js`, `scripts/proof/imports.mjs`) |
| 506 | Dos and don’ts for pie charts | partly | Checks part count and total and suggests bars for invalid input |
| 507 | Blog Pie charts can be controversial – here's when to use them and how to improve them | does not apply | Editorial advice or personal accounts |
| 508 | How to create a donut chart | can | Two to six rounded shares or amounts in one unit (`tests/revision.test.js`, `scripts/proof/imports.mjs`) |
| 509 | How to create an election donut | partly | A semicircle with one dot per seat, group colours and a majority line. No segmented election ring. |
| 510 | How to create a Multiple Pies chart | cannot | One whole per chart. Multiple circular panels are unavailable. |
| 511 | How to create a Multiple Donuts chart | cannot | One whole per chart. Multiple circular panels are unavailable. |
| 512 | ## preparing-data | does not apply | Section heading |
| 513 | Section introduction | does not apply | Introduction to the section |
| 514 | Using CSVs | can | Import CSV by picker or drop (`scripts/proof/job1.mjs`) |
| 515 | How to use CSVs | can | Import CSV by picker or drop (`scripts/proof/job1.mjs`) |
| 516 | Data column types | can | Recognise numbers, dates and percentages (`scripts/proof/job1.mjs`) |
| 517 | Understanding data column types | can | Recognise numbers, dates and percentages (`scripts/proof/job1.mjs`) |
| 518 | Data row upload limit | partly | Byte limit, no fixed row count |
| 519 | What is the maximum number of rows of data I can upload in Datawrapper? | partly | Byte limit, no fixed row count |
| 520 | Data preparation outside of Datawrapper | does not apply | Subsection heading |
| 521 | Data check list | partly | Detect malformed cells and omitted rows |
| 522 | A checklist for data uploaded to Datawrapper | partly | Detect malformed cells and omitted rows |
| 523 | Preparing your data for Datawrapper | partly | Detect malformed cells and omitted rows |
| 524 | Blog Excel formulas and methods to get your data ready for Datawrapper | does not apply | Editorial advice or personal accounts |
| 525 | Pivot tables | cannot | No pivot aggregation |
| 526 | How to get data in the right format with pivot tables | cannot | No pivot aggregation |
| 527 | Recognized date formats | can | Recognise months, weeks, quarters and clock times (`tests/calendar.test.js`) |
| 528 | Date formats that Datawrapper recognizes | can | Recognise months, weeks, quarters and clock times (`tests/calendar.test.js`) |
| 529 | Matching data with VLOOKUP | cannot | No cross-table join |
| 530 | Blog VLOOKUP is a powerful formula to join (unordered) data. Here's a detailed explanation. | does not apply | Editorial advice or personal accounts |
| 531 | Splitting and extracting text from columns | cannot | No cell splitting tool |
| 532 | Blog Two ways to make two (or more) columns our of one column in Excel/Google Sheets | does not apply | Editorial advice or personal accounts |
| 533 | Formatting numbers in Excel | does not apply | Spreadsheet application settings |
| 534 | Excel keeps changing my numbers into dates | does not apply | Spreadsheet application settings |
| 535 | Data sources | does not apply | Subsection heading |
| 536 | Geodata | partly | Bundled country borders, no search |
| 537 | How to find geodata | partly | Bundled country borders, no search |
| 538 | Google Trends data | cannot | No trends service connector |
| 539 | How to get data from Google Trends for charts or maps | cannot | No trends service connector |
| 540 | PDF data | cannot | No PDF extraction |
| 541 | How to extract data out of a PDF | cannot | No PDF extraction |
| 542 | GPX files | can | Read GPX tracks and routes with elapsed time and optional elevation (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 543 | How to create maps using GPX files | can | Read GPX tracks and routes with elapsed time and optional elevation (`tests/atlas.test.js`, `scripts/proof/atlas.mjs`) |
| 544 | ## scatter-plots | does not apply | Section heading |
| 545 | Section introduction | does not apply | Introduction to the section |
| 546 | Scatter plot | can | Scaled circles with direct labels (`scripts/proof/job4.mjs`) |
| 547 | Show more examples | does not apply | Navigation or illustration |
| 548 | Edit | does not apply | Navigation or illustration |
| 549 | Scatter plot with trendline | can | Fitted linear trend (`scripts/proof/job4.mjs`) |
| 550 | Scatter plot timeline | can | Play and scrub years with gaps and named trails (`tests/exhibits.test.js`, `scripts/proof/seven.mjs`) |
| 551 | How to create a scatter plot | can | Scaled circles with direct labels (`scripts/proof/job4.mjs`) |
| 552 | Styling | does not apply | Subsection heading |
| 553 | Connecting dots with lines | can | Join successive observations in year order and break at gaps (`tests/exhibits.test.js`, `scripts/proof/seven.mjs`) |
| 554 | How to connect scatter plot dots with lines | can | Join successive observations in year order and break at gaps (`tests/exhibits.test.js`, `scripts/proof/seven.mjs`) |
| 555 | Custom lines and areas | partly | Equality line and rectangular target zone. No arbitrary polygons or line equations. |
| 556 | How to add custom lines and areas in scatter plots | partly | Equality line and rectangular target zone. No arbitrary polygons or line equations. |
| 557 | Choosing a trend line | partly | Least squares only |
| 558 | How to choose a trend line | partly | Least squares only |
| 559 | Advanced | does not apply | Subsection heading |
| 560 | Timeline scatter plot | can | Play and scrub years with gaps and named trails (`tests/exhibits.test.js`, `scripts/proof/seven.mjs`) |
| 561 | How to create a timeline using scatter plots | can | Play and scrub years with gaps and named trails (`tests/exhibits.test.js`, `scripts/proof/seven.mjs`) |
| 562 | ## tables | does not apply | Section heading |
| 563 | Section introduction | does not apply | Introduction to the section |
| 564 | Table | can | Searchable, sortable reader table (`scripts/proof/job6.mjs`) |
| 565 | Show more examples | does not apply | Navigation or illustration |
| 566 | Edit | does not apply | Navigation or illustration |
| 567 | Table with mini-charts | can | Select a numeric field for shading and a range for trend lines (`scripts/proof/job6.mjs`) |
| 568 | Table with heatmap | can | Select a numeric field for shading and a range for trend lines (`scripts/proof/job6.mjs`) |
| 569 | How to create a table | can | Searchable, sortable reader table (`scripts/proof/job6.mjs`) |
| 570 | Dos and don’ts for tables | partly | Sticky labels and contrast checks only |
| 571 | Blog When to use a table instead of a chart, and how to improve its design | does not apply | Editorial advice or personal accounts |
| 572 | Heatmap | can | Select a numeric field for shading and a range for trend lines (`scripts/proof/job6.mjs`) |
| 573 | How to create a heatmap | can | Select a numeric field for shading and a range for trend lines (`scripts/proof/job6.mjs`) |
| 574 | Styling | does not apply | Subsection heading |
| 575 | Double-row headers | can | Group consecutive column headings in a reader table (`tests/desk.test.js`) |
| 576 | How to create a double-row-header | can | Group consecutive column headings in a reader table (`tests/desk.test.js`) |
| 577 | Column widths | partly | Automatic widths only |
| 578 | How to control column widths in tables | partly | Automatic widths only |
| 579 | Disabling sorting | cannot | No per-column sort switch |
| 580 | How to disable sorting for certain columns | cannot | No per-column sort switch |
| 581 | Adding bar, column, and line charts | partly | Choose trend lines, example-specific bars, no mini-columns (`scripts/proof/job6.mjs`) |
| 582 | How to add bar charts, column charts & line charts to tables | partly | Choose trend lines, example-specific bars, no mini-columns (`scripts/proof/job6.mjs`) |
| 583 | Flag icons | cannot | No flag assets |
| 584 | How to insert flag icons | cannot | No flag assets |
| 585 | Markdown | cannot | Plain text only |
| 586 | How to format your text with Markdown | cannot | Plain text only |
| 587 | Coloring by categories | partly | One highlighted category in the first field |
| 588 | How to color tables by categories (conditional formatting) | partly | One highlighted category in the first field |
| 589 | Sorting order | can | Publish an initial ascending or descending order (`scripts/proof/job6.mjs`) |
| 590 | How to customize the sort order of tables | can | Publish an initial ascending or descending order (`scripts/proof/job6.mjs`) |
| 591 | ## workspaces-teams | does not apply | Section heading |
| 592 | Section introduction | does not apply | Introduction to the section |
| 593 | Collaboration | does not apply | Team collaboration |
| 594 | How to collaborate with others on visualizations | does not apply | Team collaboration |
| 595 | Comments & notifications | does not apply | Team collaboration |
| 596 | How to use comments & notifications in Datawrapper | does not apply | Team collaboration |
| 597 | User licenses | does not apply | Licences and access control |
| 598 | How to use user licenses | does not apply | Licences and access control |
| 599 | Single-Sign-On | does not apply | Licences and access control |
| 600 | How to set up SSO | does not apply | Licences and access control |
| 601 | Workspace and team roles | does not apply | Licences and access control |
| 602 | Roles: Control who can manage your workspace/team | does not apply | Licences and access control |
| 603 | Edit permissions | does not apply | Licences and access control |
| 604 | Edit permissions: Control who can edit visualizations | does not apply | Licences and access control |
| 605 | Workspaces | does not apply | Workspace administration |
| 606 | What are workspaces? | does not apply | Workspace administration |
| 607 | Creating a workspace | does not apply | Workspace administration |
| 608 | How to create a workspace | does not apply | Workspace administration |
| 609 | Managing a workspace | does not apply | Workspace administration |
| 610 | How to manage your workspace | does not apply | Workspace administration |
| 611 | Workspace & team settings | does not apply | Workspace administration |
| 612 | How to change your workspace and team settings | does not apply | Workspace administration |
| 613 | Adding members to a workspace | does not apply | Workspace administration |
| 614 | How to add members to a workspace | does not apply | Workspace administration |
| 615 | Leaving a workspace | does not apply | Workspace administration |
| 616 | How to leave a workspace | does not apply | Workspace administration |
| 617 | Deleting a workspace | does not apply | Workspace administration |
| 618 | How to delete a workspace | does not apply | Workspace administration |
| 619 | Moving visualizations | does not apply | Workspace administration |
| 620 | How to move visualizations between workspaces | does not apply | Workspace administration |
| 621 | Transferring a team | does not apply | Workspace administration |
| 622 | How to transfer a team to another workspace | does not apply | Workspace administration |
| 623 | What are teams? | does not apply | Team membership |
| 624 | Creating a team | does not apply | Team membership |
| 625 | How to create a team | does not apply | Team membership |
| 626 | Primary team | does not apply | Team membership |
| 627 | How to select a primary team (and what that means) | does not apply | Team membership |
| 628 | Inviting others to a team | does not apply | Team membership |
| 629 | How to invite others to a team | does not apply | Team membership |
| 630 | Leaving a team | does not apply | Team membership |
| 631 | How to leave a team | does not apply | Team membership |
| 632 | Deleting a team | does not apply | Team membership |
| 633 | How to delete a team | does not apply | Team membership |
| 634 | Integrations | does not apply | Team communication services |
| 635 | Slack integration | does not apply | Team communication services |
| 636 | How to set up a Slack integration | does not apply | Team communication services |
| 637 | Microsoft Teams integration | does not apply | Team communication services |
| 638 | How to set up a Microsoft Teams integration | does not apply | Team communication services |
