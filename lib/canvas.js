//---------------------[ LIB: CANVAS ] -----------------------\\

import { createCanvas, loadImage } from 'canvas'
import config from '../settings/settings.js'

export const CANVAS_CONFIG = {
  width: 1000,
  height: 560,
  borderRadius: 18,
  font: {
    title: 'bold 50px sans-serif',
    subtitle: '26px sans-serif',
    label: '22px sans-serif',
    value: 'bold 24px sans-serif',
    watermark: '20px sans-serif',
    emoji: '92px sans-serif',
  },
  colors: {
    text: '#f5f5f7',
    textMuted: '#9a9aae',
    textDim: '#6f6f86',
    divider: 'rgba(255,255,255,0.12)',
    rowBg: 'rgba(255,255,255,0.05)',
  },
  badge: {
    x: 150,
    y: 150,
    radius: 95,
  },
  layout: {
    paddingX: 80,
    titleY: 330,
    subtitleY: 370,
    dividerY: 395,
    firstRowY: 430,
    rowHeight: 56,
    maxRows: 4,
    watermarkY: 530,
  },
  glow: {
    circles: 5,
    startX: -60,
    startY: 70,
    stepX: 14,
    stepY: -14,
    startRadius: 160,
    stepRadius: -22,
    secondX: 60,
    secondY: -60,
    secondRadius: 180,
  },
  stripe: {
    opacity: 0.06,
    y1Start: 0.65,
    y1End: 0.75,
    y2Start: 0.4,
    y2End: 0.5,
  },
}

export const THEMES = {
  victory: {
    c1: '#1c2b1c',
    c2: '#16321f',
    accent: '#4ade80',
    accent2: '#86efac',
    glow: 'rgba(74,222,128,0.18)',
  },
  defeat: {
    c1: '#2b1414',
    c2: '#3a1414',
    accent: '#f87171',
    accent2: '#fca5a5',
    glow: 'rgba(248,113,113,0.18)',
  },
  work: {
    c1: '#13202e',
    c2: '#16314a',
    accent: '#60a5fa',
    accent2: '#93c5fd',
    glow: 'rgba(96,165,250,0.18)',
  },
  daily: {
    c1: '#2b240f',
    c2: '#3a2f10',
    accent: '#facc15',
    accent2: '#fde68a',
    glow: 'rgba(250,204,21,0.18)',
  },
  item: {
    c1: '#1f1a2e',
    c2: '#2a2240',
    accent: '#a78bfa',
    accent2: '#c4b5fd',
    glow: 'rgba(167,139,250,0.18)',
  },
  dungeon: {
    c1: '#1c1c24',
    c2: '#2a2a38',
    accent: '#7c8cff',
    accent2: '#a78bfa',
    glow: 'rgba(124,140,255,0.18)',
  },
}

function drawBackground(ctx, W, H, t) {
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, t.c1)
  bg.addColorStop(1, t.c2)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
}

