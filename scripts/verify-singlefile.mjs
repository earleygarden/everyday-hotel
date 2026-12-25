import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('C:/Users/ASUS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core')

const target = 'file:///E:/%E9%B3%84%E6%A2%A8%E5%B2%9B%E6%8E%A2%E7%B4%A2%E5%8C%BA/pizza-shop-idle/dist/index.html'
const browser = await chromium.launch({
  executablePath: 'C:/Users/ASUS/AppData/Local/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-win64/chrome-headless-shell.exe',
})
const page = await browser.newPage({ viewport: { width: 1440, height: 1080 } })
const errors = []
page.on('pageerror', (error) => errors.push(`pageerror: ${error.stack || error.message}`))
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`)
})
await page.goto(target, { waitUntil: 'load' })
await page.waitForSelector('canvas', { timeout: 15000 })
await page.waitForTimeout(1200)

const info = await page.evaluate(() => {
  const canvas = document.querySelector('canvas')
  const rect = canvas.getBoundingClientRect()
  return {
    title: document.title,
    canvas: { w: canvas.width, h: canvas.height, cssW: Math.round(rect.width), cssH: Math.round(rect.height) },
    money: document.querySelector('.money-pill strong')?.textContent,
    hud: document.querySelector('.hud-tool')?.textContent?.trim(),
  }
})

// Drive a little input to prove the game loop is live.
await page.keyboard.down('w')
await page.waitForTimeout(900)
await page.keyboard.up('w')
await page.waitForTimeout(300)

const afterMove = await page.evaluate(() => document.querySelector('.hint-strip span')?.textContent || '')
await page.screenshot({ path: 'E:/鳄梨岛探索区/pizza-shop-idle/review/singlefile-standalone.png', fullPage: true })
console.log(JSON.stringify({ info, afterMove, errors }, null, 2))
await browser.close()
