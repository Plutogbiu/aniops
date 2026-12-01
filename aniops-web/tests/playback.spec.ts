import { expect, test, type Page } from '@playwright/test'

async function ready(page: Page, url = '/watch/1-1-1') {
  await page.goto(url)
  await expect(page.getByRole('button', { name: '播放', exact: true })).toBeEnabled()
}
async function seek(page: Page, time: number) {
  await page.getByRole('slider', { name: '播放进度' }).fill(String(time))
  await expect
    .poll(() => page.locator('video').evaluate((el) => (el as HTMLVideoElement).currentTime))
    .toBeCloseTo(time, 0)
}

test('detail, actual media playback, pause, reload resume and history', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/anime/1')
  await page.getByRole('link', { name: '开始播放', exact: true }).click()
  await expect(page.getByRole('button', { name: '播放', exact: true })).toBeEnabled()
  await expect
    .poll(() => page.locator('video').evaluate((el) => (el as HTMLVideoElement).duration))
    .toBeCloseTo(24, 0)
  await page.getByRole('button', { name: '开始播放', exact: true }).click()
  await expect
    .poll(() => page.locator('video').evaluate((el) => (el as HTMLVideoElement).currentTime))
    .toBeGreaterThan(0.25)
  await page.getByRole('button', { name: '暂停', exact: true }).click()
  await seek(page, 8)
  await page.reload()
  await expect(page.getByText('上次看到 00:08')).toBeVisible()
  await page.getByRole('button', { name: '继续观看', exact: true }).click()
  await expect(page.locator('video')).toHaveJSProperty('currentTime', 8)
  await page.getByRole('link', { name: '观看历史', exact: true }).first().click()
  await expect(page.locator('.history-item')).toHaveCount(1)
  await expect(page.getByText('· 看到 00:08', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: '清空历史', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: '取消', exact: true }).click()
  await expect(page.locator('.history-item')).toHaveCount(1)
  await page.getByRole('button', { name: '清空历史', exact: true }).click()
  await page.getByRole('button', { name: '确认清空', exact: true }).click()
  await expect(page.getByRole('heading', { name: '还没有留下观看足迹' })).toBeVisible()
  await page.reload()
  await expect(page.locator('.history-item')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('episode navigation, chapter switching and finished playback', async ({ page }) => {
  await ready(page)
  await expect(page.getByRole('button', { name: '上一集', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: '下一集', exact: true }).click()
  await expect(page).toHaveURL(/watch\/1-1-2$/)
  await page.getByRole('button', { name: '篇章 2', exact: true }).click()
  await page.getByRole('link', { name: '播放篇章2第1集' }).click()
  await expect(page).toHaveURL(/watch\/1-2-1$/)
  await expect(page.getByRole('button', { name: '下一集', exact: true })).toBeDisabled()
  await expect(page.getByRole('button', { name: '播放', exact: true })).toBeEnabled()
  await seek(page, 23)
  await page.getByRole('button', { name: '播放', exact: true }).click()
  await expect.poll(() => page.locator('video').evaluate((el) => (el as HTMLVideoElement).ended)).toBe(true)
  await page.reload()
  await expect(page.getByRole('button', { name: '开始播放', exact: true })).toBeVisible()
  await page.getByRole('link', { name: '观看历史', exact: true }).first().click()
  await expect(page.getByText('· 已看完', { exact: false })).toBeVisible()
})

test('comments and timed danmaku persist per episode; blocking and input shortcuts', async ({ page }) => {
  await ready(page)
  await seek(page, 5)
  await page.getByRole('textbox', { name: '弹幕内容' }).fill('星空真美 <b>hello</b>')
  await page.getByRole('combobox', { name: '弹幕位置' }).selectOption('top')
  await page.getByRole('button', { name: '发送弹幕', exact: true }).click()
  await expect(page.locator('.danmaku-item')).toHaveText('星空真美 <b>hello</b>')
  await expect(page.locator('.danmaku-item b')).toHaveCount(0)
  await seek(page, 12)
  await expect(page.locator('.danmaku-item')).toHaveCount(0)
  await seek(page, 5)
  await expect(page.locator('.danmaku-item')).toHaveCount(1)
  await page.getByRole('tab', { name: '屏蔽', exact: true }).click()
  await page.getByRole('textbox', { name: '屏蔽关键词' }).fill('hello')
  await page.getByRole('button', { name: '添加', exact: true }).click()
  await expect(page.locator('.danmaku-item')).toHaveCount(0)
  await page.reload()
  await page.getByRole('button', { name: '继续观看', exact: true }).click()
  await page.getByRole('tab', { name: '屏蔽', exact: true }).click()
  await page.getByRole('button', { name: '移除屏蔽词hello', exact: true }).click()
  await expect(page.locator('.danmaku-item')).toHaveCount(1)
  await page.getByRole('tab', { name: '讨论', exact: true }).click()
  await page.getByRole('textbox', { name: '你的看法' }).fill('测试本地评论')
  await page.getByRole('button', { name: '发表评论', exact: true }).click()
  await expect(page.locator('.comment-item p')).toHaveText('测试本地评论')
  await page.getByRole('textbox', { name: '弹幕内容' }).fill('f m')
  await page.getByRole('textbox', { name: '弹幕内容' }).press('Space')
  await expect(page.locator('video')).toHaveJSProperty('paused', true)
  await expect(page.locator('video')).toHaveJSProperty('muted', false)
  await page.getByRole('button', { name: '下一集', exact: true }).click()
  await expect(page.locator('.comment-item')).toHaveCount(0)
  await page.getByRole('button', { name: '上一集', exact: true }).click()
  await expect(page.locator('.comment-item p')).toHaveText('测试本地评论')
  await page.reload()
  await page.getByRole('tab', { name: '讨论', exact: true }).click()
  await expect(page.locator('.comment-item')).toHaveCount(1)
  await page.getByRole('button', { name: '删除这条评论' }).click()
  await expect(page.locator('.comment-item')).toHaveCount(0)
})

test('responsive player, theme, controls and webpage fullscreen', async ({ page }) => {
  await ready(page)
  await page.screenshot({ path: 'test-results/player-desktop.png', fullPage: true })
  for (const width of [1920, 1440, 1366, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: 'test-results/player-mobile.png', fullPage: true })
  await page.getByRole('button', { name: '网页全屏', exact: true }).click()
  await expect(page.locator('.video-player')).toHaveClass(/theater/)
  await page.keyboard.press('Escape')
  await expect(page.locator('.video-player')).not.toHaveClass(/theater/)
  await page.getByRole('combobox', { name: '播放速度' }).selectOption('2')
  await expect(page.locator('video')).toHaveJSProperty('playbackRate', 2)
  await page.getByRole('button', { name: '静音', exact: true }).click()
  await expect(page.locator('video')).toHaveJSProperty('muted', true)
  await page.getByRole('button', { name: '切换浅色主题' }).click()
  await page.getByRole('tab', { name: '讨论', exact: true }).click()
  await page.screenshot({ path: 'test-results/player-mobile-light.png', fullPage: true })
})

test('missing resource retries, invalid episode, corrupted storage and changed resource version', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('aniops:playback:v1:history', '{bad json'))
  await page.route('**/videos/aniops-demo.webm', (route) => route.abort())
  await page.goto('/watch/1-1-1')
  await expect(page.getByText('视频加载失败，请检查文件或重试。')).toBeVisible()
  await page.unroute('**/videos/aniops-demo.webm')
  await page.getByRole('button', { name: '重试视频' }).click()
  await expect(page.getByRole('button', { name: '播放', exact: true })).toBeEnabled()
  await page.evaluate(() =>
    localStorage.setItem(
      'aniops:playback:v1:history',
      JSON.stringify([
        {
          episodeId: '1-1-1',
          resourceVersion: 'old-version',
          position: 8,
          duration: 24,
          completed: false,
          updatedAt: Date.now(),
        },
      ]),
    ),
  )
  // A fresh page loads the changed resource version from the same local storage.
  const fresh = await page.context().newPage()
  await ready(fresh)
  await expect(fresh.locator('.resume-prompt')).toHaveCount(0)
  await expect(fresh.locator('video')).toHaveJSProperty('currentTime', 0)
  await fresh.close()
  await page.goto('/watch/no-such-episode')
  await expect(page.getByRole('heading', { name: '剧集暂不可用' })).toBeVisible()
})
