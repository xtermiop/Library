# Changelog: Toolbar fade and font dropdown

> **STATUS: `npm install` did NOT run and `npm run build` did NOT run.** The package registry is blocked in the environment this was written in (`npm install` crashed with "Exit handler never called", and an offline install failed with ENOTCACHED), so there is no `node_modules`, no `dist`, and no browser test of any kind. **Nothing below has been built, served or tested.** The only thing that ran is a syntax parse of every changed `.js`/`.jsx` file (passed) and the privacy search (check 5). Run `npm install && npm run build` first and work through "Not verified" before shipping.

## Files changed

Commit 1, "Toolbar fade: tappable when faded, Off/On/While typing with opacity":
- `src/fade.js` (new): fade constants, `fadeModeOf` / `fadeOpacityOf` readers, and the `useToolbarFade` hook that holds all timing rules.
- `src/db.js`: `fadeMode: 'off'` and `fadeOpacity: 20` added to the default settings. `ensureSettings` fills those two fields for an existing record that lacks them and touches nothing else.
- `src/screens/Write.jsx`: reads the settings, uses the hook, passes `--fade-opacity` to the toolbar. The old "fade on every document change" and the page `onPointerUp` handlers are removed.
- `src/screens/Settings.jsx`: new "Toolbar" section (Fade: Off / On / While typing, hint line, "Faded toolbar visibility" slider 0 to 80 shown only when Fade is not Off).
- `src/styles.css`: `.toolbar.faded` no longer has `pointer-events: none`; its opacity comes from `--fade-opacity`; instant transition under `prefers-reduced-motion`; styles for the hint and the slider.

Commit 2, "Font picker: styled dropdown":
- `src/components/FontPicker.jsx` and `src/components/fontpicker.css` (new): button plus `role="listbox"` list, no native `<select>`.
- `src/components/Ribbon.jsx`: the font `<select>` is replaced by the dropdown. The font size `<select>` is unchanged.
- `src/components/TextStyle.jsx`: the font chip row is replaced by the dropdown. This one component serves both "Cover text style" and the book's default font in Settings.

Not changed (checked with `git diff` against the base): `vercel.json`, the CSP, `package.json`, `package-lock.json`, `index.html`, `vite.config.js`, `src/theme.js`, `src/main.jsx`, the editor, ribbon layout, guidelines, paper, shelf, title page, checklists, home.

The zip has no `.git`, so the history is in `Library-fade-dropdown.bundle` (a base commit plus the two commits above, no co-author lines). The base commit is only the received project, added so the two commits have something to diff against.

## How it works

- **Tappable when faded.** The faded toolbar keeps receiving events. At 0% it is invisible but still live, so a tap in that spot can hit whatever control is there (for example Settings or Delete page). That follows from the brief. A tap on a faded toolbar un-fades it, and the click lands on the control under the finger.
- **Off** (default): never fades.
- **On:** fades after 3 s with no pointerdown, pointermove, keydown, beforeinput, touch or wheel. Any of those brings it back and restarts the 3 s. It does not fade while a dropdown inside the toolbar is open.
- **While typing:** fades on text input (`beforeinput` with an insert or delete type, inside the page editor or a text field), returns 1.5 s after the last one, and returns at once on a tap. Typing is detected from input events, not document changes, so tapping a colour swatch (which edits the document) does not re-fade the toolbar.
- **Opacity:** `fadeOpacity` 0 to 80 means that percent visible; 0 is fully hidden. The slider saves on every move and the Write screen reads it live.
- **Behaviour change to be aware of:** before this, the toolbar always faded while typing. Because the default is Off, existing users now see no fading until they pick a mode.
- **Dropdown:** closed shows the current font name in that font; open lists all 22 in their own fonts with an SVG check on the current one, scrollable, max height 60dvh. Enter/Space or ArrowUp/Down open it from the button; arrows, Home and End move; Enter or Space selects; Escape closes and returns focus to the button; Tab or a tap outside closes. Font keys are untouched, so existing books keep their font.

## Check results

1. **npm install and build: NOT RUN.** Registry blocked (see STATUS).
2. **Served with `vercel.json` headers at 127.0.0.1:4174: NOT RUN.** Console, CSP and font 404 results are unknown.
3. **Functional tests: NOT RUN.** Every item is unverified: faded-toolbar swatch tap, Off, On, While typing, opacity slider (0%, 80%, persistence after reload), reduced motion, dropdown fonts (`document.fonts.check` and width comparison), 390 px scroll with no horizontal overflow, keyboard, existing book font, existing user `fadeMode "off"`, light and dark themes.
4. **Screenshots: NOT TAKEN.**
5. **Privacy search: PASS (ran).** Searched `src`, `index.html`, `vite.config.js` for `fetch(`, `XMLHttpRequest`, `http://`, `https://`, `localStorage`, `sessionStorage`, `sendBeacon`, `WebSocket`, `EventSource`, `console.log`: zero matches. The word "lock" does not appear in any UI text (only inside `inline-block` and similar CSS).

