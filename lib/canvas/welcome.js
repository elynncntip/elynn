//---------------------[ LIB: CANVAS / WELCOME ] -----------------------\\

import { createCanvas, loadImage, registerFont } from 'canvas'
import { fileURLToPath } from 'url'
import { dirname, join, resolve } from 'path'
import { existsSync } from 'fs'
import { rpgMedia } from '../../settings/settings-rpg.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const LOCAL_BACKGROUND = resolve(__dirname, '../../database/assets/welcome-background.jpg')

try {
  registerFont(join(__dirname, '../../src/ttf/Bold.ttf'), {
    family: 'ElynnUI',
    weight: 'bold'
  })
  registerFont(join(__dirname, '../../src/ttf/Regular.ttf'), {
    family: 'ElynnUI',
    weight: 'normal'
  })
} catch {}

const FONT = '"ElynnUI", Arial, sans-serif'

const THEMES = {
  welcome: {
    accent: '#67E8F9',
    accentSoft: 'rgba(103,232,249,0.18)',
    accentLine: 'rgba(103,232,249,0.54)',
    accentGlow: 'rgba(34,211,238,0.30)',
    secondary: '#A78BFA',
    title: 'WELCOME',
    eyebrow: 'MEMBER ACCESS // GRANTED',
    action: 'JOINED THE GROUP',
    status: 'ONLINE',
    statusLong: 'MEMBER BARU BERGABUNG'
  },
  leave: {
    accent: '#FB7185',
    accentSoft: 'rgba(251,113,133,0.16)',
    accentLine: 'rgba(251,113,133,0.50)',
    accentGlow: 'rgba(244,63,94,0.28)',
    secondary: '#F9A8D4',
    title: 'GOODBYE',
    eyebrow: 'MEMBER SESSION // CLOSED',
    action: 'LEFT THE GROUP',
    status: 'OFFLINE',
    statusLong: 'TELAH MENINGGALKAN GRUP'
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = clamp(r, 0, Math.min(w, h) / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function fillRoundRect(ctx, x, y, w, h, r, fill) {
  roundRect(ctx, x, y, w, h, r)
  ctx.fillStyle = fill
  ctx.fill()
}

function strokeRoundRect(ctx, x, y, w, h, r, stroke, lineWidth = 1) {
  roundRect(ctx, x, y, w, h, r)
  ctx.strokeStyle = stroke
  ctx.lineWidth = lineWidth
  ctx.stroke()
}

function normalizeUsername(jid) {
  const raw = String(jid || 'unknown')
  const local = raw.includes('@') ? raw.split('@')[0] : raw
  return local.split(':')[0] || 'unknown'
}

function truncateText(ctx, text, maxWidth) {
  const value = String(text ?? '')
  if (ctx.measureText(value).width <= maxWidth) return value
  const suffix = '…'
  let left = 0
  let right = value.length
  while (left < right) {
    const mid = Math.ceil((left + right) / 2)
    const candidate = value.slice(0, mid) + suffix
    if (ctx.measureText(candidate).width <= maxWidth) left = mid
    else right = mid - 1
  }
  return value.slice(0, left) + suffix
}

function setFittedFont(ctx, text, maxWidth, maxSize, minSize, weight = 'normal') {
  let size = maxSize
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${FONT}`
    if (ctx.measureText(String(text)).width <= maxWidth) return size
    size -= 1
  }
  ctx.font = `${weight} ${minSize}px ${FONT}`
  return minSize
}

function drawFittedText(ctx, text, x, y, maxWidth, options = {}) {
  const {
    maxSize = 28,
    minSize = 12,
    weight = 'normal',
    align = 'left',
    color = '#ffffff'
  } = options
  ctx.textAlign = align
  ctx.textBaseline = 'alphabetic'
  setFittedFont(ctx, text, maxWidth, maxSize, minSize, weight)
  ctx.fillStyle = color
  const fitted = truncateText(ctx, text, maxWidth)
  ctx.fillText(fitted, x, y)
  return fitted
}

function drawCover(ctx, image, x, y, w, h) {
  const srcRatio = image.width / image.height
  const dstRatio = w / h
  let sx = 0
  let sy = 0
  let sw = image.width
  let sh = image.height

  if (srcRatio > dstRatio) {
    sw = image.height * dstRatio
    sx = (image.width - sw) / 2
  } else {
    sh = image.width / dstRatio
    sy = (image.height - sh) / 2
  }

  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h)
}

async function loadBackground() {
  const sources = []
  if (existsSync(LOCAL_BACKGROUND)) sources.push(LOCAL_BACKGROUND)
  if (rpgMedia?.welcomeBackground) sources.push(rpgMedia.welcomeBackground)

  for (const source of sources) {
    try {
      return await loadImage(source)
    } catch {}
  }
  return null
}

async function drawBackground(ctx, W, H, theme) {
  ctx.fillStyle = '#03050A'
  ctx.fillRect(0, 0, W, H)

  const bg = await loadBackground()
  if (bg) {
    ctx.save()
    drawCover(ctx, bg, 0, 0, W, H)
    ctx.restore()
  }

  const darkOverlay = ctx.createLinearGradient(0, 0, W, H)
  darkOverlay.addColorStop(0, 'rgba(2,4,9,0.78)')
  darkOverlay.addColorStop(0.48, 'rgba(2,4,9,0.68)')
  darkOverlay.addColorStop(1, 'rgba(0,0,0,0.90)')
  ctx.fillStyle = darkOverlay
  ctx.fillRect(0, 0, W, H)

  const leftGlow = ctx.createRadialGradient(70, H * 0.65, 0, 70, H * 0.65, W * 0.46)
  leftGlow.addColorStop(0, theme.accentGlow)
  leftGlow.addColorStop(0.45, theme.accentSoft)
  leftGlow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = leftGlow
  ctx.fillRect(0, 0, W, H)

  const topGlow = ctx.createRadialGradient(W * 0.78, 0, 0, W * 0.78, 0, W * 0.38)
  topGlow.addColorStop(0, 'rgba(255,255,255,0.12)')
  topGlow.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = topGlow
  ctx.fillRect(0, 0, W, H)

  const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.15, W / 2, H / 2, W * 0.66)
  vignette.addColorStop(0, 'rgba(0,0,0,0)')
  vignette.addColorStop(1, 'rgba(0,0,0,0.66)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, W, H)
}

function drawTechGrid(ctx, W, H, theme) {
  ctx.save()
  ctx.globalAlpha = 0.22
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'
  ctx.lineWidth = 1

  const step = 34
  for (let x = 0; x <= W; x += step) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, H)
    ctx.stroke()
  }
  for (let y = 0; y <= H; y += step) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
    ctx.stroke()
  }

  ctx.globalAlpha = 0.65
  ctx.strokeStyle = theme.accentLine
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, H - 42)
  ctx.lineTo(115, H - 42)
  ctx.lineTo(142, H - 69)
  ctx.lineTo(286, H - 69)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(W - 270, 28)
  ctx.lineTo(W - 110, 28)
  ctx.lineTo(W - 84, 54)
  ctx.lineTo(W, 54)
  ctx.stroke()

  ctx.restore()
}

function drawFrame(ctx, x, y, w, h, theme) {
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.72)'
  ctx.shadowBlur = 28
  ctx.shadowOffsetY = 14
  fillRoundRect(ctx, x, y, w, h, 28, 'rgba(5,8,15,0.84)')
  ctx.restore()

  const panelGradient = ctx.createLinearGradient(x, y, x + w, y + h)
  panelGradient.addColorStop(0, 'rgba(255,255,255,0.080)')
  panelGradient.addColorStop(0.42, 'rgba(255,255,255,0.025)')
  panelGradient.addColorStop(1, 'rgba(255,255,255,0.012)')
  fillRoundRect(ctx, x, y, w, h, 28, panelGradient)

  strokeRoundRect(ctx, x, y, w, h, 28, 'rgba(255,255,255,0.16)', 1.4)
  strokeRoundRect(ctx, x + 7, y + 7, w - 14, h - 14, 22, theme.accentLine, 1)

  const accent = ctx.createLinearGradient(x, 0, x + w, 0)
  accent.addColorStop(0, 'rgba(255,255,255,0)')
  accent.addColorStop(0.28, theme.accent)
  accent.addColorStop(0.72, theme.secondary)
  accent.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = accent
  ctx.fillRect(x + 120, y, w - 240, 3)
}

function drawCornerMarks(ctx, x, y, w, h, theme) {
  ctx.save()
  ctx.strokeStyle = theme.accent
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  const len = 26
  const gap = 16

  const marks = [
    [x + gap, y + gap, 1, 1],
    [x + w - gap, y + gap, -1, 1],
    [x + gap, y + h - gap, 1, -1],
    [x + w - gap, y + h - gap, -1, -1]
  ]
  for (const [mx, my, sx, sy] of marks) {
    ctx.beginPath()
    ctx.moveTo(mx, my + sy * len)
    ctx.lineTo(mx, my)
    ctx.lineTo(mx + sx * len, my)
    ctx.stroke()
  }
  ctx.restore()
}

function drawFallbackLogo(ctx, cx, cy, radius, theme) {
  const g = ctx.createRadialGradient(cx - radius * 0.35, cy - radius * 0.42, radius * 0.08, cx, cy, radius)
  g.addColorStop(0, 'rgba(255,255,255,0.24)')
  g.addColorStop(0.34, theme.accentSoft)
  g.addColorStop(1, 'rgba(1,4,10,0.98)')
  ctx.fillStyle = g
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2)

  ctx.save()
  ctx.translate(cx, cy)
  ctx.strokeStyle = theme.accent
  ctx.lineWidth = Math.max(2, radius * 0.035)
  ctx.globalAlpha = 0.9
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    ctx.ellipse(0, 0, radius * (0.58 + i * 0.09), radius * (0.22 + i * 0.03), i * 0.72, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `bold ${Math.round(radius * 0.86)}px ${FONT}`
  ctx.fillStyle = '#ffffff'
  ctx.shadowColor = theme.accent
  ctx.shadowBlur = 22
  ctx.fillText('E', cx, cy + radius * 0.04)
  ctx.shadowBlur = 0

  ctx.beginPath()
  ctx.arc(cx + radius * 0.58, cy - radius * 0.53, radius * 0.065, 0, Math.PI * 2)
  ctx.fillStyle = theme.secondary
  ctx.fill()
}

async function drawAvatar(ctx, url, cx, cy, radius, theme) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.closePath()
  ctx.clip()

  let drawn = false
  if (url) {
    try {
      const img = await loadImage(url)
      drawCover(ctx, img, cx - radius, cy - radius, radius * 2, radius * 2)
      drawn = true
    } catch {}
  }

  if (!drawn) drawFallbackLogo(ctx, cx, cy, radius, theme)
  ctx.restore()

  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, radius + 9, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(255,255,255,0.26)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(cx, cy, radius + 16, -0.35, Math.PI * 1.38)
  ctx.strokeStyle = theme.accent
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(cx, cy, radius + 23, Math.PI * 0.8, Math.PI * 1.92)
  ctx.strokeStyle = theme.secondary
  ctx.globalAlpha = 0.8
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()
}

function drawSmallBadge(ctx, x, y, text, theme, width = 178) {
  fillRoundRect(ctx, x, y, width, 32, 16, 'rgba(3,8,16,0.86)')
  strokeRoundRect(ctx, x, y, width, 32, 16, theme.accentLine, 1)
  ctx.beginPath()
  ctx.arc(x + 17, y + 16, 4.5, 0, Math.PI * 2)
  ctx.fillStyle = theme.accent
  ctx.shadowColor = theme.accent
  ctx.shadowBlur = 10
  ctx.fill()
  ctx.shadowBlur = 0
  drawFittedText(ctx, text, x + 30, y + 21, width - 43, {
    maxSize: 12,
    minSize: 9,
    weight: 'bold',
    color: '#EAFBFF'
  })
}

function drawStatusChip(ctx, x, y, w, text, theme) {
  const gradient = ctx.createLinearGradient(x, y, x + w, y)
  gradient.addColorStop(0, theme.accentSoft)
  gradient.addColorStop(1, 'rgba(255,255,255,0.035)')
  fillRoundRect(ctx, x, y, w, 36, 18, gradient)
  strokeRoundRect(ctx, x, y, w, 36, 18, theme.accentLine, 1)

  ctx.beginPath()
  ctx.arc(x + 18, y + 18, 5, 0, Math.PI * 2)
  ctx.fillStyle = theme.accent
  ctx.shadowColor = theme.accent
  ctx.shadowBlur = 12
  ctx.fill()
  ctx.shadowBlur = 0

  drawFittedText(ctx, text, x + 32, y + 23, w - 44, {
    maxSize: 13,
    minSize: 8,
    weight: 'bold',
    color: '#F6FAFF'
  })
}

function drawInfoRow(ctx, x, y, w, label, value, theme) {
  const h = 58
  const gradient = ctx.createLinearGradient(x, y, x + w, y)
  gradient.addColorStop(0, 'rgba(255,255,255,0.070)')
  gradient.addColorStop(1, 'rgba(255,255,255,0.018)')
  fillRoundRect(ctx, x, y, w, h, 15, gradient)
  strokeRoundRect(ctx, x, y, w, h, 15, 'rgba(255,255,255,0.10)', 1)

  fillRoundRect(ctx, x + 10, y + 10, 94, h - 20, 11, theme.accentSoft)
  strokeRoundRect(ctx, x + 10, y + 10, 94, h - 20, 11, theme.accentLine, 1)
  drawFittedText(ctx, label, x + 57, y + 35, 76, {
    maxSize: 11,
    minSize: 8,
    weight: 'bold',
    align: 'center',
    color: theme.accent
  })

  drawFittedText(ctx, value, x + 120, y + 37, w - 138, {
    maxSize: 20,
    minSize: 11,
    weight: 'bold',
    color: '#F8FAFC'
  })
}

function drawStatCard(ctx, x, y, w, label, value, theme) {
  const h = 60
  fillRoundRect(ctx, x, y, w, h, 16, 'rgba(255,255,255,0.050)')
  strokeRoundRect(ctx, x, y, w, h, 16, 'rgba(255,255,255,0.105)', 1)

  ctx.fillStyle = theme.accent
  fillRoundRect(ctx, x, y + 13, 3, h - 26, 1.5, theme.accent)

  drawFittedText(ctx, label, x + 18, y + 22, w - 36, {
    maxSize: 10,
    minSize: 8,
    weight: 'bold',
    color: 'rgba(226,232,240,0.62)'
  })
  drawFittedText(ctx, value, x + 18, y + 47, w - 36, {
    maxSize: 20,
    minSize: 11,
    weight: 'bold',
    color: '#FFFFFF'
  })
}

function drawBrandFooter(ctx, x, y, w, theme) {
  ctx.textAlign = 'left'
  ctx.font = `bold 13px ${FONT}`
  ctx.fillStyle = 'rgba(255,255,255,0.82)'
  ctx.fillText('ELYNN AI', x, y)

  ctx.font = `normal 10px ${FONT}`
  ctx.fillStyle = 'rgba(255,255,255,0.34)'
  ctx.fillText('AUTOMATED GROUP EVENT SYSTEM', x + 78, y)

  ctx.textAlign = 'right'
  ctx.font = `bold 10px ${FONT}`
  ctx.fillStyle = theme.accent
  ctx.fillText('● LIVE EVENT', x + w, y)
}

async function buildSingleCanvas(kind, jid, namaGrup, totalMember, urlFoto) {
  const theme = THEMES[kind]
  const W = 1200
  const H = 500
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  const username = normalizeUsername(jid)
  const groupName = String(namaGrup || 'Untitled Group')
  const total = Math.max(0, Number(totalMember) || 0)

  await drawBackground(ctx, W, H, theme)
  drawTechGrid(ctx, W, H, theme)

  const frame = { x: 34, y: 34, w: W - 68, h: H - 68 }
  drawFrame(ctx, frame.x, frame.y, frame.w, frame.h, theme)
  drawCornerMarks(ctx, frame.x, frame.y, frame.w, frame.h, theme)

  const left = { x: 58, y: 58, w: 318, h: 384 }
  const right = { x: 398, y: 58, w: 744, h: 384 }

  fillRoundRect(ctx, left.x, left.y, left.w, left.h, 22, 'rgba(1,5,12,0.66)')
  strokeRoundRect(ctx, left.x, left.y, left.w, left.h, 22, 'rgba(255,255,255,0.10)', 1)

  const sideGlow = ctx.createRadialGradient(left.x + left.w / 2, left.y + 150, 0, left.x + left.w / 2, left.y + 150, 170)
  sideGlow.addColorStop(0, theme.accentSoft)
  sideGlow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = sideGlow
  fillRoundRect(ctx, left.x, left.y, left.w, left.h, 22, sideGlow)

  drawSmallBadge(ctx, left.x + 20, left.y + 18, theme.eyebrow, theme, left.w - 40)

  const avatarX = left.x + left.w / 2
  const avatarY = left.y + 166
  await drawAvatar(ctx, urlFoto, avatarX, avatarY, 86, theme)

  drawFittedText(ctx, `@${username}`, avatarX, left.y + 286, left.w - 44, {
    maxSize: 23,
    minSize: 12,
    weight: 'bold',
    align: 'center',
    color: '#FFFFFF'
  })

  drawStatusChip(
    ctx,
    left.x + 28,
    left.y + 306,
    left.w - 56,
    kind === 'welcome' ? `MEMBER KE-${total}` : theme.statusLong,
    theme
  )

  ctx.textAlign = 'center'
  ctx.font = `normal 10px ${FONT}`
  ctx.fillStyle = 'rgba(255,255,255,0.38)'
  ctx.fillText(`UID // ${username}`, avatarX, left.y + 368)

  fillRoundRect(ctx, right.x, right.y, right.w, right.h, 22, 'rgba(2,6,13,0.62)')
  strokeRoundRect(ctx, right.x, right.y, right.w, right.h, 22, 'rgba(255,255,255,0.10)', 1)

  drawSmallBadge(ctx, right.x + 24, right.y + 20, `SYSTEM EVENT // ${theme.status}`, theme, 224)

  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `bold 69px ${FONT}`
  const titleGradient = ctx.createLinearGradient(right.x + 24, 0, right.x + 520, 0)
  titleGradient.addColorStop(0, '#FFFFFF')
  titleGradient.addColorStop(0.56, '#E2E8F0')
  titleGradient.addColorStop(1, theme.accent)
  ctx.fillStyle = titleGradient
  ctx.shadowColor = theme.accentGlow
  ctx.shadowBlur = 20
  ctx.fillText(theme.title, right.x + 24, right.y + 111)
  ctx.shadowBlur = 0

  ctx.font = `bold 13px ${FONT}`
  ctx.fillStyle = theme.accent
  ctx.fillText(theme.action, right.x + 27, right.y + 137)

  const titleLine = ctx.createLinearGradient(right.x + 24, 0, right.x + right.w - 24, 0)
  titleLine.addColorStop(0, theme.accent)
  titleLine.addColorStop(0.7, 'rgba(255,255,255,0.18)')
  titleLine.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = titleLine
  ctx.fillRect(right.x + 24, right.y + 151, right.w - 48, 2)

  ctx.font = `normal 11px ${FONT}`
  ctx.fillStyle = 'rgba(226,232,240,0.54)'
  ctx.fillText('GROUP CHANNEL', right.x + 24, right.y + 180)
  drawFittedText(ctx, groupName, right.x + 24, right.y + 214, right.w - 48, {
    maxSize: 32,
    minSize: 17,
    weight: 'bold',
    color: '#FFFFFF'
  })

  drawInfoRow(ctx, right.x + 24, right.y + 232, right.w - 48, 'USER ID', `@${username}`, theme)

  const gap = 14
  const statW = (right.w - 48 - gap) / 2
  drawStatCard(
    ctx,
    right.x + 24,
    right.y + 306,
    statW,
    kind === 'welcome' ? 'MEMBER POSITION' : 'CURRENT STATUS',
    kind === 'welcome' ? `#${total}` : theme.status,
    theme
  )
  drawStatCard(
    ctx,
    right.x + 24 + statW + gap,
    right.y + 306,
    statW,
    kind === 'welcome' ? 'ACCESS STATUS' : 'MEMBER REMAINING',
    kind === 'welcome' ? 'GRANTED' : `${total} MEMBER`,
    theme
  )

  drawBrandFooter(ctx, right.x + 24, right.y + 375, right.w - 48, theme)

  return canvas.toBuffer('image/png')
}

function drawMemberCard(ctx, x, y, w, member, index, kind, theme) {
  const h = 62
  const gradient = ctx.createLinearGradient(x, y, x + w, y)
  gradient.addColorStop(0, 'rgba(255,255,255,0.065)')
  gradient.addColorStop(1, 'rgba(255,255,255,0.018)')
  fillRoundRect(ctx, x, y, w, h, 16, gradient)
  strokeRoundRect(ctx, x, y, w, h, 16, 'rgba(255,255,255,0.10)', 1)

  fillRoundRect(ctx, x + 10, y + 10, 42, 42, 12, theme.accentSoft)
  strokeRoundRect(ctx, x + 10, y + 10, 42, 42, 12, theme.accentLine, 1)
  drawFittedText(ctx, String(index + 1).padStart(2, '0'), x + 31, y + 37, 30, {
    maxSize: 13,
    minSize: 10,
    weight: 'bold',
    align: 'center',
    color: theme.accent
  })

  const username = normalizeUsername(member?.username)
  drawFittedText(ctx, `@${username}`, x + 68, y + 29, w - 170, {
    maxSize: 17,
    minSize: 10,
    weight: 'bold',
    color: '#FFFFFF'
  })

  ctx.font = `normal 10px ${FONT}`
  ctx.fillStyle = 'rgba(226,232,240,0.46)'
  ctx.textAlign = 'left'
  ctx.fillText(kind === 'welcome' ? 'MEMBER ACCESS GRANTED' : 'SESSION CLOSED', x + 68, y + 47)

  const rightText = kind === 'welcome'
    ? `#${Number(member?.memberKe) || index + 1}`
    : 'OFFLINE'
  drawFittedText(ctx, rightText, x + w - 18, y + 38, 86, {
    maxSize: 14,
    minSize: 9,
    weight: 'bold',
    align: 'right',
    color: theme.accent
  })
}

async function buildGroupCanvas(kind, members, namaGrup, totalMember) {
  const theme = THEMES[kind]
  const list = Array.isArray(members) ? members : []
  const maxRows = 10
  const shown = list.slice(0, maxRows)
  const remaining = Math.max(0, list.length - shown.length)
  const columns = 2
  const rows = Math.max(1, Math.ceil(shown.length / columns))
  const W = 1200
  const H = 268 + rows * 76 + (remaining > 0 ? 42 : 0) + 66
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  const groupName = String(namaGrup || 'Untitled Group')
  const total = Math.max(0, Number(totalMember) || 0)

  await drawBackground(ctx, W, H, theme)
  drawTechGrid(ctx, W, H, theme)

  const frame = { x: 34, y: 34, w: W - 68, h: H - 68 }
  drawFrame(ctx, frame.x, frame.y, frame.w, frame.h, theme)
  drawCornerMarks(ctx, frame.x, frame.y, frame.w, frame.h, theme)

  drawSmallBadge(ctx, 62, 60, `BATCH EVENT // ${theme.status}`, theme, 220)

  ctx.textAlign = 'left'
  ctx.font = `bold 58px ${FONT}`
  const titleGradient = ctx.createLinearGradient(62, 0, 600, 0)
  titleGradient.addColorStop(0, '#FFFFFF')
  titleGradient.addColorStop(0.65, '#E2E8F0')
  titleGradient.addColorStop(1, theme.accent)
  ctx.fillStyle = titleGradient
  ctx.shadowColor = theme.accentGlow
  ctx.shadowBlur = 18
  ctx.fillText(theme.title, 62, 142)
  ctx.shadowBlur = 0

  ctx.font = `bold 13px ${FONT}`
  ctx.fillStyle = theme.accent
  ctx.fillText(
    kind === 'welcome'
      ? `${list.length} NEW MEMBERS // ACCESS GRANTED`
      : `${list.length} MEMBERS // SESSION CLOSED`,
    65,
    170
  )

  ctx.font = `normal 10px ${FONT}`
  ctx.fillStyle = 'rgba(226,232,240,0.52)'
  ctx.fillText('GROUP CHANNEL', 630, 84)
  drawFittedText(ctx, groupName, 630, 118, 500, {
    maxSize: 30,
    minSize: 16,
    weight: 'bold',
    color: '#FFFFFF'
  })

  drawStatCard(ctx, 630, 138, 240, 'EVENT COUNT', `${list.length} MEMBER`, theme)
  drawStatCard(
    ctx,
    886,
    138,
    244,
    kind === 'welcome' ? 'TOTAL MEMBER' : 'MEMBER REMAINING',
    `${total} MEMBER`,
    theme
  )

  const line = ctx.createLinearGradient(62, 0, W - 62, 0)
  line.addColorStop(0, theme.accent)
  line.addColorStop(0.72, 'rgba(255,255,255,0.12)')
  line.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = line
  ctx.fillRect(62, 226, W - 124, 2)

  const colGap = 18
  const cardW = (W - 124 - colGap) / 2
  let currentY = 248
  shown.forEach((member, index) => {
    const col = index % columns
    const row = Math.floor(index / columns)
    drawMemberCard(
      ctx,
      62 + col * (cardW + colGap),
      currentY + row * 76,
      cardW,
      member,
      index,
      kind,
      theme
    )
  })

  currentY += rows * 76
  if (remaining > 0) {
    drawStatusChip(ctx, 62, currentY, W - 124, `+${remaining} MEMBER LAINNYA TIDAK DITAMPILKAN`, theme)
    currentY += 42
  }

  drawBrandFooter(ctx, 62, H - 62, W - 124, theme)
  return canvas.toBuffer('image/png')
}

export async function buatCanvasWelcomeElegan(jid, namaGrup, totalMember, urlFoto) {
  return buildSingleCanvas('welcome', jid, namaGrup, totalMember, urlFoto)
}

export async function buatCanvasWelcomeGroupElegan(members, namaGrup, totalMember) {
  return buildGroupCanvas('welcome', members, namaGrup, totalMember)
}

export async function buatCanvasLeaveElegan(jid, namaGrup, totalMember, urlFoto) {
  return buildSingleCanvas('leave', jid, namaGrup, totalMember, urlFoto)
}

export async function buatCanvasLeaveGroupElegan(members, namaGrup, totalMember) {
  return buildGroupCanvas('leave', members, namaGrup, totalMember)
}
