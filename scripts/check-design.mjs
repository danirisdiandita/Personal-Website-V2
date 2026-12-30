import assert from 'node:assert/strict'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { DECK as ML_DECK, TOPIC_NAMES } from '../lib/ml-flashcard/deck.ts'
import { DECK } from '../lib/pstack-flashcard/deck.ts'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/tmp/portfolio-qa/node_modules/playwright')
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:3000'
const output = process.env.QA_OUTPUT || '/tmp/portfolio-design-qa'
const baseline = process.argv.includes('--baseline')
await mkdir(output, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox'],
})
const errors = []
const results = []

async function rawColours() {
  const root = path.join(import.meta.dirname, '..')
  const found = []
  for (const folder of ['app', 'components', 'styles']) {
    for (const file of await readdir(path.join(root, folder), { recursive: true })) {
      if (!/\.(tsx?|css)$/.test(file) || path.join(folder, file) === 'app/globals.css') continue
      const lines = (await readFile(path.join(root, folder, file), 'utf8')).split('\n')
      lines.forEach((line, index) => {
        if (/#[0-9a-f]{3,8}\b|\b(rgb|hsl|oklch|oklab|lab|lch)a?\(/i.test(line)) found.push(`${folder}/${file}:${index + 1} ${line.trim()}`)
      })
    }
  }
  return found
}

async function withPage(width, run, options = {}) {
  const context = await browser.newContext({ viewport: { width, height: 1000 }, acceptDownloads: true, ...options })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  if (options.isMobile) page.on('console', message => message.type() === 'error' && errors.push(message.text()))
  try {
    await run(page)
  } finally {
    await context.close()
  }
}

const routes = ['/', '/experiences', '/products', '/articles', '/tools', '/tools/working-timezone', '/tools/pstack-flashcard', '/tools/ml-flashcard', '/job-posting']

const checkRoutes = width => withPage(width, async page => {
  for (const route of routes) {
    const response = await page.goto(`${baseURL}${route}`, { waitUntil: 'networkidle' })
    assert.equal(response.status(), 200, `${route} HTTP status`)
    assert.equal(await page.locator('main').count(), 1, `${route} main landmark`)
    assert.equal(await page.locator('h1').count(), 1, `${route} page heading`)
    assert(await page.locator('h1').isVisible(), `${route} visible heading`)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route} overflow at ${width}px`)
    await page.waitForTimeout(route === '/' ? 1000 : 0)
    await page.screenshot({ path: path.join(output, `${route.replaceAll('/', '_') || 'home'}-${width}.png`), fullPage: true })
    results.push({ route, width, status: 'PASS' })
  }
})

const checkPageWidth = () => withPage(1920, async page => {
  for (const route of [...routes, '/articles/golang-wasm-nextjs', '/articles/the-perfect-tiktok-setup', '/missing-page']) {
    await page.goto(`${baseURL}${route}`, { waitUntil: 'networkidle' })
    const wrong = await page.evaluate(() => {
      const edges = element => {
        const box = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return [box.left + parseFloat(style.paddingLeft), box.right - parseFloat(style.paddingRight)]
      }
      const boxes = [...document.querySelectorAll('.gut')].map(element => [element.className, ...edges(element)])
      const pageBlocks = [...document.querySelectorAll('main.gut > *')].map(element => {
        const box = element.getBoundingClientRect()
        return [element.className || element.tagName, box.left, box.right]
      })
      const off = (value, edge) => Math.abs(value - edge) > 1
      return [
        ...boxes.filter(([, left, right]) => off(left, 360) || off(right, 1560)),
        ...pageBlocks.filter(([, left, right]) => off(left, 360) || right > 1561),
        ...(pageBlocks.length && pageBlocks.every(([, , right]) => off(right, 1560)) ? ['No block fills the page width'] : []),
      ]
    })
    assert.deepEqual(wrong, [], `${route} content is 1200px wide and centred`)
    assert.equal(Math.round((await page.locator('h1').boundingBox()).x), 360, `${route} heading starts at the page edge`)
    await page.screenshot({ path: path.join(output, `width${route.replaceAll('/', '_')}-1920.png`) })
    results.push({ route, check: 'page width', status: 'PASS' })
  }
})

const checkDownloads = route => withPage(375, async page => {
  await page.goto(`${baseURL}${route}`, { waitUntil: 'networkidle' })
  for (const format of ['PDF', 'DOCX']) {
    const downloadPromise = page.waitForEvent('download', { timeout: 60000 })
    await page.getByRole('button', { name: new RegExp(`Download CV as ${format}`, 'i') }).click()
    const download = await downloadPromise
    const target = path.join(output, `${route.slice(1)}-${download.suggestedFilename()}`)
    await download.saveAs(target)
    const data = await readFile(target)
    assert(data.length > 1000, `${format} contains data`)
    assert.equal(data.subarray(0, format === 'PDF' ? 4 : 2).toString(), format === 'PDF' ? '%PDF' : 'PK')
    results.push({ download: target, status: 'PASS' })
  }
})

const phone = (width, height) => ({ viewport: { width, height }, isMobile: true, hasTouch: true })
const flashcardURL = `${baseURL}/tools/pstack-flashcard`
const flashcard = page => ({
  question: page.locator('.flash-question'),
  command: page.locator('.flash-command p'),
  show: page.getByRole('button', { name: 'Show answer' }),
  rating: name => page.getByRole('button', { name: new RegExp(`^${name}`) }),
  stat: name => page.locator('.flash-stats div').filter({ hasText: name }).locator('dd').innerText(),
  shot: name => page.screenshot({ path: path.join(output, `flash-${name}-${page.viewportSize().width}.png`) }),
})
const storageKey = 'pstack-flashcard'
const seenCard = (due, reviewed) => ({
  due: new Date(due).toISOString(), last_review: new Date(reviewed).toISOString(),
  stability: 8, difficulty: 5, elapsed_days: 0, scheduled_days: 8, learning_steps: 0, reps: 1, lapses: 0, state: 2,
})
const seed = (page, cards, extra = {}) => page.addInitScript(([key, value]) => {
  if (!localStorage.getItem(key)) localStorage.setItem(key, value)
}, [storageKey, JSON.stringify({ version: 1, cards, newCards: { date: '', introduced: 0, limit: 10 }, platform: 'claude', ...extra })])
const seenExcept = (name, now) => Object.fromEntries(
  DECK.filter(card => card.name !== name).map(card => [card.name, seenCard(now + 8 * 86400000, now - 86400000)]),
)

const checkFlashcardFit = (width, height) => withPage(width, async page => {
  const card = flashcard(page)
  const longest = field => DECK.reduce((a, b) => (b[field].length > a[field].length ? b : a)).name
  const principle = 'principle-migrate-callers-then-delete-legacy-apis'
  await page.goto(flashcardURL, { waitUntil: 'networkidle' })
  await page.evaluate(() => { history.scrollRestoration = 'manual' })
  for (const [label, name] of [['longest-question', longest('usage')], ['longest-answer', longest('description')], ['principle', principle]]) {
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [storageKey, JSON.stringify({
      version: 1, cards: seenExcept(name, Date.now()), newCards: { date: '', introduced: 0, limit: 10 }, platform: 'codex',
    })])
    await page.reload({ waitUntil: 'networkidle' })
    const question = await card.question.boundingBox()
    const show = await card.show.boundingBox()
    assert.equal(await page.evaluate(() => scrollY), 0)
    assert(question.y + question.height <= show.y, `${label} question fits above the button at ${width}x${height}`)
    assert(show.y + show.height <= height, `Show answer is in view at ${width}x${height}`)
    await card.shot(`front-${label}`)
    await card.show.click()
    assert.equal(await card.command.innerText(), `$pstack:${name}`)
    await page.waitForTimeout(250)
    await card.shot(`back-${label}`)
    for (const rating of ['Again', 'Hard', 'Good', 'Easy']) {
      const box = await card.rating(rating).boundingBox()
      assert(box.height >= 48 && box.width >= 44, `${rating} is big enough to tap`)
      assert(box.y >= 0 && box.y + box.height <= height, `${rating} is in view at ${width}x${height}`)
    }
    const small = await page.locator('main button').evaluateAll(buttons =>
      buttons.filter(button => button.offsetHeight < 44 || button.offsetWidth < 44).map(button => button.textContent))
    assert.deepEqual(small, [], 'Tap targets under 44px')
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${label} overflow at ${width}px`)
    const link = page.getByRole('link', { name: 'Read the full skill on GitHub' })
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    const [linkBox, barBox] = [await link.boundingBox(), await page.locator('.flash-actions').boundingBox()]
    assert(linkBox.y + linkBox.height <= barBox.y, 'The rating bar covers nothing at the end of the page')
    await card.rating('Again').evaluate(button => button.click())
    const next = await card.question.boundingBox()
    assert(next.y >= 40 && next.y + next.height <= (await card.show.boundingBox()).y, 'Rating brings the next question into view')
  }
  results.push({ flashcard: `Card and controls fit at ${width}x${height}`, status: 'PASS' })
}, phone(width, height))

