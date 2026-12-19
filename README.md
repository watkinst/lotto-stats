# Lotto Stats
[![CI](https://github.com/watkinst/lotto-stats/actions/workflows/ci.yml/badge.svg)](https://github.com/watkinst/lotto-stats/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js 26+](https://img.shields.io/badge/node-%3E%3D26-brightgreen.svg)](.nvmrc)

Unofficial results, statistics and odds for lotteries sold in Atlantic Canada: Lotto Max, Lotto 6/49, Daily Grand and Atlantic 49. In English and French. Includes a ticket check and a draw simulator, and is built with plain HTML, CSS and JavaScript: with no framework or bundler.

**Live site: [lottery.tdub.ca](https://lottery.tdub.ca)** (en français : [lottery.tdub.ca/fr/](https://lottery.tdub.ca/fr/))

<p align="center">
  <img src="docs/screenshots/desktop.webp" alt="The Lotto Max page on a computer, with the latest winning numbers and the next jackpot" width="70%">
  <img src="docs/screenshots/phone.webp" alt="The same page on a phone" width="24%">
</p>

> This is an unofficial project. It is not affiliated with or endorsed by Atlantic Lottery.

## Features
The home page links to a page for each game, e.g. `/lotto-649/`, with:

- **Latest draw:** the winning numbers, any extra draws (Maxmillions and MaxPlus, Daily Grand Bonus Draws, Lotto 6/49's Gold Ball draw), the next jackpot, and a countdown to the next draw. Also Atlantic Lottery's add-ons: the night's Tag number, and for Lotto Max, Twist, with their prizes and winners in a section that opens when asked. One Tag number is drawn each night for every game, so its winners are that night's, whatever game the Tag was bought with. Twist's 8 numbers are Lotto Max's 7 and its Bonus; its results come from the API separately, as `TWIST30` (`twistApiName` in the game's definition), and are shown only if they're for the same draw. Both are sold only in Atlantic Canada.
- **Your numbers:** pick your numbers (or use Quick Pick). They're saved in the browser, separately for each game.
- **Ticket check:** choose a draw date to see that draw's numbers with yours highlighted, and what your ticket won, including any extra draws.
- **Past draws:** what your numbers would have won in every draw Atlantic Lottery has results for.
- **Draw simulator:** plays your numbers in millions of simulated draws until you stop it or they win the jackpot, with the exact odds of each prize alongside. **Share** sends the result with a link that opens the simulator with the same numbers: the device's share sheet where there is one, otherwise the clipboard.
- **Statistics:** how often each number was drawn, the most and least drawn numbers, and the prizes won.
- **Atlantic Canada winners:** where in Atlantic Canada the bigger prizes were won.

<p align="center">
  <img src="docs/screenshots/simulator.webp" alt="The Lotto Max draw simulator after 24 million draws, about 232,000 years of play, without winning the jackpot" width="80%">
</p>

Every page is also in French, under `/fr/`, e.g. `/fr/lotto-649/`. Each page links to the other language.

## How it works
The results come from the [Atlantic Lottery API Proxy](https://github.com/watkinst/atlantic-lottery-node-proxy-server), which makes Atlantic Lottery's winning numbers API usable from a web page. The pages use a local copy of the proxy when it runs on `localhost`, and the hosted one otherwise (see `public/js/config.js`).

Each game's rules are described in `public/js/games.js`: how many numbers to pick, the range, how the bonus number works, the prize levels and the extra draws. The rest of the code works from those descriptions, so it has nothing specific to any one game.

The app is in `public/` and is served as is: the browser loads the JavaScript as ES modules. Types are checked with TypeScript using JSDoc comments, so there's nothing to compile.

### Pages
Each game has its own page so that search engines can find it, with the game's name in its title, headings and FAQ. The pages are made from the templates in `templates/`, the game definitions and the text by `npm run build`, which writes, in English and in French:

- `public/index.html` and `public/fr/index.html`, the home pages
- `public/<game id>/index.html` and `public/fr/<game id>/index.html` for each game
- `public/about.html` and `public/fr/a-propos.html`, the About pages, and `public/privacy.html` and `public/fr/confidentialite.html`, the privacy policies
- nine guides, such as `public/lottery-odds.html` and `public/fr/probabilites-loterie.html`, listed on the home page
- `public/404.html`, the page for addresses with nothing at them, in both languages
- `public/sitemap.xml`, which `public/robots.txt` points search engines to

Each game's page is built with its latest results: the winning numbers, the next jackpot, the frequency chart, the hot and cold numbers, the prizes won and the Atlantic Canada winners. The build gets them from the hosted proxy and renders them with the same views the browser uses, through a small stand-in for the browser's `document` (`scripts/static-dom.js`). Search engines and link previews, which may not run JavaScript, see the results in the HTML. If the proxy can't be reached or its results look wrong, the build fails rather than write pages without them. For Lotto Max and Lotto 6/49, whose jackpots grow from draw to draw (`growingJackpot` in the game definitions), the page's title and description also lead with the next jackpot, such as "Lotto Max winning numbers and $65 million jackpot", so search results and shared links show it.

Every page's description is at most 160 characters, since search engines cut longer ones off and Bing reports them as errors. The ones made from results go through `fitDescription` (`public/js/format.js`), which leaves out the less important parts when there isn't room, and the tests check the length of them all.

The generated pages aren't committed: the host builds them on every deploy, and the proxy has the host redeploy after each draw (see [Deployment](#deployment)). The game pages share the same scripts, which read the game from the `data-game` attribute on the page's `<html>` element and the language from its `lang` attribute, then load the latest results again and add the countdown to the next draw. If the results can't be loaded, the ones the page was built with stay.

Each page has a canonical URL, `hreflang` links to its other language, and Open Graph tags, so links shared on social media and in messages show a title, a summary and a preview image. Each also has structured data (JSON-LD, made by `scripts/structured-data.js`) for search engines: the site's name on the home pages, breadcrumbs on the other pages, and the questions and answers on the game pages. In the sitemap, each game page's entry is dated with its latest draw (`lastmod`), so search engines fetch it again after a draw, and the home pages, whose game cards show each game's next draw, with the latest draw of any game; the other pages have no date, since their content doesn't change with the draws. The images are in `public/images/og/`, with the French ones in `public/images/og/fr/`; `npm run og-images` remakes them with Google Chrome (set `CHROME_PATH` if it isn't installed in the usual place for macOS).

Every past draw has a page too, such as `/lotto-max/2026-12-11/`, and so does each year, such as `/lotto-max/2026/`, which lists its draws. The draws are the ones saved in `data/` and the ones the proxy has, so a new draw gets its page from the redeploy that follows it, saved or not. A draw has no page until all its results are out: its numbers, prizes and Tag prizes. So that search engines see pages worth showing rather than copies of one another, each draw's page is about that draw: whether its jackpot was won, where, and how long it had waited, the winners of each prize by region, the extra draws, the winners in Atlantic Canada, and when each number had last come up. `scripts/draw-facts.js` works those out from that draw, the ones before it and the one right after it only, so a past draw's page doesn't change as more are held, and the sitemap can date it with its draw. The tests build every saved draw's page in both languages, and check that each has all its sections and that no two have the same title, description or text. Draws from the last two weeks get a link preview image with their numbers, and older ones use their game's.

Each Atlantic province has a page with its biggest recent wins, such as `/new-brunswick-lottery-winners/` and `/fr/gagnants-loterie-nouveau-brunswick/`: the 25 biggest, the 10 latest, and the towns and counties where the winning tickets were sold. It lists prizes of $10,000 or more (`MIN_PRIZE` in `scripts/province-wins.js`) from every game, Tag and Twist, in the same draws that have pages. The pages say how far back the results go, since they can't claim to have the biggest wins of all time. The sitemap dates each one with its latest win. The results never name a winner, only where the ticket was sold.

A game page's link preview shows its latest draw. Its description starts with the winning numbers, and the build draws its preview image with them (`scripts/preview-images.js`): the image is drawn as SVG and turned into PNG by [resvg](https://github.com/yisibl/resvg-js), so the build needs no browser, with the fonts in `fonts/` (Inter and JetBrains Mono, both under the SIL Open Font License). The images are written to `public/images/og/draws/`, named after their draw, such as `lotto-max-2026-12-08.png`, so apps that remember a preview by its address show each new draw's; they aren't committed. If an image can't be drawn, the build carries on and that page uses the game's fixed image from `npm run og-images`.

The game pages' scripts are ES modules that import one another, up to five files deep. So that a browser doesn't have to download each one before finding the next, the build follows the imports from `public/js/main.js` and lists every file in the page's head with `<link rel="modulepreload">`, and the browser fetches them all at once. On a slow phone connection, the scripts finish about a third of a second sooner. The list is made at each build, so it stays right when the imports change.

The site can be saved to a phone's home screen or installed as an app. Each page links to an icon for iPhones and iPads (`public/apple-touch-icon.png`) and to a web app manifest for its language (`manifest.webmanifest`, and `fr/manifest.webmanifest` in French, written by the build from `scripts/manifest.js`), which gives the name, colours and icons and opens that language's home page. The icons are drawn from the gold ball in `public/favicon.svg`; `npm run icons` remakes them with Google Chrome, like the preview images.

The site also works offline, through a service worker (`public/sw.js`, started by `public/js/offline.js` on every page except the 404 page). Every request still goes to the network first, so nothing changes while online, but each page, script and set of results is also kept in the browser, and used when the network can't be reached. The first visit keeps the page, everything it loads, the home page in its language and the simulator's script. A page that was never opened falls back to the home page. Because it always asks the network first, a deploy needs no change to the service worker. It runs on `localhost` too; to start afresh, clear the site's data in the browser's developer tools.

Visits are counted with [Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/) and [Umami](https://umami.is/), neither of which uses cookies, so no consent banner is needed. Cloudflare also measures how quickly pages load, and Umami shows visits as they happen. `public/js/analytics.js` loads both on every page, except when running locally, with the Cloudflare token `ANALYTICS_TOKEN` and the Umami website ID `UMAMI_WEBSITE_ID` in `public/js/config.js`. Umami only counts visits on the address in `SITE_URL`. The counts are in the Cloudflare dashboard, under Web Analytics, and on [Umami Cloud](https://cloud.umami.is/). The privacy policy describes what they record.

### Languages
All of the site's text is in `public/js/text/en.js` and `public/js/text/fr.js`. The type check makes sure the French has everything the English has. Each game's own text, such as its prize names and FAQ, is in `public/js/games.js`, with the French under `french`. Numbers, money and dates are formatted for each language with the browser's `Intl` formatters.

The About pages, the privacy policies and the guides are written by hand, in `templates/prose/` (for example `about.en.html` and `about.fr.html`), so change both languages when one changes. Each one's name, file name, title and description are under `prosePages` in the text files. The build adds the site's header, footer and the tags for search engines and shared links, and ends each guide with links to the others. To add a guide, write its two files, add it to `prosePages` in both languages and to `GUIDES` in `scripts/guides.js`, with today's date in `GUIDE_UPDATED`. Each guide shows that date under its heading, and the sitemap gives it to search engines, so change it in the same commit whenever you change a guide: a test checks it against the guide's git history. A table goes in `<div class="table-wrapper" role="region" aria-labelledby="…" tabindex="0">`, named by the heading above it (or by `aria-label` if it has none), so it can scroll sideways on a phone and still be reached with the keyboard. Keep tables narrow enough to fit a 360-pixel-wide phone without scrolling, in French too, whose words are longer. The host's Cloudflare replaces email addresses in pages with “[email protected]” and a script that decodes them, which search engines don't run: wrap an address in `<!--email_off-->` and `<!--/email_off-->` to keep it as written, or leave it unwrapped to hide it from spammers.

The guides' figures, such as the odds and the average wait for a jackpot, are written into them by hand. Those in the year guide (`year.en.html` and `year.fr.html`) come from the draws saved in `data/` from late November 2025 to early December 2026, and say so; the claim, draws and tax guides follow Atlantic Lottery's and the Canada Revenue Agency's published rules, which they link to. A test checks the jackpot odds in the odds guide against the games' rules; if a game's rules change, update the other figures too. Every page's footer ends with a copyright notice, whose years run from 2026 to the year the page was built.

The French product names (Grande Vie and its Grand Numéro, Boule d'or, Mise-éclair and so on) follow Loto-Québec's French pages, since Atlantic Lottery's French pages couldn't be checked when they were written. Atlantic 49 keeps its English name. The site's address is `SITE_URL` in `public/js/config.js`, and `public/robots.txt` and the preview images have it too.

### Project structure
| Path | Contents |
|---|---|
| `docs/screenshots/` | The screenshots in this README, taken from a local copy with headless Chrome. Retake them after visible design changes |
| `templates/` | Templates for the home page, the game pages, the 404 page and the hand-written pages, with placeholders for the text in each language |
| `templates/prose/` | The About pages', the privacy policies' and the guides' own text, in each language |
| `scripts/build-pages.js` | Makes the pages and the sitemap from the templates, with the latest results (`npm run build`) |
| `scripts/guides.js` | The guides, in the order the home page lists them, and the date each was last changed |
| `scripts/structured-data.js` | The structured data (JSON-LD) in each page's head, for search engines |
| `scripts/static-dom.js` | Lets the page's views run in Node, so the build can render the results |
| `scripts/check-live.js` | Checks whether the live pages show each game's latest draw |
| `scripts/draw-pages.js` | Renders the pages for each past draw and each year |
| `scripts/draw-facts.js` | Works out what was particular to each draw, for its page |
| `scripts/draw-history.js` | Puts together the saved draws and the proxy's |
| `scripts/province-pages.js` | Renders the page with each Atlantic province's biggest wins, and the links to it |
| `scripts/province-wins.js` | Gathers the wins for those pages, from every game, Tag and Twist |
| `scripts/province-text/` | Those pages' text, in English and French |
| `scripts/page-parts.js` | The tables, sections and breadcrumbs the draw and province pages share |
| `scripts/draw-text/` | Those pages' text, in English and French |
| `scripts/page-html.js` | The parts every page has in common, such as its head's tags and the footer |
| `scripts/save-draws.js` | Saves past draws in `data/` (`npm run save-draws`) |
| `scripts/manifest.js` | The web app manifest for each language |
| `scripts/build-og-images.js` | Makes the fixed link preview images (`npm run og-images`) |
| `scripts/preview-images.js` | Draws each game page's link preview image with its latest numbers, during the build |
| `scripts/module-graph.js` | Finds the script files a game page's `main.js` imports, for the page to preload |
| `data/<game id>/`, `data/twist/` | Each past draw's results, as the proxy returns them (saved by `npm run save-draws`, and committed) |
| `fonts/` | The fonts the build draws the preview images with, and their licences |
| `scripts/build-icons.js` | Makes the home screen and app icons (`npm run icons`) |
| `scripts/screenshot.js` | Draws HTML to PNG files with headless Chrome, for the preview images and icons |
| `public/index.html` | The home page (generated) |
| `public/<game id>/index.html` | Each game's page (generated) |
| `public/fr/` | The same pages in French (generated) |
| `public/404.html` | The page for addresses with nothing at them (generated) |
| `public/sitemap.xml`, `public/robots.txt` | For search engines (the sitemap is generated) |
| `public/manifest.webmanifest`, `public/fr/manifest.webmanifest` | The web app manifests (generated) |
| `public/images/og/` | Link preview images (generated, and committed, since they're made with Chrome) |
| `public/images/og/draws/` | Each game's link preview image with its latest numbers (generated by the build) |
| `public/apple-touch-icon.png`, `public/images/icons/` | Home screen and app icons (generated, and committed, since they're made with Chrome) |
| `public/about.html`, `public/privacy.html` | The About page and the privacy policy (generated), and in French `public/fr/a-propos.html` and `public/fr/confidentialite.html` |
| `public/css/styles.css` | Styles |
| `public/js/analytics.js` | Counts visits with Cloudflare Web Analytics and Umami |
| `public/sw.js`, `public/js/offline.js` | The service worker that lets the site work offline, and the script that starts it |
| `public/js/main.js` | Entry point for a game's page: loads the game's results and connects the parts of the page |
| `public/js/config.js` | Site URL, proxy URL, request timeout, analytics token, Umami website ID and AdSense IDs |
| `public/js/ads.js` | Fills the ad spots with AdSense ads, or placeholders when running locally |
| `public/js/page-ads.js` | Fills the ad spot on the pages written from the results |
| `public/js/games.js` | Each game's rules, prize levels, extra draws and FAQ, in English and French |
| `public/js/add-ons.js` | The prize levels of Tag and Twist, and each draw's results for them |
| `public/js/text.js`, `public/js/text/` | The site's text in each language, used both on the pages and when making them |
| `public/js/languages.js` | The languages and their locales |
| `public/js/format.js` | Formats numbers, money, dates, odds and places for the page's language |
| `public/js/share.js` | Links that open the simulator with someone's numbers |
| `public/js/lotto.js` | Rules that apply to any game: matching numbers to prizes, the odds and Quick Pick |
| `public/js/stats.js` | Statistics from past draws, and checking numbers against them |
| `public/js/simulation.js` | The draw simulation, with no browser dependencies |
| `public/js/simulator-worker.js` | Runs the simulation in a Web Worker, off the page's main thread |
| `public/js/simulator.js` | Starts, stops and resets the worker for the page |
| `public/js/views/` | Code that displays each section of the page |
| `test/` | Tests for the code that doesn't need a browser |
| `.github/workflows/` | CI (types, tests and a build) |

## Development
Requires Node.js 26. If you use [nvm](https://github.com/nvm-sh/nvm), run `nvm use`.

1. Run `npm install`.
1. Start the [proxy](https://github.com/watkinst/atlantic-lottery-node-proxy-server) on port 3001.
1. Run `npm run dev` and open http://localhost:8080. It builds the pages first, with results from the hosted proxy, so it needs an internet connection.

- `npm test` runs the tests with Node's built-in test runner.
- `npm run typecheck` checks the JavaScript's types.
- `npm run build` remakes the pages, the sitemap and the manifests, in both languages, with the latest results. Run it after changing a template, a game's definition or the text.
- `npm run save-draws` saves each game's past draws in `data/`, as one JSON file per draw. Run it every month or two and commit the files: the Atlantic Lottery API drops a draw about a year after it was held. It skips draws from the last 7 days, whose prizes may still be corrected, and updates the file of a saved draw that has been. The build warns when a draw is about to be lost: one that isn't saved and is more than 270 days old.
- `npm run og-images` remakes the link preview images.
- `npm run icons` remakes the home screen and app icons. Run it after changing `public/favicon.svg`.

## Deployment
The site is a static site: the host runs `npm run build` and serves the `public` folder. It's hosted on DigitalOcean App Platform, as a static site component with:

- **Build command:** `npm run build`
- **Output directory:** `public`
- **Autodeploy** on, so every push to `main` is built and deployed.

Any static host that runs a build command works the same way, such as Netlify or Cloudflare Pages.

### Deploying after each draw
The pages hold the results they were built with, so the site has to be rebuilt when a new draw comes out, and when the next jackpot is announced. The [Atlantic Lottery API Proxy](https://github.com/watkinst/atlantic-lottery-node-proxy-server) does that: it watches the games' latest results, and asks App Platform to rebuild and deploy the site once they've changed and then stayed the same for 21 minutes, long enough for every cached copy of the old results to expire. A draw is usually live about 25 minutes after Atlantic Lottery publishes it. A failed build doesn't replace the live site. The proxy's README describes its settings: set `REDEPLOY_GAMES` to `LottoMax30,TWIST30,Lotto649,DailyGrand,Atlantic49`, `REDEPLOY_APP_ID` to this site's app ID, from its address in the DigitalOcean control panel (`cloud.digitalocean.com/apps/<app ID>`), and `DIGITALOCEAN_TOKEN` to a DigitalOcean personal access token with custom scopes limited to apps (read and update), and an expiry date you'll remember to renew.

`node scripts/check-live.js` shows whether each live page has its game's latest draw. To redeploy at once, use **Actions → Force Rebuild and Deploy** on the app's page in the DigitalOcean control panel.

If the site moves to another address, change `SITE_URL` in `public/js/config.js` and the sitemap line in `public/robots.txt`, then run `npm run og-images`.

To help search engines find the site, add it to [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters), and submit `sitemap.xml` in each. After each redeploy, the API proxy also tells [IndexNow](https://www.indexnow.org) (Bing and the search engines that use it) which pages changed, going by their `lastmod` dates. It proves the pages are the site's with the key in `public/94f88ca91c4791ebc0f7393524cb0d86.txt`, so keep that file, and if you change the key, change the proxy's `INDEXNOW_KEY` too.

## Ads
Each game's page has three spots for Google AdSense ads, and each draw's page has one, placed between sections and away from the number picker, the simulator and the links between pages, so they don't get in the way or invite accidental clicks:

| Spot | Where | Size |
|---|---|---|
| `top` | Between the latest draw and "Your numbers" | 728 × 90, or 320 × 100 on phones |
| `middle` | At the end of the statistics | 728 × 90, or 320 × 100 on phones |
| `faq` | Beside the FAQ, or below it on phones | 300 × 250 |
| `draw` | On each draw's page, at the end of the prizes | 728 × 90, or 320 × 100 on phones |

Until AdSense is set up, the spots are hidden, or show as labelled placeholders when running locally. To set it up:

1. Add your root domain under Sites in AdSense: AdSense doesn't take subdomains, so this site is added as `tdub.ca`, which redirects to it. Choose the ads.txt verification method, and put the line AdSense shows in `public/ads.txt`. AdSense's crawler reads it at `tdub.ca/ads.txt`. AdSense stopped finding it through the redirect, so the app's ingress rules on App Platform serve `/ads.txt` directly on `tdub.ca` and `www.tdub.ca`, ahead of the rules that redirect everything else (each with `preserve_path_prefix: true`, or the site gets `/` instead).
1. Once your site is approved for AdSense, create a display ad unit for each spot, with its size set to **Responsive**. The page's styles give each spot an exact standard size for the screen, which AdSense reads when it requests an ad, so one ad unit serves 728 × 90 ads on wider screens and 320 × 100 ads on phones. The size is chosen when the page loads.
1. Put your publisher ID in `ADSENSE_CLIENT` and each ad unit's ID in `AD_SLOTS`, in `public/js/config.js`.
1. In AdSense, under Privacy & messaging, publish Google's consent message for visitors in the European Economic Area, the UK and Switzerland. AdSense's script shows it, so there's no code to add.

The privacy policy (`templates/prose/privacy.en.html`, and `privacy.fr.html` in French) describes how the ads use cookies, as AdSense requires. Update it if the site starts collecting anything else.

A spot without an ad unit ID stays empty, and a spot AdSense has no ad for collapses.

## Supported games
The app supports games where players pick a set of numbers, plus a bonus number that's either drawn from the remaining numbers (Lotto Max, Lotto 6/49, Atlantic 49) or picked from its own range (Daily Grand's Grand Number). To add another game like these, add its definition to `GAMES` in `public/js/games.js`, with its French text, then run `npm run build` and `npm run og-images`. The proxy's `/latest` endpoint shows the prize types the definition needs.

Atlantic Lottery's other games, such as Keno Atlantic, Lotto 4, Poker Lotto, Bucko and Salsa Bingo, are played differently, so the number picker, the checker and the simulator don't apply to them.

Some prizes are left out:

- **Selection-number draws**, such as Lotto 6/49's Gold Ball draw and Atlantic 49's guaranteed prize, are won by the number printed on a ticket. They're included in the statistics and the Atlantic winners, but the checker and the simulator can't include them.
- **Lotto Max Twist**, an add-on with its own prizes, isn't shown.

## Game changes
Lotto Max changed on April 14, 2026: numbers now go up to 52, MaxPlus draws were added, and the Atlantic Lottery API lists the game as `LottoMax30` instead of `LottoMax`. If a game changes, update its definition in `public/js/games.js`: its `apiName` if the API renames it, and its rules and text if they change.

The proxy's `/games` endpoint is the quickest way to spot a change. It lists every game with its status and the date of its latest draw, so a renamed game shows up as a new name with recent draws, while the old name's latest draw stops moving:

```
curl https://lottery-api.tdub.ca/games
```

The game's page keeps showing a renamed game's last results until the proxy marks it `discontinued`, 90 days after its last draw. After that, it shows the proxy's error in place of the results, e.g. `Invalid game! LottoMax30 is discontinued: use /discontinued/latest/LottoMax30.`

## License
[MIT](LICENSE)
