//---------------------[ LIB: CANVAS / LEVELUP ] -----------------------\\

import { createCanvas } from 'canvas'
import ffmpeg from 'fluent-ffmpeg'
import { mkdtemp, rm, writeFile, readFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'

const WIDTH = 960
const HEIGHT = 540
const FRAME_COUNT = 28
const FPS = 14

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, Number(value) || 0))
}

function easeOutBack(t) {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

function fitText(ctx, text, maxWidth, startSize, weight = 700) {
  let size = startSize
  do {
    ctx.font = `${weight} ${size}px Sans`
    if (ctx.measureText(text).width <= maxWidth) return size
    size -= 2
  } while (size >= 18)
  return 18
}

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}

function drawFrame(data, frameIndex) {
  const canvas = createCanvas(WIDTH, HEIGHT)
  const ctx = canvas.getContext('2d')
  const t = frameIndex / Math.max(1, FRAME_COUNT - 1)
  const reveal = clamp(t * 1.7)
  const pulse = (Math.sin(t * Math.PI * 4) + 1) / 2

  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT)
  bg.addColorStop(0, '#080a1f')
  bg.addColorStop(0.52, '#251050')
  bg.addColorStop(1, '#070817')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  for (let i = 0; i < 42; i++) {
    const seed = (i * 97) % 997
    const x = ((seed * 17 + frameIndex * (i % 3 + 1) * 2) % (WIDTH + 100)) - 50
    const y = ((seed * 31 + i * 19) % HEIGHT)
    const size = 1 + (i % 4)
    ctx.globalAlpha = 0.18 + ((i % 5) * 0.06)
    ctx.fillStyle = i % 2 ? '#a78bfa' : '#f5d0fe'
    ctx.beginPath()
    ctx.arc(x, y, size, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  const glow = ctx.createRadialGradient(WIDTH * 0.69, HEIGHT * 0.43, 10, WIDTH * 0.69, HEIGHT * 0.43, 265)
  glow.addColorStop(0, `rgba(196, 132, 252, ${0.34 + pulse * 0.18})`)
  glow.addColorStop(0.45, 'rgba(126, 34, 206, 0.12)')
  glow.addColorStop(1, 'rgba(30, 27, 75, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  ctx.save()
  ctx.shadowColor = '#c084fc'
  ctx.shadowBlur = 24 + pulse * 18
  roundedRect(ctx, 52, 42, WIDTH - 104, HEIGHT - 84, 34)
  ctx.fillStyle = 'rgba(10, 12, 34, 0.82)'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = `rgba(216, 180, 254, ${0.58 + pulse * 0.22})`
  ctx.stroke()
  ctx.restore()

  ctx.fillStyle = '#ddd6fe'
  ctx.font = '700 22px Sans'
  ctx.fillText('✦  𝗘𝗟𝗬𝗡𝗡 𝗥𝗣𝗚  •  𝗟𝗘𝗩𝗘𝗟 𝗨𝗣', 88, 91)

  const displayName = String(data.name || 'Player')
  const nameSize = fitText(ctx, displayName, 440, 44, 800)
  ctx.font = `800 ${nameSize}px Sans`
  ctx.fillStyle = '#ffffff'
  ctx.fillText(displayName, 88, 155)
  ctx.font = '500 20px Sans'
  ctx.fillStyle = '#c4b5fd'
  ctx.fillText('ᴘʀᴏɢʀᴇꜱꜱ ʙᴀʀᴜ ᴛᴇʟᴀʜ ᴛᴇʀʙᴜᴋᴀ', 90, 190)

  const levelT = clamp((t - 0.08) * 1.7)
  const levelScale = Math.max(0, easeOutBack(levelT))
  ctx.save()
  ctx.translate(675, 182)
  ctx.scale(levelScale, levelScale)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#ede9fe'
  ctx.font = '600 24px Sans'
  ctx.fillText(`Lv.${data.previousLevel || 1}  ➜`, -62, -23)
  ctx.shadowColor = '#e879f9'
  ctx.shadowBlur = 30
  ctx.fillStyle = '#f5d0fe'
  ctx.font = '900 92px Sans'
  ctx.fillText(String(data.newLevel || 1), 70, 50)
  ctx.shadowBlur = 0
  ctx.restore()
  ctx.textAlign = 'left'

  const stats = [
    ['❤  ᴍᴀx ʜᴘ', data.previousStats?.maxHp, data.stats?.maxHp],
    ['⚔  ᴀᴛᴋ', data.previousStats?.atk, data.stats?.atk],
    ['🛡  ᴅᴇꜰ', data.previousStats?.def, data.stats?.def]
  ]
  stats.forEach(([label, before, after], index) => {
    const x = 88 + index * 180
    const y = 247
    roundedRect(ctx, x, y, 160, 87, 18)
    ctx.fillStyle = 'rgba(49, 46, 129, 0.36)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)'
    ctx.stroke()
    ctx.fillStyle = '#c4b5fd'
    ctx.font = '600 17px Sans'
    ctx.fillText(String(label), x + 15, y + 27)
    ctx.fillStyle = '#ffffff'
    ctx.font = '800 25px Sans'
    ctx.fillText(`${before ?? 0}  ›  ${after ?? 0}`, x + 15, y + 61)
  })

  const rewardX = 640
  const rewardY = 247
  roundedRect(ctx, rewardX, rewardY, 230, 87, 18)
  ctx.fillStyle = 'rgba(88, 28, 135, 0.38)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(232, 121, 249, 0.42)'
  ctx.stroke()
  ctx.fillStyle = '#f0abfc'
  ctx.font = '600 17px Sans'
  ctx.fillText('✦  ʟᴇᴠᴇʟ ʀᴇᴡᴀʀᴅ', rewardX + 17, rewardY + 27)
  ctx.fillStyle = '#ffffff'
  ctx.font = '700 18px Sans'
  ctx.fillText(`+${data.statPointsGained || 0} ꜱᴛᴀᴛ  •  +${data.skillPointsGained || 0} ꜱᴋɪʟʟ`, rewardX + 17, rewardY + 60)

  const barX = 88
  const barY = 377
  const barW = 782
  const targetProgress = data.expNeeded > 0 ? clamp(data.exp / data.expNeeded) : 1
  const animatedProgress = targetProgress * reveal
  ctx.fillStyle = '#c4b5fd'
  ctx.font = '600 17px Sans'
  ctx.fillText('ᴇxᴘ ᴍᴇɴᴜᴊᴜ ʟᴇᴠᴇʟ ʙᴇʀɪᴋᴜᴛɴʏᴀ', barX, barY - 15)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#ede9fe'
  ctx.fillText(`${Math.floor(data.exp || 0)} / ${Math.floor(data.expNeeded || 0)}`, barX + barW, barY - 15)
  ctx.textAlign = 'left'

  roundedRect(ctx, barX, barY, barW, 24, 12)
  ctx.fillStyle = 'rgba(30, 27, 75, 0.95)'
  ctx.fill()
  if (animatedProgress > 0.003) {
    const progressGradient = ctx.createLinearGradient(barX, 0, barX + barW, 0)
    progressGradient.addColorStop(0, '#7c3aed')
    progressGradient.addColorStop(0.52, '#c026d3')
    progressGradient.addColorStop(1, '#f0abfc')
    roundedRect(ctx, barX + 3, barY + 3, Math.max(18, (barW - 6) * animatedProgress), 18, 9)
    ctx.fillStyle = progressGradient
    ctx.shadowColor = '#e879f9'
    ctx.shadowBlur = 14
    ctx.fill()
    ctx.shadowBlur = 0
  }

  const unlockText = data.unlockText || 'ꜱᴛᴀᴛ ᴅᴀɴ ᴘᴏɪɴ ᴋᴀʀᴀᴋᴛᴇʀ ʙᴇʀᴛᴀᴍʙᴀʜ'
  ctx.fillStyle = '#ddd6fe'
  ctx.font = '600 18px Sans'
  ctx.fillText(`✧ ${unlockText}`, 90, 445)
  ctx.fillStyle = '#8b8bb0'
  ctx.font = '500 15px Sans'
  ctx.fillText('ᴜꜱᴇ .ɢᴇᴛᴘʀᴏꜰɪʟᴇ ᴜɴᴛᴜᴋ ᴍᴇʟɪʜᴀᴛ ᴘʀᴏɢʀᴇꜱꜱ ʟᴇɴɢᴋᴀᴘ', 90, 479)

  return canvas.toBuffer('image/png')
}

async function encodeMp4(frameDir, outputPath) {
  await new Promise((resolve, reject) => {
    ffmpeg(join(frameDir, 'frame-%03d.png'))
      .inputOptions(['-start_number 1'])
      .inputFPS(FPS)
      .outputOptions([
        '-c:v libx264',
        '-pix_fmt yuv420p',
        '-movflags +faststart',
        '-an',
        `-r ${FPS}`
      ])
      .duration(FRAME_COUNT / FPS)
      .on('end', resolve)
      .on('error', reject)
      .save(outputPath)
  })
}

export async function renderLevelUpMedia(data = {}) {
  const frameDir = await mkdtemp(join(tmpdir(), 'elynn-levelup-'))
  const outputPath = join(frameDir, 'levelup.mp4')
  try {
    for (let index = 0; index < FRAME_COUNT; index++) {
      const frame = drawFrame(data, index)
      await writeFile(join(frameDir, `frame-${String(index + 1).padStart(3, '0')}.png`), frame)
    }
    await encodeMp4(frameDir, outputPath)
    return { kind: 'video', mimetype: 'video/mp4', buffer: await readFile(outputPath) }
  } catch (error) {
    console.warn('[LEVEL UP CANVAS] FFmpeg gagal, memakai PNG statis:', error?.message || error)
    return { kind: 'image', mimetype: 'image/png', buffer: drawFrame(data, FRAME_COUNT - 1) }
  } finally {
    await rm(frameDir, { recursive: true, force: true }).catch(() => {})
  }
}

export default renderLevelUpMedia
