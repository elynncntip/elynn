//---------------------[ PLUGIN: TOOLS / COLORIZE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function findUrl(value: any, depth = 0): string | null {
  if (depth > 6 || value == null) return null
  if (typeof value === 'string' && /^https?:\/\//i.test(value)) return value
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = findUrl(item, depth + 1)
      if (hit) return hit
    }
    return null
  }
  if (typeof value === 'object') {
    for (const key of ['url', 'image', 'result', 'results', 'data', 'output', 'media']) {
      if (key in value) {
        const hit = findUrl(value[key], depth + 1)
        if (hit) return hit
      }
    }
    for (const item of Object.values(value)) {
      const hit = findUrl(item, depth + 1)
      if (hit) return hit
    }
  }
  return null
}

async function requestMedia(ctx: PluginCtx, url: string) {
  const base = String(ctx.config?.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
  const response = await ctx.axios.get(`${base}/tools/colorize`, {
    params: { url },
    responseType: 'arraybuffer',
    timeout: 120000
  })
  const contentType = String(response.headers?.['content-type'] || '').toLowerCase()
  const buffer = Buffer.from(response.data)

  if (contentType.includes('json') || buffer.slice(0, 1).toString() === '{') {
    const parsed = JSON.parse(buffer.toString('utf8'))
    if (parsed?.status === false || parsed?.success === false) throw new Error(parsed?.message || parsed?.error || 'API menolak permintaan')
    const mediaUrl = findUrl(parsed)
    if (!mediaUrl) throw new Error('Response API tidak mengandung URL gambar')
    return { source: mediaUrl as string, sourceType: 'url' as const }
  }

  if (!contentType.includes('image') && buffer.length < 1000) throw new Error(`Response media tidak valid (${contentType || 'unknown'})`)
  return { source: buffer, sourceType: 'buffer' as const }
}

const plugin: PluginDef = {
  command: 'colorize',
  aliases: ['warnai', 'colorizer'],
  description: '𝗺𝗲𝘄𝗮𝗿𝗻𝗮𝗶 𝗴𝗮𝗺𝗯𝗮𝗿 𝗵𝗶𝘁𝗮𝗺-𝗽𝘂𝘁𝗶𝗵',
  emoji: '🎨',
  category: 'tools',
  cooldown: 5000,
  async run(ctx: PluginCtx) {
    const resolver = ctx.getImageUrlFromMsg
    if (typeof resolver !== 'function') throw new Error('Image resolver tidak tersedia')
    const { url } = await resolver(ctx.msg, ctx.text)

    if (!url) {
      await ctx.reply(ctx.sock, ctx.jid, `🎨 *ᴄᴏʟᴏʀɪᴢᴇ*\n\nᴋɪʀɪᴍ ɢᴀᴍʙᴀʀ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ *${ctx.prefix}ᴄᴏʟᴏʀɪᴢᴇ*, ʀᴇᴘʟʏ ɢᴀᴍʙᴀʀ, ᴀᴛᴀᴜ ɢᴜɴᴀᴋᴀɴ *${ctx.prefix}ᴄᴏʟᴏʀɪᴢᴇ <ᴜʀʟ ɢᴀᴍʙᴀʀ>*.`, ctx.msg)
      return
    }

    await ctx.reactLoading()
    try {
      const media = await requestMedia(ctx, url)
      await ctx.sendImage(
        ctx.sock,
        ctx.jid,
        media.source,
        `🎨 *ᴄᴏʟᴏʀɪᴢᴇ ʙᴇʀʜᴀꜱɪʟ*\n\nᴏᴜᴛᴘᴜᴛ: ${media.sourceType === 'buffer' ? 'ᴍᴇᴅɪᴀ ʟᴀɴɢꜱᴜɴɢ' : 'ᴜʀʟ ʜᴀꜱɪʟ ᴀᴘɪ'}`,
        ctx.msg
      )
    } catch (error: any) {
      const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `ᴄᴏʟᴏʀɪᴢᴇ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
