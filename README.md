# Kora

Kora is a small web app for iPhone. It makes a daily habit of measuring blood pressure, walking and eating less salt. Each day with something logged lights one bead of a ring of 108 beads around a stupa. Missed days remove nothing, and there is no streak.

## Put it on an iPhone

1. Open the Kora address in Safari.
2. Tap Share, then Add to Home Screen.
3. Open Kora from its icon. Only then enter anything.

## Privacy

Everything stays on the phone. There are no accounts, no tracking, and nothing is sent anywhere. Settings has “Save a backup” for keeping a copy.

## Not medical advice

Kora is a habit tracker. It is not medical advice. Talk to your doctor about your blood pressure and any change in medicine. The health wording in the app and its sources are in `js/content.js`.

## Files

- `index.html` - the page
- `css/app.css` - styles
- `js/content.js` - all health wording and sources
- `js/core.js` - pure logic: days, beads, averages, checks
- `js/store.js` - saving, loading, import and export on the phone
- `js/scene.js` - the stupa and bead drawing
- `js/chart.js` - the chart
- `js/app.js` - the screens
- `sw.js` - service worker for offline use
- `manifest.webmanifest` - home screen settings
- `icons/` - app icons
- `scripts/make-icons.cjs` - rebuilds the PNG icons from `icons/icon.svg`
- `fonts/` - Mukta font files and the license
- `tests/` - unit tests
- `remind/` - calendar reminders, made by `scripts/make-reminders.mjs`

## Release a change

Raise the number in `CACHE` at the top of `sw.js`, then push to `main`. Phones pick it up in the background and show it the next time the app opens.

## Run locally

    python3 -m http.server 8000

Then open http://localhost:8000 in a browser.

## Tests

    node --test tests/*.test.mjs

## Credits

The font is Mukta, under the SIL Open Font License. See `fonts/OFL.txt`.