function drawGlowCircles(ctx, W, H, t, cfg) {
  const g = cfg.glow
  ctx.fillStyle = t.glow
  for (let i = 0; i < g.circles; i++) {
    ctx.beginPath()
    ctx.arc(W + g.startX + i * g.stepX, g.startY + i * g.stepY, g.startRadius + i * g.stepRadius, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.beginPath()
  ctx.arc(g.secondX, H + g.secondY, g.secondRadius, 0, Math.PI * 2)
  ctx.fill()
}

function drawStripe(ctx, W, H, t, cfg) {
  const s = cfg.stripe
  ctx.save()
  ctx.globalAlpha = s.opacity
  ctx.fillStyle = t.accent
  ctx.beginPath()
  ctx.moveTo(0, H * s.y1Start)
  ctx.lineTo(W, H * s.y2Start)
  ctx.lineTo(W, H * s.y2End)
  ctx.lineTo(0, H * s.y1End)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawBadge(ctx, emoji, t, cfg) {
  const b = cfg.badge
  ctx.save()
  ctx.beginPath()
  ctx.arc(b.x, b.y, b.radius + 14, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.06)'
  ctx.fill()

  ctx.beginPath()
  ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2)
  const grad = ctx.createLinearGradient(b.x - b.radius, b.y - b.radius, b.x + b.radius, b.y + b.radius)
  grad.addColorStop(0, t.accent)
  grad.addColorStop(1, t.accent2)
  ctx.fillStyle = grad
  ctx.globalAlpha = 0.22
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.restore()

  ctx.font = cfg.font.emoji
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(emoji, b.x, b.y + 6)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
}

function drawTitleBlock(ctx, title, subtitle, t, cfg) {
  const l = cfg.layout
  ctx.fillStyle = cfg.colors.text
  ctx.font = cfg.font.title
  ctx.fillText(title, l.paddingX, l.titleY)

  ctx.fillStyle = t.accent2
  ctx.font = cfg.font.subtitle
  ctx.fillText(subtitle, l.paddingX, l.subtitleY)

  ctx.strokeStyle = cfg.colors.divider
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(l.paddingX, l.dividerY)
  ctx.lineTo(cfg.width - l.paddingX, l.dividerY)
  ctx.stroke()
}

function drawRows(ctx, lines, t, cfg) {
  const l = cfg.layout
  const W = cfg.width
  let rowY = l.firstRowY

  for (const line of lines.slice(0, l.maxRows)) {
    ctx.fillStyle = cfg.colors.rowBg
    ctx.beginPath()
    ctx.roundRect(l.paddingX, rowY - 28, W - l.paddingX * 2, 44, 12)
    ctx.fill()

    ctx.fillStyle = cfg.colors.textMuted
    ctx.font = cfg.font.label
    ctx.fillText(line.label, l.paddingX + 20, rowY)

    ctx.fillStyle = t.accent2
    ctx.font = cfg.font.value
    ctx.textAlign = 'right'
    ctx.fillText(String(line.value), W - l.paddingX, rowY)
    ctx.textAlign = 'left'

    rowY += l.rowHeight
  }
}

function drawWatermark(ctx, cfg) {
  const l = cfg.layout
  ctx.fillStyle = cfg.colors.textDim
  ctx.font = cfg.font.watermark
  ctx.fillText(config.botName, l.paddingX, l.watermarkY)
}

export async function renderRpgCard({ theme = 'item', emoji = '⚔️', title = '', subtitle = '', lines = [] }) {
  const cfg = CANVAS_CONFIG
  const t = THEMES[theme] || THEMES.item
  const W = cfg.width
  const H = cfg.height
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')

  drawBackground(ctx, W, H, t)
  drawGlowCircles(ctx, W, H, t, cfg)
  drawStripe(ctx, W, H, t, cfg)
  drawBadge(ctx, emoji, t, cfg)
  drawTitleBlock(ctx, title, subtitle, t, cfg)
  drawRows(ctx, lines, t, cfg)
  drawWatermark(ctx, cfg)

  return canvas.toBuffer('image/png')
}

export async function renderProfileCard(user, pushname, avatarUrl) {
  const { createCanvas: mkCanvas, loadImage: li } = await import('canvas')
  const W = 1000, H = 560
  const canvas = mkCanvas(W, H)
  const ctx = canvas.getContext('2d')

  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#1c1c24')
  bg.addColorStop(1, '#2a2a38')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  ctx.fillStyle = 'rgba(255,255,255,0.04)'
  for (let i = 0; i < 6; i++) {
    ctx.beginPath()
    ctx.arc(W - 80 + i * 10, 80 - i * 10, 140 - i * 18, 0, Math.PI * 2)
    ctx.fill()
  }

  const avatarX = 80, avatarY = 80, avatarSize = 200
  ctx.save()
  ctx.beginPath()
  ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2 + 6, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.15)'
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.beginPath()
  ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2)
  ctx.closePath()
  ctx.clip()
  try {
    const avatar = await li(avatarUrl)
    ctx.drawImage(avatar, avatarX, avatarY, avatarSize, avatarSize)
  } catch {
    ctx.fillStyle = '#3a3a4a'
    ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize)
  }
  ctx.restore()

  ctx.fillStyle = '#f5f5f7'
  ctx.font = 'bold 46px sans-serif'
  ctx.fillText(pushname, 320, 140)

  ctx.fillStyle = '#9a9aae'
  ctx.font = '28px sans-serif'
  ctx.fillText(`Level ${user.level} · ${user.wins}W ${user.losses}L`, 320, 185)

  const barX = 320, barY = 220, barW = 600, barH = 18
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  ctx.beginPath()
  ctx.roundRect(barX, barY, barW, barH, 9)
  ctx.fill()
  const pct = Math.min(1, user.exp / user.expNeeded)
  const expGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0)
  expGrad.addColorStop(0, '#7c8cff')
  expGrad.addColorStop(1, '#a78bfa')
  ctx.fillStyle = expGrad
  ctx.beginPath()
  ctx.roundRect(barX, barY, barW * pct, barH, 9)
  ctx.fill()

  ctx.fillStyle = '#cfcfe0'
  ctx.font = '22px sans-serif'
  ctx.fillText(`${user.exp} / ${user.expNeeded} EXP`, barX, barY + 50)

  const stats = [
    ['Gold', `Rp ${user.gold.toLocaleString('id-ID')}`],
    ['HP', `${user.hp}/${user.maxHp}`],
    ['ATK', `${user.atk}`],
    ['DEF', `${user.def}`],
  ]
  const statY = 360, statGap = 220
  stats.forEach(([label, value], i) => {
    const x = 80 + i * statGap
    ctx.fillStyle = 'rgba(255,255,255,0.05)'
    ctx.beginPath()
    ctx.roundRect(x, statY, 190, 120, 18)
    ctx.fill()

    ctx.fillStyle = '#8e8ea8'
    ctx.font = '22px sans-serif'
    ctx.fillText(label, x + 24, statY + 42)

    ctx.fillStyle = '#f5f5f7'
    ctx.font = 'bold 32px sans-serif'
    ctx.fillText(value, x + 24, statY + 84)
  })

  ctx.fillStyle = '#6f6f86'
  ctx.font = '20px sans-serif'
  ctx.fillText(config.botName, 80, H - 40)

  return canvas.toBuffer('image/png')
}