const mlURL = `${baseURL}/tools/ml-flashcard`
const mlShot = (page, name) => page.screenshot({ path: path.join(output, `ml-${name}-${page.viewportSize().width}.png`), fullPage: true })

const checkEveryMlCard = part => withPage(320, async page => {
  const width = 320
  const wide = []
  const cards = ML_DECK.filter((_, index) => index % 5 === part)
  await page.goto(mlURL, { waitUntil: 'networkidle' })
  for (const card of cards) {
    const now = Date.now()
    const others = ML_DECK.filter(item => item !== card).map(item => [item.name, seenCard(now + 9 * 86400000, now)])
    await page.evaluate(text => localStorage.setItem('ml-flashcard', text), JSON.stringify({
      version: 1, cards: Object.fromEntries(others), newCards: { date: '', introduced: 0, limit: 90 }, pace: 'sprint',
    }))
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: 'Show answer' }).click()
    await page.locator('.flash-answer').waitFor()
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${card.name} overflow at ${width}px`)
    assert.equal(await page.locator('.katex-error').count(), 0, `${card.name} formulas render`)
    const cut = await page.locator('.flash-formula').evaluateAll(all => all.filter(item => item.scrollWidth > item.clientWidth + 1).map(item => item.querySelector('annotation').textContent))
    if (cut.length) wide.push(...cut.map(source => `${card.name} at ${width}px: ${source}`))
    assert.doesNotMatch(await page.locator('.flash-card').evaluate(element => {
      const copy = element.cloneNode(true)
      copy.querySelectorAll('.katex, pre, code').forEach(node => node.remove())
      return copy.textContent
    }), /[$`]|\*\*/, `${card.name} has no raw markup`)
    if (['l1-vs-l2', 'review-churn-script', 'code-nms', 'attention-scaling', 'wer', 'adam-vs-sgd', 'bias-variance', 'iou-two-boxes', 'mle-cross-entropy', 'open-latency', 'kl-entropy', 'code-top-k', 'review-validation-loop', 'softmax-jacobian', 'open-forecasting'].includes(card.name)) {
      await page.waitForTimeout(300)
      await mlShot(page, card.name)
    }
  }
  assert.deepEqual(wide, [], 'Every formula fits')
  results.push({ ml: `${cards.length} cards at ${width}px`, status: 'PASS' })
})

