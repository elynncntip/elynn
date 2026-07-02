//---------------------[ LIB: CANVAS / GAME ] -----------------------\\

import { createCanvas, registerFont } from 'canvas'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

try {
  registerFont(join(__dirname, '../../src/ttf/Bold.ttf'), { family: 'MainFont', weight: 'bold' })
  registerFont(join(__dirname, '../../src/ttf/Regular.ttf'), { family: 'MainFont', weight: 'normal' })
  registerFont(join(__dirname, '../../src/ttf/Emoji.ttf'), { family: 'EmojiFont' })
} catch {}

export async function buildGameCanvas(opts) {
  const { theme = 'victory', emoji = '🎉', title, subtitle, lines } = opts
  const W = 1080, H = 540
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')

  const themes = {
    victory: { c1: '#0f172a', c2: '#064e3b', accent: '#34d399', accent2: '#6ee7b7', glow: 'rgba(52, 211, 153, 0.25)', panel: 'rgba(15, 23, 42, 0.6)' },
    defeat:  { c1: '#0f172a', c2: '#450a0a', accent: '#f87171', accent2: '#fca5a5', glow: 'rgba(248, 113, 113, 0.25)', panel: 'rgba(15, 23, 42, 0.6)' },
    game:    { c1: '#0f172a', c2: '#1e3a8a', accent: '#60a5fa', accent2: '#93c5fd', glow: 'rgba(96, 165, 250, 0.25)', panel: 'rgba(15, 23, 42, 0.6)' },
    gold:    { c1: '#0f172a', c2: '#422006', accent: '#fbbf24', accent2: '#fcd34d', glow: 'rgba(251, 191, 36, 0.25)', panel: 'rgba(15, 23, 42, 0.6)' },
  }
  const t = themes[theme] || themes.game

  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, t.c1)
  bg.addColorStop(1, t.c2)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  ctx.fillStyle = t.glow
  ctx.filter = 'blur(60px)'
  ctx.beginPath()
  ctx.arc(150, 150, 200, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(W - 150, H - 150, 250, 0, Math.PI * 2)
  ctx.fill()
  ctx.filter = 'none'

  ctx.fillStyle = t.panel
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
  ctx.shadowBlur = 30
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 15
  ctx.beginPath()
  ctx.roundRect(50, 50, W - 100, H - 100, 24)
  ctx.fill()

  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.font = '90px "EmojiFont", "MainFont", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(emoji, 180, 280)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 54px "MainFont", sans-serif'
  ctx.fillText(title, 320, 160)

  ctx.fillStyle = t.accent2
  ctx.font = '32px "MainFont", sans-serif'
  ctx.fillText(subtitle, 320, 215)

  const gradDivider = ctx.createLinearGradient(320, 0, W - 100, 0)
  gradDivider.addColorStop(0, t.accent)
  gradDivider.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.strokeStyle = gradDivider
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(320, 245)
  ctx.lineTo(W - 100, 245)
  ctx.stroke()

  let rowY = 300
  for (const line of (lines || []).slice(0, 3)) {
    const rowGrad = ctx.createLinearGradient(320, 0, W - 100, 0)
    rowGrad.addColorStop(0, 'rgba(255, 255, 255, 0.08)')
    rowGrad.addColorStop(1, 'rgba(255, 255, 255, 0.02)')

    ctx.fillStyle = rowGrad
    ctx.beginPath()
    ctx.roundRect(320, rowY - 35, W - 420, 54, 12)
    ctx.fill()

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)'
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.fillStyle = '#e2e8f0'
    ctx.font = '26px "MainFont", sans-serif'
    ctx.fillText(line.label, 350, rowY)

    ctx.fillStyle = t.accent
    ctx.font = 'bold 28px "MainFont", sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(String(line.value), W - 130, rowY)
    ctx.textAlign = 'left'

    rowY += 70
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'
  ctx.font = 'bold 20px "MainFont", sans-serif'
  ctx.fillText('ELYNN BOT', 80, H - 75)

  ctx.fillStyle = t.accent
  ctx.textAlign = 'right'
  ctx.fillText('● SYSTEM EVENT', W - 80, H - 75)

  return canvas.toBuffer('image/png')
}