## Not verified

Everything in checks 1 to 4. Specific risks to look at first: the list position of the dropdown inside the sticky toolbar on a 390 px phone; whether `beforeinput` fires for typing on your target mobile keyboards (it should, but it is the one assumption the "While typing" mode rests on); and the unused `.ribbon select` rule, which still applies to the size picker only.

---

# Changelog: Add 18 bundled fonts and 2 device fonts

> **STATUS: `npm install` RAN and SUCCEEDED (registry reachable). `npm run build` RAN and SUCCEEDED (exit 0, rebuilt from a deleted `dist` after the final source change).** Checks were run in headless Chromium 131 against that `dist`, served on `http://127.0.0.1:4174` by a small static server that applies every header in `vercel.json` to every response. It is not Vercel itself. Service workers were blocked in the test browser, so the PWA precache was not exercised. See "Not verified".

Base: round 6 (`Library-round6.zip`, branch `feature/shelf-checklists`). The zip contained no `.git`; see "Commit" at the end.

## Files changed

- `package.json`, `package-lock.json`: 18 `@fontsource/*` packages added as `^5.x` dependencies. Nothing else in `package.json` changed.
- `src/main.jsx`: 35 font CSS imports added after the existing Inter import. The existing font imports are untouched.
- `src/theme.js`: `FONTS` gains 20 entries after the existing `serif` and `handwriting` entries, which are unchanged. Keys are kebab-case and are stored in books and text marks, so they must not change.
- `vite.config.js`: one line added, `build: { assetsInlineLimit: 0 }`, with a comment. **This is the only change outside the brief's list, and it was needed for check 2.** Explained under "Findings".
- `CHANGELOG.md`: this section added at the top.
- `checks/fonts/`: screenshots, the labelled grid, `results.json` and the test harness (see "Test harness").

Not changed, and confirmed by `diff` against the untouched round-6 tree: `vercel.json`, the CSP, `index.html`, `src/styles.css`, `src/ribbon.css`, `src/db.js`, `src/editor.js`, the picker and ribbon components, the screens, the database, and dark-mode logic. The picker is a wrapping chip row with no fixed height, so it needed no scroll container, and none was added.

## Decisions and deviations (please read)

1. **The picker has 22 entries, not 24.** The brief says "all 24 entries" and lists Inter and Amiri among the "existing fonts". In the code, `FONTS` holds only Serif and Handwriting. Inter is the UI font and Amiri is the Arabic fallback inside the stacks; neither is a picker entry. I added exactly the 20 listed fonts and did not make Inter or Amiri picker entries, since that would be a behaviour change the brief doesn't ask for. Tell me if you want them as entries.
2. **Generic fallbacks.** The brief lists serif, sans-serif and monospace. Script and handwriting faces end in `cursive` (the existing Handwriting entry does the same). Creepster ends in `fantasy`. Those are two more generic families than the brief named, chosen for fit.
3. **Bold and italic on 400-only faces.** Lavishly Yours, Mea Culpa, Patrick Hand, Patrick Hand SC, Ubuntu Mono, Pinyon Script, Great Vibes, Yellowtail and Creepster are imported at 400 only, as the brief specifies. When a user taps B or I on those, the browser synthesises bold or italic.
4. **Device fonts** have no files. They are "Trebuchet MS (device font)" with stack `'Trebuchet MS', 'Trebuchet', sans-serif` and "Verdana (device font)" with stack `Verdana, Geneva, sans-serif`, exactly as briefed.
5. **Stored keys:** `lavishly-yours`, `mea-culpa`, `merriweather`, `eb-garamond`, `libre-baskerville`, `playfair-display-sc`, `cormorant-garamond`, `source-sans-3`, `lato`, `patrick-hand`, `patrick-hand-sc`, `ubuntu-mono`, `pinyon-script`, `great-vibes`, `yellowtail`, `creepster`, `cinzel`, `noto-naskh-arabic`, `trebuchet`, `verdana`.

## Findings from testing

- **CSP violations found and fixed.** The first build inlined the smallest font subsets as `data:` URIs (4 blocks: two Lato, two Great Vibes). The CSP `font-src 'self'` refused them, so those characters would have silently fallen back. The baseline build had zero inlined fonts. Fix: `assetsInlineLimit: 0` in `vite.config.js`. The app imports no other assets, so only the fonts are affected. After the fix the built CSS contains no `data:font` and the browser reported zero CSP violations.
- **Pre-existing contrast item, not changed.** The selected chip (for example "Serif" when chosen) has cream text on the `#8F6440` accent at **4.44 : 1**, which is just under the WCAG AA 4.5 threshold. The baseline build gives exactly 4.44, so this predates the fonts. Unselected chips are 10.66 : 1. I did not change the accent colour, because the brief says to change nothing else. It is a one-line change if you want it.

