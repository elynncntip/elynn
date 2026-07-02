//---------------------[ PLUGIN: TOOLS / UNBLUR ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function findUrl(value, depth = 0) {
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

async function requestMedia(ctx, url) {
  const base = String(ctx.config?.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
  const response = await ctx.axios.get(`${base}/tools/unblur`, {
    params: { url },
    responseType: 'arraybuffer',
    timeout: 120000
  })
  const contentType = String(response.headers?.['content-type'] || 'image/jpeg').toLowerCase()
  const buffer = Buffer.from(response.data)

  if (contentType.includes('json') || buffer.slice(0, 1).toString() === '{') {
    const parsed = JSON.parse(buffer.toString('utf8'))
    if (parsed?.status === false || parsed?.success === false) throw new Error(parsed?.message || parsed?.error || 'API menolak permintaan')
    const mediaUrl = findUrl(parsed)
    if (!mediaUrl) throw new Error('Response API tidak mengandung URL gambar')
    return { source: mediaUrl, sourceType: 'url', mime: 'image/jpeg' }
  }

  if (!contentType.includes('image') && buffer.length < 1000) throw new Error(`Response media tidak valid (${contentType || 'unknown'})`)
  return { source: buffer, sourceType: 'buffer', mime: contentType }
}

const plugin: PluginDef = {
  command: 'unblur',
  aliases: ['deblur'],
  description: '𝗺𝗲𝗺𝗽𝗲𝗿𝗷𝗲𝗹𝗮𝘀 𝗴𝗮𝗺𝗯𝗮𝗿 𝗯𝘂𝗿𝗮𝗺',
  emoji: '🪄',
  category: 'tools',
  cooldown: 5000,
  async run(ctx: PluginCtx) {
    const resolver = ctx.getImageUrlFromMsg
    if (typeof resolver !== 'function') throw new Error('Image resolver tidak tersedia')
    const { url } = await resolver(ctx.msg, ctx.text)

    if (!url) {
      await ctx.reply(ctx.sock, ctx.jid, `🪄 *ᴜɴʙʟᴜʀ*\n\nᴋɪʀɪᴍ ɢᴀᴍʙᴀʀ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ *${ctx.prefix}ᴜɴʙʟᴜʀ*, ʀᴇᴘʟʏ ɢᴀᴍʙᴀʀ, ᴀᴛᴀᴜ ɢᴜɴᴀᴋᴀɴ *${ctx.prefix}ᴜɴʙʟᴜʀ <ᴜʀʟ ɢᴀᴍʙᴀʀ>*.`, ctx.msg)
      return
    }

    await ctx.reactLoading()
    try {
      const media = await requestMedia(ctx, url)
      const caption = `🪄 *ᴜɴʙʟᴜʀ ʙᴇʀʜᴀꜱɪʟ*\n\nᴏᴜᴛᴘᴜᴛ: ${media.sourceType === 'buffer' ? 'ᴍᴇᴅɪᴀ ʟᴀɴɢꜱᴜɴɢ' : 'ᴜʀʟ ʜᴀꜱɪʟ ᴀᴘɪ'}`

      if (media.sourceType === 'buffer') {
        // PAKSA KIRIM PAKAI UTILITY ASLI BAILEYS BIAR GA KETELEN DI JALAN
        await ctx.sock.sendMessage(
          ctx.jid,
          {
            image: media.source,
            mimetype: media.mime,
            caption: caption
          },
          { quoted: ctx.msg }
        )
      } else {
        // Kalau dapetnya URL
        await ctx.sock.sendMessage(
          ctx.jid,
          {
            image: { url: media.source },
            caption: caption
          },
          { quoted: ctx.msg }
        )
      }

    } catch (error) {
      const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `ᴜɴʙʟᴜʀ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
