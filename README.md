# Zero Line

Make a chart, table or map for an article. The editor runs in one local HTML
file. It needs no server, account or network. The editor keeps one current
project in this browser when local storage is available. Reopen the same
file to resume. **Start again** loads the initial example. Use **Save project**
for a durable copy, especially on shared computers or in private browsing.
If storage is unavailable, the page warns you and requests a browser prompt
before leaving. The published reader files use no storage.

## Getting started

Install Node.js 22 or later. Run the following in a terminal in this folder.

```sh
npm ci && npm run build
```

Open `dist/index.html`. You can copy that file to another computer and use
it offline. The editor includes the examples and map borders.

1. Choose an example or paste CSV, semicolon-separated or tab-separated data.
   Choose **Use this data**. You can also open a table or drop it on the page.
   Click a cell to edit it. **Remove rows or columns** leaves them out of
   publications. **Undo** and **Redo** work during the current session.
2. Choose a chart type. The first column holds the years or names. For a line
   chart, put each series in its own column. For paired bars, arrows or dots,
   give the two values in time order. **Grouped columns** compares several
   values for each category. Crowded category labels switch the drawing to
   horizontal bars. For scatter plots, give the horizontal
   value, vertical value and optional circle area in that order.
3. Check how the chart reads at 320, 600 and 900 pixels. The preview scrolls
   inside its column. **Hide data** and **Hide settings** give it more room. Give it a title, a
   source and a description. Check the suggested description against the data.
4. For lines, open **Notes and guides**. Pick a line and year, then write the
   note. Drag a note or marked stretch horizontally to move it between years.
   Drag the comparison line vertically to change the value. Each also takes
   the arrow keys when focused.
5. **Save project** downloads the original text, typed values, corrections,
   chart settings and preview size. **Open project** restores them. On phones,
   open **Menu** to access these actions. The preview starts at 320 pixels.

The report identifies column types, currency units and invalid values.
For ambiguous slash dates or groups of three digits after a dot, use the
report to change the reading. **Numbers written as** sets the punctuation
for the chart and exports independently of the input.
If counts and percentages occur together, a line chart shows one group at a
time. Use **Show** to switch groups. The underlying data table still contains
both. Use **Remove rows or columns** to exclude fields from publication.
Percentages use percentage points. For example, 71.0 % is stored as 71.
Empty cells are missing. Invalid values are marked with their original row.
A title and source note outside a table can be restored with one click.

## Publishing

**Save HTML** produces a file readers can open offline. **Embed in an article**
gives the HTML for a column on a site that permits inline scripts and styles.
Keep the entire fragment together. A static drawing remains when scripts are
blocked. Interactive line charts show the values for a year on pointer or
touch. Tab to the chart and use the arrow keys to visit other years.

A published chart includes the displayed table. A project file also includes
the original paste, removed rows and columns, and corrections. Review any
handwritten notes and description for sensitive details. Check each file
before sharing it.

**Save SVG** keeps words editable. PNG offers two sizes and an optional
transparent background. The PDF uses a 180 × 100 mm page. Images and print
preserve the preview's proportions and leave margins when needed. Use a
wider preview for a wide image. Reader tables export as HTML.

## Moving data from another tool

Export the underlying data as CSV or TSV, or copy spreadsheet cells and paste
them here. Retain the source attribution. Recreate chart settings and notes
in the editor. Proprietary project files, hosting, remote feeds, custom
fonts, collaboration and tracking are outside the scope of this version.

Use the example files in `examples/` as templates. The reader table recognises
the layout in `all-countries.csv` for its inline charts. Search matches the
start of a name. Gaps before a series begins are marked separately. The map
expects a name or country code followed by a number. For custom borders use
a GeoJSON FeatureCollection of named Polygon or MultiPolygon features in
longitude and latitude. Enter four increasing values to divide colours into
five groups. Equal values share a colour even if group sizes then differ.

## Limits

- PDF uses standard Helvetica with a Latin character set. Use SVG for text
  outside that set. Pattern fills on maps become solid grey in the PDF.
- The editor supports one note, one marked stretch and one comparison line
  per line or area chart. Put records in time order. Dates and years are
  spaced by elapsed time, and other categories by row position.
- Text layout reserves conservative widths for common system sans-serif fonts.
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