## Check results

**Check 1: `npm install` and `npm run build`: PASS.** Both succeeded. The baseline (round 6 as received) was built first: CSS 48.71 kB (gzip 8.43 kB), JS 607.56 kB (gzip 189.84 kB). After: CSS 109.61 kB (gzip 14.03 kB), JS 609.12 kB (gzip 190.34 kB). The JS increase is 1.56 kB, since the font CSS is a separate file. (`npm` reports 6 audit warnings in existing dependencies. I did not change them, because that is out of scope.)

**Check 2: served with `vercel.json` headers at 127.0.0.1:4174: PASS.**
- Console: zero `console.error` messages and zero uncaught page errors, across the full suite and the legacy-book test. (Warnings were not captured.)
- CSP: zero `securitypolicyviolation` events (after the fix above).
- Network: zero responses with status 400 or above; 43 font requests in the suite, none failed. Every request went to `127.0.0.1:4174`. Nothing else was contacted.

**Check 3: functional tests.** Test file: `checks/fonts/harness/suite.mjs`. The expected font stacks are parsed from `src/theme.js`, not copied by hand.

| Test | Result |
|---|---|
| Ribbon Font select has 22 entries in the briefed order (Serif, Handwriting, then the 20 new labels) | PASS |
| Each of the 22 entries, applied to a selected sentence, sets the computed font stack to the stack in `theme.js` | PASS (22 of 22) |
| Each of the 22 entries produces a distinct text width, except the two device fonts, which fall back to the same sans-serif | PASS (21 distinct; Trebuchet and Verdana match) |
| Settings picker shows 22 chips with the expected labels; each chip changes the preview text's computed font | PASS (22 of 22) |
| Cover-text picker also reads all 22 | PASS |
| `document.fonts.check()` is true for every bundled family, weight and style in the brief (35 combinations across 18 families) | PASS. Every combination has at least one face in the `loaded` state. |
| Arabic in a right-to-left book renders in Noto Naskh Arabic | PASS. Direction is `rtl`, the Arabic text is present, and the Arabic unicode-range subset of Noto Naskh Arabic is `loaded`. |
| Device fonts render differently from the default sans-serif on a machine that has them | **Not testable here: the test machine does not have Trebuchet MS or Verdana.** Measured: both fall back to sans-serif. |
| Picker fits a 390 px phone with no horizontal overflow | PASS. Document scroll width ≤ 390; all 22 chips lie between x = 0 and x = 390 and wrap onto several rows. |
| Existing fonts still work (Serif → Lora, Handwriting → Caveat) | PASS |
| An existing book keeps its font after the upgrade | PASS. A book was created in the round-6 build with Handwriting selected. Its stored record is byte-identical after the new build loads it, and the writing page still renders in Caveat. (`checks/fonts/harness/seed-legacy.mjs`, `dump-legacy.mjs`, `verify-legacy.mjs`) |
| Dark mode: picker and preview text readable | PASS for unselected chips and the preview. Minimum contrast in dark mode across all 22 chips is ≥ 4.5 : 1. |
| Light mode: unselected chips and preview | PASS (min 10.66 : 1 chips, 10.56 : 1 preview) |
| Light mode: selected chip | **FAIL, pre-existing:** 4.44 : 1, identical in the baseline build. See "Findings". |

**Check 4: screenshots: PASS.** The writing page with each of the 18 bundled fonts applied to the same sentence: `checks/fonts/shots/<key>.png` (18 files). The labelled grid is `checks/fonts/shots/bundled-fonts-grid.png`. Also included: the Arabic RTL capture (`arabic-rtl-noto.png`), and the picker in light, dark and 390 px (`picker-light.png`, `picker-dark.png`, `picker-390.png`).

**Check 5: privacy search: PASS, zero matches.** Patterns searched in `src`, `index.html` and `vite.config.js`: `fetch(`, `XMLHttpRequest`, `http://`, `https://`, `localStorage`, `sessionStorage`, `sendBeacon`, `WebSocket`, `EventSource`, `console.log`. The untouched baseline also has zero matches. The built JS and CSS contain 16 `http` strings, the same 16 as the baseline. They are XML namespace identifiers and documentation links inside React, ProseMirror and Dexie, not network requests.

**Check 6: sizes.**
- JS and CSS: see Check 1.
- Font files added to `dist/assets`: **292 files (woff2 and woff), 6,215,668 bytes, which is 6,070 KiB (5.93 MiB).** Of these, the woff2 files are 146 files and 2,820 KiB. Browsers download woff2, so that is the per-visit cost; woff is included because the PWA precache glob matches it.
- PWA precache: 125 entries, 3,097.95 KiB before; 417 entries, 9,228.94 KiB after. **The service worker will download about 6 MB of new font files on the first visit to install the offline cache.** If that matters, the fix is to narrow the workbox glob or the imported subsets; I did not change either.

