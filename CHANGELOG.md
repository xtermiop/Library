# Changelog: round 1 and round 2

> **STATUS: NOT BUILT OR BROWSER-TESTED.** The build sandbox had no `node_modules` and package installs
> were blocked, so checks C1, C2 and the browser parts of C3 could not run. Please run
> `npm install && npm run build && npm run preview` before relying on this zip. See "Could not verify".

## Commits
1. `Shelf container, two-tap open, separate cover and title page` (Part A)
2. `Checklists: home section, checklist screen, Dexie v3` (Part B)

## Changed files (vs. Library-main)
| File | Change |
|---|---|
| src/db.js | Dexie v2 (shelves table, shelfId, cover/titlePage upgrade), Dexie v3 (checklists, checklistItems), shelf and checklist helpers, createBook/duplicate/export/import updated (import reads old v1 and new v2 `.book` files) |
| src/migrate.js (new) | Pure v1 to v2 book transform used by the Dexie upgrade |
| src/components/BookFaces.jsx (new) | Cover and title page renderers (title page never shows the cover title; empty fields print nothing) |
| src/components/ProgressBar.jsx (new) | Progress bar + done/total/% helper |
| src/screens/Home.jsx (new) | Home: "Books" (shelf card) and "Checklists" sections; theme, import, backup reminder moved here |
| src/screens/Shelf.jsx | Now one opened shelf: books in a row, "+ New book" last slot, two-tap open, keyboard |
| src/screens/Checklist.jsx (new) | Checklist screen |
| src/screens/NewBook.jsx | Takes `shelfId`; creates the book on that shelf |
| src/screens/Opening.jsx | Uses cover and title page faces |
| src/screens/Settings.jsx | Separate "Cover" and "Title page" editors; reads `cover.title` |
| src/screens/Write.jsx | Only data-field edits: header uses `cover.title`, title leaf renders the title page. Editor and ribbon untouched |
| src/App.jsx | Routes: home, shelf, checklist; keeps shelfId |
| src/styles.css | New styles only (theme variables; `--check-fill`/`--check-tick` added for both themes). Removed the unused `.title-leaf` / `.title-page small` rules |

Not changed: vercel.json, CSP, package.json, package-lock.json (no packages added), editor, ribbon, dark-mode logic.

## Design notes
- Migration deletes the old `title`, `coverColor`, `titleStyle` fields after copying them into `cover`.
- Home to shelf is one tap; the two-tap rule applies to books only.
- Keyboard: arrows move the selection, Enter opens it (a focused book opens on Enter directly), Escape clears.
- Reduced motion: lift transition and transform off; selection still shows via shadow and outline.
- Unticking a checklist item returns it to its old position. Enter on an empty item ends the list (blur removes it).
- Checklists are not included in `.book` export (not requested).

## Check results
| Check | Result |
|---|---|
| C1 npm install + build | **NOT RUN** (no network, no node_modules) |
| C2 preview with CSP headers, console clean | **NOT RUN** |
| C3 migration (real IndexedDB) | **NOT RUN.** The pure transform `migrateBookV2` was run in Node on an old-format record: title in `cover.title`, colour/text style carried over, `shelfId` set, title page empty, paper/textStyle intact: PASS. The Dexie upgrade itself and "book opens with its text" are unverified |
| C3 shelf, two-tap, cover/title page, checklist reload, dark mode | **NOT RUN** (need a browser). Implemented per spec |
| Syntax | All src/*.js(x) parse with esbuild: PASS |
| C4 privacy grep (`fetch(`, XMLHttpRequest, http://, https://, localStorage, sessionStorage, sendBeacon, WebSocket, EventSource, console.log) over src, index.html, vite.config.js | **0 matches: PASS** |

## Could not verify
- Build, preview, CSP console output, and every in-browser behaviour listed above.
- Dexie v1 to v3 upgrade on a real old database. Risk to look at first: the upgrade callback in `src/db.js` (v2).
- Layout of the new screens at phone width and in dark mode.
