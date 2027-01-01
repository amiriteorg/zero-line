# Zero Line

Paste a table, and get a chart, a table or a map for your article. It's free, it's open source, and it runs in your browser.

**[Open Zero Line](https://amiriteorg.github.io/zero-line/)** · [Explore the gallery](https://amiriteorg.github.io/zero-line/gallery.html)

![Climb in the editor, showing wind and solar reaching 71% of Danish electricity in 2025](docs/climb.png)

- **Your numbers stay with you.** Nothing is sent anywhere, and there is no account. The page isn't even allowed to connect to anything.
- **One file.** Save the page, and it works without internet.
- **What your readers get is yours.** One HTML file that they can point at, that fits a phone, and that a screen reader can read. Or SVG, PNG and PDF.
- **It checks you.** It says which numbers it couldn't read, and which colours look the same to colour-blind readers.

## What's new

The **Gallery** opens on a globe of tropical storms. Trace life expectancy
against income, compare Arctic summers, count the seats in Parliament,
follow electricity into Italy or see the seasonal rhythm of carbon dioxide.
The [sources for these six charts](examples/seven/README.md) give the licences,
inclusion rules and independent checks.

Open the **Gallery** to follow all 38 current OECD members through the
life expectancy rankings, see how Japan is ageing or follow the largest
earthquakes from a Pacific map into a distribution. Tap a line to follow
a country, or focus the chart and use the left and right arrow keys.
**Use this chart** opens the data and the current step in the editor.
Your previous chart stays in browser storage until you make an edit.

![Life expectancy rankings in the gallery](docs/life.png)

Five more chart types are available when the data fit.

- **Distribution** stacks one dot per observation and marks the median.
- **Rank over time** follows named series across three or more complete years.
- **Waterfall** adds signed changes. If a number matches the running total,
  check the import report to confirm whether to add it or show it as a subtotal.
- **Population pyramid** mirrors Men and Women by age band. Include Year to play through time.
- **Map of places** draws circles by area. Give a city and amount, adding Latitude and Longitude for places outside the [town list](src/motion/towns.js). A short line points to the exact location when two circles need more room. See the [map sources](maps/README.md).

![Japan’s age distribution in the phone gallery at night](docs/age.png)

After pasting, open **Check before drawing** to see the range, mean, median
and missing values. Find them again in **Data** → **Check the numbers**. Use **Settings** to choose series and set field formats.
For bars and columns you can sort, group small categories and pick lower
and upper bounds. Bar charts also support a target or average. Group
headings appear in the searchable reader table. On a map, select a region
under **Label with value** and use the direction buttons to move its label.

Use **Story** to lead readers through a series of charts. They can scroll forward and back to see what changed each year.
Choose **Export** → **Save film** to turn a single chart or a whole story into a silent video for a phone or a wider screen.

Press **Play** to watch the years go by. Drag the slider or use the arrow keys to pick a year.
The chart estimates positions between years as it plays. Pause to see the figures from your table.

**Climb** draws every series from the same visible zero. Compare their heights
at any year. The [chart guide](docs/value-order.md) explains what to compare
in each kind of chart.
**Zero** puts a dot for each value on one scale. **Stream** shows how the parts of a total change.
**Lights** divides the total into 1,000 dots. **Flow** connects sources to destinations with bands.

One editor holds the chart, data and settings. Click a point to add a note or drag across years to mark a stretch.
**Export** saves a PDF, SVG or PNG of the chosen year. The HTML keeps the play button and works offline.

![The same data on a map of Europe, with Denmark selected](docs/europe.png)

The [feature list](parity.md) compares version 0.1 with the tasks in Datawrapper's help.
Zero Line has no live data service or shared folders.

An AI wrote it: Codex, with [Craft Anything](https://github.com/storytold/craft-anything). Another AI, Claude, planned and checked it. [Amirite](https://github.com/amiriteorg) decides what
goes in. The editor’s electricity examples use [Ember](https://ember-energy.org/data/yearly-electricity-data/) (CC BY 4.0).
See the [gallery sources and headline checks](examples/data/README.md) for the other nine examples.

## Build it yourself

You need Node.js 22 or later.

```sh
npm ci && npm run build
```

Then open `dist/index.html`.

## How to use it

The editor keeps one current project in this browser when local storage is available. Reopen the same
file to resume. **Start again** loads the initial example. Use **Save project**
for a durable copy, especially on shared computers or in private browsing.
If storage is unavailable, the page warns you and requests a browser prompt
before leaving. The published reader files use no storage.

1. Choose **Paste a table**, paste CSV, semicolon-separated or tab-separated data, then choose **Draw charts**.
   Open **Data** to try an example. You can also open a table or drop it on the page.
   Click a cell to edit it. **Remove rows or columns** leaves them out of
   publications. **Undo** and **Redo** work during the current session.
2. Choose a chart type. The first column holds the years or names. For a line
   chart, put each series in its own column. For paired bars, arrows or dots,
   give the two values in time order. **Grouped columns** compares several
   values for each category. Crowded category labels switch the drawing to
   horizontal bars. For scatter plots, give the horizontal
   value, vertical value and optional circle area in that order.
3. Open **Export** and choose a **Print size** to check the chart at 320, 600 or 900 pixels.
   Choose **Fit the screen** to use all the space again.
   Give it a title, a source and a description. Check the suggested description against the data.
4. For lines, open **Notes and guides**. Pick a line and year, then write the
   note. **Add another note** gives each event a numbered marker and its own
   line and date selectors. For a single note, drag it or a marked stretch
   horizontally to move it between years.
   Drag the comparison line vertically to change the value. Each also takes
   the arrow keys when focused.
5. **Save project** downloads the original text, typed values, corrections,
   chart settings and preview size. **Open project** restores them. On phones,
   open **Menu** to access these actions.

## Places, time and circles

* For a **Globe** or **Map of a place**, paste `City,Amount` or
  `Name,Latitude,Longitude,Amount`. Use `From,To,Amount` for routes between
  places. The headings can be in any language. Country names use a point in
  the largest part of each country. On the globe, Play visits routes beyond
  the horizon. For a path, use `Time,Latitude,Longitude,Speed`, with an
  optional track name in the first column. GPX tracks and
  routes can also be opened as data. Use a town name or **longitude, latitude**
  for the centre. Drag the globe, turn with arrow keys, stop with Space and
  reset with Home. The night side uses UTC. Flat maps fit the data by default.
  Manual zoom stops at 36×.
  Its ruler applies at the centre. Coastlines are approximate at close range.
  Named GeoJSON polygons can mark areas. Street maps are unavailable offline.
* For moving **Scatter plots**, use `Name,Year,X,Y`, optionally followed by
  area. Three or more evenly spaced years establish the interval. Otherwise a
  missing year breaks the trail and hides that point. List names to
  pin, connect consecutive observations or add a fitted line, equality line
  or rectangular target zone. The fit describes the displayed observations.
* **Pie** and **Ring** accept two to six shares adding to 100 after allowing
  for rounding, or nonnegative amounts in one unit. For seats, paste
  `Group,Seats` in order with up to 5,000 seats in all. Add a `Colour` column
  with colours such as `#2363ab` or use the group colour fields. A **Year circle**
  takes a row per month or day from January and a column per year. Use
  **Circular bars** for 12 months or 24 hours starting at midnight.
* Under **Words**, **Details on touch** takes column headings in display order, the number
  of decimal places and a choice of lines or bars for a history. Use the up
  and down keys to select a series, holding Shift on a globe. Only web
  addresses work as links. A title can use the colour of a matching series
  name when it has enough contrast against the page.

## Make a chart story

Open **Story**, write a headline and a sentence, and choose a year if the
chart has a timeline. **Add a step** copies the current chart. Change the
copy, paste another table or pick a new example. Choose a step by its
headline to edit it again. The first step sets the story’s theme.

**Preview story** opens the same reader as **Save story HTML**. Scroll,
swipe, press the left or right arrow key, or use the buttons below the chart.
Between two steps with the same chart and table, scroll forward or back
to move through the years. The dots follow straight lines between observations.
“Interpolated” marks a value calculated between two years. When the chart type changes,
marks with the same name and role travel together. Unmatched marks fade.
Reduced motion switches directly between the steps.

**View data** opens the current chart’s description and values. With reduced
motion on, the reader shows the finished charts in order. Story files run
offline with JavaScript enabled.

**Save project** keeps the editable steps together. Images, PDF and the
embed code use the current step. Removing all but one step brings back
single-chart HTML export.

## Save a film

Choose **Export**, then **Save film**. Select a frame size and drag the
slider to inspect any frame. The arrow keys move one frame at a time.
**Make film** prepares a silent MP4 on this device. Choose **Download MP4**
when it is ready. If MP4 is unavailable, the editor tries WebM. You can
save the selected frame as a PNG, SVG or PDF even without a video encoder.
For a looping GIF the editor samples up to 150 frames at up to 10 frames
per second. The longer side is at most 480 pixels. The file limit is 8 MB.

A chart with a timeline starts moving after one second and holds the last
year for three seconds. A story draws the lines up to the year you picked,
then pauses for the headline and sentence. Allow three words per second,
with a minimum pause of two seconds. Films run at 30 frames per second.
If the chart needs more room, try a taller frame or fewer rows.

## Preparing the chart

With years across the top, **Swap and show lines** puts time on the horizontal
axis. Bars normally sort by size. Times and numbered sequences keep their
input order. Long bar charts can show the first 20 with an omitted count.
The accessible table in the HTML still includes every row.

**Calculate a column** subtracts the second field from the first or divides
the first by the second and expresses the result as a percentage. Blank
inputs and zero divisors leave blanks. Calculated fields follow corrections.
Removing an input removes dependent calculations. Swapping the table turns
the calculated results into ordinary cells.

If a first row looks like data, Zero Line keeps it and supplies column
names. Use **Use first row as headings** or **Use first row as data** to
switch readings before editing cells. Leading zeros, telephone numbers
and postcodes in a named identifier column stay as text.

The report identifies column types, currency units and invalid values.
It converts metric weights (mg, g, kg, t) to grams and lengths (mm, cm,
m, km) to metres. Enter a unit when correcting a value in another scale.
Money axes carry the same currency sign or code as the values.
Very small and large numbers can appear in scientific notation.
For ambiguous slash dates or groups of three digits after a dot, use the
report to change the reading. **Language** controls month names, number
formatting, source attribution and reader controls in English, Danish,
German, French and Spanish. Check the suggested language because some
dates and numbers look the same in several languages.
**Numbers written as** sets the punctuation
for the chart and exports independently of the input.
If counts and percentages occur together, a line chart shows one group at a
time. Use **Show** to switch groups. The underlying data table still contains
both. Use **Remove rows or columns** to exclude fields from publication.
Percentages use percentage points. For example, 71.0 % is stored as 71.
Empty cells are missing. Invalid values are marked with their original row.
Check any title and source note that Zero Line picked up outside the table.

Open or close groups in the settings panel to suit the task. This browser
remembers which groups you opened if it allows local storage. In stacked
bars or columns use **Highlight part** to keep one part in colour.

For a confidence band, supply an estimate and lower and upper limits on
the same scale. In **Lines**, select the two limit columns. Missing and
reversed limits interrupt the shading. Zero Line draws limits you provide.

## Publishing

**Publication theme** saves a named typeface and accent choice locally.
Use it on another project in the same browser. Project files carry their
active settings. **Footnote** puts a separate method note above the source.

Keep `dist/gallery.html` beside the editor. Rebuild the gallery with
`node scripts/gallery.mjs`, then run `npm run build` to copy it to `dist`.
Run `node --test tests/collection.test.js` for the data checks and
`node scripts/proof/gallery.mjs` and `node scripts/proof/exhibits.mjs` for
the offline gallery checks. Run `node scripts/proof/atlas.mjs` for the maps,
`node scripts/proof/marks.mjs` for inspecting places and
`node scripts/proof/seven.mjs` for scatter, circles, details and GIFs.
The last check uses FFmpeg to decode the downloaded GIF and PNG.
In Chrome, `node scripts/proof/storms.mjs` measures canvas paints during
rotation, including a 390-pixel viewport at four times CPU slowdown.
Each track uses a short outline coloured by peak wind while turning.
The individual wind measurements return when the globe comes to rest.
The earlier wind story and nine electricity exports remain in
[the Ember collection](examples/ember.html).

**Interactive HTML** produces a file readers can open offline. **Embed in an article**
gives the HTML for a column on a site that permits inline scripts and styles.
Keep the entire fragment together. A static drawing remains when scripts are
blocked. Interactive line charts show the values for a year on pointer or
touch. Tab to the chart and use the arrow keys to visit other years.

A published chart includes the displayed table. A project file also includes
the original paste, removed rows and columns, and corrections. Review any
handwritten notes and description for sensitive details. Check each file
before sharing it.

**Vector SVG** keeps words editable. PNG offers two sizes and an optional
transparent background. The PDF uses a 180 × 100 mm page. Images and print
preserve the preview's proportions and leave margins when needed. Use a
wider preview for a wide image. Reader tables export as HTML.

## Moving data from another tool

Export the underlying data as CSV or TSV, or copy spreadsheet cells and paste
them here. Retain the source attribution. Recreate chart settings and notes
in the editor. Proprietary project files, hosting, remote feeds, custom
fonts, collaboration and tracking are outside the scope of this version.

Use the example files in `examples/` as templates. The reader table recognises
the layout in `all-countries.csv` for its inline charts. On other tables,
choose a numeric field for shading and two columns for a trend. The line
uses the numeric fields between them and one scale across all rows.
**Start order** sets the first sort readers see. Search matches the
start of a name. Gaps before a series begins are marked separately. The map
expects a name or country code followed by a number. **Show names where
they fit** places names on regions with room. Smaller regions are still
available by keyboard or pointer. For custom borders use
a GeoJSON FeatureCollection of named Polygon or MultiPolygon features in
longitude and latitude. Enter four increasing values to divide colours into
five groups. Equal values share a colour even if group sizes then differ.

## Limits

- PDF uses standard Helvetica or Times with a Latin character set. Use SVG for text
  outside that set. Pattern fills on maps become solid grey in the PDF.
- The editor supports multiple notes, one marked stretch and one comparison line
  per line or area chart. Put records in time order. Dates and years are
  spaced by elapsed time, and other categories by row position.
- Text layout reserves conservative widths for common system fonts.
  Inspect unfamiliar scripts, very long labels and dense datasets before publishing.
- Colour warnings use simulated vision and contrast calculations. They cannot
  replace review by readers using their own assistive technology.
- Clean installs on Windows and Linux, five outside testers and a release
  security review are outstanding.

## Checks

`npm test` runs unit and sandboxed Chrome tests. `npm run proof` runs all ten browser proofs.
Run one with a command such as `node scripts/proof/job2.mjs`. Each proof builds
the editor, operates a browser with networking disabled and writes examples
under `out/jobN/`. A failed check gives a nonzero exit code.

Run `node scripts/proof/story.mjs` to make two three-step stories from the
Ember examples. The proof saves editable projects, HTML and pictures under
`out/stories-chrome/` or the corresponding browser folder. It checks thumb
scrolling in Chrome, navigation, rotation and reduced motion. For the latter
it uses Chrome’s media override and a local copy with the preference set in
Firefox and WebKit.

Run `node scripts/proof/story-time.mjs` after the story proof to check that
scrolling moves through the years in both directions. Run
`node scripts/proof/greenland.mjs` to make a story comparing Greenland and
Brazil on a Mercator map and on a globe using public domain Natural Earth borders.

After the story proof, run `node scripts/proof/film.mjs` with the same
browser. It uses FFmpeg and ffprobe to decode downloads, measure values
and compare frames with the exported stills. The films and contact sheets
are under `out/film-chrome/` or the corresponding browser folder.
`node scripts/proof/reading-marks.mjs` uses the Chrome projects and
Poppler’s pdftoppm to check phone layouts, labels and solid bar colours.
These programs are only needed for the checks.

The test suite includes 200 seeded tables. Run `npm run many` for all
3,000, or `npm run many -- 1 43` to replay case 43. The check loads projects,
parses the responsive HTML, and measures the SVG marks and text in Chrome
at 320, 600 and 900 pixels. It also checks table cells, decodes full-size
PNG files and reads the PDF pages. It takes several minutes.

Chrome runs with its sandbox required. Set `ZERO_LINE_BROWSER=firefox` and, if needed,
`FIREFOX_PATH` to use Firefox. On macOS with Apple command line tools,
`ZERO_LINE_BROWSER=webkit` uses WKWebView, Safari's engine. The file drop in Firefox
and WebKit and the touch pointer in WebKit use synthetic events. Chromium
reads the accessibility tree of each browser's exported file. Job 10 opens
the project in another engine, so install a second browser for that proof.

See [the help index comparison](parity.md) for individual features and gaps.

## Sources and licences

Zero Line is MIT licensed. The examples use Ember yearly electricity data,
CC BY 4.0, read on 31 December 2026. Natural Earth borders are public domain.
See `maps/README.md`. The only build dependency is esbuild.