## Not verified

- **Browsers.** Only Chromium 131, headless, on Linux. No Safari, Firefox, iOS or Android test.
- **Device fonts on a machine that has them.** Not tested (see check 3).
- **Service worker and offline.** Service workers were blocked in the test browser, so the precache, the offline behaviour of the new fonts, and the update flow were not exercised.
- **Vercel itself.** The headers were applied by a local server, from the same `vercel.json`. Vercel's own handling was not tested.
- **Dark mode on the writing page.** Dark mode was tested on the picker and preview only.
- **Italic and bold on 400-only faces.** The synthesised styles look as the browser draws them; I did not judge them.
- **Subset coverage.** I verified the Latin and Arabic subsets that the test text used. I did not test every unicode-range subset (for example Vietnamese, Cyrillic or Greek) for each family.
- **Licence texts.** I read the licence files shipped in the packages, not the upstream font licences. Yellowtail's package ships Apache License 2.0. The brief asked for the licence each package states, so I have reported that. Please confirm it against the upstream font before release; it may be a packaging error.

## Licence (as stated by each package)

| Package | Licence | Note |
|---|---|---|
| `@fontsource/lavishly-yours` | OFL-1.1 | |
| `@fontsource/mea-culpa` | OFL-1.1 | |
| `@fontsource/merriweather` | OFL-1.1 | |
| `@fontsource/eb-garamond` | OFL-1.1 | |
| `@fontsource/libre-baskerville` | OFL-1.1 | |
| `@fontsource/playfair-display-sc` | OFL-1.1 | |
| `@fontsource/cormorant-garamond` | OFL-1.1 | |
| `@fontsource/source-sans-3` | OFL-1.1 | |
| `@fontsource/lato` | OFL-1.1 | Its LICENSE file names the fonts and the OFL. |
| `@fontsource/patrick-hand` | OFL-1.1 | |
| `@fontsource/patrick-hand-sc` | OFL-1.1 | |
| `@fontsource/ubuntu-mono` | UFL-1.0 | Ubuntu Font Licence 1.0. Its own terms apply, not the OFL. |
| `@fontsource/pinyon-script` | OFL-1.1 | |
| `@fontsource/great-vibes` | OFL-1.1 | |
| `@fontsource/yellowtail` | Apache-2.0 | Package LICENSE file is Apache License 2.0. **To confirm against upstream.** |
| `@fontsource/creepster` | OFL-1.1 | |
| `@fontsource/cinzel` | OFL-1.1 | |
| `@fontsource/noto-naskh-arabic` | OFL-1.1 | |

Device fonts (Trebuchet MS, Verdana) ship no files and are not redistributed.

## Test harness

`checks/fonts/harness/` holds the scripts used for checks 2 to 4. They are not part of the app and are not imported by it. They use `playwright-core` and `@sparticuz/chromium` (installed outside the project, since the Playwright browser CDN was blocked), and they point at `/home/claude/...` paths. `run.sh` starts the server, runs one script and stops the server. `seed-legacy.mjs` needs a baseline build (the untouched round-6 `dist`) to create the legacy book.

## Commit

The zip did not include `.git`, so the commit was made in a git repository created from the round-6 tree. That repository has two commits: a baseline commit with the untouched round-6 tree, and then **"Add 18 bundled fonts and 2 device fonts"**, which holds every change above. The baseline commit exists only so the feature commit can be reviewed as a diff. The commit has no co-author lines. `Library-fonts-commit.patch` is included in the outputs so the commit can be applied to the real repository with `git am`.

---

# Changelog: round 6 (Edit tag, full-size loose sheets, visible spiral rings)

> **STATUS: `npm install` and `npm run build` both RAN and SUCCEEDED** (Node 22, npm 10, registry reachable). The final checks were run against a clean `dist` built from the final source, served on `http://127.0.0.1:4174` with the exact headers from `vercel.json` (a small static server in a harness outside the repo). Real Chromium (Playwright) drove the real app: Dexie, Tiptap, the PWA service worker and fonts were all exercised. Only Chromium was tested (see "Not verified").

Base: round 4 (`Library-bindings.zip`), taken as the baseline. No other version was used.

## Commits (one per change, no co-author lines)
1. `3caae0f` Title page: Edit/Done as a text-only margin tag with per-paper ink
2. `b672711` Loose sheets: full hardcover size, plain four-sheet stack, remove rope, knot and tag
3. `91856c8` Spiral rings: large metal loops on the open page, shelf card and cover; phone-safe coil
4. Changelog and check evidence (this commit; adds `CHANGELOG.md` and `checks/` only)