export async function buildFamily100Canvas(soal, answered, total) {
  const W = 1080, H = 640
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')

  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#09090b')
  bg.addColorStop(1, '#172554')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  ctx.fillStyle = 'rgba(59, 130, 246, 0.15)'
  ctx.filter = 'blur(80px)'
  ctx.beginPath()
  ctx.arc(W, 0, 400, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(0, H, 300, 0, Math.PI * 2)
  ctx.fill()
  ctx.filter = 'none'

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 48px "EmojiFont", "MainFont", sans-serif'
  ctx.fillText('👨‍👩‍👧 FAMILY 100', 80, 100)

  ctx.fillStyle = '#93c5fd'
  ctx.font = '32px "MainFont", sans-serif'
  ctx.fillText(`Soal: ${soal}`, 80, 160)

  ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(80, 190)
  ctx.lineTo(W - 80, 190)
  ctx.stroke()

  const cols = 2
  const colW = (W - 190) / cols
  const startX = 80
  const startY = 240
  const gapX = 30
  const gapY = 70

  answered.forEach((ans, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const x = startX + col * (colW + gapX)
    const y = startY + row * gapY

    ctx.shadowColor = 'rgba(34, 197, 94, 0.4)'
    ctx.shadowBlur = 15
    ctx.shadowOffsetY = 5

    const grad = ctx.createLinearGradient(x, y, x + colW, y + 55)
    grad.addColorStop(0, 'rgba(34, 197, 94, 0.25)')
    grad.addColorStop(1, 'rgba(21, 128, 61, 0.1)')

    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.roundRect(x, y, colW, 55, 15)
    ctx.fill()

    ctx.shadowColor = 'transparent'
    ctx.shadowBlur = 0
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.5)'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = '#4ade80'
    ctx.font = 'bold 24px "MainFont", sans-serif'
    ctx.fillText(`✓ ${ans.toUpperCase()}`, x + 25, y + 36)
  })

  const remain = total - answered.length
  if (remain > 0) {
    const startI = answered.length
    const maxShow = Math.min(remain, 10)
    for (let i = 0; i < maxShow; i++) {
      const idx = startI + i
      const col = idx % cols
      const row = Math.floor(idx / cols)
      if (row > 4) break

      const x = startX + col * (colW + gapX)
      const y = startY + row * gapY

      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)'
      ctx.beginPath()
      ctx.roundRect(x, y, colW, 55, 15)
      ctx.fill()

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
      ctx.lineWidth = 1
      ctx.stroke()

      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
      ctx.font = 'bold 24px "MainFont", sans-serif'
      ctx.fillText(`? ? ? ? ?`, x + 25, y + 36)
    }
  }

  ctx.fillStyle = '#facc15'
  ctx.font = 'bold 28px "MainFont", sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText(`${answered.length}/${total} Terjawab`, W - 80, H - 45)

  ctx.textAlign = 'left'
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'
  ctx.font = 'bold 22px "MainFont", sans-serif'
  ctx.fillText('ELYNN BOT', 80, H - 45)

  return canvas.toBuffer('image/png')
}

export async function buildCCSDCanvas(pertanyaan, options, answered, correct) {
  const W = 1080, H = 680
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')

  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#2e1065')
  bg.addColorStop(1, '#0f172a')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  ctx.fillStyle = 'rgba(139, 92, 246, 0.2)'
  ctx.filter = 'blur(100px)'
  ctx.beginPath()
  ctx.arc(W / 2, H / 2, 350, 0, Math.PI * 2)
  ctx.fill()
  ctx.filter = 'none'

  ctx.fillStyle = 'rgba(15, 23, 42, 0.6)'
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 20
  ctx.beginPath()
  ctx.roundRect(50, 50, W - 100, H - 100, 30)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#c4b5fd'
  ctx.font = 'bold 40px "EmojiFont", "MainFont", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('📚 KUIS PELAJARAN', W / 2, 120)

  ctx.textAlign = 'left'
  const lines = wrapText(ctx, pertanyaan, W - 200, 30)
  ctx.fillStyle = '#ffffff'

  let y = 180
  for (const line of lines.slice(0, 4)) {
    ctx.fillText(line, 100, y)
    y += 45
  }

  ctx.strokeStyle = 'rgba(139, 92, 246, 0.3)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(100, y + 10)
  ctx.lineTo(W - 100, y + 10)
  ctx.stroke()
  y += 60

  for (const [key, val] of Object.entries(options)) {
    const isAnswered = answered === key
    const isRight = correct === key

    let bgColor = 'rgba(255, 255, 255, 0.04)'
    let textColor = '#e2e8f0'
    let strokeColor = 'rgba(255, 255, 255, 0.1)'
    let shadowColor = 'transparent'

    if (isAnswered && isRight) {
      bgColor = 'rgba(34, 197, 94, 0.15)'
      textColor = '#4ade80'
      strokeColor = '#4ade80'
      shadowColor = 'rgba(34, 197, 94, 0.3)'
    } else if (isAnswered && !isRight) {
      bgColor = 'rgba(239, 68, 68, 0.15)'
      textColor = '#f87171'
      strokeColor = '#f87171'
      shadowColor = 'rgba(239, 68, 68, 0.3)'
    } else if (!answered && isRight) {
      bgColor = 'rgba(34, 197, 94, 0.08)'
      textColor = '#4ade80'
      strokeColor = 'rgba(34, 197, 94, 0.5)'
    }

    ctx.shadowColor = shadowColor
    ctx.shadowBlur = 15
    ctx.fillStyle = bgColor
    ctx.beginPath()
    ctx.roundRect(100, y - 35, W - 200, 60, 16)
    ctx.fill()

    ctx.shadowColor = 'transparent'
    ctx.strokeStyle = strokeColor
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = strokeColor === 'rgba(255, 255, 255, 0.1)' ? '#a78bfa' : strokeColor
    ctx.font = 'bold 28px "MainFont", sans-serif'
    ctx.fillText(key.toUpperCase() + '.', 130, y + 5)

    ctx.fillStyle = textColor
    ctx.font = '26px "MainFont", sans-serif'
    ctx.fillText(val, 180, y + 4)

    y += 85
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
  ctx.font = 'bold 22px "MainFont", sans-serif'
  ctx.fillText('ELYNN BOT', 100, H - 75)

  ctx.fillStyle = '#a78bfa'
  ctx.textAlign = 'right'
  ctx.fillText('● KUIS INTELEKTUAL', W - 100, H - 75)

  return canvas.toBuffer('image/png')
}

function wrapText(ctx, text, maxW, fontSize) {
  ctx.font = `bold ${fontSize}px "MainFont", sans-serif`
  const words = text.split(' ')
  const lines = []
  let current = ''
  for (const w of words) {
    const test = current ? current + ' ' + w : w
    if (ctx.measureText(test).width > maxW && current) {
      lines.push(current)
      current = w
    } else {
      current = test
    }
  }
  if (current) lines.push(current)
  return lines
}


export default { buildGameCanvas, buildFamily100Canvas, buildCCSDCanvas }
