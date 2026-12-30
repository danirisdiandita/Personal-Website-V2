# Website design system

This file defines the design of this personal website. It is adapted from the design system of the Nextsci landing page, so the two sites share one visual language.

Every value below exists as a CSS custom property in [`app/globals.css`](app/globals.css). That file is the only one allowed to hold a raw colour. `scripts/check-design.mjs` fails when a colour appears anywhere else in `app/`, `components/` or `styles/`. Use `var(--token)` everywhere else. If no token fits, add one to `app/globals.css` and to the tables here in the same commit.

The styles live in two files:

- `app/globals.css` has the tokens, base rules, type scale and buttons.
- [`styles/components.css`](styles/components.css) has every other component.

Base rules go in `@layer base` and components in `@layer components`, so Tailwind utilities can still override them. An element rule outside a layer beats every utility.

Content lives in data files: `constant/cv_2026_05_09.ts` for the CV, `app/products/data.ts` for products, `constant/site.ts` for page and profile links, and one MDX file per article.

## 1. Principles

1. **Ink, paper, and one signal.** Near-black ink and warm paper do the work. One signal orange marks what matters: the main action, the current job, the page you are on. Never add a second accent.
2. **Drawn like a plan.** The site borrows the look of a planning sheet: a 48px map grid on ink, thin rules, mono labels, numbered items.
3. **Show the work.** Real products, real roles and real dates fill the page. There is no texture and there are no stock photos.
4. **Confident, not shouty.** Geist at weight 500 with moderate negative tracking. Plenty of space. Square corners with a 4px radius.
5. **One light theme.** Paper pages with full-bleed ink sections for emphasis. The website has no dark mode and no theme switch.

## 2. References, not templates

Keep the qualities we like (calm pacing, big type, generous space). Do not bring in:

- grey-blue radial gradients with film grain
- mono "node" labels with a black port square, or a `■` after a label
- weight-300 display type with very tight tracking
- strict black-and-white with white pill buttons
- copy that mirrors another company's lines
- the earlier look of this site: a cyan background, thick black borders, hard offset shadows and emoji icons

## 3. Typography

All three families are open source (SIL OFL 1.1). `next/font/google` loads them in [`app/layout.tsx`](app/layout.tsx) and serves them from this site.

| Role | Family | Weights | Token |
| --- | --- | --- | --- |
| Display and headings | Geist | 400, 500 | `--font-display` |
| Body and UI | Inter | 400, 500 | `--font-body` |
| Labels, dates, code | IBM Plex Mono | 400 | `--font-mono` |

No heavier weight is loaded. `strong` is weight 500.

### Type scale

Each row is a class in `app/globals.css`.

| Class | Font | Size / line-height | Weight | Tracking | Use |
| --- | --- | --- | --- | --- | --- |
| `display-xl` | display | 72 / 1.02 | 500 | -0.04em | Home H1 |
| `display-l` | display | 48 / 1.05 | 500 | -0.035em | H1 on every other page |
| `display-m` | display | 40 / 1.1 | 500 | -0.032em | Home section H2, footer call to action |
| `display-s` | display | 24 / 1.2 | 500 | -0.025em | Card titles, CV section headings |
| `heading-xs` | display | 20 / 1.2 | 500 | -0.02em | Article rows, job titles, company names |
| `body-l` | body | 18 / 1.5 | 400 | -0.011em | Lead paragraphs |
| body (default) | body | 17 / 1.5 | 400 | -0.011em | Default copy, set on `body` |
| `body-s` | body | 14 / 1.5 | 400 | -0.011em | Card and row descriptions |
| `caption` | body | 12 / 1.2 | 400 | -0.011em | Copyright |
| `mono-tag` | mono | 12 / 1, uppercase | 400 | +0.02em | Eyebrows, card tags, periods, footer headings |

Add `signal-tag` to a `mono-tag` to colour it `--signal`. Use it for section eyebrows and numbered indexes, not for body text.

**Mobile (760px and below).** Display sizes shrink: `display-xl` 44, `display-l` 32, `display-m` 30, `display-s` 21. Body sizes stay the same.

## 4. Colour

