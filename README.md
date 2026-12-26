# unpacker

A one-page website that unpacks ZIP and RAR archives. Everything happens in the browser: archives are never uploaded.

- The interface is in Chinese by default, with a button to switch to English
- Download files one at a time, or all together as a ZIP
- Opens password-protected archives
- Chinese text in GBK or Big5 is detected and saved as UTF-8, and garbled Chinese file names in ZIPs are repaired. You can pick the encoding yourself or keep the original.

## Run it

There is no build step. Open `index.html`, or serve the folder:

    python3 -m http.server

To publish with GitHub Pages, set **Settings → Pages** to deploy from the `main` branch, `/ (root)`.

When you change a CSS or JavaScript file, raise the `?v=` number in `index.html`, so browsers don’t keep using an old copy.

## Source

| Path | What it does |
| --- | --- |
| `index.html`, `css/style.css` | Page and styles |
| `js/app.js` | File list, previews, saving |
| `js/i18n.js` | Chinese and English interface text |
| `js/archive.js` | Opens ZIP and RAR, creates ZIP |
| `js/encoding.js` | Detects and decodes Chinese text |
| `lib/` | zip.js and node-unrar-js, with their licences |
| `tools/build-unrar.py` | Rebuilds `lib/unrar.js` |
| `test/` | Encoding and translation tests: `node --test` |

## Limits

- Split archives (`.part1.rar`) and some RAR files from the 1990s don't open.
- Archives that unpack to more than 500 MB are refused.
- Only plain text formats are converted: txt, text, md, csv, tsv, srt, ass, ssa, lrc, vtt, log, nfo.
