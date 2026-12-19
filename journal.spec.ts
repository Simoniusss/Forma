import { test, expect } from '@playwright/test'
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'

const base = 'http://127.0.0.1:5318'
let directory: string, server: ChildProcess
test.beforeAll(async () => {
  directory = await mkdtemp(tmpdir() + '/forma-test-')
  server = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '5318', HOST: '127.0.0.1', DATA_DIR: directory, ADMIN_PASSWORD: '' },
  })
  server.stderr?.pipe(process.stderr)
  await new Promise<void>((ready, reject) => {
    server.stdout?.on('data', (msg) => {
      if (msg.toString().includes('Forma at')) ready()
    })
    server.once('exit', (code) => reject(new Error('Server exited: ' + code)))
  })
})
test.afterAll(async () => {
  server?.kill()
  if (directory) await rm(directory, { recursive: true, force: true })
})
test('read, filter, search and visit an article on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 815 })
  await page.goto(base)
  await expect(page.locator('.card')).toHaveCount(6)
  await expect(page.locator('a[href^="/admin"]')).toHaveCount(0)
  await expect(page.locator('.coverArt img')).toHaveAttribute('src', '/art/panorama.webp')
  await expect(page.locator('h1')).toHaveText('The Geometry of Silence')
  await page.getByRole('button', { name: 'Mathematics' }).click()
  await expect(page.locator('.card')).toHaveCount(2)
  await page.getByLabel('Use dark theme').click()
  await page.getByRole('button', { name: 'Search essays' }).click()
  await page.getByRole('searchbox').fill('Typst')
  await page.getByText('A Notebook in Typst').click()
  await expect(page.locator('img.typst')).toBeVisible()
  expect(
    await page.locator('img.typst').evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBeGreaterThan(0)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByLabel('Toggle navigation').click()
  await page.getByText('Archive', { exact: true }).click()
  await expect(page.locator('.rows a')).toHaveCount(7)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})

test('setup, preview, draft, publish, update, unpublish and delete', async ({
  page,
  request,
}, testInfo) => {
  test.slow()
  const password = randomUUID()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const snap = async (name: string) =>
    page.screenshot({ path: testInfo.outputPath(name + '.jpg'), fullPage: true })
  expect((await request.get(base + '/api/admin/posts')).status()).toBe(401)
  await page.goto(base + '/admin')
  await page.getByLabel('New password').fill(password)
  await page.getByLabel('Confirm password').fill(password)
  await button('Create password').click()
  await expect(page.locator('.postRow')).toHaveCount(7)
  await snap('dashboard')
  await page.getByText('New essay').click()
  await page.getByLabel('Essay title').fill('Test post')
  await page.getByLabel('Summary').fill('An example')
  await page.locator('.covers input').setInputFiles('web/public/art/type.webp')
  await expect(page.locator('.covers > img')).toHaveAttribute('src', /^\/uploads\//)
  await page.getByLabel('Markdown', { exact: true }).fill('## Hello\n\n**Post** and $a+b$\n\n')
  await button('Typst').click()
  await snap('editor')
  await button('Preview').click()
  await expect(page.locator('img.typst')).toBeVisible()
  await expect(page.locator('.katex')).toBeVisible()
  await snap('preview')
  await button('Edit').click()
  await button('Save draft').click()
  await expect(page.getByText('Draft saved')).toBeVisible()
  expect((await request.get(base + '/api/posts/test-post')).status()).toBe(404)
  expect(await (await request.get(base + '/feed.xml')).text()).not.toContain('Test post')
  await page.reload()
  await expect(page.getByLabel('Essay title')).toHaveValue('Test post')
  await page.getByLabel('Feature on journal homepage').check()
  await button('Publish').click()
  await expect(button('Save changes')).toBeVisible()
  expect((await request.get(base + '/api/posts/test-post')).status()).toBe(200)
  await page.getByLabel('Essay title').fill('Edited post')
  await button('Save changes').click()
  await expect(page.getByRole('status')).toHaveText('Published')
  expect(await (await request.get(base + '/feed.xml')).text()).toContain('Edited post')
  expect(await (await request.get(base + '/essay/test-post')).text()).toContain('Edited post — Forma')
  await page.goto(base)
  await expect(page.locator('h1')).toHaveText('Edited post')
  await page.getByText('Read essay', { exact: true }).click()
  await expect(page.locator('img.typst')).toBeVisible()
  await expect(page.locator('.katex')).toBeVisible()
  await page.goto(base + '/admin')
  await page.getByText('Edited post', { exact: true }).click()
  await button('Unpublish').click()
  await button('Move to drafts').click()
  await expect(button('Publish')).toBeVisible()
  expect((await request.get(base + '/api/posts/test-post')).status()).toBe(404)
  await page.getByText('All essays').click()
  await button('Drafts').click()
  await button('Delete Edited post').click()
  await button('Delete essay').click()
  await expect(page.locator('.postRow')).toHaveCount(0)
  await button('Sign out').click()
  await page.getByLabel('Password', { exact: true }).fill(password)
  await button('Sign in').click()
  await expect(page.locator('.postRow')).toHaveCount(7)
})
