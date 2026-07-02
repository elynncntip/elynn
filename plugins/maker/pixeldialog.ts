//---------------------[ PLUGIN: MAKER / PIXEL DIALOGUE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { createCanvas, loadImage } from 'canvas'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

function splitPipe(text: string) {
  return String(text || '').split('|').map(item => item.trim())
}

function wrap(ctx: any, text: string, maxWidth: number) {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (line && ctx.measureText(test).width > maxWidth) { lines.push(line); line = word }
    else line = test
  }
  if (line) lines.push(line)
  return lines
}

const plugin: PluginDef = {
  command: 'pixeldialog', aliases: ['dialogpixel', 'pixeltext'],
  description: '𝗺𝗲𝗺𝗯𝘂𝗮𝘁 𝗴𝗮𝗺𝗯𝗮𝗿 𝗱𝗶𝗮𝗹𝗼𝗴 𝗴𝗮𝗺𝗲 𝗱𝗲𝗻𝗴𝗮𝗻 𝗳𝗼𝗻𝘁 𝗦𝗮𝗻𝘀 𝗱𝗮𝗻 𝗹𝗮𝘆𝗼𝘂𝘁 𝗘𝗹𝘆𝗻𝗻', emoji: '🎮', category: 'maker', cooldown: 5000,
  async run(ctx: PluginCtx) {
    const [name, ...textParts] = splitPipe(ctx.text)
    const text = textParts.join('|').trim()
    if (!name || !text) return ctx.reply(ctx.sock, ctx.jid, `🎮 *ᴘɪxᴇʟ ᴅɪᴀʟᴏɢ*\n\nᴜꜱᴀɢᴇ: *${ctx.prefix}pixeldialog nama|teks dialog*`, ctx.msg)
    await ctx.reactLoading()
    try {
      let background = ctx.config?.randomFeatures?.pixelDialogueBackground || 'https://files.soonex.biz.id/d57ffe876a03.jpg'
      if (typeof ctx.getImageUrlFromMsg === 'function') {
        const resolved = await ctx.getImageUrlFromMsg(ctx.msg, '')
        if (resolved?.url) background = resolved.url
      }
      const imageResponse = await ctx.axios.get(background, { responseType: 'arraybuffer', timeout: 30000 })
      const bg = await loadImage(Buffer.from(imageResponse.data))
      const canvas = createCanvas(bg.width, bg.height)
      const draw = canvas.getContext('2d')
      draw.drawImage(bg, 0, 0, canvas.width, canvas.height)
      const boxH = Math.max(190, Math.round(canvas.height * 0.27))
      const boxY = canvas.height - boxH - Math.round(canvas.height * 0.04)
      const pad = Math.round(canvas.width * 0.055)
      draw.fillStyle = 'rgba(4,8,18,.78)'; draw.fillRect(pad, boxY, canvas.width - pad * 2, boxH)
      draw.strokeStyle = 'rgba(255,255,255,.9)'; draw.lineWidth = Math.max(3, Math.round(canvas.width / 350)); draw.strokeRect(pad, boxY, canvas.width - pad * 2, boxH)
      const nameSize = Math.max(24, Math.round(canvas.width / 32))
      draw.font = `700 ${nameSize}px Sans`; draw.fillStyle = '#45d8d8'; draw.fillText(name.slice(0, 40), pad + 30, boxY + 26)
      let textSize = Math.max(22, Math.round(canvas.width / 36))
      const maxWidth = canvas.width - pad * 2 - 60
      draw.font = `500 ${textSize}px Sans`
      let lines = wrap(draw, text, maxWidth)
      while (lines.length > 4 && textSize > 18) { textSize -= 2; draw.font = `500 ${textSize}px Sans`; lines = wrap(draw, text, maxWidth) }
      draw.fillStyle = '#fff'; let y = boxY + 70 + textSize
      for (const line of lines.slice(0, 4)) { draw.fillText(line, pad + 30, y); y += textSize + 12 }
      await ctx.sendImage(ctx.sock, ctx.jid, canvas.toBuffer('image/png'), `🎮 *ᴘɪxᴇʟ ᴅɪᴀʟᴏɢ*\nᴋᴀʀᴀᴋᴛᴇʀ: *${name}*`, ctx.msg)
    } catch (error: any) { await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴘɪxᴇʟ ᴅɪᴀʟᴏɢ ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg) }
    finally { await ctx.reactDone().catch(() => {}) }
  }
}
export default plugin
