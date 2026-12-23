# Henry Eckersley

[henryeckersley.github.io](https://henryeckersley.github.io/)

GitHub Pages publishes the static files in this branch. To run the site locally, use `python3 -m http.server 3000` and open http://localhost:3000. There is no build step.

## How the site is organized

The site is a building with five rooms in a line, one for each section. Each section’s page is the one large thing on its room’s wall. Signs beside the front door lead straight to each page. Henry comes out to meet you, waves and shows you in. Scrolling walks you through the rooms. You step up to a wall to read its page, and back into the room at the end of it.

| Section | Address | Room | On the wall |
| --- | --- | --- | --- |
| Current work | [/policy/](https://henryeckersley.github.io/policy/) | Marigold | LegiCycle board |
| Research | [/research/](https://henryeckersley.github.io/research/) | Blue | Bookcase |
| Journalism | [/journalism/](https://henryeckersley.github.io/journalism/) | Salmon | Newspaper |
| Technology | [/technology/](https://henryeckersley.github.io/technology/) | Green | Screen |
| About | [/about/](https://henryeckersley.github.io/about/) | Pale blue | Photo board |

[All work](https://henryeckersley.github.io/find/) lists everything in one searchable page. Six papers and models live under `/policy/`. Each of the seven working papers has a page to read under `/research/`, such as `/research/stable-lotteries/`, and a PDF under `/research/papers/`, with a shared archive of sources and checks. Old addresses such as `/publications/` still redirect.

## Files

- `css/site.css` styles every page.
- `js/rooms.js` draws the building with WebGL 2 and moves you between its walls. It also flies the flag outside the last window, whose stripes match the chart on the About page. It loads the next page in place, so the building stays on screen, and every page still works at its own address. The soft light is baked into `media/rooms/`, where `room1.webp` is a room out of the sun and `room1s.webp` the same room in it. The page works out where the sun falls and mixes the two, so it moves as you walk. The same folder has the still pictures that replace the building when motion is reduced, data saving is on or WebGL is missing.
- `js/script.js` runs the story filters, galleries, charts and page readers. `js/find.js` runs the search on All work.
- `js/henry.js` draws Henry in the lobby. `media/rooms/henry.bin` holds him as one skin over fifteen bones, with small pictures of his head: the front is `media/pixel.png`, and the sides, back and top are painted to match.
- `js/portrait.js` plays the Technology screen: rolling numbers, then Game Boy greens, then color. It draws from `media/pixel.png` and `media/type.png`, and its faults spread to the page around it.
- `js/lab.js` runs FirstVote, Civic Optics and Syntax Relay on the Technology page. `js/outreach.js` runs the LegiCRM demo there, with one invented day of outreach.

The room images show the tops of the five section pages. If one of those changes, its picture in `media/rooms/` (`art1.webp` to `art5.webp`) needs to change with it. The links on the bookcase and the newspaper in `index.html` sit over the same pictures.

When adding a page, update the sitemap, the structured data and the matching image in `media/cards/`. `robots.txt` lists the sitemap twice: once here and once as a mirror of `main` on jsDelivr, because Google often can't read sitemaps on github.io. Use the canonical address with a trailing slash.

## Sources and credits

The LegiCycle logo, design samples and House chart in Current work are shown courtesy of LegiCycle. The view through the window in About comes from K’s aerial footage on Pexels, under the [Pexels license](https://www.pexels.com/license/).

*Senior Sunrise* and Ethics Bowl photographs by Henry Eckersley for *The Southerner*. Flock reporting by Henry Eckersley and Max Zelniker. Interview portrait from the Emily Bender story. Documentary still from *Thinking in Threes*. The [site information page](https://henryeckersley.github.io/site/) has privacy details and type licenses.

The income model uses the Lorenz curve L(x) = xᵃ, which gives G = (a − 1)/(a + 1). The chart in *Cued to Conform* uses Table 1 of the June 2026 manuscript.

The tools on the Technology page use a snapshot of the [FirstVote pilot](https://github.com/henryeckersley/FirstVote-Index/tree/946b812f9676f7c820b27a3e93d711d846a5c197), the [Civic Optics core](https://github.com/henryeckersley/civic-optics-protocol/tree/5ae42ae671a07d02568c76df43da31e5212e41f4) and the [Syntax Relay formatter](https://github.com/henryeckersley/Syntax-Relay). Refresh the pilot date on the page alongside any update to `media/counties.json`.

The site is set in Public Sans. The newspaper uses EB Garamond and UnifrakturMaguntia, the book covers EB Garamond and IBM Plex Mono. Formulas use STIX Two Math, and the captions in About use Reenie Beanie. Icons come from Lucide. Licenses are in `media/`.