## Change 1: Edit button on the title page
Files: `src/components/TitlePageEditor.jsx`, `src/screens/Write.jsx`, `src/styles.css`.
- No background. The label sits in a 1 px outline, radius 2 px, padding 6 px (drawn as a `::after` outline so it can fade). Same style for "Done".
- `--edit-ink` is set per paper on the title leaf: white and beige `#7A5230`, coffee-stained `#5A3A22`, black `#C9A77F`. The map lives in `TitlePageEditor.jsx`; `theme.js` (paper options) is untouched. `Write.jsx` only passes the paper key.
- Outline is 60 % opacity at rest and 100 % on hover and keyboard focus. Keyboard focus also draws a 2 px ring in the same ink.
- The button itself is a transparent 44 x 44 px tap area; only the small outline shows.

## Change 2: Loose sheets back to full size
Files: `src/components/LooseSheets.jsx`, `src/screens/Shelf.jsx`, `src/screens/Settings.jsx`, `src/styles.css`.
- The loose book is the same `.shelf-book` box as a hardcover (150 px wide, 3:4), so width, height and top position are identical.
- Four offset sheets in the book's paper colour (coffee-stained stains included), each with a soft shadow. The title sits centred on the top sheet in the cover text style (paper ink, same size rule as a hardcover title).
- Rope, knot and tag removed from the markup and the CSS. Open view of loose sheets: unchanged.
- **Extra, small, needed:** `Settings.jsx` still called the loose title a "Title tag", "Title (on the tag)" and "Tag text style". Those labels would now be wrong, so they read "Title", "Title (on the top sheet)" and "Title text style". Nothing else in Settings changed.
- Loose books no longer get the wood background or a box shadow when selected or hovered (the sheets carry the shadow). The selection outline still shows.

## Change 3: Spiral rings clearly visible
Files: `src/styles.css`, `src/screens/Shelf.jsx`, `src/screens/Write.jsx`. (`SpiralCoil.jsx` markup is unchanged.)
- Metal look: light top-left and dark bottom-right edge on each loop (per-side border colours mixed from the ring colour, with a plain-colour fallback), a thin dark outline, a pale halo, a soft drop shadow, and a dark punched slot behind each loop. The halo and slot are what keep black rings readable on dark covers and gold or silver rings readable on light covers.
- Open page: loops 20 x 24 px (single) or 18 x 22 px (double), 14 holes, 2.5 px stroke. Chromium rounds border widths down to whole pixels, so the stroke is a 2 px border plus a 0.5 px inset line. Measured at 4x pixel density it is 2.5 px.
- Double loop: two loops per hole side by side, centred on the fold.
- Phones (under 760 px): loops 16 x 20 (single) or 15 x 19 (double); the page gets 8 px more left padding **for spiral books only**, so the whole coil stays on screen. This makes the page 8 px narrower on phones for spiral books.
- Shelf card and cover: loops 11 x 13 (single) or 10 x 12 (double), 2 px stroke, same metal look, on the spine edge.
- **Shelf cards now draw 10 loops instead of 14.** At 11 x 13 px, 14 loops do not fit a 200 px card without overlapping. The cover and open page keep 14.
- On the shelf, a double-loop spiral book's title starts 20 px further in (`.ring-double`) so it does not run under the wider coil. Hardcover titles are unchanged.

Not changed: `vercel.json`, `package.json`, `package-lock.json`, the CSP, `vite.config.js`, `index.html`, `db.js`, `migrate.js`, the editor, ribbon, guidelines, paper options, checklist screen, home card, dark-mode logic, and the title page text layout. No new packages, no image files. No UI text uses the word "lock".

## Check results

**Check 1: `npm install` + `npm run build`: PASS.** Both succeeded. Build also run again from a deleted `dist`. (`npm install` reports 6 audit warnings in existing dependencies; no dependency was changed.)

**Check 2: clean `dist` served with `vercel.json` headers at 127.0.0.1:4174: PASS.** Full flow (create hardcover, loose and spiral books, edit and save the title page, reload) with the real service worker registered: 0 console errors, 0 console warnings, 0 `securitypolicyviolation` events, 0 failed requests, 0 requests to any other origin (15 requests, all to 127.0.0.1:4174).

