# My Library (first version)

Local-first virtual book-writing PWA. Books live in the browser (IndexedDB via Dexie). No server, no accounts.

## Run

```bash
npm install
npm run dev          # localhost only
npm run build && npm run preview   # test offline mode and installation
```

## Files you need to add to `public/`

- `shelf_empty.png` and `shelf_with_book.png` (used as-is as shelf slot backgrounds)
- (Included now: shelf images and icon-192.png and icon-512.png.)

Until the shelf images are there, slots show flat shelf-wood color instead.

## Assumptions

- Each shelf image is one slot tile (`shelf_with_book.png` per book, `shelf_empty.png` for the "+ New book" slot); sizing may need a tweak once the images are in.
- Languages offered: English and Arabic. Arabic turns RTL on by default.
- Per-paragraph direction uses CSS `unicode-bidi: plaintext` (the textarea equivalent of `dir="auto"` per paragraph).
- Text styles apply to a whole book (page text) or the title, not to selections. "Title" makes the text larger, bold and centered.
- "Title and cover text" is the book title as shown on the cover and the title page.
- A book opens to the spread with its last page; a brand-new empty book opens to its title page.
- Spreads are not mirrored for RTL books; only text direction changes.
- Narrow screens show one leaf at a time in the same order (blank, title page, page 1, ...).
- The last remaining page can't be deleted (use "Clear page" instead), so a book never has zero pages.
- The backup reminder shows when a book changed since its last export and 14+ days have passed; "Later" snoozes it 7 days.
- Duplicate is included (it was easy).

## Changes in this version

- Word-style formatting: select text and change font, size, bold, italic, underline, title, color, alignment, and bullet or numbered lists. Changes apply only to the selection (or the next text you type).
- Pages are rich text (stored as a document per page). Books written with the earlier version are converted automatically when opened.
- Ruled guidelines are on by default. Toggle them from the ribbon.
- Previous and Next buttons sit under the page.
- Book default: font and size, used for new text. Set it in Book settings.