| Token | Value | Use |
| --- | --- | --- |
| `--ink` | `#0f100d` | Hero, hiring section, ink panel, terminal, toasts, ink buttons |
| `--ink-800` | `#1c1d1a` | Body text (`--text`), open menu on the hero |
| `--ink-700` | `#2a2b27` | Ink button hover, article and CV body text |
| `--grey-500` | `#63625b` | Secondary text on paper and cards (`--text-muted`) |
| `--grey-400` | `#9a988f` | Code comments and punctuation on ink |
| `--paper` | `#f6f4ef` | Page background (`--bg`), text on ink (`--text-on-ink`) |
| `--paper-2` | `#ece9e1` | Cards, light panels, inline code |
| `--white` | `#ffffff` | Form controls, open menu on paper, text in ghost buttons on ink |
| `--signal` | `#ff5a1f` | The one accent |
| `--signal-hover` | `#ff7442` | Signal button hover |
| `--code-text` | `#e8e6df` | Terminal text |
| `--code-string` | `#d9c3a5` | Strings and numbers in code |

Code syntax reuses the palette: `--code-keyword` is `--signal-hover`, `--code-name` is `--white`, and `--code-comment` is `--grey-400`.

| Translucent token | Value | Use |
| --- | --- | --- |
| `--signal-soft` | signal 16% | Text selection |
| `--white-70` | white 70% | Secondary text on ink |
| `--white-55` | white 55% | Tertiary text on ink |
| `--white-35` | white 35% | Ghost button and menu border on ink |
| `--white-18` | white 18% | Rules on ink |
| `--white-10` | white 10% | Border of the open menu on ink |
| `--white-06` | white 6% | The map grid, menu row hover on ink |
| `--ink-15` | ink 15% | Ghost button and control borders on paper |
| `--ink-10` | ink 10% | Hairlines on paper (`--border`) |

**Signal on paper is for marks, not text.** Orange on paper is 2.8:1, so use it for fills, rules, and short mono labels only. Text on a signal fill is `--ink` (6.1:1).

**Map grid.** `.ink-grid` paints `--ink` with 1px `--white-06` lines every 48px. Use it on full-bleed ink sections and the timezone result panel.

## 5. Space, layout, and shape

- **Base unit.** 4px. Common steps: 4, 8, 12, 16, 20, 24, 32, 40, 64, 96, 128.
- **Gutter.** `--gutter`, 40px on desktop and 20px on mobile, applied with `.gut`.
- **Page width.** `--page-width`, 1200px, on every page. `.gut` centres its content at this width, while ink sections, the nav and the footer keep their background and rules full-bleed. Never give a page its own `max-width`. Long text inside it stops at 720px, so lines stay readable.
- **Sections.** `--section-y`, 128px vertical on desktop and 80px on mobile.
- **Radius.** `--radius-s`, 4px, for every button, card, panel, and control. Nothing is pill-shaped.
- **Shadows.** None. Separate with 1px rules and the ink/paper contrast.

## 6. Components

### Buttons

`.btn` plus one variant. 44px tall, 18px side padding, 14px weight-500 text. Add `btn-sm` for 36px, or `btn-icon` for a 36px square.

| Variant | Fill | Text | Use |
| --- | --- | --- | --- |
| `btn-signal` | `--signal` | `--ink` | The main action, on ink or paper |
| `btn-ink` | `--ink` | `--paper` | A tool action on paper, such as "Mark as submitted" |
| `btn-ghost-light` | 1px `--white-35` border | `--white` | Second action on ink |
| `btn-ghost-dark` | 1px `--ink-15` border | `--ink` | Second action on paper |

Hover changes the fill or the border colour over 150ms. Hover never scales and never adds a shadow.

### Nav

`NavBar.tsx` shows the name set in Geist 500, four page links (14px, weight 500), and a small signal "Get in touch" button that opens an email. The name is text, not a logo. The nav is `media` on the home page, where it sits on the ink hero with links at `--white-70`. It is `light` on every other page, on paper with a hairline below. The current page link is `--ink` with a 2px signal underline.

At 760px and below, the links and the button move into a menu. It is a `<details>` disclosure, so it opens and closes without JavaScript. With JavaScript, following a link, pressing outside or pressing Escape closes it. Escape also returns focus to the menu button.

### Home hero

A full-bleed `.ink-grid` section. The headline is the name, then a `--signal` line that rolls through the roles listed in `app/page.tsx`. The role never wraps, so below 760px the headline shrinks to fit the longest one. Screen readers get all the roles as one sentence. A `--white-70` lead, a signal button, a ghost button and three profile links follow.