**Check 3: pixel checks**
| Check | Result |
|---|---|
| Edit text contrast on white (`#7A5230` on `#FFFFFF`) | PASS 6.82 : 1 |
| on beige (`#7A5230` on `#F5ECD7`) | PASS 5.80 : 1 |
| on coffee-stained (`#5A3A22` on `#EADBBB`) | PASS 7.44 : 1 |
| on black (`#C9A77F` on `#1E1B18`) | PASS 7.61 : 1 |
| Tappable area, "Edit" / "Done" | PASS 44 x 44 / 44.95 x 44 px (same in light and dark theme) |
| Visible outline | label box 36 x 27.6 px ("Edit"), 45 x 27.6 px ("Done"); 1 px, radius 2 px, padding 6 px; button background transparent |
| Outline opacity | 0.6 at rest, 1 on hover, 1 on keyboard focus, 2 px focus ring |
| Loose vs hardcover, same row | PASS both 150 x 200 px, both at y = 108 |
| Loose markup classes | PASS: `shelf-book loose`, `loose-stack`, `loose-sheet s0..s3`, `loose-title`; none contains "rope", "knot" or "tag" |
| Open page loop width, desktop 1280 | PASS single 20 px, double 18 px (needs 18+); 14 holes; 1 or 2 loops per hole; 24 / 22 px tall |
| Open page loop width, phone 390 | PASS single 16 px, double 15 px (needs 14+). Coil spans x 12 to 28 (single) and 4 to 36 (double); page scroll width 390 = viewport |
| Open page loop width, phone 360 | PASS same numbers; scroll width 360 = viewport |
| Shelf card loops | 11 x 13 px single, 10 x 12 px double (target 10 to 12 wide) |
| Cover loops (Opening screen), desktop and 390 phone | 11 x 13 px single, 10 x 12 px double |
| Stroke on the open page | 2.5 px measured at 4x pixel density, horizontal and vertical |

Contrast uses the paper colour sampled from a screenshot beside the button, and the computed text colour.

**Check 4: side-by-side with round 4** (hardcover "Regression book": navy cover, coffee-stained paper; create, shelf, tap twice, title page). Compared pixel by pixel at 2x, in light theme at 1280 px, dark theme at 1280 px and light theme at 390 px:
- Shelf, shelf with the book selected, cover while opening: **0 differing pixels** in all three runs.
- Title page: the only differences are inside the Edit button box (about 4,750 to 4,870 pixels, bounding box 54 x 28 css px at the button). Nothing else differs. Images: `checks/regression-*-title_page-r4_new_diff.png` (round 4, new build, differences in red).
- The loose book is not part of this comparison. Its change is deliberate.

**Check 5: privacy search** across `src`, `index.html`, `vite.config.js` for `fetch(`, `XMLHttpRequest`, `http://`, `https://`, `localStorage`, `sessionStorage`, `sendBeacon`, `WebSocket`, `EventSource`, `console.log`: **PASS, zero matches.** Also no `vercel.json`, `package.json` or CSP change (`git diff` against round 4 is empty for them).

**Check 6: screenshots** (in `checks/`, light and dark theme)
- `edit-button-light-papers.png`, `edit-button-dark-papers.png`: Edit at rest (top), Edit with keyboard focus (middle), Done (bottom), on white, beige, coffee-stained and black paper.
- `shelf-light-loose-beside-hardcover.png`, `shelf-dark-loose-beside-hardcover.png`, plus `shelf-light-full.png` and `shelf-dark-full.png`. The full shelves also show all four ring colours (silver, black, gold, rose) on a dark cover (`#3B3329`) and a light cover (`#C9A227`), single and double.
- `open-page-{light,dark}-{silver,black}-{single,double}-{dark,light}.png`: open page on desktop. `open-page-phone390-*.png`: open page on a 390 px phone. `cover-*.png`: Opening screen covers.
- Shelf, spiral single and double in silver and black: in `shelf-*-full.png`.

## Not verified / honest notes
- **Browsers:** only Chromium (desktop viewport and phone-sized viewports) was run. Not tested: Safari, Firefox, a real iPhone or Android device, or the installed PWA window. The metal edges use `color-mix`, with a plain-colour fallback in `@supports`; the fallback path was not rendered.
- **Weakest ring and cover pairs:** all four colours are visible on both covers, but black on the dark cover and gold on the light (gold) cover read the least strongly. They are held up by the outline, halo and slot, not by colour contrast. I judged this by eye from the screenshots; there is no numeric pass or fail for it.
- **Open-page spacing:** 14 loops of 24 px on a tall desktop page leave visible gaps between loops. The spec said about 14, so I kept 14.
- **Round-4 phone overflow:** round 4 reported 8 px of horizontal overflow on the writing screen at 390 px with a hardcover book. I did not re-measure that case. Spiral books measured no overflow at 390 or 360 px.
- **Existing data:** nothing touches the database schema, so existing books were not re-tested beyond the fresh books created in the checks.
- The loose book in its selected (first-tap) and hover states was checked by CSS reading only, not by screenshot.

---

# Earlier round (archived text from round 4, not updated)

> **STATUS: `npm install` and `npm run build` could NOT be run.** The build sandbox cannot reach the npm registry (DNS fails for registry.npmjs.org and the proxy refuses it), and there is no `node_modules`. **Checks 1 and 2 (real build; `dist` served with the vercel.json headers) have NOT passed, and I have not claimed them.**
>
> What was run instead: a test harness outside the repo that bundles the real `src/` files with esbuild and React 19, uses a Dexie-compatible shim over real IndexedDB, and replaces Tiptap with a plain textarea. It was served on 127.0.0.1:4174 with the CSP and headers from vercel.json. Dexie, Tiptap, the PWA/service worker and web fonts were **not** exercised. Please run `npm install && npm run build && npm run preview` before relying on this round.
>
> **Known failure (pre-existing, not introduced here):** on a 390px phone the writing screen is 398px wide, so there is 8px of horizontal overflow. I measured the same width at commit 9753aec (before round 4) with a hardcover book, so it is not caused by the binding work. The writing screen, ribbon and editor were out of scope and are unchanged. The check is recorded as a FAIL below.

