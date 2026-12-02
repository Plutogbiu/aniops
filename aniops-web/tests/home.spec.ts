import { expect, test } from '@playwright/test'

test('homepage sections, navigation, discovery links and search', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page).toHaveURL(/\/$/)
  await expect(page).toHaveTitle('首页 · AniOps')
  await expect(
    page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '首页', exact: true }),
  ).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('.home-feature-copy h3')).toHaveText('紫罗兰永恒花园 剧场版')
  await expect(page.locator('.home-feature-pick')).toHaveCount(2)
  await expect(page.getByRole('region', { name: '最近更新' }).locator('.anime-card')).toHaveCount(6)
  await expect(page.getByRole('region', { name: '热门番剧' }).locator('.anime-card')).toHaveCount(6)
  await expect(page.getByRole('region', { name: '继续观看' })).toHaveCount(0)
  await page.locator('.home-feature-copy .primary-button').click()
  await expect(page).toHaveURL(/\/anime\/12$/)
  await expect(page.locator('.detail-copy h1')).toHaveText('紫罗兰永恒花园 剧场版')
  await page.getByRole('link', { name: 'AniOps 首页' }).click()
  await page.getByRole('region', { name: '热门番剧' }).getByRole('link', { name: '查看全部' }).click()
  await expect(page).toHaveURL(/\/anime\?sort=popular$/)
  await expect(page.locator('.anime-card')).toHaveCount(24)
  await page.goBack()
  await page.getByRole('region', { name: '最近更新' }).getByRole('link', { name: '查看全部' }).click()
  await expect(page).toHaveURL(/\/anime$/)
  await page.getByRole('link', { name: 'AniOps 首页' }).click()
  await page.getByRole('searchbox', { name: '搜索番剧' }).fill('one outs')
  await page.getByRole('searchbox', { name: '搜索番剧' }).press('Enter')
  await expect(page.locator('.anime-card')).toHaveCount(1)
  await expect(page.locator('.card-title')).toHaveText('超智游戏')
  expect(errors).toEqual([])
})

test('continue watching follows actual playback, deduplicates episodes and clears with history', async ({
  page,
}) => {
  await page.goto('/watch/1-1-1')
  await expect(page.getByRole('slider', { name: '播放进度' })).toBeEnabled()
  await page.getByRole('slider', { name: '播放进度' }).fill('8')
  await page.getByRole('link', { name: 'AniOps 首页' }).click()
  await expect(page.locator('.continue-card')).toHaveCount(1)
  await expect(page.locator('.continue-card')).toContainText('看到 00:08')
  await page.reload()
  await expect(page.locator('.continue-card')).toHaveCount(1)
  await expect(page.locator('.home-feature-main')).toBeVisible()
  await page.screenshot({ path: 'test-results/home-continue-desktop.png', fullPage: false })
  await page.getByRole('link', { name: '继续观看超智游戏，篇章1第1集' }).click()
  await expect(page.getByText('上次看到 00:08')).toBeVisible()
  await page.getByRole('button', { name: '继续观看', exact: true }).click()
  await expect(page.locator('video')).toHaveJSProperty('currentTime', 8)
  await page.getByRole('button', { name: '下一集', exact: true }).click()
  await expect(page.getByRole('slider', { name: '播放进度' })).toBeEnabled()
  await page.getByRole('slider', { name: '播放进度' }).fill('6')
  await page.getByRole('link', { name: 'AniOps 首页' }).click()
  await expect(page.locator('.continue-card')).toHaveCount(1)
  await expect(page.locator('.continue-card')).toHaveAttribute('href', '/watch/1-1-2')
  await page.getByRole('link', { name: '全部历史' }).click()
  await page.getByRole('button', { name: '清空历史', exact: true }).click()
  await page.getByRole('button', { name: '确认清空', exact: true }).click()
  await page.getByRole('link', { name: 'AniOps 首页' }).click()
  await expect(page.getByRole('region', { name: '继续观看' })).toHaveCount(0)
})

test('desktop and mobile layouts, theme persistence and active mobile navigation', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.home-feature-art img')).toHaveJSProperty('naturalWidth', 320)
  await page.screenshot({ path: 'test-results/home-desktop.png', fullPage: true })
  for (const [width, columns] of [
    [1920, 6],
    [1440, 6],
    [1366, 6],
    [1200, 6],
    [1024, 3],
    [768, 3],
    [599, 2],
    [390, 2],
    [320, 2],
  ]) {
    await page.setViewportSize({ width: width!, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect(
      await page
        .locator('.home-card-grid')
        .first()
        .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length),
    ).toBe(columns)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: 'test-results/home-mobile.png', fullPage: true })
  await page.getByRole('button', { name: '导航菜单' }).click()
  const menu = page.getByRole('navigation', { name: '移动导航' })
  await expect(menu.getByRole('link', { name: '首页', exact: true })).toHaveAttribute('aria-current', 'page')
  await expect(menu.getByRole('link', { name: '番剧', exact: true })).not.toHaveAttribute('aria-current')
  await menu.getByRole('link', { name: '番剧', exact: true }).click()
  await expect(menu).toHaveCount(0)
  await page.getByRole('button', { name: '导航菜单' }).click()
  await expect(menu.getByRole('link', { name: '番剧', exact: true })).toHaveAttribute('aria-current', 'page')
  await menu.getByRole('link', { name: '首页', exact: true }).click()
  await page.getByRole('button', { name: '切换浅色主题' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.locator('.home-feature-main')).toBeVisible()
  await page.screenshot({ path: 'test-results/home-mobile-light.png', fullPage: false })
})

test('missing covers and corrupted local history leave homepage usable', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('aniops:playback:v1:history', '{broken json'))
  await page.route('**/images/posters/*.webp', (route) => route.abort())
  await page.goto('/')
  await expect(page.locator('.home-feature-art .poster-placeholder')).toBeVisible()
  await expect(page.locator('.home-feature-pick .poster-placeholder')).toHaveCount(2)
  await expect(page.getByRole('region', { name: '继续观看' })).toHaveCount(0)
  await page.locator('.home-feature-copy .primary-button').click()
  await expect(page.locator('.detail-copy h1')).toHaveText('紫罗兰永恒花园 剧场版')
})