On the right, the portrait sits in a frame like a plan's title block: a 1px `--white-18` border, a greyscale photo, and rows with mono labels for role, employer and location. The rows come from the CV data. Below 1160px the frame moves under the text. A hairline-topped strip of uppercase mono words closes the section.

### Work rail

A `display-m` heading with a link to all products and two 36px square arrow buttons. Below it, a scroll-snap rail of 320 × 340px `--paper-2` cards, 12px apart (280 × 300px on mobile). `StoryCard.tsx` draws each card: a signal mono index and a muted mono tag at the top, and a `display-s` title with a `body-s` line of up to five rows at the bottom. Its border turns signal on hover. The tools page lays the same card out in `.story-grid`, with as many 320px columns as fit. On mobile it is one column of 220px cards.

### Experience stack

A full-bleed `.ink-grid` section in two columns. The left column holds a signal eyebrow, a `display-m` heading, a `--white-70` paragraph, the roles being looked for, and a signal button. The right column is the stack: one row per job from the CV, latest first, with a mono period, a 20px company name and the job title, divided by `--white-18` rules. A job whose period ends in "Present" is a solid signal row with ink text. Below 900px the columns stack.

### Page head

`PageHead.tsx` opens every page except home and articles: an optional back link, a `display-l` title, a muted `body-l` lead, and actions on the right.

### Article rows

`ArticleRow.tsx` draws one hairline-divided row: a mono date, a `heading-xs` title, a `body-s` description and an arrow that turns signal on hover. The whole row is the link. The home page shows the latest five and `/articles` shows all of them.

### Products

A segmented control: buttons joined in one 1px `--ink-15` frame, the pressed one filled `--ink` with paper text. Below it, a grid of `--paper-2` cards from `ProjectCard.tsx`. Each shows the status, year, title, description, domain, store links, technology and role. A 6px signal square marks a running product.

### CV

`CVSections.tsx` draws the CV on `/experiences` and `/job-posting`. Each section has a `display-s` heading on the left and its content on the right, with a hairline above. Periods and grades are mono tags. The `icon` field in the CV data is not shown. `DownloadCV.tsx` has a signal PDF button and a ghost DOCX button, each with a spinner while it works.

### Panels and controls

`.panel` is a `--paper-2` block with 40px padding. `.panel-ink` with `.ink-grid` is the dark version. The timezone tool puts a light form panel beside an ink result panel. Controls are 44px tall, on `--white` with a 1px `--ink-15` border, and `Field.tsx` ties each one to its label. Checkboxes are native, with an ink accent.

### PStack Flashcard

A study tool at `/tools/pstack-flashcard` at the shared page width. The page head is compact, with a `display-m` title and a `body-s` lead, so the card and its main action fit on a 375 × 667px phone without scrolling.

- **Toolbar.** A segmented control for Claude Code or Codex, mono counts, and a 3px signal bar for the share of cards learned.
- **Card.** A `--paper-2` block with a signal mono tag. The front question is Geist 500, from 20px to 32px with the screen width, and "The skill for" is muted. The back shows the question at 14px, the command in 18px mono with a copy button, the description, and an example in a terminal block that wraps.
- **Actions.** One 52px signal button shows the answer. It then becomes four 52px rating buttons in a row, each with its next interval in mono. Good is `btn-signal` and the others are `btn-ghost-dark`. The bar sticks to the bottom of the screen while the card is longer than the screen, and ends below the card.
- **Movement.** The answer rises 8px and fades in over 200ms. Focus moves to the command after a reveal and to the question after a rating. These two take focus from the script only, so they show no outline.

The deck is in `lib/pstack-flashcard/`.

### ML Flashcard

The same study screen at `/tools/ml-flashcard`, with a deck for machine learning interviews in `lib/ml-flashcard/cards/`, one file per topic.

- **Topics.** 44px buttons with a mono count, wrapped on desktop and in one sideways-scrolling row on a phone. The pressed one is filled `--ink`.
- **Toolbar.** The segmented control sets the pace, "Test soon" or "Long term".
- **Front.** The question at 20px to 26px, then answer options, code or tests when the card has them. Code scrolls sideways and never wraps. Code to review has line numbers.
- **Back.** A `body-l` answer, then formulas, steps with a hairline on the left, a solution, points, and a "Watch out" note with a signal line. A chosen wrong option gets a signal border, and the right one is filled `--ink`. Both also say so in words.
- **Flipping back.** Once the answer has been seen, a mono button in the card's top right switches between question and answer. The rating buttons stay. A tap on the card or Space does the same. Both tools have this.
- **Movement.** The card turns 40° in 260ms, and the other way when it flips back. On touch screens, a swipe shows the answer, then right means Good and left means Again.