## Commits
1. `c266d04` Editable title page on the writing screen (section 1)
2. `27d5dca` Shelf: hover pull-out for mouse users (section 2)
3. `9498c59` Book binding: hardcover, spiral (single or double loop, four colours) (section 3)
4. `2ad4214` Loose sheets with a rope: no cover, title on a tag (section 4)
5. Changelog: round 4 (this commit)

No co-author lines.

## Changed files (vs. 9753aec)
| File | Change |
|---|---|
| src/autosave.js | `queueBookPatch(bookId, patch)` added. Book patches are written in the same transaction as page saves. |
| src/binding.js (new) | `bindingOf`, `ringStyleOf`, `ringColourOf`. Defaults: hardcover, single, silver. |
| src/components/TitlePageEditor.jsx (new) | Title page with Edit/Done. Edit shows four fields: subtitle (120), author (120), date (60), dedication (400). Done calls `flush()`. |
| src/components/SpiralCoil.jsx (new) | CSS coil: 14 holes per page height, single or double loop, colour via `--ring`. |
| src/components/LooseSheets.jsx (new) | Four offset paper sheets, knot, rope, and a tag showing the cover title. |
| src/db.js | Dexie v4: existing books get `binding: 'hardcover'` (text unchanged). `createBook`, `importBookFile` and export handle the binding fields, with fallbacks for bad values. |
| src/theme.js | `BINDINGS`, `RING_STYLES`, `RING_COLOURS` (silver, black, gold, rose). |
| src/screens/NewBook.jsx | Binding choice (Hardcover / Spiral / Loose sheets), ring style and colour for spiral. Cover colour hidden for loose sheets. |
| src/screens/Settings.jsx | Binding and ring options can be changed. Loose sheets: "Title tag" section, no cover colour. |
| src/screens/Shelf.jsx | Spiral coil on covers, loose-sheet stack with tag, hover pull-out class. |
| src/screens/Opening.jsx | Spiral coil on the opening cover. Loose sheets skip the cover and open faster. |
| src/screens/Write.jsx | Title page uses TitlePageEditor. Spiral coil in the spread. Loose sheets: no spine, no cover page, title page is the first sheet. |
| src/styles.css | Title page edit styles, hover pull-out (only `hover: hover` + `pointer: fine` + motion allowed), coil, loose stack and rope, loose-sheet spread. |

Not changed: vercel.json, package.json, CSP, Home.jsx (home card), Checklist.jsx, the editor, ribbon, guidelines, dark-mode logic. No new npm packages, no image files, no network calls, no storage APIs.

## Check results
**Check 1: `npm install` + `npm run build`. NOT RUN.** Registry unreachable.

**Check 2: serve `dist` with vercel.json headers at 127.0.0.1:4174; zero console errors and zero CSP violations. NOT RUN against `dist`.** The harness used the same headers and CSP, and all four browser suites reported zero console errors. Chromium reports CSP violations as console errors, so this is indirect evidence only.

**Check 3: per-feature tests (Playwright on the harness):**
- Title page (s1): **12/12 pass.** Edit/Done; Done persists; autosave without Done persists after 3.8s; reload keeps subtitle, author, date and dedication; the cover title is never printed on the title page; empty fields print nothing; editing the cover leaves the title page alone.
- Hover and touch (s2): **15/15 pass.** Desktop: lift of 12px, scale 1.04, 180ms ease-out, shadow grows, hover never opens a book, no pull-out with reduced motion. Phone emulation: no hover effect; first tap lifts, second tap opens.
- Bindings and migration (s3): **24/24 pass.** Hardcover is the default; spiral single has 14 holes in silver; double has 28 loops in gold; coil on the shelf; text unchanged across binding changes and reload; import falls back on bad ring values; an import from before bindings existed becomes hardcover.
- Loose sheets (s4): **27/28.** One FAIL: phone horizontal overflow 398px vs 390px (the pre-existing issue above). Everything else passes, including no cover, no spine, and the title page as the first sheet.
- Light and dark: all four bindings were checked on the shelf and in open views (see check 4).

**Check 4: screenshots.** 16 PNGs were generated in light and dark: shelf with all bindings, shelf hover, title page with and without Edit (and editing), open hardcover, open spiral single, open spiral double, open loose sheets. Reviewed by eye: light and dark shelf (all four bindings), light hover, light title page editing, light spiral double open, dark loose title page. The rest were generated but not individually re-viewed. They are sent with this round.

