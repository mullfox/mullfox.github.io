# mullfox.com

The Mullfox website, served by GitHub Pages: the studio's landing page, support, the press kit and the privacy
policy for Star Battle (and later apps). Plain HTML, one stylesheet and a little JavaScript; no build step.

- `index.html`: the landing page. Hero, Star Battle with its pinned dusk-hill scene, a playable 6×6 puzzle,
  Codename Ember (the action game), films, puzzle licensing for publishers, and the studio's stance.
- `support/index.html`: contact and common questions. The app has no support URL of its own; it sends people
  to support@mullfox.com, and this page is where the site points them.
- `press/index.html`: fact sheet, logos, Mull and pictures. The downloads live in `press/files/`.
- `privacy/index.html`: the privacy policy, linked from the app's Settings and from both store listings, so its
  URL must never change. Its text is plain `h2`, `p` and `ul` inside `<div class="prose policy">`; a new
  section needs no classes.
- `css/site.css`: the whole design. Colours are the brand's (`design/brand`) and the app's night tokens.
- `js/main.js`: the landing page's motion (scroll-linked scenes, entrances, the header, the films reel).
  `js/puzzle.js`: the playable puzzle, with the game's real hints. `js/page.js`: the inner pages' header,
  menu, entrances, Mull on his hill, and the "On this page" list, which it builds from the page's `h2`s.
- `js/mull.js`: the live Mull, one drawing posed by springs, with no dependencies. `js/stage.js` puts him on a page.
  The source is `design/brand/mascot/rig/mull.js`; edit it there, then run `node build-site.mjs <this folder>` from
  that folder. It copies the rig and refreshes the generated drawings in all four pages (between the `<!-- land -->`,
  `<!-- ground -->` and `<!-- mull-… -->` markers), so never edit those by hand.
- `js/vendor/anime.esm.min.js`: anime.js 5.1.0 (MIT, licence beside it), self-hosted.
- `fonts/`: Fraunces 600 and Manrope 500/700/800, subset to Latin as woff2, with their SIL OFL licences.
- `img/`: logos and Mull's stills from the rig (`logos.py` and `stills.mjs`), the dusk hill's five plates and the astronomer from
  the app, and the printed puzzle sheets. `media/`: the studio ident and its poster.

**Every file a page loads comes from this site.** No analytics, trackers, CDNs or Google Fonts, so no page
makes a third-party request. Keep it that way: self-host anything new.

**Motion rules.** Every animation has a reduced-motion fallback (`html.rm`), and content stays visible if
scripts fail: hidden start states apply only under `html.js`, which the page drops after 4 seconds if
`main.js` never ran. Mull moves only through the rig: new acting is a
mood or a cue in `mull.js`, never a CSS transform on his parts. He runs only while on screen, and with reduced motion
the still drawing already in the page stays.

**Day and night.** The hero, and the hill at the top of each inner page, follow the visitor's clock: day from 6:00 to 19:00, night otherwise. Add `?sky=day` or
`?sky=night` to look at either.

When the app changes what it does with data, update the policy and its date before the app version ships.

Rebuilding the font subsets (fonttools and brotli; source TTFs from `@expo-google-fonts/fraunces` and `/manrope`):

```
pyftsubset Manrope_500Medium.ttf --flavor=woff2 --layout-features=kern,liga,calt,lnum,tnum,case --no-hinting \
  --desubroutinize --output-file=fonts/manrope-500.woff2 \
  --unicodes=U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2009,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2032-2033,U+2039-203A,U+20AC,U+2122,U+2190-2193,U+2212
```
