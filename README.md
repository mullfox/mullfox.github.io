# mullfox.com

The Mullfox website: the support page and the privacy policy for Star Battle (and later apps). Plain HTML and
one stylesheet, served by GitHub Pages, in the Star Battle app's design (the night sky, Fraunces titles, Manrope
text, gold and teal on navy).

- `index.html`: support (contact, common questions, refunds)
- `privacy/index.html`: the privacy policy, linked from the app's Settings and from both store listings.
  Its text is plain `h2`, `p` and `ul` inside `<main class="policy">`; a new section needs no classes.
- `style.css`: the whole design. Colours are the app's tokens (`apps/starbattle/src/design/tokens.ts`).
- `fonts/`: Fraunces 600 and Manrope 500/700/800, subset to Latin as woff2, with their SIL OFL licences.
- `img/`: the far starfield and the astronomer, from the app. `star.svg` is the mark and the favicon.

**Every file a page loads comes from this site.** No scripts, analytics, trackers, CDNs or Google Fonts, so the
privacy page makes no third-party requests. Keep it that way: self-host anything new.

When the app changes what it does with data, update the policy and its date before the app version ships.

Rebuilding the font subsets (fonttools and brotli; source TTFs from `@expo-google-fonts/fraunces` and `/manrope`):

```
pyftsubset Manrope_500Medium.ttf --flavor=woff2 --layout-features=kern,liga,calt,lnum,tnum,case --no-hinting \
  --desubroutinize --output-file=fonts/manrope-500.woff2 \
  --unicodes=U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2009,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2032-2033,U+2039-203A,U+20AC,U+2122,U+2190-2193,U+2212
```