**Check 5: privacy grep.** `fetch(`, `XMLHttpRequest`, `http://`, `https://`, `localStorage`, `sessionStorage`, `sendBeacon`, `WebSocket`, `EventSource`, `console.log` across src, index.html and vite.config.js: **zero matches.** Also no UI text contains the word "lock".

**Check 6: migration.** A real v1 IndexedDB was seeded with an old book (no binding field). Opening the app ran the v4 upgrade. The book became hardcover, its cover title and text were kept, the shelf shows no coil, and the text "Old text survives the upgrade" was intact. **Pass on the harness**, using the real upgrade code with the Dexie shim, so it is not proof for real Dexie.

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

## Round 3: shelf covers (branch feature/shelf-checklists)

Changed files: `src/screens/Shelf.jsx`, `src/styles.css` (only). Home card, database, migrate.js, editor, ribbon, checklists, vercel.json, package.json and the CSP are untouched.

What changed
- Books inside a shelf are drawn as upright front covers: 3:4, 4px corners, background = `book.cover.colour` (inline), darker hinge strip on the left (6% of width, `--cover-spine`), cream page-block lines on the right (`--surface` / `--line-soft`), soft shadow beneath, and a shelf board (`--wood`) under the row.
- Cover title uses `book.cover.textStyle` via the existing `textCss` and `onColor`, centred, scaled to 50% (max 30px) for a 150px cover, clipped at 3 lines.
- "+ New book" is an empty cover outline (same size, dashed border, centred label) and stays last.
- Layout is a wrapping grid (150px columns), so narrow phones wrap to a second row instead of scrolling.
- Two-tap, arrow keys, Enter, Escape, empty-space tap and 44px targets are unchanged. Reduced motion removes the lift transition and transform; the selection still shows via shadow and outline.
- Removed the old picture-based `.slot` / `.dot` / `.shelf-grid` styles, which only the shelf used. The `/shelf_*.png` images are no longer referenced by the shelf (files remain in public/, unused by this screen).

Check results

IMPORTANT: npm install and the real Vite build could not run here. The sandbox cannot reach registry.npmjs.org (DNS fails, and the egress proxy returns 403 for it), and the npm cache lacks Vite, Dexie and Tiptap. So checks 1 and 2 (npm install/build, `vite preview` on port 4174) were NOT run. The checks below ran on a harness: the real `src/screens/Shelf.jsx` and `src/styles.css`, bundled with the local esbuild and React 19, with the database replaced by an in-memory fixture (`dexie-react-hooks` and `db` stubbed). The harness was served on http://127.0.0.1:4174 with the exact CSP and headers from vercel.json and driven in Chromium.

| Check | Result |
|---|---|
| 1. npm install / npm run build | NOT RUN (no registry access) |
| 2. Serve with vercel.json headers, console clean | Harness only: served with the vercel.json CSP; console 0 errors, CSP 0 violations. Not the real `dist` build |
| 3a. One book shows as a front cover with title and colour | PASS (150x200, 3:4; colour rgb(143,100,64); title present; hinge and page strips present) |
| 3b. Three books, distinct colours, "+ New book" last | PASS |
| 3c. Long title (40 chars) and very long title: 3-line clip, inside cover | PASS (both clamp to 3 visible lines and stay inside the cover) |
| 3d. Two-tap: lift without open, second tap opens, another tap moves selection | PASS (translateY(-8px), 0.15s transition, open:b2 only on second tap) |
| 3e. Keyboard: arrows move, Enter opens, Escape clears | PASS |
| 3f. Reduced motion: no lift | PASS (transform none, transition 0s) |
| 3g. Light and dark | PASS for computed styles and screenshots; visual review done on screenshots |
| 3h. 390 px: no horizontal overflow, targets >= 44px | PASS (page and row scrollWidth 390/358, no overflow; covers wrap two per row; all targets 150x200) |
| 4. Screenshots: 1 book, 3 books, selected, light and dark, long title, 390 px | Produced (see files in the scratchpad `shots/` folder and the attached images) |
| 5. Privacy grep (fetch(, XMLHttpRequest, http://, https://, localStorage, sessionStorage, sendBeacon, WebSocket, EventSource, console.log) over src, index.html, vite.config.js | PASS: zero matches |

Defect found and fixed during checks: the covers had a default button border (grey in light, light in dark). `border: 0` added to `.shelf-book` and `.shelf-new` covers; re-tested.

Not verified
- The real build, `vite preview`, the service worker, and the real Dexie data path inside the shelf (the harness stubs the database).
- Fonts: the harness does not load the bundled @fontsource fonts, so text metrics may differ slightly on a real device.
- Branch: the repository had no `feature/shelf-checklists` branch; these commits were made on a new local branch of that name from `main`, which holds the round 1 and 2 commits.
