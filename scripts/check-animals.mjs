/**
 * Opens and closes every animal in a real browser and checks its text, source, body
 * points and console, and that graphics memory is given back.
 *
 * It needs a running `npm run dev` and a browser driver that is not a dependency:
 *   npm install --no-save playwright-core
 *   node scripts/check-animals.mjs [part/parts] [folder for pictures] [phone]
 * To check a finished build, also run `npx vite preview` and set URL to its address.
 */
import { chromium } from 'playwright-core'

const [share = '1/1', shots, device] = process.argv.slice(2)
const [part, parts] = share.split('/').map(Number)
const url = process.env.URL ?? 'http://localhost:5173/'
const phone = device === 'phone'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({
  viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  hasTouch: phone,
})
const problems = []
page.on('console', (message) => {
  if (message.type() === 'error') problems.push(`console: ${message.text()}`)
})
page.on('pageerror', (error) => problems.push(`page: ${error.message}`))

// Count what the graphics card holds.
await page.addInitScript(() => {
  window.held = 0
  const type = WebGL2RenderingContext.prototype
  for (const kind of ['Buffer', 'Texture', 'VertexArray', 'Framebuffer']) {
    const make = type[`create${kind}`]
    const drop = type[`delete${kind}`]
    type[`create${kind}`] = function () {
      window.held += 1
      return make.call(this)
    }
    type[`delete${kind}`] = function (object) {
      if (object) window.held -= 1
      return drop.call(this, object)
    }
  }
})

// The list of animals comes from the source, so a finished build can be checked too.
const source = await browser.newPage()
await source.goto('http://localhost:5173/public/404')
const animals = await source.evaluate(async () => {
  const { CREATURES } = await import('/src/data/creatures.ts')
  const { progressOf } = await import('/src/lib/descent.ts')
  return CREATURES.map(({ id, name, points }) => ({
    id,
    name,
    points: points.length,
    progress: progressOf(id),
  }))
})
await source.close()

await page.goto(url)
await page.waitForSelector('canvas')
const visit = (progress) =>
  page.evaluate((share) => {
    scrollTo(0, share * (document.documentElement.scrollHeight - innerHeight))
  }, progress)

await page.waitForTimeout(3_000)
const start = await page.evaluate(() => window.held)

const mine = animals.filter((_, i) => i % parts === part - 1)
const memory = []
for (const { id, name, points, progress } of mine) {
  const fail = (text) => problems.push(`${id}: ${text}`)
  try {
    await visit(progress)
    const button = page.locator(`#meet-${id}:not([hidden])`)
    await button.waitFor({ timeout: 8_000 })
    await button.evaluate((element) => element.click())
    const panel = page.locator('.creature-panel')
    await panel.waitFor({ timeout: 2_000 })
    if (!(await panel.locator('h2').innerText()).includes(name)) fail('wrong name')
    if (!(await panel.locator('a[href^="http"]').count())) fail('no source link')
    await page.waitForTimeout(shots ? 2_600 : 700)
    if (shots) {
      await page.screenshot({ path: `${shots}/${id}.jpg`, type: 'jpeg', quality: 80 })
    }
    const spots = page.locator('.point:not([hidden])')
    if ((await spots.count()) !== points) fail('body points missing')
    for (let i = 0; i < (await spots.count()); i += 1) {
      await spots.nth(i).evaluate((element) => element.click())
      if (!(await page.locator('.caption').innerText()).trim())
        fail(`point ${i} is empty`)
    }
    await page.keyboard.press('Escape')
    await panel.waitFor({ state: 'detached', timeout: 2_000 })
  } catch (error) {
    fail(error.message.split('\n')[0])
    await page.keyboard.press('Escape')
  }
  memory.push(await page.evaluate(() => window.held))
}

// Dive to the bottom twice, faster than things can load, and come back to the top.
// Nothing of what was passed may stay behind.
await page.evaluate(async () => {
  for (let step = 0; step <= 120; step += 1) {
    scrollTo(0, (document.documentElement.scrollHeight * (step % 60)) / 60)
    await new Promise((resolve) => setTimeout(resolve, 70))
  }
  scrollTo(0, 0)
})
await page.waitForTimeout(3_000)
const end = await page.evaluate(() => window.held)
if (end > start + 30) problems.push(`memory: ${start} objects before, ${end} after`)
console.log(
  `Part ${share}: ${mine.length} animals. Graphics objects: highest ${Math.max(...memory)}, back at the surface ${end}.`,
)
console.log(problems.length ? [...new Set(problems)].join('\n') : 'No problems.')
await browser.close()
process.exitCode = problems.length ? 1 : 0
