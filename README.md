# Zero Line

An open, local tool for people who write with numbers. MIT licensed.
This is an early implementation, not a finished replacement for a publishing tool.

## Getting started

Install Node.js 22 or later. In this folder, run:

```
npm install && npm run build
```

Open `dist/index.html` in your browser. The built page contains its code and
examples. It needs no server, account or network. It does not save to browser
storage; save a project before closing the page.

Choose an example or paste CSV, semicolon-separated or tab-separated data.
Click **Use this data**. You can also open a text table or drop it on the page.
Click a cell to correct it, and use **Undo** to take back a change.
**Save project** downloads the original text, typed values and correction
history. **Open project** restores them.

Danish decimal commas and thousands separators are detected from the table.
Percentages are stored as percentage points: `71.0 %` means 71, not 0.71.
Empty cells are missing. Invalid values are marked with their original row.
A title and source note outside a table can be restored with one click.

## Moving data from another tool

Export the underlying data as CSV or TSV, or copy spreadsheet cells and paste
them here. Zero Line imports the table, not a proprietary chart configuration,
layout or hosted URL. Retain the source attribution for any data you import.
Never paste a password, token or other secret into a public chart.

## Current limits

- Job 1 (import): implemented, 14 checks pass in Chrome.
- Jobs 2–10: not implemented yet. Charts, notes, reader tables, maps,
  publishing, accessibility audits and image/PDF export remain unfinished.
- Cross-browser testing: Firefox failed to open its control port; the supplied
  WebKit driver could not turn networking off. Neither result verifies the app.
- A clean install on Linux and Windows, five outside testers and a release
  security review are still outstanding.
- The Invincible kit is not present. It has not been installed or replaced.

## Checks

`npm test` runs the unit tests. `node scripts/proof/job1.mjs` builds the
current page and operates a real browser with networking disabled. It saves
its evidence under `out/job1` and exits with a failure if a check fails.

Chrome sandboxing is required by default. A host that cannot run sandboxed
Chrome must not silently retry with the sandbox disabled. The supplied
Firefox and WebKit drivers are selected with `ZERO_LINE_BROWSER`; each must actually
run before claiming that browser works.

## Sources and licences

The example tables are supplied Ember yearly electricity data, CC BY 4.0,
read on 31 December 2026. Every view of those tables names Ember.
Map borders in `maps` are Natural Earth public domain data; see its README.
The editor is original code. No proprietary product code, graphics or wording
is included. esbuild is the only installed package used to build the page.