const swipe = (page, from, to) => page.locator('.flash-card').evaluate((card, [startX, endX]) => {
  const target = card.querySelector('.flash-question')
  const y = target.getBoundingClientRect().top + 5
  const touch = x => new Touch({ identifier: 1, target, clientX: x, clientY: y })
  target.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [touch(startX)], changedTouches: [touch(startX)] }))
  target.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [touch(endX)] }))
}, [from, to])

const groups = [
  () => checkEveryMlCard(0),
  () => checkEveryMlCard(1),
  () => checkEveryMlCard(2),
  () => checkEveryMlCard(3),
  () => checkEveryMlCard(4),
  () => withPage(375, async page => {
    const card = flashcard(page)
    await page.goto(mlURL, { waitUntil: 'networkidle' })
    const show = await card.show.boundingBox()
    assert(show.y + show.height <= 667, 'Show answer is in view on a phone')
    await mlShot(page, 'front')
    assert.match(await card.question.innerText(), /TP = 80/)
    await swipe(page, 300, 100)
    await card.rating('Good').waitFor()
    assert.match(await page.evaluate(() => document.activeElement.textContent), /0\.73/, 'Focus moves to the answer')
    await page.getByRole('button', { name: 'Show question' }).tap()
    assert.equal(await page.locator('.flash-answer').count(), 0, 'The card flips back to the question')
    assert.match(await page.evaluate(() => document.activeElement.textContent), /TP = 80/, 'Focus moves to the question')
    await card.rating('Good').waitFor()
    await page.waitForTimeout(300)
    await mlShot(page, 'flipped-back')
    await card.question.tap()
    await page.locator('.flash-answer').waitFor()
    await page.waitForTimeout(600)
    await page.locator('.flash-answer .body-l').tap()
    assert.equal(await page.locator('.flash-answer').count(), 0, 'Tapping the back flips it')
    await page.keyboard.press('Space')
    await page.locator('.flash-answer').waitFor()
    assert.equal(await card.stat('New left'), '90', 'Flipping never rates the card')
    assert.match(await card.rating('Easy').innerText(), /1d/, 'Test soon caps the gap at a day')
    await swipe(page, 100, 300)
    assert.equal(await card.stat('New left'), '89', 'Swiping right rates the card')
    assert.match(await card.question.innerText(), /StandardScaler/)
    await page.getByRole('button', { name: /The labels need scaling/ }).tap()
    assert(await page.getByText('Your answer').isVisible(), 'A wrong choice is marked')
    assert(await page.getByText('Correct', { exact: true }).isVisible(), 'The right choice is marked')
    await page.waitForTimeout(300)
    await mlShot(page, 'choice')
    await swipe(page, 300, 100)
    assert.equal(await card.stat('New left'), '88')
    const lapsed = await page.evaluate(() => JSON.parse(localStorage.getItem('ml-flashcard')).cards['scaler-before-split'])
    assert(new Date(lapsed.due) - new Date(lapsed.last_review) <= 60000, 'Swiping left means Again')

    for (const topic of TOPIC_NAMES) {
      await page.getByRole('button', { name: new RegExp(`^${topic}`) }).tap()
      assert.match(await page.locator('.flash-card .signal-tag').first().innerText(), new RegExp(topic, 'i'))
    }
    await page.getByRole('button', { name: /^Maths/ }).tap()
    const maths = ML_DECK.filter(item => item.topic === 'Maths').length
    for (let left = maths; left > 0; left -= 1) {
      await card.show.tap()
      await card.rating('Easy').tap()
    }
    assert.equal(await card.question.innerText(), "You're done for now")
    await mlShot(page, 'finished')
    await page.getByRole('button', { name: `Practise ${maths} weakest` }).tap()
    assert.equal(await card.stat('Due'), String(maths))
    await card.show.tap()
    await card.rating('Good').tap()
    assert.equal(await card.stat('Due'), String(maths - 1))
    await page.getByRole('button', { name: 'Long term' }).tap()
    await page.reload({ waitUntil: 'networkidle' })
    assert.equal(await page.getByRole('button', { name: 'Long term' }).getAttribute('aria-pressed'), 'true', 'Pace survives reload')
    results.push({ ml: 'Swipe, options, topics, practice and pace', status: 'PASS' })
  }, phone(375, 667)),
  () => checkFlashcardFit(375, 667),
  () => checkFlashcardFit(320, 568),
  () => withPage(375, async page => {
    const card = flashcard(page)
    await page.addInitScript(() => {
      window.shifts = 0
      new PerformanceObserver(list => list.getEntries().forEach(entry => { window.shifts += entry.value }))
        .observe({ type: 'layout-shift', buffered: true })
    })
    await page.goto(flashcardURL, { waitUntil: 'networkidle' })
    assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), 'PStack Flashcard')
    assert.match(await card.question.innerText(), /^The skill for starting any non-trivial task/)
    assert.equal(await page.evaluate(() => window.shifts), 0, 'Loading progress shifts nothing')
    await card.shot('front')

    const { x, y, width, height } = await card.show.boundingBox()
    await page.touchscreen.tap(x + width * 0.6, y + height / 2)
    await page.touchscreen.tap(x + width * 0.6, y + height / 2)
    assert.equal(await card.command.innerText(), '/pstack:poteto-mode', 'A double tap on Show answer does not rate the card')
    assert.equal(await card.stat('New left'), '10')
    await page.reload({ waitUntil: 'networkidle' })

    await card.question.tap()
    assert.equal(await card.command.innerText(), '/pstack:poteto-mode')
    assert.match(await page.locator('.flash-answer pre').innerText(), /^\/pstack:poteto-mode this pr has/)
    await page.getByRole('button', { name: 'Codex', exact: true }).tap()
    assert.equal(await card.command.innerText(), '$pstack:poteto-mode')
    assert(await page.getByText('$pstack-for-codex:poteto-mode').isVisible(), 'Codex note')
    await page.reload({ waitUntil: 'networkidle' })
    await card.show.tap()
    assert.equal(await card.command.innerText(), '$pstack:poteto-mode', 'Platform survives reload')

    await card.rating('Good').tap()
    const second = await card.question.innerText()
    assert.match(second, /^The skill for asking which pstack skill/)
    assert.equal(await card.stat('New left'), '9')
    await page.reload({ waitUntil: 'networkidle' })
    assert.equal(await card.question.innerText(), second, 'Rating survives reload')
    assert.equal(await card.stat('Due'), '1')

    for (let left = 9; left > 0; left -= 1) {
      await card.show.tap()
      await card.rating('Easy').tap()
    }
    await card.show.tap()
    await card.rating('Good').tap()
    assert.equal(await card.question.innerText(), "You're done for now")
    assert(await page.getByText('You studied 10 cards today.').isVisible())
    assert(await page.getByText('Your next card is due tomorrow.').isVisible())
    assert.equal(await card.stat('Learned'), '10 / 60')
    await card.shot('finished')
    await page.getByRole('button', { name: 'Learn 10 more' }).tap()
    assert.match(await card.question.innerText(), /^The skill for/)
    assert.equal(await card.stat('New left'), '10')

    await page.getByRole('button', { name: 'Reset progress' }).tap()
    await page.getByRole('button', { name: 'Keep progress' }).tap()
    assert.equal(await card.stat('Learned'), '10 / 60', 'Reset can be cancelled')
    await page.getByRole('button', { name: 'Reset progress' }).tap()
    await page.getByRole('button', { name: 'Delete progress' }).tap()
    assert.equal(await card.stat('Learned'), '0 / 60')
    assert.match(await card.question.innerText(), /^The skill for starting any non-trivial task/)
    results.push({ flashcard: 'Study session, platform, reload, finish and reset', status: 'PASS' })
  }, phone(375, 667)),
  () => withPage(1440, async page => {
    const card = flashcard(page)
    const focused = selector => page.evaluate(value => document.activeElement.matches(value), selector)
    await page.goto(flashcardURL, { waitUntil: 'networkidle' })
    await page.keyboard.press('3')
    assert(await card.show.isVisible(), 'Rating keys do nothing on the front')
    await page.keyboard.press('Space')
    assert.equal(await card.command.innerText(), '/pstack:poteto-mode')
    assert(await focused('.flash-command p'), 'Focus moves to the answer')
    await page.waitForTimeout(250)
    await card.shot('back')
    await page.keyboard.press('3')
    assert.match(await card.question.innerText(), /^The skill for asking/)
    assert(await focused('.flash-question'), 'Focus moves to the next question')
    await page.keyboard.press('Enter')
    assert.equal(await card.command.innerText(), '/pstack:poteto-help')
    await card.rating('Easy').focus()
    await page.keyboard.press('Enter')
    assert.equal(await card.stat('New left'), '8', 'Enter on a rating rates once')
    assert(await card.show.isVisible(), 'Enter on a rating does not reveal the next card')
    await card.show.focus()
    await page.keyboard.press('Space')
    assert(await card.rating('Good').isVisible())
    await page.getByRole('button', { name: 'Codex', exact: true }).focus()
    await page.keyboard.press('Space')
    assert.equal(await card.command.innerText(), '$pstack:setup-pstack')
    results.push({ flashcard: 'Keyboard and focus', status: 'PASS' })
  }),
  () => withPage(375, async page => {
    const card = flashcard(page)
    const start = new Date(2026, 5, 10, 9, 0).getTime()
    await page.clock.install({ time: start })
    await seed(page, { how: { ...seenCard(start + 5 * 60000, start), state: 1 } })
    await page.goto(flashcardURL, { waitUntil: 'networkidle' })
    const held = await card.question.innerText()
    assert.match(held, /^The skill for starting any/)
    await page.clock.runFor(6 * 60000)
    assert.equal(await card.question.innerText(), held, 'A card that falls due does not replace the one on screen')

    const other = await page.context().newPage()
    await other.clock.install({ time: start + 6 * 60000 })
    await other.goto(flashcardURL, { waitUntil: 'networkidle' })
    const otherCard = flashcard(other)
    assert.match(await otherCard.question.innerText(), /^The skill for getting a walkthrough/)
    await otherCard.show.tap()
    await otherCard.rating('Easy').tap()
    await page.waitForFunction(() => document.querySelector('.flash-stats dd').textContent === '0')
    assert.equal(await card.question.innerText(), held, 'Another tab rating a card leaves this one alone')
    await otherCard.show.tap()
    assert.equal(await otherCard.command.innerText(), '/pstack:poteto-mode')
    await otherCard.rating('Easy').tap()
    await page.waitForFunction(text => document.querySelector('.flash-question').innerText !== text, held)
    assert.match(await card.question.innerText(), /^The skill for asking/, 'A card rated in another tab moves on')
    results.push({ flashcard: 'The card on screen stays put', status: 'PASS' })
  }, phone(375, 667)),
  () => withPage(375, async page => {
    const card = flashcard(page)
    const start = new Date(2026, 5, 10, 22, 0).getTime()
    await page.clock.install({ time: start })
    await seed(page, { ...seenExcept('how', start), how: seenCard(new Date(2026, 5, 11, 15).getTime(), start) })
    await page.goto(flashcardURL, { waitUntil: 'networkidle' })
    assert(await page.getByText('Your next card is due tomorrow.').isVisible())
    assert.equal(await page.getByRole('button', { name: /^Learn/ }).count(), 0, 'No unseen cards to learn')
    await page.clock.runFor(2 * 3600000 + 1000)
    assert.match(await card.question.innerText(), /^The skill for getting a walkthrough/, 'A due card ends the finished state')
    results.push({ flashcard: 'A due card arrives while the page is open', status: 'PASS' })
  }, phone(375, 667)),
  () => withPage(375, async page => {
    const card = flashcard(page)
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError') } }))
    await page.goto(flashcardURL, { waitUntil: 'networkidle' })
    assert(await page.getByText("Progress can't be saved in this browser.").isVisible())
    await card.show.tap()
    await card.rating('Good').tap()
    assert.match(await card.question.innerText(), /^The skill for asking/)
    await card.shot('blocked')
    results.push({ flashcard: 'Works with storage blocked', status: 'PASS' })
  }, phone(375, 667)),
  () => withPage(375, async page => {
    const toast = text => page.locator('[data-sonner-toast]').filter({ hasText: text })
    await page.addInitScript(() => {
      window.shared = []
      navigator.share = async data => { window.shared.push(data); throw new DOMException('Cancelled', 'AbortError') }
    })
    await page.goto(`${flashcardURL}?from=test`, { waitUntil: 'networkidle' })
    const share = page.getByRole('button', { name: 'Share this page' })
    await share.tap()
    assert.deepEqual(await page.evaluate(() => window.shared), [{ title: 'PStack Flashcard', url: flashcardURL }])
    assert.equal(await page.locator('[data-sonner-toast]').count(), 0, 'A cancelled share is silent')
    await page.evaluate(() => { navigator.share = undefined })
    await share.tap()
    await toast('Link copied').waitFor()
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), flashcardURL)
    await page.getByRole('button', { name: 'Show answer' }).tap()
    await page.getByRole('button', { name: 'Copy command' }).tap()
    await toast('Command copied').waitFor()
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), '/pstack:poteto-mode')
    results.push({ flashcard: 'Share and copy', status: 'PASS' })
  }, { ...phone(375, 667), permissions: ['clipboard-read', 'clipboard-write'] }),
  checkPageWidth,
  ...[1440, 1024, 768, 375, 320].map(width => () => withPage(width, async page => {
    await page.addInitScript(() => {
      window.shifts = 0
      new PerformanceObserver(list => list.getEntries().forEach(entry => { window.shifts += entry.value }))
        .observe({ type: 'layout-shift', buffered: true })
    })
    await page.goto(baseURL, { waitUntil: 'networkidle' })
    const seen = await page.evaluate(() => new Promise(resolve => {
      const frame = document.querySelector('.role-roll').getBoundingClientRect()
      const rows = [...document.querySelectorAll('.role-roll-column > span')]
      const order = []
      const started = performance.now()
      const look = () => {
        const row = rows.find(item => Math.abs(item.getBoundingClientRect().top - frame.top) < 0.5)
        if (row && row.innerText !== order.at(-1)) order.push(row.innerText)
        if (performance.now() - started > 11500) resolve(order)
        else requestAnimationFrame(look)
      }
      look()
    }))
    const loop = ['software engineer.', 'ML engineer.', 'AI engineer.', 'ML engineer.']
    const start = loop.findIndex((role, index) => role === seen[0] && loop[(index + 1) % 4] === seen[1])
    assert(seen.length >= 4 && start >= 0, `Roles roll at ${width}px, saw ${seen}`)
    seen.forEach((role, index) => assert.equal(role, loop[(start + index) % 4], `Role order at ${width}px, saw ${seen}`))
    const fits = await page.evaluate(() => [...document.querySelectorAll('.role-roll-column > span')].every(row => row.scrollWidth <= row.clientWidth))
    assert(fits, `Every role fits at ${width}px`)
    assert.equal(await page.evaluate(() => window.shifts), 0, `Rolling shifts nothing at ${width}px`)
    results.push({ hero: `Roles roll at ${width}px`, status: 'PASS' })
  })),
  () => withPage(375, async page => {
    await page.goto(baseURL, { waitUntil: 'networkidle' })
    await page.getByRole('heading', { level: 1, name: 'Norma Dani Risdiandita, software engineer, ML engineer and AI engineer.', exact: true }).waitFor()
    const frame = await page.locator('.role-roll').boundingBox()
    for (const row of await page.locator('.role-roll-column > span').all()) {
      const box = await row.boundingBox()
      assert(box.y >= frame.y - 1 && box.y + box.height <= frame.y + frame.height + 1, 'Reduced motion shows every role')
    }
    await page.screenshot({ path: path.join(output, 'home-reduced-375.png') })
    results.push({ hero: 'Reduced motion and heading name', status: 'PASS' })
  }, { reducedMotion: 'reduce' }),
  () => checkRoutes(1440),
  () => checkRoutes(375),
  async () => {
    assert.deepEqual(await rawColours(), [], 'Raw colours outside app/globals.css')
    results.push({ check: 'Raw colours only in app/globals.css', status: 'PASS' })
  },
  () => withPage(375, async page => {
    const menu = page.locator('header details')
    const openMenu = () => menu.locator('summary').click()
    await page.goto(baseURL, { waitUntil: 'networkidle' })
    assert.equal(await menu.getByRole('link', { name: 'Products' }).isVisible(), false, 'Menu starts closed')
    await openMenu()
    await page.screenshot({ path: path.join(output, 'home-menu-375.png') })
    await page.keyboard.press('Escape')
    assert.equal(await menu.getByRole('link', { name: 'Products' }).isVisible(), false, 'Escape closes the menu')
    await openMenu()
    await menu.getByRole('link', { name: 'Products' }).click()
    await page.waitForURL(`${baseURL}/products`)
    assert.equal(await menu.getAttribute('open'), null, 'Navigation closes the menu')
    assert.equal(await menu.locator('[aria-current="page"]').textContent(), 'Products')
    results.push({ interaction: 'Mobile menu opens, closes on Escape and navigates', status: 'PASS' })
  }),
  () => withPage(375, async page => {
    await page.goto(`${baseURL}/products`, { waitUntil: 'networkidle' })
    const yuzu = page.locator('.project-card').filter({ has: page.getByRole('heading', { name: /Yuzu/ }) })
    const stores = yuzu.locator('a').filter({ hasText: /App Store|Google Play/ })
    assert.equal(await stores.count(), 2)
    assert.match(await stores.nth(0).getAttribute('href'), /^https:\/\/apps.apple.com\//)
    assert.equal(await stores.nth(1).getAttribute('href'), 'https://play.google.com/store/apps/details?id=com.yuzu.gitu')
    assert.equal(await page.getByRole('button', { name: 'All', exact: true }).getAttribute('aria-pressed'), 'true', 'All is selected first')
    assert.equal(await page.locator('.project-card').count(), 15)
    await page.getByRole('button', { name: 'Lead + Individual Contributor', exact: true }).click()
    assert.equal(await page.locator('.project-card').count(), 8)
    await page.getByRole('button', { name: 'Built Solo', exact: true }).click()
    assert.equal(await page.locator('.project-card').count(), 7)
    await page.getByRole('button', { name: 'All', exact: true }).click()
    assert.equal(await page.locator('.project-card').count(), 15)
    results.push({ interaction: 'Product filters and ordered store links', status: 'PASS' })
  }),
  () => withPage(375, async page => {
    await page.goto(`${baseURL}/tools/working-timezone`, { waitUntil: 'networkidle' })
    await page.getByLabel('Date', { exact: true }).fill('2026-11-01')
    await page.getByLabel('Start', { exact: true }).fill('09:00')
    await page.getByLabel('End', { exact: true }).fill('17:00')
    await page.getByLabel('From', { exact: true }).selectOption('Asia/Jakarta')
    await page.getByLabel('To', { exact: true }).selectOption('UTC')
    assert.match(await page.locator('main').innerText(), /02:00/)
    assert.match(await page.locator('main').innerText(), /10:00/)
    assert.match(await page.locator('main').innerText(), /8h 0m/)
    await page.getByLabel('Start', { exact: true }).fill('22:00')
    await page.getByLabel('End', { exact: true }).fill('06:00')
    assert.match(await page.locator('main').innerText(), /8h 0m/)
    results.push({ interaction: 'Timezone conversion and overnight interval', status: 'PASS' })
  }),
  () => withPage(375, async page => {
    await page.goto(`${baseURL}/articles`, { waitUntil: 'networkidle' })
    const articleLinks = await page.locator('.article-row a').evaluateAll(links => [...new Set(links.map(link => link.getAttribute('href')))])
    assert(articleLinks.length > 0, 'Article list has real articles')
    for (const href of articleLinks) {
      const response = await page.goto(`${baseURL}${href}`, { waitUntil: 'networkidle' })
      assert.equal(response.status(), 200, href)
      assert.equal(await page.locator('h1').count(), 1, `${href} page heading`)
      assert(await page.locator('h1').isVisible(), `${href} heading`)
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${href} mobile overflow`)
      results.push({ article: href, status: 'PASS' })
    }
    for (const [name, href] of [['code', '/articles/golang-wasm-nextjs'], ['checklist', '/articles/the-perfect-tiktok-setup'], ['images', '/articles/ai-powered-second-brain']]) {
      for (const width of [1440, 375]) {
        await page.setViewportSize({ width, height: 1000 })
        await page.goto(`${baseURL}${href}`, { waitUntil: 'networkidle' })
        await page.screenshot({ path: path.join(output, `article-${name}-${width}.png`), fullPage: true })
      }
    }
  }),
  () => withPage(375, async page => {
    await page.goto(`${baseURL}/job-posting`, { waitUntil: 'networkidle' })
    const company = page.getByLabel('Company', { exact: true })
    const initialCompany = await company.inputValue()
    assert(initialCompany.length > 0, 'Initial company matches preview')
    const mark = page.getByRole('button', { name: /Mark as submitted/i })
    await mark.click()
    await page.reload({ waitUntil: 'networkidle' })
    assert(await page.getByRole('button', { name: 'Submitted', exact: true }).isVisible(), 'Submission survives reload')
    await page.getByRole('button', { name: 'Submitted', exact: true }).click()
    results.push({ interaction: 'Application selection and persisted submission', status: 'PASS' })
  }),
  () => checkDownloads('/experiences'),
  () => checkDownloads('/job-posting'),
]

async function runGroups(limit) {
  const queue = [...groups]
  const failures = []
  await Promise.all(Array.from({ length: limit }, async () => {
    for (let group = queue.shift(); group; group = queue.shift()) {
      try {
        await group()
      } catch (error) {
        failures.push(error)
      }
    }
  }))
  if (failures.length > 0) throw new AggregateError(failures, failures.map(error => error.message).join('\n'))
}

try {
  if (baseline) {
    for (const width of [1440, 375]) {
      await withPage(width, async page => {
        await page.goto(baseURL, { waitUntil: 'networkidle' })
        await page.screenshot({ path: path.join(output, `before-${width}.png`), fullPage: true })
      })
    }
    console.log(`Baseline screenshots saved in ${output}`)
  } else {
    await runGroups(6)
    assert.deepEqual(errors, [], 'No browser runtime errors')
    await writeFile(path.join(output, 'results.json'), JSON.stringify(results, null, 2))
    console.log(JSON.stringify({ status: 'PASS', checks: results.length, output }, null, 2))
  }
} finally {
  await browser.close()
}