Both tools share `components/flashcards/` for the screen and `lib/flashcards/` for scheduling and storage. KaTeX draws the formulas.

### Articles

On paper at the shared page width: a back link, a `display-l` title, a mono author and date, then the text in `--ink-700`. Text stops at 720px, and code blocks, tables and checklists use the full page width. `.prose` styles the MDX output. A `#` heading inside an article renders as an `h2`, because the article title is the only `h1`.

### Terminal

Code blocks are an `--ink` block with a 4px radius and a 2px signal top rule. 13px mono at line-height 1.9. The copy button has its own column, so code never runs under it.

### Toasts

Ink with paper text, a 1px `--white-18` border and no shadow, at the top centre.

### Footer

A `display-m` call to action with a signal button on the right. Below, the name and location, then two link columns with uppercase mono headings and 14px links. A `caption` copyright line ends the page.

## 7. Icons

The browser tab icon (`app/favicon.ico`) is a round crop of the head in `public/profile.jpeg`, in colour. The iOS home screen icon (`app/apple-icon.png`) is a wider square crop of the same photo.

Icons come from Lucide at a 1.6px stroke. The X, GitHub and LinkedIn marks are in `components/SocialIcons.tsx` and take the text colour.

## 8. Motion

- **Library.** CSS first. `motion/react-mini` runs the role roll in `RoleRoll.tsx`, and nothing else.
- **Hero.** The headline, lead, buttons, profile links and portrait rise 16px and fade in over 600ms, 60ms apart.
- **Roles.** Each role holds for 2s, then the column moves one line in 700ms. It rolls up to the last role and back down to the first, on a loop.
- **Easing.** `cubic-bezier(0.22, 1, 0.36, 1)` for entrances. 150ms ease-out for hovers.
- **Rail.** Scroll snap on the cards. The arrows scroll one card smoothly.
- **Reduced motion.** With `prefers-reduced-motion: reduce`, the hero and the flashcard answer appear without an entrance, all roles show at once as a still list, and the rail jumps instead of gliding.

## 9. Voice and content

- Short, declarative headlines in sentence case. Two-line headlines may put the payoff on the second line.
- Calls to action are 2 or 3 word verbs: "Get in touch", "View experience", "See products".
- No emojis. No invented customers, quotes, or numbers. A metric appears only when it is real and we can show where it came from.
- Interface copy uses British spelling. CV text and articles keep their own spelling.

## 10. Accessibility

- Body text uses `--ink-800` (15.4:1 on `--paper`) or `--grey-500` (5.6:1 on `--paper`, 5.1:1 on `--paper-2`). Text on ink uses `--paper`, `--white-70` or `--white-55`.
- Signal is never the colour of body text on paper. Text on a signal fill is `--ink`.
- Main action buttons are 44px tall.
- Every element you can reach with the keyboard shows a 2px `--signal` outline on `:focus-visible`, offset by 3px. Cards in the rail and segmented buttons draw it inside their edge, because their container clips it.
- Every page has one `main` landmark and one `h1`.
- Decorative icons carry `aria-hidden`. Icon-only buttons and links have an `aria-label`. The product filter uses `aria-pressed`.
- External links open in a new tab with `rel="noopener noreferrer"`.

## 11. Verify a change

1. Run `npm test`, `npx tsc --noEmit`, `npm run lint` and `npm run build`. Do not run `tsc` during a build, because the build rewrites the types that `tsc` reads.
2. Serve the build on a free port with `npm run start -- -p 3110`.
3. Run the design check against it. It needs Playwright, which is not a dependency of this project, so point `PLAYWRIGHT_PATH` at an installed copy.

	```bash
	PLAYWRIGHT_PATH=/path/to/node_modules/playwright BASE_URL=http://127.0.0.1:3110 QA_OUTPUT=/tmp/design-qa node scripts/check-design.mjs
	```

	It checks every page at 1440px and 375px, sideways scrolling, the shared page width, raw colours, the mobile menu, the product filter, the timezone tool, the flashcards, every article, saved submissions, CV downloads and browser errors.
4. Look at the screenshots in `QA_OUTPUT` at both widths.
