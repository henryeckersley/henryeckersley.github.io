# Henry Eckersley

[henryeckersley.github.io](https://henryeckersley.github.io/)

GitHub Pages publishes the static files in this branch. To run locally, use `python3 -m http.server 3000` and open http://localhost:3000. No bundler, API keys or package installation are required.

## Sections

- [Current work](https://henryeckersley.github.io/policy/) starts with LegiCycle. Its product gallery uses screenshots from [LegiCycle](https://legicycle.ai/). The Capitol photograph is also courtesy of LegiCycle.
- [Research](https://henryeckersley.github.io/research/) groups papers and demonstrations by public policy, economics and voting theory. Filters can be linked directly with #policy, #economics or #voting. Existing paper links under `/policy/` still work. Text and print pages for two papers come from the PDFs in `media/`. The page images are under `media/pages/`. The two December notes appear as summaries.
- [Journalism](https://henryeckersley.github.io/journalism/) includes the searchable story archive. The former publications link opens the archive. The SSRN link appears alongside *Stuck in the Past*.
- [Technology](https://henryeckersley.github.io/technology/) runs the three short demonstrations locally. The portrait has a single photographic source and five aligned treatments. A mask keeps the backdrop outside the frame.
- [About](https://henryeckersley.github.io/about/) includes contact links.

## Sources and credits

The home page pairs four direct links with Selected work. The optional lens in `js/lens.js` refracts the playing film with a small WebGL 2 shader. A local copy of [GSAP](https://gsap.com/standard-license/) interpolates the lens settings. The buttons, background, swipe gestures and project links work independently of WebGL. It runs with static stills before video playback, with reduced motion or when data saving is enabled. Aerial footage by K on Pexels, edited for the site under the [Pexels license](https://www.pexels.com/license/). The [site information page](https://henryeckersley.github.io/site/) lists each source, privacy details and type licenses.

When adding a new page, update the sitemap, llms.txt, structured data and the relevant image in `media/social/`. Use the canonical trailing-slash URL. The archive aliases and original project URLs remain valid. GitHub Pages uses a custom noindex 404.

The income model uses the Lorenz curve L(x) = xᵃ, which gives G = (a − 1)/(a + 1). The chart in *Cued to Conform* uses Table 1 of the June 2026 manuscript.

*Senior Sunrise* and Ethics Bowl photographs by Henry Eckersley for The Southerner. Flock reporting by Henry Eckersley and Max Zelniker. Interview portrait from the Emily Bender story. Documentary still from *Thinking in Threes*.

The local demos use a snapshot of Henry’s [FirstVote pilot](https://github.com/henryeckersley/FirstVote-Index/tree/946b812f9676f7c820b27a3e93d711d846a5c197), [Civic Optics core](https://github.com/henryeckersley/civic-optics-protocol/tree/5ae42ae671a07d02568c76df43da31e5212e41f4) and [Syntax Relay formatter](https://github.com/henryeckersley/Syntax-Relay). Refresh the pilot date in the Technology page alongside any update to `media/counties.json`.

DM Sans, UnifrakturMaguntia, EB Garamond, Hanken Grotesk and IBM Plex Mono are self-hosted. Interface glyphs use Lucide. Licenses are in `media/`.
