// Original silent canvas animation; no external footage, fonts or network calls.
// Run after `npx playwright install chromium`: node scripts/prepare-demo-video.mjs
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const require = createRequire(import.meta.url)
const output = fileURLToPath(new URL('../public/videos/', import.meta.url))
await mkdir(output, { recursive: true })
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  await page.setContent('<canvas width="960" height="540"></canvas>')
  await page.addScriptTag({ path: require.resolve('fix-webm-duration') })
  const result = await page.evaluate(async () => {
    const canvas = document.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const duration = 24000
    let seed = 1701
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    const stars = Array.from({ length: 170 }, () => ({
      x: random() * 960,
      y: random() * 440,
      r: random() * 1.4 + 0.3,
      speed: random() * 3 + 1,
    }))
    function draw(t) {
      const bg = ctx.createLinearGradient(0, 0, 960, 540)
      bg.addColorStop(0, '#060d26')
      bg.addColorStop(0.55, '#1b1635')
      bg.addColorStop(1, '#301528')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, 960, 540)
      const glow = ctx.createRadialGradient(670, 190, 5, 670, 190, 300)
      glow.addColorStop(0, '#f18ba31c')
      glow.addColorStop(1, '#00000000')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, 960, 540)
      for (const star of stars) {
        ctx.globalAlpha = 0.35 + (Math.sin(t * 0.7 + star.x) + 1) * 0.3
        ctx.fillStyle = '#e9dffa'
        ctx.beginPath()
        ctx.arc((star.x + t * star.speed) % 960, star.y, star.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      ctx.shadowBlur = 45
      ctx.shadowColor = '#f1b9b9'
      ctx.fillStyle = '#f4d4ca'
      ctx.beginPath()
      ctx.arc(705, 155, 43, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.fillStyle = '#241a32'
      ctx.beginPath()
      ctx.arc(687, 144, 42, 0, Math.PI * 2)
      ctx.fill()
      for (let layer = 0; layer < 3; layer++) {
        ctx.fillStyle = ['#23233e', '#161a30', '#0b1124'][layer]
        ctx.beginPath()
        ctx.moveTo(0, 540)
        for (let x = 0; x <= 960; x += 10)
          ctx.lineTo(
            x,
            390 + layer * 37 + Math.sin(x / 130 + layer + t * 0.02) * 35 + Math.sin(x / 55 + layer * 3) * 15,
          )
        ctx.lineTo(960, 540)
        ctx.fill()
      }
      ctx.fillStyle = '#ff81a7'
      ctx.fillRect(80, 175, 28, 3)
      ctx.font = '12px sans-serif'
      ctx.fillText('A N I O P S   /   O R I G I N A L', 80, 152)
      ctx.fillStyle = '#f5eff7'
      ctx.font = 'bold 58px sans-serif'
      ctx.fillText('Beyond the night.', 76, 250)
      ctx.fillStyle = '#b1afc4'
      ctx.font = '16px sans-serif'
      ctx.fillText('A little pause. A new story.', 80, 290)
      ctx.fillStyle = '#9b96b1'
      ctx.font = '11px monospace'
      ctx.fillText('LOCAL PLAYBACK DEMO   /   24 SEC   /   SILENT', 80, 475)
      ctx.fillStyle = '#ff81a7'
      ctx.fillRect(80, 495, (800 * t) / 24, 2)
    }
    draw(0)
    const poster = canvas.toDataURL('image/webp', 0.9).split(',')[1]
    const stream = canvas.captureStream(24)
    const recorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp8',
      videoBitsPerSecond: 800000,
    })
    const chunks = []
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data)
    }
    const stopped = new Promise((resolve) => {
      recorder.onstop = resolve
    })
    recorder.start()
    const start = performance.now()
    await new Promise((resolve) => {
      function frame(now) {
        const elapsed = now - start
        draw(Math.min(elapsed, duration) / 1000)
        if (elapsed < duration) requestAnimationFrame(frame)
        else resolve()
      }
      requestAnimationFrame(frame)
    })
    recorder.stop()
    await stopped
    stream.getTracks().forEach((track) => track.stop())
    // MediaRecorder omits duration; patch metadata so seeking/resume work immediately.
    const fixed = await window.ysFixWebmDuration(new Blob(chunks, { type: 'video/webm' }), duration, {
      logger: false,
    })
    const video = await new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result.split(',')[1])
      reader.readAsDataURL(fixed)
    })
    return { video, poster }
  })
  await writeFile(output + '/aniops-demo.webm', Buffer.from(result.video, 'base64'))
  await writeFile(output + '/aniops-demo.webp', Buffer.from(result.poster, 'base64'))
  console.log('Created 24-second original silent demo and poster in public/videos.')
} finally {
  await browser.close()
}
