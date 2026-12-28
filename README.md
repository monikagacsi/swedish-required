# Swedish Required?

Search Swedish job ads and see which ones really need Swedish, before you spend an evening on the application.

**[Open "Swedish Required?" Page here](https://monikagacsi.github.io/swedish-required/)**

![The page, with jobs sorted into four categories](docs/screenshot.png)

Type a job title, pick a county or a city if you like, and every ad from [Platsbanken](https://arbetsformedlingen.se/platsbanken/) lands in one of four categories, with the sentence that put it there:

| Category | What it means |
| --- | --- |
| **No Swedish needed** | The ad says so, or it's in English and never asks for Swedish |
| **Swedish not mentioned** | The ad is in Swedish but never asks for it, so check with the employer |
| **Swedish is a plus** | Nice to have |
| **Swedish required** | A must |

Each job links to its page on Platsbanken. There is no account, no tracking and no server: your browser asks the job search directly.

## Run it on your computer

You need [Node.js](https://nodejs.org/) 22 or newer.

```sh
npm install
npm run dev
```

Then open the address it prints, usually `http://localhost:5173`. That address only works on your own computer, while the command is running.

## Tests

The page tests need a browser, which you download once:

```sh
npx playwright install chromium
```

| Command | What it checks |
| --- | --- |
| `npm test` | The label rules on sentences from real ads, the search address, the places and odd or broken answers |
| `npm run test:page` | The built page with sample ads, at computer and phone size: searching, filters, links, errors, design and accessibility |
| `npm run test:live` | The real job search and real job pages. Needs the internet, and fails if they are down |
| `npm run test:all` | Everything except the live checks |

A few choices worth knowing about:

- **Links.** Platsbanken answers "200 OK" even for a job that doesn't exist, so the live check opens the page and looks for the job's title. A second test opens a made-up job, to prove the check can fail.
- **Design.** Tests look for sideways scrolling, cut-off text, overlaps and small buttons at seven screen widths, also with absurdly long job titles. Saved pictures catch the rest. Every computer draws letters a little differently, so those few tests only run on GitHub.
- **Changing the design on purpose.** Push the change, then run **Save design pictures** under **Actions**. It retakes the pictures and commits them, so look at them there.

## How a label is chosen

1. Find the sentences about knowing Swedish. "Our Swedish customers" doesn't count.
2. Decide what each one asks for: required, a plus or not needed. Headings such as "Nice to have" change the lines below them.
3. Read the employer's own language field too, when it is filled in.
4. The strictest answer wins. Only Swedish can turn a job red. Other required languages are just mentioned.

The rules are fixed, so the same ad always gets the same label and you can see why. They will be wrong sometimes, so read the ad before you decide.

## Good to know

- The job search sends 100 ads at a time. The counts cover the ads loaded so far, and **Load more jobs** gets the next 100, up to 2,100.
- With a county or city chosen, ads without a workplace are left out.
- An ad can name several cities. It shows up if any of them matches.

## How it's built

TypeScript and [Vite](https://vite.dev/), without a page framework. [Vitest](https://vitest.dev/), [Playwright](https://playwright.dev/) and [axe](https://github.com/dequelabs/axe-core) for the tests.

```
src/labels/    decides the label from the ad's text, with no page code
src/api.ts     talks to the job search
src/places.*   21 counties and 290 cities, with their ids
src/view.ts    builds the job list
src/main.ts    connects it all
tests/unit     quick tests of the rules and the data
tests/page     the page with sample ads
tests/live     the real job search and job pages
tests/picture  takes the picture at the top of this file
```

## Credits

Ads come from [JobSearch](https://jobsearch.api.jobtechdev.se/), Arbetsförmedlingen's open job API, which shares them under CC0. The letters are [Overpass](https://github.com/RedHatOfficial/Overpass), a typeface based on road signs. This project isn't connected to Arbetsförmedlingen.

Code: [MIT](LICENSE).
