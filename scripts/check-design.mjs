import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'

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
const context = await browser.newContext({ viewport: { width: 1440, height: 1080 }, acceptDownloads: true })
const page = await context.newPage()
const errors = []
page.on('pageerror', error => errors.push(error.message))
const results = []

try {
  if (baseline) {
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 1000 })
      await page.goto(baseURL, { waitUntil: 'networkidle' })
      await page.screenshot({ path: path.join(output, `before-${width}.png`), fullPage: true })
    }
    console.log(`Baseline screenshots saved in ${output}`)
  } else {
    const routes = ['/', '/experiences', '/products', '/articles', '/tools', '/tools/working-timezone', '/job-posting']
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 1000 })
      for (const route of routes) {
        const response = await page.goto(`${baseURL}${route}`, { waitUntil: 'networkidle' })
        assert.equal(response.status(), 200, `${route} HTTP status`)
        assert.equal(await page.locator('main').count(), 1, `${route} main landmark`)
        assert.equal(await page.locator('h1').count(), 1, `${route} page heading`)
        assert(await page.locator('h1').isVisible(), `${route} visible heading`)
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route} overflow at ${width}px`)
        await page.screenshot({ path: path.join(output, `${route.replaceAll('/', '_') || 'home'}-${width}.png`), fullPage: true })
        results.push({ route, width, status: 'PASS' })
      }
    }
    await page.goto(`${baseURL}/products`, { waitUntil: 'networkidle' })
    const yuzu = page.locator('.project-card').filter({ has: page.getByRole('heading', { name: /Yuzu/ }) })
    const stores = yuzu.locator('a').filter({ hasText: /App Store|Google Play/ })
    assert.equal(await stores.count(), 2)
    assert.match(await stores.nth(0).getAttribute('href'), /^https:\/\/apps.apple.com\//)
    assert.equal(await stores.nth(1).getAttribute('href'), 'https://play.google.com/store/apps/details?id=com.yuzu.gitu')
    await page.getByRole('button', { name: 'All', exact: true }).click()
    assert.equal(await page.locator('.project-card').count(), 15)
    await page.getByRole('button', { name: 'Lead + Individual Contributor', exact: true }).click()
    assert.equal(await page.locator('.project-card').count(), 8)
    await page.getByRole('button', { name: 'Built Solo', exact: true }).click()
    assert.equal(await page.locator('.project-card').count(), 7)
    results.push({ interaction: 'Product filters and ordered store links', status: 'PASS' })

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

    await page.goto(`${baseURL}/articles`, { waitUntil: 'networkidle' })
    const articleLinks = await page.locator('.article-row a').evaluateAll(links => [...new Set(links.map(link => link.getAttribute('href')))])
    assert(articleLinks.length > 0, 'Article list has real articles')
    for (const href of articleLinks) {
      const response = await page.goto(`${baseURL}${href}`, { waitUntil: 'networkidle' })
      assert.equal(response.status(), 200, href)
      assert(await page.locator('h1').isVisible(), `${href} heading`)
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${href} mobile overflow`)
      results.push({ article: href, status: 'PASS' })
    }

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

    for (const route of ['/experiences', '/job-posting']) {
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
    }
    assert.deepEqual(errors, [], 'No browser runtime errors')
    await writeFile(path.join(output, 'results.json'), JSON.stringify(results, null, 2))
    console.log(JSON.stringify({ status: 'PASS', checks: results.length, output }, null, 2))
  }
} finally {
  await browser.close()
}
