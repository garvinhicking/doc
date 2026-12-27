import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({
  server: { host: '127.0.0.1', port: 5190, strictPort: true },
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  await Promise.all(
    [
      [1200, 800],
      [390, 844],
      [844, 390],
      [768, 1024],
    ].map(async ([width, height]) => {
      const p = await browser.newPage({
        viewport: { width, height },
        hasTouch: true,
      })
      p.setDefaultTimeout(4500)
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      const tap = (id) => p.locator('#' + id).tap()
      // Stable seeds for the desktop dimmer, tablet repairs and phone tongue cleaning.
      const hard = width === 768
      const medium = width === 390
      if (width === 1200 || hard || medium)
        await p.addInitScript(
          (seed) => {
            const original = crypto.getRandomValues.bind(crypto)
            crypto.getRandomValues = (values) =>
              values instanceof Uint32Array && values.length === 1
                ? values.fill(seed)
                : original(values)
          },
          hard ? 1 : medium ? 12 : 5,
        )
      await p.goto('http://127.0.0.1:5190')
      assert.match(await p.locator('.build-info').innerText(), /^Build .+ · \d{4}-\d{2}-\d{2}$/)
      if (hard) await tap('level2')
      if (medium) await tap('level1')
      await tap('two')
      await p.locator('input').first().fill('Kim')
      await p.locator('input').last().fill('Jona')
      await p.locator('form button').tap()
      await tap('patient1')
      if (width === 1200) {
        const slide = async (direction) => {
          const { x, y, width, height } = await p
            .locator('#lamp1')
            .boundingBox()
          await p.mouse.move(x + width / 2, y + height / 2)
          await p.mouse.down()
          await p.mouse.move(
            x + width * (0.5 + direction * 0.35),
            y + height / 2,
            { steps: 6 },
          )
          await p.mouse.up()
        }
        await slide(-1)
        assert.equal(await p.locator('#lamp0.state0').count(), 1)
        assert.equal(await p.locator('#lamp1.state0.hint').count(), 1)
        assert.equal(await p.locator('button.hint').count(), 1)
        assert.match(
          await p.locator('#status').innerText(),
          /nach rechts.*tipp/i,
        )
        await slide(1)
        assert.equal(await p.locator('#lamp1.state1').count(), 1)
        await tap('lamp1')
        assert.equal(await p.locator('#lamp1.state2').count(), 1)
        await tap('lamp1')
        assert.equal(await p.locator('#lamp1.state0').count(), 1)
      }
      const lamp = p.locator('#lamp0')
      await lamp.click()
      assert.equal(
        await lamp.evaluate((el) => el.classList.contains('state1')),
        true,
      )
      // Project anatomical coordinates through the actual responsive SVG viewBox.
      const dragToPatient = async (control, targetY) => {
        const { x, y } = await p
          .locator('#patient > svg')
          .evaluate((svg, targetY) => {
            const point = new DOMPoint(250, targetY).matrixTransform(
              svg.getScreenCTM(),
            )
            return { x: point.x, y: point.y }
          }, targetY)
        await control.hover()
        await p.mouse.down()
        await p.mouse.move(x, y, { steps: 10 })
        await p.mouse.up()
      }
      for (const [targetY, expected] of [
        [100, 'state1'],
        [357, 'state2'],
      ]) {
        await dragToPatient(lamp, targetY)
        assert.equal(
          await lamp.evaluate(
            (el, state) => el.classList.contains(state),
            expected,
          ),
          true,
          `Lamp after drag to y=${targetY} at ${width}×${height}`,
        )
      }
      for (let n = 1; n < 3; n++) {
        await tap('lamp' + n)
        await tap('lamp' + n)
      }
      assert.equal(await p.locator('#bib.hint').count(), 1)
      if (width === 1200) {
        const bib = p.locator('#bib')
        await dragToPatient(bib, 357)
        assert.equal(await bib.count(), 1)
        assert.equal(await p.locator('#fasten').count(), 0)
        await dragToPatient(bib, 495)
      } else await tap('bib')
      assert.equal(await p.locator('#cmd0').count(), 0)
      assert.equal(await p.locator('#fasten.hint').count(), 1)
      await tap('fasten')
      assert.equal(await p.locator('#cmd0.hint').count(), 1)
      await tap('cmd0')
      await p.waitForTimeout(500)
      for (const id of ['count', 'status', 'tray', 'actions']) {
        assert.equal(await p.locator(`[data-panel="${id}"] .panel-handle`).count(), 1)
      }
      const statusHandle = p.locator('#status .panel-handle')
      const beforeStatus = await statusHandle.boundingBox()
      await p.mouse.move(beforeStatus.x + beforeStatus.width / 2, beforeStatus.y + beforeStatus.height / 2)
      await p.mouse.down()
      await p.mouse.move(beforeStatus.x + 24, beforeStatus.y, { steps: 3 })
      await p.mouse.up()
      const afterStatus = await statusHandle.boundingBox()
      assert.ok(Math.abs(afterStatus.x - beforeStatus.x) > 2, `status panel follows its drag handle (${beforeStatus.x} -> ${afterStatus.x})`)
      if (medium) {
        await tap('help')
        assert.ok((await p.locator('#status').innerText()).length > 0)
        await p.close()
        return
      }
      if (width === 390) {
        await tap('tool0')
        assert.equal(await p.locator('#tool0.active').count(), 1)
        await tap('tool0')
        assert.equal(await p.locator('.tool.active').count(), 0)
        await tap('tool0')
        await tap('nextTray')
        assert.equal(await p.locator('#tool0').count(), 0)
        await tap('prevTray')
        assert.equal(await p.locator('#tool0').count(), 1)
        assert.equal(await p.locator('.tool.active').count(), 0)
      }
      const hint = async () => {
        await tap('help')
        return p.locator('button.hint').getAttribute('id')
      }
      const toolsUsed = new Set()
      let firstTool = true
      for (let i = 0; i < 18 && !(await p.locator('#next').count()); i++) {
        const key = await hint()

        if (key.startsWith('cmd')) {
          await tap(key)
          await p.waitForTimeout(500)
          continue
        }
        const tooth = p.locator('[data-tooth].hint')
        const box = await tooth.locator('rect').boundingBox()
        const x = box.x + box.width * 0.5,
          y = box.y + box.height * 0.52
        const before = await p.locator('#patient').elementHandle()
        if (firstTool && width === 1200) {
          const b = await p.locator('#' + key).boundingBox()
          await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
          await p.mouse.down()
          await p.mouse.move(x, y, { steps: 20 })
          await p.mouse.up()
          await p.waitForTimeout(150)
        } else {
          if (!(await p.locator('#' + key + '.active').count())) await tap(key)
          await p.touchscreen.tap(x, y)
        }
        toolsUsed.add(key)
        firstTool = false
        await p.waitForTimeout(150)
      }
      if (!(await p.locator('#next').count())) {
        await p.close()
        return
      }
      if (hard) assert.ok(toolsUsed.size > 0, 'Hard case used no tools')
      await tap('next')
      assert.match(await p.locator('p').innerText(), /Jona/)
      await tap('gallery')
      assert.match(await p.locator('article').innerText(), /Kim/)
      await tap('close')
      assert.deepEqual(errors, [])
      console.log(width, height, 'OK')
      await p.close()
    }),
  )
} finally {
  await browser.close()
  await server.close()
}
